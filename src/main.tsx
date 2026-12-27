import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { applyThemeSettings, loadThemeSettings } from './utils/themeSettings';
import './index.css';

// Aplicar tema global antes del primer render para evitar parpadeos
applyThemeSettings(loadThemeSettings());

// Registrar Service Worker PWA para uso 100% offline en mesa
registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
