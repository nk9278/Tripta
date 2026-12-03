<?php
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/media.php';

// ---- CORS: same-origin in production. Extra origins only if listed in config.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, (array) cfg('allowed_origins', []), true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Vary: Origin');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$GLOBALS['ROUTES'] = [];
function route(string $method, string $pattern, callable $fn): void { $GLOBALS['ROUTES'][] = [$method, $pattern, $fn]; }
foreach (glob(__DIR__ . '/routes/*.php') as $f) require $f;

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#^.*?/api/?#', '', $path);   // works at /api/... and in subfolders
$path = trim($path, '/');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pathMatched = false;
    foreach ($GLOBALS['ROUTES'] as [$m, $pat, $fn]) {
        $re = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pat) . '$#';
        if (!preg_match($re, $path, $mm)) continue;
        $pathMatched = true;
        if ($m !== $method) continue;
        $params = array_filter($mm, 'is_string', ARRAY_FILTER_USE_KEY);
        $out = $fn($params);
        json_out($out ?? ['ok' => true]);
    }
    if ($pathMatched) fail(405, 'Method not allowed.');
    fail(404, 'Not found.');
} catch (HttpError $e) {
    json_out(['error' => $e->getMessage()] + $e->extra, $e->status);
} catch (PDOException $e) {
    error_log('[tt-api] db: ' . $e->getMessage());
    $msg = cfg('debug', false) ? 'Database error: ' . $e->getMessage() : 'The database is not reachable right now. Please try again shortly.';
    json_out(['error' => $msg], 500);
} catch (Throwable $e) {
    error_log('[tt-api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => cfg('debug', false) ? $e->getMessage() : 'Something went wrong on the server.'], 500);
}
