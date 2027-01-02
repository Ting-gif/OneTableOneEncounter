const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// 讓後端看得懂 JSON 格式的請求
app.use(express.json());

// 前後端一起啟動：由後端提供 frontend 的畫面
app.use(express.static(path.join(__dirname, '../frontend')));

// 健康檢查：確認伺服器活著
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`伺服器已啟動：http://localhost:${PORT}`);
});