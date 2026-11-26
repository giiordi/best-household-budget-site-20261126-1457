export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (amount, symbol = '$', digits = 2) => `${amount < 0 ? '−' : ''}${escapeHtml(symbol)}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const plainMoney = (amount, symbol = '$') => `${amount < 0 ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const round = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
export const dateLabel = (date, options = { month: 'short', day: 'numeric' }) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', options);
export const monthLabel = (month, short = false) => new Date(`${month}-01T12:00:00`).toLocaleDateString('en-US', { month: short ? 'short' : 'long', ...(short ? {} : { year: 'numeric' }) });
export function shiftMonth(month, delta) {
  const [year, number] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, number - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
export const percent = (value, total) => total > 0 ? Math.round(value / total * 100) : 0;
export function csvText(rows) {
  return rows.map((row) => row.map((cell) => {
    let value = String(cell ?? '');
    if (/^[=+@\t\r]/.test(value) || (/^-/.test(value) && !/^-?\d+(\.\d+)?$/.test(value))) value = `'${value}`;
    return `"${value.replace(/"/g, '""')}"`;
  }).join(',')).join('\r\n');
}
export function download(name, contents, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
