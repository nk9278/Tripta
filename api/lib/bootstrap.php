<?php
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');
mb_internal_encoding('UTF-8');
date_default_timezone_set('UTC');

const API_ROOT = __DIR__ . '/..';

function cfg(string $key, $default = null) {
    static $c = null;
    if ($c === null) {
        $f = API_ROOT . '/config.local.php';
        $c = is_file($f) ? (array) require $f : [];
        foreach (['db_host','db_name','db_user','db_pass','db_port','site_url','setup_key'] as $k) {
            $env = getenv('TT_' . strtoupper($k));
            if ($env !== false && $env !== '') $c[$k] = $env;
        }
    }
    return $c[$key] ?? $default;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', cfg('db_host', 'localhost'), (int) cfg('db_port', 3306), cfg('db_name', ''));
    $pdo = new PDO($dsn, (string) cfg('db_user', ''), (string) cfg('db_pass', ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    return $pdo;
}

function q(string $sql, array $args = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($args);
    return $st;
}
function one(string $sql, array $args = []): ?array { $r = q($sql, $args)->fetch(); return $r ?: null; }
function all(string $sql, array $args = []): array { return q($sql, $args)->fetchAll(); }
function scalar(string $sql, array $args = []) { $r = q($sql, $args)->fetchColumn(); return $r === false ? null : $r; }

/* ------------------------------------------------------------ responses */
class HttpError extends Exception {
    public function __construct(public int $status, string $msg, public array $extra = []) { parent::__construct($msg); }
}
function fail(int $status, string $msg, array $extra = []): never { throw new HttpError($status, $msg, $extra); }

function json_out($data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function body(): array {
    static $b = null;
    if ($b !== null) return $b;
    $raw = file_get_contents('php://input') ?: '';
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($ct, 'application/json') !== false) {
        $b = json_decode($raw, true);
        if (!is_array($b)) $b = [];
    } else {
        $b = $_POST;
    }
    return $b;
}

function str($v, int $max = 255): string {
    $v = is_string($v) ? trim($v) : '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $v) ?? '';
    return mb_substr($v, 0, $max);
}
function bool_int($v): int { return in_array($v, [true, 1, '1', 'true', 'on'], true) ? 1 : 0; }

function slugify(string $s): string {
    $s = mb_strtolower(trim($s));
    $s = preg_replace('/[^\p{L}\p{N}]+/u', '-', $s) ?? '';
    $s = trim($s, '-');
    if (function_exists('iconv')) { $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s); if ($t) $s = preg_replace('/[^a-z0-9-]+/', '', strtolower($t)) ?? $s; }
    return mb_substr($s !== '' ? $s : 'item', 0, 120);
}
function unique_slug(string $table, string $base, ?int $ignoreId = null): string {
    $slug = $base; $i = 2;
    while (scalar("SELECT COUNT(*) FROM `$table` WHERE slug = ?" . ($ignoreId ? ' AND id <> ' . (int) $ignoreId : ''), [$slug]) > 0) $slug = $base . '-' . $i++;
    return $slug;
}

function client_ip(): string {
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
}
function log_activity(string $action, string $entity, ?int $id, ?string $label = null): void {
    $u = $_SESSION['uid'] ?? null;
    try { q('INSERT INTO activity_log (user_id, action, entity, entity_id, label) VALUES (?,?,?,?,?)', [$u, $action, $entity, $id, $label ? mb_substr($label, 0, 255) : null]); } catch (Throwable $e) {}
}

/* ------------------------------------------------------------ HTML sanitiser (allow-list) */
function clean_html(string $html): string {
    if (trim($html) === '') return '';
    $allowed = ['p'=>[],'br'=>[],'strong'=>[],'b'=>[],'em'=>[],'i'=>[],'u'=>[],'h2'=>[],'h3'=>[],'h4'=>[],'ul'=>[],'ol'=>[],'li'=>[],
        'blockquote'=>[],'hr'=>[],'a'=>['href','title','target','rel'],'img'=>['src','alt','title','width','height'],'figure'=>[],'figcaption'=>[],'code'=>[],'pre'=>[],'span'=>[]];
    $prev = libxml_use_internal_errors(true);
    $doc = new DOMDocument('1.0', 'UTF-8');
    $doc->loadHTML('<?xml encoding="UTF-8"><div id="root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
    libxml_clear_errors(); libxml_use_internal_errors($prev);
    $root = $doc->getElementById('root');
    if (!$root) return '';
    $walk = function (DOMNode $node) use (&$walk, $allowed, $doc): void {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child->nodeType === XML_COMMENT_NODE) { $node->removeChild($child); continue; }
            if ($child->nodeType !== XML_ELEMENT_NODE) continue;
            $tag = strtolower($child->nodeName);
            if (in_array($tag, ['script','style','iframe','object','embed','form','input','button','svg','math','link','meta'], true)) { $node->removeChild($child); continue; }
            if (!isset($allowed[$tag])) {           // unwrap unknown tags but keep their text
                $walk($child);
                while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                $node->removeChild($child);
                continue;
            }
            foreach (iterator_to_array($child->attributes) as $attr) {
                $n = strtolower($attr->nodeName);
                if (!in_array($n, $allowed[$tag], true)) { $child->removeAttribute($attr->nodeName); continue; }
                if ($n === 'href' || $n === 'src') {
                    $v = trim($attr->nodeValue);
                    $ok = preg_match('#^(https?://|mailto:|/|\#)#i', $v) && !preg_match('#^\s*(javascript|data|vbscript):#i', $v);
                    if (!$ok) $child->removeAttribute($attr->nodeName);
                }
            }
            if ($tag === 'a') { $child->setAttribute('rel', 'noopener noreferrer'); }
            if ($tag === 'img') { $child->setAttribute('loading', 'lazy'); }
            $walk($child);
        }
    };
    $walk($root);
    $out = '';
    foreach ($root->childNodes as $c) $out .= $doc->saveHTML($c);
    return trim($out);
}

function reading_minutes(string $html): int {
    $words = str_word_count(strip_tags($html));
    return max(1, (int) ceil($words / 200));
}
