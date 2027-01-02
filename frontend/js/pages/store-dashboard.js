import '../layout.js';
import { getMyStore, getStoreSessions, getPendingSessions } from '../data.js';
import { $, icon, esc, sessionBadge, formatDate, isToday, emptyState } from '../ui.js';

const [store, sessions, pending] = await Promise.all([getMyStore(), getStoreSessions(), getPendingSessions()]);
const today = sessions.filter((s) => isToday(s.startsAt) && s.status !== 'cancelled');
const waiting = today.reduce((total, s) => total + s.waitingCheckIn, 0);

$('#subtitle').textContent = `${store.name ? `${store.name}・` : ''}今天 ${formatDate(new Date())}。點場次進到場次詳情。`;
$('#stats').innerHTML = `
  <li class="stat">${icon('calendar-check')}<b>${today.length}</b><span>今日場次</span></li>
  <li><a class="stat hov d-block text-decoration-none" style="color:inherit" href="store-pending.html">${icon('inbox')}<b>${pending.length}</b><span>待審核申請 →</span></a></li>
  <li class="stat">${icon('people')}<b>${waiting}</b><span>今日待報到人數</span></li>
  <li><a class="stat hov d-block text-decoration-none" style="color:inherit" href="store-scan.html">${icon('qr-code-scan')}<b>掃碼</b><span>開始核銷 →</span></a></li>`;

function row(s) {
  const cancelled = s.status === 'cancelled';
  const unlocked = !cancelled && s.paidCount >= s.minPlayers;
  return `
    <tr class="${cancelled ? 'is-faded' : ''}">
      <td data-l="場次"><a class="rowlink" href="store-session.html?id=${s.id}">${esc(s.script.title)}</a>${isToday(s.startsAt) ? ' <span class="tag ms-1">今天</span>' : ''}</td>
      <td data-l="時間">${formatDate(s.startsAt)}${esc(s.slotName)}</td>
      <td data-l="包廂">${esc(s.room.name)}</td>
      <td data-l="狀態">${sessionBadge(s)}</td>
      <td data-l="已付款／最低" class="num">${s.paidCount} / ${s.minPlayers}${cancelled ? '，已退款' : `・上限 ${s.maxPlayers}`}</td>
      <td data-l="玩家資料"><span class="small-note">${unlocked ? `${icon('unlock')} 可查看` : `${icon('lock')} 未達最低人數`}</span></td>
    </tr>`;
}

$('#sessionTable').innerHTML = sessions.length ? `
  <div class="tbl-wrap"><table class="tbl rwd">
    <thead><tr><th>場次</th><th>時間</th><th>包廂</th><th>狀態</th><th>已付款／最低</th><th>玩家資料</th></tr></thead>
    <tbody>${sessions.map(row).join('')}</tbody>
  </table></div>` : emptyState('calendar3', '還沒有場次', '主持人申請並經你同意的場次會出現在這裡。');
