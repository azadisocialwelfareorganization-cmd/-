
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Register Service Worker only if origin matches to avoid security errors in sandbox environments
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      // Check if we are in a standard environment or a blocked sandbox
      const isSandbox = window.location.hostname.includes('usercontent.goog') || 
                        window.location.hostname.includes('ai.studio') ||
                        window.location.origin === 'null';

      if (!isSandbox) {
        navigator.serviceWorker.register('sw.js').catch(() => {
          // Silently fail to avoid console clutter in dev tools
        });
      }
    } catch (e) {
      // Ignore SW registration errors in restricted environments
    }
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
