<?php
declare(strict_types=1);

function uploads_dir(): string {
    $d = realpath(API_ROOT . '/..') . DIRECTORY_SEPARATOR . 'uploads';
    if (!is_dir($d)) @mkdir($d, 0755, true);
    return $d;
}

/** Validate and store one uploaded image. Returns the media row. */
function store_image(array $file, ?int $userId): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $msg = [UPLOAD_ERR_INI_SIZE => 'That file is larger than the server allows.', UPLOAD_ERR_FORM_SIZE => 'That file is too large.', UPLOAD_ERR_NO_FILE => 'No file was chosen.'][$file['error'] ?? 0] ?? 'The upload failed. Please try again.';
        fail(422, $msg);
    }
    if ($file['size'] > 8 * 1024 * 1024) fail(422, 'Images must be 8 MB or smaller.');
    if (!is_uploaded_file($file['tmp_name']) && !(getenv('TT_TESTING') && is_file($file['tmp_name']))) fail(400, 'Invalid upload.');
    $info = @getimagesize($file['tmp_name']);
    $map = [IMAGETYPE_JPEG => ['image/jpeg', 'jpg'], IMAGETYPE_PNG => ['image/png', 'png'], IMAGETYPE_WEBP => ['image/webp', 'webp'], IMAGETYPE_GIF => ['image/gif', 'gif']];
    if (!$info || !isset($map[$info[2]])) fail(422, 'Please upload a JPG, PNG, WebP or GIF image.');
    [$mime, $ext] = $map[$info[2]];
    $w = (int) $info[0]; $h = (int) $info[1];
    if ($w > 12000 || $h > 12000) fail(422, 'That image is too large in pixels.');

    $base = slugify(pathinfo((string) $file['name'], PATHINFO_FILENAME));
    $name = $base . '-' . substr(bin2hex(random_bytes(4)), 0, 8) . '.' . $ext;
    $dir = uploads_dir() . DIRECTORY_SEPARATOR . date('Y') . DIRECTORY_SEPARATOR . date('m');
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) fail(500, 'The uploads folder is not writable.');
    $dest = $dir . DIRECTORY_SEPARATOR . $name;

    $saved = false;
    // Downscale very large photos (max 2000px) and strip metadata such as GPS, when GD is available.
    if (extension_loaded('gd') && $info[2] !== IMAGETYPE_GIF && max($w, $h) > 2000) {
        $src = match ($info[2]) { IMAGETYPE_JPEG => @imagecreatefromjpeg($file['tmp_name']), IMAGETYPE_PNG => @imagecreatefrompng($file['tmp_name']), IMAGETYPE_WEBP => @imagecreatefromwebp($file['tmp_name']), default => false };
        if ($src) {
            $scale = 2000 / max($w, $h);
            $nw = (int) round($w * $scale); $nh = (int) round($h * $scale);
            $dst = imagecreatetruecolor($nw, $nh);
            if ($info[2] !== IMAGETYPE_JPEG) { imagealphablending($dst, false); imagesavealpha($dst, true); }
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
            $saved = match ($info[2]) { IMAGETYPE_JPEG => imagejpeg($dst, $dest, 85), IMAGETYPE_PNG => imagepng($dst, $dest, 7), IMAGETYPE_WEBP => imagewebp($dst, $dest, 82), default => false };
            $w = $nw; $h = $nh;
        }
    }
    if (!$saved) {
        $ok = is_uploaded_file($file['tmp_name']) ? move_uploaded_file($file['tmp_name'], $dest) : copy($file['tmp_name'], $dest);
        if (!$ok) fail(500, 'Could not save the image.');
    }
    @chmod($dest, 0644);
    $url = '/uploads/' . date('Y') . '/' . date('m') . '/' . $name;
    q('INSERT INTO media (filename, original, url, mime, size_bytes, width, height, uploaded_by) VALUES (?,?,?,?,?,?,?,?)',
        [date('Y/m/') . $name, mb_substr((string) $file['name'], 0, 255), $url, $mime, (int) filesize($dest), $w, $h, $userId]);
    return one('SELECT * FROM media WHERE id = ?', [db()->lastInsertId()]);
}

function delete_media_file(array $m): void {
    $path = uploads_dir() . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $m['filename']);
    $real = realpath($path);
    if ($real && str_starts_with($real, realpath(uploads_dir()))) @unlink($real);
}
