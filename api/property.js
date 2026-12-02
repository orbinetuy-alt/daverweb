import { BASE_URL, getProperty, getProperties, propertyUrl, escapeHtml as h, pretty, price, safeImage } from './_data.js';

const facts = property => [['bedrooms', 'Dormitorios'], ['bathrooms', 'Baños'], ['area', 'Superficie'], ['garages', 'Garage']]
  .filter(([field]) => Number(property[field]) > 0)
  .map(([field, label]) => `<div class="property-fact"><strong>${h(property[field])}${field === 'area' ? ' m²' : ''}</strong><span>${label}</span></div>`).join('');

function score(current, candidate) {
  let total = 0;
  if (candidate.operation === current.operation) total += 50;
  if (candidate.type === current.type) total += 40;
  if (candidate.neighborhood && candidate.neighborhood === current.neighborhood) total += 24;
  if (candidate.city && candidate.city === current.city) total += 5;
  if (candidate.currency === current.currency && Number(current.price) > 0 && Number(candidate.price) > 0)
    total += Math.max(0, 20 - Math.abs(Math.log(Number(candidate.price) / Number(current.price))) * 22);
  return total;
}

function relatedCard(property) {
  const image = (Array.isArray(property.images) ? property.images : []).map(safeImage).find(Boolean);
  return `<a class="related-card" href="property.php?id=${encodeURIComponent(property.id)}"><span class="related-photo"><img src="${h(image)}" alt="${h(property.title)}" loading="lazy"></span><span class="related-card-body"><span class="related-meta">${h(property.operation === 'venta' ? 'Venta' : 'Alquiler')} · ${h(pretty(property.type || 'propiedad'))}</span><span class="related-title">${h(property.title)}</span><span class="related-location">${h(pretty(property.neighborhood || property.city || 'Montevideo'))}</span><strong class="related-price">${h(price(property))}</strong></span></a>`;
}

function page(property, id, related = [], unavailable = false) {
  const valid = Boolean(property?.title);
  const title = valid ? property.title : 'Propiedad no disponible';
  const type = pretty(property?.type || 'propiedad');
  const operation = property?.operation === 'venta' ? 'venta' : 'alquiler';
  const city = property?.city || 'Montevideo';
  const neighborhood = pretty(property?.neighborhood || '');
  const canonical = valid ? propertyUrl(id) : '';
  const images = (Array.isArray(property?.images) ? property.images : []).map(safeImage).filter(Boolean);
  const summary = valid ? `${type} en ${operation} en ${neighborhood || city}, Montevideo. ${price(property)}. Consultá en Daver Inmobiliaria.` : 'Conocé las propiedades de Daver Inmobiliaria en Montevideo.';
  const message = encodeURIComponent(`Hola, buenas. Vi esta propiedad en la web (${canonical}) y me gustaría consultar por ella.`);
  const location = [property?.address, neighborhood, city].filter(Boolean).join(', ');
  const features = Array.isArray(property?.features) ? property.features.filter(feature => typeof feature === 'string' && feature.trim()) : [];
  const schema = valid ? {
    '@context': 'https://schema.org', '@type': 'RealEstateListing', '@id': `${canonical}#listing`, url: canonical,
    name: title, description: property.description || summary, inLanguage: 'es-UY',
    publisher: { '@id': `${BASE_URL}/#organization` },
    mainEntity: { '@type': 'Place', name: title, address: { '@type': 'PostalAddress', streetAddress: property.address || '', addressLocality: city, addressRegion: 'Montevideo', addressCountry: 'UY' } },
    offers: { '@type': 'Offer', price: Number(property.price) || 0, priceCurrency: property.currency || 'USD', businessFunction: operation === 'venta' ? 'http://purl.org/goodrelations/v1#Sell' : 'http://purl.org/goodrelations/v1#LeaseOut', seller: { '@id': `${BASE_URL}/#organization` } },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${BASE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Propiedades', item: `${BASE_URL}/properties.html` },
      { '@type': 'ListItem', position: 3, name: title, item: canonical }
    ] }, ...(images.length ? { image: images[0] } : {})
  } : null;
  const photo = (image, index) => `<button class="property-photo" type="button" data-image-index="${index}" aria-label="Abrir foto ${index + 1}"><img src="${h(image)}" alt="Foto ${index + 1} de ${h(title)}" ${index ? 'loading="lazy"' : 'fetchpriority="high"'}></button>`;
  const gallery = images.length ? `<div class="property-gallery${images.length < 2 ? ' single-photo' : ''}">${photo(images[0], 0)}<div class="property-gallery-side">${images.slice(1, 3).map((image, index) => photo(image, index + 1)).join('')}</div><button class="view-photos" type="button" id="viewPhotos">Ver todas las fotos (${images.length})</button></div>` : '<div class="photo-empty">Fotos próximamente</div>';
  const cards = related.map(relatedCard).join('');
  return `<!doctype html><html lang="es-UY"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><meta name="description" id="pageDescription" content="${h(summary)}">${valid ? `<link rel="canonical" id="canonicalUrl" href="${h(canonical)}">` : '<meta name="robots" content="noindex,follow">'}<title>${h(title)} | Daver Inmobiliaria</title><meta property="og:type" content="website"><meta property="og:locale" content="es_UY"><meta property="og:site_name" content="Daver Inmobiliaria"><meta property="og:title" id="ogTitle" content="${h(title)} | Daver Inmobiliaria"><meta property="og:description" id="ogDescription" content="${h(summary)}">${valid ? `<meta property="og:url" id="ogUrl" content="${h(canonical)}">` : ''}${images.length ? `<meta property="og:image" id="ogImage" content="${h(images[0])}">` : ''}<meta name="twitter:card" content="summary_large_image">${schema ? `<script type="application/ld+json" id="propertySchema">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>` : ''}<link rel="icon" href="assets/logo.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="styles.css?v=13"><link rel="stylesheet" href="property.css?v=2"><script type="module" src="property.js?v=8"></script><script type="module" src="motion.js?v=2"></script></head><body>
  <header class="site-header"><div class="nav-shell"><a class="brand" href="/" aria-label="Daver Inmobiliaria, inicio"><img src="assets/logo.png" alt="Daver Inmobiliaria" width="76" height="76"></a><nav class="main-nav" aria-label="Navegación principal"><a href="properties.html">Propiedades</a><a href="/#contacto">Contacto</a></nav></div></header>
  <main class="property-page"><div class="property-shell"><a class="back-link" href="properties.html">Volver a propiedades</a><div id="propertyState" class="property-state" role="status" ${valid ? 'hidden' : ''}>${unavailable ? 'No pudimos cargar la propiedad. Intentá nuevamente.' : 'No encontramos esta propiedad.'}</div><article id="propertyContent" ${valid ? '' : 'hidden'}>${valid ? `<div class="property-heading"><p class="property-kicker">${h(pretty(operation))} · ${h(type)}</p><h1>${h(title)}</h1><p class="property-location">${h(location)}</p></div>${gallery}<div class="property-layout"><div class="property-copy">${facts(property) ? `<div class="property-facts">${facts(property)}</div>` : ''}${property.description ? `<section class="property-description"><h2>Sobre esta propiedad</h2><p>${h(property.description)}</p></section>` : ''}${features.length ? `<section class="property-characteristics"><h2>Características</h2><ul>${features.map(feature => `<li>${h(feature)}</li>`).join('')}</ul></section>` : ''}</div><aside class="property-contact"><p class="contact-operation">${h(pretty(operation))}</p><strong class="contact-price">${h(price(property))}</strong><p>Consultanos por esta propiedad y te ayudamos con los próximos pasos.</p><a href="https://wa.me/59895008218?text=${message}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a><span class="contact-phone">+598 95 008 218</span></aside></div>` : ''}</article></div><section class="related-properties" id="relatedSection" aria-labelledby="relatedTitle" ${cards ? '' : 'hidden'}><div class="related-inner"><h2 id="relatedTitle">También te podría interesar</h2><div class="related-grid" id="relatedGrid">${cards}</div></div></section></main>
  <dialog class="gallery-dialog" id="galleryDialog" aria-label="Galería de fotografías"><button class="gallery-close" id="galleryClose" type="button" aria-label="Cerrar galería">×</button><div class="gallery-view"><img id="galleryImage" src="" alt=""><div class="gallery-controls"><button id="galleryPrev" type="button">Anterior</button><span id="galleryPosition"></span><button id="galleryNext" type="button">Siguiente</button></div></div></dialog><footer class="site-footer"><div><span>© Daver Inmobiliaria</span><span>Montevideo, Uruguay</span></div></footer></body></html>`;
}

export default async function handler(request, response) {
  const id = String(request.query?.id || '');
  let property = null;
  try {
    property = await getProperty(id);
  } catch (error) {
    console.error('Property unavailable', error);
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    return response.status(503).send(page(null, id, [], true));
  }
  if (!property) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    return response.status(404).send(page(null, id));
  }
  let related = [];
  try {
    related = (await getProperties())
      .filter(candidate => candidate.id !== id && candidate.title && Array.isArray(candidate.images) && candidate.images.some(safeImage))
      .sort((a, b) => score(property, b) - score(property, a))
      .slice(0, 4);
  } catch (error) {
    console.error('Recommendations unavailable', error);
  }
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return response.status(200).send(page(property, id, related));
}
