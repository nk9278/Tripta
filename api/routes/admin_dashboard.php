<?php
route('GET', 'admin/stats', function () {
    require_user();
    $days = 30;
    $since = gmdate('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
    $fill = function (array $rows, string $k) use ($days): array {
        $map = array_column($rows, $k, 'd'); $out = [];
        for ($i = $days - 1; $i >= 0; $i--) { $d = gmdate('Y-m-d', strtotime("-$i days")); $out[] = ['d' => $d, 'n' => (int) ($map[$d] ?? 0)]; }
        return $out;
    };
    $leadsDaily = all("SELECT DATE(created_at) d, COUNT(*) n FROM leads WHERE created_at >= ? AND status <> 'spam' GROUP BY DATE(created_at)", [$since]);
    $viewsDaily = all('SELECT DATE(created_at) d, COUNT(*) n FROM page_views WHERE created_at >= ? GROUP BY DATE(created_at)', [$since]);
    $visitorsDaily = all('SELECT DATE(created_at) d, COUNT(DISTINCT visitor) n FROM page_views WHERE created_at >= ? GROUP BY DATE(created_at)', [$since]);
    $ct = fn (string $sql) => (int) scalar($sql);
    return [
        'totals' => [
            'leads' => $ct("SELECT COUNT(*) FROM leads WHERE status <> 'spam'"),
            'leads_new' => $ct("SELECT COUNT(*) FROM leads WHERE status = 'new'"),
            'leads_30d' => $ct("SELECT COUNT(*) FROM leads WHERE status <> 'spam' AND created_at >= (UTC_TIMESTAMP() - INTERVAL 30 DAY)"),
            'subscribers' => $ct("SELECT COUNT(DISTINCT email) FROM leads WHERE type = 'subscribe' AND status <> 'spam'"),
            'enquiries' => $ct("SELECT COUNT(*) FROM leads WHERE type = 'enquiry' AND status <> 'spam'"),
            'won' => $ct("SELECT COUNT(*) FROM leads WHERE status = 'won'"),
            'articles' => $ct("SELECT COUNT(*) FROM articles WHERE status = 'published'"),
            'articles_draft' => $ct("SELECT COUNT(*) FROM articles WHERE status = 'draft'"),
            'unseen_parts' => $ct("SELECT COUNT(*) FROM articles WHERE series = 'unseen-curriculum' AND status = 'published'"),
            'events' => $ct("SELECT COUNT(*) FROM events WHERE status = 'published'"),
            'photos' => $ct('SELECT COUNT(*) FROM event_photos'),
            'media' => $ct('SELECT COUNT(*) FROM media'),
            'faqs' => $ct('SELECT COUNT(*) FROM faqs WHERE is_active = 1'),
            'views_30d' => $ct('SELECT COUNT(*) FROM page_views WHERE created_at >= (UTC_TIMESTAMP() - INTERVAL 30 DAY)'),
            'visitors_30d' => $ct('SELECT COUNT(DISTINCT visitor) FROM page_views WHERE created_at >= (UTC_TIMESTAMP() - INTERVAL 30 DAY)'),
            'views_today' => $ct('SELECT COUNT(*) FROM page_views WHERE created_at >= UTC_DATE()'),
        ],
        'leads_daily' => $fill($leadsDaily, 'n'),
        'views_daily' => $fill($viewsDaily, 'n'),
        'visitors_daily' => $fill($visitorsDaily, 'n'),
        'lead_status' => all('SELECT status, COUNT(*) n FROM leads GROUP BY status'),
        'top_pages' => all('SELECT path, COUNT(*) n FROM page_views WHERE created_at >= (UTC_TIMESTAMP() - INTERVAL 30 DAY) GROUP BY path ORDER BY n DESC LIMIT 8'),
        'top_articles' => all("SELECT title, slug, views FROM articles WHERE status = 'published' ORDER BY views DESC LIMIT 5"),
        'recent_leads' => all('SELECT id, type, name, email, school, status, created_at FROM leads ORDER BY created_at DESC, id DESC LIMIT 6'),
        'activity' => all('SELECT a.action, a.entity, a.label, a.created_at, u.name AS who FROM activity_log a LEFT JOIN admin_users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 10'),
    ];
});

route('GET', 'admin/settings', function () { require_user(); return array_column(all('SELECT `key`, `value` FROM settings'), 'value', 'key'); });
route('PUT', 'admin/settings', function () {
    require_user();
    $b = body();
    $allowed = ['notify_email' => 190, 'site_name' => 120, 'contact_phone' => 40, 'announcement' => 400];
    if (isset($b['notify_email']) && $b['notify_email'] !== '' && !filter_var($b['notify_email'], FILTER_VALIDATE_EMAIL)) fail(422, 'Enter a valid notification email.');
    foreach ($allowed as $k => $max) if (array_key_exists($k, $b)) q('INSERT INTO settings (`key`, `value`) VALUES (?,?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)', [$k, str($b[$k], $max)]);
    log_activity('update', 'settings', null);
});
