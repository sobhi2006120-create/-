const { GoogleSpreadsheet } = require('google-spreadsheet');
const path = require('path');

const SHEET_ID = '1kq09fiS6AxwtEtqH3vr7X0fX6VE_v3epFDuUmRK9yW0';
const CREDENTIALS_PATH = path.join(__dirname, '..', 'credentials', 'sari-sheets-bot.json');

let doc = null;

async function initDoc() {
  if (doc) return doc;
  doc = new GoogleSpreadsheet(SHEET_ID);
  const creds = require(CREDENTIALS_PATH);
  await doc.useServiceAccountAuth(creds);
  await doc.loadInfo();
  return doc;
}

async function getSheetNames() {
  const d = await initDoc();
  return d.sheetsByIndex.map(s => ({
    index: s.index,
    title: s.title,
    rowCount: s.rowCount,
    columnCount: s.columnCount,
  }));
}

async function getSheetData(sheetIndex) {
  const d = await initDoc();
  const sheet = d.sheetsByIndex[sheetIndex];
  if (!sheet) throw new Error('Sheet not found');
  await sheet.loadCells();
  const rows = [];
  for (let r = 0; r < sheet.rowCount; r++) {
    const row = [];
    for (let c = 0; c < sheet.columnCount; c++) {
      const cell = sheet.getCell(r, c);
      row.push(cell.value !== null && cell.value !== undefined ? cell.value : '');
    }
    rows.push(row);
  }
  return { title: sheet.title, rows };
}

async function saveSheet(sheetIndex, data) {
  const d = await initDoc();
  const sheet = d.sheetsByIndex[sheetIndex];
  if (!sheet) throw new Error('Sheet not found');
  await sheet.loadCells();
  const maxRow = Math.min(data.length, sheet.rowCount);
  const maxCol = data[0] ? Math.min(data[0].length, sheet.columnCount) : 0;
  for (let r = 0; r < maxRow; r++) {
    for (let c = 0; c < maxCol; c++) {
      const cell = sheet.getCell(r, c);
      cell.value = data[r][c] !== '' ? data[r][c] : null;
    }
  }
  await sheet.saveUpdatedCells();
  return { success: true };
}

module.exports = { getSheetNames, getSheetData, saveSheet };
