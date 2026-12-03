<?php
/* First-run: create the owner account. Only works while there are no admin users, and needs the setup_key from config.local.php. */
route('GET', 'setup/status', function () {
    $users = (int) scalar('SELECT COUNT(*) FROM admin_users');
    return ['needs_setup' => $users === 0, 'key_configured' => (string) cfg('setup_key', '') !== ''];
});
route('POST', 'setup/owner', function () {
    if ((int) scalar('SELECT COUNT(*) FROM admin_users') > 0) fail(403, 'Setup is already complete.');
    $key = (string) cfg('setup_key', '');
    if ($key === '') fail(403, 'Add a setup_key to config.local.php first (see the deploy guide).');
    $b = body();
    $ip = client_ip();
    if ((int) scalar("SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND success = 0 AND created_at > (UTC_TIMESTAMP() - INTERVAL 15 MINUTE)", [$ip]) >= 8) fail(429, 'Too many attempts. Wait 15 minutes.');
    if (!hash_equals($key, (string) ($b['setup_key'] ?? ''))) {
        q('INSERT INTO login_attempts (ip, email, success) VALUES (?,?,0)', [$ip, 'setup']);
        fail(403, 'That setup key is not right.');
    }
    $email = mb_strtolower(str($b['email'] ?? '', 190)); $name = str($b['name'] ?? '', 120); $pw = (string) ($b['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Enter a valid email.');
    if ($name === '') fail(422, 'Enter your name.');
    if (mb_strlen($pw) < 10) fail(422, 'Use at least 10 characters for the password.');
    q("INSERT INTO admin_users (name, email, password_hash, role) VALUES (?,?,?, 'owner')", [$name, $email, password_hash($pw, PASSWORD_DEFAULT)]);
    return ['ok' => true];
});
