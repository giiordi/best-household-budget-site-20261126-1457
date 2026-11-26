import { seedData } from './data.js';
import { round } from './format.js';

export const STORAGE_KEY = 'hearth-household-v1';
const clone = (value) => JSON.parse(JSON.stringify(value));
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const text = (value, max = 100) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const amount = (value, allowZero = false) => typeof value === 'number' && Number.isFinite(value) && (allowZero ? value >= 0 : value > 0) && value <= 1e9;
const color = (value) => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);
const identifier = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value) && !['__proto__', 'constructor', 'prototype'].includes(value);

export function validateState(data) {
  const fail = () => { throw new Error('This file is not a valid Hearth backup. Your current data has not changed.'); };
  if (!data || data.version !== 1 || !data.household || !text(data.household.name, 80) || !text(data.household.symbol, 5)) fail();
  for (const key of ['categories', 'transactions', 'goals', 'bills']) {
    if (!Array.isArray(data[key]) || data[key].length > 20000 || data[key].some((row) => !row || typeof row !== 'object' || !identifier(row.id))) fail();
    if (new Set(data[key].map((row) => row.id)).size !== data[key].length) fail();
  }
  if (!data.categories.some((c) => c.id === 'uncategorized') || data.categories.some((c) => !text(c.name, 50) || !color(c.color))) fail();
  if (new Set(data.categories.map((c) => c.name.toLowerCase())).size !== data.categories.length) fail();
  const categoryIds = new Set(data.categories.map((c) => c.id));
  if (data.transactions.some((t) => !validDate(t.date) || !text(t.description) || !categoryIds.has(t.category) || !amount(t.amount) || !['income', 'expense'].includes(t.type))) fail();
  if (!data.budgets || typeof data.budgets !== 'object' || Array.isArray(data.budgets) || Object.entries(data.budgets).some(([id, value]) => !categoryIds.has(id) || !amount(value))) fail();
  if (data.goals.some((g) => !text(g.name, 60) || typeof g.note !== 'string' || g.note.length > 100 || !validDate(g.date) || !amount(g.target) || !amount(g.saved, true) || !color(g.color))) fail();
  if (data.bills.some((b) => !text(b.name) || !validDate(b.date) || !amount(b.amount) || !categoryIds.has(b.category) || typeof b.paid !== 'boolean')) fail();
  return data;
}

let state;
export let storageMessage = '';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  state = saved ? validateState(JSON.parse(saved)) : seedData();
} catch {
  state = seedData();
  storageMessage = 'Saved data could not be loaded. Demo data is shown; saving changes will replace the unreadable saved data.';
}
export const getState = () => clone(state);
const id = () => `id-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

function commit(next) {
  validateState(next);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
  catch { throw new Error('Your browser could not save this change. Free up device storage or allow local storage, then try again.'); }
  state = next;
  return getState();
}
function change(fn) {
  const next = getState();
  fn(next);
  return commit(next);
}

export const store = {
  saveTransaction(transaction, existingId) {
    return change((s) => {
      const next = { ...transaction, amount: round(Number(transaction.amount)), id: existingId || id() };
      const index = s.transactions.findIndex((t) => t.id === existingId);
      if (existingId && index < 0) throw new Error('This transaction no longer exists.');
      if (index < 0) s.transactions.push(next); else s.transactions[index] = next;
    });
  },
  deleteTransaction(transactionId) { return change((s) => { s.transactions = s.transactions.filter((t) => t.id !== transactionId); }); },
  setBudget(category, value) { return change((s) => { s.budgets[category] = round(Number(value)); }); },
  deleteBudget(category) { return change((s) => { delete s.budgets[category]; }); },
  saveCategory(category, existingId) {
    return change((s) => {
      const next = { ...category, name: category.name.trim(), id: existingId || id() };
      const index = s.categories.findIndex((c) => c.id === existingId);
      if (s.categories.some((c) => c.id !== existingId && c.name.toLowerCase() === next.name.toLowerCase())) throw new Error('A category with that name already exists.');
      if (index < 0) s.categories.push(next); else s.categories[index] = next;
    });
  },
  deleteCategory(categoryId) {
    if (categoryId === 'uncategorized') throw new Error('Uncategorized is the home for re-filed transactions and cannot be deleted.');
    return change((s) => {
      s.categories = s.categories.filter((c) => c.id !== categoryId);
      s.transactions.forEach((t) => { if (t.category === categoryId) t.category = 'uncategorized'; });
      s.bills.forEach((b) => { if (b.category === categoryId) b.category = 'uncategorized'; });
      delete s.budgets[categoryId];
    });
  },
  addGoal(goal) { return change((s) => s.goals.push({ ...goal, id: id(), target: round(Number(goal.target)), saved: round(Number(goal.saved)) })); },
  addFunds(goalId, value) {
    if (!amount(Number(value))) throw new Error('Enter a positive contribution.');
    return change((s) => { const goal = s.goals.find((g) => g.id === goalId); if (goal) goal.saved = round(goal.saved + Number(value)); });
  },
  payBill(billId) {
    return change((s) => {
      const bill = s.bills.find((b) => b.id === billId);
      if (!bill || bill.paid) throw new Error('This bill has already been paid.');
      bill.paid = true;
      s.transactions.push({ id: id(), date: bill.date, description: bill.name, category: bill.category, amount: bill.amount, type: 'expense' });
    });
  },
  settings(household) { return change((s) => { s.household = household; }); },
  restoreBackup(data) { return commit(clone(validateState(data))); },
  reset() { return commit(seedData()); },
};

export const monthTransactions = (s, month) => s.transactions.filter((t) => t.date.startsWith(month));
export const sum = (transactions, type) => round(transactions.filter((t) => t.type === type).reduce((n, t) => n + t.amount, 0));
export function summary(s, month) {
  const transactions = monthTransactions(s, month);
  const income = sum(transactions, 'income');
  const spent = sum(transactions, 'expense');
  return { income, spent, left: round(income - spent), rate: income ? Math.round((income - spent) / income * 100) : 0 };
}
export const categorySpent = (s, category, month) => sum(monthTransactions(s, month).filter((t) => t.category === category), 'expense');
