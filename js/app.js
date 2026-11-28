// CodeLift web app: hash-routed views over the shared core.
import * as core from './core.js';
import { PLATFORMS } from './core.js';
import { GUIDES, CATEGORIES } from './guides.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = $('#view');

// ---------- icons ----------
const ICONS = {
  home: '<path d="M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  upload: '<path d="M12 16V4m0 0-5 5m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  repo: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
};
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const mark = (key) => {
  const p = PLATFORMS[key];
  return `<span class="mark" style="background:${p.color}" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`;
};

// ---------- storage ----------
const store = {
  get(key, fallback) { try { const v = localStorage.getItem('codelift.' + key); return v == null ? fallback : JSON.parse(v); } catch (_) { return fallback; } },
  set(key, value) { try { localStorage.setItem('codelift.' + key, JSON.stringify(value)); } catch (_) { /* storage unavailable */ } },
  del(key) { try { localStorage.removeItem('codelift.' + key); } catch (_) { /* storage unavailable */ } },
};
const defaults = { branch: 'main', private: true, template: 'Export from {builder}', remember: false };
const settings = { ...defaults, ...store.get('settings', {}) };
const saveSettings = () => store.set('settings', settings);

// Tokens live in sessionStorage (forgotten when the tab closes) unless "remember" is on.
const tokens = { github: '', base44: '' };
function loadTokens() {
  try {
    const raw = settings.remember ? localStorage.getItem('codelift.tokens') : sessionStorage.getItem('codelift.tokens');
    Object.assign(tokens, JSON.parse(raw || '{}'));
  } catch (_) { /* storage unavailable */ }
}
function saveTokens() {
  try {
    const raw = JSON.stringify(tokens);
    if (settings.remember) { localStorage.setItem('codelift.tokens', raw); sessionStorage.removeItem('codelift.tokens'); }
    else { sessionStorage.setItem('codelift.tokens', raw); localStorage.removeItem('codelift.tokens'); }
  } catch (_) { /* storage unavailable */ }
}
loadTokens();
const profile = store.get('profile', { github: null, base44: null }); // display info only, no secrets
const saveProfile = () => store.set('profile', profile);
const history = store.get('history', []);
const saveHistory = () => store.set('history', history.slice(0, 200));

// ---------- theme ----------
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  store.set('theme', t);
  try { localStorage.setItem('codelift.theme', t); } catch (_) { /* storage unavailable */ }
  $('#theme-btn').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t === 'light' ? 'sun' : t === 'dark' ? 'moon' : 'auto']}</svg>`;
  $('#theme-btn').title = `Theme: ${t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'Match device'}`;
}
let theme = 'system';
try { theme = localStorage.getItem('codelift.theme') || 'system'; } catch (_) { /* storage unavailable */ }
applyTheme(theme);
$('#theme-btn').addEventListener('click', () => {
  theme = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
  applyTheme(theme);
  if (location.hash.startsWith('#/settings')) route();
});

// ---------- navigation ----------
const NAV = [['#/', 'Dashboard', 'home'], ['#/export', 'Export', 'upload'], ['#/repos', 'Repos', 'repo'], ['#/guides', 'Guides', 'book'], ['#/settings', 'Settings', 'gear']];
$('.sidenav').innerHTML = NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('');
$('.bottomnav').innerHTML = NAV.map(([h, l, i]) => `<a href="${h}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[i]}</svg>${l}</a>`).join('');

function route() {
  const hash = location.hash || '#/';
  const [, page = '', sub = ''] = hash.split('/');
  const top = '#/' + page;
  for (const a of $$('.sidenav a, .bottomnav a')) {
    if (a.getAttribute('href') === top) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const views = { '': dashboard, export: exportView, repos: reposView, guides: guidesView, settings: settingsView };
  (views[page] || dashboard)(decodeURIComponent(sub));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

const timeAgo = (iso) => {
  const s = Math.round((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

function historyList(items) {
  if (!items.length) return '<p class="empty">No exports yet. Your pushes will show up here.</p>';
  return `<ul class="list">${items.map((h) => `
    <li>${mark(PLATFORMS[h.platform] ? h.platform : 'base44')}
      <div class="grow"><div class="title">${esc(h.app)} → ${esc(h.repo)}</div>
      <div class="sub">${timeAgo(h.at)} · ${esc(h.branch)} · ${h.files} files${h.unchanged ? ' · no changes' : ''}</div></div>
      ${h.url ? `<a class="btn small" href="${esc(h.url)}" target="_blank" rel="noopener">View</a>` : '<span class="pill">Same</span>'}
    </li>`).join('')}</ul>`;
}

// ---------- Dashboard ----------
function dashboard() {
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const who = profile.github ? `, ${esc(profile.github.name || profile.github.login)}` : '';
  const files = history.reduce((n, h) => n + (h.files || 0), 0);
  const repos = new Set(history.map((h) => h.repo)).size;
  const gh = tokens.github && profile.github, b44 = tokens.base44 && profile.base44;
  view.innerHTML = `
    <p class="eyebrow">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <h1>${greet}${who}.</h1>
    <p class="lede">Copy your AI-built apps into GitHub, where you own them.</p>
    <div class="card hero">
      <h2>Export an app</h2>
      <p>Base44, Lovable, bolt.new, Rocket.new, Floot or Framer, straight into your own repository.</p>
      <a class="btn" href="#/export">${icon('upload')} New export</a>
    </div>
    <div class="grid3">
      <div class="stat"><b>${history.length}</b><span>Exports</span></div>
      <div class="stat"><b>${files}</b><span>Files pushed</span></div>
      <div class="stat"><b>${repos}</b><span>Repositories</span></div>
    </div>
    <div class="section-title"><h2>Connections</h2><a href="#/settings/connections" class="small">Manage</a></div>
    <div class="card status-list">
      <a href="#/settings/connections">${icon('github')}<span>GitHub${gh ? ` · @${esc(profile.github.login)}` : ''}</span>${gh ? '<span class="pill ok">Connected</span>' : '<span class="pill warn">Needed</span>'}</a>
      <a href="#/settings/connections">${mark('base44')}<span>Base44${b44 ? ` · ${profile.base44.apps} apps` : ''}</span>${b44 ? '<span class="pill ok">Connected</span>' : '<span class="pill">Not connected</span>'}</a>
      <a href="#/export">${icon('upload')}<span>Lovable, bolt.new, Rocket.new, Floot, Framer</span><span class="pill accent">Upload ZIP</span></a>
    </div>
    <div class="section-title"><h2>Recent exports</h2>${history.length ? '<a href="#/repos/history" class="small">See all</a>' : ''}</div>
    <div class="card">${historyList(history.slice(0, 5))}</div>
    <div class="card trust">${icon('shield')}<div>Runs entirely in your browser. CodeLift never asks for builder passwords or login cookies, and loads no ads or trackers.</div></div>`;
}

// ---------- Export ----------
let platform = store.get('platform', 'base44');
if (!PLATFORMS[platform]) platform = 'base44';
let busy = false;

function exportView() {
  view.innerHTML = `
    <p class="eyebrow">Export</p>
    <h1>Export an app</h1>
    <p class="lede">Pick where it's built, then where it should go.</p>
    <section class="card">
      <h2>1 · Where is your app built?</h2>
      <div class="platforms" role="radiogroup" aria-label="App builder">${Object.entries(PLATFORMS).map(([k, p]) =>
        `<button type="button" role="radio" data-key="${k}">${mark(k)}${esc(p.name)}</button>`).join('')}</div>
      <div id="src" style="margin-top:14px"></div>
    </section>
    <section class="card" id="dest">
      <h2>2 · Where should it go?</h2>
      <div id="gh-state"></div>
      <div class="grid2">
        <div><label for="gh-repo">Repository</label><input id="gh-repo" type="text" spellcheck="false" autocapitalize="off" placeholder="my-app or owner/my-app"></div>
        <div><label for="gh-branch">Branch</label><input id="gh-branch" type="text" spellcheck="false" autocapitalize="off" value="${esc(settings.branch)}"></div>
      </div>
      <label for="commit-msg">Commit message</label>
      <input id="commit-msg" type="text">
      <label class="check"><input id="gh-private" type="checkbox" ${settings.private ? 'checked' : ''}> Make it private if it has to be created</label>
      <label class="check"><input id="gh-keep" type="checkbox"> Keep files already in the repo that aren't in the export</label>
      <div class="row">
        <button id="run-github" type="button" class="btn primary">${icon('github')} Push to GitHub</button>
        <button id="run-zip" type="button" class="btn">Download ZIP only</button>
      </div>
      <ol class="log" id="log" aria-live="polite"></ol>
    </section>`;
  for (const btn of $$('.platforms button')) btn.addEventListener('click', () => selectPlatform(btn.dataset.key));
  $('#commit-msg').addEventListener('input', (e) => { e.target.dataset.edited = '1'; });
  $('#run-github').addEventListener('click', onPush);
  $('#run-zip').addEventListener('click', onZipOnly);
  $('#gh-state').innerHTML = tokens.github
    ? `<p class="hint">Pushing as <b>@${esc(profile.github ? profile.github.login : 'you')}</b>. <a href="#/settings/connections">Change</a></p>`
    : '<div class="callout warn">Connect GitHub first in <a href="#/settings/connections">Settings → GitHub &amp; builders</a>.</div>';
  selectPlatform(platform);
}

function selectPlatform(key) {
  platform = key; store.set('platform', key);
  const p = PLATFORMS[key];
  for (const btn of $$('.platforms button')) btn.setAttribute('aria-checked', String(btn.dataset.key === key));
  const src = $('#src');
  if (p.mode === 'api') {
    src.innerHTML = tokens.base44
      ? `<label for="b44-app">App</label><select id="b44-app"><option value="">Loading your apps…</option></select><p class="hint small" style="margin-top:6px">From your Base44 token. <a href="#/settings/connections">Change</a></p>`
      : '<div class="callout warn">Connect Base44 with a read-only token in <a href="#/settings/connections">Settings → GitHub &amp; builders</a>.</div>';
    if (tokens.base44) loadAppsInto($('#b44-app'));
  } else {
    src.innerHTML = `<div class="guide">
        <p class="hint">${p.mode === 'upload' ? `Get your code from ${esc(p.name)}:` : `${esc(p.name)} works differently:`}</p>
        <ol>${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        ${p.tip ? `<p class="tip">${p.tip}</p>` : ''}
        <p class="tip"><a href="${p.docs}" target="_blank" rel="noopener">${esc(p.name)}'s instructions</a></p>
      </div>
      ${p.mode === 'upload' ? '<label for="zip-file">Your project ZIP</label><input id="zip-file" type="file" accept=".zip,application/zip"><p class="hint small" id="zip-status" style="margin-top:6px"></p>' : ''}`;
    const input = $('#zip-file');
    if (input) input.addEventListener('change', () => {
      const f = input.files[0];
      $('#zip-status').textContent = f ? `${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB` : '';
      if (f && !$('#gh-repo').value) $('#gh-repo').value = core.slug(f.name.replace(/\.zip$/i, ''));
    });
  }
  $('#dest').hidden = p.mode === 'guide';
  $('#run-zip').hidden = p.mode !== 'api';
  const msg = $('#commit-msg');
  if (!msg.dataset.edited) msg.value = settings.template.replace('{builder}', p.name);
}

async function loadAppsInto(sel) {
  try {
    const apps = await core.listApps(tokens.base44);
    if (!sel.isConnected) return;
    sel.innerHTML = apps.length
      ? apps.map((a) => `<option value="${esc(a.id)}" data-name="${esc(a.name || '')}">${esc(a.name || a.id)}</option>`).join('')
      : '<option value="">No apps in this workspace</option>';
    const fill = () => { const o = sel.options[sel.selectedIndex]; if (o && o.value && !$('#gh-repo').dataset.edited) $('#gh-repo').value = core.slug(o.dataset.name); };
    sel.addEventListener('change', fill);
    $('#gh-repo').addEventListener('input', (e) => { e.target.dataset.edited = '1'; }, { once: true });
    if (!$('#gh-repo').value) fill();
  } catch (e) {
    if (sel.isConnected) sel.outerHTML = `<div class="callout warn">${esc(e.message)} <a href="#/settings/connections">Check your token</a></div>`;
  }
}

function log(msg, kind) {
  const li = document.createElement('li');
  li.textContent = msg;
  if (kind) li.className = kind;
  $('#log').appendChild(li);
  return li;
}
core.setLogger((m, k) => { if ($('#log')) log(m, k); });

function setBusy(b) {
  busy = b;
  for (const el of $$('#run-github, #run-zip')) el.disabled = b;
}

async function getSource() {
  const p = PLATFORMS[platform];
  if (p.mode === 'upload') {
    const f = $('#zip-file') && $('#zip-file').files[0];
    if (!f) throw new Error(`Choose the ZIP you downloaded from ${p.name} first.`);
    log(`Reading ${f.name} (${(f.size / 1024).toFixed(0)} KB)…`);
    return { app: f.name.replace(/\.zip$/i, ''), data: f };
  }
  if (!tokens.base44) throw new Error('Connect Base44 in Settings first.');
  const sel = $('#b44-app');
  if (!sel || !sel.value) throw new Error('Pick a Base44 app first.');
  const name = sel.options[sel.selectedIndex].dataset.name || sel.value;
  log(`Exporting "${name}" from Base44…`);
  const data = await core.exportZip(tokens.base44, sel.value);
  log(`Got ${(data.byteLength / 1024).toFixed(0)} KB of source.`);
  return { app: name, data };
}

async function run(fn) {
  if (busy) return;
  $('#log').innerHTML = '';
  setBusy(true);
  try { await fn(); } catch (e) { log(e.message || String(e), 'err'); } finally { setBusy(false); }
}

function onZipOnly() {
  run(async () => {
    const { app, data } = await getSource();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/zip' }));
    a.download = core.slug(app) + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    log('ZIP downloaded.', 'ok');
  });
}

function onPush() {
  run(async () => {
    if (!tokens.github) throw new Error('Connect GitHub in Settings first.');
    const repoInput = $('#gh-repo').value.trim();
    if (!repoInput) throw new Error('Enter a repository name.');
    const branch = $('#gh-branch').value.trim() || 'main';
    const p = PLATFORMS[platform];
    const { app, data } = await getSource();
    const files = await core.readZip(window.JSZip, data);
    log(`${files.length} files in the export.`);
    const { repo } = await core.ensureRepo(tokens.github, repoInput, { makePrivate: $('#gh-private').checked, builderName: p.name });
    const progress = log(`Uploading files: 0 / ${files.length}`);
    const message = $('#commit-msg').value.trim() || `Export from ${p.name}`;
    const result = await core.pushFiles(tokens.github, repo.full_name, branch, repo.default_branch || 'main', files, message,
      $('#gh-keep').checked, (n, total) => { progress.textContent = `Uploading files: ${n} / ${total}`; });
    history.unshift({ at: new Date().toISOString(), platform, app, repo: repo.full_name, branch, files: files.length,
      url: result.commit ? result.commit.html_url : '', unchanged: result.unchanged });
    saveHistory();
    if (result.unchanged) { log(`Nothing changed: ${repo.full_name}@${branch} already matches this export.`, 'ok'); return; }
    const li = log('Done. ', 'ok');
    const a = document.createElement('a');
    a.href = result.commit.html_url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'View the commit on GitHub';
    li.appendChild(a);
  });
}

// ---------- Repos ----------
function reposView(sub) {
  const tab = sub === 'history' ? 'history' : 'repos';
  view.innerHTML = `
    <p class="eyebrow">Repositories</p>
    <h1>Your code on GitHub</h1>
    <p class="lede">Repositories you can push to, and everything you've exported.</p>
    <nav class="tabs"><a href="#/repos" ${tab === 'repos' ? 'aria-current="page"' : ''}>Repositories</a><a href="#/repos/history" ${tab === 'history' ? 'aria-current="page"' : ''}>Push history</a></nav>
    <div class="card" id="repo-body"></div>`;
  const body = $('#repo-body');
  if (tab === 'history') {
    body.innerHTML = historyList(history) + (history.length ? '<div class="row"><button class="btn danger" id="clear-hist" type="button">Clear history</button></div>' : '');
    const c = $('#clear-hist');
    if (c) c.addEventListener('click', () => { if (confirm('Clear your export history on this device?')) { history.length = 0; saveHistory(); route(); } });
    return;
  }
  if (!tokens.github) { body.innerHTML = '<p class="empty">Connect GitHub in <a href="#/settings/connections">Settings</a> to see your repositories.</p>'; return; }
  body.innerHTML = '<input type="search" id="repo-q" placeholder="Search repositories" aria-label="Search repositories"><ul class="list" id="repo-list" style="margin-top:10px"><li class="muted">Loading…</li></ul>';
  core.listRepos(tokens.github).then((repos) => {
    const draw = () => {
      const q = $('#repo-q').value.trim().toLowerCase();
      const rows = repos.filter((r) => !q || r.full_name.toLowerCase().includes(q));
      $('#repo-list').innerHTML = rows.length ? rows.map((r) => `
        <li><div class="grow"><div class="title">${esc(r.full_name)}</div>
          <div class="sub">${r.private ? 'Private' : 'Public'} · updated ${timeAgo(r.pushed_at || r.updated_at)}</div></div>
          ${(r.description || '').includes('with CodeLift') ? '<span class="pill accent">CodeLift</span>' : ''}
          <a class="btn small" href="${esc(r.html_url)}" target="_blank" rel="noopener">Open</a></li>`).join('')
        : '<li class="empty">No repositories match.</li>';
    };
    $('#repo-q').addEventListener('input', draw);
    draw();
  }).catch((e) => { if ($('#repo-list')) $('#repo-list').innerHTML = `<li class="err">${esc(e.message)}</li>`; });
}

// ---------- Guides ----------
let guideFilter = { q: '', cat: '' };
function guidesView(slug) {
  if (slug) return articleView(slug);
  const used = [...new Set(GUIDES.map((g) => g.category))];
  view.innerHTML = `
    <p class="eyebrow">Guides</p>
    <h1>Get your code out of every builder</h1>
    <p class="lede">Step-by-step guides that use each builder's official route. No passwords, no cookies.</p>
    <input type="search" id="g-q" placeholder="Search guides" aria-label="Search guides" value="${esc(guideFilter.q)}">
    <div class="chips" role="group" aria-label="Filter by topic">
      <button type="button" data-cat="" aria-pressed="${!guideFilter.cat}">All</button>
      ${used.map((c) => `<button type="button" data-cat="${c}" aria-pressed="${guideFilter.cat === c}">${esc(CATEGORIES[c])}</button>`).join('')}
    </div>
    <div id="g-list"></div>`;
  const draw = () => {
    const q = guideFilter.q.toLowerCase();
    const rows = GUIDES.filter((g) => (!guideFilter.cat || g.category === guideFilter.cat)
      && (!q || (g.title + ' ' + g.summary.replace(/<[^>]+>/g, '')).toLowerCase().includes(q)));
    $('#g-list').innerHTML = rows.length ? rows.map(guideCard).join('') : '<p class="empty">No guides match.</p>';
  };
  $('#g-q').addEventListener('input', (e) => { guideFilter.q = e.target.value; draw(); });
  for (const b of $$('.chips button')) b.addEventListener('click', () => {
    guideFilter.cat = b.dataset.cat;
    for (const x of $$('.chips button')) x.setAttribute('aria-pressed', String(x === b));
    draw();
  });
  draw();
}
const guideCard = (g) => `<a class="card guide-card" href="#/guides/${g.slug}">
  <div class="meta"><span class="pill accent">${esc(CATEGORIES[g.category])}</span><span class="pill">${g.level}</span><span class="pill">${g.minutes} min read</span></div>
  <h3>${esc(g.title)}</h3><p>${g.summary.replace(/<[^>]+>/g, '')}</p></a>`;

function articleView(slug) {
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) { view.innerHTML = '<h1>Guide not found</h1><p><a href="#/guides">Back to guides</a></p>'; return; }
  const related = GUIDES.filter((x) => x.slug !== g.slug && (x.category === g.category || x.category === 'security' || x.category === 'github')).slice(0, 3);
  view.innerHTML = `
    <article class="article">
      <div class="crumbs"><a href="#/guides">Guides</a> › ${esc(CATEGORIES[g.category])}</div>
      <div class="guide-card"><div class="meta"><span class="pill accent">${esc(CATEGORIES[g.category])}</span><span class="pill">${g.level}</span><span class="pill">${g.minutes} min read</span><span class="pill">Updated ${g.updated}</span></div></div>
      <h1>${esc(g.title)}</h1>
      <div class="answer"><b>Short answer</b>${g.summary}</div>
      ${g.sections.map((s) => `
        <h2>${esc(s.h)}</h2>
        ${(s.p || []).map((t) => `<p>${t}</p>`).join('')}
        ${s.code ? `<pre><code>${esc(s.code)}</code></pre>` : ''}
        ${s.steps ? `<ol class="steps">${s.steps.map((t) => `<li>${t}</li>`).join('')}</ol>` : ''}
        ${s.tip ? `<div class="callout tip"><b>Tip:</b> ${s.tip}</div>` : ''}
        ${s.warn ? `<div class="callout warn"><ul>${s.warn.map((t) => `<li>${t}</li>`).join('')}</ul></div>` : ''}`).join('')}
      ${g.faq.length ? `<h2>Questions</h2><div class="faq">${g.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>` : ''}
      <div class="card hero" style="margin-top:22px"><h2>Ready to export?</h2><p>It takes about a minute.</p><a class="btn" href="#/export">${icon('upload')} Start an export</a></div>
      ${related.length ? `<h2>Related guides</h2>${related.map(guideCard).join('')}` : ''}
    </article>`;
}

// ---------- Settings ----------
function settingsView(sub) {
  const tab = sub === 'connections' ? 'connections' : 'general';
  view.innerHTML = `
    <p class="eyebrow">Settings</p>
    <h1>Settings &amp; connections</h1>
    <p class="lede">Everything is saved in this browser only. Nothing is sent to a CodeLift server.</p>
    <nav class="tabs"><a href="#/settings" ${tab === 'general' ? 'aria-current="page"' : ''}>General &amp; theme</a><a href="#/settings/connections" ${tab === 'connections' ? 'aria-current="page"' : ''}>GitHub &amp; builders</a></nav>
    <div id="set-body"></div>`;
  if (tab === 'general') generalSettings(); else connectionSettings();
}

function generalSettings() {
  $('#set-body').innerHTML = `
    <section class="card">
      <h2>Theme</h2>
      <div class="tabs" role="radiogroup" aria-label="Theme">${[['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) =>
        `<a href="#/settings" role="radio" data-theme-opt="${k}" ${theme === k ? 'aria-current="page" aria-checked="true"' : 'aria-checked="false"'}>${l}</a>`).join('')}</div>
    </section>
    <section class="card">
      <h2>Export defaults</h2>
      <label for="s-branch">Default branch</label><input id="s-branch" type="text" value="${esc(settings.branch)}" spellcheck="false" autocapitalize="off">
      <label for="s-template">Commit message</label><input id="s-template" type="text" value="${esc(settings.template)}">
      <p class="hint small" style="margin-top:6px"><code>{builder}</code> becomes the builder's name.</p>
      <label class="check"><input id="s-private" type="checkbox" ${settings.private ? 'checked' : ''}> Create new repositories as private</label>
    </section>
    <section class="card">
      <h2>Privacy</h2>
      <label class="check"><input id="s-remember" type="checkbox" ${settings.remember ? 'checked' : ''}> Remember my tokens on this device</label>
      <p class="hint small">Off: tokens are forgotten when you close this tab. On: they stay in this browser, unencrypted, until you disconnect. Only turn this on for your own device.</p>
    </section>
    <section class="card">
      <h2>Danger zone</h2>
      <p class="hint">Removes your tokens, connections, history and settings from this browser. Your GitHub repositories aren't touched.</p>
      <button class="btn danger" id="s-wipe" type="button">Forget everything</button>
    </section>`;
  for (const a of $$('[data-theme-opt]')) a.addEventListener('click', (e) => { e.preventDefault(); theme = a.dataset.themeOpt; applyTheme(theme); generalSettings(); });
  $('#s-branch').addEventListener('change', (e) => { settings.branch = e.target.value.trim() || 'main'; saveSettings(); });
  $('#s-template').addEventListener('change', (e) => { settings.template = e.target.value.trim() || defaults.template; saveSettings(); });
  $('#s-private').addEventListener('change', (e) => { settings.private = e.target.checked; saveSettings(); });
  $('#s-remember').addEventListener('change', (e) => { settings.remember = e.target.checked; saveSettings(); saveTokens(); });
  $('#s-wipe').addEventListener('click', () => {
    if (!confirm('Forget all CodeLift tokens, history and settings in this browser?')) return;
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('codelift.')) localStorage.removeItem(k); sessionStorage.removeItem('codelift.tokens'); } catch (_) { /* storage unavailable */ }
    location.hash = '#/'; location.reload();
  });
}

function secretInput(id, placeholder) {
  return `<div class="secret"><input id="${id}" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="${placeholder}"><button type="button" data-reveal="${id}" aria-label="Show or hide">${icon('eye')}</button></div>`;
}

function connectionSettings() {
  const ghOn = tokens.github && profile.github, b44On = tokens.base44 && profile.base44;
  $('#set-body').innerHTML = `
    <section class="card">
      <div class="conn-head"><span class="mark" style="background:#24292f">${icon('github')}</span>
        <div><h3>GitHub ${ghOn ? '<span class="pill ok">Connected</span>' : '<span class="pill warn">Needed</span>'}</h3><p>Where your code is pushed</p></div></div>
      ${ghOn ? `
        <div class="account"><img src="${esc(profile.github.avatar)}" alt=""><div class="grow"><b>@${esc(profile.github.login)}</b><span class="small muted">Token verified</span></div></div>
        <div class="row"><button class="btn" id="gh-verify" type="button">Verify again</button><button class="btn danger" id="gh-off" type="button">Disconnect</button></div>`
      : `
        <label for="gh-token">Fine-grained personal access token</label>${secretInput('gh-token', 'github_pat_…')}
        <p class="hint small" style="margin-top:6px">Needs <b>Contents: Read and write</b>, plus <b>Administration: Read and write</b> to create repos. <a href="#/guides/github-token">How to create one</a></p>
        <button class="btn primary block" id="gh-on" type="button">Connect GitHub</button>`}
      <p class="small" id="gh-msg" role="status"></p>
    </section>

    <section class="card">
      <div class="conn-head">${mark('base44')}<div><h3>Base44 ${b44On ? '<span class="pill ok">Connected</span>' : '<span class="pill">Not connected</span>'}</h3><p>Official export API · read-only token</p></div></div>
      ${b44On ? `
        <div class="account"><span class="mark" style="background:${PLATFORMS.base44.color};width:40px;height:40px;border-radius:10px">B</span><div class="grow"><b>${profile.base44.apps} apps</b><span class="small muted">Read-only access</span></div></div>
        <div class="row"><button class="btn" id="b44-verify" type="button">Verify again</button><button class="btn danger" id="b44-off" type="button">Disconnect</button></div>`
      : `
        <ol class="small" style="padding-left:20px;margin:12px 0 0">
          <li>In Base44, click your workspace name at the bottom left.</li>
          <li>Open <b>Settings → Secrets → Personal access tokens</b>.</li>
          <li><b>Create access token</b>, choose <b>Read-only</b>, and copy it.</li>
        </ol>
        <label for="b44-token">Base44 personal access token</label>${secretInput('b44-token', 'Paste read-only token')}
        <button class="btn primary block" id="b44-on" type="button" style="margin-top:10px">Connect Base44</button>`}
      <p class="small" id="b44-msg" role="status"></p>
    </section>

    ${Object.entries(PLATFORMS).filter(([, p]) => p.mode !== 'api').map(([k, p]) => `
    <section class="card">
      <div class="conn-head">${mark(k)}<div><h3>${esc(p.name)} <span class="pill ${p.mode === 'upload' ? 'accent' : ''}">${p.mode === 'upload' ? 'No sign-in needed' : 'Uses its own sync'}</span></h3><p>${esc(p.method)}</p></div></div>
      <details class="how"><summary>How it works</summary><div class="guide"><ol>${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol>${p.tip ? `<p class="tip">${p.tip}</p>` : ''}<p class="tip"><a href="${p.docs}" target="_blank" rel="noopener">${esc(p.name)}'s instructions</a></p></div></details>
    </section>`).join('')}

    <div class="card trust">${icon('shield')}<div>CodeLift never asks for your builder passwords or login cookies. Those give full control of your account. <a href="#/guides/never-share-cookies">Why that matters</a></div></div>`;

  for (const b of $$('[data-reveal]')) b.addEventListener('click', () => { const i = $('#' + b.dataset.reveal); i.type = i.type === 'password' ? 'text' : 'password'; });
  const msg = (id, text, ok) => { const el = $(id); el.textContent = text; el.style.color = ok ? 'var(--ok)' : 'var(--err)'; };

  const connectGitHub = async (token, btn) => {
    btn.disabled = true; msg('#gh-msg', 'Checking…', true);
    try {
      const me = await core.githubUser(token);
      tokens.github = token; saveTokens();
      profile.github = { login: me.login, name: me.name || '', avatar: me.avatar_url }; saveProfile();
      connectionSettings(); msg('#gh-msg', `Connected as @${me.login}.`, true);
    } catch (e) { btn.disabled = false; msg('#gh-msg', e.message, false); }
  };
  const connectBase44 = async (token, btn) => {
    btn.disabled = true; msg('#b44-msg', 'Checking…', true);
    try {
      const apps = await core.listApps(token);
      tokens.base44 = token; saveTokens();
      profile.base44 = { apps: apps.length }; saveProfile();
      connectionSettings(); msg('#b44-msg', `Connected. ${apps.length} app${apps.length === 1 ? '' : 's'} found.`, true);
    } catch (e) { btn.disabled = false; msg('#b44-msg', e.message, false); }
  };
  const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
  on('#gh-on', (e) => { const t = $('#gh-token').value.trim(); if (t) connectGitHub(t, e.currentTarget); else msg('#gh-msg', 'Paste your GitHub token first.', false); });
  on('#gh-verify', (e) => connectGitHub(tokens.github, e.currentTarget));
  on('#gh-off', () => { tokens.github = ''; saveTokens(); profile.github = null; saveProfile(); connectionSettings(); });
  on('#b44-on', (e) => { const t = $('#b44-token').value.trim(); if (t) connectBase44(t, e.currentTarget); else msg('#b44-msg', 'Paste your Base44 token first.', false); });
  on('#b44-verify', (e) => connectBase44(tokens.base44, e.currentTarget));
  on('#b44-off', () => { tokens.base44 = ''; saveTokens(); profile.base44 = null; saveProfile(); connectionSettings(); });
}

route();
