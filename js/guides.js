// CodeLift guides. Each article: slug, title, category, level, minutes, updated,
// summary (the short answer), sections [{h, p[], steps[], tip, warn[]}], faq [[q, a]].
// Content is HTML from this file only (never from users or APIs).

export const CATEGORIES = {
  base44: 'Base44', lovable: 'Lovable', bolt: 'bolt.new', rocket: 'Rocket.new', floot: 'Floot', zite: 'Zite', framer: 'Framer',
  github: 'GitHub', security: 'Security', cli: 'CLI', troubleshooting: 'Troubleshooting',
};

const UPDATED = '2026-11-28';

export const GUIDES = [
  {
    slug: 'export-base44-to-github', title: 'Export a Base44 app to GitHub', category: 'base44', level: 'Beginner', minutes: 4, updated: UPDATED,
    summary: 'Create a <b>read-only personal access token</b> in Base44, connect it in CodeLift, pick your app and push. CodeLift uses Base44\'s official export API, so you never share your password.',
    sections: [
      { h: 'What you need', p: ['A Base44 account with the app you want to copy, and a GitHub account. Base44\'s export covers your app\'s <b>source code</b>. Its data, secrets and users stay in Base44.'] },
      { h: 'Step by step', steps: [
        'In Base44, click your workspace name at the bottom left, then <b>Settings → Secrets → Personal access tokens → Create access token</b>.',
        'Give it a name like "CodeLift", choose <b>Read-only</b>, and copy the token. It\'s shown only once.',
        'In CodeLift, open <b>Settings → GitHub &amp; builders</b>, paste it into the Base44 card and tap <b>Connect</b>.',
        'Connect GitHub in the same screen (see <a href="#/guides/github-token">Create a GitHub token</a>).',
        'Go to <b>Export</b>, choose Base44, pick your app, enter a repository name and tap <b>Push to GitHub</b>.',
      ], tip: 'Run the export again whenever you change your app. CodeLift only makes a new commit if the code actually changed.' },
      { h: 'If something goes wrong', warn: [
        '<b>"Base44 rejected the token"</b>: the token was cut off when copying, or it was deleted. Create a new one.',
        '<b>"still saving the latest code"</b>: Base44 is finishing a save. CodeLift waits and retries on its own.',
        '<b>"larger than Base44 allows"</b>: the project is over Base44\'s export size limit.',
      ] },
    ],
    faq: [
      ['Does a read-only token let CodeLift change my app?', 'No. Read-only tokens can read and export but can\'t change anything. You can delete the token in Base44 at any time.'],
      ['Is my data exported too?', 'No, only the code. Export each table as CSV from Base44 if you want a data backup.'],
    ],
  },
  {
    slug: 'github-token', title: 'Create a GitHub token for CodeLift', category: 'github', level: 'Beginner', minutes: 3, updated: UPDATED,
    summary: 'Create a <b>fine-grained token</b> with <b>Contents: Read and write</b>. Add <b>Administration: Read and write</b> if you want CodeLift to create new repositories for you.',
    sections: [
      { h: 'Step by step', steps: [
        'Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a>.',
        'Name it "CodeLift" and pick an expiry date (90 days is a good default).',
        'Under <b>Repository access</b>, choose <b>All repositories</b>, or only the repos you\'ll export into.',
        'Under <b>Permissions → Repository permissions</b>, set <b>Contents</b> to <b>Read and write</b>. For new repos, also set <b>Administration</b> to <b>Read and write</b>.',
        'Click <b>Generate token</b>, copy it, and paste it into the GitHub card in CodeLift\'s Settings.',
      ], tip: 'Tokens limited to "Only select repositories" can\'t create new repos. Create the repo on GitHub first, then add it to the token.' },
    ],
    faq: [
      ['Where is the token stored?', 'In this browser only. By default it\'s forgotten when you close the tab. Turn on "Remember tokens on this device" in Settings to keep it.'],
      ['How do I revoke it?', 'Delete it at github.com/settings/tokens. CodeLift stops working with it immediately.'],
    ],
  },
  {
    slug: 'export-lovable', title: 'Export a Lovable project to GitHub', category: 'lovable', level: 'Beginner', minutes: 3, updated: UPDATED,
    summary: 'Download the ZIP from Lovable\'s <b>Code</b> editor (<b>Download codebase</b>, paid plans), then upload it in CodeLift. Or use Lovable\'s own GitHub sync, available on every plan.',
    sections: [
      { h: 'Option 1: ZIP through CodeLift', steps: [
        'Open your project in Lovable on a computer and open the <b>Code</b> editor.',
        'Click <b>Download codebase</b> at the bottom of the file list.',
        'In CodeLift, go to <b>Export</b>, choose <b>Lovable</b>, select the ZIP and tap <b>Push to GitHub</b>.',
      ] },
      { h: 'Option 2: Lovable\'s own GitHub sync', p: ['Lovable can keep a GitHub repo in two-way sync with your project. That\'s better for ongoing work; CodeLift is handy for one-off snapshots or copying into a repo you already have.'] },
    ],
    faq: [['Are my API keys included?', 'No. Secrets are never part of the export. Add them again wherever you deploy.']],
  },
  {
    slug: 'export-bolt', title: 'Export a bolt.new project to GitHub', category: 'bolt', level: 'Beginner', minutes: 3, updated: UPDATED,
    summary: 'On a computer, click the <b>project title → Export → Download</b> in bolt.new, then upload the ZIP in CodeLift.',
    sections: [
      { h: 'Step by step', steps: [
        'Open the project in bolt.new on a computer. Downloads aren\'t available on phones.',
        'Click the <b>project title</b> at the top left, then <b>Export → Download</b>.',
        'In CodeLift, choose <b>bolt.new</b> under Export, select the ZIP and push.',
      ], tip: 'bolt.new also has a built-in GitHub integration if you want it to sync directly.' },
    ],
    faq: [['Will node_modules be uploaded?', 'No. CodeLift leaves out installed packages and build caches. They\'re recreated by npm install.']],
  },
  {
    slug: 'export-rocket', title: 'Export a Rocket.new project to GitHub', category: 'rocket', level: 'Beginner', minutes: 3, updated: UPDATED,
    summary: 'In Rocket.new\'s <b>Code view</b>, click <b>Download</b> (Pro plan or above, web browser), then upload the ZIP in CodeLift. Rocket.new can also push to GitHub itself.',
    sections: [
      { h: 'Step by step', steps: [
        'Open your project in Rocket.new in a web browser and switch to <b>Code view</b>.',
        'Click the <b>Download</b> icon at the top right. Large projects can take up to a minute.',
        'In CodeLift, choose <b>Rocket.new</b> under Export, select the ZIP and push.',
      ] },
      { h: 'Rocket.new\'s own GitHub push', p: ['Click the GitHub icon in Rocket.new\'s toolbar to push directly. Two-way sync is available for Next.js projects.'] },
    ],
    faq: [['Can I download on my phone?', 'No. Rocket.new only offers code download in a web browser on a computer.']],
  },
  {
    slug: 'export-floot', title: 'Export a Floot app to GitHub', category: 'floot', level: 'Beginner', minutes: 3, updated: UPDATED,
    summary: 'Floot has no direct GitHub connection. Download the code ZIP from Floot in a web browser, then upload it in CodeLift.',
    sections: [
      { h: 'Step by step', steps: [
        'Open your project in Floot in a web browser. The AI assistant can\'t produce the export for you.',
        'Use Floot\'s code export to download the ZIP. It includes <code>server.ts</code> and a README for running it elsewhere.',
        'In CodeLift, choose <b>Floot</b> under Export, select the ZIP and push.',
      ] },
      { h: 'Your database', p: ['The database is exported separately: open a table, click the cog for <b>Database Settings</b>, then <b>Export → Download Database</b>.'] },
    ],
    faq: [],
  },
  {
    slug: 'zite-github-sync', title: 'Get a Zite app\'s code into GitHub', category: 'zite', level: 'Beginner', minutes: 2, updated: UPDATED,
    summary: 'Zite\'s app export is a JSON file for re-importing into Zite, not runnable code. Use Zite\'s own <b>Source control</b> setting to sync your code to a private GitHub repo.',
    sections: [
      { h: 'Step by step', steps: [
        'In Zite, open <b>Workspace settings → Source control</b>.',
        'Connect a private GitHub repository.',
        'From then on, every change you make in Zite arrives in that repo as a commit.',
      ] },
      { h: 'Why CodeLift doesn\'t upload Zite exports', p: ['There\'s no code in the JSON export to push. Some tools ask for your Zite (Fillout) email and password instead. Don\'t: see <a href="#/guides/never-share-cookies">why</a>.'] },
    ],
    faq: [],
  },
  {
    slug: 'export-framer', title: 'Export a Framer site as code', category: 'framer', level: 'Intermediate', minutes: 3, updated: UPDATED,
    summary: 'Framer has no built-in code export. The Framer-approved <b>Framer to Code</b> plugin exports your published site as HTML, CSS and JavaScript; upload that ZIP in CodeLift.',
    sections: [
      { h: 'Step by step', steps: [
        'Publish your site in Framer.',
        'Install the <b>Framer to Code</b> plugin from the Framer marketplace and run it.',
        'Download the ZIP it produces, then upload it in CodeLift under Export → <b>Framer</b>.',
      ], tip: 'You get a static copy of the published site, not editable Framer components.' },
    ],
    faq: [],
  },
  {
    slug: 'never-share-cookies', title: 'Never paste session cookies or passwords into export tools', category: 'security', level: 'Beginner', minutes: 4, updated: UPDATED,
    summary: 'A session cookie or password gives <b>full control</b> of your account. A read-only token, or a ZIP you download yourself, gives a tool only what it needs.',
    sections: [
      { h: 'Why it matters', p: [
        'Some export tools ask you to open developer tools and copy a cookie such as <code>access_token</code> or <code>nextauth.session-token</code>, or to type your builder email and password. Whoever holds those can do anything you can: change or delete apps, and sometimes reach billing.',
        '"Stored only in your browser" isn\'t a guarantee either. Any other script running on that page, such as ads or analytics, runs in the same place.',
      ] },
      { h: 'What CodeLift does instead', p: ['Base44: a read-only token you can delete at any time. Other builders: the ZIP you download from the builder yourself. CodeLift loads no ad or tracking scripts.'] },
      { h: 'If you already pasted one', steps: [
        'Log out of that builder on every device. That makes copied cookies stop working.',
        'Change your password.',
        'On GitHub, revoke any token or app you connected to that tool at github.com/settings/applications and github.com/settings/tokens.',
      ] },
    ],
    faq: [],
  },
  {
    slug: 'cli', title: 'Use the CodeLift command line (bun run cli)', category: 'cli', level: 'Intermediate', minutes: 5, updated: UPDATED,
    summary: 'Clone the repo, run <code>bun install</code>, set <code>GITHUB_TOKEN</code> (and <code>BASE44_TOKEN</code> for Base44), then run <code>bun run cli push …</code>. It uses the same engine as this website.',
    sections: [
      { h: 'Set up', code: 'git clone https://github.com/Carrie111998/Repo codelift\ncd codelift\nbun install\nexport GITHUB_TOKEN=github_pat_…\nexport BASE44_TOKEN=…   # Base44 only' },
      { h: 'Commands', code: 'bun run cli apps                       # list your Base44 apps\nbun run cli export --app <id>          # save a Base44 app as a ZIP\nbun run cli push --app <id> --repo my-app\nbun run cli push --zip lovable.zip --builder lovable --repo my-app\nbun run cli builders                   # how each builder exports\nbun run cli help' },
      { h: 'Push options', code: '--repo <name|owner/name>   target repository (created if missing)\n--branch <name>            branch to commit to (default: main)\n--public                   create the repo as public (default: private)\n--keep                     keep files in the repo that aren\'t in the export\n--message "<text>"         commit message' },
      { h: 'Without Bun', p: ['Node 18 or newer works too: <code>npm install</code>, then <code>node cli/codelift.js push …</code>.'] },
    ],
    faq: [['Can I schedule it?', 'Yes. Run <code>bun run cli push --app &lt;id&gt; --repo my-app</code> from a cron job or a GitHub Actions schedule to back up regularly. It only commits when the code changed.']],
  },
  {
    slug: 'troubleshooting', title: 'Fix common export errors', category: 'troubleshooting', level: 'Beginner', minutes: 4, updated: UPDATED,
    summary: 'Most errors come from a token that\'s missing a permission, has expired, or was copied incompletely.',
    sections: [
      { h: 'GitHub', warn: [
        '<b>"GitHub rejected the token"</b>: it expired or was cut off. Create a new one.',
        '<b>"isn\'t allowed to create repositories"</b>: add <b>Administration: Read and write</b>, or create the repo on GitHub first.',
        '<b>"wasn\'t found or the token can\'t see it"</b>: the token is limited to selected repos. Add this repo to it.',
        '<b>403 on blobs or trees</b>: the token needs <b>Contents: Read and write</b>.',
      ] },
      { h: 'Base44', warn: [
        '<b>"Base44 rejected the token"</b>: create a new personal access token.',
        '<b>"can\'t reach that app"</b>: the token was made for one app or another workspace.',
      ] },
      { h: 'ZIP uploads', warn: [
        '<b>"The ZIP is empty"</b>: the download didn\'t finish. Download it again from the builder.',
        '<b>"Skipped … larger than 50 MB"</b>: GitHub can\'t take files that big through its API. Keep large media outside the repo.',
      ] },
    ],
    faq: [],
  },
];
