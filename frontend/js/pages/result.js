import '../layout.js';
import { getOrder } from '../data.js';
import { $, icon, esc, money, cover, badge, formatDate, timeRange, emptyState, param } from '../ui.js';

function render(order) {
  const s = order.session;
  const reached = s.paidCount >= s.minPlayers;
  const progress = `${s.paidCount} / ${s.minPlayers}`;
  $('#content').innerHTML = `
    <div><span class="result-icon">${icon('check-lg')}</span></div>
    <h1>報名成功</h1>
    <p class="text-sub">已付款 <span class="price">${money(order.totalAmount)}</span>，QR Code 會寄到每位參加者的信箱。</p>
    <ul class="mail-list">${order.seats.map((seat, i) => `<li>${icon('envelope-check')}<span>${i === 0 ? '你' : `同行者 ${i}`}・${esc(seat.email)}</span></li>`).join('')}</ul>
    <div class="panel text-start mb-4">
      <div class="mini-cover mb-0">${cover(s.script)}<div><h3>${esc(s.script.title)}</h3><p>${formatDate(s.startsAt)} ${timeRange(s)}・${esc(s.store.name)} ${esc(s.room.name)}</p>
        <p class="mt-2">${s.status === 'confirmed' ? badge('formed', 'check-circle-fill', '已成團') : badge('pending', 'hourglass', `等待成團 ${progress}`)}</p></div></div>
    </div>
    <div class="note text-start mb-4">${icon('info-circle')}<p>${s.status === 'confirmed' ? '這個場次已經確定開團。' : `目前成團進度 ${progress}，${reached ? '成團截止時就會確定開團。' : `還差 ${s.minPlayers - s.paidCount} 人。`}若最後人數不足，系統會自動流團並全額退款。`}</p></div>
    <div class="d-flex flex-wrap gap-2 justify-content-center"><a class="btn btn-primary btn-lg" href="my-orders.html#${order.id}">查看我的票券</a><a class="btn btn-outline-light btn-lg" href="index.html">回首頁</a></div>`;
}

try {
  const order = await getOrder(param('order'));
  if (order.status !== 'paid') throw new Error('這筆訂單還沒有完成付款');
  render(order);
} catch (error) {
  $('#content').innerHTML = emptyState('receipt', esc(error.message), '到「我的報名」確認訂單狀態。', '<a class="btn btn-outline-light btn-sm" href="my-orders.html">我的報名</a>');
}
