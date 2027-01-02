// 後端 API 做好之前的起始資料：除了測試帳號，其他都是空的，接上資料庫後由後端提供。
// 欄位名稱對應資料庫的欄位（改成駝峰式），狀態代碼也跟資料庫一樣。
// 你在畫面上做的操作（新增包廂、改個人資料…）會存在瀏覽器；改了這個檔案，就會回到這裡的內容。

const emptyProfile = { experience: null, tendencies: [], genres: [], contentLimits: [], crossGender: null, note: '' };
const account = (id, role, email, nickname) => ({ id, role, email, nickname, realName: '', phone: '', birthDate: null, profile: emptyProfile });

export default {
  users: [
    // 3 組測試帳號，密碼隨便填
    account(1, 'player', 'player@example.com', '測試玩家'),
    account(2, 'host', 'host@example.com', '測試主持人'),
    { ...account(3, 'store', 'store@example.com', '測試店家'), storeId: 1 },

    // 按「使用 Google 登入」時的帳號：第一次登入，還沒有身分和基本資料
    { id: 20, email: 'google@example.com', role: null, nickname: null, profile: null },
  ],
  hostProfiles: [], // 主持人檔案
  stores: [], // 店家，包廂放在每一家的 rooms
  roomSlots: [], // 包廂的固定時段
  scripts: [], // 劇本
  sessions: [], // 場次
  orders: [], // 訂單和票券
  hostApplications: [], // 主持人申請
};
