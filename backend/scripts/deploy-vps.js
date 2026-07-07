/**
 * Deploy expense-app backend to VPS.
 * Reads MONGODB_URI from backend/.env locally — never committed.
 * Usage: node scripts/deploy-vps.js
 */
const fs = require('fs');
const path = require('path');
const { Client } = require('ssh2');

const HOST = process.env.VPS_HOST || '162.0.228.215';
const USER = process.env.VPS_USER || 'root';
const PASS = process.env.VPS_PASS;
const APP_DIR = '/var/www/my-expense-app';
const APP_PORT = 5010;
const DOMAIN = 'rimowallet.rimozo.com';
const PM2_NAME = 'rimowallet-api';

function readMongoUri() {
  const envPath = path.join(__dirname, '..', '.env');
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/^MONGODB_URI=(.+)$/m);
  if (!match) throw new Error('MONGODB_URI not found in backend/.env');
  return match[1].trim();
}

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

function connect() {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn
      .on('ready', () => resolve(conn))
      .on('error', reject)
      .connect({ host: HOST, port: 22, username: USER, password: PASS });
  });
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

async function main() {
  if (!PASS) {
    console.error('Set VPS_PASS environment variable.');
    process.exit(1);
  }

  const mongoUri = readMongoUri();
  const conn = await connect();

  const remoteScript = `
set -e
APP_DIR=${shellQuote(APP_DIR)}
APP_PORT=${APP_PORT}
DOMAIN=${shellQuote(DOMAIN)}
PM2_NAME=${shellQuote(PM2_NAME)}
MONGODB_URI=${shellQuote(mongoUri)}

echo "==> Prepare app directory"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git pull origin main
else
  git clone https://github.com/rimshadahamedui/my-expense-app.git "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> Install backend dependencies"
cd "$APP_DIR/backend"
npm ci --omit=dev

echo "==> Write environment"
cat > .env <<EOF
PORT=$APP_PORT
MONGODB_URI=$MONGODB_URI
EOF

echo "==> Start with PM2"
pm2 delete "$PM2_NAME" 2>/dev/null || true
cd "$APP_DIR/backend"
pm2 start npm --name "$PM2_NAME" -- start
pm2 save

echo "==> Configure nginx"
cat > /etc/nginx/sites-available/$DOMAIN <<'NGINX'
server {
    listen 80;
    server_name rimowallet.rimozo.com;

    location / {
        proxy_pass http://127.0.0.1:5010;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/$DOMAIN
nginx -t
systemctl reload nginx

echo "==> Issue SSL certificate"
if [ ! -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
  if certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect; then
    systemctl reload nginx
  else
    echo "WARN: SSL not issued yet. Add DNS A record for $DOMAIN -> server IP, then run: certbot --nginx -d $DOMAIN"
  fi
else
  certbot renew --nginx --quiet || true
  systemctl reload nginx
fi

echo "==> Health check"
sleep 2
curl -fsS "http://127.0.0.1:$APP_PORT/api/health"
echo ""
pm2 list
`;

  console.log(`Deploying to ${HOST} (${DOMAIN})...\n`);
  const result = await exec(conn, remoteScript);
  conn.end();

  if (result.code !== 0) {
    console.error('\nDeploy failed.');
    process.exit(result.code || 1);
  }
  console.log('\nDeploy complete.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
