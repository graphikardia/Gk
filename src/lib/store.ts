/* Shared data layer for graphikardia.com and gokula.graphikardia.com.
 * Both apps point DATA_DIR at the same folder on the server, so one SQLite database
 * and one uploads folder serve both sites. Keep this file identical in both projects. */
import "server-only";
import { DatabaseSync } from "node:sqlite";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bundle from "../../content/site.json";

export type Site = "graphikardia" | "gk";
export const SITES: Site[] = ["graphikardia", "gk"];

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".data"));
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

let db: DatabaseSync | null = null;

/** Read-only hosting (Vercel and similar, no writable disk): the site runs from the built-in content
 *  in an in-memory database; admin, contact storage and uploads switch off until it runs on your server. */
export const READONLY = (!!process.env.VERCEL && !process.env.DATA_DIR) || process.env.READONLY === "true";

/** On a host without a disk (Vercel), the admin saves by committing to GitHub. This is on when the keys are set. */
export const GITHUB_MODE = READONLY && !!process.env.GITHUB_TOKEN;

/** What the admin last committed to this site's repo (content/site.json), loaded at build time. */
export type Bundle = {
  site: Site;
  content: Record<string, unknown> | null;
  videos: { id: number; title: string; tag: string; src: string; poster: string; visible: number }[];
  files: Record<string, { path: string; name: string; size: number; updated_at: number }>;
};

function seedFromBundle(d: DatabaseSync) {
  const b = bundle as unknown as Bundle;
  if (b.content) d.prepare("INSERT OR REPLACE INTO content (site, json, updated_at) VALUES (?, ?, ?)").run(b.site, JSON.stringify(b.content), Date.now());
  if (b.videos?.length) {
    const ins = d.prepare("INSERT INTO videos (id, site, title, tag, src, poster, position, visible, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    b.videos.forEach((v, i) => ins.run(v.id, b.site, v.title, v.tag, v.src, v.poster, i, v.visible, Date.now()));
  }
  if (Array.isArray(b.videos)) d.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, '1')").run(`seeded_videos_${b.site}`);
  for (const [key, f] of Object.entries(b.files || {})) {
    d.prepare("INSERT OR REPLACE INTO files (key, path, name, size, updated_at) VALUES (?, ?, ?, ?, ?)").run(key, f.path, f.name, f.size, f.updated_at);
  }
  // Admin login on a disk-less host comes from encrypted environment variables (see `npm run admin:vercel`).
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_TOTP_SECRET } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD_HASH && ADMIN_TOTP_SECRET) {
    d.prepare("INSERT OR REPLACE INTO admin (id, email, pass_hash, totp_secret, totp_last_step, updated_at) VALUES (1, ?, ?, ?, 0, ?)").run(ADMIN_EMAIL.toLowerCase(), ADMIN_PASSWORD_HASH, ADMIN_TOTP_SECRET, Date.now());
  }
}

export function getDb() {
  if (db) return db;
  if (READONLY) db = new DatabaseSync(":memory:");
  else {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    db = new DatabaseSync(path.join(DATA_DIR, "sites.db"));
  }
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 4000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS content (site TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, title TEXT NOT NULL, tag TEXT NOT NULL DEFAULT '',
      src TEXT NOT NULL, poster TEXT NOT NULL DEFAULT '', original TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
      org TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL DEFAULT '', message TEXT NOT NULL, page TEXT NOT NULL DEFAULT '',
      ip_hash TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0, starred INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS files (key TEXT PRIMARY KEY, path TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY CHECK (id = 1), email TEXT NOT NULL, pass_hash TEXT NOT NULL,
      totp_secret TEXT NOT NULL, totp_last_step INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, ip_hash TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS hits (bucket TEXT NOT NULL, ts INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS hits_bucket ON hits(bucket, ts);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  if (READONLY) seedFromBundle(db);
  return db;
}

const now = () => Date.now();

function setting(key: string, make: () => string) {
  const d = getDb();
  const row = d.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  if (row) return row.value;
  const value = make();
  d.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(key, value);
  return value;
}

/** IPs are never stored raw: a salted hash is enough for rate limiting and spotting repeat spam. */
export function hashIp(ip: string) {
  const salt = setting("ip_salt", () => randomBytes(16).toString("hex"));
  return createHash("sha256").update(salt + ip).digest("hex").slice(0, 24);
}

/* ───────────── content ───────────── */

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Saved values win, but keys added to the defaults in code still show up. */
export function mergeDefaults<T>(defaults: T, saved: unknown): T {
  if (isObj(defaults) && isObj(saved)) {
    const out: Record<string, unknown> = { ...defaults };
    for (const k of Object.keys(defaults)) if (k in saved) out[k] = mergeDefaults((defaults as Record<string, unknown>)[k], saved[k]);
    return out as T;
  }
  if (Array.isArray(defaults)) return (Array.isArray(saved) ? saved : defaults) as T;
  if (typeof saved === typeof defaults) return saved as T;
  return defaults;
}

export function getContent<T>(site: Site, defaults: T): T {
  const row = getDb().prepare("SELECT json FROM content WHERE site = ?").get(site) as { json: string } | undefined;
  if (!row) return defaults;
  try {
    return mergeDefaults(defaults, JSON.parse(row.json));
  } catch {
    return defaults;
  }
}

export function saveContent(site: Site, value: unknown) {
  getDb()
    .prepare("INSERT INTO content (site, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(site) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at")
    .run(site, JSON.stringify(value), now());
}

/* ───────────── videos ───────────── */

export type Video = { id: number; site: Site; title: string; tag: string; src: string; poster: string; original: string; position: number; visible: number };

export function listVideos(site: Site, includeHidden = false): Video[] {
  return getDb()
    .prepare(`SELECT * FROM videos WHERE site = ? ${includeHidden ? "" : "AND visible = 1"} ORDER BY position, id`)
    .all(site) as unknown as Video[];
}

/** First run only: register the bundled reels so the site is never empty. */
export function seedVideos(site: Site, items: { title: string; tag: string; src: string; poster: string }[]) {
  const d = getDb();
  const key = `seeded_videos_${site}`;
  if (d.prepare("SELECT 1 FROM settings WHERE key = ?").get(key)) return;
  const ins = d.prepare("INSERT INTO videos (site, title, tag, src, poster, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  items.forEach((v, i) => ins.run(site, v.title, v.tag, v.src, v.poster, i, now()));
  d.prepare("INSERT INTO settings (key, value) VALUES (?, '1')").run(key);
}

export function addVideo(v: Omit<Video, "id" | "position" | "visible">) {
  const d = getDb();
  const max = d.prepare("SELECT COALESCE(MAX(position), -1) AS m FROM videos WHERE site = ?").get(v.site) as { m: number };
  d.prepare("INSERT INTO videos (site, title, tag, src, poster, original, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
    v.site, v.title, v.tag, v.src, v.poster, v.original, max.m + 1, now()
  );
}

export function updateVideo(id: number, patch: { title?: string; tag?: string; visible?: number }) {
  const v = getDb().prepare("SELECT * FROM videos WHERE id = ?").get(id) as Video | undefined;
  if (!v) return;
  getDb().prepare("UPDATE videos SET title = ?, tag = ?, visible = ? WHERE id = ?").run(patch.title ?? v.title, patch.tag ?? v.tag, patch.visible ?? v.visible, id);
}

export function moveVideo(id: number, dir: -1 | 1) {
  const d = getDb();
  const v = d.prepare("SELECT * FROM videos WHERE id = ?").get(id) as Video | undefined;
  if (!v) return;
  const list = listVideos(v.site, true);
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const upd = d.prepare("UPDATE videos SET position = ? WHERE id = ?");
  list.forEach((x, k) => upd.run(k, x.id));
}

export function deleteVideo(id: number) {
  const d = getDb();
  const v = d.prepare("SELECT * FROM videos WHERE id = ?").get(id) as Video | undefined;
  if (!v) return;
  d.prepare("DELETE FROM videos WHERE id = ?").run(id);
  for (const p of [v.src, v.poster, v.original]) removeUpload(p);
}

/* ───────────── files (résumé) ───────────── */

export function getFile(key: string) {
  return getDb().prepare("SELECT * FROM files WHERE key = ?").get(key) as
    | { key: string; path: string; name: string; size: number; updated_at: number }
    | undefined;
}

export function setFile(key: string, mediaPath: string, name: string, size: number) {
  const old = getFile(key);
  getDb()
    .prepare("INSERT INTO files (key, path, name, size, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET path = excluded.path, name = excluded.name, size = excluded.size, updated_at = excluded.updated_at")
    .run(key, mediaPath, name, size, now());
  if (old && old.path !== mediaPath) removeUpload(old.path);
}

export function clearFile(key: string) {
  const old = getFile(key);
  getDb().prepare("DELETE FROM files WHERE key = ?").run(key);
  if (old) removeUpload(old.path);
}

/** Uploaded files are served from /media/<name>. Only paths inside UPLOAD_DIR are ever touched. */
export function uploadPath(mediaPath: string) {
  if (!mediaPath.startsWith("/media/")) return null;
  const p = path.resolve(UPLOAD_DIR, mediaPath.slice("/media/".length));
  return p.startsWith(UPLOAD_DIR + path.sep) ? p : null;
}

function removeUpload(mediaPath: string) {
  const p = uploadPath(mediaPath);
  if (p) fs.rm(p, { force: true }, () => {});
}

/* ───────────── contact messages ───────────── */

export type Message = { id: number; site: Site; name: string; email: string; org: string; topic: string; message: string; page: string; created_at: number; read: number; starred: number };

export function addMessage(m: Omit<Message, "id" | "created_at" | "read" | "starred"> & { ip_hash: string }) {
  getDb()
    .prepare("INSERT INTO messages (site, name, email, org, topic, message, page, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(m.site, m.name, m.email, m.org, m.topic, m.message, m.page, m.ip_hash, now());
}

export function listMessages(site?: Site): Message[] {
  const d = getDb();
  return (site
    ? d.prepare("SELECT * FROM messages WHERE site = ? ORDER BY created_at DESC").all(site)
    : d.prepare("SELECT * FROM messages ORDER BY created_at DESC").all()) as unknown as Message[];
}

export function updateMessage(id: number, patch: { read?: number; starred?: number }) {
  const m = getDb().prepare("SELECT * FROM messages WHERE id = ?").get(id) as Message | undefined;
  if (!m) return;
  getDb().prepare("UPDATE messages SET read = ?, starred = ? WHERE id = ?").run(patch.read ?? m.read, patch.starred ?? m.starred, id);
}

export function deleteMessage(id: number) {
  getDb().prepare("DELETE FROM messages WHERE id = ?").run(id);
}

export function unreadCount() {
  return (getDb().prepare("SELECT COUNT(*) AS n FROM messages WHERE read = 0").get() as { n: number }).n;
}

/* ───────────── rate limiting ───────────── */

/** Sliding-window limiter. Returns true when the action is allowed (and records it). */
export function allow(bucket: string, max: number, windowMs: number) {
  const d = getDb();
  const since = now() - windowMs;
  d.prepare("DELETE FROM hits WHERE ts < ?").run(now() - 24 * 3600 * 1000);
  const n = (d.prepare("SELECT COUNT(*) AS n FROM hits WHERE bucket = ? AND ts > ?").get(bucket, since) as { n: number }).n;
  if (n >= max) return false;
  d.prepare("INSERT INTO hits (bucket, ts) VALUES (?, ?)").run(bucket, now());
  return true;
}

/* ───────────── admin auth ───────────── */

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 });
  return `scrypt$32768$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string) {
  const [alg, n, saltHex, hashHex] = stored.split("$");
  if (alg !== "scrypt") return false;
  const h = scryptSync(pw, Buffer.from(saltHex, "hex"), 64, { N: Number(n), r: 8, p: 1, maxmem: 96 * 1024 * 1024 });
  const want = Buffer.from(hashHex, "hex");
  return want.length === h.length && timingSafeEqual(h, want);
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buf: Buffer) {
  let bits = 0, value = 0, out = "";
  for (const b of buf) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(s: string) {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of s.replace(/=+$/, "").toUpperCase()) {
    const i = B32.indexOf(c);
    if (i < 0) continue;
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export function totpAt(secret: string, step: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", base32Decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const code = ((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).toString();
  return code.padStart(6, "0");
}

export type Admin = { email: string; pass_hash: string; totp_secret: string; totp_last_step: number };
export function getAdmin() {
  return getDb().prepare("SELECT * FROM admin WHERE id = 1").get() as Admin | undefined;
}

/** Checks a 6-digit code (±30 s clock drift) and refuses to accept the same code twice. */
export function checkTotp(code: string) {
  const a = getAdmin();
  if (!a || !/^\d{6}$/.test(code)) return false;
  const step = Math.floor(Date.now() / 30000);
  for (const s of [step - 1, step, step + 1]) {
    const c = totpAt(a.totp_secret, s);
    if (s > a.totp_last_step && timingSafeEqual(Buffer.from(c), Buffer.from(code))) {
      getDb().prepare("UPDATE admin SET totp_last_step = ? WHERE id = 1").run(s);
      return true;
    }
  }
  return false;
}

export function setPassword(pw: string) {
  getDb().prepare("UPDATE admin SET pass_hash = ?, updated_at = ? WHERE id = 1").run(hashPassword(pw), now());
  getDb().prepare("DELETE FROM sessions").run();
}

const SESSION_HOURS = 12;
const tokenHash = (t: string) => createHash("sha256").update(t).digest("hex");

/* Disk-less hosts run several copies of the app, so a session can't live in one copy's memory.
 * There, the cookie itself carries the expiry, signed with SESSION_SECRET (changing that secret signs everyone out). */
function signed(payload: string) {
  const key = process.env.SESSION_SECRET || "";
  return createHmac("sha256", key).update(payload).digest("base64url");
}
function statelessOk() {
  return (process.env.SESSION_SECRET || "").length >= 32;
}

export function createSession(ipHash: string) {
  if (READONLY) {
    if (!statelessOk()) throw new Error("SESSION_SECRET (32+ characters) is not set");
    const payload = Buffer.from(JSON.stringify({ exp: now() + SESSION_HOURS * 3600e3, n: randomBytes(8).toString("hex") })).toString("base64url");
    return { token: `${payload}.${signed(payload)}`, maxAge: SESSION_HOURS * 3600 };
  }
  const token = randomBytes(32).toString("base64url");
  getDb().prepare("DELETE FROM sessions WHERE expires_at < ?").run(now());
  getDb().prepare("INSERT INTO sessions (token_hash, created_at, expires_at, ip_hash) VALUES (?, ?, ?, ?)").run(tokenHash(token), now(), now() + SESSION_HOURS * 3600e3, ipHash);
  return { token, maxAge: SESSION_HOURS * 3600 };
}

export function sessionValid(token: string | undefined) {
  if (!token) return false;
  if (READONLY) {
    if (!statelessOk()) return false;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return false;
    const want = Buffer.from(signed(payload));
    const got = Buffer.from(sig);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return false;
    try {
      return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > now();
    } catch {
      return false;
    }
  }
  const row = getDb().prepare("SELECT expires_at FROM sessions WHERE token_hash = ?").get(tokenHash(token)) as { expires_at: number } | undefined;
  return !!row && row.expires_at > now();
}

export function endSession(token: string | undefined) {
  if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
}

/** Stores the defaults the first time a site runs, so the admin editor always has the full structure. */
export function ensureContent(site: Site, defaults: unknown) {
  const row = getDb().prepare("SELECT 1 FROM content WHERE site = ?").get(site);
  if (!row) saveContent(site, defaults);
}

export function getRawContent(site: Site): Record<string, unknown> | null {
  const row = getDb().prepare("SELECT json FROM content WHERE site = ?").get(site) as { json: string } | undefined;
  return row ? JSON.parse(row.json) : null;
}

/** Media library: images and videos uploaded for use anywhere in the text (portraits, about video…). */
export function listMedia() {
  return getDb().prepare("SELECT * FROM files WHERE key LIKE 'media:%' ORDER BY updated_at DESC").all() as {
    key: string; path: string; name: string; size: number; updated_at: number;
  }[];
}
