const API_BASE = 'http://localhost:3001/api';

async function apiGet(endpoint) {
  const res = await fetch(`${API_BASE}${endpoint}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

async function apiPost(endpoint, body) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

async function getSheetNames() {
  const data = await apiGet('/sheets');
  return data.sheets;
}

async function getSheetData(index) {
  const data = await apiGet(`/sheet/${index}`);
  return data.rows;
}

async function saveSheet(index, rows) {
  return apiPost(`/sheet/${index}`, { rows });
}
