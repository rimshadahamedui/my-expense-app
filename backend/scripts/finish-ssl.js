/**
 * Issue / renew SSL for rimowallet.rimozo.com after DNS is configured.
 * Usage: VPS_PASS=... node scripts/finish-ssl.js
 */
const { Client } = require('ssh2');

const HOST = process.env.VPS_HOST || '162.0.228.215';
const USER = process.env.VPS_USER || 'root';
const PASS = process.env.VPS_PASS;
const DOMAIN = 'rimowallet.rimozo.com';

function exec(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err);
      let out = '';
      let errOut = '';
      stream
        .on('close', (code) => resolve({ code, out, errOut }))
        .on('data', (d) => {
          out += d;
          process.stdout.write(d);
        })
        .stderr.on('data', (d) => {
          errOut += d;
          process.stderr.write(d);
        });
    });
  });
}

async function main() {
  if (!PASS) {
    console.error('Set VPS_PASS environment variable.');
    process.exit(1);
  }

  const conn = await new Promise((resolve, reject) => {
    const c = new Client();
    c.on('ready', () => resolve(c)).on('error', reject).connect({
      host: HOST,
      port: 22,
      username: USER,
      password: PASS,
    });
  });

  const cmd = `
set -e
certbot --nginx -d ${DOMAIN} --non-interactive --agree-tos --register-unsafely-without-email --redirect
systemctl reload nginx
curl -fsS https://${DOMAIN}/api/health
echo ""
`;

  const result = await exec(conn, cmd);
  conn.end();
  process.exit(result.code || 0);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
