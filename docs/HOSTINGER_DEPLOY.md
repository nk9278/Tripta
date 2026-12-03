# Going live on Hostinger (shared hosting, PHP + MySQL)

The site is a **static website** (fast, no server needed for visitors) plus a small **PHP API** that talks to **MySQL**.
The admin panel at `/admin/` manages leads, articles, the Unseen Curriculum, gallery, FAQ and images.
When Tripta publishes something in the admin, visitors see it straight away. No rebuild is needed.

```
public_html/
  .htaccess        address rules (HTTPS, clean URLs, new articles)
  en/              the pages
  _next/ photos/   site files
  admin/           admin panel
  api/             PHP API  (config.local.php goes here, you create it)
  uploads/         images uploaded in the admin (keep this folder when you re-upload the site)
```

## 1. Create the database (hPanel)

1. hPanel > **Databases > MySQL Databases**. Create a database, a user and a strong password. Note the three names (they look like `u123456789_tripta`).
2. hPanel > **Databases > phpMyAdmin** > open that database > **Import** > choose **`database/install.sql`** > Go.
   - It creates 12 tables and loads the current 12 articles, 3 events with photos, 8 FAQs and the image list.
   - `schema.sql` (tables only) and `seed.sql` (content only) are there if you want them separately. Safe to re-import: nothing is duplicated.

## 2. Build the site on your computer

```powershell
npm install
npm run build:hostinger
```

This creates the **`out/`** folder. (If you changed articles or text in the code folder, run `npm run seed` first and re-import `seed.sql`; otherwise skip that.)

## 3. Upload

1. hPanel > **File Manager** (or FTP). Open `public_html` and upload **everything inside `out/`** (including the hidden `.htaccess`; in File Manager enable "Show hidden files").
2. Create **`public_html/api/config.local.php`** (copy `api/config.sample.php`, rename it) and fill in:

```php
<?php
return [
    'db_host' => 'localhost',
    'db_name' => 'u123456789_tripta',
    'db_user' => 'u123456789_tripta',
    'db_pass' => 'the password you chose',
    'site_url' => 'https://yourdomain.com',
    'setup_key' => 'a long random phrase only you know',
    'debug' => false,
];
```

3. In File Manager set `public_html/uploads` to permission **755** (it must be writable by PHP). Create it if it is missing.
4. hPanel > **Advanced > PHP Configuration**: PHP **8.1 or newer**; make sure `pdo_mysql`, `mbstring`, `fileinfo`, `gd` are ticked (they are by default).
5. hPanel > **Security > SSL**: make sure the free SSL is active for the domain.

## 4. Create the owner account

Open `https://yourdomain.com/admin/`. The first screen asks for the **setup key** (from `config.local.php`), your name, email and a password (10+ characters). After that the screen becomes a normal sign-in, and the setup key stops working.

Then **Settings**: add the email that should receive an alert for each new lead.

## 5. Check it works (5 minutes)

- Send a test message on `/contact/`. It appears in **Admin > Leads** (and in your inbox if you set the alert email).
- Publish a test article in **Admin > Articles**; open `/articles/` and the article's page.
- Upload an image in **Image library**.
- Dashboard shows page views after you browse the site.

## Updating later

| You want to... | Do this |
|---|---|
| Add/edit articles, Unseen Curriculum parts, events, photos, FAQ | Use the admin. Live immediately. |
| Change wording on other pages (home, about, schools...) or the design | Edit the code, `npm run build:hostinger`, upload `out/` again (do **not** delete `uploads/` or `api/config.local.php`). |
| Back up | hPanel > Databases > phpMyAdmin > Export (database), and download `uploads/`. |

## How it stays safe

- Passwords are hashed (bcrypt). Sessions are HttpOnly cookies, with a CSRF token on every change.
- 8 wrong sign-ins from one network locks sign-in for 15 minutes.
- Enquiry form: hidden spam trap, duplicate and rate limits. Rich text is cleaned on the server (no scripts).
- Uploads must be real JPG/PNG/WebP/GIF images (checked by content, not just the name); SVG and anything else is refused. Large photos are shrunk and location data removed.
- `config.local.php` and `api/lib/` are blocked from the web by `.htaccess`.
- Visitor counts are anonymous (no cookies, no IP stored, a daily one-way hash).

## Limits worth knowing

- **Existing articles keep their built-in page address.** Editing them in the admin updates the text on the page and in lists. If you **unpublish or delete** one, it disappears from lists and its page says "not available". Its file is removed completely the next time you rebuild.
- **New articles and events** open through a shared page (the address is still `/articles/your-title/`). Search engines can read it, but social previews show the generic title. If sharing previews matter for a particular article, rebuild after adding it.
- **Not in the admin yet:** the eight age guides, the school self-check questions and the text of fixed pages (home, about...). These stay in the code (`content/ages.en.json`, `content/selfcheck.en.json`, `data/profile.en.json`).
- The `.htaccess` rules need Apache with `mod_rewrite` (all Hostinger shared plans). On a LiteSpeed plan they work the same way.
