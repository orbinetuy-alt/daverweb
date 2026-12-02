<?php
declare(strict_types=1);

const DAVER_BASE_URL = 'https://daverinmobiliaria.com';
const DAVER_FIRESTORE_ROOT = 'https://firestore.googleapis.com/v1/projects/daver-inmobiliaria-65e82/databases/(default)/documents/properties';

function daver_fetch_json(string $url): array {
    $handle = curl_init($url);
    curl_setopt_array($handle, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
    ]);
    $response = curl_exec($handle);
    $status = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
    $data = is_string($response) ? json_decode($response, true) : null;
    return ['status' => $status, 'body' => is_array($data) ? $data : null];
}

function daver_firestore_value(array $value): mixed {
    if (isset($value['stringValue'])) return $value['stringValue'];
    if (isset($value['timestampValue'])) return $value['timestampValue'];
    if (isset($value['integerValue'])) return (int) $value['integerValue'];
    if (isset($value['doubleValue'])) return (float) $value['doubleValue'];
    if (isset($value['booleanValue'])) return (bool) $value['booleanValue'];
    if (isset($value['arrayValue'])) return array_map('daver_firestore_value', $value['arrayValue']['values'] ?? []);
    if (isset($value['mapValue'])) return daver_firestore_fields($value['mapValue']['fields'] ?? []);
    return null;
}

function daver_firestore_fields(array $fields): array {
    $result = [];
    foreach ($fields as $name => $value) $result[$name] = daver_firestore_value($value);
    return $result;
}

function daver_document(string $id): array|null|false {
    if (!preg_match('/^[A-Za-z0-9]{1,80}$/', $id)) return null;
    $response = daver_fetch_json(DAVER_FIRESTORE_ROOT . '/' . rawurlencode($id));
    if ($response['status'] === 404) return null;
    if ($response['status'] !== 200 || empty($response['body']['fields'])) return false;
    return ['id' => $id, ...daver_firestore_fields($response['body']['fields'])];
}

function daver_documents(): ?array {
    $documents = [];
    $pageToken = '';
    do {
        $url = DAVER_FIRESTORE_ROOT . '?pageSize=1000';
        if ($pageToken !== '') $url .= '&pageToken=' . rawurlencode($pageToken);
        $response = daver_fetch_json($url);
        if ($response['status'] !== 200 || $response['body'] === null) return null;
        $data = $response['body'];
        foreach ($data['documents'] ?? [] as $document) {
            $id = basename($document['name'] ?? '');
            $property = ['id' => $id, ...daver_firestore_fields($document['fields'] ?? [])];
            if (!empty($property['title'])) $documents[] = $property;
        }
        $pageToken = $data['nextPageToken'] ?? '';
    } while ($pageToken !== '');
    return $documents;
}

function daver_h(mixed $value): string {
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function daver_pretty(string $value): string {
    return ucwords(str_replace('-', ' ', $value));
}

function daver_image(mixed $value): string {
    return is_string($value) && str_starts_with($value, 'https://') ? $value : '';
}

function daver_price(array $property): string {
    $amount = (float) ($property['price'] ?? 0);
    return (($property['currency'] ?? '') === 'UYU' ? '$ ' : 'USD ') . number_format($amount, 0, ',', '.');
}

function daver_property_url(string $id): string {
    return DAVER_BASE_URL . '/property.php?id=' . rawurlencode($id);
}
