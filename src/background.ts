//@ts-ignore
import browser from 'webextension-polyfill';
import { ConnectionStatus } from './PopupStore';
import { SettingsForm } from './SettingsStore';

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

function waitForTabCompleteOrTimeout(ourTabId: number) {
  return browser.tabs.get(ourTabId)
    .then((t) => new Promise<void>((res, rej) => {
      let settled = false; // guard against more than one completed status update

      const timer = setTimeout(() => {
        cleanup();
        rej(new Error(`Could not resolve ${t.url} in time.`));
      }, 4000);

      function cleanup() {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        browser.webNavigation.onCompleted.removeListener(tabUpdatedListener)
      }

      const tabUpdatedListener: Parameters<typeof browser.webNavigation.onCompleted.addListener>['0'] = (args) => {
        if (args.tabId === t.id && t.url === args.url) {
          cleanup();
          appendLog('Login page ready.')
          res();
        }
      }

      browser.webNavigation.onCompleted.addListener(tabUpdatedListener);
    }));
}

function waitForTabComplete(t: browser.Tabs.Tab) {
  appendLog('Opening login page in new tab...');
  return waitForTabCompleteOrTimeout(t.id as number)
}

function openBrowserTabAt(targetUrl: string) {
  const openLoginTab = () => browser.tabs.create({ url: targetUrl, active: false }) // enable true to show login procedure
  
  appendLog('Starting cookie retrieval process...')
  return openLoginTab()
    .then(waitForTabComplete)
}

function submitLoginForm() {
  appendLog('Submitting login form.')
}

const stringExists = (v: any): v is string => typeof v === 'string' && v.length !== 0;

// listen for when the user chooses to begin the process to apply 
// cookies to the browser. 
//@ts-ignore
const applyCookiesListener: browser.Runtime.OnMessageListenerCallback = (msg: BrowserMessage, _sender: any, sendResponse: any) => {
  const targetUrl = msg?.settings?.targetUrl;

  if (stringExists(targetUrl)) {
    openBrowserTabAt(targetUrl)
      .then(submitLoginForm)
      .finally(() => sendResponse({}))
    return true;
  } else {
    appendLog('No Target URL set. Set Live Environment URL in settings panel.');
    return false;
  }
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