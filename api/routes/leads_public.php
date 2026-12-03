<?php
/* The enquiry form and the Anubhuti sign-up post here. */
route('POST', 'leads', function () {
    $b = body();
    // honeypot: real people never fill the hidden "website" field
    if (!empty($b['website'])) return ['ok' => true];
    $type = ($b['form'] ?? $b['type'] ?? '') === 'subscribe' ? 'subscribe' : 'enquiry';
    $email = mb_strtolower(str($b['email'] ?? '', 190));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Please enter a valid email address.');
    $name = str($b['name'] ?? '', 160);
    $message = str($b['message'] ?? '', 4000);
    if ($type === 'enquiry' && ($name === '' || $message === '')) fail(422, 'Please fill in your name and message.');

    $ip = client_ip();
    $recent = (int) scalar('SELECT COUNT(*) FROM leads WHERE ip = ? AND created_at > (UTC_TIMESTAMP() - INTERVAL 1 HOUR)', [$ip]);
    if ($recent >= 6) fail(429, 'Too many messages from your network. Please try again later.');
    // the same person sending the same thing twice is a double click, not a second lead
    $dupe = one("SELECT id FROM leads WHERE email = ? AND type = ? AND COALESCE(message,'') = ? AND created_at > (UTC_TIMESTAMP() - INTERVAL 1 DAY)", [$email, $type, $message]);
    if ($dupe) return ['ok' => true];

    q('INSERT INTO leads (type, name, email, phone, school, city, message, source_page, ip, user_agent) VALUES (?,?,?,?,?,?,?,?,?,?)',
        [$type, $name ?: null, $email, str($b['phone'] ?? '', 40) ?: null, str($b['school'] ?? '', 255) ?: null, str($b['city'] ?? '', 120) ?: null, $message ?: null,
         str($b['page'] ?? '', 255) ?: null, $ip, mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255)]);
    $id = (int) db()->lastInsertId();

    // optional email alert to the owner (works on Hostinger's built-in mail)
    $to = (string) scalar("SELECT `value` FROM settings WHERE `key` = 'notify_email'");
    if ($to && filter_var($to, FILTER_VALIDATE_EMAIL) && function_exists('mail')) {
        $subject = ($type === 'subscribe' ? 'New Anubhuti subscriber' : 'New school enquiry') . ($name ? ' from ' . $name : '');
        $text = "Type: $type\nName: $name\nEmail: $email\nSchool: " . str($b['school'] ?? '') . "\nCity: " . str($b['city'] ?? '') . "\n\n$message\n";
        $host = parse_url((string) cfg('site_url', ''), PHP_URL_HOST) ?: 'localhost';
        @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, "From: website@$host\r\nReply-To: $email\r\nContent-Type: text/plain; charset=UTF-8");
    }
    return ['ok' => true, 'id' => $id];
});
