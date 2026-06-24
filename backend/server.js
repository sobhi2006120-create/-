const express = require('express');
const cors = require('cors');
const path = require('path');
const { getSheetNames, getSheetData, saveSheet } = require('./sheets');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.get('/api/sheets', async (req, res) => {
  try {
    const sheets = await getSheetNames();
    res.json({ success: true, sheets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/sheet/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index, 10);
    const result = await getSheetData(index);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sheet/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index, 10);
    const { rows } = req.body;
    const result = await saveSheet(index, rows);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.use('/frontend', express.static(path.join(__dirname, '..', 'frontend')));
app.use('/assets', express.static(path.join(__dirname, '..', 'assets')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 صاري تطوير الأصالة يعمل على http://localhost:${PORT}`);
});
