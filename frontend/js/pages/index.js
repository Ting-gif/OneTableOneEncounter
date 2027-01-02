import '../layout.js';
import { getUser } from '../auth.js';
import { dateValue } from '../datepicker.js';
import { getSessions, getStores, getScripts, getHosts } from '../data.js';
import { $, clearError, GENRES, icon, esc, money, cover, publicBadge, publicStatus, formatDate, timeRange, emptyState, param } from '../ui.js';

const STATUS_ICONS = { 招募中: 'hourglass-split', 已成團: 'check-circle-fill', 額滿: 'people-fill', 已截止: 'lock' };
let sessions = [];
let currentStatus = '全部';

// 首頁的按鈕依登入身分改變
const user = getUser();
if (user) $('#heroLogin').remove();
if (user?.role === 'host') {
  $('#hostCta').href = 'host-apply.html';
  $('#hostCta').textContent = '開團';
} else if (user?.role === 'player') {
  $('#hostCta').href = 'profile.html#applyHost';
  $('#hostCta').textContent = '申請成為主持人';
} else if (user?.role === 'store') {
  $('#hostCta').closest('.cta-band').remove();
}

function sessionCard(s) {
  const status = publicStatus(s);
  const seats = { 額滿: '已額滿', 已截止: '報名已截止' }[status] || `剩餘 <b>${s.remainingSeats}</b> 位`;
  return `
    <li><a class="scard ${status === '已截止' ? 'is-faded' : ''}" href="session.html?id=${s.id}">
      ${cover(s.script, publicBadge(s))}
      <div class="scard-body">
        <ul class="scard-meta">
          <li>${icon('calendar-event')}<span>${formatDate(s.startsAt)} ${timeRange(s)}</span></li>
          <li>${icon('shop')}<span>${esc(s.store.name)}・${esc(s.room.name)}</span></li>
          <li>${icon('person-badge')}<span>主持人 ${esc(s.host.nickname)}・${GENRES[s.script.genre]}・${s.maxPlayers} 人本</span></li>
        </ul>
        <div class="scard-foot"><span class="price">${money(s.price)}</span><span class="seats">${seats}</span></div>
      </div>
    </a></li>`;
}

function render() {
  const shown = sessions.filter((s) => currentStatus === '全部' || publicStatus(s) === currentStatus);
  $('#statusChips').innerHTML = ['全部', ...Object.keys(STATUS_ICONS)].map((status) => `
    <button class="chip" type="button" data-status="${status}" aria-pressed="${status === currentStatus}">
      ${STATUS_ICONS[status] ? icon(STATUS_ICONS[status]) : ''}${status}${status === '全部' ? ` ${sessions.length}` : ''}</button>`).join('');
  $('#sessionList').innerHTML = shown.map(sessionCard).join('');
  $('#sessionEmpty').hidden = shown.length > 0;
  const isFiltering = currentStatus !== '全部' || ['#fStore', '#fDate', '#fScript', '#fHost'].some((id) => $(id).value);
  $('#sessionEmpty').innerHTML = isFiltering
    ? emptyState('calendar-x', '目前沒有符合的場次', '換個日期、店家或狀態看看。')
    : emptyState('calendar-x', '目前沒有場次', '有場次開放報名時，會出現在這裡。');
}

$('#statusChips').addEventListener('click', (event) => {
  const button = event.target.closest('[data-status]');
  if (!button) return;
  currentStatus = button.dataset.status;
  render();
});

async function search() {
  sessions = await getSessions({
    storeId: $('#fStore').value, date: dateValue($('#fDate')), scriptId: $('#fScript').value, hostId: $('#fHost').value,
  });
  render();
}
$('#filterForm').addEventListener('submit', (event) => { event.preventDefault(); search(); });

// 清除：type="reset" 的按鈕會把四個欄位還原。下面的場次不動，等使用者再按「篩選」才更新
$('#filterForm').addEventListener('reset', () => clearError($('#fDate')));

// 篩選選單
const addOptions = (select, items, name) => select.insertAdjacentHTML('beforeend', items.map((item) => `<option value="${item.id}">${esc(item[name])}</option>`).join(''));
const [stores, scripts, hosts] = await Promise.all([getStores(), getScripts(), getHosts()]);
addOptions($('#fStore'), stores, 'name');
addOptions($('#fScript'), scripts, 'title');
addOptions($('#fHost'), hosts, 'nickname');
$('#fHost').value = param('hostId') || ''; // 從主持人介紹點過來：index.html?hostId=2
if (!$('#fHost').value) $('#fHost').value = ''; // 找不到這位主持人，就顯示全部

await search();

const all = param('hostId') ? await getSessions() : sessions;
$('#heroStats').innerHTML = [
  [stores.length, '合作店家'],
  [all.length, '近期場次'],
  [all.filter((s) => s.status === 'confirmed').length, '已成團'],
].map(([number, label]) => `<li><b>${number}</b><span>${label}</span></li>`).join('');

if (param('hostId')) $('#list').scrollIntoView();
