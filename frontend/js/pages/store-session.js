import '../layout.js';
import { getStoreSession } from '../data.js';
import { $, $$, EXPERIENCES, CONTENT_LIMITS, labels, esc, badge, meter, sessionBadge, formatDate, formatTime, formatDateTime, emptyState, param } from '../ui.js';

function playerRow(p) {
  const limits = labels(CONTENT_LIMITS, p.profile.contentLimits);
  const profile = [EXPERIENCES[p.profile.experience], limits && `不接受${limits}`, p.profile.crossGender === 'no' && '不反串'].filter(Boolean).join('・');
  return `
    <tr>
      <td data-l="玩家"><div><b>${esc(p.nickname)}</b><div class="small-note">${esc(p.realName)}</div></div></td>
      <td data-l="聯絡資料"><div><span class="num">${esc(p.phone)}</span><div class="small-note">${esc(p.email)}</div></div></td>
      <td data-l="生日" class="num">${esc(p.birthDate?.replaceAll('-', '/'))}</td>
      <td data-l="玩家檔案" class="small-note">${esc(profile || '—')}</td>
      <td data-l="報到">${p.checkedInAt ? badge('checked', 'check2-circle', `已報到 ${formatTime(p.checkedInAt)}`) : badge('pending', 'circle', '未報到')}</td>
    </tr>`;
}

function playerTable(s) {
  if (!s.players) return emptyState('lock', `已付款 ${s.paidCount} / ${s.minPlayers}`, s.status === 'cancelled' ? '這個場次已經流團，不提供玩家資料。' : '達到最低人數後，才會顯示報名玩家的聯絡資料、檔案與報到狀態。');
  return `
    <div class="tbl-wrap"><table class="tbl rwd">
      <thead><tr><th>玩家</th><th>聯絡資料</th><th>生日</th><th>玩家檔案</th><th>報到</th></tr></thead>
      <tbody>${s.players.map(playerRow).join('')}</tbody>
    </table></div>`;
}

function render(s) {
  $$('[data-title]').forEach((el) => { el.textContent = `${s.script.title}・${formatDate(s.startsAt)}${s.slotName}`; });
  $('#subtitle').textContent = `${s.room.name}・主持人${s.host.nickname}。已付款人數達最低人數後，才看得到玩家的聯絡資料。`;
  $('#status').innerHTML = sessionBadge(s);
  $('#content').innerHTML = `
    <div class="col-lg-4"><div class="panel h-100">
      <div class="meter-head"><span>成團進度 <b class="num">${s.paidCount} / ${s.minPlayers}</b></span><span>上限 <b class="num">${s.maxPlayers}</b></span></div>
      ${meter(s)}
      <div class="sum-row mt-3"><span>已付款</span><span>${s.paidCount} 人</span></div>
      <div class="sum-row"><span>待付款</span><span>${s.pendingCount} 人</span></div>
      <div class="sum-row"><span>主持人</span><span>${esc(s.host.nickname)}</span></div>
      <div class="sum-row"><span>成團截止</span><span class="num">${formatDateTime(s.deadlineAt)}</span></div>
    </div></div>
    <div class="col-lg-8">${playerTable(s)}</div>`;
}

try {
  render(await getStoreSession(param('id')));
} catch (error) {
  $('#content').innerHTML = emptyState('calendar-x', esc(error.message), '回到列表重新選一個場次。');
}
