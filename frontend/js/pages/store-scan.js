import '../layout.js';
import { checkIn } from '../data.js';
import { $, icon, esc, formatDateTime, showErrors } from '../ui.js';

const ERROR_TITLES = {
  TICKET_NOT_FOUND: '找不到這張票券',
  WRONG_STORE: '不是本店的票券',
  NOT_PAID: '還沒付款',
  ALREADY_CHECKED_IN: '已經報到過',
  NOT_IN_TIME: '不在核銷時間',
  NOT_ENOUGH_PLAYERS: '場次未達最低人數',
};

function showResult(ok, title, text) {
  $('#scanOut').innerHTML = `
    <div class="scan-result ${ok ? '' : 'bad'}">${icon(ok ? 'check-circle-fill' : 'x-octagon-fill')}<div><h3>${ok ? '✓' : '✗'} ${title}</h3><p>${esc(text)}</p></div></div>`;
}

$('#scanForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = $('#token').value.trim().toUpperCase();
  if (showErrors(event.target, { token: code ? '' : '請輸入票券編號' })) return;
  try {
    const { nickname, session } = await checkIn(code);
    showResult(true, '報到成功', `${session.script.title}・${session.room.name}・${nickname}（${formatDateTime(session.startsAt)} 開場）`);
  } catch (error) {
    showResult(false, ERROR_TITLES[error.code] || '核銷失敗', error.message);
  }
  $('#token').value = '';
  $('#token').focus();
});
