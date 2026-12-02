import { subscribeProperties } from './firebase.js?v=2';
const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pretty = value => String(value ?? '').replaceAll('-', ' ').replace(/\b\p{L}/gu, letter => letter.toUpperCase());
const price = property => `${property.currency === 'UYU' ? '$' : 'USD'} ${new Intl.NumberFormat('es-UY').format(Number(property.price) || 0)}`;
let firstUpdate = true;

function featuredCard(property) {
  const image = property.images?.[0] || '';
  const details = [
    Number(property.bedrooms) > 0 ? `${Number(property.bedrooms)} dorm.` : '',
    Number(property.bathrooms) > 0 ? `${Number(property.bathrooms)} baños` : '',
    Number(property.area) > 0 ? `${Number(property.area)} m²` : ''
  ].filter(Boolean).map(value => `<span>${escapeHtml(value)}</span>`).join('');
  return `<a class="featured-card" href="property.php?id=${encodeURIComponent(property.id)}" aria-label="Ver ${escapeHtml(property.title)}" data-reveal>
    <span class="featured-photo"><img src="${escapeHtml(image)}" alt="${escapeHtml(property.title)}" loading="lazy"></span>
    <span class="featured-meta">${escapeHtml(property.operation === 'venta' ? 'Venta' : 'Alquiler')} · ${escapeHtml(pretty(property.type))}</span>
    <span class="featured-title">${escapeHtml(property.title)}</span>
    <span class="featured-location">${escapeHtml(pretty(property.neighborhood || property.city || 'Montevideo'))}, Montevideo</span>
    <span class="featured-details">${details}</span>
    <strong class="featured-price">${escapeHtml(price(property))}</strong>
  </a>`;
}

subscribeProperties(all => {
  const selectedNeighborhood = $('#neighborhood').value;
  const neighborhoods = [...new Set(all.map(p => p.neighborhood).filter(Boolean))].sort((a, b) => pretty(a).localeCompare(pretty(b), 'es'));
  $('#neighborhood').innerHTML = '<option value="">Todos los barrios</option>' + neighborhoods.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(pretty(value))}</option>`).join('');
  $('#neighborhood').value = selectedNeighborhood;
  const marked = all.filter(property => property.featured === true && property.title && property.images?.length);
  const recent = all.filter(property => property.title && property.images?.length).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const selection = (marked.length ? marked : recent).slice(0, 3);
  $('#destacadas').hidden = !selection.length;
  if (selection.length) {
    $('#featuredTitle').textContent = marked.length ? 'Propiedades destacadas' : 'Propiedades recientes';
    $('#featuredGrid').innerHTML = selection.map(featuredCard).join('');
  }
  if (firstUpdate && location.hash === '#contacto') requestAnimationFrame(() => $('#contacto').scrollIntoView({ behavior: 'instant' }));
  firstUpdate = false;
}, error => console.error('No se pudieron sincronizar las propiedades', error));
