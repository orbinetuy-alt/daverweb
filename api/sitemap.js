import { BASE_URL, getProperties, propertyUrl, escapeHtml } from './_data.js';

export default async function handler(request, response) {
  try {
    const properties = await getProperties();
    const entry = (url, lastmod) => `<url><loc>${escapeHtml(url)}</loc>${lastmod ? `<lastmod>${escapeHtml(lastmod)}</lastmod>` : ''}</url>`;
    const urls = [entry(`${BASE_URL}/`), entry(`${BASE_URL}/properties.html`), ...properties.map(property => {
      const stamp = property.updatedAt || property.createdAt;
      const date = typeof stamp === 'string' ? stamp.slice(0, 10) : stamp?.seconds ? new Date(stamp.seconds * 1000).toISOString().slice(0, 10) : null;
      return entry(propertyUrl(property.id), date);
    })];
    response.setHeader('Content-Type', 'application/xml; charset=utf-8');
    response.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    response.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  } catch (error) {
    console.error('Sitemap unavailable', error);
    response.status(503).send('Sitemap temporalmente no disponible');
  }
}
