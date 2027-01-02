import { updatePendingCount } from '../layout.js';
import { getPendingSessions, getHostApplications, reviewSession } from '../data.js';
import { $, GENRES, icon, esc, money, avatar, tags, badge, sessionBadge, formatDate, formatDateTime, timeRange, emptyState, showToast } from '../ui.js';

const field = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;

// 一筆申請：點標題展開，左邊詳情、右邊審核按鈕
const item = ({ id, open, name, title, subtitle, status, details, actions }) => `
  <div class="accordion-item">
    <h3 class="accordion-header"><button class="accordion-button ${open ? '' : 'collapsed'}" type="button" data-bs-toggle="collapse" data-bs-target="#${id}" aria-expanded="${open}" aria-controls="${id}">
      <span class="d-flex flex-wrap align-items-center gap-3 w-100 pe-3">${avatar(name, 'width:2.75rem;height:2.75rem;font-size:1rem')}<span><b class="serif" style="font-size:1.125rem">${esc(title)}</b><br><span class="small-note">${subtitle}</span></span><span class="ms-auto">${status}</span></span></button></h3>
    <div id="${id}" class="accordion-collapse collapse ${open ? 'show' : ''}"><div class="accordion-body pb-4"><div class="row g-4">
      <div class="col-lg-7"><dl class="dl">${details}</dl></div>
      <div class="col-lg-5"><div class="buy">${actions}</div></div>
    </div></div></div>
  </div>`;

const sessionItem = (s, i) => item({
  id: `session${s.id}`,
  open: i === 0,
  name: s.host.nickname,
  title: s.script.title,
  subtitle: `主持人 ${esc(s.host.nickname)}・流團率 ${s.host.cancelRate}%・${esc(s.room.name)} ${formatDate(s.startsAt)} ${esc(s.slotName)}`,
  status: sessionBadge(s),
  details: [
    field('主持人', `${esc(s.host.nickname)}・主持 ${s.host.hostedCount} 場・流團率 <b class="text-ink">${s.host.cancelRate}%</b>`),
    field('劇本', `${esc(s.script.title)}（${GENRES[s.script.genre]}）`),
    field('包廂時段', `${esc(s.room.name)}・${formatDate(s.startsAt)} ${esc(s.slotName)} ${timeRange(s)}`),
    field('人數', `上限 ${s.maxPlayers} 人，最低 ${s.minPlayers} 人成團`),
    field('成團截止', formatDateTime(s.deadlineAt)),
    field('每人價格', `<span class="price">${money(s.price)}</span>（場地費 ${money(s.venueFee)} ＋ 主持費 ${money(s.hostFee)}）`),
    field('送出時間', formatDateTime(s.createdAt)),
  ].join(''),
  actions: `
    <button class="btn btn-primary btn-lg w-100" type="button" data-approve="${s.id}">同意，開始招募</button>
    <p class="small-note mt-2">同意後場次改為 ${badge('recruit', 'hourglass-split', '招募中')}，玩家就能報名。</p>
    <label class="form-label mt-2" for="reason${s.id}">拒絕原因（選填，會告訴主持人）</label><textarea id="reason${s.id}" class="form-control" rows="2" maxlength="200" placeholder="例如：該時段已保留給包場"></textarea>
    <button class="btn btn-outline-danger w-100 mt-2" type="button" data-reject="${s.id}">拒絕，釋放時段</button>`,
});

// 主持人申請的 API 還沒排進來，按鈕先顯示「還在開發中」
const hostItem = (a, i) => item({
  id: `host${a.id}`,
  open: i === 0,
  name: a.nickname,
  title: a.nickname,
  subtitle: `${formatDateTime(a.createdAt)} 送出`,
  status: badge('wait', 'hourglass-split', '待審核'),
  details: [
    field('自我介紹', esc(a.intro)),
    field('帶團經驗', esc(a.experience)),
    field('擅長類型', tags(a.genres)),
    field('玩家紀錄', `在本平台玩過 ${a.playedCount} 場，出席 ${a.attendedCount} 場`),
  ].join(''),
  actions: `
    <button class="btn btn-primary btn-lg w-100" type="button" data-todo>同意</button>
    <p class="small-note mt-2">同意後，對方就能在你的店開場次。</p>
    <label class="form-label mt-2" for="hostReason${a.id}">退回原因（會告訴申請人）</label><textarea id="hostReason${a.id}" class="form-control" rows="2" maxlength="200" placeholder="例如：請補充主持過的劇本"></textarea>
    <button class="btn btn-outline-danger w-100 mt-2" type="button" data-todo>退回</button>`,
});

const list = (items, toHtml, emptyText) => (items.length ? `<div class="accordion faq-list">${items.map(toHtml).join('')}</div>` : emptyState('inbox', '目前沒有待審核的申請', emptyText));

async function render() {
  const [sessions, hosts] = await Promise.all([getPendingSessions(), getHostApplications()]);
  $('#countS').textContent = sessions.length;
  $('#countH').textContent = hosts.length;
  $('#sessionApps').innerHTML = list(sessions, sessionItem, '主持人送出場次申請後，會出現在這裡。');
  $('#hostApps').innerHTML = list(hosts, hostItem, '玩家申請成為主持人後，會出現在這裡。');
}

$('#sessionApps').addEventListener('click', async (event) => {
  const { approve, reject } = event.target.dataset;
  if (!approve && !reject) return;
  if (approve) await reviewSession(approve, true);
  else await reviewSession(reject, false, $(`#reason${reject}`).value.trim());
  await render();
  updatePendingCount();
  showToast(approve ? '已同意，場次開始招募' : '已拒絕，時段已釋放');
});

function showTab(isHost) {
  $('#tabS').setAttribute('aria-selected', String(!isHost));
  $('#tabH').setAttribute('aria-selected', String(isHost));
  $('#paneS').hidden = isHost;
  $('#paneH').hidden = !isHost;
}
$('#tabS').addEventListener('click', () => showTab(false));
$('#tabH').addEventListener('click', () => showTab(true));

await render();
