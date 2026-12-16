<?php
/**
 * Next Valley — Independent Tenant Website Sync Receiver (sync.php)
 *
 * Upload this single file to your school website's public root (e.g. public_html/sync.php).
 * Supports both Newton Academy Main Section (tenant_id = 8 -> /cms-sync)
 * and Newton Academy - Junior Section (tenant_id = 21 -> /cms-sync-junior).
 * Requirements: PHP 8.0+ with JSON (and cURL or allow_url_fopen). Zero external libraries or MySQL needed.
 *
 * Endpoints:
 *   POST /sync.php                        -> Signed webhook push receiver (auto-sync + ping)
 *   GET  /sync.php?action=health         -> Public readiness status (no secrets exposed)
 *   GET  /sync.php?action=pull           -> Manual/cron fallback pull (requires X-NV-Pull-Key or ?key=)
 */

if (!defined('NV_TENANT_ID')) {
    define('NV_TENANT_ID', 8);
}
if (!defined('NV_SYNC_SECRET')) {
    define('NV_SYNC_SECRET', 'REPLACE_WITH_MAIN_SYNC_SECRET');
}
if (!defined('NV_JUNIOR_TENANT_ID')) {
    define('NV_JUNIOR_TENANT_ID', 21);
}
if (!defined('NV_JUNIOR_SYNC_SECRET')) {
    define('NV_JUNIOR_SYNC_SECRET', 'REPLACE_WITH_JUNIOR_SYNC_SECRET');
}
if (!defined('NV_BACKEND_BASE_URL')) {
    define('NV_BACKEND_BASE_URL', 'https://api.nextvalley.in');
}
if (!defined('NV_ALLOWED_BACKEND_HOST')) {
    define('NV_ALLOWED_BACKEND_HOST', 'api.nextvalley.in');
}
if (!defined('NV_DATA_DIR')) {
    define('NV_DATA_DIR', __DIR__ . '/cms-sync');
}
if (!defined('NV_MEDIA_PUBLIC_PREFIX')) {
    define('NV_MEDIA_PUBLIC_PREFIX', '/cms-sync/media');
}
if (!defined('NV_JUNIOR_DATA_DIR')) {
    define('NV_JUNIOR_DATA_DIR', __DIR__ . '/cms-sync-junior');
}
if (!defined('NV_JUNIOR_MEDIA_PUBLIC_PREFIX')) {
    define('NV_JUNIOR_MEDIA_PUBLIC_PREFIX', '/cms-sync-junior/media');
}

if (!function_exists('nv_cms_sync_tenants')) {
    function nv_cms_sync_tenants(): array
    {
        return [
            (int) NV_TENANT_ID => [
                'tenant_id'    => (int) NV_TENANT_ID,
                'secret'       => (string) NV_SYNC_SECRET,
                'data_dir'     => rtrim((string) NV_DATA_DIR, '/\\'),
                'media_prefix' => rtrim((string) NV_MEDIA_PUBLIC_PREFIX, '/'),
            ],
            (int) NV_JUNIOR_TENANT_ID => [
                'tenant_id'    => (int) NV_JUNIOR_TENANT_ID,
                'secret'       => (string) NV_JUNIOR_SYNC_SECRET,
                'data_dir'     => rtrim((string) NV_JUNIOR_DATA_DIR, '/\\'),
                'media_prefix' => rtrim((string) NV_JUNIOR_MEDIA_PUBLIC_PREFIX, '/'),
            ],
        ];
    }
}

if (!function_exists('nv_cms_sync_is_safe_key')) {
    function nv_cms_sync_is_safe_key(string $key): bool
    {
        if ($key === '' || str_contains($key, '..') || str_contains($key, "\0")) {
            return false;
        }
        if (!str_starts_with($key, 'uploads/')) {
            return false;
        }
        if (preg_match('/^[a-zA-Z0-9\/._-]+$/', $key) !== 1) {
            return false;
        }
        $ext = strtolower((string) pathinfo($key, PATHINFO_EXTENSION));
        $allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'ico', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'mp4', 'webm'];
        return in_array($ext, $allowed, true);
    }
}

if (!function_exists('nv_cms_sync_ensure_dir')) {
    function nv_cms_sync_ensure_dir(string $dir): bool
    {
        if (is_dir($dir)) {
            return is_writable($dir);
        }
        return @mkdir($dir, 0755, true) || is_dir($dir);
    }
}

if (!function_exists('nv_cms_sync_write_atomic')) {
    function nv_cms_sync_write_atomic(string $path, string $contents): bool
    {
        $dir = dirname($path);
        if (!nv_cms_sync_ensure_dir($dir)) {
            return false;
        }
        $tmp = $path . '.tmp.' . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, $contents, LOCK_EX) === false) {
            @unlink($tmp);
            return false;
        }
        if (!@rename($tmp, $path)) {
            @unlink($tmp);
            return false;
        }
        return true;
    }
}

if (!function_exists('nv_cms_sync_read_json')) {
    function nv_cms_sync_read_json(string $path): array
    {
        if (!is_file($path) || !is_readable($path)) {
            return [];
        }
        $raw = @file_get_contents($path);
        if ($raw === false || $raw === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }
}

if (!function_exists('nv_cms_sync_http_get')) {
    function nv_cms_sync_http_get(string $url, array $extraHeaders = []): ?string
    {
        $headers = array_merge(['Accept: application/json, */*'], $extraHeaders);

        if (function_exists('curl_init')) {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_CONNECTTIMEOUT => 6,
                CURLOPT_TIMEOUT        => 20,
                CURLOPT_SSL_VERIFYPEER => true,
                CURLOPT_HTTPHEADER     => $headers,
            ]);
            $body = curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
            curl_close($ch);
            if (is_string($body) && $code >= 200 && $code < 300) {
                return $body;
            }
            return null;
        }

        if (filter_var((string) ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
            $ctx = stream_context_create([
                'http' => [
                    'method'          => 'GET',
                    'timeout'         => 20,
                    'follow_location' => 0,
                    'ignore_errors'   => true,
                    'header'          => implode("\r\n", $headers) . "\r\n",
                ],
            ]);
            $body = @file_get_contents($url, false, $ctx);
            return is_string($body) && $body !== '' ? $body : null;
        }

        return null;
    }
}

if (!function_exists('nv_cms_sync_rewrite_urls')) {
    function nv_cms_sync_rewrite_urls(mixed $value, array $rewrites): mixed
    {
        if (is_string($value)) {
            return $rewrites[$value] ?? $value;
        }
        if (is_array($value)) {
            foreach ($value as $k => $v) {
                $value[$k] = nv_cms_sync_rewrite_urls($v, $rewrites);
            }
        }
        return $value;
    }
}

if (!function_exists('nv_cms_sync_harden_media_dir')) {
    function nv_cms_sync_harden_media_dir(string $mediaDir): void
    {
        nv_cms_sync_ensure_dir($mediaDir);
        $htaccessPath = $mediaDir . '/.htaccess';
        $rules = "Options -Indexes\n<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|php8|phar|cgi|pl|py|sh|asp|aspx|jsp)$\">\n    Require all denied\n</FilesMatch>\n";
        if (!is_file($htaccessPath) || @file_get_contents($htaccessPath) !== $rules) {
            nv_cms_sync_write_atomic($htaccessPath, $rules);
        }
    }
}

if (!function_exists('nv_cms_sync_apply_bundle')) {
    function nv_cms_sync_apply_bundle(array $bundle, bool $syncMedia = true, ?array $tenantConfig = null): array
    {
        $tenantId = (int) ($tenantConfig['tenant_id'] ?? ($bundle['tenant_id'] ?? NV_TENANT_ID));
        $dataDir = rtrim((string) ($tenantConfig['data_dir'] ?? NV_DATA_DIR), '/\\');
        $mediaPublicPrefix = rtrim((string) ($tenantConfig['media_prefix'] ?? NV_MEDIA_PUBLIC_PREFIX), '/');
        $mediaDir = $dataDir . '/media';

        if (!nv_cms_sync_ensure_dir($dataDir)) {
            return ['http_code' => 500, 'body' => ['ok' => false, 'error' => 'CMS sync directory is not writable.']];
        }
        nv_cms_sync_harden_media_dir($mediaDir);

        $manifest = isset($bundle['media_manifest']) && is_array($bundle['media_manifest']) ? $bundle['media_manifest'] : [];
        $inlineMedia = isset($bundle['inline_media']) && is_array($bundle['inline_media']) ? $bundle['inline_media'] : [];
        $prevHashes = nv_cms_sync_read_json($dataDir . '/.media-hashes.json');

        $newHashes = [];
        $urlRewrites = [];
        $mediaTotal = 0;
        $mediaDownloaded = 0;
        $mediaSkipped = 0;
        $mediaPruned = 0;
        $mediaFailed = 0;

        if ($syncMedia) {
            foreach ($manifest as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $key = (string) ($item['key'] ?? '');
                $sourceUrl = (string) ($item['source_url'] ?? '');
                $expectedHash = (string) ($item['sha256'] ?? '');
                if (!nv_cms_sync_is_safe_key($key)) {
                    continue;
                }

                $mediaTotal++;
                $destPath = $mediaDir . '/' . $key;
                $localUrl = $mediaPublicPrefix . '/' . $key;

                if (is_file($destPath)) {
                    $existingHash = $prevHashes[$key] ?? (@hash_file('sha256', $destPath) ?: '');
                    if ($expectedHash === '' || ($existingHash !== '' && hash_equals($expectedHash, $existingHash))) {
                        $newHashes[$key] = $existingHash;
                        if ($sourceUrl !== '') {
                            $urlRewrites[$sourceUrl] = $localUrl;
                        }
                        $mediaSkipped++;
                        continue;
                    }
                }

                $written = false;
                if (isset($inlineMedia[$key]) && is_string($inlineMedia[$key])) {
                    $bytes = base64_decode($inlineMedia[$key], true);
                    if ($bytes !== false) {
                        $actualHash = hash('sha256', $bytes);
                        if ($expectedHash === '' || hash_equals($expectedHash, $actualHash)) {
                            if (nv_cms_sync_write_atomic($destPath, $bytes)) {
                                $newHashes[$key] = $actualHash;
                                if ($sourceUrl !== '') {
                                    $urlRewrites[$sourceUrl] = $localUrl;
                                }
                                $mediaDownloaded++;
                                $written = true;
                            }
                        }
                    }
                }

                if (!$written && $sourceUrl !== '') {
                    $parsed = parse_url($sourceUrl);
                    $host = strtolower((string) ($parsed['host'] ?? ''));
                    $path = (string) ($parsed['path'] ?? '');
                    if (
                        NV_ALLOWED_BACKEND_HOST !== ''
                        && $host === strtolower(NV_ALLOWED_BACKEND_HOST)
                        && str_contains($path, '/uploads/')
                    ) {
                        $bytes = nv_cms_sync_http_get($sourceUrl);
                        if (is_string($bytes) && $bytes !== '') {
                            $actualHash = hash('sha256', $bytes);
                            if ($expectedHash === '' || hash_equals($expectedHash, $actualHash)) {
                                if (nv_cms_sync_write_atomic($destPath, $bytes)) {
                                    $newHashes[$key] = $actualHash;
                                    $urlRewrites[$sourceUrl] = $localUrl;
                                    $mediaDownloaded++;
                                    $written = true;
                                }
                            }
                        }
                    }
                }

                if (!$written) {
                    $mediaFailed++;
                }
            }

            foreach ($prevHashes as $oldKey => $unused) {
                $oldKeyStr = (string) $oldKey;
                if (!isset($newHashes[$oldKeyStr]) && nv_cms_sync_is_safe_key($oldKeyStr)) {
                    $oldFile = $mediaDir . '/' . $oldKeyStr;
                    if (is_file($oldFile) && @unlink($oldFile)) {
                        $mediaPruned++;
                    }
                }
            }
        }

        $sections = isset($bundle['sections']) && is_array($bundle['sections']) ? $bundle['sections'] : [];
        $meta = isset($bundle['meta']) && is_array($bundle['meta']) ? $bundle['meta'] : [];

        if (!empty($urlRewrites)) {
            $sections = nv_cms_sync_rewrite_urls($sections, $urlRewrites);
            $meta = nv_cms_sync_rewrite_urls($meta, $urlRewrites);
        }

        $syncedAt = date('c');
        $cleanBundle = [
            'schema_version' => (int) ($bundle['schema_version'] ?? 1),
            'tenant_id'      => (int) ($bundle['tenant_id'] ?? $tenantId),
            'bundle_hash'    => (string) ($bundle['bundle_hash'] ?? ''),
            'generated_at'   => (string) ($bundle['generated_at'] ?? $syncedAt),
            'synced_at'      => $syncedAt,
            'meta'           => $meta,
            'sections'       => $sections,
        ];

        $flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
        nv_cms_sync_write_atomic($dataDir . '/bundle.json', (string) json_encode($cleanBundle, $flags));

        foreach ($sections as $sectionName => $sectionPayload) {
            if (preg_match('/^[a-z0-9_]+$/', (string) $sectionName) !== 1) {
                continue;
            }
            $envelope = [
                'success'   => true,
                'status'    => 'success',
                'message'   => 'Loaded from local synced CMS cache',
                'data'      => $sectionPayload,
                'synced_at' => $syncedAt,
            ];
            nv_cms_sync_write_atomic($dataDir . '/' . $sectionName . '.json', (string) json_encode($envelope, $flags));
        }

        $summary = [
            'ok'               => true,
            'tenant_id'        => $tenantId,
            'bundle_hash'      => $cleanBundle['bundle_hash'],
            'media_total'      => $mediaTotal,
            'media_downloaded' => $mediaDownloaded,
            'media_skipped'    => $mediaSkipped,
            'media_pruned'     => $mediaPruned,
            'media_failed'     => $mediaFailed,
            'synced_at'        => $syncedAt,
        ];

        nv_cms_sync_write_atomic($dataDir . '/.media-hashes.json', (string) json_encode($newHashes, $flags));
        nv_cms_sync_write_atomic($dataDir . '/manifest.json', (string) json_encode($summary, $flags));

        return ['http_code' => 200, 'body' => $summary];
    }
}

if (!function_exists('nv_cms_sync_tenant_health')) {
    function nv_cms_sync_tenant_health(array $tenantConfig): array
    {
        $dataDir = $tenantConfig['data_dir'];
        $manifest = nv_cms_sync_read_json($dataDir . '/manifest.json');
        $writable = is_dir($dataDir) ? is_writable($dataDir) : is_writable(dirname($dataDir));
        return [
            'ok'             => true,
            'service'        => 'nv-cms-sync',
            'tenant_id'      => $tenantConfig['tenant_id'],
            'writable'       => $writable,
            'has_bundle'     => is_file($dataDir . '/bundle.json'),
            'bundle_hash'    => $manifest['bundle_hash'] ?? null,
            'last_synced_at' => $manifest['synced_at'] ?? null,
        ];
    }
}

if (!function_exists('nv_cms_sync_handle')) {
    function nv_cms_sync_handle(string $method, array $query, array $headers, string $rawBody): array
    {
        $method = strtoupper($method);
        $normHeaders = [];
        foreach ($headers as $k => $v) {
            $normHeaders[strtolower((string) $k)] = is_array($v) ? (string) ($v[0] ?? '') : (string) $v;
        }
        $tenants = nv_cms_sync_tenants();

        if ($method === 'GET') {
            $action = (string) ($query['action'] ?? 'health');

            if ($action === 'pull') {
                $pullKey = (string) ($normHeaders['x-nv-pull-key'] ?? ($normHeaders['x-nv-sync-key'] ?? ($normHeaders['x-nv-sync-secret'] ?? ($normHeaders['x-sync-key'] ?? ($query['key'] ?? ($query['sync_key'] ?? ''))))));
                if ($pullKey === '') {
                    return ['http_code' => 401, 'body' => ['ok' => false, 'error' => 'Unauthorized pull key.']];
                }

                $requestedTenantId = (int) ($query['tenant_id'] ?? ($normHeaders['x-nv-tenant-id'] ?? 0));
                $matchedTenant = null;
                if ($requestedTenantId > 0) {
                    if (!isset($tenants[$requestedTenantId])) {
                        return ['http_code' => 403, 'body' => ['ok' => false, 'error' => 'Tenant ID mismatch.']];
                    }
                    if (hash_equals($tenants[$requestedTenantId]['secret'], $pullKey)) {
                        $matchedTenant = $tenants[$requestedTenantId];
                    }
                } else {
                    foreach ($tenants as $cfg) {
                        if (hash_equals($cfg['secret'], $pullKey)) {
                            $matchedTenant = $cfg;
                            break;
                        }
                    }
                }

                if ($matchedTenant === null) {
                    return ['http_code' => 401, 'body' => ['ok' => false, 'error' => 'Unauthorized pull key.']];
                }

                $bundleUrl = rtrim(NV_BACKEND_BASE_URL, '/') . '/api/frontend/bundle?tenant_id=' . $matchedTenant['tenant_id'];
                $raw = nv_cms_sync_http_get($bundleUrl, [
                    'X-NV-Sync-Secret: ' . $matchedTenant['secret'],
                    'X-NV-Sync-Key: ' . $matchedTenant['secret'],
                ]);
                if ($raw === null) {
                    return ['http_code' => 502, 'body' => ['ok' => false, 'error' => 'Failed to reach central ERP bundle endpoint.']];
                }
                $decoded = json_decode($raw, true);
                if (!is_array($decoded) || empty($decoded['data']) || !is_array($decoded['data'])) {
                    return ['http_code' => 502, 'body' => ['ok' => false, 'error' => 'Invalid bundle payload returned by central ERP.']];
                }
                return nv_cms_sync_apply_bundle($decoded['data'], true, $matchedTenant);
            }

            $requestedTenantId = (int) ($query['tenant_id'] ?? ($normHeaders['x-nv-tenant-id'] ?? 0));
            if ($requestedTenantId > 0) {
                if (!isset($tenants[$requestedTenantId])) {
                    return ['http_code' => 404, 'body' => ['ok' => false, 'error' => 'Unknown tenant ID.']];
                }
                return ['http_code' => 200, 'body' => nv_cms_sync_tenant_health($tenants[$requestedTenantId])];
            }

            $primary = nv_cms_sync_tenant_health($tenants[(int) NV_TENANT_ID]);
            $primary['tenants'] = [];
            foreach ($tenants as $tid => $cfg) {
                $primary['tenants'][(string) $tid] = nv_cms_sync_tenant_health($cfg);
            }
            return ['http_code' => 200, 'body' => $primary];
        }

        if ($method !== 'POST') {
            return ['http_code' => 405, 'body' => ['ok' => false, 'error' => 'Method not allowed.']];
        }

        $tenantHeader = (int) ($normHeaders['x-nv-tenant-id'] ?? 0);
        $tsHeader = (string) ($normHeaders['x-nv-timestamp'] ?? '');
        $sigHeader = (string) ($normHeaders['x-nv-signature'] ?? '');

        if (!isset($tenants[$tenantHeader])) {
            return ['http_code' => 403, 'body' => ['ok' => false, 'error' => 'Tenant ID mismatch.']];
        }
        $tenantConfig = $tenants[$tenantHeader];

        if ($tsHeader === '' || !ctype_digit($tsHeader) || abs(time() - (int) $tsHeader) > 300) {
            return ['http_code' => 401, 'body' => ['ok' => false, 'error' => 'Expired or invalid timestamp.']];
        }

        $expectedSig = 'sha256=' . hash_hmac('sha256', $tsHeader . '.' . $rawBody, $tenantConfig['secret']);
        if ($sigHeader === '' || !hash_equals($expectedSig, $sigHeader)) {
            return ['http_code' => 401, 'body' => ['ok' => false, 'error' => 'Invalid HMAC signature.']];
        }

        $payload = json_decode($rawBody, true);
        if (!is_array($payload)) {
            return ['http_code' => 400, 'body' => ['ok' => false, 'error' => 'Invalid JSON request body.']];
        }

        if (($payload['event'] ?? '') === 'ping') {
            $dataDir = $tenantConfig['data_dir'];
            $writable = nv_cms_sync_ensure_dir($dataDir) && is_writable($dataDir);
            return [
                'http_code' => $writable ? 200 : 500,
                'body'      => [
                    'ok'          => $writable,
                    'event'       => 'ping',
                    'tenant_id'   => $tenantConfig['tenant_id'],
                    'writable'    => $writable,
                    'php_version' => PHP_VERSION,
                    'message'     => $writable ? 'Sync receiver connected and directory is writable.' : 'cms-sync directory is not writable.',
                ],
            ];
        }

        $bundle = isset($payload['bundle']) && is_array($payload['bundle']) ? $payload['bundle'] : $payload;
        if ((int) ($bundle['tenant_id'] ?? 0) !== $tenantConfig['tenant_id'] || !isset($bundle['sections']) || !is_array($bundle['sections'])) {
            return ['http_code' => 422, 'body' => ['ok' => false, 'error' => 'Invalid CMS bundle structure or tenant ID.']];
        }

        $syncMedia = array_key_exists('sync_media', $payload) ? (bool) $payload['sync_media'] : true;
        return nv_cms_sync_apply_bundle($bundle, $syncMedia, $tenantConfig);
    }
}

if (!defined('NV_SYNC_TEST_MODE')) {
    $headers = function_exists('getallheaders') ? (getallheaders() ?: []) : [];
    foreach ($_SERVER as $key => $val) {
        if (str_starts_with($key, 'HTTP_')) {
            $hName = str_replace('_', '-', strtolower(substr($key, 5)));
            if (!isset($headers[$hName])) {
                $headers[$hName] = (string) $val;
            }
        }
    }

    $result = nv_cms_sync_handle(
        (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'),
        $_GET,
        $headers,
        (string) file_get_contents('php://input')
    );

    http_response_code((int) ($result['http_code'] ?? 200));
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($result['body'] ?? ['ok' => false], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
