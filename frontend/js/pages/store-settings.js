import '../layout.js';
import { getMyStore, updateMyStore, createRoom, createRoomSlot } from '../data.js';
import { $, $$, icon, esc, money, emptyState, showErrors, showToast } from '../ui.js';

// ---------- 店家資料 ----------
const store = await getMyStore(); // 還沒填過的話，每一欄都是空的
$('#sName').value = store.name;
$('#sAddr').value = store.address;
$('#sTel').value = store.phone;

$('#storeForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = { name: $('#sName').value.trim(), address: $('#sAddr').value.trim(), phone: $('#sTel').value.trim() };
  const hasError = showErrors(event.target, {
    sName: data.name ? '' : '請填寫店名',
    sAddr: data.address ? '' : '請填寫地址',
    sTel: data.phone ? '' : '請填寫電話',
  });
  if (hasError) return;
  await updateMyStore(data);
  if (!$('#rooms .accordion-item')) await renderRooms(); // 更新空白時的說明
  showToast('已儲存店家資料');
});

// ---------- 一段時段的四個欄位（新增包廂、新增時段共用） ----------
// key 是欄位 id 的開頭，同一頁有好幾段時才不會重複
const slotFields = (key) => `
  <div class="row g-3">
    <div class="col-sm-6"><label class="form-label" for="${key}Name">時段名稱</label><input id="${key}Name" class="form-control" placeholder="例如：下午場"></div>
    <div class="col-sm-6"><label class="form-label" for="${key}Fee">每人場地費</label><input id="${key}Fee" class="form-control" type="number" min="0" placeholder="例如：200"></div>
    <div class="col-sm-6"><label class="form-label" for="${key}From">開始</label><input id="${key}From" class="form-control" type="time"></div>
    <div class="col-sm-6"><label class="form-label" for="${key}To">結束</label><input id="${key}To" class="form-control" type="time"></div>
  </div>`;

const readSlot = (key) => ({
  name: $(`#${key}Name`).value.trim(),
  startTime: $(`#${key}From`).value,
  endTime: $(`#${key}To`).value,
  venueFee: Number($(`#${key}Fee`).value),
});

// 沒填的欄位要顯示的提示
const required = (ids) => Object.fromEntries(ids.map((id) => [id, document.getElementById(id).value.trim() ? '' : '請填寫']));
const slotIds = (key) => ['Name', 'Fee', 'From', 'To'].map((field) => key + field);

// data.js 回傳的錯誤，換成欄位 id
const slotErrorIds = (key, { startTime, endTime, venueFee } = {}) => ({ [`${key}From`]: startTime, [`${key}To`]: endTime, [`${key}Fee`]: venueFee });

// ---------- 包廂列表：一間一列，點開才看到時段，一次只展開一間 ----------
const slotRow = (slot) => `
  <li><b>${esc(slot.name)}</b><span class="num">${slot.startTime}–${slot.endTime.replace('00:00', '24:00')}</span><span>每人 <span class="price">${money(slot.venueFee)}</span></span>
    <button class="btn btn-text btn-sm" type="button" data-todo aria-label="編輯${esc(slot.name)}">${icon('pencil')} 編輯</button></li>`;

const roomRow = (room, isOpen) => `
  <div class="accordion-item" id="room${room.id}">
    <h3 class="accordion-header"><button class="accordion-button ${isOpen ? '' : 'collapsed'}" type="button" data-bs-toggle="collapse" data-bs-target="#slots${room.id}" aria-expanded="${isOpen}" aria-controls="slots${room.id}">
      <b class="serif">${esc(room.name)}</b><span>${room.capacity} 人</span><span>${room.slots.length} 個時段</span></button></h3>
    <div id="slots${room.id}" class="accordion-collapse collapse ${isOpen ? 'show' : ''}" data-bs-parent="#rooms"><div class="accordion-body">
      <ul class="slot-list">${room.slots.map(slotRow).join('')}</ul>
      <button class="btn btn-text btn-sm" type="button" data-add-slot="${room.id}">${icon('plus-lg')} 新增時段</button>
    </div></div>
  </div>`;

// openId 是要展開的包廂，沒寫就全部收合
async function renderRooms(openId) {
  const { name, rooms } = await getMyStore();
  $('#addRoom').disabled = !name; // 要先有店家，才能新增包廂
  $('#rooms').innerHTML = rooms.map((room) => roomRow(room, room.id === openId)).join('')
    || emptyState('door-open', '目前沒有包廂', name ? '按「新增包廂」，填好名稱和提供的時段。' : '先填好上面的店家資料並儲存，就能新增包廂。');
}

// ---------- 新增時段：直接在展開的包廂底下填，一次只開一個表單 ----------
function closeSlotForm() {
  $('#slotForm')?.remove();
  $$('[data-add-slot]').forEach((button) => { button.hidden = false; });
}

$('#rooms').addEventListener('click', (event) => {
  if (event.target.closest('[data-cancel-slot]')) closeSlotForm();

  const button = event.target.closest('[data-add-slot]');
  if (!button) return;
  closeSlotForm();
  button.hidden = true;
  button.insertAdjacentHTML('afterend', `
    <form class="slot-block" id="slotForm" data-room="${button.dataset.addSlot}" novalidate>
      ${slotFields('ns')}
      <div class="form-actions mt-3">
        <button class="btn btn-primary" type="submit">儲存時段</button>
        <button class="btn btn-outline-light btn-filter" type="button" data-cancel-slot>取消</button>
      </div>
    </form>`);
  $('#nsName').focus();
});

// 表單是按了才產生的，所以在外層的列表監聽送出
$('#rooms').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const roomId = Number(form.dataset.room);
  if (showErrors(form, required(slotIds('ns')))) return;
  try {
    await createRoomSlot(roomId, readSlot('ns'));
    await renderRooms(roomId); // 列表重畫，表單也會跟著收掉
    showToast('已新增時段');
  } catch (error) {
    if (!showErrors(form, slotErrorIds('ns', error.errors))) showToast(error.message, 'x-circle');
  }
});

// ---------- 新增包廂：列表換成表單，存好或取消再換回來 ----------
function showRoomForm(show) {
  $('#roomForm').hidden = !show;
  $('#roomView').hidden = show;
  $('#roomPanel').scrollIntoView();
}

let slotCount = 0; // 只用來產生不重複的 id

function addSlotBlock() {
  slotCount += 1;
  const key = `rs${slotCount}`;
  $('#newSlots').insertAdjacentHTML('beforeend', `
    <div class="slot-block" data-key="${key}">
      ${slotFields(key)}
      <button class="btn btn-text btn-sm" type="button" data-remove-slot>${icon('trash')} 移除這一段</button>
    </div>`);
  updateRemoveButtons();
}

// 至少要留一段，只剩一段時不顯示移除
function updateRemoveButtons() {
  const buttons = $$('[data-remove-slot]');
  buttons.forEach((button) => { button.hidden = buttons.length === 1; });
}

$('#addRoom').addEventListener('click', () => {
  closeSlotForm();
  $('#roomForm').reset();
  showErrors($('#roomForm'), {}); // 清掉上次的提示
  $('#newSlots').innerHTML = '';
  addSlotBlock();
  showRoomForm(true);
  $('#rName').focus({ preventScroll: true });
});
$$('[data-back]').forEach((button) => button.addEventListener('click', () => showRoomForm(false)));
$('#moreSlot').addEventListener('click', addSlotBlock);
$('#newSlots').addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-slot]');
  if (!button) return;
  button.closest('.slot-block').remove();
  updateRemoveButtons();
});

$('#roomForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const keys = $$('#newSlots .slot-block').map((block) => block.dataset.key);
  if (showErrors(form, required(['rName', 'rCapacity', ...keys.flatMap(slotIds)]))) return;
  try {
    const room = await createRoom({ name: $('#rName').value.trim(), capacity: Number($('#rCapacity').value), slots: keys.map(readSlot) });
    await renderRooms(room.id); // 展開剛新增的包廂
    showRoomForm(false);
    $(`#room${room.id}`).scrollIntoView({ block: 'center' });
    showToast('已新增包廂');
  } catch (error) {
    const { name, capacity, slots = [] } = error.errors || {};
    const errors = Object.assign({ rName: name, rCapacity: capacity }, ...keys.map((key, i) => slotErrorIds(key, slots[i])));
    if (!showErrors(form, errors)) showToast(error.message, 'x-circle');
  }
});

await renderRooms();
