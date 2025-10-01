//@ts-ignore
import browser from 'webextension-polyfill';

console.log(browser)
browser.runtime.onStartup.addListener(() => {
    console.log('running');
});

browser.runtime.onInstalled.addListener(() => {
  console.log('installed');
});

browser.runtime.onConnect.addListener(() => {
    console.log('connect');
});

browser.runtime.onMessage.addListener(
  (msg: any, _sender: any, sendResponse: any) => {
    if (msg?.type === "SUBMIT") {
      sendResponse({ ok: true });
    }
    return true;
  }
)