import '../layout.js';
import { getUser, setUser, goAfterLogin } from '../auth.js';
import { dateValue } from '../datepicker.js';
import { loginWithGoogle, loginWithPassword, completeFirstLogin } from '../data.js';
import { $, EXPERIENCES, TENDENCIES, GENRES, CONTENT_LIMITS, CROSS_GENDER, optionGroup, checkedValues, showErrors } from '../ui.js';

if (getUser()) goAfterLogin(getUser()); // 已經登入就不用再登入

let googleUser;

function finish(user) {
  setUser(user);
  goAfterLogin(user);
}

// Google 登入：第一次要補資料，之後直接登入
$('#gBtn').addEventListener('click', async () => {
  googleUser = await loginWithGoogle();
  if (googleUser.role) {
    finish(googleUser);
    return;
  }
  $('#googleEmail').textContent = googleUser.email;
  $('#fEmail').value = googleUser.email;
  $('#viewLogin').hidden = true;
  $('#accBox').hidden = true;
  $('#viewFirst').hidden = false;
  $('#main').classList.add('is-first');
  window.scrollTo(0, 0);
});

$('#experience').innerHTML = optionGroup('radio', 'experience', EXPERIENCES);
$('#tendencies').innerHTML = optionGroup('checkbox', 'tendencies', TENDENCIES);
$('#genres').innerHTML = optionGroup('checkbox', 'genres', GENRES);
$('#contentLimits').innerHTML = optionGroup('checkbox', 'contentLimits', CONTENT_LIMITS);
$('#crossGender').innerHTML = optionGroup('radio', 'crossGender', CROSS_GENDER);

$('#firstForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    nickname: $('#fNick').value.trim(),
    realName: $('#fName').value.trim(),
    phone: $('#fTel').value.replace(/\D/g, ''),
    birthDate: dateValue($('#fBirth')),
    profile: {
      experience: checkedValues('experience')[0] || null,
      tendencies: checkedValues('tendencies'),
      genres: checkedValues('genres'),
      contentLimits: checkedValues('contentLimits'),
      crossGender: checkedValues('crossGender')[0] || null,
      note: $('#fNote').value.trim(),
    },
  };
  const hasError = showErrors(event.target, {
    fNick: data.nickname ? '' : '請填寫暱稱',
    fName: data.realName ? '' : '請填寫真實姓名',
    fTel: data.phone ? '' : '請填寫電話',
    fBirth: data.birthDate ? '' : $('#fBirth').value ? '日期格式不對' : '請選擇生日',
  });
  if (hasError) return;
  finish(await completeFirstLogin(googleUser.id, data));
});

// 驗收帳號登入
$('#accountForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const hasError = showErrors(event.target, {
    aId: $('#aId').value.trim() ? '' : '請填寫帳號',
    aPw: $('#aPw').value ? '' : '請填寫密碼',
  });
  if (hasError) return;
  try {
    finish(await loginWithPassword($('#aId').value, $('#aPw').value));
  } catch (error) {
    showErrors(event.target, { aPw: error.message });
  }
});
