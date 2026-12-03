<?php
const LEAD_STATUSES = ['new','contacted','in_progress','won','lost','spam'];

function lead_filters(): array {
    $w = []; $a = [];
    if (($s = str($_GET['status'] ?? '', 20)) !== '' && in_array($s, LEAD_STATUSES, true)) { $w[] = 'status = ?'; $a[] = $s; }
    if (($s = str($_GET['type'] ?? '', 20)) !== '' && in_array($s, ['enquiry', 'subscribe'], true)) { $w[] = 'type = ?'; $a[] = $s; }
    if (($s = str($_GET['q'] ?? '', 100)) !== '') { $w[] = '(name LIKE ? OR email LIKE ? OR school LIKE ? OR city LIKE ? OR message LIKE ?)'; for ($i = 0; $i < 5; $i++) $a[] = "%$s%"; }
    if (($s = str($_GET['from'] ?? '', 10)) !== '' && preg_match('/^\d{4}-\d\d-\d\d$/', $s)) { $w[] = 'created_at >= ?'; $a[] = $s . ' 00:00:00'; }
    if (($s = str($_GET['to'] ?? '', 10)) !== '' && preg_match('/^\d{4}-\d\d-\d\d$/', $s)) { $w[] = 'created_at <= ?'; $a[] = $s . ' 23:59:59'; }
    return [$w ? 'WHERE ' . implode(' AND ', $w) : '', $a];
}

route('GET', 'admin/leads', function () {
    require_user();
    [$where, $args] = lead_filters();
    $page = max(1, (int) ($_GET['page'] ?? 1)); $per = 25;
    $total = (int) scalar("SELECT COUNT(*) FROM leads $where", $args);
    $items = all("SELECT id, type, name, email, phone, school, city, status, LEFT(message, 140) AS preview, created_at FROM leads $where ORDER BY created_at DESC, id DESC LIMIT $per OFFSET " . (($page - 1) * $per), $args);
    $counts = array_column(all('SELECT status, COUNT(*) c FROM leads GROUP BY status'), 'c', 'status');
    return ['items' => $items, 'total' => $total, 'page' => $page, 'pages' => max(1, (int) ceil($total / $per)), 'counts' => $counts];
});
route('GET', 'admin/leads/export', function () {
    require_user();
    [$where, $args] = lead_filters();
    $rows = all("SELECT id, type, status, name, email, phone, school, city, message, source_page, created_at FROM leads $where ORDER BY created_at DESC", $args);
    header_remove('Content-Type');
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="leads-' . gmdate('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");                       // BOM so Excel reads Hindi/Unicode names correctly
    fputcsv($out, ['ID', 'Type', 'Status', 'Name', 'Email', 'Phone', 'School', 'City', 'Message', 'Page', 'Received (UTC)']);
    foreach ($rows as $r) {
        foreach ($r as $k => $v) if (is_string($v) && $v !== '' && strpbrk($v[0], "=+-@\t\r") !== false) $r[$k] = "'" . $v;   // block spreadsheet formula injection
        fputcsv($out, array_values($r));
    }
    fclose($out);
    exit;
});
route('GET', 'admin/leads/{id}', function ($p) {
    require_user();
    $l = one('SELECT * FROM leads WHERE id = ?', [(int) $p['id']]);
    if (!$l) fail(404, 'Not found.');
    $l['notes'] = all('SELECT n.id, n.note, n.created_at, u.name AS author FROM lead_notes n LEFT JOIN admin_users u ON u.id = n.user_id WHERE n.lead_id = ? ORDER BY n.created_at DESC, n.id DESC', [$l['id']]);
    return $l;
});
route('PUT', 'admin/leads/{id}', function ($p) {
    require_user(); $b = body(); $id = (int) $p['id'];
    if (!one('SELECT id FROM leads WHERE id = ?', [$id])) fail(404, 'Not found.');
    if (isset($b['status'])) {
        if (!in_array($b['status'], LEAD_STATUSES, true)) fail(422, 'Unknown status.');
        q('UPDATE leads SET status = ? WHERE id = ?', [$b['status'], $id]);
        log_activity('status', 'lead', $id, $b['status']);
    }
    if (array_key_exists('phone', $b)) q('UPDATE leads SET phone = ? WHERE id = ?', [str($b['phone'], 40) ?: null, $id]);
});
route('POST', 'admin/leads/bulk', function () {
    require_user(); $b = body();
    $ids = array_values(array_filter(array_map('intval', (array) ($b['ids'] ?? []))));
    if (!$ids) fail(422, 'Select at least one lead.');
    $in = implode(',', array_fill(0, count($ids), '?'));
    if (($b['action'] ?? '') === 'delete') { q("DELETE FROM leads WHERE id IN ($in)", $ids); log_activity('bulk-delete', 'lead', null, count($ids) . ' leads'); }
    elseif (in_array($b['status'] ?? '', LEAD_STATUSES, true)) { q("UPDATE leads SET status = ? WHERE id IN ($in)", [$b['status'], ...$ids]); log_activity('bulk-status', 'lead', null, $b['status']); }
    else fail(422, 'Nothing to do.');
    return ['ok' => true, 'count' => count($ids)];
});
route('POST', 'admin/leads/{id}/notes', function ($p) {
    $u = require_user(); $id = (int) $p['id'];
    $note = str(body()['note'] ?? '', 4000);
    if ($note === '') fail(422, 'Write a note first.');
    if (!one('SELECT id FROM leads WHERE id = ?', [$id])) fail(404, 'Not found.');
    q('INSERT INTO lead_notes (lead_id, user_id, note) VALUES (?,?,?)', [$id, $u['id'], $note]);
    return ['id' => (int) db()->lastInsertId()];
});
route('DELETE', 'admin/leads/{id}', function ($p) { require_user(); q('DELETE FROM leads WHERE id = ?', [(int) $p['id']]); log_activity('delete', 'lead', (int) $p['id']); });
