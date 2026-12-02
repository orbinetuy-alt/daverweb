import { subscribeProperties, subscribeProperty } from './firebase.js?v=2';

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const pretty = value => String(value ?? '').replaceAll('-', ' ').replace(/\b\p{L}/gu, letter => letter.toUpperCase());
const formatPrice = (amount, currency) => `${currency === 'UYU' ? '$' : 'USD'} ${new Intl.NumberFormat('es-UY').format(Number(amount) || 0)}`;
const safeImage = value => typeof value === 'string' && /^https:\/\//i.test(value) ? value : '';
const id = new URLSearchParams(location.search).get('id');
let images = [];
let currentImage = 0;
let currentProperty = null;
let relatedProperties = [];
let relatedUnsubscribe;

function fact(value, label, suffix = '') {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? `<div class="property-fact"><strong>${escapeHtml(amount)}${suffix}</strong><span>${label}</span></div>`
    : '';
}

function showGallery(index) {
  if (!images.length) return;
  currentImage = (index + images.length) % images.length;
  $('#galleryImage').src = images[currentImage];
  $('#galleryImage').alt = `Foto ${currentImage + 1} de la propiedad`;
  $('#galleryPosition').textContent = `${currentImage + 1} de ${images.length}`;
  if (!$('#galleryDialog').open) $('#galleryDialog').showModal();
}

function recommendationScore(current, candidate) {
  let score = 0;
  if (candidate.operation === current.operation) score += 50;
  if (candidate.type === current.type) score += 40;
  if (candidate.neighborhood && candidate.neighborhood === current.neighborhood) score += 24;
  if (candidate.city && candidate.city === current.city) score += 5;
  if (candidate.currency === current.currency) {
    score += 5;
    const firstPrice = Number(current.price);
    const secondPrice = Number(candidate.price);
    if (firstPrice > 0 && secondPrice > 0) score += Math.max(0, 20 - Math.abs(Math.log(secondPrice / firstPrice)) * 22);
  }
  if (Number(current.bedrooms) > 0 && Number(candidate.bedrooms) > 0) {
    score += Math.max(0, 8 - Math.abs(Number(candidate.bedrooms) - Number(current.bedrooms)) * 4);
  }
  return score;
}

function relatedCard(property) {
  const image = (Array.isArray(property.images) ? property.images : []).map(safeImage).find(Boolean);
  const location = [pretty(property.neighborhood || property.city || 'Montevideo'), property.city && property.city.toLowerCase() !== (property.neighborhood || '').toLowerCase() ? pretty(property.city) : ''].filter(Boolean).join(', ');
  return `<a class="related-card" href="property.php?id=${encodeURIComponent(property.id)}">
    <span class="related-photo"><img src="${escapeHtml(image)}" alt="${escapeHtml(property.title)}" loading="lazy"></span>
    <span class="related-card-body">
      <span class="related-meta">${escapeHtml(property.operation === 'venta' ? 'Venta' : 'Alquiler')} · ${escapeHtml(pretty(property.type))}</span>
      <span class="related-title">${escapeHtml(property.title)}</span>
      <span class="related-location">${escapeHtml(location)}</span>
      <strong class="related-price">${escapeHtml(formatPrice(property.price, property.currency))}</strong>
    </span>
  </a>`;
}

function renderRelated(current) {
  if (!current) {
    $('#relatedSection').hidden = true;
    return;
  }
  const suggestions = relatedProperties
      .filter(candidate => candidate.id !== current.id && candidate.title && Array.isArray(candidate.images) && candidate.images.some(safeImage))
      .sort((a, b) => recommendationScore(current, b) - recommendationScore(current, a) || (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .slice(0, 4);
  $('#relatedGrid').innerHTML = suggestions.map(relatedCard).join('');
  $('#relatedSection').hidden = !suggestions.length;
}

function render(property) {
  if ($('#galleryDialog').open) $('#galleryDialog').close();
  images = (Array.isArray(property.images) ? property.images : []).map(safeImage).filter(Boolean);
  const operation = property.operation === 'venta' ? 'Venta' : 'Alquiler';
  const area = Number(property.area);
  const landArea = Number(property.landArea);
  const location = [property.address, pretty(property.neighborhood), property.city || 'Montevideo'].filter(Boolean).join(', ');
  const details = [
    fact(property.bedrooms, 'Dormitorios'),
    fact(property.bathrooms, 'Baños'),
    fact(property.area, 'Superficie', ' m²'),
    fact(property.garages, 'Garage')
  ].filter(Boolean).join('');
  const features = Array.isArray(property.features) ? property.features.filter(value => typeof value === 'string' && value.trim()) : [];
  const additional = [
    Number.isFinite(landArea) && landArea > 0 && landArea !== area ? `<li>Terreno: ${escapeHtml(landArea)} m²</li>` : '',
    ...features.map(feature => `<li>${escapeHtml(feature)}</li>`)
  ].filter(Boolean).join('');
  const photo = index => `<button class="property-photo" type="button" data-image-index="${index}" aria-label="Abrir foto ${index + 1}"><img src="${escapeHtml(images[index])}" alt="Foto ${index + 1} de ${escapeHtml(property.title)}" ${index ? 'loading="lazy"' : ''}></button>`;
  const gallery = images.length
    ? `<div class="property-gallery ${images.length < 2 ? 'single-photo' : ''}">${photo(0)}<div class="property-gallery-side">${images[1] ? photo(1) : ''}${images[2] ? photo(2) : ''}</div><button class="view-photos" type="button" id="viewPhotos">Ver todas las fotos (${images.length})</button></div>`
    : '<div class="photo-empty">Fotos próximamente</div>';
  const propertyUrl = new URL(`property.php?id=${encodeURIComponent(id)}`, location.href).href;
  const message = encodeURIComponent(`Hola, buenas. Vi esta propiedad en la web (${propertyUrl}) y me gustaría consultar por ella.`);
  const contactUrl = `https://wa.me/59895008218?text=${message}`;
  const summary = `${pretty(property.type || 'Propiedad')} en ${property.operation === 'venta' ? 'venta' : 'alquiler'} en ${pretty(property.neighborhood || property.city || 'Montevideo')}, Montevideo. ${formatPrice(property.price, property.currency)}. Consultá en Daver Inmobiliaria.`;

  document.title = `${property.title} | Daver Inmobiliaria`;
  $('#pageDescription').content = summary;
  if ($('#ogDescription')) $('#ogDescription').content = summary;
  $('#propertyContent').innerHTML = `
    <div class="property-heading" data-reveal>
      <p class="property-kicker">${escapeHtml(operation)} · ${escapeHtml(pretty(property.type))}</p>
      <h1>${escapeHtml(property.title)}</h1>
      <p class="property-location">${escapeHtml(location)}</p>
    </div>
    <div data-reveal>${gallery}</div>
    <div class="property-layout">
      <div class="property-copy" data-reveal>
        ${details ? `<div class="property-facts">${details}</div>` : ''}
        ${property.description ? `<section class="property-description"><h2>Sobre esta propiedad</h2><p>${escapeHtml(property.description)}</p></section>` : ''}
        ${additional ? `<section class="property-characteristics"><h2>Características</h2><ul>${additional}</ul></section>` : ''}
      </div>
      <aside class="property-contact" data-reveal>
        <p class="contact-operation">${escapeHtml(operation)}</p>
        <strong class="contact-price">${escapeHtml(formatPrice(property.price, property.currency))}</strong>
        <p>Consultanos por esta propiedad y te ayudamos con los próximos pasos.</p>
        <a href="${contactUrl}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>
        <span class="contact-phone">+598 95 008 218</span>
      </aside>
    </div>`;
  $('#propertyState').hidden = true;
  $('#propertyContent').hidden = false;
}

$('#propertyContent').addEventListener('click', event => {
  const imageButton = event.target.closest('[data-image-index]');
  if (imageButton) showGallery(Number(imageButton.dataset.imageIndex));
  if (event.target.closest('#viewPhotos')) showGallery(0);
});

$('#galleryClose').addEventListener('click', () => $('#galleryDialog').close());
$('#galleryPrev').addEventListener('click', () => showGallery(currentImage - 1));
$('#galleryNext').addEventListener('click', () => showGallery(currentImage + 1));
$('#galleryDialog').addEventListener('click', event => { if (event.target === $('#galleryDialog')) $('#galleryDialog').close(); });
document.addEventListener('keydown', event => {
  if (!$('#galleryDialog').open) return;
  if (event.key === 'ArrowLeft') showGallery(currentImage - 1);
  if (event.key === 'ArrowRight') showGallery(currentImage + 1);
});

if (!id || !/^[A-Za-z0-9]{1,80}$/.test(id)) {
  $('#propertyState').textContent = 'No encontramos esta propiedad.';
} else {
  subscribeProperty(id, property => {
    if (!property) {
      currentProperty = null;
      $('#propertyContent').hidden = true;
      $('#propertyState').hidden = false;
      $('#propertyState').textContent = 'No encontramos esta propiedad.';
      document.title = 'Propiedad | Daver Inmobiliaria';
      renderRelated(null);
      return;
    }
    currentProperty = property;
    render(property);
    if (!relatedUnsubscribe) relatedUnsubscribe = subscribeProperties(all => {
      relatedProperties = all;
      renderRelated(currentProperty);
    }, error => console.error('No se pudieron sincronizar las recomendaciones', error));
  }, error => {
    console.error('No se pudo sincronizar la propiedad', error);
    $('#propertyState').hidden = false;
    $('#propertyState').textContent = 'No pudimos cargar la propiedad. Intentá nuevamente.';
  });
}
