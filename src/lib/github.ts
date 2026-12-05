import "server-only";
import type { Site } from "./store";

/* The admin's GitHub connection (used when the site runs on Vercel).
 * Needs GITHUB_TOKEN: a fine-grained token with "Contents: read and write" on the two site repos and the inbox repo. */

const API = "https://api.github.com";
const BRANCH = process.env.GITHUB_BRANCH || "main";
export const REPOS: Record<Site, string> = {
  graphikardia: process.env.GITHUB_REPO_GRAPHIKARDIA || "graphikardia/GK.Portal",
  gk: process.env.GITHUB_REPO_GK || "graphikardia/Gk",
};
/** Private repo for contact-form messages. They must never go into the public site repos. */
export const INBOX_REPO = process.env.GITHUB_INBOX_REPO || "graphikardia/site-inbox";

async function gh<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new Error(`GitHub ${res.status}: ${body.slice(0, 200)}`) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  return (res.status === 204 ? null : await res.json()) as T;
}

/** GitHub can take a moment to show a new commit on the branch, so read back our own latest commit directly. */
const g = globalThis as unknown as { __ghRecent?: Map<string, { sha: string; at: number }> };
const recent = (g.__ghRecent ??= new Map()); // shared across route bundles in one server process
const refFor = (repo: string) => {
  const r = recent.get(repo);
  return r && Date.now() - r.at < 120_000 ? r.sha : BRANCH;
};

export async function readJson<T>(repo: string, path: string): Promise<{ data: T; sha: string } | null> {
  try {
    const r = await gh<{ content: string; sha: string; encoding: string }>(`/repos/${repo}/contents/${path}?ref=${refFor(repo)}`);
    return { data: JSON.parse(Buffer.from(r.content, "base64").toString("utf8")), sha: r.sha };
  } catch (e) {
    if ((e as { status?: number }).status === 404) return null;
    throw e;
  }
}

export type Change = { path: string; content?: Buffer | string; delete?: boolean };

/** One commit with several file changes, so Vercel rebuilds once per save. Retries once if the branch moved. */
export async function commit(repo: string, changes: Change[], message: string): Promise<string> {
  for (let attempt = 0; ; attempt++) {
    const ref = await gh<{ object: { sha: string } }>(`/repos/${repo}/git/ref/heads/${BRANCH}`);
    const parent = ref.object.sha;
    const base = await gh<{ tree: { sha: string } }>(`/repos/${repo}/git/commits/${parent}`);
    const tree = [];
    for (const c of changes) {
      if (c.delete) {
        tree.push({ path: c.path, mode: "100644", type: "blob", sha: null });
        continue;
      }
      const buf = Buffer.isBuffer(c.content) ? c.content : Buffer.from(c.content ?? "", "utf8");
      const blob = await gh<{ sha: string }>(`/repos/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: buf.toString("base64"), encoding: "base64" }) });
      tree.push({ path: c.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    let t: { sha: string };
    try {
      t = await gh<{ sha: string }>(`/repos/${repo}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
    } catch (e) {
      // A file marked for deletion that is already gone makes GitHub refuse the whole tree: save without those deletions.
      if ((e as { status?: number }).status !== 422 || !tree.some((x) => x.sha === null)) throw e;
      t = await gh<{ sha: string }>(`/repos/${repo}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree: tree.filter((x) => x.sha !== null) }) });
    }
    const cm = await gh<{ sha: string }>(`/repos/${repo}/git/commits`, { method: "POST", body: JSON.stringify({ message: `${message}\n\nSaved from the website admin.`, tree: t.sha, parents: [parent] }) });
    try {
      await gh(`/repos/${repo}/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: cm.sha }) });
      recent.set(repo, { sha: cm.sha, at: Date.now() });
      return cm.sha;
    } catch (e) {
      if (attempt >= 1 || (e as { status?: number }).status !== 422) throw e;
    }
  }
}

/** Large uploads arrive in pieces (Vercel accepts ~4.5 MB per request). Each piece is stored as a loose
 * git object (no commit, so no rebuild) and joined on the final request. */
export async function putPiece(repo: string, buf: Buffer): Promise<string> {
  const r = await gh<{ sha: string }>(`/repos/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: buf.toString("base64"), encoding: "base64" }) });
  return r.sha;
}
export async function getPiece(repo: string, sha: string): Promise<Buffer> {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw Object.assign(new Error("bad piece"), { status: 400 });
  const res = await fetch(`${API}/repos/${repo}/git/blobs/${sha}`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github.raw", "X-GitHub-Api-Version": "2022-11-28" },
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub ${res.status}`), { status: res.status });
  return Buffer.from(await res.arrayBuffer());
}

/** A file in a public repo, for previews in the admin before Vercel has finished rebuilding. */
export const rawUrl = (repo: string, publicPath: string) => `https://raw.githubusercontent.com/${repo}/${BRANCH}/public${publicPath}`;

/* ───────── inbox (private repo, one JSON file per message) ───────── */

export type InboxMessage = {
  id: string; site: Site; name: string; email: string; org: string; topic: string; message: string; page: string;
  created_at: number; read: number; starred: number; sha: string;
};

export async function inboxAdd(m: Omit<InboxMessage, "id" | "sha" | "read" | "starred" | "created_at">) {
  const created_at = Date.now();
  const id = `${created_at}-${Math.random().toString(36).slice(2, 8)}`;
  const body = { ...m, created_at, read: 0, starred: 0 };
  await ghTrack(`/repos/${INBOX_REPO}/contents/messages/${id}.json`, {
    method: "PUT",
    body: JSON.stringify({ message: `New enquiry from ${m.name}`, content: Buffer.from(JSON.stringify(body, null, 2)).toString("base64"), branch: BRANCH }),
  });
}

export async function inboxList(): Promise<InboxMessage[]> {
  const [owner, name] = INBOX_REPO.split("/");
  const q = `query($owner:String!,$name:String!,$expr:String!){repository(owner:$owner,name:$name){object(expression:$expr){... on Tree{entries{name oid object{... on Blob{text}}}}}}}`;
  const expr = `${refFor(INBOX_REPO)}:messages`;
  const r = await gh<{ data?: { repository?: { object?: { entries: { name: string; oid: string; object: { text: string | null } }[] } | null } } }>(
    "/graphql",
    { method: "POST", body: JSON.stringify({ query: q, variables: { owner, name, expr } }) }
  );
  const entries = r.data?.repository?.object?.entries || [];
  const out: InboxMessage[] = [];
  for (const e of entries) {
    if (!e.name.endsWith(".json") || !e.object?.text) continue;
    try {
      out.push({ ...JSON.parse(e.object.text), id: e.name.replace(/\.json$/, ""), sha: e.oid });
    } catch {}
  }
  return out.sort((a, b) => b.created_at - a.created_at);
}

/** Contents-API write that remembers the new commit, so the next read sees it. */
async function ghTrack(path: string, init: RequestInit) {
  const r = await gh<{ commit?: { sha: string } }>(path, init);
  if (r?.commit?.sha) recent.set(INBOX_REPO, { sha: r.commit.sha, at: Date.now() });
  return r;
}

const safeId = (id: string) => (/^[\w-]{6,40}$/.test(id) ? id : null);

export async function inboxUpdate(id: string, sha: string, patch: Partial<Pick<InboxMessage, "read" | "starred">>) {
  if (!safeId(id)) return;
  const cur = await readJson<InboxMessage>(INBOX_REPO, `messages/${id}.json`);
  if (!cur) return;
  const next = { ...cur.data, ...patch };
  await ghTrack(`/repos/${INBOX_REPO}/contents/messages/${id}.json`, {
    method: "PUT",
    body: JSON.stringify({ message: "Update enquiry", content: Buffer.from(JSON.stringify(next, null, 2)).toString("base64"), sha: cur.sha || sha, branch: BRANCH }),
  });
}

export async function inboxDelete(id: string) {
  if (!safeId(id)) return;
  const cur = await readJson<InboxMessage>(INBOX_REPO, `messages/${id}.json`);
  if (!cur) return;
  await ghTrack(`/repos/${INBOX_REPO}/contents/messages/${id}.json`, { method: "DELETE", body: JSON.stringify({ message: "Delete enquiry", sha: cur.sha, branch: BRANCH }) });
}
