import { STORAGE_KEY } from '../constants/debtTypes';

export function loadDebts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function saveDebts(debts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(debts));
    return true;
  } catch {
    return false;
  }
}

export function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
