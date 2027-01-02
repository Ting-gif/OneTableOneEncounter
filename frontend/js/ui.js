// 各頁共用的畫面小工具：格式轉換、狀態標籤、封面、分頁等。

// ---------- 代碼對應的中文 ----------

export const GENRES = { mystery: '本格推理', emotional: '情感沉浸', faction: '機制陣營', horror: '恐怖驚悚', comedy: '歡樂', historical: '古風' };
export const EXPERIENCES = { first_time: '第一次玩', under_10: '玩過 1–10 本', under_50: '10–50 本', over_50: '50 本以上' };
export const TENDENCIES = { reasoning: '愛推理', acting: '愛演戲', chatting: '愛聊天', observing: '安靜觀察', story: '跟著劇情走' };
export const CONTENT_LIMITS = { gore: '血腥描寫', jump_scare: 'Jump scare', heartbreak: '情感虐心', touch: '肢體接觸' };
export const CROSS_GENDER = { yes: '可以', no: '不行', depends: '看角色' };

// ['mystery', 'horror'] → 本格推理、恐怖驚悚
export const labels = (map, codes) => (codes || []).map((code) => map[code]).join('、');

// ---------- 格式 ----------

// 使用者輸入的文字放進 innerHTML 前一定要先處理，避免被塞進惡意程式（XSS）
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const money = (n) => `NT$&nbsp;${n.toLocaleString('en-US')}`;

const pad = (n) => String(n).padStart(2, '0');

// 01/09（六）
export function formatDate(value) {
  const d = new Date(value);
  return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}（${'日一二三四五六'[d.getDay()]}）`;
}
export function formatTime(value) {
  const d = new Date(value);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
// 01/09 17:00
export const formatDateTime = (value) => `${formatDate(value).slice(0, 5)} ${formatTime(value)}`;
// 19:00–24:00
export const timeRange = (s) => `${formatTime(s.startsAt)}–${formatTime(s.endsAt).replace('00:00', '24:00')}`;
export const isToday = (value) => new Date(value).toDateString() === new Date().toDateString();

// ---------- 小元件（回傳 HTML 文字） ----------

export const icon = (name) => `<i class="bi bi-${name}" aria-hidden="true"></i>`;
// 頭像上的字：小明 → 明、阿哲 → 哲、Yuki → Y
export const avatar = (name, style = '') => `<span class="avatar" style="${style}">${esc((name || '').replace(/^[小阿老](?=.)/, '').slice(0, 1))}</span>`;
export const tags = (genres) => genres.map((g) => `<span class="tag">${GENRES[g]}</span>`).join(' ');
export const badge = (type, iconName, text) => `<span class="sb sb-${type}">${icon(iconName)}${text}</span>`;

// 公開頁的場次狀態
export function publicStatus(s) {
  if (new Date(s.deadlineAt) < new Date()) return '已截止';
  if (s.remainingSeats <= 0) return '額滿';
  return s.status === 'confirmed' ? '已成團' : '招募中';
}
export function publicBadge(s) {
  const status = publicStatus(s);
  return {
    招募中: () => badge('recruit', 'hourglass-split', status),
    已成團: () => badge('formed', 'check-circle-fill', `已成團・剩餘 ${s.remainingSeats} 位`),
    額滿: () => badge('full', 'people-fill', status),
    已截止: () => badge('closed', 'lock', status),
  }[status]();
}

// 主持人和店家後台的場次狀態
export function sessionBadge(s) {
  return {
    pending_review: badge('wait', 'hourglass-split', '待店家確認'),
    recruiting: badge('recruit', 'hourglass-split', '招募中'),
    confirmed: badge('formed', 'check-circle-fill', '已成團'),
    cancelled: badge('cancel', 'x-circle-fill', '已流團'),
    rejected: badge('reject', 'slash-circle', '已拒絕'),
  }[s.status];
}

export function orderBadge(status) {
  return {
    pending_payment: badge('pay', 'exclamation-circle', '待付款'),
    paid: badge('paid', 'credit-card-2-front', '已付款'),
    expired: badge('expired', 'clock-history', '已過期'),
    refunded: badge('refund', 'arrow-counterclockwise', '已退款'),
  }[status];
}

// 劇本封面：顏色和圖示依類型決定，少數劇本有自己的圖示
const COVERS = {
  mystery: ['#6EA8FF', 'search'], emotional: ['#9CC4FF', 'envelope-paper-heart'], historical: ['#B49CFF', 'flower1'],
  horror: ['#FF7A85', 'lightning'], faction: ['#5FD4A4', 'moon-stars'], comedy: ['#F5A35C', 'emoji-laughing'],
};
const COVER_ICONS = { 零點列車: 'train-front', 白鷺館殺人事件: 'feather' };

// 小封面只有標題；大封面傳入 top（狀態標籤），會再加上英文名
export function cover(script, top = '', style = '', titleStyle = '', iconStyle = '') {
  const [tone, defaultIcon] = COVERS[script.genre];
  const en = top && script.titleEn ? `<span class="cover-en">${esc(script.titleEn)}</span>` : '';
  return `<div class="cover" style="--tone:${tone};${style}">${top}<p class="cover-title" style="${titleStyle}">${esc(script.title)}${en}</p>
    <i class="bi bi-${COVER_ICONS[script.title] || defaultIcon} bi-cover" style="${iconStyle}" aria-hidden="true"></i></div>`;
}

// 成團進度條
export function meter(s, style = '') {
  const percent = Math.min(100, Math.round((s.paidCount / s.minPlayers) * 100));
  return `<div class="meter ${percent === 100 ? 'ok' : ''}" style="${style}" role="progressbar" aria-label="成團進度 ${s.paidCount}/${s.minPlayers}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><i style="width:${percent}%"></i></div>`;
}

// 沒有資料時的提示
export const emptyState = (iconName, title, text, link = '') => `
  <div class="locked">${icon(iconName)}<p class="m-0"><b class="text-ink">${title}</b><br>${text}</p>${link}</div>`;

// 不屬於任何一個欄位的錯誤，例如名額不夠
export const errorNote = (message) => `<div class="note note-bad mt-3" role="alert">${icon('x-circle')}<p>${esc(message)}</p></div>`;

// ---------- 欄位的錯誤提示 ----------
// 提示放在欄位名稱的右邊，不會把下面的內容往下推。
// 找名稱的方式：<label for="欄位id">，不是輸入欄位的話在標題寫 data-label-for="欄位id"

const labelOf = (id) => document.querySelector(`label[for="${id}"], [data-label-for="${id}"]`);

export function clearError(field) {
  labelOf(field.id)?.querySelector('.field-error')?.remove();
  field.classList.remove('is-invalid');
  field.removeAttribute('aria-invalid');
}

export function setError(field, message) {
  clearError(field);
  labelOf(field.id).insertAdjacentHTML('beforeend', `<span class="field-error" title="${esc(message)}">${icon('exclamation-circle')}<span>${esc(message)}</span></span>`);
  field.classList.add('is-invalid');
  field.setAttribute('aria-invalid', 'true');
}

// 送出表單時用。errors 是 { 欄位id: 錯誤文字 }，文字是空的代表沒有錯。
// 有錯就顯示提示、捲到第一個有錯的欄位，並回傳 true
export function showErrors(form, errors) {
  form.querySelectorAll('.is-invalid').forEach(clearError);
  Object.entries(errors).forEach(([id, message]) => { if (message) setError(document.getElementById(id), message); });
  const first = form.querySelector('.is-invalid');
  if (!first) return false;
  labelOf(first.id).scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (!first.matches('[data-date]')) first.focus({ preventScroll: true }); // 日期欄位一 focus 就會跳出日曆，所以不做
  return true;
}

// 開始修改欄位，提示就消失（日期欄位由 datepicker.js 處理）
['input', 'change'].forEach((type) => document.addEventListener(type, ({ target }) => {
  if (target.matches('.is-invalid:not([data-date])')) clearError(target);
}));

// 數字欄位填得比 min 小（例如負數），離開欄位時自動改成 min。人數的 min 是 1，金額的 min 是 0。
// 清空不會自動補，送出時才提示要填
document.addEventListener('change', ({ target }) => {
  if (!target.matches('input[type="number"][min]') || target.value === '') return;
  if (Number(target.value) >= Number(target.min)) return;
  target.value = target.min;
  target.dispatchEvent(new Event('input', { bubbles: true })); // 讓頁面重新計算，例如每人價格
});

// ---------- 互動 ----------

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];

// 網址 ?id=3 裡的值
export const param = (name) => new URLSearchParams(location.search).get(name);

let toastTimer;
export function showToast(message, iconName = 'check-circle') {
  let toast = $('.toast-tip');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-tip';
    toast.setAttribute('role', 'status');
    document.body.append(toast);
  }
  toast.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  requestAnimationFrame(() => toast.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), 2400);
}

// 手機沒有滑鼠：手指一碰到 .btn-soft 就變色，放開後再恢復
document.addEventListener('touchstart', ({ target }) => target.closest('.btn-soft')?.classList.add('is-pressed'), { passive: true });
['touchend', 'touchcancel'].forEach((type) => document.addEventListener(type, () => {
  setTimeout(() => $$('.btn-soft.is-pressed').forEach((button) => button.classList.remove('is-pressed')), 200);
}));

// 有 data-todo 的按鈕：功能還沒做，按了顯示提示
document.addEventListener('click', (event) => {
  if (event.target.closest('[data-todo]')) showToast('這個功能還在開發中', 'tools');
});

// 一組選項按鈕（圓角標籤）。type 是 radio 或 checkbox，selected 是已選的代碼
export function optionGroup(type, name, options, selected = []) {
  return Object.entries(options).map(([value, label]) => `
    <label class="opt"><input type="${type}" name="${name}" value="${value}" ${selected.includes(value) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('');
}
export const checkedValues = (name) => $$(`input[name="${name}"]:checked`).map((input) => input.value);

// 表格分頁，一頁 size 筆
export function paginate(rows, size, nav) {
  const pages = Math.ceil(rows.length / size);
  if (pages < 2) return;
  const go = (page) => {
    rows.forEach((row, i) => { row.hidden = Math.floor(i / size) + 1 !== page; });
    const numbers = Array.from({ length: pages }, (_, i) => `
      <button type="button" class="pg" data-page="${i + 1}" aria-label="第 ${i + 1} 頁" aria-current="${i + 1 === page ? 'page' : 'false'}">${i + 1}</button>`).join('');
    nav.innerHTML = `
      <span class="pager-info small-note">第 ${(page - 1) * size + 1}–${Math.min(page * size, rows.length)} 筆，共 ${rows.length} 筆</span>
      <div class="pager-btns">
        <button type="button" class="pg" data-page="${page - 1}" aria-label="上一頁" ${page === 1 ? 'disabled' : ''}>${icon('chevron-left')}</button>
        ${numbers}
        <button type="button" class="pg" data-page="${page + 1}" aria-label="下一頁" ${page === pages ? 'disabled' : ''}>${icon('chevron-right')}</button>
      </div>`;
  };
  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (button) go(Number(button.dataset.page));
  });
  go(1);
}
