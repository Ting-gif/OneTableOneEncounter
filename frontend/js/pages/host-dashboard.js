import '../layout.js';
import { getUser } from '../auth.js';
import { getHostSessions, getMyHostProfile } from '../data.js';
import { $, $$, icon, esc, avatar, meter, sessionBadge, formatDate, formatDateTime, emptyState, paginate } from '../ui.js';

const [sessions, profile] = await Promise.all([getHostSessions(), getMyHostProfile()]);

$('#myAvatar').outerHTML = avatar(getUser().nickname);

const isEnded = (s) => new Date(s.endsAt) < new Date();
const count = (status) => sessions.filter((s) => s.status === status && !isEnded(s)).length;
$('#stats').innerHTML = [
  ['hourglass-split', count('recruiting'), '招募中'],
  ['check-circle', count('confirmed'), '已成團'],
  ['inbox', count('pending_review'), '待店家確認'],
  ['graph-down', `${profile.cancelRate}%`, '我的流團率'],
].map(([iconName, number, label]) => `<li class="stat">${icon(iconName)}<b>${number}</b><span>${label}</span></li>`).join('');

function note(s) {
  switch (s.status) {
    case 'pending_review': return `${formatDateTime(s.createdAt)} 送出，等${esc(s.store.name)}確認`;
    case 'recruiting': return s.paidCount >= s.minPlayers ? '已達最低人數，截止時成團' : `成團截止 ${formatDateTime(s.deadlineAt)}`;
    case 'confirmed': return isEnded(s) ? '已開團完成' : '確定開團';
    case 'cancelled': return '人數不足，已全額退款';
    default: return `店家回覆：${esc(s.rejectReason || '沒有填寫原因')}`;
  }
}

const row = (s) => `
  <tr class="${['cancelled', 'rejected'].includes(s.status) ? 'is-faded' : ''}">
    <td data-l="場次"><div><a class="rowlink" href="host-session.html?id=${s.id}">${esc(s.script.title)}</a><div class="small-note">${esc(s.store.name)}・${esc(s.room.name)}</div></div></td>
    <td data-l="時間">${formatDate(s.startsAt)} ${esc(s.slotName)}</td>
    <td data-l="狀態">${sessionBadge(s)}</td>
    <td data-l="成團進度"><div class="d-flex align-items-center gap-2">${meter(s, 'min-width:6rem')}<span class="small-note num">${s.paidCount} / ${s.minPlayers}</span></div></td>
    <td data-l="備註" class="small-note">${note(s)}</td>
  </tr>`;

if (sessions.length) {
  $('#sessionTable').innerHTML = `
    <div class="tbl-wrap"><table class="tbl rwd">
      <thead><tr><th>場次</th><th>時間</th><th>狀態</th><th>成團進度</th><th>備註</th></tr></thead>
      <tbody>${sessions.map(row).join('')}</tbody>
    </table></div>`;
  paginate($$('#sessionTable tbody tr'), 5, $('#pager'));
} else {
  $('#sessionTable').innerHTML = emptyState('collection', '還沒有場次', '按「開團」選店家和時段，送出後會出現在這裡。', '<a class="btn btn-outline-light btn-sm" href="host-apply.html">開團</a>');
}
