import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/brand.css';
import './styles/redesign.css';

// Offline-ready shell and image cache for repeat visits (skipped on localhost during development)
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
