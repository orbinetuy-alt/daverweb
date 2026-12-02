<?php
declare(strict_types=1);
require __DIR__ . '/seo-data.php';

$properties = daver_documents();
if ($properties === null) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Sitemap temporalmente no disponible';
    exit;
}

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=300');
function xml_url(string $url, ?string $lastmod = null): void {
    echo "  <url><loc>", htmlspecialchars($url, ENT_XML1, 'UTF-8'), "</loc>";
    if ($lastmod) echo '<lastmod>', htmlspecialchars($lastmod, ENT_XML1, 'UTF-8'), '</lastmod>';
    echo "</url>\n";
}

echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
xml_url(DAVER_BASE_URL . '/');
xml_url(DAVER_BASE_URL . '/properties.html');
foreach ($properties as $property) {
    $stamp = $property['updatedAt'] ?? $property['createdAt'] ?? null;
    $date = is_string($stamp) ? substr($stamp, 0, 10) : null;
    xml_url(daver_property_url($property['id']), $date);
}
echo "</urlset>\n";
