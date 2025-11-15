import browser from 'webextension-polyfill';
import { ConnectionStatus, usePopupStore } from './PopupStore';
import { AuthDetails, AuthMethod, useSettingsStore } from './SettingsStore';
import {parse} from 'tldts';
import { useLayoutEffect, useRef } from 'react';

export const useStableEffect = (func: () => void, deps: any[]) => {
    const didMount = useRef(false);

    useLayoutEffect(() => {
        if (didMount.current) func();
        else didMount.current = true;
    }, deps);
}

export const runInitLog = () => {
  const p = usePopupStore.getState();
  const { settings } = useSettingsStore.getState();

  console.log('Running init log: ', settings);
  p.clearLog();

  if (!settings.targetUrl) {
    p.appendLog("Warning: 'Live Environment URL' unset. Please configure.")
  }
  if (settings.cookieKeys.length === 0) {
    p.appendLog("Warning: 'Cookie Keys' list is empty. Please configure.")
  }

  p.appendLog('Ready.')
}

export enum BackendMsg {
  APPLY_COOKIES = 'applycookies',
  GET_CONNECTION_STATUS = 'getconnectionstatus',
  RETURN_CONNECTION_STATUS = 'returnconnectionstatus',
  UPDATE_LOG = 'updatelog'
}

export interface BrowserMessage {
  type: BackendMsg;
  targetUrl: string;
  auth: AuthDetails;
  postLoginUrl: string;
  cookieKeys: [];
  authMethod: AuthMethod;
}

browser.runtime.onStartup.addListener(() => {
    console.log('running');
});

browser.runtime.onInstalled.addListener(() => {
  console.log('installed');
});

browser.runtime.onConnect.addListener(() => {
    console.log('connect');
});


//==============================================================

const appendLog = (s: string) => browser.runtime.sendMessage({ type: BackendMsg.UPDATE_LOG, entry: s });

type OnUpdatedTabsListenerArgs = Parameters<Parameters<typeof browser.tabs.onUpdated.addListener>[0]>;
type OnNetworkErrorListenerArgs =  Parameters<Parameters<typeof browser.webNavigation.onErrorOccurred.addListener>[0]>
type OnNetworkCompletedListenerArgs = Parameters<Parameters<typeof browser.webNavigation.onCompleted.addListener>[0]>
type TabLoadingStatus = 'loading' | 'complete';

const stringExists = (v: any): v is string => typeof v === 'string' && v.length !== 0;
const validStatus = (v: any): v is TabLoadingStatus => (typeof v === 'string')

function waitUntil(check: () => boolean, interval = 50) {
  return new Promise((resolve) => {
    const timer = setInterval(() => {
      if (check()) {
        clearInterval(timer);
        resolve(null);
      }
    }, interval);
  });
}


const getCookiesViaFormLogin = async (msg: unknown, _sender: any, sendResponse: any) => {

  if (['type', 'authMethod'] in msg) {

  }
  if (!(msg?.type === BackendMsg.APPLY_COOKIES && msg?.authMethod === AuthMethod.FORM)) return;

  const { auth, targetUrl, postLoginUrl, cookieKeys } = msg;

  // Handle error checking with early returns.

  // early return if targetUrl invalid
  if (!stringExists(targetUrl)) {
    appendLog(`Please set 'Live Environment URL' in settings.`);
    return false;
  }

  if (!cookieKeys || !Array.isArray(cookieKeys) || cookieKeys.length === 0) {
    appendLog(`Cookies list is empty. Add keys in settings.`)
    return false;
  }

  // Attempt to parse the domain from the settings url. This gets
  // passed as a mask to the tab scripts and listeners, so if this is invalid
  // then return in error.

  let domain = '';
  try {
    const url = parse(targetUrl as string).domain;
    if (url) domain = url;
  } catch (e: any) {
    appendLog(`Could not determine domain because ${e.message}`)
    return false;
  }

  // Open a new tab to the login page
  
  appendLog(`Fetching cookies...`)
  appendLog(`Opening new tab at ${targetUrl}.`);
  let newTab: browser.Tabs.Tab;
  try {
    newTab = await browser.tabs.create({ url: targetUrl, active: false });
  } catch (e: any) {
    appendLog(`Failed to apply cookies because ${e.message}`);
    return false;
  }

  const cleanupTab = () => {
    browser.tabs.remove(newTab.id as number);
  }

  // After opening the new tab, wait until both the tab loading and the
  // network calls are complete so that the page has the correct content before 
  // trying to grab the form elements

  const waitUntilTabAvailable = async () => {
    const networkFilter = { url: [{ hostContains: domain }] };

    let postLoginNetworkCallComplete = false;
    let postLoginTabLoadingComplete = false;
    let postLoginNetworkCallError: Error | null = null;

    let postLoginTabListener = (...[id, options]: OnUpdatedTabsListenerArgs) => {
      const status = options?.status;
      if (id !== newTab.id || !validStatus(status) || status !== 'complete') return;
      postLoginTabLoadingComplete = true;
    }
    
    let postLoginNetworkErrorListener = (...[details]: OnNetworkErrorListenerArgs) => {
      if (details.tabId !== newTab.id) return;
      //@ts-ignore
      postLoginNetworkCallError = new Error(details.error);
    }

    let postLoginNetworkListener = (...[details]: OnNetworkCompletedListenerArgs) => {
      if (details.tabId !== newTab.id) return;
      postLoginNetworkCallComplete = true;
    }

    const cleanupPostLoginListeners = () => {
      browser.tabs.onUpdated.removeListener(postLoginTabListener);
      browser.webNavigation.onErrorOccurred.removeListener(postLoginNetworkErrorListener);
      browser.webNavigation.onCompleted.removeListener(postLoginNetworkListener);
    }

    browser.tabs.onUpdated.addListener(postLoginTabListener);
    browser.webNavigation.onCompleted.addListener(postLoginNetworkErrorListener, networkFilter);
    browser.webNavigation.onCompleted.addListener(postLoginNetworkListener, networkFilter);
    
    await waitUntil(() => !!postLoginNetworkCallError || (postLoginTabLoadingComplete && postLoginNetworkCallComplete));

    const postLoginNetworkCallErrorMessage = (postLoginNetworkCallError as unknown as Error)?.message;

    cleanupPostLoginListeners();

    if (postLoginNetworkCallErrorMessage) {
      throw new Error(`Encountered a network error: ${postLoginNetworkCallErrorMessage.split('_').slice(1).join(' ')}`);
    }
  }
  
  try {
    await waitUntilTabAvailable();
  } catch (e: any) {
    appendLog(e.message);
    appendLog('Login failed.');
    cleanupTab();
    return false;
  }

  appendLog('Submitting login form.')

  // Send a script to the new tab that will get the dom elements we need, inject the login 
  // details and submit the login form.
  
  let scriptSuccess = false;
  let scriptError: Error | null = null;

  function submitLoginForm(uSel: string, pSel: string, subSel: string, username: string, password: string) {
    const setValue = (el: HTMLInputElement, val: string) => {
      if (!el) return;
      el.focus();
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.blur();
    }

    let els = [];
    let u, p, sub = null;
    try {
      u = document.querySelector(uSel);
      p = document.querySelector(pSel);
      sub = document.querySelector(subSel);
    } catch (e: any) {
      return JSON.stringify(e.message);
    }

    els = [
      { sel: uSel, el: u },
      { sel: pSel, el: p },
      { sel: subSel, el: sub }
    ]

    if (els.some((e) => e.el == null)) {
      const invalidSelectors = els.filter((e) => !e.el).map((e) => e.sel);
      return "Could not find element with selector(s) '" + invalidSelectors.join("', '") + "'";
    }

    setValue(u as HTMLInputElement, username);
    setValue(p as HTMLInputElement, password);
    (sub as HTMLInputElement).click();

    return;
  }

  // stringify the function and the arguments we need to pass to the function so it
  // can be called in its own scope in the new tab.
 
  // This creates an immediately invoked function expression kindof, by stringifying
  // the function itself, and passing our required args to it by baking the argument
  // values into the string that we will pass to the tab script executor

  const submitLoginScript = `(
    ${submitLoginForm.toString()}
  )(
    '${auth.uSelector}', 
    '${auth.pSelector}', 
    '${auth.sSelector}', 
    '${auth.username}', 
    '${auth.password}'
  )`;

  const injectLoginCredentialsAndSubmit = () => browser.tabs.executeScript(newTab.id, { 
    code: submitLoginScript, 
    allFrames: true 
  });

  // inject the script and wait until the script is successful or an error occurs
  
  try {
    appendLog('Injecting script into tab...')
    const res = await injectLoginCredentialsAndSubmit();

    if (res.length > 0 && res[0] != null) throw new Error(res[0] as string);
    scriptSuccess = true;
  } catch (e: any) {
    scriptError = e;
  }

  await waitUntil(() => !!scriptError || scriptSuccess );

  const scriptErrorMsg = (scriptError as unknown as Error)?.message;
  if (scriptErrorMsg) {
    appendLog(`Login execution failed because ${scriptErrorMsg}`)
    cleanupTab();
    return false;
  }

  // Login has completed, which likely caused a new navigation, so wait again
  // until the tab has loaded completely and the navigation calls are complete
  // before attempting to retrieve the cookies

  appendLog('Submitted login.');

  try {
    await waitUntilTabAvailable();
    appendLog('Login success.');
  } catch (e: any) {
    appendLog(e.message);
    appendLog('Login failed.');
    cleanupTab();
    return false;
  }

  // after login, we may want to redirect to another page if it is relevant to
  // our needs, such as, maybe we need the cookie after login, plus a further
  // cookie from an application hosted at a subpath. So if required, navigate and
  // do the wait process again.

  if (postLoginUrl) {
    appendLog(`Navigating to post-login redirect: ${postLoginUrl}`)
    await browser.tabs.update(newTab.id, { url: postLoginUrl })
    await waitUntilTabAvailable();
  }

  // Get the cookies from the store of the tab we logged in to, and grab those
  // cookies that we want whose keys were listed in the settings. We will get these
  // and apply them to the current tab that the user executed the command on (not the login tab)

  const { cookieStoreId } = await browser.tabs.get(newTab.id as number).catch(() => null) as browser.Tabs.Tab;

  appendLog(`Waiting for cookies: ${cookieKeys.join(', ')}...`);

  const wanted = new Set((cookieKeys || []));
  const found = new Set();

  const cookies = await browser.cookies.getAll(cookieStoreId ? { domain, storeId: cookieStoreId } : { domain }) ?? [];
  cookies.forEach((c) => {
    //if (wanted.has(c.name)) found.add(c.name);
  })

  const missing = [...wanted.values().toArray()].filter(n => !found.has(n));

  console.log(missing);

  cleanupTab();
  sendResponse({});
  return true;
}

// listen for when the user chooses to begin the process to apply 
// cookies to the browser. 
const getCookiesViaFetchLogin = async (msg: BrowserMessage, _sender: any, sendResponse: any) => {
  if (!(msg?.type === BackendMsg.APPLY_COOKIES && msg?.authMethod === AuthMethod.FETCH)) return;

  const payload = {
    data: 'a9bhOS9/gawoDEVrP9KfXdgIi0spWEyWdTYiKLwhpXVKaRoIruyhc1MM5+uC6TvSrdMT0N0T4tQ7Dd52p6askA==',
  };

  const casRequest = await fetch('https://mcube53.tcgdigital.com/home/casLogin', {
    headers: {
        accept: 'application/json, text/plain, */*',
        'accept-language': 'en-GB,en-US;q=0.9,en;q=0.8',
        'cache-control': 'no-cache',
        pragma: 'no-cache',
        'sec-ch-ua':
            '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Linux"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-origin',
        cookie: 'pnctest=1; adminaccess=WyJkZXZlbG9wbWVudCIsIm1hbmFnZW1lbnQiLCJzdXBlcnZpc2lvbiIsInNjaGVkdWxpbmciXQ==; audit=admin',
        Referer: 'https://mcube53.tcgdigital.com/home/',
        'Referrer-Policy': 'same-origin',
        'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    method: 'POST',
  });

  const casResponse = await casRequest.json();

  console.log(casResponse);
  sendResponse({});
  return true;
}

browser.runtime.onMessage.addListener(getCookiesViaFormLogin);
browser.runtime.onMessage.addListener(getCookiesViaFetchLogin);
