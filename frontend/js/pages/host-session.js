import '../layout.js';
import { getHostSession } from '../data.js';
import { $, $$, EXPERIENCES, TENDENCIES, GENRES, CONTENT_LIMITS, CROSS_GENDER, labels, icon, esc, money, badge, orderBadge, meter, sessionBadge, formatDate, formatDateTime, timeRange, emptyState, param } from '../ui.js';

const field = (label, value) => `<div><dt>${label}</dt><dd>${esc(value || '—')}</dd></div>`;

const playerItem = (p, i) => `
  <div class="accordion-item">
    <h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#player${i}" aria-expanded="false" aria-controls="player${i}">
      <span class="d-flex flex-wrap align-items-center gap-2 w-100 pe-3"><b>${esc(p.nickname)}</b>${orderBadge(p.orderStatus)}${p.playedBefore ? badge('wait', 'exclamation-triangle', '玩過這個劇本') : ''}</span></button></h3>
    <div id="player${i}" class="accordion-collapse collapse"><div class="accordion-body pb-3"><dl class="pf">
      ${field('經驗', EXPERIENCES[p.profile.experience])}
      ${field('遊戲傾向', labels(TENDENCIES, p.profile.tendencies))}
      ${field('偏好類型', labels(GENRES, p.profile.genres))}
      ${field('不接受', labels(CONTENT_LIMITS, p.profile.contentLimits))}
      ${field('能否反串', CROSS_GENDER[p.profile.crossGender])}
      ${field('備註', p.profile.note)}
    </dl></div></div>
  </div>`;

function render(s) {
  $$('[data-title]').forEach((el) => { el.textContent = `${s.script.title}・場次管理`; });
  const played = s.players.filter((p) => p.playedBefore).map((p) => esc(p.nickname)).join('、');
  $('#content').innerHTML = `<div class="two-col">
    <div class="stack">
      <div>
        <h2 class="h4 serif mb-1">報名名單</h2>
        <p class="small-note mb-3">你看得到暱稱、付款狀態和玩家檔案；真實姓名與電話只有店家看得到。</p>
        ${s.players.length ? `<div class="accordion faq-list">${s.players.map(playerItem).join('')}</div>` : emptyState('people', '還沒有人報名', '有玩家報名後，名單和玩家檔案會出現在這裡。')}
      </div>
      ${played ? `<div class="note note-warn">${icon('exclamation-triangle')}<p>${played} 玩過《${esc(s.script.title)}》，報名時系統已經提醒。</p></div>` : ''}
    </div>
    <aside class="sticky-side stack">
      <div class="buy">
        ${sessionBadge(s)}
        <p class="serif mt-3 mb-1" style="font-size:1.25rem">${formatDate(s.startsAt)}${esc(s.slotName)}</p>
        <p class="small-note">${esc(s.store.name)}・${esc(s.room.name)}・<span class="num">${timeRange(s)}</span></p>
        <div class="meter-head mt-3"><span>成團進度（已付款）<b class="num">${s.paidCount} / ${s.minPlayers}</b></span><span>上限 <b class="num">${s.maxPlayers}</b></span></div>
        ${meter(s)}
        <p class="deadline">${icon('hourglass-split')}<span>成團截止 <b>${formatDateTime(s.deadlineAt)}</b></span></p>
        <div class="sum-row"><span>每人價格</span><span class="price">${money(s.price)}</span></div>
        <div class="sum-row"><span>主持費</span><span>${money(s.hostFee)} × 已付款人數</span></div>
      </div>
      ${s.status === 'rejected' ? `<div class="note note-bad">${icon('x-circle')}<p><b>店家沒有同意。</b>${esc(s.rejectReason || '沒有填寫原因')}</p></div>` : ''}
      ${s.status === 'recruiting' ? `<div class="note">${icon('robot')}<p>截止時已付款人數不到 ${s.minPlayers} 人，系統會自動流團，所有已付款玩家全額退款，不需要你手動處理。</p></div>` : ''}
    </aside>
  </div>`;
}

try {
  render(await getHostSession(param('id')));
} catch (error) {
  $('#content').innerHTML = emptyState('calendar-x', esc(error.message), '回到列表重新選一個場次。', '<a class="btn btn-outline-light btn-sm" href="host-dashboard.html">我的場次</a>');
}
