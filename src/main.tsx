import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { useAppStore } from './store/useAppStore';
import { applyTheme } from './lib/theme';
import { initInstall, registerServiceWorker } from './lib/install';
import './index.css';

// Apply the saved theme before the first paint, then keep it in sync.
const syncTheme = () => {
  const { themeMode, accent } = useAppStore.getState().settings;
  applyTheme(themeMode, accent);
};
syncTheme();
useAppStore.subscribe((s, prev) => { if (s.settings !== prev.settings) syncTheme(); });
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', syncTheme);

initInstall();
registerServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
