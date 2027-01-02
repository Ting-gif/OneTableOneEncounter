import '../layout.js';
import { getUser } from '../auth.js';
import { getMyOrders, payOrder } from '../data.js';
import qrcode from '../vendor/qrcode.js';
import { $, icon, esc, money, cover, badge, orderBadge, formatDate, formatDateTime, timeRange, emptyState } from '../ui.js';

const isEnded = (o) => ['expired', 'refunded'].includes(o.status) || new Date(o.session.endsAt) < new Date();
const TABS = {
  全部: () => true,
  即將開始: (o) => !isEnded(o),
  已結束: isEnded,
};
let currentTab = '全部';
let orders = [];

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ scalable: true, margin: 0 });
}

const myTicket = (o) => o.seats.find((seat) => seat.userId === getUser().id);

function sessionStatus({ status, session: s }) {
  if (!['paid', 'refunded'].includes(status)) return '';
  const label = {
    confirmed: badge('formed', 'check-circle-fill', '已成團'),
    cancelled: badge('cancel', 'x-circle-fill', '已取消（流團）'),
    recruiting: badge('pending', 'hourglass', `等待成團 ${s.paidCount} / ${s.minPlayers}`),
  }[s.status];
  return `<span class="lbl">場次</span>${label}`;
}

function note(o) {
  const s = o.session;
  const ticket = myTicket(o);
  if (o.status === 'pending_payment') return `請在 ${formatDateTime(o.expiresAt)} 前完成付款`;
  if (o.status === 'expired') return '超過 15 分鐘未付款，名額已釋放';
  if (o.status === 'refunded') return `人數不足流團，款項已於 ${formatDateTime(o.refundedAt)} 原路退回`;
  if (ticket.checkedInAt) return `已於 ${formatDateTime(ticket.checkedInAt)} 報到`;
  if (s.status === 'confirmed') return '確定開團，開場前 24 小時可報到';
  return s.paidCount >= s.minPlayers ? '已達成團人數，截止時確定開團' : `還差 ${s.minPlayers - s.paidCount} 人成團`;
}

function ticketPanel(o) {
  const ticket = myTicket(o);
  return `
    <div id="ticket-${o.id}" class="collapse" style="grid-column:1/-1"><div class="ticket mt-3" style="border-style:dashed">
      <div class="ticket-main">
        ${ticket.checkedInAt ? badge('checked', 'check2-circle', '已報到') : badge('pending', 'circle', '未報到')}
        <dl class="dl mt-2">
          <div><dt>${icon('person')}參加者</dt><dd>${esc(ticket.nickname)}（你）${o.seatCount > 1 ? '・同行朋友的票券寄在他們自己的信箱' : ''}</dd></div>
          <div><dt>${icon('geo-alt')}地址</dt><dd>${esc(o.session.store.address)}</dd></div>
          <div><dt>${icon('info-circle')}報到</dt><dd>開場前 24 小時起，現場出示給店家掃碼</dd></div>
        </dl>
      </div>
      <div class="ticket-qr"><div class="qr" role="img" aria-label="票券 QR Code">${qrSvg(ticket.ticketCode)}</div><span class="ticket-no">${esc(ticket.ticketCode)}</span></div>
    </div></div>`;
}

function action(o) {
  if (o.status === 'pending_payment') return `<button class="btn btn-outline-warning btn-sm" type="button" data-pay="${o.id}">前往付款</button>`;
  if (o.status === 'expired') return `<a class="btn btn-outline-light btn-sm" href="session.html?id=${o.sessionId}">重新報名</a>`;
  if (o.status === 'paid') return `<button class="btn btn-outline-light btn-sm" type="button" data-bs-toggle="collapse" data-bs-target="#ticket-${o.id}" aria-expanded="false" aria-controls="ticket-${o.id}">${icon('qr-code')} 看票券</button>`;
  return '';
}

function orderCard(o) {
  const s = o.session;
  return `
    <article class="order ${isEnded(o) ? 'is-faded' : ''}" id="${o.id}">
      ${cover(s.script)}
      <div>
        <h3>${esc(s.script.title)}</h3>
        <p class="order-meta">${formatDate(s.startsAt)} ${timeRange(s)}・${esc(s.store.name)} ${esc(s.room.name)}・${o.seatCount} 席</p>
        <div class="order-badges"><span class="lbl">訂單</span>${orderBadge(o.status)}${sessionStatus(o)}</div>
        <p class="small-note mt-2 mb-0">${note(o)}</p>
      </div>
      <div class="order-act"><span class="price">${money(o.totalAmount)}</span>${action(o)}</div>
      ${o.status === 'paid' ? ticketPanel(o) : ''}
    </article>`;
}

function render() {
  $('#tabs').innerHTML = Object.entries(TABS).map(([name, filter]) => `
    <li role="presentation"><button type="button" role="tab" data-tab="${name}" aria-selected="${name === currentTab}">${name} ${orders.filter(filter).length}</button></li>`).join('');
  const shown = orders.filter(TABS[currentTab]);
  $('#orderList').innerHTML = shown.map(orderCard).join('')
    || emptyState('journal-bookmark', orders.length ? '這裡沒有訂單' : '你還沒有報名任何場次', '報名並付款後，訂單和票券會出現在這裡。', '<a class="btn btn-outline-light btn-sm" href="index.html">去找場次</a>');
}

$('#tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  currentTab = tab.dataset.tab;
  render();
});
$('#orderList').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-pay]');
  if (!button) return;
  await payOrder(button.dataset.pay); // 接上綠界後，這裡改成前往綠界付款頁
  location.href = `result.html?order=${button.dataset.pay}`;
});

orders = await getMyOrders();
render();

// 從報名結果頁過來（my-orders.html#訂單編號）：直接展開那張票券
const target = document.getElementById(`ticket-${location.hash.slice(1)}`);
if (target) {
  bootstrap.Collapse.getOrCreateInstance(target).show();
  target.closest('.order').scrollIntoView();
}
