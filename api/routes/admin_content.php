<?php
/* Articles (including the Unseen Curriculum series), events + gallery photos, FAQs */

const ABILITY_KEYS = ['communication-and-language','thinking-and-problem-solving','relationships-and-participation','attention-and-persistence','early-reading-writing-and-maths','big-ideas'];

function csv_clean(string $s, int $max = 400): string {
    $parts = array_filter(array_map(fn ($x) => preg_replace('/[^a-z0-9\- ]/i', '', trim($x)), explode(',', $s)), fn ($x) => $x !== '');
    return mb_substr(implode(',', $parts), 0, $max);
}
function date_or_null($v): ?string {
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') return null;
    $d = DateTime::createFromFormat('Y-m-d', $v);
    return $d && $d->format('Y-m-d') === $v ? $v : fail(422, 'Dates must look like 2026-11-30.');
}
function media_url($v): ?string {
    $v = is_string($v) ? trim($v) : '';
    if ($v === '') return null;
    if (!preg_match('#^(/[A-Za-z0-9_\-./%]+|https://[^\s"\'<>]+)$#', $v) || str_contains($v, '..')) fail(422, 'That image address is not valid.');
    return mb_substr($v, 0, 400);
}

/* ------------------------------------------------------------------ articles */
route('GET', 'admin/articles', function () {
    require_user();
    $where = []; $args = [];
    if (($s = str($_GET['status'] ?? '', 20)) !== '') { $where[] = 'status = ?'; $args[] = $s; }
    if (($s = str($_GET['series'] ?? '', 80)) !== '') { $where[] = 'series = ?'; $args[] = $s; }
    if (($s = str($_GET['q'] ?? '', 100)) !== '') { $where[] = '(title LIKE ? OR slug LIKE ?)'; $args[] = "%$s%"; $args[] = "%$s%"; }
    $rows = all('SELECT id, slug, title, status, series, part_no, ability, cover_image, published_at, views, updated_at FROM articles' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY updated_at DESC LIMIT 500', $args);
    return ['items' => $rows];
});
route('GET', 'admin/articles/{id}', function ($p) {
    require_user();
    $a = one('SELECT * FROM articles WHERE id = ?', [(int) $p['id']]);
    if (!$a) fail(404, 'Not found.');
    return $a;
});
function save_article(?int $id): array {
    $b = body();
    $title = str($b['title'] ?? '', 255);
    if ($title === '') fail(422, 'Please add a title.');
    $status = ($b['status'] ?? '') === 'published' ? 'published' : 'draft';
    $ability = in_array($b['ability'] ?? '', ABILITY_KEYS, true) ? $b['ability'] : 'big-ideas';
    $slugIn = slugify(str($b['slug'] ?? '', 160) ?: $title);
    $slug = unique_slug('articles', $slugIn, $id);
    $series = str($b['series'] ?? '', 80) ?: null;
    if ($series !== null && !preg_match('/^[a-z0-9-]+$/', $series)) fail(422, 'Invalid series.');
    $part = ($series !== null && isset($b['part_no']) && $b['part_no'] !== '') ? max(1, (int) $b['part_no']) : null;
    $published = date_or_null($b['published_at'] ?? '') ?? ($status === 'published' ? gmdate('Y-m-d') : null);
    $f = [$slug, $title, str($b['excerpt'] ?? '', 1000), clean_html((string) ($b['body_html'] ?? '')), media_url($b['cover_image'] ?? ''), str($b['author'] ?? '', 120) ?: 'Tripta Tarunesh',
          $ability, csv_clean((string) ($b['ages'] ?? '')), csv_clean((string) ($b['tags'] ?? '')), $series, $part, str($b['seo_title'] ?? '', 255) ?: null, str($b['seo_description'] ?? '', 400) ?: null,
          bool_int($b['reviewed'] ?? 1), $status, $published];
    if ($id) {
        q('UPDATE articles SET slug=?, title=?, excerpt=?, body_html=?, cover_image=?, author=?, ability=?, ages=?, tags=?, series=?, part_no=?, seo_title=?, seo_description=?, reviewed=?, status=?, published_at=? WHERE id=?', [...$f, $id]);
        log_activity('update', 'article', $id, $title);
    } else {
        q('INSERT INTO articles (slug, title, excerpt, body_html, cover_image, author, ability, ages, tags, series, part_no, seo_title, seo_description, reviewed, status, published_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', $f);
        $id = (int) db()->lastInsertId();
        log_activity('create', 'article', $id, $title);
    }
    return ['id' => $id, 'slug' => $slug];
}
route('POST', 'admin/articles', function () { require_user(); return save_article(null); });
route('PUT', 'admin/articles/{id}', function ($p) { require_user(); if (!one('SELECT id FROM articles WHERE id = ?', [(int) $p['id']])) fail(404, 'Not found.'); return save_article((int) $p['id']); });
route('DELETE', 'admin/articles/{id}', function ($p) {
    require_user();
    $a = one('SELECT title FROM articles WHERE id = ?', [(int) $p['id']]);
    if (!$a) fail(404, 'Not found.');
    q('DELETE FROM articles WHERE id = ?', [(int) $p['id']]);
    log_activity('delete', 'article', (int) $p['id'], $a['title']);
});

/* ------------------------------------------------------------ events / gallery */
route('GET', 'admin/events', function () {
    require_user();
    return ['items' => all('SELECT e.id, e.slug, e.title, e.event_date, e.location, e.status, e.cover_image, e.updated_at, (SELECT COUNT(*) FROM event_photos p WHERE p.event_id = e.id) AS photo_count FROM events e ORDER BY e.updated_at DESC')];
});
route('GET', 'admin/events/{id}', function ($p) {
    require_user();
    $e = one('SELECT * FROM events WHERE id = ?', [(int) $p['id']]);
    if (!$e) fail(404, 'Not found.');
    $e['photos'] = all('SELECT image, caption FROM event_photos WHERE event_id = ? ORDER BY sort_order, id', [$e['id']]);
    return $e;
});
function save_event(?int $id): array {
    $b = body();
    $title = str($b['title'] ?? '', 255);
    if ($title === '') fail(422, 'Please add a title.');
    $slug = unique_slug('events', slugify(str($b['slug'] ?? '', 160) ?: $title), $id);
    $f = [$slug, $title, date_or_null($b['event_date'] ?? ''), str($b['location'] ?? '', 255) ?: null, str($b['summary'] ?? '', 2000), clean_html((string) ($b['body_html'] ?? '')),
          media_url($b['cover_image'] ?? ''), ($b['status'] ?? '') === 'published' ? 'published' : 'draft'];
    $pdo = db();
    $pdo->beginTransaction();
    try {
        if ($id) { q('UPDATE events SET slug=?, title=?, event_date=?, location=?, summary=?, body_html=?, cover_image=?, status=? WHERE id=?', [...$f, $id]); log_activity('update', 'event', $id, $title); }
        else { q('INSERT INTO events (slug, title, event_date, location, summary, body_html, cover_image, status) VALUES (?,?,?,?,?,?,?,?)', $f); $id = (int) $pdo->lastInsertId(); log_activity('create', 'event', $id, $title); }
        q('DELETE FROM event_photos WHERE event_id = ?', [$id]);
        $i = 0;
        foreach ((array) ($b['photos'] ?? []) as $ph) {
            $img = media_url($ph['image'] ?? '');
            if (!$img) continue;
            q('INSERT INTO event_photos (event_id, image, caption, sort_order) VALUES (?,?,?,?)', [$id, $img, str($ph['caption'] ?? '', 400) ?: null, $i++]);
        }
        $pdo->commit();
    } catch (Throwable $e) { if ($pdo->inTransaction()) $pdo->rollBack(); throw $e; }
    return ['id' => $id, 'slug' => $slug];
}
route('POST', 'admin/events', function () { require_user(); return save_event(null); });
route('PUT', 'admin/events/{id}', function ($p) { require_user(); if (!one('SELECT id FROM events WHERE id = ?', [(int) $p['id']])) fail(404, 'Not found.'); return save_event((int) $p['id']); });
route('DELETE', 'admin/events/{id}', function ($p) {
    require_user();
    $e = one('SELECT title FROM events WHERE id = ?', [(int) $p['id']]);
    if (!$e) fail(404, 'Not found.');
    q('DELETE FROM events WHERE id = ?', [(int) $p['id']]);
    log_activity('delete', 'event', (int) $p['id'], $e['title']);
});

/* ------------------------------------------------------------------------ FAQ */
route('GET', 'admin/faqs', function () { require_user(); return ['items' => all('SELECT * FROM faqs ORDER BY sort_order, id')]; });
route('POST', 'admin/faqs', function () {
    require_user(); $b = body();
    $qn = str($b['question'] ?? '', 400); $an = str($b['answer'] ?? '', 4000);
    if ($qn === '' || $an === '') fail(422, 'Add both a question and an answer.');
    $order = (int) scalar('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM faqs');
    q('INSERT INTO faqs (question, answer, sort_order, is_active) VALUES (?,?,?,?)', [$qn, $an, $order, isset($b['is_active']) ? bool_int($b['is_active']) : 1]);
    $id = (int) db()->lastInsertId(); log_activity('create', 'faq', $id, $qn);
    return ['id' => $id];
});
route('PUT', 'admin/faqs/{id}', function ($p) {
    require_user(); $b = body(); $id = (int) $p['id'];
    if (!one('SELECT id FROM faqs WHERE id = ?', [$id])) fail(404, 'Not found.');
    $qn = str($b['question'] ?? '', 400); $an = str($b['answer'] ?? '', 4000);
    if ($qn === '' || $an === '') fail(422, 'Add both a question and an answer.');
    q('UPDATE faqs SET question=?, answer=?, is_active=? WHERE id=?', [$qn, $an, bool_int($b['is_active'] ?? 1), $id]);
    log_activity('update', 'faq', $id, $qn);
});
route('POST', 'admin/faqs/order', function () {
    require_user();
    foreach ((array) (body()['ids'] ?? []) as $i => $id) q('UPDATE faqs SET sort_order = ? WHERE id = ?', [$i + 1, (int) $id]);
});
route('DELETE', 'admin/faqs/{id}', function ($p) { require_user(); q('DELETE FROM faqs WHERE id = ?', [(int) $p['id']]); log_activity('delete', 'faq', (int) $p['id']); });
