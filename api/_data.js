export const BASE_URL = 'https://daverinmobiliaria.com';
const ROOT = 'https://firestore.googleapis.com/v1/projects/daver-inmobiliaria-65e82/databases/(default)/documents/properties';

export function decodeValue(value = {}) {
  if ('stringValue' in value) return value.stringValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields || {});
  return null;
}

export function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { accept: 'application/json' } });
  return { status: response.status, data: response.ok ? await response.json() : null };
}

export async function getProperty(id) {
  if (!/^[A-Za-z0-9]{1,80}$/.test(id)) return null;
  const { status, data } = await fetchJson(`${ROOT}/${encodeURIComponent(id)}`);
  if (status === 404) return null;
  if (status !== 200 || !data?.fields) throw new Error(`Firestore returned ${status}`);
  return { id, ...decodeFields(data.fields) };
}

export async function getProperties() {
  const properties = [];
  let pageToken = '';
  do {
    const url = new URL(ROOT);
    url.searchParams.set('pageSize', '1000');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const { status, data } = await fetchJson(url);
    if (status !== 200 || !data) throw new Error(`Firestore returned ${status}`);
    for (const document of data.documents || []) {
      const property = { id: document.name.split('/').pop(), ...decodeFields(document.fields) };
      if (property.title) properties.push(property);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return properties;
}

export const propertyUrl = id => `${BASE_URL}/property.php?id=${encodeURIComponent(id)}`;
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const pretty = value => String(value ?? '').replaceAll('-', ' ').replace(/\b\p{L}/gu, letter => letter.toUpperCase());
export const price = property => `${property.currency === 'UYU' ? '$ ' : 'USD '}${new Intl.NumberFormat('es-UY').format(Number(property.price) || 0)}`;
export const safeImage = value => typeof value === 'string' && value.startsWith('https://') ? value : '';
