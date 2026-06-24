/* ============================================================
   صاري تطوير الأصالة - App Logic
   HyperFormula Engine + UI + Google Sheets Sync
   ============================================================ */

let hf = null;
let currentSheetIndex = 0;
let allSheets = [];
let selectedRow = -1, selectedCol = -1;
let previewRow = -1;
let historyStack = [];
let historyIndex = -1;
let isModified = false;
let columnHeaders = [];

const COL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function colToLetter(n) {
  let s = '';
  n++;
  while (n > 0) {
    n--;
    s = COL_CHARS[n % 26] + s;
    n = Math.floor(n / 26);
  }
  return s;
}

function letterToCol(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    n = n * 26 + (s.charCodeAt(i) - 64);
  }
  return n - 1;
}

/* =============================================================
   TOAST
   ============================================================= */
function showToast(title, desc, type) {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = 'toast' + (type ? ' ' + type : '');
  t.innerHTML = '<div><div class="toast-title">' + title + '</div>' + (desc ? '<div class="toast-desc">' + desc + '</div>' : '') + '</div>';
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
}

/* =============================================================
   BACKGROUND IMAGE
   ============================================================= */
function setBackground(imgPath) {
  const el = document.getElementById('bgImage');
  if (imgPath) {
    el.style.backgroundImage = 'url("' + imgPath + '")';
  }
}

/* =============================================================
   VIEWS
   ============================================================= */
function showView(view) {
  document.getElementById('splashView').style.display = view === 'splash' ? '' : 'none';
  document.getElementById('sheetsView').style.display = view === 'sheets' ? '' : 'none';
  document.getElementById('editorView').style.display = view === 'editor' ? '' : 'none';
}

function goToSplash() {
  showView('splash');
}

/* =============================================================
   LOAD SHEETS LIST
   ============================================================= */
async function loadSheets() {
  try {
    allSheets = await getSheetNames();
    const list = document.getElementById('sheetsList');
    list.innerHTML = '';
    allSheets.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.className = 'sheet-btn glass';
      btn.style.animationDelay = (i * 0.08) + 's';
      btn.innerHTML = `
        <div class="sheet-btn-left">
          <div class="sheet-btn-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
          </div>
          <div class="sheet-btn-info">
            <div class="sheet-btn-name">${s.title}</div>
            <div class="sheet-btn-meta">${s.rowCount} صف × ${s.columnCount} عمود</div>
          </div>
        </div>
        <div class="sheet-btn-right">
          <span class="sheet-btn-arrow"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></span>
        </div>
      `;
      btn.onclick = () => openSheet(i);
      list.appendChild(btn);
    });
    showView('sheets');
  } catch (err) {
    showToast('خطأ', 'فشل تحميل الأوراق: ' + err.message, 'error');
  }
}

/* =============================================================
   OPEN SHEET
   ============================================================= */
async function openSheet(index) {
  currentSheetIndex = index;
  showView('editor');
  document.getElementById('editorView').style.display = 'flex';
  document.getElementById('currentSheetName').textContent = allSheets[index].title;

  try {
    const data = await getSheetData(index);
    initHyperFormula(data);
    renderTabs();
    renderTable();
    showToast('تم التحميل', 'تم تحميل ورقة "' + allSheets[index].title + '"', 'success');
  } catch (err) {
    showToast('خطأ', 'فشل تحميل البيانات: ' + err.message, 'error');
  }
}

/* =============================================================
   HYPERFORMULA ENGINE
   ============================================================= */
function initHyperFormula(data) {
  if (hf) {
    hf.destroy();
  }
  const sheetData = data && data.length ? data : [['']];
  hf = HyperFormula.buildFromArray(sheetData, {
    licenseKey: 'gpl-v3',
    evaluateNullToZero: true,
  });
  historyStack = [JSON.stringify(sheetData)];
  historyIndex = 0;
  isModified = false;
  updateSaveButton();
  previewRow = -1;
  document.getElementById('sidePreview').style.display = 'none';
}

function getSheetValues() {
  if (!hf) return [];
  const rows = hf.getSheetValues(0);
  return rows.map(r => r.map(c => (c === null || c === undefined) ? '' : c));
}

/* =============================================================
   RENDER TABS
   ============================================================= */
function renderTabs() {
  const tabs = document.getElementById('sheetTabs');
  tabs.innerHTML = '';
  allSheets.forEach((s, i) => {
    const tab = document.createElement('div');
    tab.className = 'sheet-tab' + (i === currentSheetIndex ? ' active' : '');
    tab.innerHTML = s.title;
    tab.onclick = () => {
      if (i !== currentSheetIndex) openSheet(i);
    };
    tabs.appendChild(tab);
  });
}

/* =============================================================
   RENDER TABLE
   ============================================================= */
function renderTable() {
  if (!hf) return;
  const data = getSheetValues();
  const numRows = data.length;
  const numCols = data[0] ? data[0].length : 1;

  columnHeaders = [];
  for (let c = 0; c < numCols; c++) {
    columnHeaders.push(data[0] && data[0][c] ? data[0][c] : colToLetter(c));
  }

  // THEAD
  const thead = document.getElementById('tableHead');
  thead.innerHTML = '';
  const hRow = document.createElement('tr');
  const cornerTh = document.createElement('th');
  cornerTh.className = 'row-header';
  cornerTh.textContent = '#';
  hRow.appendChild(cornerTh);

  for (let c = 0; c < numCols; c++) {
    const th = document.createElement('th');
    th.className = 'col-header';
    th.innerHTML = '<div class="th-content">' + columnHeaders[c] + '</div>';
    hRow.appendChild(th);
  }
  thead.appendChild(hRow);

  // TBODY
  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';

  for (let r = 1; r < numRows; r++) {
    const tr = document.createElement('tr');
    tr.dataset.row = r;

    // Row number cell
    const tdNum = document.createElement('td');
    tdNum.className = 'row-num-cell';
    tdNum.innerHTML = '<div class="row-num-inner"><span>' + r + '</span></div>';
    tr.appendChild(tdNum);

    for (let c = 0; c < numCols; c++) {
      const td = document.createElement('td');
      const hasFormula = hf.doesCellHaveFormula(0, r, c);
      if (hasFormula) td.className = 'formula-cell-td';

      const raw = data[r] ? data[r][c] : '';
      let displayVal = '';
      if (hasFormula) {
        const cellValue = hf.getCellValue(0, r, c);
        displayVal = (cellValue === null || cellValue === undefined) ? '' : String(cellValue);
      } else {
        displayVal = raw !== null && raw !== undefined ? String(raw) : '';
      }

      td.dataset.row = r;
      td.dataset.col = c;
      td.innerHTML = '<div class="cell-display' + (displayVal === '' ? ' empty' : '') + '">' + (displayVal || '—') + '</div>';
      td.onclick = () => selectCell(r, c);
      td.ondblclick = () => editCell(r, c);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }

  updateSummary();
}

function updateCellDisplay(r, c) {
  const td = document.querySelector(`td[data-row="${r}"][data-col="${c}"]`);
  if (!td) return;
  const hasFormula = hf.doesCellHaveFormula(0, r, c);
  const val = hf.getCellValue(0, r, c);
  const display = (val === null || val === undefined) ? '' : String(val);
  td.innerHTML = '<div class="cell-display' + (display === '' ? ' empty' : '') + '">' + (display || '—') + '</div>';
  if (hasFormula) td.className = 'formula-cell-td';
  else td.className = '';
}

/* =============================================================
   CELL SELECTION / EDITING
   ============================================================= */
function selectCell(r, c) {
  document.querySelectorAll('.selected-cell').forEach(el => el.classList.remove('selected-cell'));
  const td = document.querySelector(`td[data-row="${r}"][data-col="${c}"]`);
  if (td) td.classList.add('selected-cell');
  selectedRow = r;
  selectedCol = c;
  document.getElementById('formulaBarRef').textContent = colToLetter(c) + r;
  const val = hf ? hf.getCellContents(0, r, c) : '';
  document.getElementById('formulaBarInput').value = (val !== null && val !== undefined) ? String(val) : '';
}

function editCell(r, c) {
  selectCell(r, c);
  document.getElementById('formulaBarInput').focus();
}

function onFormulaKeyDown(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyFormula();
  }
}

function onFormulaBlur() {
  // apply on blur
  const input = document.getElementById('formulaBarInput');
  if (selectedRow >= 0 && selectedCol >= 0) {
    applyFormulaValue(input.value);
  }
}

function applyFormula() {
  const input = document.getElementById('formulaBarInput');
  applyFormulaValue(input.value);
}

function applyFormulaValue(value) {
  if (!hf || selectedRow < 0 || selectedCol < 0) return;
  const trimmed = value.trim();
  pushHistory();
  hf.setCellContents(0, selectedRow, selectedCol, trimmed === '' ? null : trimmed);

  // Re-render changed cells - recalculate all dependencies
  const rows = hf.getSheetValues(0);
  for (let r = 1; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      updateCellDisplay(r, c);
    }
  }
  updateSummary();
  isModified = true;
  updateSaveButton();
  showModifiedBadge();
}

function pushHistory() {
  const snap = JSON.stringify(getSheetValues());
  historyStack = historyStack.slice(0, historyIndex + 1);
  historyStack.push(snap);
  historyIndex = historyStack.length - 1;
  updateUndoBadge();
}

function undoAction() {
  if (historyIndex <= 0) return;
  historyIndex--;
  restoreHistory();
}

function redoAction() {
  if (historyIndex >= historyStack.length - 1) return;
  historyIndex++;
  restoreHistory();
}

function restoreHistory() {
  if (!hf || historyIndex < 0) return;
  const data = JSON.parse(historyStack[historyIndex]);
  initHyperFormula(data);
  renderTable();
  updateUndoBadge();
}

function updateUndoBadge() {
  const badge = document.getElementById('undoBadge');
  const count = historyIndex;
  if (count > 0) {
    badge.style.display = 'flex';
    badge.textContent = count;
  } else {
    badge.style.display = 'none';
  }
}

/* =============================================================
   SEARCH
   ============================================================= */
function onSearch(query) {
  const q = query.trim().toLowerCase();
  const cells = document.querySelectorAll('#tableBody td:not(.row-num-cell)');
  cells.forEach(td => {
    const text = td.textContent.toLowerCase();
    td.style.backgroundColor = '';
    if (q && text.includes(q)) {
      td.style.backgroundColor = 'rgba(255,215,0,0.25)';
    }
  });
}

/* =============================================================
   SAVE
   ============================================================= */
async function saveCurrentSheet() {
  if (!hf) return;
  const data = getSheetValues();
  try {
    const btn = document.getElementById('saveBtn');
    btn.disabled = true;
    document.getElementById('saveLabel').textContent = 'جاري الحفظ...';
    await saveSheet(currentSheetIndex, data);
    isModified = false;
    updateSaveButton();
    document.getElementById('modifiedBadge').style.display = 'none';
    showToast('تم الحفظ', 'تم حفظ التعديلات في Google Sheets', 'success');
  } catch (err) {
    showToast('خطأ في الحفظ', err.message, 'error');
  } finally {
    const btn = document.getElementById('saveBtn');
    btn.disabled = false;
    document.getElementById('saveLabel').textContent = 'حفظ';
  }
}

function updateSaveButton() {
  const btn = document.getElementById('saveBtn');
  if (isModified) {
    btn.classList.add('has-changes');
  } else {
    btn.classList.remove('has-changes');
  }
}

function showModifiedBadge() {
  document.getElementById('modifiedBadge').style.display = 'inline';
}

/* =============================================================
   SUMMARY
   ============================================================= */
function updateSummary() {
  const rows = getSheetValues();
  const totalCells = rows.reduce((sum, r) => sum + r.length, 0);
  const filledCells = rows.reduce((sum, r) => sum + r.filter(c => c !== '' && c !== null && c !== undefined).length, 0);
  document.getElementById('summaryText').textContent = `${rows.length} صف × ${rows[0] ? rows[0].length : 0} عمود | ${filledCells} خلية مملوءة من ${totalCells}`;
  document.getElementById('cellCount').textContent = totalCells + ' خلية';
}

/* =============================================================
   SIDE PREVIEW
   ============================================================= */
function showPreview(row) {
  previewRow = row;
  const data = getSheetValues();
  const headers = data[0] || [];
  const rowData = data[row] || [];
  const container = document.getElementById('sidePreview');
  const content = document.getElementById('previewContent');

  document.getElementById('previewRowNum').textContent = 'صف ' + row;
  content.innerHTML = '';

  for (let c = 0; c < Math.max(headers.length, rowData.length); c++) {
    const label = headers[c] || colToLetter(c);
    const val = (rowData[c] !== null && rowData[c] !== undefined) ? String(rowData[c]) : '';
    const field = document.createElement('div');
    field.className = 'preview-field' + (val === '' ? ' empty' : '');
    field.innerHTML = `
      <span class="preview-field-label">${label}</span>
      <span class="preview-field-value${val === '' ? ' empty-val' : ''}">${val || 'فارغ'}</span>
      <span class="preview-field-col">${colToLetter(c)}</span>
    `;
    content.appendChild(field);
  }

  container.style.display = 'block';
  document.getElementById('previewPrevBtn').disabled = previewRow <= 1;
  document.getElementById('previewNextBtn').disabled = previewRow >= data.length - 1;
}

function closePreview() {
  document.getElementById('sidePreview').style.display = 'none';
  previewRow = -1;
}

function previewPrev() {
  if (previewRow > 1) showPreview(previewRow - 1);
}

function previewNext() {
  const data = getSheetValues();
  if (previewRow < data.length - 1) showPreview(previewRow + 1);
}

/* =============================================================
   KEYBOARD NAVIGATION
   ============================================================= */
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (document.activeElement && document.activeElement.id === 'formulaBarInput') return;
    const data = getSheetValues();
    let r = selectedRow, c = selectedCol;
    if (r < 0) { r = 1; c = 0; }
    if (e.key === 'ArrowUp' && r > 1) r--;
    else if (e.key === 'ArrowDown' && r < data.length - 1) r++;
    else if (e.key === 'ArrowLeft' && c > 0) c--;
    else if (e.key === 'ArrowRight' && c < data[0].length - 1) c++;
    else return;
    e.preventDefault();
    selectCell(r, c);
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    saveCurrentSheet();
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (document.activeElement && document.activeElement.id === 'formulaBarInput') return;
    if (selectedRow >= 0 && selectedCol >= 0) {
      e.preventDefault();
      pushHistory();
      hf.setCellContents(0, selectedRow, selectedCol, null);
      updateCellDisplay(selectedRow, selectedCol);
      isModified = true;
      updateSaveButton();
      showModifiedBadge();
    }
  }
  if (e.key === 'Enter' && document.activeElement && document.activeElement.id !== 'formulaBarInput') {
    e.preventDefault();
    if (selectedRow >= 0 && selectedCol >= 0) editCell(selectedRow, selectedCol);
  }
});

/* =============================================================
   INIT
   ============================================================= */
setBackground('assets/خلفية.jpeg');
showView('splash');

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
