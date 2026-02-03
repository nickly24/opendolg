import React, { createContext, useContext, useCallback, useState } from 'react';
import { loadDebts, saveDebts, generateId } from '../utils/storage';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [debts, setDebts] = useState(() => loadDebts());

  const persist = useCallback((newDebts) => {
    setDebts(newDebts);
    saveDebts(newDebts);
  }, []);

  const addDebt = useCallback((debt) => {
    const newDebt = { ...debt, id: generateId(), paidDates: debt.paidDates || [] };
    persist([...debts, newDebt]);
    return newDebt.id;
  }, [debts, persist]);

  const updateDebt = useCallback((id, updates) => {
    persist(debts.map((d) => (d.id === id ? { ...d, ...updates } : d)));
  }, [debts, persist]);

  const removeDebt = useCallback((id) => {
    persist(debts.filter((d) => d.id !== id));
  }, [debts, persist]);

  const togglePayment = useCallback((debtId, dateStr) => {
    setDebts((prev) => {
      const next = prev.map((d) => {
        if (d.id !== debtId) return d;
        const paid = d.paidDates || [];
        const has = paid.includes(dateStr);
        return {
          ...d,
          paidDates: has ? paid.filter((x) => x !== dateStr) : [...paid, dateStr],
        };
      });
      saveDebts(next);
      return next;
    });
  }, []);

  const value = {
    debts,
    addDebt,
    updateDebt,
    removeDebt,
    togglePayment,
    setDebts: persist,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
