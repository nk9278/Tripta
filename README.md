# Tripta Tarunesh: website

Next.js 14 + Tailwind, with a custom admin panel at `/admin/` (PHP + MySQL). Light "Warm & Bright" design (warm paper, saffron buttons, colour-coded tints, Plus Jakarta Sans).
Articles, gallery, FAQ and leads live in MySQL (see below); other text is plain files in this repo.

## Pages
Home · For parents · For educators · Explore by age (+ 8 guides) · Articles (+ filter) · Today's Play · Anubhuti letter · How we write · About · Work with schools · PlayXploration · Foundation Years First · School self-check · Speaking · Gallery · FAQ · Contact.
Old addresses redirect: `/services`, `/blog`, `/writing`.

## The "Draft" ribbon (important)
Drafted content (age guides, articles, self-check) shows a yellow **"Draft, waiting for Tripta's review"** ribbon until it is approved.
To approve: open the item in the admin and tick **"Approved by Tripta"** (`reviewed: true`). Nothing child-development related should go public before that.
Placeholders that start with `TODO: confirm with Tripta` are hidden from visitors automatically (email, phone, links).

## Run
```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```
Do not run `npm run build` while `npm run dev` is running (they share the `.next` folder). Stop dev first.

## The admin panel and database (Hostinger: PHP + MySQL)
Content that changes often lives in MySQL and is managed at `/admin/`: **leads, articles, the Unseen Curriculum series, gallery/events and photos, FAQ, image library, team and settings**, with a dashboard (leads, visitors, top pages).
The public site is a static export; a small PHP API (`public/api/`) reads and writes the database. Edits go live immediately, with no rebuild.

- Full setup and upload steps: **[docs/HOSTINGER_DEPLOY.md](docs/HOSTINGER_DEPLOY.md)**
- Database: `database/install.sql` (tables + current content) · `schema.sql` (tables only) · `seed.sql` (content only). Regenerate with `npm run seed`.
- Build for Hostinger: `npm run build:hostinger` (creates `out/`, upload it to `public_html`).
- API tests: `python scripts/test-api.py <base-url> <setup-key>` against an empty database (68 checks: auth, CSRF, uploads, leads, permissions, throttling).
- Still file-based (edit in code, then rebuild): age guides (`content/ages.en.json`), self-check (`content/selfcheck.en.json`), fixed page text (`data/profile.en.json`).

### Local development
```bash
npm run dev      # site on http://localhost:3000
```
To test the admin and forms locally you need PHP 8.1+ and MySQL/MariaDB: import `database/install.sql`, run `php -S 127.0.0.1:8090 -t public` with a small router that sends `/api/*` to `public/api/index.php`, put your database details in `public/api/config.local.php`, and start the site with `NEXT_PUBLIC_API_PROXY=http://127.0.0.1:8090 npm run dev`.

## Pre-launch checklist
- [ ] Tripta approves every drafted article, age guide, play idea and self-check question (tick "Approved by Tripta")
- [ ] Source lines under each article checked and linked
- [ ] Confirm: spelling "Lakshmi Annapurna Chintaluri", and "nearly two decades" wording
- [ ] Email, phone, newsletter link filled in (`data/profile.en.json`)
- [ ] Every photo approved; consent confirmed for any photo with children
- [ ] Testimonials added (section stays out until real quotes exist)
- [ ] Event names and dates added in Events
- [ ] Real domain set, database imported, `api/config.local.php` created, owner account made, test lead received
- [ ] Lighthouse run on the live URL; submit `/sitemap.xml` to Google Search Console
