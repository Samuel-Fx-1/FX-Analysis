import { spawn, spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const PORT = Number(process.env.LIGHTHOUSE_PORT ?? 4173);
const BASE = `http://127.0.0.1:${PORT}/`;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const build = spawnSync(npm, ['run', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (build.status !== 0) {
  console.error('Build failed; not running Lighthouse.');
  process.exit(build.status ?? 1);
}

const viteBin =
  process.platform === 'win32'
    ? 'node_modules\\.bin\\vite.cmd'
    : 'node_modules/.bin/vite';
const preview = spawn(viteBin, ['preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

function stopPreview() {
  if (!preview.pid) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(preview.pid), '/t', '/f'], { stdio: 'ignore' });
  } else {
    preview.kill('SIGTERM');
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch {
      // preview is still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('vite preview did not start in time');
}

let chrome;
try {
  await waitForServer();
  // The TradingView chart draws on canvas, which crashes the tab when GPU is
  // disabled on some Windows builds, so acceleration is left on and only the
  // shared-memory flag is set.
  chrome = await chromeLauncher.launch({
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage'],
  });

  const result = await lighthouse(BASE, {
    port: chrome.port,
    output: 'json',
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
  });

  if (!result) throw new Error('Lighthouse returned no result');

  await mkdir('.lighthouse', { recursive: true });
  await writeFile('.lighthouse/report.json', result.report, 'utf8');

  const scores = Object.fromEntries(
    Object.entries(result.lhr.categories).map(([key, value]) => [key, Math.round((value.score ?? 0) * 100)]),
  );
  console.log('Lighthouse scores (report: .lighthouse/report.json)');
  for (const [category, score] of Object.entries(scores)) {
    console.log(`  ${category.padEnd(15)} ${score}`);
  }
} finally {
  if (chrome) await chrome.kill();
  stopPreview();
}
