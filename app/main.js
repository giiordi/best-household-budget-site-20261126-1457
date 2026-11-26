import { getState, store, storageMessage, monthTransactions } from './store.js';
import { download, csvText } from './format.js';
import { CURRENT_MONTH } from './data.js';
import { routes, ui, icon, renderers, transactionForm, fundsForm } from './views.js';

const main = document.querySelector('main');
const dialog = document.querySelector('#editor-dialog');
let route = '/';
let toastTimer;
let dialogOpener;

function notify(message, error = false) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.className = `toast visible${error ? ' toast-error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, error ? 8000 : 4000);
}

function render({ focus = false } = {}) {
  const s = getState();
  route = location.hash.slice(1).split('?')[0] || '/';
  if (!renderers[route]) {
    location.replace('#/');
    return;
  }
  const title = routes.find(([path]) => path === route)[1];
  document.title = `${title} · Hearth`;
  document.querySelector('#route-label').textContent = title;
  document.querySelector('#sidebar-household').textContent = s.household.name;
  document.querySelector('.avatar').textContent = s.household.name.replace(/^The\s+/i, '').slice(0, 1).toUpperCase();
  document.querySelector('#primary-nav').innerHTML = routes.map(([path, name, glyph]) => `<a href="#${path}" class="nav-link ${route === path ? 'active' : ''}" ${route === path ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${name}</span>${route === path ? '<span class="nav-active-dot"></span>' : ''}</a>`).join('');
  main.innerHTML = renderers[route](s);
  if (focus) main.focus({ preventScroll: true });
}

function openDialog(content, opener) {
  dialogOpener = opener;
  dialog.innerHTML = content;
  dialog.showModal();
  dialog.querySelector('[autofocus]')?.focus();
}
function closeDialog() {
  dialog.close();
  if (dialogOpener?.isConnected) dialogOpener.focus();
}
dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDialog(); });

document.querySelector('#nav-toggle').addEventListener('click', (event) => {
  const open = document.querySelector('#sidebar').classList.toggle('nav-open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});

document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
document.querySelector('#primary-nav').addEventListener('click', (event) => {
  if (!event.target.closest('a')) return;
  document.querySelector('#sidebar').classList.remove('nav-open');
  document.querySelector('#nav-toggle').setAttribute('aria-expanded', 'false');
});

window.addEventListener('hashchange', () => {
  if (dialog.open) closeDialog();
  document.querySelector('#sidebar').classList.remove('nav-open');
  document.querySelector('#nav-toggle').setAttribute('aria-expanded', 'false');
  render({ focus: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;
  const state = getState();
  try {
    if (action === 'add-transaction') { openDialog(transactionForm(state), button); return; }
    if (action === 'edit-transaction') { openDialog(transactionForm(state, state.transactions.find((t) => t.id === id)), button); return; }
    if (action === 'close-dialog') { closeDialog(); return; }
    if (action === 'add-funds') { openDialog(fundsForm(state, id), button); return; }
    if (action === 'delete-transaction') {
      const transaction = state.transactions.find((t) => t.id === id);
      if (!confirm(`Delete “${transaction.description}”? This cannot be undone.`)) return;
      store.deleteTransaction(id);
      notify('Transaction deleted. Your totals have been updated.');
    }
    if (action === 'delete-budget') {
      if (!confirm('Remove this monthly budget? Its transactions will be kept.')) return;
      store.deleteBudget(id);
      notify('Budget removed.');
    }
    if (action === 'delete-category') {
      const category = state.categories.find((c) => c.id === id);
      if (!confirm(`Delete “${category.name}”? Its transactions and bills will move to Uncategorized and its budget will be removed.`)) return;
      store.deleteCategory(id);
      if (ui.category === id) ui.category = '';
      notify('Category deleted. Transactions moved to Uncategorized.');
    }
    if (action === 'clear-filters') { ui.category = ''; ui.query = ''; ui.type = ''; }
    if (action === 'pay-bill') {
      const bill = state.bills.find((b) => b.id === id);
      if (!confirm(`Mark “${bill.name}” as paid? An expense will be recorded on ${bill.date}, its due date.`)) return;
      store.payBill(id);
      notify('Bill marked paid and added to your transactions.');
    }
    if (action === 'export-csv') {
      const rows = monthTransactions(state, ui.month).sort((a, b) => a.date.localeCompare(b.date));
      const contents = csvText([['Date', 'Description', 'Category', 'Type', 'Amount', 'Currency symbol'], ...rows.map((t) => [t.date, t.description, state.categories.find((c) => c.id === t.category).name, t.type, (t.type === 'income' ? t.amount : -t.amount).toFixed(2), state.household.symbol])]);
      download(`hearth-transactions-${ui.month}.csv`, contents, 'text/csv;charset=utf-8');
      notify(`Exported ${rows.length} transactions for ${ui.month}.`);
      return;
    }
    if (action === 'export-json') {
      download('hearth-household-backup.json', JSON.stringify(state, null, 2), 'application/json');
      notify('Your household backup is ready. Keep it somewhere safe.');
      return;
    }
    if (action === 'reset') {
      if (!confirm('Replace all current data with the original Rivera Household demo? Export a backup first if you want to keep your changes.')) return;
      store.reset();
      ui.month = CURRENT_MONTH;
      ui.category = ''; ui.query = ''; ui.type = '';
      notify('A fresh start. The Rivera Household demo has been restored.');
    }
    render();
  } catch (error) { notify(error.message, true); }
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form));
  Object.keys(data).forEach((key) => { if (typeof data[key] === 'string') data[key] = data[key].trim(); });
  if (['description', 'name', 'symbol'].some((key) => key in data && !data[key])) {
    notify('Please enter a name or description with at least one visible character.', true);
    return;
  }
  const id = form.dataset.id;
  try {
    switch (form.dataset.form) {
      case 'transaction':
        store.saveTransaction({ ...data, amount: Number(data.amount) }, id);
        ui.month = data.date.slice(0, 7);
        closeDialog();
        notify(id ? 'Transaction updated. All your totals are in sync.' : 'Transaction added. A little more clarity.');
        break;
      case 'budget': store.setBudget(id, data.amount); notify('Monthly budget updated.'); break;
      case 'new-budget': store.setBudget(data.category, data.amount); notify('A new category has a plan.'); break;
      case 'category': store.saveCategory(data, id); notify('Category updated everywhere.'); break;
      case 'new-category': store.saveCategory(data); notify('New category created.'); break;
      case 'goal': store.addGoal(data); notify('Your next chapter has a plan. Goal created.'); break;
      case 'funds': store.addFunds(id, data.amount); closeDialog(); notify('A little closer. Your goal balance has been updated.'); break;
      case 'settings': store.settings(data); notify('Your household settings have been saved.'); break;
      default: return;
    }
    render();
  } catch (error) { notify(error.message, true); }
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'transaction-search') return;
  const input = event.target;
  const caret = input.selectionStart;
  ui.query = input.value;
  render();
  const replacement = document.querySelector('#transaction-search');
  replacement.focus();
  replacement.setSelectionRange(caret, caret);
});

document.addEventListener('change', async (event) => {
  const input = event.target;
  if (input.id === 'selected-month') {
    if (!/^\d{4}-\d{2}$/.test(input.value) || !input.validity.valid) return;
    ui.month = input.value;
    render();
  }
  if (input.id === 'filter-category') { ui.category = input.value; render(); }
  if (input.id === 'filter-type') { ui.type = input.value; render(); }
  if (input.id !== 'import-file' || !input.files.length) return;
  const file = input.files[0];
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('Please choose a Hearth JSON backup smaller than 5 MB.');
    const data = JSON.parse(await file.text());
    if (!confirm('Restore this backup? It will replace all current household data.')) { input.value = ''; return; }
    store.restoreBackup(data);
    ui.category = ''; ui.query = ''; ui.type = '';
    render();
    notify('Welcome home. Your household backup has been restored.');
  } catch (error) {
    input.value = '';
    notify(error instanceof SyntaxError ? 'This file is not valid JSON. Your data has not changed.' : error.message, true);
  }
});

window.addEventListener('storage', (event) => {
  if (event.key === 'hearth-household-v1') notify('Your data changed in another tab. Reload this tab before making further changes.', true);
});

render();
if (storageMessage) notify(storageMessage, true);
