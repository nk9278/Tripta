<?php
declare(strict_types=1);

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('tt_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function current_user(): ?array {
    start_session();
    if (empty($_SESSION['uid'])) return null;
    static $u = false;
    if ($u === false) {
        $u = one('SELECT id, name, email, role FROM admin_users WHERE id = ? AND is_active = 1', [$_SESSION['uid']]);
        if (!$u) { $_SESSION = []; }
    }
    return $u;
}

function require_user(bool $csrf = true): array {
    $u = current_user();
    if (!$u) fail(401, 'Please sign in.');
    if ($csrf && !in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($sent) || !hash_equals((string) ($_SESSION['csrf'] ?? ''), $sent)) fail(403, 'Your session expired. Reload the page and try again.');
    }
    return $u;
}
function require_owner(): array {
    $u = require_user();
    if ($u['role'] !== 'owner') fail(403, 'Only the owner can do this.');
    return $u;
}

function login(string $email, string $password): array {
    start_session();
    $ip = client_ip();
    $recent = (int) scalar("SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND success = 0 AND created_at > (UTC_TIMESTAMP() - INTERVAL 15 MINUTE)", [$ip]);
    if ($recent >= 8) fail(429, 'Too many attempts. Please wait 15 minutes and try again.');
    $u = one('SELECT * FROM admin_users WHERE email = ? AND is_active = 1', [mb_strtolower($email)]);
    // always verify against something so timing does not reveal whether the email exists
    $hash = $u['password_hash'] ?? '$2y$10$usesomesillystringforsaltuQ8xkQ7m3b0o1j9y5f2c0oV9r7yT1nS';
    $ok = password_verify($password, $hash) && $u;
    q('INSERT INTO login_attempts (ip, email, success) VALUES (?,?,?)', [$ip, mb_substr($email, 0, 190), $ok ? 1 : 0]);
    if (!$ok) fail(401, 'That email or password is not right.');
    session_regenerate_id(true);
    $_SESSION['uid'] = (int) $u['id'];
    $_SESSION['csrf'] = bin2hex(random_bytes(24));
    if (password_needs_rehash($hash, PASSWORD_DEFAULT)) q('UPDATE admin_users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
    q('UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [$u['id']]);
    return ['id' => (int) $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']];
}
