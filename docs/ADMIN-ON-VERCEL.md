# Switching on graphikardia.com/admin (Vercel + GitHub)

The admin saves every change as a commit to GitHub, and Vercel republishes the site in about 1–2 minutes:

| You do in the admin | It's saved to |
|---|---|
| Text & info, video list, cover images, photos (studio site) | `graphikardia/GK.Portal` → `content/site.json`, `public/uploads/` |
| Same for the GK site, plus the résumé | `graphikardia/Gk` → `content/site.json`, `public/uploads/` |
| Contact-form messages (both sites) | `graphikardia/site-inbox` (**private**, already created) |

Uploads on Vercel: videos up to **40 MB**, images 12 MB, résumé PDF 15 MB. Short clips (6–10 second loops) load fastest for visitors; keep full-length videos on Instagram or YouTube.

Total time: about 10 minutes, once.

---

## 1. Create a GitHub token (2 minutes)

1. GitHub → your photo → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Name: `website-admin`. Expiration: 1 year (set a reminder to renew).
3. **Repository access → Only select repositories:** `Gk`, `GK.Portal`, `site-inbox`.
4. **Permissions → Repository permissions → Contents: Read and write.** (Metadata: read-only is added automatically.) Nothing else.
5. **Generate**, then copy the token (it starts with `github_pat_`). You'll paste it into Vercel in step 3; don't save it anywhere else.

## 2. Create your admin login (2 minutes)

In **your own terminal** (not the chat), with your authenticator app ready:

```
cd ~/projects/sites/graphikardia && npm run admin:vercel
```

Enter your email and a password (12+ characters), scan the QR code, type the 6-digit code.
It writes your settings to a private file, `~/projects/sites/graphikardia/.env.vercel-admin` (never committed).

## 3. Add the settings in Vercel (5 minutes)

**Project that serves graphikardia.com** (`portfolio-eqc6`; do the same on the `graphikardia` project if you keep it):
Vercel → project → **Settings → Environment Variables** → add each, for **Production**:

| Name | Value |
|---|---|
| `ADMIN_EMAIL` | from `.env.vercel-admin` |
| `ADMIN_PASSWORD_HASH` | from `.env.vercel-admin` |
| `ADMIN_TOTP_SECRET` | from `.env.vercel-admin` |
| `SESSION_SECRET` | from `.env.vercel-admin` |
| `GITHUB_TOKEN` | the token from step 1 |
| `SITE_ID` | `graphikardia` |

**GK project** (`gk`): only `GITHUB_TOKEN` (so its contact form can save to the inbox) and `SITE_ID` = `gk`.

Then **Deployments → ⋯ on the latest → Redeploy** on both projects. Delete `.env.vercel-admin` from your computer.

## 4. Sign in

Open **https://graphikardia.com/admin**, sign in with your email, password and the 6-digit code.
After a save, the change is live in about 1–2 minutes (you can watch it build under Vercel → Deployments).

---

### Good to know

- **Change password / new phone:** run `npm run admin:vercel` again, replace `ADMIN_PASSWORD_HASH` and `ADMIN_TOTP_SECRET` in Vercel, redeploy.
- **Sign out every device:** change `SESSION_SECRET` in Vercel (any 40+ random characters) and redeploy.
- **Undo a change:** every save is a commit, so any earlier version can be restored from the repo's history on GitHub.
- **Email alerts for new messages (optional):** add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_TO` to both projects.
- **Lost token / token expired:** the site keeps working; only saving and the inbox stop. Make a new token (step 1) and replace `GITHUB_TOKEN`.
- Moving to your own server later (`DEPLOY.md`) needs none of this: the admin switches to the server's database automatically.
