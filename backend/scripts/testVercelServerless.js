const fs = require('fs');
const path = require('path');
const http = require('http');

// Simulate Vercel Serverless Environment
process.env.VERCEL = '1';

// 1. Check all requires against backend/package.json
const backendRoot = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(backendRoot, 'package.json'), 'utf8'));
const deps = new Set(Object.keys(pkg.dependencies || {}));
const builtins = new Set(require('module').builtinModules);
const missingDeps = [];

function scanDir(dir) {
  for (const entry of fs.readdirSync(dir)) {
    if (['node_modules', 'uploads', 'secure_storage', 'backups', 'backup_pre_atlas', 'scripts'].includes(entry)) continue;
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      scanDir(full);
    } else if (entry.endsWith('.js')) {
      const content = fs.readFileSync(full, 'utf8');
      const matches = content.matchAll(/require\(['"]([^'"./][^'"]*)['"]\)/g);
      for (const m of matches) {
        const mod = m[1].startsWith('@') ? m[1].split('/').slice(0, 2).join('/') : m[1].split('/')[0];
        if (!deps.has(mod) && !builtins.has(mod)) {
          missingDeps.push({ file: full, mod });
        }
      }
    }
  }
}

scanDir(backendRoot);
console.log('Missing backend dependencies:', missingDeps.length ? missingDeps : 'NONE');

// 2. Load Express app in Vercel serverless mode and test routes via ephemeral HTTP server
const app = require('../server');
console.log('Loaded app type:', typeof app);

const server = http.createServer(app);
server.listen(0, '127.0.0.1', async () => {
  const port = server.address().port;
  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    const healthJson = await healthRes.json();
    console.log('GET /api/health:', healthRes.status, healthJson);

    const catRes = await fetch(`http://127.0.0.1:${port}/api/categories`);
    const catJson = await catRes.json();
    console.log('GET /api/categories:', catRes.status, 'success:', catJson.success, 'count:', catJson.count);

    const notFoundRes = await fetch(`http://127.0.0.1:${port}/api/does-not-exist`);
    const notFoundJson = await notFoundRes.json();
    console.log('GET /api/does-not-exist:', notFoundRes.status, notFoundJson);
  } catch (err) {
    console.error('Test failed:', err);
    process.exitCode = 1;
  } finally {
    server.close(() => process.exit(process.exitCode || 0));
  }
});
