// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import webExtension from '@samrum/vite-plugin-web-extension';
// @ts-expect-error
import virtualHtml from 'vite-plugin-virtual-html-template';

export default defineConfig({
  plugins: [
    react(),
    virtualHtml({
      pages: {
        popup:   { template: 'public/extension.html', title: 'React extension', entry: 'src/popup.tsx' },
      },
    }),
    webExtension({
      manifest: {
        name: "EzeDevAuth",
        version: "1.0.0",
        description: "",
        manifest_version: 2,
        // background: {
        //   scripts: ["src/background.ts"],
        // },
        browser_action: {
          default_popup: "popup.html",
          default_title: "EzeDevAuth"
        },
        permissions: [
          "cookies",
          "tabs",
          "storage",
          "alarms",
          "scripting",
          "<all_urls>",
          "activeTab",
          "webNavigation",
        ]
      },
    }),  
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
