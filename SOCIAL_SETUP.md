# Ignite — UGC Creator social connections setup

For v0.2.1 admin-managed influencer imports and role migration, see [ROLES_AND_DIRECTORY.md](ROLES_AND_DIRECTORY.md). Existing OAuth settings are for UGC Creator accounts, not directory records.

This release is an additive upgrade to Ignite v0.1.0, not the legacy Laravel app. It uses JavaScript, React, Tailwind 3.4, Express, Socket.IO and mysql2. No Docker or ORM.

## Upgrade an existing Ignite installation (Windows PowerShell)

1. Stop the development server. Back up your project, database, and `server/.env` separately. Do not share the backup or secrets.
2. Extract the archive and merge the new `ignite/` files into your existing project, retaining the existing `server/.env` and any local changes. The archive contains no populated .env. If you have modified the source locally, use a diff/merge rather than blindly overwriting it.
3. From the project root run `npm install`, then `npm run db:migrate`. The migration creates missing social and directory tables and renames legacy roles. It does not drop or replace the v0.1 tables. Requires CREATE, ALTER, REFERENCES and INDEX privileges; use a schema account in production.
4. Append the social configuration block from `server/.env.example` to your existing `server/.env`, preserving populated keys. Generate a key once using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and assign it to `APP_ENCRYPTION_KEY`. Keep a secure backup. Changing or losing it makes stored tokens unreadable. Do not replace your existing JWT_SECRET.
5. Populate the provider credentials and register the exact callback URLs with each developer console. Restart with `npm run dev` and sign in as an approved, email-verified creator. Open Social connections in the sidebar.

For a fresh installation use the original README steps (`npm run db:init`, `npm run admin:create`); the initializer includes the social tables. Do not initialize against the Laravel database.

## Callback configuration

For local Google development use `http://localhost:5000/auth/youtube/callback` and open the frontend at `http://localhost:5173`. Do not mix localhost and 127.0.0.1: OAuth uses the existing session cookie. Meta/TikTok may require HTTPS and a registered public domain, including in testing. For HTTPS development, serve the frontend and proxy `/api`, `/auth` and `/socket.io` through the same approved HTTPS host. Set `APP_ORIGIN` to that frontend origin and `SOCIAL_CALLBACK_ORIGIN` and the explicit callback variables to that origin. In production the Express server can serve the compiled frontend or sit behind an HTTPS reverse proxy. Keep the callback hostname equal to the frontend hostname so the session cookie is sent. `SOCIAL_CALLBACK_ORIGIN` supplies defaults only when the explicit redirect variables are absent.

| Provider | Credentials | Callback path | Requirements |
|---|---|---|---|
| Facebook | FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET | /auth/facebook/callback | Authorized Page; public_profile, pages_show_list, pages_read_engagement |
| Instagram | Same Meta credentials | /auth/instagram/callback | Professional account linked to a Facebook Page; additionally instagram_basic, instagram_manage_insights |
| TikTok | TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET | /auth/tiktok/callback | Login Kit web; approved user.info.basic, user.info.profile, user.info.stats |
| YouTube | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | /auth/youtube/callback | YouTube Data API v3 enabled; youtube.readonly; OAuth consent screen and test users if applicable |

Meta Graph API version is configurable; the default v25.0 comes from the user's specification, not a claim that it is the latest. Check the app's available version and permissions. Meta business-access retry adds business_management and may require review. Provider app configuration and policy requirements can change. No credentials are included. For multi-page/channel accounts the first eligible result is used (first 100 Meta Pages; first returned YouTube channel); a selection UI and complete page enumeration are future work. Facebook and Instagram connect separately; no automatic Instagram linking side effect. Full-page authorization redirect is used instead of popups for session continuity. TikTok web uses confidential-client authorization; YouTube includes S256 PKCE. Meta page tokens may need reconnection rather than refresh.

Official references checked during implementation:
- https://developers.facebook.com/docs/graph-api/reference/user/accounts/
- https://developers.facebook.com/docs/graph-api/get-started/
- https://developers.tiktok.com/docs/en/login-kit-web
- https://developers.tiktok.com/docs/en/tiktok-api-v2-get-user-info
- https://developers.tiktok.com/docs/en/oauth-revoke-a-user-access-token
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/youtube/data/reference/rest/v3/channels/list

## API and database

- GET /api/v1/social — own connection status and latest metrics (no tokens).
- POST /api/v1/social/:provider/connect — generates short-lived, single-use, session-bound state and returns provider authorization URL. Optional `{ "business": true }` for Meta retry.
- GET /auth/:provider/callback — consumes the state, exchanges code, stores encrypted tokens, redirects to the creator workspace.
- POST /api/v1/social/:provider/refresh — refresh metrics, renewing Google/TikTok tokens where possible; 30-second manual cooldown.
- POST /api/v1/social/:provider/disconnect — deletes local tokens and historical data; best-effort Google/TikTok revocation; Meta revocation deliberately not attempted because the grant may be shared across Facebook and Instagram. Users can revoke in provider settings.
- GET /api/v1/social/:provider/history — most recent 100 snapshots.
- GET /api/v1/creators?platform=instagram&sort=followers — optional platform filter and audience sort. All-platform audience size is a sum of available counts, not unique people. Counts are null when unavailable and only connected accounts are included.

New tables: social_accounts (latest metrics JSON, encrypted tokens), social_metrics_history, oauth_states, social_sync_logs. Latest metrics are stored in social_accounts rather than a redundant social_metrics table. Tokens use AES-256-GCM with context binding. The native timer checks due accounts each minute (default per-account refresh interval 60 minutes); it skips expired authorization, uses a per-account MySQL advisory lock, and limits batches to 100. Socket.IO sends invalidation events on updates; clients refetch. Provider values are not live streams. Historical snapshots are retained until disconnection in this development release; implement and review platform-specific data retention, consent, data deletion and redisplay requirements before commercial deployment. No production scale guarantee, provider webhook integration, or distributed event adapter is included.

## Acceptance checklist (requires live MySQL and registered apps)

- Run `npm test`, `npm run build`, then `npm run dev`.
- Create a creator; verify email and approve account in admin. Sign in as the creator.
- Connect each provider using valid accounts; check the actual profile and counts, reconnect after cancellation, and verify invalid/replayed/expired state is rejected.
- Check stored access and refresh tokens are ciphertext, and ensure response JSON never exposes tokens. Try accessing another user's accounts; requests must remain scoped to current user.
- After 30 seconds use Refresh; verify metrics, last sync and history. Confirm refresh token rotation with an expiring TikTok/Google test grant.
- Sign in as a brand in another browser. Check platform filters, sorting and updates without reload. Disconnect and confirm disappearance from directory and removal of stored data.
- Test automatic sync by setting SOCIAL_SYNC_INTERVAL_MINUTES=5, restarting, and checking timestamps; restore 60 afterwards.
- Test provider API errors, denied scopes, unavailable counts, duplicate account ownership, and actual provider-side revocation behavior. Review provider policies and perform a full security audit before commercial use.

## Verification limits

Provider exchanges were tested with mocked HTTP responses. Real OAuth callbacks, MySQL schema execution, browser rendering and socket delivery could not be run in the generation environment. The package registry DNS lookup failed and no MySQL server was available. The source is an initial integration implementation, not a provider-certified or production-ready release.
