<?php
/* Read-only endpoints used by the public website. Only published content is returned. */

function article_card(array $a): array {
    return [
        'slug' => $a['slug'], 'title' => $a['title'], 'excerpt' => (string) $a['excerpt'], 'cover' => $a['cover_image'] ?: null,
        'ability' => $a['ability'], 'ages' => $a['ages'] === '' ? [] : explode(',', $a['ages']), 'tags' => $a['tags'] === '' ? [] : explode(',', $a['tags']),
        'date' => $a['published_at'], 'series' => $a['series'], 'partNo' => $a['part_no'] !== null ? (int) $a['part_no'] : null,
        'reviewed' => (bool) $a['reviewed'], 'readingMinutes' => reading_minutes((string) ($a['body_html'] ?? '')), 'author' => $a['author'],
    ];
}

route('GET', 'public/articles', function () {
    header('Cache-Control: public, max-age=60');
    $series = str($_GET['series'] ?? '', 80);
    $sql = "SELECT * FROM articles WHERE status = 'published'" . ($series !== '' ? ' AND series = ?' : '') . ($series !== '' ? ' ORDER BY part_no ASC, id ASC' : ' ORDER BY published_at DESC, id DESC');
    return ['items' => array_map('article_card', all($sql, $series !== '' ? [$series] : []))];
});
route('GET', 'public/articles/{slug}', function ($p) {
    header('Cache-Control: public, max-age=60');
    $a = one("SELECT * FROM articles WHERE slug = ? AND status = 'published'", [$p['slug']]);
    if (!$a) fail(404, 'Article not found.');
    $card = article_card($a) + ['body' => $a['body_html'], 'seoTitle' => $a['seo_title'], 'seoDescription' => $a['seo_description']];
    return $card;
});

function event_row(array $e, bool $withBody): array {
    $out = ['slug' => $e['slug'], 'title' => $e['title'], 'date' => $e['event_date'], 'location' => (string) $e['location'], 'summary' => (string) $e['summary'], 'cover' => $e['cover_image'] ?: null];
    if ($withBody) {
        $out['body'] = (string) $e['body_html'];
        $out['photos'] = array_map(fn ($p) => ['image' => $p['image'], 'caption' => (string) $p['caption']], all('SELECT image, caption FROM event_photos WHERE event_id = ? ORDER BY sort_order, id', [$e['id']]));
    } else {
        $out['photoCount'] = (int) scalar('SELECT COUNT(*) FROM event_photos WHERE event_id = ?', [$e['id']]);
    }
    return $out;
}
route('GET', 'public/events', function () {
    header('Cache-Control: public, max-age=60');
    return ['items' => array_map(fn ($e) => event_row($e, true), all("SELECT * FROM events WHERE status = 'published' ORDER BY (event_date IS NULL), event_date DESC, sort_order, id DESC"))];
});
route('GET', 'public/events/{slug}', function ($p) {
    header('Cache-Control: public, max-age=60');
    $e = one("SELECT * FROM events WHERE slug = ? AND status = 'published'", [$p['slug']]);
    if (!$e) fail(404, 'Event not found.');
    return event_row($e, true);
});
route('GET', 'public/faqs', function () {
    header('Cache-Control: public, max-age=60');
    return ['items' => all('SELECT question, answer FROM faqs WHERE is_active = 1 ORDER BY sort_order, id')];
});
route('GET', 'public/settings', function () {
    header('Cache-Control: public, max-age=60');
    $rows = all("SELECT `key`, `value` FROM settings WHERE `key` IN ('site_name','contact_phone','announcement')");
    return array_column($rows, 'value', 'key');
});

/* ---- visitor counter: anonymous, no cookies. The visitor id is a daily hash that cannot be reversed. */
route('POST', 'public/track', function () {
    $b = body();
    $path = str($b['path'] ?? '', 255);
    if ($path === '' || $path[0] !== '/' || preg_match('#^/(admin|api)/#', $path)) return ['ok' => true];
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    if (preg_match('/bot|crawl|spider|slurp|headless|preview/i', $ua)) return ['ok' => true];
    $visitor = substr(hash('sha256', client_ip() . '|' . $ua . '|' . gmdate('Y-m-d') . '|' . (cfg('db_name', '') . cfg('db_user', ''))), 0, 16);
    $ref = str($b['referrer'] ?? '', 255);
    q('INSERT INTO page_views (path, referrer, visitor) VALUES (?,?,?)', [$path, $ref ?: null, $visitor]);
    if (preg_match('#^/articles/([a-z0-9-]+)/?$#', $path, $m)) q('UPDATE articles SET views = views + 1 WHERE slug = ?', [$m[1]]);
    return ['ok' => true];
});
