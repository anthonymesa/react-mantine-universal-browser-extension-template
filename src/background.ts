//@ts-ignore
import browser from 'webextension-polyfill';
import { ConnectionStatus } from './PopupStore';
import { SettingsForm } from './SettingsStore';
//@ts-ignore
import psl from 'psl';

export enum BackendMsg {
  APPLY_COOKIES = 'applycookies',
  GET_CONNECTION_STATUS = 'getconnectionstatus',
  RETURN_CONNECTION_STATUS = 'returnconnectionstatus',
  UPDATE_LOG = 'updatelog'
}

export interface BrowserMessage {
  type: BackendMsg;
  url?: string;
  settings?: SettingsForm;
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
  const targetUrl = msg?.settings?.targetUrl;
  
  // early return if targetUrl invalid
  if (!stringExists(targetUrl)) {
    appendLog(`Please set 'Live Environment URL' in settings.`);
    return false;
  }

  appendLog('Fetching cookies...')
  
  // Instance a new tab
  let newTab: browser.Tabs.Tab;
  try {
    appendLog(`Opening new tab at ${targetUrl}.`);
    newTab = await browser.tabs.create({ url: targetUrl, active: false });
  } catch (e: any) {
    appendLog(e.message);
    return false;
  }
  
  const cleanupTab = () => {
    browser.tabs.remove(newTab.id as number);
  }
    
  let networkCallComplete = false;
  let tabLoadingComplete = false;
  let networkCallError = false;
  let networkCallErrorMsg = '';
  let updatedListener = (...[id, options]: OnUpdatedTabsListenerArgs) => {
    const status = options?.status;
    if (id !== newTab.id || !validStatus(status) || status !== 'complete') return;
    tabLoadingComplete = true;
  }
  
  let networkErrorListener = (...[details]: OnNetworkErrorListenerArgs) => {
    if (details.tabId !== newTab.id) return;
    //@ts-ignore
    networkCallErrorMsg = details.error;
    networkCallError = true;
  }

  let networkCompleteListener = (...[details]: OnNetworkCompletedListenerArgs) => {
    if (details.tabId !== newTab.id) return;
    networkCallComplete = true;
  }

  const cleanupListeners = () => {
    browser.tabs.onUpdated.removeListener(updatedListener);
    browser.webNavigation.onErrorOccurred.removeListener(networkErrorListener);
    browser.webNavigation.onCompleted.removeListener(networkCompleteListener);
  }

  const networkFilter = { url: [{ hostContains: psl.parse(targetUrl).domain }] };
  try {
    browser.tabs.onUpdated.addListener(updatedListener);
    browser.webNavigation.onErrorOccurred.addListener(networkErrorListener, networkFilter);
    browser.webNavigation.onCompleted.addListener(networkCompleteListener, networkFilter)
    await waitUntil(() => networkCallError || (tabLoadingComplete && networkCallComplete));
    
    if (networkCallError) throw new Error(networkCallErrorMsg);
    appendLog('Success.');
    cleanupListeners();
  } catch (e: any) {
    appendLog(`Could not reach ${targetUrl} because ${e.message.split('_').slice(1).join(' ')}`)
    cleanupListeners();
    cleanupTab();
    return false;
  }
  
  appendLog('Submitting login form.')

  // more work

  cleanupTab();
  sendResponse({});
  return true;
}

//@ts-ignore
const connectionStatusListener: browser.Runtime.OnMessageListenerCallback = (msg: BrowserMessage, _sender: any, sendResponse: any) => {
  const connectionUrl = msg?.url;

  const signalConnectionSuccess = (res: Response) => {
    if (!res.ok) throw new Error(`: ${res.status}`)
    sendResponse({ ok: true, status: ConnectionStatus.ONLINE })
  }
  
  const signalConnectionError =  (e: Error) => {
    sendResponse({ ok: false, status: ConnectionStatus.UNAVAILABLE, message: `: ${e.message}` });
  }
  
  if (stringExists(connectionUrl)) {
    fetch(connectionUrl)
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