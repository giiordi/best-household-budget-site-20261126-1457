import { escapeHtml, money, monthLabel, percent } from './format.js';

export function donutChart(items, symbol) {
  const total = items.reduce((n, item) => n + item.amount, 0);
  const radius = 75;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = items.filter((item) => item.amount > 0).map((item) => {
    const length = item.amount / total * circumference;
    const arc = `<circle cx="110" cy="110" r="${radius}" fill="none" stroke="${item.color}" stroke-width="27" stroke-dasharray="${Math.max(length - 3, 0)} ${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 110 110)"><title>${escapeHtml(item.name)}: ${money(item.amount, symbol)} (${percent(item.amount, total)}%)</title></circle>`;
    offset += length;
    return arc;
  }).join('');
  return `<svg class="donut" viewBox="0 0 220 220" role="img" aria-label="Spending by category, total ${money(total, symbol)}"><circle cx="110" cy="110" r="75" fill="none" stroke="#eeeee5" stroke-width="27"/>${arcs}<text x="110" y="104" text-anchor="middle" class="donut-small">TOTAL SPENT</text><text x="110" y="132" text-anchor="middle" class="donut-total">${money(total, symbol, 0)}</text></svg>`;
}

export function barChart(items, symbol) {
  const max = Math.max(...items.map((item) => Math.max(item.income, item.spent)), 100);
  const ceiling = Math.ceil(max / 2000) * 2000;
  const width = 560;
  const left = 48;
  const top = 14;
  const plotHeight = 176;
  const step = (width - left - 10) / items.length;
  const grids = Array.from({ length: 5 }, (_, i) => {
    const y = top + i * plotHeight / 4;
    const value = ceiling * (4 - i) / 4;
    return `<line x1="${left}" y1="${y}" x2="550" y2="${y}" stroke="#e8e9e1" stroke-dasharray="3 5"/><text x="37" y="${y + 4}" text-anchor="end" class="axis-label">${escapeHtml(symbol)}${value >= 1000 ? `${value / 1000}k` : value}</text>`;
  }).join('');
  const bars = items.map((item, i) => {
    const x = left + step * i + step / 2;
    const incomeHeight = item.income / ceiling * plotHeight;
    const spentHeight = item.spent / ceiling * plotHeight;
    return `<g><rect x="${x - 18}" y="${top + plotHeight - incomeHeight}" width="15" height="${incomeHeight}" rx="3" fill="${i === items.length - 1 ? '#355b49' : '#a8b7a0'}"><title>${monthLabel(item.month)} income: ${money(item.income, symbol)}</title></rect><rect x="${x + 3}" y="${top + plotHeight - spentHeight}" width="15" height="${spentHeight}" rx="3" fill="${i === items.length - 1 ? '#d4a45f' : '#e9d8bb'}"><title>${monthLabel(item.month)} spent: ${money(item.spent, symbol)}</title></rect><text x="${x}" y="216" text-anchor="middle" class="axis-label ${i === items.length - 1 ? 'axis-current' : ''}">${monthLabel(item.month, true)}</text></g>`;
  }).join('');
  return `<svg class="bar-chart" viewBox="0 0 560 230" role="img" aria-label="Income and expenses over the last six months">${grids}${bars}</svg>`;
}
