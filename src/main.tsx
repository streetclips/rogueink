import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/ink.css';

// Register PWA Service Worker (works both at root and GitHub Pages subpath)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(() => {
        // Ignore SW registration failure in non-HTTPS dev origins
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
