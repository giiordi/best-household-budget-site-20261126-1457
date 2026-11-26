import { CURRENT_MONTH } from './data.js';
import { getState, monthTransactions, summary, categorySpent, sum } from './store.js';
import { escapeHtml as e, money, dateLabel, monthLabel, shiftMonth, percent, round } from './format.js';
import { donutChart, barChart } from './charts.js';

const paths = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  transactions: '<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
  budgets: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-6 5h6M6 5V3h11"/>',
  categories: '<path d="M3 4h8l10 10-7 7L3 10Z"/><circle cx="7.5" cy="8" r="1"/>',
  goals: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  insights: '<path d="M4 20V10m8 10V4m8 16v-7M2 21h20"/>',
  settings: '<path d="m9 3-1 3-3 1 1 4-1 4 3 1 1 3h6l1-3 3-1-1-4 1-4-3-1-1-3Z"/><circle cx="12" cy="11" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  down: '<path d="M12 4v16m-6-6 6 6 6-6"/>',
  up: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  edit: '<path d="m16 3 5 5-12 12-6 1 1-6Z"/><path d="m13 6 5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  leaf: '<path d="M20 3C9 2 3 8 5 15s15 5 15-12Z"/><path d="M3 22 15 10"/>',
  home: '<path d="m3 10 9-7 9 7v11H3Z"/><path d="M9 21v-8h6v8"/>',
  groceries: '<path d="m3 3 3 13h12l3-9H5M8 20h.01M17 20h.01"/>',
  dining: '<path d="M5 3v6c0 3 6 3 6 0V3M8 3v18M19 21V3c-5 4-5 11 0 11"/>',
  transport: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 11h16M8 7h8M7 19v2m10-2v2M8 15h.01M16 15h.01"/>',
  shopping: '<path d="M4 7h16l1 14H3Zm4 0V5a4 4 0 0 1 8 0v2"/>',
  fun: '<path d="m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  health: '<path d="M20 5c-3-3-7-1-8 2-1-3-5-5-8-2-5 5 3 12 8 16 5-4 13-11 8-16Z"/>',
};
export const icon = (name, className = '') => `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.categories}</svg>`;
export const routes = [['/', 'Overview', 'overview'], ['/transactions', 'Transactions', 'transactions'], ['/budgets', 'Budgets', 'budgets'], ['/categories', 'Categories', 'categories'], ['/goals', 'Savings goals', 'goals'], ['/insights', 'Insights', 'insights'], ['/settings', 'Settings', 'settings']];
export const ui = { month: CURRENT_MONTH, category: '', query: '', type: '' };
const symbol = () => getState().household.symbol;
const m = (n, digits = 2) => money(n, symbol(), digits);
const dot = (color) => `<span class="color-dot" style="--dot:${color}"></span>`;
const categoryOf = (s, id) => s.categories.find((c) => c.id === id) || s.categories.find((c) => c.id === 'uncategorized');
const categoryIcon = (id) => ({ housing: 'home', groceries: 'groceries', dining: 'dining', transport: 'transport', shopping: 'shopping', fun: 'fun', health: 'health', income: 'down' }[id] || 'categories');
const categoryBadge = (category) => `<span class="category-badge">${dot(category.color)}${e(category.name)}</span>`;
const monthControl = () => `<label class="month-control">${icon('calendar')}<span class="sr-only">Selected month</span><input type="month" id="selected-month" value="${ui.month}" required aria-label="Selected month"></label>`;
const addButton = () => `<button class="button primary" data-action="add-transaction">${icon('plus')} Add transaction</button>`;
function pageHeading(eyebrow, title, subtitle, actions = '') {
  return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="page-subtitle">${subtitle}</p></div><div class="page-actions">${actions}</div></div>`;
}
const panelHeading = (title, sub, link, label) => `<div class="panel-heading"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${link ? `<a class="text-link" href="#${link}">${label} ${icon('arrow')}</a>` : ''}</div>`;
const progress = (value, total, color = '#355b49') => `<div class="progress-track" role="progressbar" aria-label="${percent(value, total)}% used" aria-valuenow="${Math.min(percent(value, total), 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.max(0, Math.min(percent(value, total), 100))}%;background:${color}"></span></div>`;
const empty = (title, description) => `<div class="empty-state">${icon('leaf')}<h3>${title}</h3><p>${description}</p></div>`;

function metricCards(s, month) {
  const value = summary(s, month);
  const previous = summary(s, shiftMonth(month, -1));
  const spentChange = round(value.spent - previous.spent);
  const incomeChange = round(value.income - previous.income);
  return `<div class="metric-grid">
    <article class="metric"><div class="metric-label">Total income <span class="metric-icon">${icon('down')}</span></div><strong>${m(value.income)}</strong><p><span class="metric-trend">${incomeChange >= 0 ? '+' : '−'}${m(Math.abs(incomeChange), 0)}</span> vs. last month</p></article>
    <article class="metric"><div class="metric-label">Total spent <span class="metric-icon">${icon('up')}</span></div><strong>${m(value.spent)}</strong><p><span class="${spentChange <= 0 ? 'metric-trend' : 'amber-text'}">${spentChange <= 0 ? '↓' : '↑'} ${m(Math.abs(spentChange), 0)}</span> vs. last month</p></article>
    <article class="metric featured"><div class="metric-label">Left to spend <span class="metric-icon">${icon('budgets')}</span></div><strong>${m(value.left)}</strong><p>Income minus your expenses</p><span class="metric-decoration" aria-hidden="true">✧</span></article>
    <article class="metric"><div class="metric-label">Savings rate <span class="metric-icon">${icon('leaf')}</span></div><strong>${value.rate}<span class="metric-unit">%</span></strong><p><span class="metric-trend">${value.income ? `${Math.abs(value.rate - previous.rate)} pts ${value.rate >= previous.rate ? 'higher' : 'lower'}` : 'No income yet'}</span> ${value.income ? 'vs. last month' : 'this month'}</p></article>
  </div>`;
}

function budgetRows(s, limit = 5) {
  return Object.entries(s.budgets).slice(0, limit).map(([id, budget]) => {
    const c = categoryOf(s, id);
    const spent = categorySpent(s, id, ui.month);
    const over = spent > budget;
    return `<div class="budget-row"><div class="budget-row-top"><span>${dot(c.color)}${e(c.name)}</span><span class="budget-value"><strong class="${over ? 'danger-text' : ''}">${m(spent, 0)}</strong> <span>/ ${m(budget, 0)}</span></span></div>${progress(spent, budget, over ? '#b86c51' : c.color)}<div class="budget-row-bottom"><span>${percent(spent, budget)}% used</span><span class="${over ? 'danger-text' : ''}">${m(Math.abs(budget - spent), 0)} ${over ? 'over budget' : 'left'}</span></div></div>`;
  }).join('');
}

export function transactionTable(s, transactions, options = {}) {
  if (!transactions.length) return empty('A clean slate', 'No transactions match this view. Try another month or add a transaction.');
  let balance = 0;
  const balances = {};
  [...s.transactions].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).forEach((t) => {
    balance = round(balance + (t.type === 'income' ? t.amount : -t.amount));
    balances[t.id] = balance;
  });
  return `<div class="table-scroll"><table><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th class="number">Amount</th>${options.balance ? '<th class="number">Running balance</th>' : ''}${options.actions ? '<th class="number"><span class="sr-only">Actions</span></th>' : ''}</tr></thead><tbody>${transactions.map((t) => {
    const c = categoryOf(s, t.category);
    return `<tr><td><div class="transaction-description"><span class="category-icon" style="--category-color:${c.color}">${icon(categoryIcon(c.id))}</span><div><strong>${e(t.description)}</strong><small>${t.type === 'income' ? 'Money in' : 'Household expense'}</small></div></div></td><td>${categoryBadge(c)}</td><td class="date-cell">${dateLabel(t.date)}</td><td class="number amount ${t.type === 'income' ? 'positive' : ''}">${t.type === 'income' ? '+' : '−'}${m(t.amount)}</td>${options.balance ? `<td class="number balance-cell">${m(balances[t.id])}</td>` : ''}${options.actions ? `<td><div class="row-actions"><button class="icon-button" data-action="edit-transaction" data-id="${t.id}" aria-label="Edit ${e(t.description)}">${icon('edit')}</button><button class="icon-button danger" data-action="delete-transaction" data-id="${t.id}" aria-label="Delete ${e(t.description)}">${icon('trash')}</button></div></td>` : ''}</tr>`;
  }).join('')}</tbody></table></div>`;
}

export function dashboard(s) {
  const spending = s.categories.map((c) => ({ ...c, amount: categorySpent(s, c.id, ui.month) })).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);
  const spent = sum(monthTransactions(s, ui.month), 'expense');
  const trend = Array.from({ length: 6 }, (_, i) => { const month = shiftMonth(ui.month, i - 5); return { month, ...summary(s, month) }; });
  const recent = monthTransactions(s, ui.month).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5);
  const bills = s.bills.filter((b) => !b.paid).sort((a, b) => a.date.localeCompare(b.date));
  return `${pageHeading('A LITTLE CLARITY, EVERY DAY', 'Feel at home with your money.', `Here’s where things stand for ${e(s.household.name)}.`, `${monthControl()}${addButton()}`)}
    ${metricCards(s, ui.month)}
    <div class="dashboard-charts"><section class="panel spending-panel">${panelHeading('Where it’s going', 'A little perspective on your spending')}<div class="spending-content">${donutChart(spending, s.household.symbol)}<div class="chart-legend">${spending.length ? spending.map((c) => `<div><span>${dot(c.color)}${e(c.name)}</span><strong>${percent(c.amount, spent)}%</strong></div>`).join('') : '<p>No expenses this month.</p>'}</div></div><div class="panel-footnote">Every dollar tells a story. This is yours.</div></section>
    <section class="panel trend-panel">${panelHeading('The bigger picture', 'Small steps add up over time')}<div class="series-legend"><span>${dot('#a8b7a0')}Income</span><span>${dot('#e9d8bb')}Expenses</span><span class="period-label">LAST 6 MONTHS</span></div>${barChart(trend, s.household.symbol)}</section></div>
    <div class="dashboard-middle"><section class="panel budget-panel">${panelHeading('A plan for your money', monthLabel(ui.month) + ' budgets', '/budgets', 'All budgets')}<div class="budget-list">${budgetRows(s) || empty('Make a little plan', 'Add your first category budget on the Budgets page.')}</div></section>
    <section class="panel bills-panel">${panelHeading('Coming up next', 'A little heads-up, a little less stress')}<div class="bills-list">${bills.length ? bills.map((bill) => `<div class="bill-row"><div class="bill-date"><span>${dateLabel(bill.date, { month: 'short' })}</span><strong>${dateLabel(bill.date, { day: 'numeric' })}</strong></div><div class="bill-description"><strong>${e(bill.name)}</strong><small>${dateLabel(bill.date, { weekday: 'long', month: 'short', day: 'numeric' })}</small></div><div class="bill-amount"><strong>${m(bill.amount)}</strong><button class="text-button" data-action="pay-bill" data-id="${bill.id}">Mark paid</button></div></div>`).join('') : empty('All caught up', 'Your upcoming demo bills have been paid.')}</div><div class="bills-total"><span>Upcoming total</span><strong>${m(bills.reduce((n, b) => n + b.amount, 0))}</strong></div><div class="gentle-note">${icon('leaf')} A plan today. More peace tomorrow.</div></section></div>
    <section class="panel recent-panel">${panelHeading('The latest little things', 'Your recent transactions', '/transactions', 'View all transactions')}${transactionTable(s, recent)}</section>
    <div class="dashboard-bottom"><span>${icon('check')} Your numbers are up to date on this device.</span><a href="#/goals">Make room for your next big thing ${icon('arrow')}</a></div>`;
}

export function filteredTransactions(s) {
  return monthTransactions(s, ui.month).filter((t) => (!ui.category || t.category === ui.category) && (!ui.type || t.type === ui.type) && (!ui.query || `${t.description} ${categoryOf(s, t.category).name}`.toLowerCase().includes(ui.query.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function transactions(s) {
  const list = filteredTransactions(s);
  const income = sum(list, 'income');
  const expense = sum(list, 'expense');
  return `${pageHeading('THE EVERYDAY DETAILS', 'Your money, in motion.', 'A clear view of what comes in and what goes out.', `${monthControl()}${addButton()}`)}
    <div class="mini-metrics"><div><span>Money in</span><strong class="positive">+${m(income)}</strong></div><div><span>Money out</span><strong>−${m(expense)}</strong></div><div><span>Net this view</span><strong>${m(income - expense)}</strong></div><div><span>Transactions</span><strong>${list.length}</strong></div></div>
    <section class="panel"><div class="filter-bar"><label class="search-field">${icon('search')}<input type="search" id="transaction-search" placeholder="Search transactions…" value="${e(ui.query)}" aria-label="Search transactions"></label><label><span class="sr-only">Filter category</span><select id="filter-category"><option value="">All categories</option>${categoryOptions(s, ui.category)}</select></label><label><span class="sr-only">Transaction type</span><select id="filter-type"><option value="">Money in & out</option><option value="income" ${ui.type === 'income' ? 'selected' : ''}>Income</option><option value="expense" ${ui.type === 'expense' ? 'selected' : ''}>Expenses</option></select></label><button class="button subtle" data-action="clear-filters">Clear filters</button></div>${transactionTable(s, list, { balance: true, actions: true })}<div class="table-footer"><span>${list.length} transaction${list.length === 1 ? '' : 's'} · ${monthLabel(ui.month)}</span><span>Running balance includes all recorded months, starting at zero.</span></div></section>`;
}

export function budgets(s) {
  const total = Object.values(s.budgets).reduce((n, v) => n + v, 0);
  const actual = Object.keys(s.budgets).reduce((n, id) => n + categorySpent(s, id, ui.month), 0);
  const available = s.categories.filter((c) => !(c.id in s.budgets));
  return `${pageHeading('GIVE EVERY DOLLAR A LITTLE DIRECTION', 'A plan that fits your life.', 'Flexible monthly limits. More thoughtful everyday choices.', monthControl())}
    <div class="plan-summary"><div><p class="eyebrow">YOUR MONTHLY PLAN</p><strong>${m(total)}</strong><span>across ${Object.keys(s.budgets).length} categories</span></div><div class="plan-summary-progress"><div><span>${m(actual)} spent in budgeted categories</span><strong>${percent(actual, total)}% used</strong></div>${progress(actual, total)}<p>${m(Math.abs(total - actual))} ${actual > total ? 'over your plan' : 'remaining in your plan'}. Budgets repeat each month.</p></div></div>
    <div class="budget-card-grid">${Object.entries(s.budgets).map(([id, budget]) => {
      const c = categoryOf(s, id);
      const spent = categorySpent(s, id, ui.month);
      const over = spent > budget;
      return `<article class="panel category-budget"><div class="budget-card-heading"><span class="category-icon large" style="--category-color:${c.color}">${icon(categoryIcon(id))}</span><span class="badge ${over ? 'over' : ''}">${over ? 'Over budget' : 'On track'}</span></div><h2>${e(c.name)}</h2><div class="budget-big-number">${m(spent)} <span>of ${m(budget)}</span></div>${progress(spent, budget, over ? '#b86c51' : c.color)}<p class="budget-remaining ${over ? 'danger-text' : ''}">${m(Math.abs(budget - spent))} ${over ? 'over budget' : 'left to spend'}</p><form class="inline-budget-form" data-form="budget" data-id="${id}"><label>Monthly limit <span>${e(s.household.symbol)}<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" value="${budget}" required aria-label="${e(c.name)} monthly budget"></span></label><button class="button small" type="submit">Save</button><button type="button" class="icon-button danger" data-action="delete-budget" data-id="${id}" aria-label="Remove ${e(c.name)} budget">${icon('trash')}</button></form></article>`;
    }).join('')}</div>
    <section class="panel form-panel">${panelHeading('Make room for another category', 'Add a monthly budget to your plan')} ${available.length ? `<form data-form="new-budget" class="horizontal-form"><label>Category<select name="category" required>${available.map((c) => `<option value="${c.id}">${e(c.name)}</option>`).join('')}</select></label><label>Monthly amount (${e(s.household.symbol)})<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" required placeholder="250.00"></label><button class="button primary" type="submit">${icon('plus')} Add budget</button></form>` : '<p>Every category has a budget. Add another category to expand your plan.</p>'}</section>`;
}

export function categories(s) {
  return `${pageHeading('A PLACE FOR EVERYTHING', 'Organize it your way.', 'Categories that reflect your household and the way you live.')}
    <section class="panel"><div class="panel-heading"><div><h2>Your categories</h2><p>Rename, recolor, and make them your own.</p></div><span class="count-pill">${s.categories.length} categories</span></div><div class="category-list">${s.categories.map((c) => `<form class="category-edit-row" data-form="category" data-id="${c.id}"><label class="color-input-label"><span class="sr-only">Color for ${e(c.name)}</span><input type="color" name="color" value="${c.color}" aria-label="Color for ${e(c.name)}"></label><label class="category-name-label"><span class="sr-only">Category name</span><input name="name" value="${e(c.name)}" maxlength="50" required aria-label="Category name"><small>${s.transactions.filter((t) => t.category === c.id).length} transactions${c.id === 'uncategorized' ? ' · Default category' : ''}</small></label><button class="button small" type="submit">Save</button>${c.id !== 'uncategorized' ? `<button class="icon-button danger" type="button" data-action="delete-category" data-id="${c.id}" aria-label="Delete ${e(c.name)}">${icon('trash')}</button>` : '<span class="protected-label">Protected</span>'}</form>`).join('')}</div><div class="panel-footnote">When you delete a category, its transactions and bills move to Uncategorized. Its budget is removed.</div></section>
    <section class="panel form-panel">${panelHeading('Something new to keep track of?', 'Create a category for the things that matter to you.')}<form data-form="new-category" class="horizontal-form"><label>Category name<input name="name" maxlength="50" placeholder="e.g. Pets & little companions" required></label><label class="new-color-label">Category color<input name="color" type="color" value="#759a99" required></label><button class="button primary" type="submit">${icon('plus')} Add category</button></form></section>`;
}

export function goals(s) {
  const totalSaved = s.goals.reduce((n, g) => n + g.saved, 0);
  const totalTarget = s.goals.reduce((n, g) => n + g.target, 0);
  return `${pageHeading('A LITTLE TODAY. SOMETHING WONDERFUL TOMORROW.', 'Make room for your dreams.', 'Big or small, the things you’re saving for deserve a plan.')}
    <div class="goals-banner"><div class="goal-banner-icon">${icon('leaf')}</div><div><p>LOOK HOW FAR YOU’VE COME</p><strong>${m(totalSaved)}</strong><span>saved toward ${m(totalTarget)} in dreams</span></div><div class="goal-banner-note">One thoughtful step<br>at a time.</div></div>
    <div class="goal-card-grid">${s.goals.map((g, index) => `<article class="panel goal-card"><div class="goal-illustration" style="--goal-color:${g.color}">${goalDrawing(index)}</div><div class="goal-body"><p class="eyebrow">${e(g.note || 'YOUR NEXT CHAPTER')}</p><h2>${e(g.name)}</h2><div class="goal-amount">${m(g.saved)} <span>of ${m(g.target)}</span></div>${progress(g.saved, g.target, g.color)}<div class="goal-details"><span>${percent(g.saved, g.target)}% there</span><span>By ${dateLabel(g.date, { month: 'short', year: 'numeric' })}</span></div><p class="goal-remaining">${g.saved >= g.target ? 'You made it. Time to celebrate.' : `${m(g.target - g.saved)} to make it happen.`}</p><button class="button full-width" data-action="add-funds" data-id="${g.id}">${icon('plus')} Add funds</button></div></article>`).join('') || empty('Your next chapter starts here', 'Create your first savings goal below.')}</div>
    <section class="panel form-panel">${panelHeading('What are you dreaming of?', 'Give your next goal a name and a little momentum.')}<form data-form="goal" class="form-grid"><label>Goal name<input name="name" maxlength="60" placeholder="e.g. A kitchen full of memories" required></label><label>What is it for?<input name="note" maxlength="100" placeholder="e.g. Home renovation"></label><label>Target amount (${e(s.household.symbol)})<input name="target" type="number" min="0.01" max="1000000000" step="0.01" required></label><label>Already saved (${e(s.household.symbol)})<input name="saved" type="number" min="0" max="1000000000" step="0.01" value="0" required></label><label>Target date<input name="date" type="date" min="2026-11-26" value="2027-11-26" required></label><label>Goal color<input name="color" type="color" value="#355b49" required></label><div class="form-wide form-bottom"><p>Goals track money you’ve set aside. Contributions do not create expenses or change your transaction balance.</p><button class="button primary" type="submit">${icon('plus')} Create goal</button></div></form></section>`;
}

function goalDrawing(index) {
  const art = [
    '<path d="m45 82 55-45 55 45v51H45Z"/><path d="M83 133V96h34v37M67 83h13m40 0h13"/><path d="M100 24v-9M60 35l-6-8m86 8 6-8"/>',
    '<path d="M27 124q17-12 34 0t34 0 34 0 34 0M27 139q17-12 34 0t34 0 34 0 34 0M109 116V35M68 101l41-66 40 66ZM109 49l-28 43h28"/><circle cx="48" cy="43" r="13"/>',
    '<path d="M48 139V65l51-32 51 32v74ZM70 139V94h22v45m21-69h17v19h-17ZM44 65h110M65 58v-25h15v15"/><path d="M28 139h143"/>',
  ];
  return `<svg viewBox="0 0 200 160" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[index % art.length]}</svg>`;
}

export function insights(s) {
  const current = summary(s, ui.month);
  const previousMonth = shiftMonth(ui.month, -1);
  const prev = summary(s, previousMonth);
  const categories = s.categories.map((c) => ({ ...c, amount: categorySpent(s, c.id, ui.month), previous: categorySpent(s, c.id, previousMonth) })).filter((c) => c.amount > 0 || c.previous > 0).sort((a, b) => b.amount - a.amount);
  const risen = [...categories].sort((a, b) => (b.amount - b.previous) - (a.amount - a.previous))[0];
  const biggest = monthTransactions(s, ui.month).filter((t) => t.type === 'expense').sort((a, b) => b.amount - a.amount).slice(0, 5);
  const change = current.spent - prev.spent;
  const insight = risen && risen.amount > risen.previous ? `${e(risen.name)} rose the most this month, up ${m(risen.amount - risen.previous)} from ${monthLabel(previousMonth, true)}. A small adjustment here could make a difference.` : current.spent > 0 ? `Your spending is ${m(Math.abs(change))} ${change <= 0 ? 'lower' : 'higher'} than last month. Keep checking in — little habits add up.` : 'No expenses recorded for this month yet. Add transactions to discover your spending patterns.';
  return `${pageHeading('SEE THE PATTERNS. FIND THE POSSIBILITIES.', 'A fresh perspective.', 'A few useful insights for more intentional spending.', `${monthControl()}<button class="button" data-action="export-csv">${icon('down')} Export CSV</button>`)}
    <div class="insight-note">${icon('leaf')}<div><strong>A little food for thought</strong><p>${insight}</p></div></div>
    ${metricCards(s, ui.month)}
    <div class="insights-grid"><section class="panel">${panelHeading('This month, in perspective', `${monthLabel(ui.month)} compared with ${monthLabel(previousMonth)}`)}<div class="comparison-table"><table><thead><tr><th>Monthly totals</th><th class="number">${monthLabel(previousMonth, true)}</th><th class="number">${monthLabel(ui.month, true)}</th><th class="number">Change</th></tr></thead><tbody>${[['Income', 'income'], ['Expenses', 'spent'], ['Remaining', 'left']].map(([label, key]) => `<tr><td><strong>${label}</strong></td><td class="number">${m(prev[key])}</td><td class="number">${m(current[key])}</td><td class="number">${current[key] - prev[key] > 0 ? '+' : ''}${m(current[key] - prev[key])}</td></tr>`).join('')}</tbody></table></div><div class="panel-footnote">${ui.month === CURRENT_MONTH ? 'November includes transactions through Nov 26. The previous month is complete.' : 'Totals include all recorded transactions in each calendar month.'}</div></section>
    <section class="panel">${panelHeading('Your top spending categories', 'The places your money calls home')}<div class="top-categories">${categories.filter((c) => c.amount > 0).slice(0, 5).map((c, i) => `<div><span class="rank-number">0${i + 1}</span><div class="top-category-detail"><div><span>${dot(c.color)}${e(c.name)}</span><strong>${m(c.amount)}</strong></div>${progress(c.amount, current.spent, c.color)}</div><span class="top-percent">${percent(c.amount, current.spent)}%</span></div>`).join('') || empty('No spending yet', 'Your spending patterns will appear here.')}</div></section></div>
    <section class="panel">${panelHeading('The bigger purchases', 'Your five largest expenses this month')}${transactionTable(s, biggest)}</section>`;
}

export function settings(s) {
  return `${pageHeading('MAKE YOURSELF AT HOME', 'Your household, your space.', 'A few simple settings to make Hearth feel like yours.')}
    <div class="settings-grid"><section class="panel form-panel">${panelHeading('The basics', 'The little details that make this your home.')}<form data-form="settings" class="stack-form"><label>Household name<input name="name" value="${e(s.household.name)}" maxlength="80" required></label><label>Currency symbol<input name="symbol" value="${e(s.household.symbol)}" maxlength="5" required><small>Changes the display symbol only. Amounts are not converted.</small></label><button class="button primary" type="submit">${icon('check')} Save changes</button></form></section>
    <section class="panel privacy-panel">${icon('home')}<h2>What happens at home,<br>stays at home.</h2><p>Your household data is saved only in this browser, on this device. No accounts. No connections. Just a little space for you.</p><div class="privacy-detail">${icon('check')} One local backup key</div><div class="privacy-detail">${icon('check')} No tracking or network requests</div><div class="privacy-detail">${icon('check')} Your data, ready to export</div><p class="small-text">Clearing browser storage removes your data. Export a backup to keep it safe. Anyone with access to this browser profile can view this budget.</p></section>
    <section class="panel form-panel">${panelHeading('Keep a little backup', 'Save a copy, or bring your household data back.')}<div class="backup-actions"><div><strong>Export your household</strong><p>Download all transactions, budgets, goals, and settings as JSON.</p><button class="button" data-action="export-json">${icon('down')} Export JSON backup</button></div><div><strong>Restore from a backup</strong><p>Import a Hearth JSON file. This replaces your current data after confirmation.</p><label class="file-label">Choose backup file<input id="import-file" type="file" accept=".json,application/json"></label></div></div></section>
    <section class="panel form-panel reset-panel">${panelHeading('Start fresh', 'Bring back the original Rivera Household demo.')}<p>This replaces all of your current data, including custom transactions, categories, and goals. Consider exporting a backup first.</p><button class="button danger-outline" data-action="reset">Reset demo data</button></section></div>`;
}

export function categoryOptions(s, selected = '') {
  return s.categories.map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${e(c.name)}</option>`).join('');
}

export function transactionForm(s, transaction) {
  const t = transaction || { date: `${ui.month}-${ui.month === CURRENT_MONTH ? '26' : '01'}`, description: '', category: 'groceries', amount: '', type: 'expense' };
  const selectedCategory = s.categories.some((c) => c.id === t.category) ? t.category : 'uncategorized';
  return `<form data-form="transaction" ${transaction ? `data-id="${t.id}"` : ''}><div class="dialog-heading"><div><p class="eyebrow">THE EVERYDAY DETAILS</p><h2 id="dialog-title">${transaction ? 'Edit transaction' : 'A little money update.'}</h2></div><button type="button" class="icon-button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div><div class="form-grid"><label class="form-wide">Description<input name="description" placeholder="e.g. Groceries for the week" maxlength="100" value="${e(t.description)}" required autofocus></label><label>Amount (${e(s.household.symbol)})<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" value="${t.amount}" required></label><label>Date<input name="date" type="date" value="${t.date}" required></label><label>Category<select name="category">${categoryOptions(s, selectedCategory)}</select></label><label>Type<select name="type"><option value="expense" ${t.type === 'expense' ? 'selected' : ''}>Expense · money out</option><option value="income" ${t.type === 'income' ? 'selected' : ''}>Income · money in</option></select></label></div><div class="dialog-actions"><button type="button" class="button" data-action="close-dialog">Cancel</button><button type="submit" class="button primary">${icon('check')} ${transaction ? 'Save changes' : 'Add transaction'}</button></div></form>`;
}

export function fundsForm(s, goalId) {
  const goal = s.goals.find((g) => g.id === goalId);
  return `<form data-form="funds" data-id="${goalId}"><div class="dialog-heading"><div><p class="eyebrow">A STEP CLOSER</p><h2 id="dialog-title">A little more possibility.</h2></div><button class="icon-button" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div><p>Add to <strong>${e(goal.name)}</strong>. You’ve saved ${m(goal.saved)} of ${m(goal.target)}.</p><label class="funds-label">Contribution (${e(s.household.symbol)})<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" placeholder="100.00" required autofocus></label><p class="form-help">This updates your goal balance only. It does not create a transaction or move money.</p><div class="dialog-actions"><button type="button" class="button" data-action="close-dialog">Cancel</button><button class="button primary" type="submit">${icon('plus')} Add funds</button></div></form>`;
}

export const renderers = { '/': dashboard, '/transactions': transactions, '/budgets': budgets, '/categories': categories, '/goals': goals, '/insights': insights, '/settings': settings };
