// 所有頁面都從這裡拿資料，頁面本身不知道資料是假的還是真的。
// 現在的資料來自 mock-data.js（除了測試帳號都是空的）和你在畫面上新增的內容。後端做好一支 API，就換掉一個函式，頁面不用改。例如：
//
//   import { request } from './api.js';
//   export const getSession = (id) => request(`/api/sessions/${id}`);
//
// 成功就回傳資料；失敗就丟出 Error，message 是給使用者看的文字，code 是錯誤代碼（跟 api.js 一樣）。
// 如果是某個欄位填錯，errors 會寫是哪一欄，例如 { deadlineAt: '不能早於現在' }，頁面會顯示在那一欄的名稱旁邊。
import mock from './mock-data.js';
import { getUser, setUser, clearUser } from './auth.js';

// ---------- 暫時存在瀏覽器的資料（全部換成 API 後，這一段可以刪掉） ----------

const original = JSON.stringify(mock);
const saved = JSON.parse(localStorage.getItem('mockDb'));
const isCurrent = saved?.original === original;
const db = isCurrent ? saved.db : JSON.parse(original);
const save = () => localStorage.setItem('mockDb', JSON.stringify({ original, db }));

// mock-data.js 改過了：清掉瀏覽器裡的舊資料，登入的人也換成新的內容
if (saved && !isCurrent) {
  localStorage.removeItem('mockDb');
  const user = db.users.find((item) => item.id === getUser()?.id && item.role);
  if (user) setUser(user);
  else clearUser();
}

function fail(code, message, errors = {}) {
  throw Object.assign(new Error(message), { code, errors });
}
const byId = (list, id) => list.find((item) => item.id === Number(id));
const sum = (list, fn) => list.reduce((total, item) => total + fn(item), 0);
const overlaps = (a, b) => new Date(a.startsAt) < new Date(b.endsAt) && new Date(b.startsAt) < new Date(a.endsAt);
const nextId = (list) => Math.max(0, ...list.map((item) => item.id)) + 1;
const randomCode = () => Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');

const ordersOf = (sessionId, ...statuses) => db.orders.filter((o) => o.sessionId === sessionId && statuses.includes(o.status));
const findStoreByRoom = (roomId) => db.stores.find((store) => store.rooms.some((room) => room.id === roomId));
const occupiesRoom = (s) => ['pending_review', 'recruiting', 'confirmed'].includes(s.status);

// 主持人還沒填主持人檔案時的內容
const EMPTY_HOST = { startedYear: null, hostedCount: 0, cancelRate: 0, genres: [], intro: '', experiences: [] };

function hostView(userId) {
  const user = byId(db.users, userId);
  return { id: userId, nickname: user.nickname, ...EMPTY_HOST, ...db.hostProfiles.find((p) => p.userId === userId) };
}

function hasPlayed(userId, scriptId) {
  return db.orders.some((o) => byId(db.sessions, o.sessionId).scriptId === scriptId
    && o.seats.some((seat) => seat.userId === userId && seat.checkedInAt));
}

// 一個場次完整的資料：把劇本、店家、包廂、主持人和人數都放進來
function sessionView(s) {
  const { rooms, ...store } = findStoreByRoom(s.roomId);
  // 流團的訂單已經退款，但還是要顯示當時有幾個人付款
  const paidCount = sum(ordersOf(s.id, 'paid', ...(s.status === 'cancelled' ? ['refunded'] : [])), (o) => o.seats.length);
  const pendingCount = sum(ordersOf(s.id, 'pending_payment'), (o) => o.seats.length);
  return {
    ...s,
    price: s.venueFee + s.hostFee,
    paidCount,
    pendingCount,
    remainingSeats: s.maxPlayers - paidCount - pendingCount,
    script: byId(db.scripts, s.scriptId),
    store,
    room: byId(rooms, s.roomId),
    host: hostView(s.hostId),
  };
}

function orderView(o) {
  const session = sessionView(byId(db.sessions, o.sessionId));
  const me = getUser().id;
  return {
    ...o,
    session,
    seatCount: o.seats.length,
    totalAmount: session.price * o.seats.length,
    seats: o.seats.map((seat) => {
      const { nickname, email } = byId(db.users, seat.userId);
      // 玩家之間看不到彼此的名字，同行朋友只給當初填的信箱
      return seat.userId === me ? { ...seat, nickname, email } : { ...seat, email };
    }),
  };
}

const byStartTime = (a, b) => new Date(a.startsAt) - new Date(b.startsAt);

// ---------- 登入與個人資料 ----------

// Google 登入。回傳的 role 是 null 代表第一次登入，要先補資料
export async function loginWithGoogle() {
  return byId(db.users, 20);
}

// 驗收帳號登入。示意版只看信箱，密碼不會檢查
export async function loginWithPassword(email, password) {
  const user = db.users.slice(0, 3).find((u) => u.email === email.trim().toLowerCase());
  if (!user || !password) fail('INVALID_CREDENTIALS', '帳號或密碼錯誤');
  return user;
}

// 第一次登入補資料，完成後身分就是玩家
export async function completeFirstLogin(userId, data) {
  const user = Object.assign(byId(db.users, userId), data, { role: 'player' });
  save();
  return user;
}

export async function getMe() {
  return byId(db.users, getUser().id);
}

export async function updateMe(data) {
  const user = Object.assign(byId(db.users, getUser().id), data);
  save();
  setUser(user);
  return user;
}

// ---------- 公開資料 ----------

export async function getStores() {
  return db.stores;
}

export async function getScripts() {
  return db.scripts;
}

export async function getHosts() {
  return db.hostProfiles.map((p) => hostView(p.userId));
}

// 首頁的場次列表，可以用店家、日期（2027-01-09）、劇本、主持人篩選
export async function getSessions({ storeId, date, scriptId, hostId } = {}) {
  const today = new Date().setHours(0, 0, 0, 0);
  return db.sessions
    .filter((s) => ['recruiting', 'confirmed'].includes(s.status) && new Date(s.startsAt) >= today)
    .map(sessionView)
    .filter((s) => (!storeId || s.store.id === Number(storeId))
      && (!date || s.startsAt.startsWith(date))
      && (!scriptId || s.scriptId === Number(scriptId))
      && (!hostId || s.hostId === Number(hostId)))
    .sort(byStartTime);
}

export async function getSession(id) {
  const session = byId(db.sessions, id);
  if (!session) fail('NOT_FOUND', '找不到這個場次');
  const user = getUser();
  return { ...sessionView(session), playedBefore: Boolean(user) && hasPlayed(user.id, session.scriptId) };
}

// ---------- 玩家：報名與訂單 ----------

export async function getMyOrders() {
  const me = getUser().id;
  return db.orders.filter((o) => o.userId === me).map(orderView).sort((a, b) => byStartTime(b.session, a.session));
}

export async function getOrder(id) {
  const order = db.orders.find((o) => o.id === id && o.userId === getUser().id);
  if (!order) fail('NOT_FOUND', '找不到這筆訂單');
  return orderView(order);
}

export async function createOrder(sessionId, friendEmails) {
  const session = sessionView(byId(db.sessions, sessionId));
  const me = byId(db.users, getUser().id);
  const friends = friendEmails.map((email) => db.users.find((u) => u.email === email.trim().toLowerCase() && u.role && u.role !== 'store'));
  const conflictOf = (person) => db.orders.find((o) => ['paid', 'pending_payment'].includes(o.status)
    && o.seats.some((seat) => seat.userId === person.id)
    && overlaps(byId(db.sessions, o.sessionId), session));

  // errors.friendEmails 跟填的信箱順序一樣，沒有錯的是空字串
  const friendErrors = friends.map((friend, i) => {
    if (!friend) return '找不到這個帳號';
    if (friend.id === me.id) return '不用填自己';
    if (friends.indexOf(friend) < i) return '信箱重複了';
    return conflictOf(friend) ? '同時段已有場次' : '';
  });
  if (friendErrors.some(Boolean)) fail('FRIEND_INVALID', '同行朋友的信箱有問題。', { friendEmails: friendErrors });

  const people = [me, ...friends];
  if (!canJoin(session)) fail('SESSION_CLOSED', '這個場次已經不能報名了。');
  if (people.length > session.remainingSeats) fail('NOT_ENOUGH_SEATS', `名額不夠，目前剩 ${session.remainingSeats} 位。`);
  const conflict = conflictOf(me);
  if (conflict) {
    const { title } = byId(db.scripts, byId(db.sessions, conflict.sessionId).scriptId);
    fail('TIME_CONFLICT', `你同時段已經報名《${title}》，同一時段不能報兩場。`);
  }

  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const order = {
    id: `o${Date.now()}`, sessionId: session.id, status: 'pending_payment', userId: me.id, expiresAt,
    seats: people.map((p) => ({ userId: p.id, ticketCode: null, checkedInAt: null })),
  };
  db.orders.push(order);
  save();
  return orderView(order);
}

// 付款。示意版直接當作付款成功；接上綠界後，改成前往綠界的付款頁
export async function payOrder(id) {
  const order = db.orders.find((o) => o.id === id);
  order.status = 'paid';
  order.seats.forEach((seat) => { seat.ticketCode = `OT-${randomCode()}-${randomCode()}`; });
  save();
}

// ---------- 主持人 ----------

export async function getMyHostProfile() {
  return hostView(getUser().id);
}

export async function updateMyHostProfile(data) {
  const userId = getUser().id;
  const profile = db.hostProfiles.find((p) => p.userId === userId);
  if (profile) Object.assign(profile, data);
  else db.hostProfiles.push({ ...EMPTY_HOST, userId, ...data });
  save();
}

export async function getHostSessions() {
  return db.sessions.filter((s) => s.hostId === getUser().id).map(sessionView).sort((a, b) => byStartTime(b, a));
}

// 主持人看的場次：報名名單只有暱稱、付款狀態和玩家檔案，沒有真實姓名和電話
export async function getHostSession(id) {
  const session = byId(db.sessions, id);
  if (!session || session.hostId !== getUser().id) fail('NOT_FOUND', '找不到這個場次');
  const players = ordersOf(session.id, 'paid', 'pending_payment').flatMap((o) => o.seats.map((seat) => {
    const { nickname, profile } = byId(db.users, seat.userId);
    return { nickname, profile, orderStatus: o.status, playedBefore: hasPlayed(seat.userId, session.scriptId) };
  }));
  return { ...sessionView(session), players };
}

// 一間包廂的固定時段，依開始時間排序
const slotsOf = (roomId) => db.roomSlots.filter((slot) => slot.roomId === roomId).sort((a, b) => a.startTime.localeCompare(b.startTime));

// 某店家某一天，每間包廂的時段能不能借
export async function getRoomAvailability(storeId, date) {
  return byId(db.stores, storeId).rooms.map((room) => ({
    ...room,
    slots: slotsOf(room.id).map((slot) => {
      const time = slotTime(date, slot);
      const taken = db.sessions.find((s) => s.roomId === room.id && occupiesRoom(s) && overlaps(s, time));
      let unavailable = null;
      if (new Date(time.startsAt) < new Date()) unavailable = '已過';
      else if (taken) unavailable = taken.status === 'pending_review' ? '審核中' : '已借出';
      return { ...slot, unavailable };
    }),
  }));
}

function slotTime(date, slot) {
  const end = new Date(`${date}T${slot.endTime}`);
  if (slot.endTime <= slot.startTime) end.setDate(end.getDate() + 1);
  return { startsAt: `${date}T${slot.startTime}`, endsAt: end.toISOString() };
}

export async function createSession({ slotId, date, scriptId, minPlayers, maxPlayers, hostFee, deadlineAt }) {
  const slot = byId(db.roomSlots, slotId);
  const room = byId(findStoreByRoom(slot.roomId).rooms, slot.roomId);
  const time = slotTime(date, slot);
  if (maxPlayers > room.capacity) fail('VALIDATION_ERROR', `${room.name}最多坐 ${room.capacity} 人，請調整人數上限。`, { maxPlayers: `包廂最多 ${room.capacity} 人` });
  if (minPlayers < 1 || minPlayers > maxPlayers) fail('VALIDATION_ERROR', '最低開團人數要在 1 到人數上限之間。', { minPlayers: '要在 1 到上限之間' });
  if (new Date(deadlineAt) > new Date(time.startsAt)) fail('VALIDATION_ERROR', '成團截止不能晚於開場時間。', { deadlineAt: '不能晚於開場' });
  if (new Date(deadlineAt) < new Date()) fail('VALIDATION_ERROR', '成團截止不能早於現在。', { deadlineAt: '不能早於現在' });
  if (hostFee < 0) fail('VALIDATION_ERROR', '主持費不能小於 0。', { hostFee: '不能小於 0' });
  if (db.sessions.some((s) => occupiesRoom(s) && overlaps(s, time) && s.hostId === getUser().id)) {
    fail('TIME_CONFLICT', '你在這個時段已經有其他場次。', { slotId: '你這時段已有場次' });
  }
  db.sessions.push({
    id: nextId(db.sessions), hostId: getUser().id, roomId: room.id, scriptId, status: 'pending_review',
    slotName: slot.name, ...time, deadlineAt, minPlayers, maxPlayers, venueFee: slot.venueFee, hostFee,
    createdAt: new Date().toISOString(),
  });
  save();
}

// ---------- 店家 ----------

// 店家資料還沒填過時，先給空白的內容
function myStore() {
  const id = getUser().storeId;
  return byId(db.stores, id) || { id, name: '', address: '', phone: '', openingHours: '', rooms: [] };
}
const isMySession = (s) => myStore().rooms.some((room) => room.id === s.roomId);

// 店家資料，每間包廂底下都有自己的時段（依開始時間排序）
export async function getMyStore() {
  const store = myStore();
  return { ...store, rooms: store.rooms.map((room) => ({ ...room, slots: slotsOf(room.id) })) };
}

export async function updateMyStore(data) {
  const store = Object.assign(myStore(), data);
  if (!db.stores.includes(store)) db.stores.push(store); // 第一次填
  save();
}

// 檢查一個時段填得對不對，others 是同一間包廂的其他時段。回傳 { 欄位: 錯誤文字 }，沒有錯就是空的
function slotErrors(slot, others) {
  const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const range = ({ startTime, endTime }) => {
    const start = minutes(startTime);
    const end = minutes(endTime);
    return [start, end <= start ? end + 1440 : end]; // 結束比開始早，代表跨到隔天
  };
  if (!(slot.venueFee >= 0)) return { venueFee: '不能小於 0' };
  if (slot.startTime === slot.endTime) return { endTime: '不能跟開始一樣' };
  const [start, end] = range(slot);
  const clash = others.find((other) => {
    const [s, e] = range(other);
    // 時段每天重複，所以也要跟前一天、後一天比
    return [-1440, 0, 1440].some((shift) => start < e + shift && s + shift < end);
  });
  return clash ? { startTime: `和${clash.name}重疊` } : {};
}

function addSlot(roomId, { name, startTime, endTime, venueFee }) {
  db.roomSlots.push({ id: nextId(db.roomSlots), roomId, name, startTime, endTime, venueFee });
}

// 在一間包廂新增一個固定時段
export async function createRoomSlot(roomId, slot) {
  const errors = slotErrors(slot, slotsOf(roomId));
  if (Object.keys(errors).length) fail('SLOT_INVALID', '時段填得不對，請調整。', errors);
  addSlot(roomId, slot);
  save();
}

// 新增包廂，連同它的時段一次存好。errors.slots 跟 slots 的順序一樣
export async function createRoom({ name, capacity, slots }) {
  const { rooms } = myStore();
  const errors = {};
  if (rooms.some((room) => room.name === name)) errors.name = '這個名稱用過了';
  if (!Number.isInteger(capacity) || capacity < 1) errors.capacity = '要是正整數';
  const errorsOfSlots = slots.map((slot, i) => slotErrors(slot, slots.slice(0, i)));
  if (errorsOfSlots.some((item) => Object.keys(item).length)) errors.slots = errorsOfSlots;
  if (Object.keys(errors).length) fail('ROOM_INVALID', '包廂資料填得不對，請調整。', errors);

  const room = { id: nextId(db.stores.flatMap((store) => store.rooms)), name, capacity };
  rooms.push(room);
  slots.forEach((slot) => addSlot(room.id, slot));
  save();
  return room;
}

// 店家的場次列表（已同意的，不含待審核和已拒絕）
export async function getStoreSessions() {
  return db.sessions
    .filter((s) => isMySession(s) && !['pending_review', 'rejected'].includes(s.status))
    .map((s) => ({ ...sessionView(s), waitingCheckIn: sum(ordersOf(s.id, 'paid'), (o) => o.seats.filter((seat) => !seat.checkedInAt).length) }))
    .sort((a, b) => byStartTime(b, a));
}

// 店家看的場次：已付款人數達最低人數後，才有玩家的聯絡資料（players 是 null 代表還不能看）
export async function getStoreSession(id) {
  const session = byId(db.sessions, id);
  if (!session || !isMySession(session)) fail('NOT_FOUND', '找不到這個場次');
  const view = sessionView(session);
  const unlocked = session.status !== 'cancelled' && view.paidCount >= view.minPlayers;
  const players = ordersOf(session.id, 'paid').flatMap((o) => o.seats.map((seat) => {
    const { nickname, realName, phone, email, birthDate, profile } = byId(db.users, seat.userId);
    return { nickname, realName, phone, email, birthDate, profile, checkedInAt: seat.checkedInAt };
  }));
  return { ...view, players: unlocked ? players : null };
}

// 待審核的場次申請
export async function getPendingSessions() {
  return db.sessions.filter((s) => isMySession(s) && s.status === 'pending_review').map(sessionView).sort(byStartTime);
}

export async function reviewSession(id, approved, rejectReason = '') {
  Object.assign(byId(db.sessions, id), { status: approved ? 'recruiting' : 'rejected', rejectReason });
  save();
}

// 待審核的主持人申請（目前只展示畫面）
export async function getHostApplications() {
  return db.hostApplications.filter((a) => a.storeId === getUser().storeId);
}

// 用票券編號報到
export async function checkIn(ticketCode) {
  const order = db.orders.find((o) => o.seats.some((seat) => seat.ticketCode === ticketCode));
  if (!order) fail('TICKET_NOT_FOUND', '請確認編號有沒有打錯。');
  const session = sessionView(byId(db.sessions, order.sessionId));
  const seat = order.seats.find((item) => item.ticketCode === ticketCode);
  const opensAt = new Date(session.startsAt) - 24 * 60 * 60 * 1000;

  if (!isMySession(session)) fail('WRONG_STORE', `這張票券屬於${session.store.name}的場次。`);
  if (order.status !== 'paid') fail('NOT_PAID', '這筆訂單沒有完成付款，不能報到。');
  if (seat.checkedInAt) fail('ALREADY_CHECKED_IN', '這張票券已經核銷過。');
  if (Date.now() < opensAt || Date.now() > new Date(session.endsAt)) fail('NOT_IN_TIME', '開場前 24 小時到場次結束才能報到。');
  if (session.paidCount < session.minPlayers) fail('NOT_ENOUGH_PLAYERS', `已付款 ${session.paidCount} / ${session.minPlayers}，達到最低人數後才能報到。`);

  seat.checkedInAt = new Date().toISOString();
  save();
  return { nickname: byId(db.users, seat.userId).nickname, session };
}

// 場次現在能不能報名
export function canJoin(s) {
  return ['recruiting', 'confirmed'].includes(s.status) && s.remainingSeats > 0 && new Date(s.deadlineAt) > new Date();
}
