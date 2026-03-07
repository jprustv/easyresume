'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

type Notification = {
  id: string;
  message: string;
  type?: 'error' | 'info' | 'success';
};

type NotificationContextType = {
  showError: (message: string) => void;
  showInfo: (message: string) => void;
  showSuccess: (message: string) => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<Notification[]>([]);

  const push = (n: Notification) => {
    setItems((s) => [...s, n]);
    // Auto dismiss after 6s
    setTimeout(() => {
      setItems((s) => s.filter((x) => x.id !== n.id));
    }, 6000);
  };

  const showError = useCallback((message: string) => push({ id: cryptoRandom(), message, type: 'error' }), []);
  const showInfo = useCallback((message: string) => push({ id: cryptoRandom(), message, type: 'info' }), []);
  const showSuccess = useCallback((message: string) => push({ id: cryptoRandom(), message, type: 'success' }), []);

  return (
    <NotificationContext.Provider value={{ showError, showInfo, showSuccess }}>
      {children}
      <div aria-live="polite" className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        {items.map((it) => (
          <div key={it.id} className={`rounded-lg px-4 py-3 shadow-lg text-sm max-w-sm break-words ${it.type === 'error' ? 'bg-red-600 text-white' : it.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-gray-800 text-white'}`}>
            {it.message}
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotification must be used within NotificationProvider');
  return ctx;
};

function cryptoRandom() {
  try {
    return crypto.randomUUID();
  } catch (e) {
    return Math.random().toString(36).slice(2, 9);
  }
}

export default NotificationProvider;
