/* ============================================================
   صاري تطوير الأصالة - Google Apps Script Backend
   
   التعليمات:
   1. افتح Google Sheet الخاص بك
   2. extensions → Apps Script
   3. الصق هذا الكود
   4. Deploy → New deployment
   5. نوع: Web App
   6. Execute as: Me
   7. Who has access: Anyone
   8. انسخ الرابط الناتج
   9. ضع الرابط في api.js
   ============================================================ */

function doGet(e) {
  const action = e?.parameter?.action || 'sheets';
  const callback = e?.parameter?.callback || '';
  let result;

  if (action === 'sheets') {
    result = getSheetsInfo();
  } else if (action === 'data') {
    const index = parseInt(e?.parameter?.sheet || '0', 10);
    result = getSheetData(index);
  } else {
    result = { success: false, error: 'Unknown action' };
  }

  return jsonpOrJson(result, callback);
}

function doPost(e) {
  try {
    const body = JSON.parse(e?.postData?.contents || '{}');
    const action = body.action || '';

    if (action === 'save') {
      const index = parseInt(body.sheet || '0', 10);
      const rows = body.rows || [];
      saveSheetData(index, rows);
      return jsonpOrJson({ success: true }, body.callback || '');
    }

    return jsonpOrJson({ error: 'Unknown action' }, body.callback || '');
  } catch (err) {
    return jsonpOrJson({ error: err.message }, (e?.postData ? JSON.parse(e.postData.contents || '{}').callback : '') || '');
  }
}

function getSheetsInfo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets().map((s, i) => ({
    index: i,
    title: s.getName(),
    rowCount: s.getMaxRows(),
    columnCount: s.getMaxColumns(),
  }));
  return { success: true, sheets };
}

function getSheetData(index) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[index];
  if (!sheet) return { success: false, error: 'Sheet not found' };

  const data = sheet.getDataRange().getValues();
  const rows = data.map(row =>
    row.map(cell => (cell === null || cell === undefined ? '' : cell))
  );

  return { success: true, title: sheet.getName(), rows };
}

function saveSheetData(index, rows) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[index];
  if (!sheet) throw new Error('Sheet not found');

  const numRows = rows.length;
  const numCols = rows[0] ? rows[0].length : 1;

  if (numRows > sheet.getMaxRows() || numCols > sheet.getMaxColumns()) {
    sheet.insertRowsAfter(sheet.getMaxRows(), Math.max(0, numRows - sheet.getMaxRows()));
    sheet.insertColumnsAfter(sheet.getMaxColumns(), Math.max(0, numCols - sheet.getMaxColumns()));
  }

  const range = sheet.getRange(1, 1, numRows, numCols);
  range.setValues(rows);
}

function jsonpOrJson(data, callback) {
  let output;
  if (callback) {
    output = ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ')');
    output.setMimeType(ContentService.MimeType.JAVASCRIPT);
  } else {
    output = ContentService.createTextOutput(JSON.stringify(data));
    output.setMimeType(ContentService.MimeType.JSON);
  }
  return output;
}
