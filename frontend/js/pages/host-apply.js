import '../layout.js';
import { dateValue } from '../datepicker.js';
import { getStores, getScripts, getRoomAvailability, createSession } from '../data.js';
import { $, GENRES, icon, esc, money, badge, formatDate, emptyState, errorNote, showErrors, clearError } from '../ui.js';

const [stores, scripts] = await Promise.all([getStores(), getScripts()]);
let store = stores[0]; // 還沒有店家時是 undefined
let rooms = [];
let selected = null; // 選好的時段：{ room, slot }

$('#aScript').innerHTML = scripts.map((s) => `<option value="${s.id}">${esc(s.title)}（${GENRES[s.genre]}・${s.minPlayers}–${s.maxPlayers} 人）</option>`).join('')
  || '<option value="">目前沒有劇本</option>';
// 09:00 到 23:30，每半小時一個
$('#aDlTime').innerHTML = Array.from({ length: 30 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
  .map((time) => `<option ${time === '12:00' ? 'selected' : ''}>${time}</option>`).join('');

const slotTime = (slot) => `${slot.startTime}–${slot.endTime.replace('00:00', '24:00')}`;

function renderStores() {
  $('#stores').innerHTML = stores.map((s) => `
    <button class="store-card text-start" type="button" data-store="${s.id}" aria-pressed="${s === store}">
      <h3>${esc(s.name)}</h3><p>${icon('geo-alt')} ${esc(s.address)}</p><p>${icon('door-open')} 包廂 ${s.rooms.length} 間</p></button>`).join('')
    || emptyState('shop', '目前沒有店家', '有合作店家後，會出現在這裡。');
}

function slotButton(slot) {
  const head = `<b>${esc(slot.name)}</b><span class="num">${slotTime(slot)}</span>`;
  if (slot.unavailable) return `<button class="slot" type="button" disabled>${head}${badge('closed', 'lock', slot.unavailable)}</button>`;
  return `<button class="slot" type="button" data-slot="${slot.id}" aria-pressed="${selected?.slot.id === slot.id}">${head}<span>每人場地費 <span class="price">${money(slot.venueFee)}</span></span></button>`;
}

function renderRooms() {
  $('#rooms').innerHTML = rooms.map((room) => `
    <div class="room"><h3>${esc(room.name)} <small>可坐 ${room.capacity} 人</small></h3>
      <div class="slots">${room.slots.map(slotButton).join('')}</div></div>`).join('')
    || `<p class="small-note">${!store ? '要先有店家，才能選時段。' : dateValue($('#aDate')) ? '這家店目前沒有包廂。' : '請先選日期。'}</p>`;
}

function renderSummary() {
  const date = dateValue($('#aDate'));
  const price = selected ? money(selected.slot.venueFee + Math.max(0, Number($('#aFee').value))) : '—';
  $('#aVenue').innerHTML = selected ? money(selected.slot.venueFee) : '—'; // 後端帶出來的，只顯示不能改
  $('#aPrice').innerHTML = price;
  $('#sumPrice').innerHTML = price;
  $('#sumStore').textContent = store ? store.name : '目前沒有店家';
  $('#sumSlot').innerHTML = selected
    ? `${formatDate(`${date}T00:00`)}${esc(selected.room.name)}<br>${esc(selected.slot.name)} ${slotTime(selected.slot)}`
    : '還沒選時段';
}

// 換店家或日期：重新查空時段，原本選的時段取消
async function loadRooms() {
  const date = dateValue($('#aDate'));
  selected = null;
  rooms = store && date ? await getRoomAvailability(store.id, date) : [];
  renderRooms();
  renderSummary();
}

function useScriptPlayers() {
  const script = scripts.find((s) => s.id === Number($('#aScript').value));
  if (!script) return; // 還沒有劇本
  $('#aMax').value = script.maxPlayers;
  $('#aMin').value = script.minPlayers;
}

$('#stores').addEventListener('click', (event) => {
  const button = event.target.closest('[data-store]');
  if (!button) return;
  store = stores.find((s) => s.id === Number(button.dataset.store));
  renderStores();
  loadRooms();
});
$('#rooms').addEventListener('click', (event) => {
  const button = event.target.closest('[data-slot]');
  if (!button) return;
  const room = rooms.find((r) => r.slots.some((slot) => slot.id === Number(button.dataset.slot)));
  selected = { room, slot: room.slots.find((slot) => slot.id === Number(button.dataset.slot)) };
  clearError($('#rooms'));
  renderRooms();
  renderSummary();
});
$('#aDate').addEventListener('change', () => {
  $('#aDlDate').value = $('#aDate').value; // 成團截止預設跟開場同一天
  loadRooms();
});
$('#aScript').addEventListener('change', useScriptPlayers);
$('#aFee').addEventListener('input', renderSummary);

$('#applyForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const deadlineDate = dateValue($('#aDlDate'));
  const main = $('#main'); // 時段在表單外面，所以從整頁找
  $('#formError').innerHTML = '';
  const hasError = showErrors(main, {
    stores: store ? '' : '目前沒有店家可以選',
    aScript: $('#aScript').value ? '' : '目前沒有劇本可以選',
    aDate: dateValue($('#aDate')) ? '' : '請選擇日期',
    rooms: selected ? '' : '請選一個空時段',
    aMax: $('#aMax').value ? '' : '請填寫',
    aMin: $('#aMin').value ? '' : '請填寫',
    aDlDate: deadlineDate ? '' : '請選擇日期',
    aFee: $('#aFee').value ? '' : '請填寫',
  });
  if (hasError) return;
  try {
    await createSession({
      slotId: selected.slot.id,
      date: dateValue($('#aDate')),
      scriptId: Number($('#aScript').value),
      minPlayers: Number($('#aMin').value),
      maxPlayers: Number($('#aMax').value),
      hostFee: Number($('#aFee').value),
      deadlineAt: `${deadlineDate}T${$('#aDlTime').value}`,
    });
    location.href = 'host-dashboard.html';
  } catch (error) {
    const { slotId, maxPlayers, minPlayers, deadlineAt, hostFee } = error.errors || {};
    const shown = showErrors(main, { rooms: slotId, aMax: maxPlayers, aMin: minPlayers, aDlDate: deadlineAt, aFee: hostFee });
    if (!shown) $('#formError').innerHTML = errorNote(error.message);
  }
});

useScriptPlayers();
renderStores();
await loadRooms();
