import React, { createContext, useContext } from 'react';
import { ToastQueue as S2ToastQueue } from '@react-spectrum/s2';

const DesignThemeContext = createContext({ uiTheme: 'stock', isDark: true });

export function DesignThemeProvider({ uiTheme = 'stock', isDark = true, children }) {
  return (
    <DesignThemeContext.Provider value={{ uiTheme, isDark }}>
      {children}
    </DesignThemeContext.Provider>
  );
}

export function useDesignTheme() {
  return useContext(DesignThemeContext);
}

let currentGlobalTheme = 'stock';
export function setGlobalUiTheme(uiTheme) {
  currentGlobalTheme = uiTheme || 'stock';
}

const toastListeners = new Set();

function notifyToast(message, severity = 'info', timeout = 2600) {
  if (currentGlobalTheme === 'stock') {
    if (severity === 'success') S2ToastQueue.positive(message, { timeout });
    else if (severity === 'error') S2ToastQueue.negative(message, { timeout });
    else if (severity === 'info') S2ToastQueue.info(message, { timeout });
    else S2ToastQueue.neutral(message, { timeout });
    return;
  }
  const item = { id: `${Date.now()}_${Math.random()}`, message: String(message || ''), severity, timeout };
  toastListeners.forEach((cb) => cb(item));
}

export function subscribeCustomToasts(cb) {
  toastListeners.add(cb);
  return () => toastListeners.delete(cb);
}

export const ToastQueue = {
  positive: (msg, opts) => notifyToast(msg, 'success', opts?.timeout),
  negative: (msg, opts) => notifyToast(msg, 'error', opts?.timeout),
  info: (msg, opts) => notifyToast(msg, 'info', opts?.timeout),
  neutral: (msg, opts) => notifyToast(msg, 'neutral', opts?.timeout)
};
