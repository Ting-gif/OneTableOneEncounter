import '../layout.js';
import { getUser, loginUrl } from '../auth.js';
import { getSession, canJoin } from '../data.js';
import { $, $$, GENRES, icon, esc, money, avatar, tags, cover, meter, publicBadge, publicStatus, formatDate, formatTime, timeRange, emptyState, param } from '../ui.js';

const row = (iconName, label, value) => `<div><dt>${icon(iconName)}${label}</dt><dd>${value}</dd></div>`;

function signupButton(s, style) {
  const user = getUser();
  if (user?.role === 'store') return `<button class="btn btn-secondary ${style}" type="button" disabled>店家帳號不能報名</button>`;
  if (user?.id === s.hostId) return `<a class="btn btn-outline-light ${style}" href="host-session.html?id=${s.id}">管理這個場次</a>`;
  if (!canJoin(s)) return `<button class="btn btn-secondary ${style}" type="button" disabled>我要報名</button>`;
  const page = `signup.html?id=${s.id}`;
  return `<a class="btn btn-primary ${style}" href="${user ? page : loginUrl(page)}">我要報名</a>`;
}

function buyCard(s) {
  const status = publicStatus(s);
  const lack = s.minPlayers - s.paidCount;
  const hint = {
    額滿: '名額已滿。',
    已截止: '成團截止時間已過，不再開放報名。',
    已成團: `已確定開團，還能再加入 ${s.remainingSeats} 位。`,
  }[status];
  const progress = lack > 0 ? `再 ${lack} 人就成團` : '已達成團人數';
  return `
    <div class="buy ${status === '已截止' ? 'is-faded' : ''}">
      ${publicBadge(s)}
      <div class="buy-price"><span class="text-sub">每人</span><span class="price">${money(s.price)}</span></div>
      <div class="meter-head"><span>成團進度 <b class="num">${s.paidCount} / ${s.minPlayers}</b></span><span>剩餘名額 <b class="num">${s.remainingSeats}</b></span></div>
      ${meter(s)}
      <p class="deadline">${icon('hourglass-split')}<span>${hint || `成團截止 <b>${formatDate(s.deadlineAt)}${formatTime(s.deadlineAt)}</b>，${progress}`}</span></p>
      ${signupButton(s, 'btn-lg w-100')}
      ${!getUser() && canJoin(s) ? '<p class="small-note mt-2 mb-0 text-center">還沒登入？按下後會先到登入頁，登入後回到報名表。</p>' : ''}
    </div>`;
}

// 主持人介紹的內容：電腦版放在右欄，手機版放在點開的視窗
function hostIntro({ host }) {
  const years = host.startedYear ? `主持年資 ${new Date().getFullYear() - host.startedYear} 年` : '';
  return `
    <div class="person host-head">
      ${avatar(host.nickname)}
      <div><h2>主持人 ${esc(host.nickname)}</h2><p>${years}</p><div class="d-flex flex-wrap gap-2 mt-2">${tags(host.genres)}</div></div>
    </div>
    <p class="mt-3">${esc(host.intro || '這位主持人還沒有填寫介紹。')}</p>
    <ul class="stat-row host-stats">
      <li class="stat">${icon('collection')}<b>${host.hostedCount}</b><span>主持場次</span></li>
      <li class="stat">${icon('graph-down')}<b>${host.cancelRate}%</b><span>流團率（近一年因人數不足取消的比例）</span></li>
    </ul>
    ${host.experiences.length ? `<h3 class="panel-title host-sub">${icon('award')}經歷</h3>
    <ul class="check-list">${host.experiences.map((text) => `<li>${icon('dot')}${esc(text)}</li>`).join('')}</ul>` : ''}`;
}

const hostLink = (host, style) => `<a class="btn btn-outline-light btn-soft ${style}" href="index.html?hostId=${host.id}">看這位主持人的其他場次</a>`;

function hostModal(s) {
  return `
    <div class="modal fade" id="hostModal" tabindex="-1" aria-label="主持人介紹" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable"><div class="modal-content" style="background:#0F1A2E;border:1px solid var(--acc)">
      <div class="modal-header" style="border-color:var(--line)"><span class="small-note">主持人介紹</span><button class="btn-close host-close" type="button" data-bs-dismiss="modal" aria-label="關閉"></button></div>
      <div class="modal-body p-4">${hostIntro(s)}</div>
      <div class="modal-footer" style="border-color:var(--line)">${hostLink(s.host, '')}</div>
    </div></div></div>`;
}

// 電腦版右欄：比螢幕高時，捲到底才固定，整張都看得到；報名按鈕捲出畫面時，改由下方的報名列接手
function setupSide() {
  const side = $('.sticky-side');
  const bar = $('.mobile-bar');
  const place = () => {
    const spare = window.innerHeight - side.offsetHeight - bar.offsetHeight - 24;
    side.style.top = `${Math.min(120, spare)}px`; // 120 = 頁首的高度
  };
  new ResizeObserver(place).observe(side);
  window.addEventListener('resize', place);
  new IntersectionObserver(([entry]) => bar.classList.toggle('is-off', entry.isIntersecting), { rootMargin: '-110px 0px 0px' }).observe($('.buy .btn-lg'));
}

function render(s) {
  const { script, store, room, host } = s;
  document.title = `${script.title} 場次詳情｜一桌一會`;
  $$('[data-title]').forEach((el) => { el.textContent = script.title; });
  const scriptInfo = [
    GENRES[script.genre], `${script.maxPlayers} 人本（${script.minPlayers} 人可開）`, `建議 ${script.durationMinutes / 60} 小時`,
    script.minAge ? `${script.minAge} 歲以上` : '', script.beginnerFriendly ? '新手友善' : '',
  ].filter(Boolean).join('・');

  $('#content').innerHTML = `<div class="two-col">
    <div class="stack">
      ${cover(script, publicBadge(s), 'aspect-ratio:16/7;border:1px solid var(--line);border-radius:1.25rem', 'font-size:clamp(2rem,5vw,3rem)', 'font-size:3.5rem')}
      ${s.playedBefore ? `<div class="note note-warn">${icon('exclamation-triangle')}<p><b>你玩過這個劇本。</b>再報名會知道兇手喔。仍可報名。</p></div>` : ''}
      <div class="panel">
        <h2 class="panel-title">${icon('book')}劇本介紹</h2>
        <p>${esc(script.intro)}</p>
        <p class="mb-0 text-sub">${scriptInfo}</p>
      </div>
      <div class="panel">
        <h2 class="panel-title">${icon('calendar-event')}場次資訊</h2>
        <dl class="dl">
          ${row('calendar3', '日期', formatDate(s.startsAt))}
          ${row('clock', '時段', `${esc(s.slotName)} <span class="num">${timeRange(s)}</span>`)}
          ${row('shop', '店家', `${esc(store.name)}<br><span class="small-note">詳細見下方店家資訊</span>`)}
          ${row('door-open', '包廂', `${esc(room.name)}（可坐 ${room.capacity} 人）`)}
          ${row('people', '人數', `上限 ${s.maxPlayers} 人，最低 ${s.minPlayers} 人成團`)}
        </dl>
      </div>
      <div class="panel">
        <h2 class="panel-title">${icon('shop')}店家資訊</h2>
        <dl class="dl">
          ${row('shop-window', '店名', esc(store.name))}
          ${row('geo-alt', '地址', esc(store.address))}
          ${row('telephone', '電話', `<a class="num" href="tel:${esc(store.phone)}">${esc(store.phone)}</a>`)}
          ${store.openingHours ? row('clock-history', '營業時間', esc(store.openingHours)) : ''}
        </dl>
      </div>
      <button class="panel hov text-start w-100 d-lg-none" type="button" data-bs-toggle="modal" data-bs-target="#hostModal" style="color:inherit">
        <div class="person">${avatar(host.nickname)}<div><h3>主持人：${esc(host.nickname)}</h3><p>主持 ${host.hostedCount} 場・流團率 ${host.cancelRate}%${host.genres.length ? `・擅長 ${host.genres.map((g) => GENRES[g]).join('、')}` : ''}</p></div><span class="ms-auto small-note text-nowrap">看介紹 ${icon('box-arrow-up-right')}</span></div>
      </button>
      <div class="panel">
        <h2 class="panel-title">${icon('question-circle')}報名前你需要知道</h2>
        <dl class="dl">
          <div><dt>成團</dt><dd>成團截止時，已付款人數達 ${s.minPlayers} 人就成團；不足會自動流團，款項原路全額退回。</dd></div>
          <div><dt>付款</dt><dd>報名人一次付清所有席位，送出後 15 分鐘內完成付款，逾期名額釋放。</dd></div>
          <div><dt>報到</dt><dd>每位參加者會收到自己的 QR Code，開場前 24 小時起可到店報到。</dd></div>
        </dl>
      </div>
    </div>
    <aside class="sticky-side">
      ${buyCard(s)}
      <div class="panel mt-4 d-none d-lg-block">${hostIntro(s)}${hostLink(host, 'w-100 mt-4')}</div>
    </aside>
  </div>`;

  $('#modalArea').innerHTML = hostModal(s);
  $('#mobileBar').innerHTML = `
    <div class="mobile-bar is-off"><div class="container">
      <div class="mobile-bar-info"><p class="price mobile-bar-price">${money(s.price)}</p><p class="mobile-bar-timer">成團 ${s.paidCount}/${s.minPlayers}・剩 ${s.remainingSeats} 位</p></div>
      ${signupButton(s, '')}
    </div></div>`;
  setupSide();
}

try {
  const session = await getSession(param('id'));
  render(session);
} catch (error) {
  $('#content').innerHTML = emptyState('calendar-x', esc(error.message), '可能已經下架，看看其他場次。', '<a class="btn btn-outline-light btn-sm" href="index.html">去找場次</a>');
}
