// 記住「現在是誰登入」，並依身分決定能看哪些頁面。
// 現在還沒有後端登入，所以只把登入的人存在瀏覽器。
// 接上後端後，這裡改成存 JWT。前端的檢查只是為了畫面，真正的權限一定要由後端檢查。

const KEY = 'currentUser';

// 每種身分登入後的第一頁
const HOME = { player: 'index.html', host: 'host-dashboard.html', store: 'store-dashboard.html' };

export function getUser() {
  return JSON.parse(localStorage.getItem(KEY));
}

export function setUser({ id, role, nickname, email, storeId }) {
  localStorage.setItem(KEY, JSON.stringify({ id, role, nickname, email, storeId }));
}

export function clearUser() {
  localStorage.removeItem(KEY);
}

export function logout() {
  clearUser();
  location.href = 'index.html';
}

// 去登入頁，登入後回到 page（沒寫就是目前這一頁）。首頁不用記，登入後會去該身分的第一頁
export function loginUrl(page = location.pathname.split('/').pop() + location.search) {
  return !page || page.startsWith('index.html') ? 'login.html' : `login.html?next=${encodeURIComponent(page)}`;
}

// 登入成功後要去哪裡：登入前的頁面，沒有才去該身分的第一頁
export function goAfterLogin(user) {
  const next = new URLSearchParams(location.search).get('next') || '';
  const isOurPage = /^[\w-]+\.html([?#].*)?$/.test(next); // 只接受自己網站的頁面，避免被導到別的網站
  const canUse = user.role !== 'store' || next.startsWith('store-'); // 店家只用後台
  location.replace(isOurPage && canUse ? next : HOME[user.role]);
}

// 沒登入就去登入頁；身分不對就回自己的第一頁
export async function requireRole(...roles) {
  const user = getUser();
  if (user && roles.includes(user.role)) return;
  location.replace(user ? HOME[user.role] : loginUrl());
  await new Promise(() => {}); // 正在換頁，後面的程式不用再跑
}
