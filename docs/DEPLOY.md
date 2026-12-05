# Deploying graphikardia.com + gokula.graphikardia.com on your own server

> **Right now (Dec 2026)** both repos deploy to Vercel. There the sites run in *read-only mode*: everything is visible,
> but the admin, the contact form inbox and uploads are switched off (the form asks visitors to email instead, or
> emails you if `SMTP_*` variables are set in Vercel). Everything below switches the full system on.
> When you move, remove the domains from Vercel and point DNS at your server.

Both sites run on one VPS and share one data folder: one database, one inbox, one admin.
The admin lives at **https://graphikardia.com/admin** and manages both sites.

```
/srv/sites/graphikardia   → graphikardia.com      (port 3311, includes /admin)
/srv/sites/gk             → gokula.graphikardia.com   (port 3312)
/srv/sites/_data          → sites.db + uploads/   (shared, BACK THIS UP)
```

## 1. Server (Ubuntu 24.04, 1 GB RAM is enough; 2 GB is comfortable)

```bash
# Node 24 (needs ≥ 22.5 for the built-in SQLite)
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx ffmpeg
sudo useradd --system --create-home --home-dir /srv/sites sites
```

`ffmpeg` is optional but recommended: it turns every uploaded video into a light 6-second loop plus cover.

## 2. Copy and build

```bash
sudo -u sites mkdir -p /srv/sites/_data
# copy the two project folders to /srv/sites/ (git clone, rsync, or scp), then for each:
cd /srv/sites/graphikardia && npm ci && npm run build
cd /srv/sites/gk && npm ci && npm run build
```

Create `.env` in each folder (see `.env.example`):

| Variable | graphikardia | gk |
|---|---|---|
| `DATA_DIR` | `/srv/sites/_data` | `/srv/sites/_data` |
| `SITE_ID` | `graphikardia` | `gk` |
| `SITE_URL` | `https://graphikardia.com` | `https://gokula.graphikardia.com` |
| `SMTP_*`, `NOTIFY_TO` | optional, see §6 | same values |

Protect it: `chmod 600 .env`, and `chmod 750 /srv/sites/_data`.

## 3. Create your admin login (once)

```bash
cd /srv/sites/graphikardia && sudo -u sites npm run admin:setup
```

It asks for your email and a password (12+ characters), then shows a QR code.
Scan it with Google Authenticator, Microsoft Authenticator, 1Password or Authy, and type the 6-digit code.
Run the same command again any time to reset a lost password or phone.

## 4. Run as services (systemd)

`/etc/systemd/system/graphikardia.service`. For `gk.service`, copy it and replace `graphikardia` with `gk` and `3311` with `3312` (systemd does not allow comments at the end of a line, so keep these lines exactly as shown):

```ini
[Unit]
Description=graphikardia.com
After=network.target

[Service]
User=sites
WorkingDirectory=/srv/sites/graphikardia
EnvironmentFile=/srv/sites/graphikardia/.env
ExecStart=/usr/bin/npx next start -p 3311 -H 127.0.0.1
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/srv/sites/_data /srv/sites/graphikardia/.next
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now graphikardia gk
```

## 5. nginx + HTTPS

`/etc/nginx/sites-available/sites`:

```nginx
server {
  server_name graphikardia.com www.graphikardia.com;
  client_max_body_size 320m;                 # video uploads
  location /media/ { alias /srv/sites/_data/uploads/; expires 30d; add_header X-Content-Type-Options nosniff; }
  location /admin { limit_req zone=admin burst=20 nodelay; proxy_pass http://127.0.0.1:3311; include proxy_params; }
  location / { proxy_pass http://127.0.0.1:3311; include proxy_params; proxy_set_header X-Forwarded-Host $host; }
}
server {
  server_name gokula.graphikardia.com;
  client_max_body_size 2m;
  location /media/ { alias /srv/sites/_data/uploads/; expires 30d; add_header X-Content-Type-Options nosniff; }
  location /admin { return 404; }
  location / { proxy_pass http://127.0.0.1:3312; include proxy_params; proxy_set_header X-Forwarded-Host $host; }
}
```

In `/etc/nginx/nginx.conf`, inside `http { }`: `limit_req_zone $binary_remote_addr zone=admin:10m rate=30r/m;`

```bash
sudo ln -s /etc/nginx/sites-available/sites /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d graphikardia.com -d www.graphikardia.com -d gokula.graphikardia.com
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

DNS: point `graphikardia.com`, `www` and `gk` A records at the server's IP.

## 6. Email alerts for new enquiries (optional)

Every enquiry is always saved in the admin inbox. To also get an email, add to both `.env` files:

```
SMTP_HOST=smtp.zoho.in      # or your mail provider's SMTP host
SMTP_PORT=465
SMTP_USER=hello@graphikardia.com
SMTP_PASS=an-app-password    # an app password, not your normal one
NOTIFY_TO=hello@graphikardia.com
```

## 7. Backups and uptime (important)

Everything you add through the admin lives in `/srv/sites/_data`. `scripts/backup.sh` (in the graphikardia folder)
makes a safe copy of the database and uploads every night, keeps 30 days, and copies them off the server
if you've set up [rclone](https://rclone.org) with a remote called `offsite` (Google Drive, Backblaze B2, S3…):

```bash
sudo apt install -y sqlite3 rclone
rclone config                         # once: create a remote named "offsite"
sudo cp /srv/sites/graphikardia/scripts/backup.sh /etc/cron.daily/sites-backup
sudo chmod +x /etc/cron.daily/sites-backup
sudo /etc/cron.daily/sites-backup     # test it now
```

**Restore:** stop the sites, `gunzip -c sites-YYYY-MM-DD.db.gz > /srv/sites/_data/sites.db`, copy `uploads/` back, start the sites.

**Uptime alerts:** both sites answer `/api/health` with `{"ok":true}`. Point a monitor at
`https://graphikardia.com/api/health` and `https://gokula.graphikardia.com/api/health`:
- free hosted: UptimeRobot or Better Stack (email/WhatsApp alert when a check fails), or
- self-hosted: Uptime Kuma (`docker run -d -p 3001:3001 louislam/uptime-kuma`), ideally on a *different* server.

## 7b. Visit statistics without cookies (optional)

Self-host [Umami](https://umami.is) (e.g. at `stats.graphikardia.com`, Docker + Postgres), add both sites in it, then add to each `.env`:

```
UMAMI_SRC=https://stats.graphikardia.com/script.js
UMAMI_WEBSITE_ID=<the id Umami shows for that site>
```

Rebuild (`npm run build`, as the security policy is set at build time) and restart. Umami sets no cookies, so no cookie banner is needed.

## 8. Updating the code later

```bash
cd /srv/sites/graphikardia && git pull && npm ci && npm run build && sudo systemctl restart graphikardia
```

Your text, videos, résumé and messages are in the database, so code updates never overwrite them.

## After go-live

- Google Search Console + Bing Webmaster Tools: add both domains and submit `/sitemap.xml`.
- Google Business Profile for Graphikardia (Bengaluru), with the same name, email and website as the site.
- Test: https://search.google.com/test/rich-results with both URLs (Organization, FAQ, Person, Video).
- Test: https://securityheaders.com (should score A).

## Connect gokula.graphikardia.com to the GK site (Vercel project `gk`)

Right now the name is a Cloudflare-proxied record that still serves the old portfolio. To point it at the new site:

1. **Vercel** → project `gk` → Settings → **Domains** → Add `gokula.graphikardia.com`. Vercel shows the record it wants (normally a CNAME to `cname.vercel-dns.com`, or a project-specific value; use exactly what it shows).
2. **Cloudflare** → graphikardia.com → **DNS** → edit the `gokula` record: type **CNAME**, target as Vercel showed, proxy status **DNS only (grey cloud)**. If `gokula` is attached to a Cloudflare Pages project or Worker, remove it there first (Pages → project → Custom domains).
3. Back in Vercel, wait for "Valid Configuration" (usually a few minutes). The SSL certificate is issued automatically.
4. Optional: in Vercel → `gk` → Settings → Environment Variables, set `SITE_URL` = `https://gokula.graphikardia.com` (the code already defaults to it).
