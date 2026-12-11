import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { installDalBridgeIfNeeded } from './shared/nativeBridge';
import './styles/theme.css';

installDalBridgeIfNeeded();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
