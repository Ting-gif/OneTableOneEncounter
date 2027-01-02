# OneTableOneEncounter

## 環境需求

- Node.js：版本見 `.nvmrc`（有裝 nvm 的話，在根目錄執行 `nvm install` 即可安裝並切換）

## 啟動專案

以下指令都在專案根目錄執行。

```bash
git clone https://github.com/Ting-gif/OneTableOneEncounter.git
cd OneTableOneEncounter
npm install
npm run dev
```

打開 http://localhost:3000 就能看到畫面，前端頁面由後端一起提供，不用另外啟動。

想確認後端是否正常，打開 http://localhost:3000/api/health ，看到 `{"status":"ok"}` 就是成功。

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發用，修改後端程式會自動重啟 |
| `npm start` | 一般啟動，不會自動重啟 |

3000 被占用時，可以換一個 port（macOS / Linux）：`PORT=3001 npm run dev`

## 測試帳號

目前登入還沒有接後端，密碼隨便填。

| 身分 | Email |
| --- | --- |
| 玩家 | `player@example.com` |
| 主持人 | `host@example.com` |
| 店家 | `store@example.com` |

## 專案結構

```
├── backend/
│   └── server.js      後端進入點（Express）
├── frontend/
│   ├── *.html         各頁面
│   ├── css/
│   └── js/
│       ├── api.js        呼叫後端的共用函式
│       ├── mock-data.js  後端完成前的起始資料
│       └── pages/        各頁面的程式
├── .nvmrc             Node.js 版本
└── package.json       套件與指令
```
