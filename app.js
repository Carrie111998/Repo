// CodeLift: export a Base44 app's source and commit it to GitHub, all in the browser.
'use strict';

const BASE44 = 'https://app.base44.com';
const GITHUB = 'https://api.github.com';
const STORE_KEY = 'codelift.tokens';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- log ----------
function log(msg, kind) {
  const li = document.createElement('li');
  li.textContent = msg;
  if (kind) li.className = kind;
  $('log').appendChild(li);
  return li;
}
function linkLog(text, href) {
  const li = log(text + ' ', 'ok');
  const a = document.createElement('a');
  a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = href;
  li.appendChild(a);
}

// ---------- token memory ----------
function loadTokens() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved) {
      $('b44-token').value = saved.b44 || '';
      $('gh-token').value = saved.gh || '';
      $('remember').checked = true;
    }
  } catch (_) { /* storage unavailable */ }
}
function saveTokens() {
  try {
    if ($('remember').checked) {
      localStorage.setItem(STORE_KEY, JSON.stringify({ b44: $('b44-token').value.trim(), gh: $('gh-token').value.trim() }));
    } else {
      localStorage.removeItem(STORE_KEY);
    }
  } catch (_) { /* storage unavailable */ }
}

// ---------- Base44 ----------
async function base44Error(res) {
  let code = res.headers.get('X-Error-Code') || '';
  let message = '';
  try {
    const body = await res.json();
    if (body && body.error) { code = body.error.code || code; message = body.error.message || ''; }
    else if (body && body.detail) { message = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail); }
  } catch (_) { /* not JSON */ }
  const err = new Error(explainBase44(res.status, code, message));
  err.status = res.status; err.code = code;
  err.retryAfter = Number(res.headers.get('Retry-After')) || 0;
  return err;
}
function explainBase44(status, code, message) {
  if (status === 401) return 'Base44 rejected the token. Check that you pasted the whole personal access token.';
  if (status === 403) return "This Base44 token can't reach that app or workspace.";
  if (status === 404) return 'Base44 could not find that app.';
  if (code === 'project_too_large') return 'This app is larger than Base44 allows for export.';
  if (code === 'source_unavailable') return 'Base44 keeps failing to save this app\'s latest code. Try again in an hour.';
  return `Base44 error ${status}${code ? ' (' + code + ')' : ''}${message ? ': ' + message : ''}`;
}

async function listApps(token) {
  const url = `${BASE44}/api/apps?fields=id,name,updated_date&sort=-updated_date&limit=500`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await base44Error(res);
  return res.json();
}

async function exportZip(token, appId) {
  const url = `${BASE44}/api/apps/${encodeURIComponent(appId)}/coding/export-to-zip`;
  for (let attempt = 1; attempt <= 8; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return res.blob();
    const err = await base44Error(res);
    const retryable = (res.status === 409 && err.code === 'source_not_ready') || res.status === 503;
    if (!retryable || attempt === 8) throw err;
    const wait = Math.min(Math.max(err.retryAfter, 3), 30);
    log(`Base44 is still saving the latest code, retrying in ${wait}s…`);
    await sleep(wait * 1000);
  }
}

// ---------- ZIP ----------
// Returns [{path, base64}] with a shared top-level folder removed.
async function readZip(blob) {
  const zip = await JSZip.loadAsync(blob);
  const entries = Object.values(zip.files).filter((f) => !f.dir && !f.name.startsWith('__MACOSX/') && !/(^|\/)\.DS_Store$/.test(f.name));
  if (!entries.length) throw new Error('The exported ZIP is empty.');
  const tops = new Set(entries.map((f) => f.name.split('/')[0]));
  const strip = tops.size === 1 && entries.every((f) => f.name.includes('/')) ? [...tops][0] + '/' : '';
  const files = [];
  for (const f of entries) {
    const path = f.name.slice(strip.length);
    if (!path || path.startsWith('.git/') || path.startsWith('__MACOSX/')) continue;
    files.push({ path, base64: await f.async('base64'), unix: f.unixPermissions });
  }
  return files;
}

// ---------- GitHub ----------
async function gh(token, method, path, body) {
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
    const err = new Error(`GitHub ${method} ${path} failed (${res.status}): ${(data && data.message) || res.statusText}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function ensureRepo(token, repoInput, makePrivate) {
  const me = await gh(token, 'GET', '/user');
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
    const repo = await gh(token, 'POST', '/user/repos', { name, private: makePrivate, auto_init: true, description: 'Exported from Base44 with CodeLift' });
    return { repo, created: true };
  } catch (e) {
    if (e.status === 403) throw new Error("The GitHub token isn't allowed to create repositories. Create the repo on GitHub yourself, or add Administration: Read and write to the token.");
    throw e;
  }
}

// Returns the head commit sha of the branch, initialising empty repos and missing branches.
async function branchHead(token, full, branch, defaultBranch) {
  try {
    const ref = await gh(token, 'GET', `/repos/${full}/git/ref/heads/${encodeURIComponent(branch)}`);
    return ref.object.sha;
  } catch (e) {
    if (e.status !== 404 && e.status !== 409) throw e;
  }
  // Branch missing. Is the repo empty?
  let defaultSha = null;
  try {
    const ref = await gh(token, 'GET', `/repos/${full}/git/ref/heads/${encodeURIComponent(defaultBranch)}`);
    defaultSha = ref.object.sha;
  } catch (e) {
    if (e.status !== 404 && e.status !== 409) throw e;
  }
  if (!defaultSha) {
    // Empty repository: the Git Data API needs one commit first.
    log('Repository is empty, adding a first commit…');
    await gh(token, 'PUT', `/repos/${full}/contents/README.md`, {
      message: 'Initial commit', branch, content: btoa('# ' + full.split('/')[1] + '\n'),
    });
    const ref = await gh(token, 'GET', `/repos/${full}/git/ref/heads/${encodeURIComponent(branch)}`);
    return ref.object.sha;
  }
  log(`Creating branch ${branch}…`);
  await gh(token, 'POST', `/repos/${full}/git/refs`, { ref: `refs/heads/${branch}`, sha: defaultSha });
  return defaultSha;
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return out;
}

async function pushFiles(token, full, branch, defaultBranch, files, message, keepExisting) {
  const headSha = await branchHead(token, full, branch, defaultBranch);
  const head = await gh(token, 'GET', `/repos/${full}/git/commits/${headSha}`);

  const progress = log(`Uploading files: 0 / ${files.length}`);
  let done = 0;
  const blobs = await pool(files, 6, async (f) => {
    const blob = await gh(token, 'POST', `/repos/${full}/git/blobs`, { content: f.base64, encoding: 'base64' });
    progress.textContent = `Uploading files: ${++done} / ${files.length}`;
    return blob.sha;
  });

  const tree = await gh(token, 'POST', `/repos/${full}/git/trees`, {
    ...(keepExisting ? { base_tree: head.tree.sha } : {}),
    tree: files.map((f, i) => ({
      path: f.path,
      mode: f.unix && (f.unix & 0o111) ? '100755' : '100644',
      type: 'blob',
      sha: blobs[i],
    })),
  });
  if (tree.sha === head.tree.sha) return { commit: null, unchanged: true };

  const commit = await gh(token, 'POST', `/repos/${full}/git/commits`, { message, tree: tree.sha, parents: [headSha] });
  await gh(token, 'PATCH', `/repos/${full}/git/refs/heads/${encodeURIComponent(branch)}`, { sha: commit.sha });
  return { commit, unchanged: false };
}

// ---------- UI ----------
let busy = false;
function setBusy(b) {
  busy = b;
  for (const id of ['b44-load', 'run-github', 'run-zip']) $(id).disabled = b;
}

function selectedApp() {
  const sel = $('b44-app');
  const id = sel.value;
  if (!id) throw new Error('Load your Base44 apps and pick one first.');
  return { id, name: sel.options[sel.selectedIndex].dataset.name || id };
}

function slug(s) {
  return (s || 'base44-app').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'base44-app';
}

async function onLoadApps() {
  const token = $('b44-token').value.trim();
  const status = $('b44-status');
  if (!token) { status.textContent = 'Paste your Base44 token first.'; return; }
  setBusy(true);
  status.textContent = 'Loading…';
  try {
    const apps = await listApps(token);
    const sel = $('b44-app');
    sel.innerHTML = '';
    if (!apps.length) {
      sel.innerHTML = '<option value="">No apps in this workspace</option>';
      sel.disabled = true;
    } else {
      for (const app of apps) {
        const opt = document.createElement('option');
        opt.value = app.id;
        opt.dataset.name = app.name || '';
        opt.textContent = app.name || app.id;
        sel.appendChild(opt);
      }
      sel.disabled = false;
      if (!$('gh-repo').value) $('gh-repo').value = slug(apps[0].name);
    }
    status.textContent = `${apps.length} app${apps.length === 1 ? '' : 's'} found.`;
    saveTokens();
  } catch (e) {
    status.textContent = e.message;
  } finally {
    setBusy(false);
  }
}

async function fetchExport() {
  const token = $('b44-token').value.trim();
  if (!token) throw new Error('Paste your Base44 token first.');
  const app = selectedApp();
  log(`Exporting "${app.name}" from Base44…`);
  const blob = await exportZip(token, app.id);
  log(`Got ${(blob.size / 1024).toFixed(0)} KB of source.`);
  return { app, blob };
}

async function run(fn) {
  if (busy) return;
  $('log').innerHTML = '';
  setBusy(true);
  try { await fn(); }
  catch (e) { log(e.message || String(e), 'err'); }
  finally { setBusy(false); }
}

async function onZip() {
  await run(async () => {
    const { app, blob } = await fetchExport();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = slug(app.name) + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    log('ZIP downloaded.', 'ok');
    saveTokens();
  });
}

async function onGitHub() {
  await run(async () => {
    const ghToken = $('gh-token').value.trim();
    const repoInput = $('gh-repo').value.trim();
    const branch = $('gh-branch').value.trim() || 'main';
    if (!ghToken) throw new Error('Paste your GitHub token first.');
    if (!repoInput) throw new Error('Enter a repository name.');

    const { blob } = await fetchExport();
    const files = await readZip(blob);
    log(`${files.length} files in the export.`);

    const { repo } = await ensureRepo(ghToken, repoInput, $('gh-private').checked);
    const message = $('commit-msg').value.trim() || 'Export from Base44';
    const result = await pushFiles(ghToken, repo.full_name, branch, repo.default_branch || 'main', files, message, $('gh-keep').checked);
    saveTokens();
    if (result.unchanged) {
      log(`Nothing changed: ${repo.full_name}@${branch} already matches this export.`, 'ok');
    } else {
      linkLog('Done. Commit:', result.commit.html_url || `https://github.com/${repo.full_name}/commit/${result.commit.sha}`);
    }
  });
}

$('b44-load').addEventListener('click', onLoadApps);
$('run-zip').addEventListener('click', onZip);
$('run-github').addEventListener('click', onGitHub);
$('remember').addEventListener('change', saveTokens);
loadTokens();
