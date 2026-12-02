import { subscribeProperties } from './firebase.js?v=2';

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pretty = value => String(value ?? '').replaceAll('-', ' ').replace(/\b\p{L}/gu, letter => letter.toUpperCase());
const price = property => `${property.currency === 'UYU' ? '$' : 'USD'} ${new Intl.NumberFormat('es-UY').format(Number(property.price) || 0)}`;
const safeImage = value => typeof value === 'string' && /^https:\/\//i.test(value) ? value : '';
const params = new URLSearchParams(location.search);
let properties = [];
let loaded = false;

function card(property) {
  const image = safeImage(property.images?.[0]);
  const location = [pretty(property.neighborhood || property.city || 'Montevideo'), property.city && property.city.toLowerCase() !== (property.neighborhood || '').toLowerCase() ? pretty(property.city) : ''].filter(Boolean).join(', ');
  return `<a class="property-card" href="property.php?id=${encodeURIComponent(property.id)}" data-reveal>
    ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(property.title)}" loading="lazy">` : '<span class="catalog-photo-empty">Fotografía próximamente</span>'}
    <span class="property-card-content">
      <span class="property-card-type">${escapeHtml(property.operation === 'venta' ? 'Venta' : 'Alquiler')} · ${escapeHtml(pretty(property.type))}</span>
      <span class="property-card-title">${escapeHtml(property.title)}</span>
      <span class="property-card-location">${escapeHtml(location)}</span>
      <strong class="property-card-price">${escapeHtml(price(property))}</strong>
    </span>
  </a>`;
}

function setFromUrl() {
  for (const name of ['operation', 'type', 'neighborhood', 'currency', 'maxPrice', 'bedrooms']) {
    const field = document.querySelector(`[name="${name}"]`);
    field.value = params.get(name) || '';
    if (field.tagName === 'SELECT' && field.selectedIndex < 0) field.value = '';
  }
  const sort = params.get('sort');
  $('#sortProperties').value = ['recent', 'oldest'].includes(sort) ? sort : 'recent';
  if ($('#filterCurrency').value || $('#filterMaxPrice').value || $('#filterBedrooms').value) toggleExtra(true);
}

function toggleExtra(open) {
  $('#extraFilters').hidden = !open;
  $('#moreFilters').setAttribute('aria-expanded', String(open));
  $('#moreFilters span').textContent = open ? '−' : '+';
}

function render() {
  if (!loaded) return;
  const operation = $('#filterOperation').value;
  const type = $('#filterType').value;
  const neighborhood = $('#filterNeighborhood').value;
  if ($('#filterMaxPrice').value && !$('#filterCurrency').value) $('#filterCurrency').value = 'USD';
  const currency = $('#filterCurrency').value;
  const maxPrice = Number($('#filterMaxPrice').value);
  const bedrooms = Number($('#filterBedrooms').value);
  const sort = $('#sortProperties').value;

  const matches = properties.filter(property =>
    (!operation || property.operation === operation) &&
    (!type || property.type === type) &&
    (!neighborhood || property.neighborhood === neighborhood) &&
    (!currency || property.currency === currency) &&
    (!maxPrice || (Number(property.price) > 0 && Number(property.price) <= maxPrice)) &&
    (!bedrooms || Number(property.bedrooms) >= bedrooms)
  );
  matches.sort((a, b) => {
    const difference = (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
    return sort === 'oldest' ? -difference : difference;
  });
  $('#resultsCount').textContent = `${matches.length} ${matches.length === 1 ? 'propiedad' : 'propiedades'}`;
  $('#propertyGrid').innerHTML = matches.length ? matches.map(card).join('') : '<div class="empty-state"><p>No encontramos propiedades con esos filtros.</p><button type="button" id="resetEmpty">Limpiar filtros</button></div>';

  const next = new URLSearchParams();
  for (const name of ['operation', 'type', 'neighborhood', 'currency', 'maxPrice', 'bedrooms']) {
    const value = document.querySelector(`[name="${name}"]`).value;
    if (value) next.set(name, value);
  }
  if (sort !== 'recent') next.set('sort', sort);
  history.replaceState(null, '', `properties.html${next.size ? '?' + next : ''}`);
}

function clearFilters() {
  $('#filters').reset();
  $('#sortProperties').value = 'recent';
  toggleExtra(false);
  render();
}

$('#moreFilters').addEventListener('click', () => toggleExtra($('#extraFilters').hidden));
$('#clearFilters').addEventListener('click', clearFilters);
$('#propertyGrid').addEventListener('click', event => { if (event.target.closest('#resetEmpty')) clearFilters(); });
$('#filters').addEventListener('submit', event => event.preventDefault());
$('#filters').addEventListener('change', render);
$('#filterMaxPrice').addEventListener('input', () => {
  clearTimeout($('#filterMaxPrice').renderTimer);
  $('#filterMaxPrice').renderTimer = setTimeout(render, 250);
});
$('#sortProperties').addEventListener('change', render);

subscribeProperties(all => {
  properties = all;
  const selectedNeighborhood = loaded ? $('#filterNeighborhood').value : params.get('neighborhood') || '';
  const neighborhoods = [...new Set(properties.map(property => property.neighborhood).filter(Boolean))].sort((a, b) => pretty(a).localeCompare(pretty(b), 'es'));
  $('#filterNeighborhood').innerHTML = '<option value="">Todos los barrios</option>' + neighborhoods.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(pretty(value))}</option>`).join('');
  if (!loaded) setFromUrl();
  else $('#filterNeighborhood').value = selectedNeighborhood;
  loaded = true;
  render();
}, error => {
  console.error('No se pudieron sincronizar las propiedades', error);
  $('#resultsCount').textContent = loaded ? 'No pudimos actualizar las propiedades' : 'No pudimos cargar las propiedades';
  if (!loaded) $('#propertyGrid').innerHTML = '<p class="empty-state">Intentá recargar la página.</p>';
});
