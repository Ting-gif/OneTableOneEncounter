// 個人資料：玩家只有「玩家檔案」；主持人有「玩家檔案｜主持人檔案」兩個分頁
import '../layout.js';
import { getUser } from '../auth.js';
import { setDate } from '../datepicker.js';
import { getMe, updateMe, getStores, getMyHostProfile, updateMyHostProfile } from '../data.js';
import { $, EXPERIENCES, TENDENCIES, GENRES, CONTENT_LIMITS, CROSS_GENDER, optionGroup, checkedValues, showErrors, showToast, avatar, esc } from '../ui.js';

const me = await getMe();
const { profile } = me;

$('#pEmail').value = me.email;
$('#pNick').value = me.nickname;
$('#pName').value = me.realName;
$('#pTel').value = me.phone;
setDate($('#pBirth'), me.birthDate);
$('#pNote').value = profile.note;
$('#experience').innerHTML = optionGroup('radio', 'experience', EXPERIENCES, [profile.experience]);
$('#tendencies').innerHTML = optionGroup('checkbox', 'tendencies', TENDENCIES, profile.tendencies);
$('#genres').innerHTML = optionGroup('checkbox', 'genres', GENRES, profile.genres);
$('#contentLimits').innerHTML = optionGroup('checkbox', 'contentLimits', CONTENT_LIMITS, profile.contentLimits);
$('#crossGender').innerHTML = optionGroup('radio', 'crossGender', CROSS_GENDER, [profile.crossGender]);

$('#profileForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    nickname: $('#pNick').value.trim(),
    realName: $('#pName').value.trim(),
    phone: $('#pTel').value.replace(/\D/g, ''),
    profile: {
      experience: checkedValues('experience')[0] || null,
      tendencies: checkedValues('tendencies'),
      genres: checkedValues('genres'),
      contentLimits: checkedValues('contentLimits'),
      crossGender: checkedValues('crossGender')[0] || null,
      note: $('#pNote').value.trim(),
    },
  };
  const hasError = showErrors(event.target, {
    pNick: data.nickname ? '' : '請填寫暱稱',
    pName: data.realName ? '' : '請填寫真實姓名',
    pTel: data.phone ? '' : '請填寫電話',
  });
  if (hasError) return;
  await updateMe(data);
  showToast('已儲存');
});

// ---------- 申請成為主持人（只有玩家） ----------
if (getUser().role === 'player') {
  const stores = await getStores();
  $('#hostGenres').innerHTML = optionGroup('checkbox', 'hostGenres', GENRES);
  $('#hStore').insertAdjacentHTML('beforeend', stores.map((store) => `<option value="${store.id}">${esc(store.name)}</option>`).join(''));
  if (!stores.length) $('#hStore').options[0].textContent = '目前沒有店家可以選';
  const form = $('#applyHost');
  const scrollToForm = () => form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const openForm = () => {
    if (form.classList.contains('show')) scrollToForm();
    else bootstrap.Collapse.getOrCreateInstance(form, { toggle: false }).show();
  };
  form.addEventListener('shown.bs.collapse', scrollToForm);
  $('#applyOpen').addEventListener('click', openForm);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const hasError = showErrors(form, {
      hIntro: $('#hIntro').value.trim() ? '' : '請填寫自我介紹',
      hExp: $('#hExp').value.trim() ? '' : '請填寫帶團經驗',
      hStore: $('#hStore').value ? '' : '請選擇店家',
    });
    if (!hasError) showToast('這個功能還在開發中', 'tools'); // 之後改成把申請送到後端
  });
  if (location.hash === '#applyHost') openForm();
} else {
  $('#applyCard').remove();
  $('#applyHost').remove();
}

// ---------- 主持人檔案（只有主持人） ----------
if (getUser().role === 'host') {
  const host = await getMyHostProfile();
  $('#hostIntro').value = host.intro;
  $('#hostExp').value = host.experiences.join('\n');
  $('#specialties').innerHTML = optionGroup('checkbox', 'specialties', GENRES, host.genres);
  $('#preview').innerHTML = `${avatar(host.nickname)}<div><h3>${esc(host.nickname)}</h3><p>主持 ${host.hostedCount} 場・流團率 ${host.cancelRate}%</p></div>`;

  $('#hostForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    await updateMyHostProfile({
      intro: $('#hostIntro').value.trim(),
      experiences: $('#hostExp').value.split('\n').map((line) => line.trim()).filter(Boolean),
      genres: checkedValues('specialties'),
    });
    showToast('已儲存');
  });

  // 分頁。網址是 profile.html#host 時，直接打開主持人檔案
  const showTab = (isHost) => {
    $('#tabPlayer').setAttribute('aria-selected', String(!isHost));
    $('#tabHost').setAttribute('aria-selected', String(isHost));
    $('#panePlayer').hidden = isHost;
    $('#paneHost').hidden = !isHost;
    history.replaceState(null, '', isHost ? '#host' : location.pathname);
  };
  $('#tabPlayer').addEventListener('click', () => showTab(false));
  $('#tabHost').addEventListener('click', () => showTab(true));
  $('#tabs').hidden = false;
  $('#playerTitle').hidden = true;
  showTab(location.hash === '#host');
}
