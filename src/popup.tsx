import React from 'react';
import ReactDOM from 'react-dom/client';
import PopupContent from './PopupContent';
import '@mantine/core/styles.css';
import { createTheme, MantineProvider } from '@mantine/core';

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
