// CodeLift core: shared by the web app (browser) and the CLI (Bun or Node 18+).
// Talks only to Base44's official API and GitHub's REST API. No passwords, no cookies.

export const BASE44 = 'https://app.base44.com';
export const GITHUB = 'https://api.github.com';
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

// How each builder officially lets you get your code out. Only Base44 has a token API;
// the rest give you a ZIP that you download yourself and hand to CodeLift.
export const PLATFORMS = {
  base44: {
    name: 'Base44', mode: 'api', color: '#ff6a3d',
    method: 'Read-only personal access token',
    docs: 'https://docs.base44.com/api-reference/export-app-source-code',
  },
  lovable: {
    name: 'Lovable', mode: 'upload', color: '#ff4f8b',
    method: 'Upload the ZIP Lovable gives you',
    steps: ['Open your project in Lovable on a computer.', 'Open the <b>Code</b> editor.', 'Click <b>Download codebase</b> at the bottom of the file list (paid plans).'],
    tip: 'Lovable also has its own two-way GitHub sync on every plan, which keeps a repo updated automatically.',
    docs: 'https://docs.lovable.dev/integrations/git-sync-overview',
  },
  bolt: {
    name: 'bolt.new', mode: 'upload', color: '#1e88ff',
    method: 'Upload the ZIP bolt.new gives you',
    steps: ['Open your project in bolt.new on a computer (downloads don\'t work on phones).', 'Click the <b>project title</b> at the top left.', 'Choose <b>Export → Download</b> to save the ZIP.'],
    tip: 'bolt.new also has a built-in GitHub integration if you\'d rather sync directly.',
    docs: 'https://support.bolt.new/building/using-bolt/projects-files',
  },
  rocket: {
    name: 'Rocket.new', mode: 'upload', color: '#7c4dff',
    method: 'Upload the ZIP Rocket.new gives you',
    steps: ['Open your project in Rocket.new in a web browser.', 'Switch to <b>Code view</b>.', 'Click the <b>Download</b> icon at the top right (Pro plan or above). Large projects can take a minute.'],
    tip: 'Rocket.new can also push to GitHub itself: click the GitHub icon in the toolbar.',
    docs: 'https://docs.rocket.new/build/editor/code',
  },
  floot: {
    name: 'Floot', mode: 'upload', color: '#12b886',
    method: 'Upload the ZIP Floot gives you',
    steps: ['Open your project in Floot in a web browser (the AI assistant can\'t export).', 'Use Floot\'s <b>code export</b> to download the project ZIP. It includes the <code>server.ts</code> and README needed to run it elsewhere.'],
    tip: 'Floot has no direct GitHub connection, so this is the way to get it into GitHub. Your database is exported separately: Database Settings → Export → Download Database.',
    docs: 'https://floot.com/docs/faqs/code-data-and-exports',
  },
  framer: {
    name: 'Framer', mode: 'upload', color: '#0b0b0b',
    method: 'Upload the ZIP from the Framer to Code plugin',
    steps: ['Framer has no built-in code export.', 'In Framer, install the Framer-approved plugin <b>Framer to Code</b>, which exports your <b>published</b> site as HTML, CSS and JavaScript.', 'Download its ZIP and upload it here.'],
    tip: 'This gives you a static copy of the published site, not editable Framer components.',
    docs: 'https://www.framer.com/marketplace/plugins/1501/',
  },
  zite: {
    name: 'Zite', mode: 'guide', color: '#f59f00',
    method: 'Use Zite\'s own GitHub sync',
    steps: ['Zite\'s app <b>Export</b> gives a JSON file for re-importing into Zite. It isn\'t runnable code, so there\'s nothing useful to upload here.', 'To get your code into GitHub, use Zite\'s own sync: <b>Workspace settings → Source control</b>, and connect a private GitHub repository.', 'After that, every change you make in Zite arrives in that repo as a commit.'],
    docs: 'https://zite.com/help/whats-new',
  },
};

let logFn = () => {};
export function setLogger(fn) { logFn = fn || (() => {}); }
const log = (msg, kind) => logFn(msg, kind);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function slug(s) {
  return (s || 'my-app').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-app';
}

// ---------- Base44 ----------
function explainBase44(status, code, message) {
  if (status === 401) return 'Base44 rejected the token. Check that you pasted the whole personal access token.';
  if (status === 403) return "This Base44 token can't reach that app or workspace.";
  if (status === 404) return 'Base44 could not find that app.';
  if (code === 'project_too_large') return 'This app is larger than Base44 allows for export.';
  if (code === 'source_unavailable') return "Base44 keeps failing to save this app's latest code. Try again in an hour.";
  return `Base44 error ${status}${code ? ' (' + code + ')' : ''}${message ? ': ' + message : ''}`;
}

async function base44Error(res) {
  let code = res.headers.get('X-Error-Code') || '';
  let message = '';
  try {
    const body = await res.json();
    if (body && body.error) { code = body.error.code || code; message = body.error.message || ''; }
    else if (body && body.detail) message = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
  } catch (_) { /* not JSON */ }
  const err = new Error(explainBase44(res.status, code, message));
  err.status = res.status; err.code = code;
  err.retryAfter = Number(res.headers.get('Retry-After')) || 0;
  return err;
}

export async function listApps(token) {
  const url = `${BASE44}/api/apps?fields=id,name,updated_date&sort=-updated_date&limit=500`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await base44Error(res);
  return res.json();
}

// Resolves to the ZIP as an ArrayBuffer.
export async function exportZip(token, appId) {
  const url = `${BASE44}/api/apps/${encodeURIComponent(appId)}/coding/export-to-zip`;
  for (let attempt = 1; attempt <= 8; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return res.arrayBuffer();
    const err = await base44Error(res);
    const retryable = (res.status === 409 && err.code === 'source_not_ready') || res.status === 503;
    if (!retryable || attempt === 8) throw err;
    const wait = Math.min(Math.max(err.retryAfter, 3), 30);
    log(`Base44 is still saving the latest code, retrying in ${wait}s…`);
    await sleep(wait * 1000);
  }
}

// ---------- ZIP ----------
// Returns [{path, base64, unix}] with a shared top-level folder removed and
// installed packages, build caches and oversized files left out.
export async function readZip(JSZip, data) {
  const zip = await JSZip.loadAsync(data);
  const entries = Object.values(zip.files).filter((f) => !f.dir && !f.name.startsWith('__MACOSX/') && !/(^|\/)\.DS_Store$/.test(f.name));
  if (!entries.length) throw new Error('The ZIP is empty.');
  const tops = new Set(entries.map((f) => f.name.split('/')[0]));
  const strip = tops.size === 1 && entries.every((f) => f.name.includes('/')) ? [...tops][0] + '/' : '';
  const files = [];
  let skippedDeps = 0;
  for (const f of entries) {
    const path = f.name.slice(strip.length);
    if (!path || path.startsWith('.git/') || path.startsWith('__MACOSX/')) continue;
    if (/(^|\/)(node_modules|\.next|\.turbo|\.cache)\//.test(path)) { skippedDeps++; continue; }
    const size = f._data && f._data.uncompressedSize;
    if (size > MAX_FILE_BYTES) { log(`Skipped ${path}: larger than 50 MB.`, 'err'); continue; }
    files.push({ path, base64: await f.async('base64'), unix: f.unixPermissions });
  }
  if (skippedDeps) log(`Left out ${skippedDeps} installed-package and cache files (node_modules etc.).`);
  if (!files.length) throw new Error('No files left to upload after leaving out installed packages.');
  return files;
}

// ---------- GitHub ----------
export async function gh(token, method, path, body) {
  const res = await fetch(GITHUB + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    let msg = `GitHub ${method} ${path} failed (${res.status}): ${(data && data.message) || res.statusText}`;
    if (res.status === 401) msg = 'GitHub rejected the token. Check that you pasted all of it and that it hasn\'t expired.';
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const githubUser = (token) => gh(token, 'GET', '/user');

export async function listRepos(token) {
  return gh(token, 'GET', '/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member');
}

export async function ensureRepo(token, repoInput, { makePrivate = true, builderName = 'an AI builder' } = {}) {
  const me = await githubUser(token);
  let owner = me.login, name = repoInput;
  if (repoInput.includes('/')) [owner, name] = repoInput.split('/', 2);
  if (!/^[A-Za-z0-9._-]+$/.test(name)) throw new Error('Repository name can only use letters, numbers, ".", "-" and "_".');
  try {
    const repo = await gh(token, 'GET', `/repos/${owner}/${name}`);
    log(`Using existing repository ${repo.full_name}.`);
    return { repo, created: false };
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  if (owner.toLowerCase() !== me.login.toLowerCase()) {
    throw new Error(`Repository ${owner}/${name} wasn't found or the token can't see it. Create it on GitHub first, or give the token access to it.`);
  }
  log(`Creating repository ${owner}/${name}…`);
  try {
    const repo = await gh(token, 'POST', '/user/repos', { name, private: makePrivate, auto_init: true, description: `Exported from ${builderName} with CodeLift` });
    return { repo, created: true };
  } catch (e) {
    if (e.status === 403) throw new Error("The GitHub token isn't allowed to create repositories. Create the repo on GitHub yourself, or add Administration: Read and write to the token.");
    throw e;
  }
}

const b64 = (s) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s).toString('base64'));

async function branchHead(token, full, branch, defaultBranch) {
  const ref = async (b) => {
    try { return (await gh(token, 'GET', `/repos/${full}/git/ref/heads/${encodeURIComponent(b)}`)).object.sha; }
    catch (e) { if (e.status === 404 || e.status === 409) return null; throw e; }
  };
  const head = await ref(branch);
  if (head) return head;
  const defaultSha = await ref(defaultBranch);
  if (!defaultSha) {
    log('Repository is empty, adding a first commit…');
    await gh(token, 'PUT', `/repos/${full}/contents/README.md`, { message: 'Initial commit', branch, content: b64('# ' + full.split('/')[1] + '\n') });
    return ref(branch);
  }
  log(`Creating branch ${branch}…`);
  await gh(token, 'POST', `/repos/${full}/git/refs`, { ref: `refs/heads/${branch}`, sha: defaultSha });
  return defaultSha;
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return out;
}

// Commits `files` to `branch` as one commit. Returns { commit, unchanged }.
export async function pushFiles(token, full, branch, defaultBranch, files, message, keepExisting, onProgress) {
  const headSha = await branchHead(token, full, branch, defaultBranch);
  const head = await gh(token, 'GET', `/repos/${full}/git/commits/${headSha}`);
  let done = 0;
  const blobs = await pool(files, 6, async (f) => {
    const blob = await gh(token, 'POST', `/repos/${full}/git/blobs`, { content: f.base64, encoding: 'base64' });
    if (onProgress) onProgress(++done, files.length);
    return blob.sha;
  });
  const tree = await gh(token, 'POST', `/repos/${full}/git/trees`, {
    ...(keepExisting ? { base_tree: head.tree.sha } : {}),
    tree: files.map((f, i) => ({ path: f.path, mode: f.unix && (f.unix & 0o111) ? '100755' : '100644', type: 'blob', sha: blobs[i] })),
  });
  if (tree.sha === head.tree.sha) return { commit: null, unchanged: true };
  const commit = await gh(token, 'POST', `/repos/${full}/git/commits`, { message, tree: tree.sha, parents: [headSha] });
  await gh(token, 'PATCH', `/repos/${full}/git/refs/heads/${encodeURIComponent(branch)}`, { sha: commit.sha });
  return { commit: { ...commit, html_url: commit.html_url || `https://github.com/${full}/commit/${commit.sha}` }, unchanged: false };
}
