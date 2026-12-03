"""End-to-end API test. Usage: python scripts/test-api.py http://127.0.0.1:8090  (needs a fresh, empty-user database)"""
import sys, json, urllib.request, urllib.error, http.cookiejar, uuid, io, struct, zlib
BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8090").rstrip("/")
SETUP_KEY = sys.argv[2] if len(sys.argv) > 2 else "testkey123"
jar = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
csrf = ""
fails = 0
def call(method, path, data=None, raw=None, headers=None, auth=True):
    h = {"Accept": "application/json"}
    if auth and csrf: h["X-CSRF-Token"] = csrf
    body = None
    if raw is not None: body = raw[0]; h["Content-Type"] = raw[1]
    elif data is not None: body = json.dumps(data).encode(); h["Content-Type"] = "application/json"
    h.update(headers or {})
    req = urllib.request.Request(BASE + "/api/" + path, data=body, method=method, headers=h)
    try:
        r = op.open(req); txt = r.read(); st = r.status
    except urllib.error.HTTPError as e: txt = e.read(); st = e.code
    try: return st, json.loads(txt)
    except Exception: return st, txt
def check(name, cond, info=""):
    global fails
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -> " + str(info)))
    if not cond: fails += 1
def png():
    def ch(t, d): c = struct.pack(">I", len(d)) + t + d; return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    raw = b"".join(b"\x00" + b"\xff\x80\x00" * 4 for _ in range(4))
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 4, 4, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
def multipart(fields, files):
    b = "----t" + uuid.uuid4().hex; out = io.BytesIO()
    for k, v in fields.items(): out.write(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    for k, (fn, ct, data) in files.items(): out.write(f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{fn}"\r\nContent-Type: {ct}\r\n\r\n'.encode() + data + b"\r\n")
    out.write(f"--{b}--\r\n".encode()); return out.getvalue(), "multipart/form-data; boundary=" + b

# ---- security: nothing admin without login
for p in ["admin/stats", "admin/articles", "admin/leads", "admin/media", "admin/users", "admin/settings"]:
    st, _ = call("GET", p); check(f"anonymous blocked: {p}", st == 401, st)
st, _ = call("POST", "admin/articles", {"title": "x"}); check("anonymous cannot create article", st == 401, st)

# ---- setup + login
st, j = call("GET", "setup/status"); check("setup status", st == 200 and j["needs_setup"] is True, j)
st, j = call("POST", "setup/owner", {"setup_key": "wrong", "name": "Tripta", "email": "owner@example.com", "password": "correct horse battery"}); check("setup rejects wrong key", st == 403, j)
st, j = call("POST", "setup/owner", {"setup_key": SETUP_KEY, "name": "Tripta", "email": "owner@example.com", "password": "short"}); check("setup rejects short password", st == 422, j)
st, j = call("POST", "setup/owner", {"setup_key": SETUP_KEY, "name": "Tripta", "email": "owner@example.com", "password": "correct horse battery"}); check("setup creates owner", st == 200, j)
st, j = call("POST", "setup/owner", {"setup_key": SETUP_KEY, "name": "Evil", "email": "evil@example.com", "password": "correct horse battery"}); check("setup locked after first owner", st == 403, j)
st, j = call("POST", "auth/login", {"email": "owner@example.com", "password": "nope-nope-nope"}); check("login rejects bad password", st == 401, j)
st, j = call("POST", "auth/login", {"email": "owner@example.com", "password": "correct horse battery"}); check("login works", st == 200 and j.get("csrf"), j)
csrf = j["csrf"]
st, j = call("GET", "auth/me"); check("me returns user", j["user"]["email"] == "owner@example.com", j)
st, j = call("POST", "admin/articles", {"title": "no token"}, headers={"X-CSRF-Token": "bad"}); check("CSRF token enforced", st == 403, j)

# ---- articles
st, j = call("POST", "admin/articles", {"title": "Test: a sock & a puzzle", "excerpt": "ex", "body_html": '<h2>Hi</h2><p onclick="x()">Body <script>alert(1)</script><a href="javascript:alert(1)">bad</a> <a href="https://ok.com">ok</a> <img src="x" onerror="y()"></p>', "status": "published", "ability": "big-ideas", "ages": "1-to-2, 2-to-3", "tags": "a,b"})
check("create article", st == 200 and j["slug"] == "test-a-sock-a-puzzle", j); aid = j["id"]
st, j = call("GET", f"admin/articles/{aid}"); body = j["body_html"]
check("script tag stripped", "<script" not in body and "alert(1)" not in body.replace("javascript:alert(1)", ""), body)
check("onclick/onerror stripped", "onclick" not in body and "onerror" not in body, body)
check("javascript: href stripped", "javascript:" not in body, body)
check("safe link kept + rel added", 'href="https://ok.com"' in body and "noopener" in body, body)
st, j = call("POST", "admin/articles", {"title": "Test: a sock & a puzzle", "status": "draft"}); check("duplicate title gets unique slug", j.get("slug") == "test-a-sock-a-puzzle-2", j); draft_id = j["id"]
st, j = call("POST", "admin/articles", {"title": ""}); check("empty title rejected", st == 422, j)
st, j = call("POST", "admin/articles", {"title": "Bad cover", "cover_image": "javascript:alert(1)"}); check("bad cover URL rejected", st == 422, j)
st, j = call("PUT", f"admin/articles/{aid}", {"title": "Unseen part two", "series": "unseen-curriculum", "part_no": 2, "status": "published", "body_html": "<p>x</p>"}); check("update article into series", st == 200, j)
st, j = call("GET", "public/articles", auth=False); slugs = [a["slug"] for a in j["items"]]
check("public list has published, hides draft", len(j["items"]) >= 12 and "test-a-sock-a-puzzle-2" not in slugs, slugs)
st, j = call("GET", "public/articles?series=unseen-curriculum", auth=False); check("series filter ordered by part", [a["partNo"] for a in j["items"]] == sorted(a["partNo"] for a in j["items"]) and len(j["items"]) >= 2, j)
st, j = call("GET", "public/articles/test-a-sock-a-puzzle-2", auth=False); check("draft not readable publicly", st == 404, st)
st, j = call("GET", "public/articles/baby-reaching", auth=False); check("seeded article readable with body", st == 200 and "<h2>" in j["body"], st)

# ---- events + photos
st, j = call("POST", "admin/events", {"title": "Test event", "event_date": "2026-12-01", "status": "published", "summary": "s", "photos": [{"image": "/photos/campus.webp", "caption": "c1"}, {"image": "/photos/moment.webp"}, {"image": ""}]})
check("create event with photos", st == 200, j); eid = j["id"]
st, j = call("GET", f"admin/events/{eid}"); check("event keeps 2 valid photos in order", [p["image"] for p in j["photos"]] == ["/photos/campus.webp", "/photos/moment.webp"], j)
st, j = call("POST", "admin/events", {"title": "Bad date", "event_date": "31/12/2026"}); check("bad date rejected", st == 422, j)
st, j = call("GET", "public/events/test-event", auth=False); check("public event with photos", st == 200 and len(j["photos"]) == 2, j)

# ---- faqs
st, j = call("POST", "admin/faqs", {"question": "Q1?", "answer": "A1"}); fid = j["id"]; check("create faq", st == 200, j)
st, j = call("POST", "admin/faqs", {"question": "Q2?", "answer": "A2"}); fid2 = j["id"]
st, _ = call("POST", "admin/faqs/order", {"ids": [fid2, fid]}); st, j = call("GET", "public/faqs", auth=False); qs = [x["question"] for x in j["items"]]
check("faq reorder", qs.index("Q2?") < qs.index("Q1?"), qs)
st, _ = call("PUT", f"admin/faqs/{fid}", {"question": "Q1?", "answer": "A1", "is_active": 0}); st, j = call("GET", "public/faqs", auth=False); check("inactive faq hidden", "Q1?" not in [x["question"] for x in j["items"]], j)

# ---- media
data, ct = multipart({}, {"file": ("my photo.png", "image/png", png())})
st, j = call("POST", "admin/media", raw=(data, ct)); check("upload png", st == 200 and j["items"][0]["url"].startswith("/uploads/"), j); murl = j["items"][0]["url"]; mid = j["items"][0]["id"]
st = urllib.request.urlopen(BASE + murl).status; check("uploaded file is served", st == 200, st)
data, ct = multipart({}, {"file": ("evil.php", "image/png", b"<?php echo 1; ?>")})
st, j = call("POST", "admin/media", raw=(data, ct)); check("php disguised as image rejected", st == 422, j)
data, ct = multipart({}, {"file": ("a.svg", "image/svg+xml", b"<svg xmlns='http://www.w3.org/2000/svg'><script>1</script></svg>")})
st, j = call("POST", "admin/media", raw=(data, ct)); check("svg rejected", st == 422, j)
call("PUT", f"admin/articles/{aid}", {"title": "Unseen part two", "cover_image": murl, "status": "published"})
st, j = call("DELETE", f"admin/media/{mid}"); check("in-use image delete is blocked", st == 409, j)
st, j = call("DELETE", f"admin/media/{mid}?force=1"); check("forced delete works", st == 200, j)

# ---- leads (public form -> admin)
st, j = call("POST", "leads", {"form": "enquiry", "name": "Asha", "email": "asha@school.in", "school": "Sunrise School", "city": "Pune", "message": "We want a workshop", "page": "/contact/"}, auth=False); check("public lead accepted", st == 200 and j.get("id"), j); lid = j["id"]
st, j = call("POST", "leads", {"form": "enquiry", "name": "Asha", "email": "asha@school.in", "message": "We want a workshop"}, auth=False); check("double submit not duplicated", st == 200 and "id" not in j, j)
st, j = call("POST", "leads", {"form": "enquiry", "name": "Bot", "email": "bot@x.com", "message": "buy", "website": "http://spam"}, auth=False); check("honeypot silently dropped", st == 200 and "id" not in j, j)
st, j = call("POST", "leads", {"form": "enquiry", "name": "X", "email": "not-an-email", "message": "m"}, auth=False); check("bad email rejected", st == 422, j)
st, j = call("POST", "leads", {"form": "subscribe", "email": "parent@home.in"}, auth=False); check("subscribe accepted", st == 200, j)
st, j = call("GET", "admin/leads?type=subscribe"); check("filter by type", all(l["type"] == "subscribe" for l in j["items"]) and j["total"] >= 1, j)
st, j = call("GET", "admin/leads?q=Sunrise"); check("search leads", j["total"] == 1, j)
st, j = call("PUT", f"admin/leads/{lid}", {"status": "contacted"}); check("change status", st == 200, j)
st, j = call("PUT", f"admin/leads/{lid}", {"status": "hacked"}); check("invalid status rejected", st == 422, j)
st, j = call("POST", f"admin/leads/{lid}/notes", {"note": "Called, demo on Friday"}); check("add note", st == 200, j)
st, j = call("GET", f"admin/leads/{lid}"); check("lead has note + status", j["status"] == "contacted" and j["notes"][0]["note"].startswith("Called"), j)
st, raw = call("POST", "leads", {"form": "enquiry", "name": "=cmd|' /C calc'!A0", "email": "csv@x.in", "message": "+1"}, auth=False)
req = urllib.request.Request(BASE + "/api/admin/leads/export"); csv = op.open(req).read().decode("utf-8-sig")
check("CSV export works", "Asha" in csv and "Sunrise School" in csv, csv[:200]); check("CSV blocks formula injection", "'=cmd" in csv and "\n=cmd" not in csv and ",=cmd" not in csv, csv)

# ---- tracking + dashboard
st, j = call("POST", "public/track", {"path": "/articles/baby-reaching/", "referrer": ""}, auth=False, headers={"User-Agent": "Mozilla/5.0 Chrome"}); check("track view", st == 200, j)
st, j = call("POST", "public/track", {"path": "/admin/", "referrer": ""}, auth=False); check("admin paths not tracked", st == 200, j)
st, j = call("GET", "admin/stats"); t = j["totals"]
check("dashboard totals", t["leads"] >= 3 and t["subscribers"] >= 1 and t["articles"] >= 12 and t["views_30d"] >= 1, t)
check("dashboard has 30-day series", len(j["leads_daily"]) == 30 and len(j["views_daily"]) == 30, len(j["leads_daily"]))

# ---- settings, users, password
st, j = call("PUT", "admin/settings", {"notify_email": "bad"}); check("bad notify email rejected", st == 422, j)
st, j = call("PUT", "admin/settings", {"notify_email": "owner@example.com", "announcement": "Workshop in January"}); check("save settings", st == 200, j)
st, j = call("GET", "public/settings", auth=False); check("public settings expose announcement only (not notify email)", j.get("announcement") == "Workshop in January" and "notify_email" not in j, j)
st, j = call("POST", "admin/users", {"name": "Editor", "email": "ed@example.com", "password": "another long password", "role": "editor"}); check("owner creates editor", st == 200, j); uid = j["id"]
st, j = call("POST", "auth/password", {"current": "wrong", "password": "brand new password 1"}); check("password change needs current", st == 422, j)
st, j = call("DELETE", "admin/users/1"); check("cannot delete self", st == 422, j)

# ---- editor role restrictions (new session)
jar.clear(); csrf = ""
st, j = call("POST", "auth/login", {"email": "ed@example.com", "password": "another long password"}); csrf = j["csrf"]
st, j = call("GET", "admin/users"); check("editor cannot list users", st == 403, j)
st, j = call("GET", "admin/articles"); check("editor can manage content", st == 200, j)

# ---- login throttle
jar.clear(); csrf = ""
last = 0
for i in range(10): last, j = call("POST", "auth/login", {"email": "owner@example.com", "password": "bad" + str(i)})
check("login throttled after repeated failures", last == 429, last)

# ---- cleanup
jar.clear(); csrf = ""
print("\nFAILED: %d" % fails if fails else "\nALL PASSED")
sys.exit(1 if fails else 0)
