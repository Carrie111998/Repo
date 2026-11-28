#!/usr/bin/env bun
// CodeLift CLI: the same engine as the web app, from a terminal.
// Run with `bun run cli <command>` (or `node cli/codelift.js <command>` on Node 18+).
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import JSZip from 'jszip';
import * as core from '../js/core.js';
import { PLATFORMS } from '../js/core.js';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const dim = c(2), bold = c(1), green = c(32), red = c(31), cyan = c(36);

core.setLogger((msg, kind) => console.log(kind === 'err' ? red('! ' + msg) : dim('· ' + msg)));

const HELP = `${bold('CodeLift')} – copy AI-built apps into your own GitHub repository

${bold('Usage')}
  bun run cli <command> [options]

${bold('Commands')}
  apps                         List your Base44 apps           (needs BASE44_TOKEN)
  export --app <id> [--out f]  Save a Base44 app as a ZIP      (needs BASE44_TOKEN)
  push   --app <id> --repo <r> Export a Base44 app and push    (needs BASE44_TOKEN, GITHUB_TOKEN)
  push   --zip <file> --repo <r> [--builder <name>]
                               Push a ZIP from any builder     (needs GITHUB_TOKEN)
  builders                     How each builder exports its code
  help                         Show this help

${bold('Push options')}
  --repo <name|owner/name>     Target repository, created if missing
  --branch <name>              Branch to commit to (default: main)
  --public                     Create the repo as public (default: private)
  --keep                       Keep files in the repo that aren't in the export
  --message "<text>"           Commit message

${bold('Environment')}
  GITHUB_TOKEN   Fine-grained token: Contents read/write (+ Administration to create repos)
  BASE44_TOKEN   Base44 personal access token (read-only is enough)

${bold('Examples')}
  bun run cli apps
  bun run cli push --app 6820f3a4e7b91d003c45a1f2 --repo my-app
  bun run cli push --zip ~/Downloads/project.zip --builder lovable --repo my-app --message "Weekly backup"
`;

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const [k, inline] = a.slice(2).split('=', 2);
    if (['public', 'keep', 'help'].includes(k)) out[k] = true;
    else out[k] = inline ?? argv[++i];
  }
  return out;
}

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Set ${name} first, e.g.  export ${name}=…`);
  return v.trim();
}

async function cmdApps() {
  const apps = await core.listApps(need('BASE44_TOKEN'));
  if (!apps.length) return console.log('No apps in this workspace.');
  const w = Math.max(...apps.map((a) => a.id.length));
  for (const a of apps) console.log(`${cyan(a.id.padEnd(w))}  ${a.name || '(untitled)'}`);
}

async function base44Zip(appId) {
  if (!appId) throw new Error('Pass --app <id>. Run "bun run cli apps" to see your app IDs.');
  console.log(dim(`· Exporting ${appId} from Base44…`));
  return new Uint8Array(await core.exportZip(need('BASE44_TOKEN'), appId));
}

async function cmdExport(args) {
  const data = await base44Zip(args.app);
  const out = args.out || `${args.app}.zip`;
  await writeFile(out, data);
  console.log(green(`✓ Saved ${(data.length / 1024).toFixed(0)} KB to ${out}`));
}

async function cmdPush(args) {
  const ghToken = need('GITHUB_TOKEN');
  if (!args.repo) throw new Error('Pass --repo <name> (or owner/name).');
  if (!args.app && !args.zip) throw new Error('Pass --app <id> for Base44, or --zip <file> for a ZIP from any builder.');
  let builder = args.app ? 'base44' : (args.builder || '').toLowerCase().replace(/\.new$/, '');
  if (builder && !PLATFORMS[builder]) throw new Error(`Unknown builder "${args.builder}". Try: ${Object.keys(PLATFORMS).join(', ')}`);
  if (builder === 'zite') throw new Error("Zite's export isn't code. Use Zite's Workspace settings → Source control to sync to GitHub.");
  const builderName = builder ? PLATFORMS[builder].name : 'an AI builder';

  const data = args.app ? await base44Zip(args.app) : await readFile(args.zip);
  const files = await core.readZip(JSZip, data);
  console.log(dim(`· ${files.length} files${args.zip ? ` in ${basename(args.zip)}` : ''}.`));

  const { repo } = await core.ensureRepo(ghToken, args.repo, { makePrivate: !args.public, builderName });
  const branch = args.branch || 'main';
  const message = args.message || `Export from ${builder ? builderName : 'ZIP'}`;
  let last = 0;
  const result = await core.pushFiles(ghToken, repo.full_name, branch, repo.default_branch || 'main', files, message, !!args.keep, (n, total) => {
    if (process.stdout.isTTY) process.stdout.write(`\r${dim(`· Uploading files: ${n} / ${total}`)}`);
    else if (n === total || n - last >= 50) { console.log(dim(`· Uploading files: ${n} / ${total}`)); last = n; }
  });
  if (process.stdout.isTTY) process.stdout.write('\n');
  if (result.unchanged) console.log(green(`✓ Nothing changed: ${repo.full_name}@${branch} already matches.`));
  else console.log(green(`✓ Pushed ${files.length} files to ${repo.full_name}@${branch}\n  ${result.commit.html_url}`));
}

function cmdBuilders() {
  const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  for (const [key, p] of Object.entries(PLATFORMS)) {
    console.log(`\n${bold(p.name)} ${dim(`(--builder ${key})`)}  ${cyan(p.method)}`);
    if (p.steps) p.steps.forEach((s, i) => console.log(`  ${i + 1}. ${strip(s)}`));
    console.log(dim(`  ${p.docs}`));
  }
}

const args = parseArgs(process.argv.slice(2));
const cmd = args.help ? 'help' : args._[0] || 'help';
const commands = { apps: cmdApps, export: cmdExport, push: cmdPush, builders: cmdBuilders, help: () => console.log(HELP) };

try {
  if (!commands[cmd]) throw new Error(`Unknown command "${cmd}". Run "bun run cli help".`);
  await commands[cmd](args);
} catch (e) {
  console.error(red(`✗ ${e.message}`));
  process.exit(1);
}
