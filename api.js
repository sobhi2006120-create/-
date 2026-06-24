/* ============================================================
   صاري تطوير الأصالة - API Layer
   يتصل بـ Google Apps Script Web App مباشرة من المتصفح
   ============================================================ */

// ⚠️ غيّر هذا الرابط بعد نشر Google Apps Script Web App
// من: extensions → Apps Script → Deploy → New deployment → Web App
const APPS_SCRIPT_URL = 'YOUR_APPS_SCRIPT_WEB_APP_URL';

function jsonpRequest(url) {
  return new Promise((resolve, reject) => {
    const cb = 'gas_cb_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    window[cb] = (data) => {
      delete window[cb];
      const s = document.getElementById('_gas_jsonp');
      if (s) s.remove();
      resolve(data);
    };
    const sep = url.includes('?') ? '&' : '?';
    const script = document.createElement('script');
    script.id = '_gas_jsonp';
    script.src = url + sep + 'callback=' + cb;
    script.onerror = () => { delete window[cb]; reject(new Error('JSONP failed')); };
    document.body.appendChild(script);
  });
}

async function apiCall(action, method, extra) {
  if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL === 'YOUR_APPS_SCRIPT_WEB_APP_URL') {
    throw new Error('⚠️ لم يتم تعيين رابط Apps Script. اقرأ التعليمات في api.js');
  }

  if (method === 'GET') {
    const url = APPS_SCRIPT_URL + '?action=' + action + (extra?.sheet !== undefined ? '&sheet=' + extra.sheet : '');
    return jsonpRequest(url);
  }

  const body = JSON.stringify({ action, ...extra });
  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  return { success: true };
}

async function getSheetNames() {
  const data = await apiCall('sheets', 'GET');
  if (!data.success) throw new Error(data.error || 'فشل تحميل الأوراق');
  return data.sheets;
}

async function getSheetData(index) {
  const data = await apiCall('data', 'GET', { sheet: index });
  if (!data.success) throw new Error(data.error || 'فشل تحميل البيانات');
  return data.rows;
}

async function saveSheet(index, rows) {
  return apiCall('save', 'POST', { sheet: index, rows });
}
