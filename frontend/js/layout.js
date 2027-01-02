// 每一頁共用的頁首和頁尾。選單依登入身分顯示，玩家看不到主持人和店家的選單。
// 每頁的 <body> 寫兩個屬性：
//   data-nav="my-orders.html"   選單裡要標示「目前在這裡」的項目
//   data-roles="player host"    哪些身分能看這一頁，沒寫就是公開頁面
import { getUser, logout, requireRole, loginUrl } from './auth.js';
import { getPendingSessions } from './data.js';
import { icon, avatar, esc } from './ui.js';

const { nav, roles } = document.body.dataset;
if (roles) await requireRole(...roles.split(' '));

const user = getUser();

// [連結, 圖示, 文字]
const PLAYER_NAV = [
  ['index.html', 'search', '找場次'],
  ['my-orders.html', 'journal-bookmark', '我的報名・票券'],
  ['profile.html', 'person-vcard', '個人資料'],
];
const NAVS = {
  player: PLAYER_NAV,
  host: [
    ['index.html', 'search', '找場次'],
    ['my-orders.html', 'journal-bookmark', '我的報名'],
    ['host-dashboard.html', 'collection', '我的場次'],
    ['host-apply.html', 'plus-circle', '開團'],
    ['profile.html', 'person-vcard', '個人資料'],
  ],
  store: [
    ['store-dashboard.html', 'shop', '店家首頁'],
    ['store-pending.html', 'inbox', '待審核'],
    ['store-settings.html', 'door-open', '包廂時段'],
    ['store-scan.html', 'qr-code-scan', '掃碼核銷'],
  ],
};
const items = NAVS[user?.role] || PLAYER_NAV;
const home = user?.role === 'store' ? 'store-dashboard.html' : 'index.html';

const brand = `
  <svg class="site-brand-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22" fill="none" stroke="#6EA8FF" stroke-width="1.6" opacity=".55"/><path d="M24 8 L37.9 16 V32 L24 40 L10.1 32 V16 Z" fill="none" stroke="#E2C68F" stroke-width="2" stroke-linejoin="round"/><path d="M24 15 L32 29 H16 Z" fill="none" stroke="#E2C68F" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 8 V15 M37.9 16 L32 29 M10.1 16 L16 29 M24 40 L32 29 M24 40 L16 29 M10.1 32 L16 29 M37.9 32 L32 29" stroke="#E2C68F" stroke-width="1.1" opacity=".7"/></svg>
  <span class="site-brand-text"><span class="site-brand-name">一桌一會</span><span class="site-brand-sub">One Table, One Encounter</span></span>`;

const navItem = ([href, iconName, text]) => `
  <li class="nav-item"><a class="nav-link ${href === nav ? 'active' : ''}" ${href === nav ? 'aria-current="page"' : ''} href="${href}">
    ${icon(iconName)}<span class="nav-text">${text}</span>${href === 'store-pending.html' ? ' <span class="nav-count" id="pendingCount" hidden></span>' : ''}</a></li>`;

function accountArea() {
  if (!user) {
    const isLoginPage = location.pathname.endsWith('login.html');
    return `<a class="btn btn-outline-light btn-sm" href="${isLoginPage ? 'login.html' : loginUrl()}">登入</a>`;
  }
  const name = `${avatar(user.nickname, 'width:2rem;height:2rem;font-size:.875rem;border-width:1px')}${esc(user.nickname)}`;
  const nameLink = user.role === 'store' ? `<span class="btn btn-text" style="cursor:default">${name}</span>` : `<a class="btn btn-text" href="profile.html">${name}</a>`;
  return `${nameLink}<button class="btn btn-text" type="button" id="logoutBtn">登出</button>`;
}

document.getElementById('siteHeader').innerHTML = `
  <nav class="navbar navbar-expand-lg" aria-label="主要導覽">
    <div class="container">
      <a class="navbar-brand site-brand" href="${home}">${brand}</a>
      <button class="navbar-toggler site-icon-btn d-lg-none" type="button" data-bs-toggle="collapse" data-bs-target="#siteNav" aria-controls="siteNav" aria-expanded="false" aria-label="開啟選單">${icon('list')}</button>
      <div id="siteNav" class="collapse navbar-collapse">
        <ul class="navbar-nav site-nav">${items.map(navItem).join('')}</ul>
        <div class="site-header-actions">${accountArea()}</div>
      </div>
    </div>
  </nav>`;

document.getElementById('siteFooter').innerHTML = `
  <div class="container">
    <div class="foot-grid">
      <div>
        <a class="site-brand" href="${home}">${brand}</a>
        <p>一張桌子，一個故事。主持人在合作店家開場次，玩家一次付清，人數不足自動退款。</p>
      </div>
      <div><h2>網站導覽</h2><ul>${items.map(([href, , text]) => `<li><a href="${href}">${text}</a></li>`).join('')}</ul></div>
    </div>
    <p class="foot-copy">© 2026 一桌一會 One Table, One Encounter</p>
  </div>`;

document.getElementById('logoutBtn')?.addEventListener('click', logout);

// 店家選單「待審核」旁邊的數字，審核完要再呼叫一次
export async function updatePendingCount() {
  const badge = document.getElementById('pendingCount');
  if (!badge) return;
  const count = (await getPendingSessions()).length;
  badge.textContent = count;
  badge.hidden = count === 0;
}
updatePendingCount();
