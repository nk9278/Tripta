<?php
route('POST', 'auth/login', function () {
    $b = body();
    $u = login(str($b['email'] ?? '', 190), (string) ($b['password'] ?? ''));
    return ['user' => $u, 'csrf' => $_SESSION['csrf']];
});
route('POST', 'auth/logout', function () {
    start_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', time() - 3600, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']); }
    session_destroy();
    return ['ok' => true];
});
route('GET', 'auth/me', function () {
    $u = current_user();
    if (!$u) return ['user' => null];
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return ['user' => $u, 'csrf' => $_SESSION['csrf']];
});
route('POST', 'auth/password', function () {
    $u = require_user();
    $b = body();
    $cur = (string) ($b['current'] ?? ''); $new = (string) ($b['password'] ?? '');
    $row = one('SELECT password_hash FROM admin_users WHERE id = ?', [$u['id']]);
    if (!password_verify($cur, $row['password_hash'])) fail(422, 'Your current password is not right.');
    if (mb_strlen($new) < 10) fail(422, 'Use at least 10 characters for the new password.');
    q('UPDATE admin_users SET password_hash = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $u['id']]);
    log_activity('password', 'user', (int) $u['id']);
    return ['ok' => true];
});

/* ---- team (owner only) */
route('GET', 'admin/users', function () { require_owner(); return ['items' => all('SELECT id, name, email, role, is_active, last_login_at, created_at FROM admin_users ORDER BY id')]; });
route('POST', 'admin/users', function () {
    require_owner();
    $b = body();
    $email = mb_strtolower(str($b['email'] ?? '', 190)); $name = str($b['name'] ?? '', 120); $pw = (string) ($b['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Enter a valid email.');
    if ($name === '') fail(422, 'Enter a name.');
    if (mb_strlen($pw) < 10) fail(422, 'Use at least 10 characters for the password.');
    if (scalar('SELECT COUNT(*) FROM admin_users WHERE email = ?', [$email])) fail(422, 'That email already has an account.');
    $role = ($b['role'] ?? '') === 'owner' ? 'owner' : 'editor';
    q('INSERT INTO admin_users (name, email, password_hash, role) VALUES (?,?,?,?)', [$name, $email, password_hash($pw, PASSWORD_DEFAULT), $role]);
    $id = (int) db()->lastInsertId(); log_activity('create', 'user', $id, $email);
    return ['id' => $id];
});
route('PUT', 'admin/users/{id}', function ($p) {
    $me = require_owner();
    $id = (int) $p['id']; $b = body();
    if (!one('SELECT id FROM admin_users WHERE id = ?', [$id])) fail(404, 'Not found.');
    if ($id === (int) $me['id'] && isset($b['is_active']) && !bool_int($b['is_active'])) fail(422, 'You cannot switch off your own account.');
    if (isset($b['name'])) q('UPDATE admin_users SET name = ? WHERE id = ?', [str($b['name'], 120), $id]);
    if (isset($b['role'])) { if ($id === (int) $me['id'] && $b['role'] !== 'owner') fail(422, 'You cannot remove your own owner role.'); q('UPDATE admin_users SET role = ? WHERE id = ?', [$b['role'] === 'owner' ? 'owner' : 'editor', $id]); }
    if (isset($b['is_active'])) q('UPDATE admin_users SET is_active = ? WHERE id = ?', [bool_int($b['is_active']), $id]);
    if (!empty($b['password'])) { if (mb_strlen((string) $b['password']) < 10) fail(422, 'Use at least 10 characters.'); q('UPDATE admin_users SET password_hash = ? WHERE id = ?', [password_hash((string) $b['password'], PASSWORD_DEFAULT), $id]); }
    log_activity('update', 'user', $id);
});
route('DELETE', 'admin/users/{id}', function ($p) {
    $me = require_owner(); $id = (int) $p['id'];
    if ($id === (int) $me['id']) fail(422, 'You cannot delete your own account.');
    q('DELETE FROM admin_users WHERE id = ?', [$id]); log_activity('delete', 'user', $id);
});
