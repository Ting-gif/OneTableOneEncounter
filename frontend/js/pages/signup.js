import '../layout.js';
import { getSession, createOrder, payOrder, canJoin } from '../data.js';
import { $, $$, esc, money, cover, formatDate, timeRange, errorNote, showErrors, param } from '../ui.js';

const session = await getSession(param('id')).catch(() => null);
if (!session || !canJoin(session)) {
  location.replace(session ? `session.html?id=${session.id}` : 'index.html');
  await new Promise(() => {}); // 正在換頁，後面的程式不用再跑
}

const emails = []; // 同行朋友的信箱
let seats = 1;

$('[data-session-link]').textContent = session.script.title;
$('[data-session-link]').href = `session.html?id=${session.id}`;
$('#backLink').href = `session.html?id=${session.id}`;
$('#remaining').textContent = session.remainingSeats;
$('#summary').innerHTML = `
  <div class="mini-cover">${cover(session.script)}<div><h3>${esc(session.script.title)}</h3><p>${formatDate(session.startsAt)} ${timeRange(session)}<br>${esc(session.store.name)}・${esc(session.room.name)}</p></div></div>
  <div class="sum-row"><span>每人價格</span><span class="price">${money(session.price)}</span></div>`;

function render() {
  $('#seatOut').textContent = seats;
  $('#minus').disabled = seats <= 1;
  $('#plus').disabled = seats >= session.remainingSeats;
  $('#sumSeats').textContent = seats;
  $('#sumTotal').innerHTML = money(session.price * seats); // 只給使用者看，實際金額由後端計算
  $('#friends').innerHTML = seats === 1
    ? '<p class="small-note mb-0">只有你一人，不用填同行帳號。</p>'
    : Array.from({ length: seats - 1 }, (_, i) => `
      <div class="mb-3"><label class="form-label" for="friend${i}">同行者 ${i + 1} 的帳號信箱</label>
      <input id="friend${i}" class="form-control" type="email" placeholder="friend@example.com" value="${esc(emails[i])}" data-friend="${i}"></div>`).join('');
}
$('#minus').addEventListener('click', () => { seats -= 1; render(); });
$('#plus').addEventListener('click', () => { seats += 1; render(); });
$('#friends').addEventListener('input', (event) => { emails[event.target.dataset.friend] = event.target.value; });
render();

$('#signupForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const friends = $$('[data-friend]').map((input) => input.value.trim());
  const showFriendErrors = (messages) => showErrors(event.target, Object.fromEntries(messages.map((message, i) => [`friend${i}`, message])));
  $('#formError').innerHTML = '';
  if (showFriendErrors(friends.map((email) => (email ? '' : '請填寫信箱')))) return;
  try {
    const order = await createOrder(session.id, friends);
    await payOrder(order.id); // 接上綠界後，這裡改成前往綠界付款頁
    location.href = `result.html?order=${order.id}`;
  } catch (error) {
    if (error.errors?.friendEmails) showFriendErrors(error.errors.friendEmails);
    else $('#formError').innerHTML = errorNote(error.message); // 不是哪一欄填錯，例如名額不夠
  }
});
