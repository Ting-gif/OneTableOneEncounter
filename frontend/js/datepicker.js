// 日期欄位：點欄位跳出日曆，也可以直接輸入 2027/01/09。
// HTML 寫法：<div class="datefield"> 裡面放 <input data-date data-y-from="2026" data-y-to="2028">、日曆按鈕和 <div class="datepop" hidden>
import { icon, setError, clearError } from './ui.js';

const pad = (n) => String(n).padStart(2, '0');

function parse(text) {
  const match = (text || '').trim().match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), match[2] - 1, Number(match[3]));
  return date.getMonth() === match[2] - 1 ? date : null; // 擋掉 2/31 這種日期
}
const format = (d) => `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;

// 欄位內容轉成給後端的格式 2027-01-09，格式不對就是空字串
export function dateValue(input) {
  const date = parse(input.value);
  return date ? format(date).replaceAll('/', '-') : '';
}
export function setDate(input, date) {
  input.value = date ? format(new Date(date)) : '';
}

document.querySelectorAll('.datefield').forEach((field) => {
  const input = field.querySelector('[data-date]');
  const popup = field.querySelector('.datepop');
  const button = field.querySelector('.datefield-btn');
  let month; // 日曆目前顯示的月份（該月 1 號）

  const draw = () => {
    const selected = parse(input.value);
    const today = new Date().setHours(0, 0, 0, 0);
    const year = month.getFullYear();
    const blanks = '<span></span>'.repeat(month.getDay());
    const dayCount = new Date(year, month.getMonth() + 1, 0).getDate();
    const days = Array.from({ length: dayCount }, (_, i) => {
      const time = new Date(year, month.getMonth(), i + 1).getTime();
      const isSelected = selected?.getTime() === time;
      return `<button type="button" data-day="${i + 1}" class="${isSelected ? 'on' : ''} ${time === today ? 'today' : ''}" aria-pressed="${isSelected}">${i + 1}</button>`;
    }).join('');
    let years = '';
    for (let y = Number(input.dataset.yTo); y >= Number(input.dataset.yFrom); y--) years += `<option ${y === year ? 'selected' : ''}>${y}</option>`;

    popup.innerHTML = `
      <div class="datepop-head">
        <button type="button" data-move="-1" aria-label="上個月">${icon('chevron-left')}</button>
        <span class="datepop-ym"><select aria-label="年">${years}</select><b>${month.getMonth() + 1} 月</b></span>
        <button type="button" data-move="1" aria-label="下個月">${icon('chevron-right')}</button>
      </div>
      <div class="datepop-grid">${[...'日一二三四五六'].map((w) => `<small>${w}</small>`).join('')}${blanks}${days}</div>
      <div class="datepop-foot"><button type="button" data-today>今天</button><button type="button" data-clear>清除</button></div>`;
  };
  const showMonth = (date) => { month = new Date(date.getFullYear(), date.getMonth(), 1); draw(); };
  const close = () => { popup.hidden = true; };
  const open = () => {
    document.querySelectorAll('.datepop').forEach((other) => { other.hidden = true; });
    showMonth(parse(input.value) || parse(input.dataset.view) || new Date());
    popup.hidden = false;
  };
  const pick = (date) => {
    input.value = date ? format(date) : '';
    clearError(input);
    close();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  input.addEventListener('click', open);
  input.addEventListener('focus', open);
  input.addEventListener('input', () => {
    const date = parse(input.value);
    if (input.value.length >= 8 && !date) setError(input, '日期格式不對');
    else clearError(input);
    if (date) showMonth(date);
  });
  input.addEventListener('keydown', (event) => { if (['Escape', 'Enter', 'Tab'].includes(event.key)) close(); });
  button.addEventListener('click', () => (popup.hidden ? open() : close()));
  popup.addEventListener('mousedown', (event) => { if (!event.target.closest('select')) event.preventDefault(); });
  popup.addEventListener('change', (event) => {
    event.stopPropagation(); // 換年份不算選好日期
    showMonth(new Date(Number(event.target.value), month.getMonth(), 1));
  });
  popup.addEventListener('click', (event) => {
    event.stopPropagation(); // 日曆會重畫，不攔下來會被當成點到外面而關掉
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.move) showMonth(new Date(month.getFullYear(), month.getMonth() + Number(target.dataset.move), 1));
    else if (target.dataset.day) pick(new Date(month.getFullYear(), month.getMonth(), Number(target.dataset.day)));
    else if ('today' in target.dataset) pick(new Date());
    else pick(null);
  });
  document.addEventListener('click', (event) => { if (!field.contains(event.target)) close(); });
});
