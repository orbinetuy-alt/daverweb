<?php
declare(strict_types=1);
require __DIR__ . '/seo-data.php';

$id = (string) ($_GET['id'] ?? '');
$property = daver_document($id);
if ($property === null) http_response_code(404);
if ($property === false) http_response_code(503);

$valid = is_array($property) && !empty($property['title']);
$title = $valid ? (string) $property['title'] : 'Propiedad no disponible';
$type = $valid ? ucfirst((string) ($property['type'] ?? 'propiedad')) : 'Propiedad';
$operation = $valid && ($property['operation'] ?? '') === 'venta' ? 'venta' : 'alquiler';
$neighborhood = $valid ? daver_pretty((string) ($property['neighborhood'] ?? '')) : '';
$city = $valid ? (trim((string) ($property['city'] ?? '')) ?: 'Montevideo') : 'Montevideo';
$address = $valid ? (string) ($property['address'] ?? '') : '';
$canonical = $valid ? daver_property_url($id) : '';
$images = $valid ? array_values(array_filter(array_map('daver_image', (array) ($property['images'] ?? [])))) : [];
$facts = [];
if ($valid) {
    foreach (['bedrooms' => 'Dormitorios', 'bathrooms' => 'Baños', 'area' => 'Superficie', 'garages' => 'Garage'] as $field => $label) {
        if ((float) ($property[$field] ?? 0) > 0) $facts[] = ['value' => $property[$field] . ($field === 'area' ? ' m²' : ''), 'label' => $label];
    }
}
$summary = $valid ? $type . ' en ' . $operation . ' en ' . ($neighborhood ?: $city) . ', Montevideo. ' . daver_price($property) . '. Consultá en Daver Inmobiliaria.' : 'Conocé las propiedades de Daver Inmobiliaria en Montevideo.';
$message = $valid ? rawurlencode('Hola, buenas. Vi esta propiedad en la web (' . $canonical . ') y me gustaría consultar por ella.') : '';
$related = [];
if ($valid) {
    foreach (daver_documents() ?? [] as $candidate) {
        if ($candidate['id'] === $id || empty($candidate['title']) || empty(array_filter(array_map('daver_image', (array) ($candidate['images'] ?? []))))) continue;
        $score = 0;
        if (($candidate['operation'] ?? '') === ($property['operation'] ?? '')) $score += 50;
        if (($candidate['type'] ?? '') === ($property['type'] ?? '')) $score += 40;
        if (!empty($candidate['neighborhood']) && $candidate['neighborhood'] === ($property['neighborhood'] ?? '')) $score += 24;
        if (($candidate['city'] ?? '') === ($property['city'] ?? '')) $score += 5;
        $related[] = ['property' => $candidate, 'score' => $score];
    }
    usort($related, static fn($a, $b) => $b['score'] <=> $a['score']);
    $related = array_slice($related, 0, 4);
}

$schema = null;
if ($valid) {
    $schema = [
        '@context' => 'https://schema.org',
        '@type' => 'RealEstateListing',
        '@id' => $canonical . '#listing',
        'url' => $canonical,
        'name' => $title,
        'description' => (string) (($property['description'] ?? '') ?: $summary),
        'inLanguage' => 'es-UY',
        'publisher' => ['@id' => DAVER_BASE_URL . '/#organization'],
        'mainEntity' => [
            '@type' => 'Place',
            'name' => $title,
            'address' => [
                '@type' => 'PostalAddress',
                'streetAddress' => $address,
                'addressLocality' => $city,
                'addressRegion' => 'Montevideo',
                'addressCountry' => 'UY',
            ],
        ],
        'offers' => [
            '@type' => 'Offer',
            'price' => (float) ($property['price'] ?? 0),
            'priceCurrency' => (string) ($property['currency'] ?? 'USD'),
            'businessFunction' => $operation === 'venta' ? 'http://purl.org/goodrelations/v1#Sell' : 'http://purl.org/goodrelations/v1#LeaseOut',
            'seller' => ['@id' => DAVER_BASE_URL . '/#organization'],
        ],
        'breadcrumb' => [
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => 'Inicio', 'item' => DAVER_BASE_URL . '/'],
                ['@type' => 'ListItem', 'position' => 2, 'name' => 'Propiedades', 'item' => DAVER_BASE_URL . '/properties.html'],
                ['@type' => 'ListItem', 'position' => 3, 'name' => $title, 'item' => $canonical],
            ],
        ],
    ];
    if ($images) $schema['image'] = $images[0];
    if (!empty($property['createdAt'])) $schema['datePosted'] = (string) $property['createdAt'];
}
?>
<!doctype html>
<html lang="es-UY">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffffff">
  <meta name="description" id="pageDescription" content="<?= daver_h($summary) ?>">
  <?php if (!$valid): ?><meta name="robots" content="noindex,follow"><?php endif; ?>
  <?php if ($canonical): ?><link rel="canonical" id="canonicalUrl" href="<?= daver_h($canonical) ?>"><?php endif; ?>
  <title><?= daver_h($title) ?> | Daver Inmobiliaria</title>
  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_UY">
  <meta property="og:site_name" content="Daver Inmobiliaria">
  <meta property="og:title" id="ogTitle" content="<?= daver_h($title . ' | Daver Inmobiliaria') ?>">
  <meta property="og:description" id="ogDescription" content="<?= daver_h($summary) ?>">
  <?php if ($canonical): ?><meta property="og:url" id="ogUrl" content="<?= daver_h($canonical) ?>"><?php endif; ?>
  <?php if ($images): ?><meta property="og:image" id="ogImage" content="<?= daver_h($images[0]) ?>"><?php endif; ?>
  <meta name="twitter:card" content="summary_large_image">
  <?php if ($schema): ?><script type="application/ld+json" id="propertySchema"><?= json_encode($schema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script><?php endif; ?>
  <link rel="icon" href="assets/logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css?v=13">
  <link rel="stylesheet" href="property.css?v=2">
  <script type="module" src="property.js?v=8"></script>
  <script type="module" src="motion.js?v=2"></script>
</head>
<body>
  <header class="site-header">
    <div class="nav-shell">
      <a class="brand" href="/" aria-label="Daver Inmobiliaria, inicio"><img src="assets/logo.png" alt="Daver Inmobiliaria" width="76" height="76"></a>
      <nav class="main-nav" aria-label="Navegación principal">
        <a href="properties.html">Propiedades</a>
        <a href="/#contacto">Contacto</a>
      </nav>
    </div>
  </header>
  <main class="property-page">
    <div class="property-shell">
      <a class="back-link" href="properties.html">Volver a propiedades</a>
      <div id="propertyState" class="property-state" role="status" <?= $valid ? 'hidden' : '' ?>><?= daver_h($property === false ? 'No pudimos cargar la propiedad. Intentá nuevamente.' : 'No encontramos esta propiedad.') ?></div>
      <article id="propertyContent" <?= $valid ? '' : 'hidden' ?>>
        <?php if ($valid): ?>
        <div class="property-heading"><p class="property-kicker"><?= daver_h(ucfirst($operation)) ?> · <?= daver_h($type) ?></p><h1><?= daver_h($title) ?></h1><p class="property-location"><?= daver_h(implode(', ', array_filter([$address, $neighborhood, $city]))) ?></p></div>
        <?php if ($images): ?>
        <div class="property-gallery<?= count($images) < 2 ? ' single-photo' : '' ?>">
          <button class="property-photo" type="button" data-image-index="0" aria-label="Abrir foto 1"><img src="<?= daver_h($images[0]) ?>" alt="<?= daver_h($title) ?>" fetchpriority="high"></button>
          <div class="property-gallery-side">
            <?php foreach (array_slice($images, 1, 2) as $offset => $image): ?><button class="property-photo" type="button" data-image-index="<?= $offset + 1 ?>" aria-label="Abrir foto <?= $offset + 2 ?>"><img src="<?= daver_h($image) ?>" alt="Foto <?= $offset + 2 ?> de <?= daver_h($title) ?>" loading="lazy"></button><?php endforeach; ?>
          </div>
          <button class="view-photos" type="button" id="viewPhotos">Ver todas las fotos (<?= count($images) ?>)</button>
        </div>
        <?php else: ?><div class="photo-empty">Fotos próximamente</div><?php endif; ?>
        <div class="property-layout">
          <div class="property-copy">
            <?php if ($facts): ?><div class="property-facts"><?php foreach ($facts as $fact): ?><div class="property-fact"><strong><?= daver_h($fact['value']) ?></strong><span><?= daver_h($fact['label']) ?></span></div><?php endforeach; ?></div><?php endif; ?>
            <?php if (!empty($property['description'])): ?><section class="property-description"><h2>Sobre esta propiedad</h2><p><?= daver_h($property['description']) ?></p></section><?php endif; ?>
            <?php if (!empty($property['features'])): ?><section class="property-characteristics"><h2>Características</h2><ul><?php foreach ((array) $property['features'] as $feature): ?><li><?= daver_h($feature) ?></li><?php endforeach; ?></ul></section><?php endif; ?>
          </div>
          <aside class="property-contact"><p class="contact-operation"><?= daver_h(ucfirst($operation)) ?></p><strong class="contact-price"><?= daver_h(daver_price($property)) ?></strong><p>Consultanos por esta propiedad y te ayudamos con los próximos pasos.</p><a href="https://wa.me/59895008218?text=<?= daver_h($message) ?>" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a><span class="contact-phone">+598 95 008 218</span></aside>
        </div>
        <?php endif; ?>
      </article>
    </div>
    <section class="related-properties" id="relatedSection" aria-labelledby="relatedTitle" <?= $related ? '' : 'hidden' ?>><div class="related-inner"><h2 id="relatedTitle">También te podría interesar</h2><div class="related-grid" id="relatedGrid"><?php foreach ($related as $item): $candidate = $item['property']; $image = current(array_filter(array_map('daver_image', (array) ($candidate['images'] ?? [])))); ?><a class="related-card" href="property.php?id=<?= daver_h(rawurlencode($candidate['id'])) ?>"><span class="related-photo"><img src="<?= daver_h($image) ?>" alt="<?= daver_h($candidate['title']) ?>" loading="lazy"></span><span class="related-card-body"><span class="related-meta"><?= daver_h(ucfirst((string) ($candidate['operation'] ?? ''))) ?> · <?= daver_h(daver_pretty((string) ($candidate['type'] ?? 'propiedad'))) ?></span><span class="related-title"><?= daver_h($candidate['title']) ?></span><span class="related-location"><?= daver_h(daver_pretty((string) (($candidate['neighborhood'] ?? '') ?: ($candidate['city'] ?? 'Montevideo')))) ?></span><strong class="related-price"><?= daver_h(daver_price($candidate)) ?></strong></span></a><?php endforeach; ?></div></div></section>
  </main>
  <dialog class="gallery-dialog" id="galleryDialog" aria-label="Galería de fotografías"><button class="gallery-close" id="galleryClose" type="button" aria-label="Cerrar galería">×</button><div class="gallery-view"><img id="galleryImage" src="" alt=""><div class="gallery-controls"><button id="galleryPrev" type="button">Anterior</button><span id="galleryPosition"></span><button id="galleryNext" type="button">Siguiente</button></div></div></dialog>
  <footer class="site-footer"><div><span>© Daver Inmobiliaria</span><span>Montevideo, Uruguay</span></div></footer>
</body>
</html>
