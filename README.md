# Ignite — Ads Digital Pvt. Ltd.

A fresh JavaScript influencer-marketing platform for Nepal. Modular development release (0.2.1), not a Laravel migration.

## Stack
React 18 + Vite + Tailwind CSS 3.4.17; Express + JavaScript ES modules; MySQL 8 + mysql2/promise; Socket.IO; JWT signed, revocable sessions in HTTP-only cookies; Nodemailer; TanStack Query. No TypeScript source, ORM, Docker, PHP or Laravel.

## Folder structure

See [ARCHITECTURE_OVERVIEW.md](ARCHITECTURE_OVERVIEW.md) for the actual module layout, request flow, and complete directory tree.

- `client/`: React application, layouts, role-aware pages, shared UI, hooks, auth context and API client.
- `server/`: Express bootstrap, feature modules, authentication, mysql2 repositories, realtime events, and background jobs.
- `database/`: MySQL schema, seed and versioned migrations.

This release changes account roles and separates the admin-managed influencer directory from UGC user accounts. For an existing installation, follow [ROLES_AND_DIRECTORY.md](ROLES_AND_DIRECTORY.md). Back up the project and database, retain your private `server/.env` including `APP_ENCRYPTION_KEY`, install dependencies, then run `npm run db:migrate` before starting. Do not reset your database.

## Start locally (Windows / PowerShell)

1. Install Node.js 22 or later (a supported LTS release) and MySQL 8. Extract the ZIP. Open a terminal in the `ignite` folder.
2. Create a fresh database and user using the SQL in `database/README.md` (MySQL Workbench or the MySQL client). Choose a real database password.
3. Run:

```powershell
npm install
Copy-Item server/.env.example server/.env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

4. Open `server/.env`. Set DB credentials and paste the random string as JWT_SECRET. Leave APP_ORIGIN as `http://localhost:5173`. For local-only testing you can leave SMTP_HOST empty (development verification links appear in the UI; password reset links appear in the server terminal). Never enable this development behavior on an internet-accessible deployment.
5. Initialize and create your administrator:

```powershell
npm run db:init
$env:ADMIN_EMAIL = 'admin@example.com'
$env:ADMIN_PASSWORD = Read-Host 'Choose an administrator password (12+ characters)'
npm run admin:create
Remove-Item Env:ADMIN_PASSWORD
Remove-Item Env:ADMIN_EMAIL
npm run dev
```

Open **http://localhost:5173**. API listens on 5000 and Vite proxies `/api` and `/socket.io` so cookies and origin checks remain same-origin. Use localhost consistently, not 127.0.0.1 or a LAN hostname, unless you update the configuration. Do not expose the Vite dev server publicly.

On macOS/Linux, use `cp server/.env.example server/.env` instead of Copy-Item; set ADMIN_EMAIL and ADMIN_PASSWORD in your shell for the admin command, then unset both. The setup script `npm run setup` is an alias for `npm install`.

## First manual acceptance test

1. Create a Company and a UGC Creator in separate browsers or browser profiles. Verify their email using the development link or actual SMTP email.
2. Log into the administrator account in a third profile. Open Manage users. Approve both accounts. Their pending dashboards poll for approval.
3. Update the creator's profile and select industries. In the brand account, search for that creator and click Message.
4. Open the creator's Messages screen. Send messages in both directions; verify live updates, typing and read receipts. Refresh both screens and confirm the messages persist. Disconnect and reconnect one browser, then confirm recent messages reload.
5. Send a quote from Discover UGC creators and accept it on the creator account. Check notifications in both profiles.
6. Create a campaign, publish it, apply from the creator account, and accept the application as the brand.
7. Submit a support ticket and an idea. Close the ticket in the admin workspace. Suspend a user and confirm they lose access.
8. Check negative cases: a different user cannot read the conversation; a creator cannot publish a campaign; an unapproved user cannot use collaboration APIs. Test with separate sessions and the expected origin/custom header.

## Real-time design

REST writes persist to MySQL, then Socket.IO emits invalidation/update events to authenticated user rooms. TanStack Query refetches data on events and reconnection. Typing events are ephemeral. Messages include a client-generated ID and a uniqueness constraint for retry safety. The starter is single-process; for multiple API instances, a shared Socket.IO adapter and distributed rate limiting are required. Account approval initially uses polling because pending users cannot open an authenticated collaboration socket. No social metrics are fabricated.

## Scripts

- `npm run dev`: API + frontend
- `npm run db:init`: initialize a fresh MySQL schema
- `npm run admin:create`: create a Super Admin (default) or Admin using ADMIN_ROLE and environment variables
- `npm test`: Node domain unit tests
- `npm run build`: Vite production frontend build
- `npm start`: backend; serves built frontend if NODE_ENV=production

## Production deployment outline (no Docker)

Do not expose this starter to production users until dependencies, browser flows, SQL integration, security and deployment are verified. Install Node and MySQL on the server, configure a least-privilege MySQL account, set strong JWT_SECRET, SMTP credentials, NODE_ENV=production and APP_ORIGIN=https://your-actual-domain. Build with `npm run build`. Run `npm start` through a single PM2 process or systemd. Bind the service behind a firewall/reverse proxy. Set up HTTPS, backups, monitoring and restore tests. The server assumes one trusted reverse proxy in production. Adjust that assumption to match the actual deployment.

Example Nginx location (inside an HTTPS virtual host; replace domain and configure certificates separately):

```nginx
location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
}
location /socket.io/ {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_read_timeout 75s;
}
```

## Scope and verification

Read DEVELOPMENT_STATUS.md for the exact implemented and pending features. Source syntax and five domain unit tests have been checked in the generation environment. The registry was unreachable, MySQL was not available, and an actual dependency installation, frontend build, SQL execution, browser test and end-to-end Socket.IO test were not possible. No lockfile is supplied; generate one with `npm install` and commit it after verification. Social OAuth is intentionally not included in this first release; it requires provider implementation, approved scopes and real credentials.
