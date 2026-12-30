// Puts your settings into index.html and copies the site into dist/.
// Vercel runs this on every deploy. Locally: node build.js
const fs = require('fs');

const KEYS = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'UPI_ID', 'PAYEE_NAME', 'WHATSAPP_NUMBER'];

const env = {};
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}
Object.assign(env, Object.fromEntries(KEYS.filter(k => process.env[k]).map(k => [k, process.env[k]])));

function fail(message) { console.error('Build stopped: ' + message); process.exit(1); }

const missing = KEYS.filter(k => !env[k]);
if (missing.length) fail('set these in .env or in Vercel: ' + missing.join(', '));
if (/^sb_secret_/.test(env.SUPABASE_ANON_KEY)) fail('that is a SECRET Supabase key. Use the publishable key.');
if (env.SUPABASE_ANON_KEY.startsWith('eyJ')) {
  const claims = JSON.parse(Buffer.from(env.SUPABASE_ANON_KEY.split('.')[1], 'base64url'));
  if (claims.role !== 'anon') fail('that Supabase key is not the anon key.');
}

let html = fs.readFileSync('index.html', 'utf8');
for (const k of KEYS) html = html.replace("'YOUR_" + k + "'", () => JSON.stringify(env[k]));

// Only the files listed here are published, so .env can never end up on the website
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
fs.writeFileSync('dist/index.html', html);
for (const dir of ['assets', 'jersey_m54']) {
  if (fs.existsSync(dir)) fs.cpSync(dir, 'dist/' + dir, { recursive: true });
}
console.log('Built into dist/');
