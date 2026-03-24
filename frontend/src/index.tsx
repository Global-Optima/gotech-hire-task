import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Точка входа React-приложения, монтирует App в DOM-элемент #root.
ReactDOM.createRoot(document.getElementById('root')!).render(
  // StrictMode помогает замечать потенциальные проблемы в dev-режиме.
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
