<?php
route('GET', 'admin/media', function () {
    require_user();
    $s = str($_GET['q'] ?? '', 100);
    $page = max(1, (int) ($_GET['page'] ?? 1)); $per = 48;
    $where = $s !== '' ? 'WHERE original LIKE ? OR alt_text LIKE ?' : ''; $args = $s !== '' ? ["%$s%", "%$s%"] : [];
    $total = (int) scalar("SELECT COUNT(*) FROM media $where", $args);
    $items = all("SELECT * FROM media $where ORDER BY id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $args);
    return ['items' => $items, 'total' => $total, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per))];
});
route('POST', 'admin/media', function () {
    $u = require_user();
    $files = $_FILES['file'] ?? $_FILES['files'] ?? null;
    if (!$files) fail(422, 'No file was chosen.');
    $list = [];
    if (is_array($files['name'])) { foreach ($files['name'] as $i => $n) $list[] = ['name' => $n, 'tmp_name' => $files['tmp_name'][$i], 'error' => $files['error'][$i], 'size' => $files['size'][$i]]; }
    else $list[] = $files;
    if (count($list) > 20) fail(422, 'Upload up to 20 images at a time.');
    $out = []; $errors = [];
    foreach ($list as $f) {
        try { $out[] = store_image($f, (int) $u['id']); }
        catch (HttpError $e) { $errors[] = ($f['name'] ?? 'file') . ': ' . $e->getMessage(); }
    }
    if (!$out && $errors) fail(422, implode(' ', $errors));
    foreach ($out as $m) log_activity('upload', 'media', (int) $m['id'], $m['original']);
    return ['items' => $out, 'errors' => $errors];
});
route('PUT', 'admin/media/{id}', function ($p) {
    require_user();
    q('UPDATE media SET alt_text = ? WHERE id = ?', [str(body()['alt_text'] ?? '', 255) ?: null, (int) $p['id']]);
});
route('DELETE', 'admin/media/{id}', function ($p) {
    require_user();
    $m = one('SELECT * FROM media WHERE id = ?', [(int) $p['id']]);
    if (!$m) fail(404, 'Not found.');
    $inUse = (int) scalar('SELECT (SELECT COUNT(*) FROM articles WHERE cover_image = ?) + (SELECT COUNT(*) FROM events WHERE cover_image = ?) + (SELECT COUNT(*) FROM event_photos WHERE image = ?)', [$m['url'], $m['url'], $m['url']]);
    if ($inUse > 0 && ($_GET['force'] ?? '') !== '1') fail(409, "This image is used in $inUse place(s). Remove it there first, or delete anyway.", ['inUse' => $inUse]);
    delete_media_file($m);
    q('DELETE FROM media WHERE id = ?', [$m['id']]);
    log_activity('delete', 'media', (int) $m['id'], $m['original']);
});
