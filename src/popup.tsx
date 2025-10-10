import React from 'react';
import ReactDOM from 'react-dom/client';
import '@mantine/core/styles.css';
import { createTheme, MantineProvider } from '@mantine/core';
import browser from 'webextension-polyfill';
import { defaultSettingsForm, isSettings, useSettingsStore } from './SettingsStore';

// initialize storage. this will happen when the module is initially
// loaded by the application and before very first render.
if (window !== undefined) {
  browser.storage.local.get(null).then((loadedSettings) => {
    if (!isSettings(loadedSettings)) {
      console.log('initializing store to ', defaultSettingsForm);
      useSettingsStore.getState().saveSettings(defaultSettingsForm);
      return;
    }

    console.log('loading settings: ', loadedSettings);
    useSettingsStore.getState().loadSettings(loadedSettings);
    console.log('loaded store');
  })
}

import PopupContent from './PopupContent';

const theme = createTheme({
  /** Put your mantine theme override here */
});

const root = document.createElement("div")
root.className = "container"
document.body.appendChild(root)
const rootDiv = ReactDOM.createRoot(root);

rootDiv.render(
  <React.StrictMode>
    <MantineProvider theme={theme}>
      <PopupContent />
    </MantineProvider>
  </React.StrictMode>
);
