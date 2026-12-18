import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';
import i18n from './i18n/config';

// Keep screen readers in sync with both the detected and the selected language.
document.documentElement.lang = i18n.language;
i18n.on('languageChanged', language => {
  document.documentElement.lang = language;
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
