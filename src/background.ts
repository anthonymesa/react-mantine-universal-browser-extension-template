import browser from 'webextension-polyfill';
import { ConnectionStatus, usePopupStore } from './PopupStore';
import { AuthDetails, SettingsForm, useSettingsStore } from './SettingsStore';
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
// listen for when the user chooses to begin the process to apply 
// cookies to the browser. 
//@ts-ignore
const applyCookiesListener: browser.Runtime.OnMessageListenerCallback = async (msg: BrowserMessage, _sender: any, sendResponse: any) => {
  const { auth, targetUrl } = msg;
  
  // early return if targetUrl invalid
  if (!stringExists(targetUrl)) {
    appendLog(`Please set 'Live Environment URL' in settings.`);
    return false;
  }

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
    
  let networkCallComplete = false;
  let tabLoadingComplete = false;
  let networkCallError: Error | null = null;
  let updatedListener = (...[id, options]: OnUpdatedTabsListenerArgs) => {
    const status = options?.status;
    if (id !== newTab.id || !validStatus(status) || status !== 'complete') return;
    tabLoadingComplete = true;
    appendLog('Tab loaded.');
  }
  
  let networkErrorListener = (...[details]: OnNetworkErrorListenerArgs) => {
    if (details.tabId !== newTab.id) return;
    //@ts-ignore
    networkCallError = new Error(details.error);
  }

  let networkCompleteListener = (...[details]: OnNetworkCompletedListenerArgs) => {
    if (details.tabId !== newTab.id) return;
    networkCallComplete = true;
    appendLog('Network call complete');
  }

  const cleanupListeners = () => {
    browser.tabs.onUpdated.removeListener(updatedListener);
    browser.webNavigation.onErrorOccurred.removeListener(networkErrorListener);
    browser.webNavigation.onCompleted.removeListener(networkCompleteListener);
  }

  let domain = '';
  try {
    const url = parse(newTab.url as string).domain;
    if (url) domain = url;
  } catch (e: any) {
    appendLog(`Could not determine domain because ${e.message}`);
    return false;
  }

  const networkFilter = { url: [{ hostContains: domain }] };

  browser.tabs.onUpdated.addListener(updatedListener);
  browser.webNavigation.onErrorOccurred.addListener(networkErrorListener, networkFilter);
  browser.webNavigation.onCompleted.addListener(networkCompleteListener, networkFilter);

  await waitUntil(() => !!networkCallError || (tabLoadingComplete && networkCallComplete));

  const networkErrorMsg = (networkCallError as unknown as Error)?.message;
  if (networkErrorMsg) {
    appendLog(`Could not reach ${targetUrl} because ${networkErrorMsg.split('_').slice(1).join(' ')}`)
    cleanupListeners();
    cleanupTab();
    return false;
  }

  appendLog('Success.');
  cleanupListeners();
  appendLog('Submitting login form.')

  const setValue = (el: HTMLInputElement, val: string) => {
    if (!el) return;
    el.focus();
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.blur();
  }

  let scriptSuccess = false;
  let scriptError: Error | null = null;

  const uSel = auth.uSelector;
  const pSel = auth.pSelector;
  const subSel = auth.sSelector;

  const injectionCode = `
    (() => {

      let els = [];
      try {
        const u = document.querySelector('${uSel}');
        const p = document.querySelector('${pSel}');
        const sub = document.querySelector('${subSel}');

        els = [
          { sel: '${uSel}', el: u },
          { sel: '${pSel}', el: p },
          { sel: '${subSel}', el: sub }
        ]
      } catch (e) {
        return JSON.stringify(e.message);
      }

      if (els.some((e) => e.el == null)) {
        const invalidSelectors = els.filter((e) => !e.el).map((e) => \`'\${e.sel}'\`);
        return 'Could not find element with selector(s) ' + invalidSelectors.join(', ');
      }

      // // (u as HTMLInputElement).value = ${JSON.stringify('')};
      // // (p as HTMLInputElement).value = ${JSON.stringify('')};
      // // (sub as HTMLInputElement).click();

      // return;
    })()
  `;

  const injectLoginCredentialsAndSubmit = () => browser.tabs.executeScript(newTab.id, { code: injectionCode, 'allFrames': true });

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

  appendLog('Submitted login.');

  cleanupTab();
  sendResponse({});
  return true;
}

//@ts-ignore
const connectionStatusListener: browser.Runtime.OnMessageListenerCallback = (msg: BrowserMessage, _sender: any, sendResponse: any) => {
  const { targetUrl } = msg;

  const signalConnectionSuccess = (res: Response) => {
    if (!res.ok) throw new Error(`: ${res.status}`)
    sendResponse({ ok: true, status: ConnectionStatus.ONLINE })
  }
  
  const signalConnectionError =  (e: Error) => {
    sendResponse({ ok: false, status: ConnectionStatus.UNAVAILABLE, message: `: ${e.message}` });
  }
  
  if (stringExists(targetUrl)) {
    fetch(targetUrl)
    .then(signalConnectionSuccess)
    .catch(signalConnectionError)
  } else {
    sendResponse({ ok: false, status: ConnectionStatus.UNAVAILABLE, message: ': No Target' });
  }

  return true;
}

//@ts-ignore
const onMessageListener: browser.Runtime.OnMessageListenerCallback = (msg: BrowserMessage, _sender, sendResponse) => {
  switch(msg?.type) {
    case BackendMsg.GET_CONNECTION_STATUS:
      return connectionStatusListener(msg, _sender, sendResponse);
    case BackendMsg.APPLY_COOKIES:
      return applyCookiesListener(msg, _sender, sendResponse);
    default: 
      return false;
  }
}

browser.runtime.onMessage.addListener(onMessageListener);