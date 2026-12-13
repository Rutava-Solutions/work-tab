import '@react-spectrum/s2/page.css';
import './styles/layout.css';
import './styles/themes.css';

import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
