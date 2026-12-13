# Todo App

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and set database credentials and a private JWT secret.
2. Create the database, then apply the numbered SQL migrations in `backend/migrations/` in order. Apply each migration only once. Back up existing production data before applying schema changes.
3. Install and start the API:

   ```powershell
   cd backend
   npm ci
   npm start
   ```

4. Serve `frontend/` from `http://localhost:5500` (for example with VS Code Live Server). Do not open the HTML files using `file://`.
5. Run `npm test` from `backend/`.

The frontend API base URL is set in `frontend/config.js`. Set it to the deployed API base URL when frontend and API are on separate hosts.
Weekly analytics and date-only overdue checks use UTC and the week runs Monday through Sunday.

## Production configuration

- Set `NODE_ENV=production`, `PORT`, `JWT_SECRET`, `CORS_ORIGINS`, and database variables using the hosting platform's secret/configuration manager. Use a randomly generated JWT secret of at least 32 characters; do not deploy `.env` files.
- Set `CORS_ORIGINS` to the exact frontend origin(s), comma-separated. Avoid wildcard origins.
- Keep the frontend and API on the same site when possible. If they must be cross-site, use HTTPS and `COOKIE_SAME_SITE=none`; browsers may block third-party cookies depending on user settings.
- Configure `frontend/config.js` to the HTTPS API URL and terminate TLS at the hosting platform or reverse proxy.
- If deployed behind a reverse proxy, set `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops; do not enable broad proxy trust without confirming the network topology.
- Configure the static frontend host to serve HTTPS and security headers (including a Content Security Policy compatible with the Chart.js CDN).
- Apply schema changes through reviewed migrations and take a verified database backup before production migration.
- Configure uptime monitoring against `/healthz` and database readiness monitoring against `/readyz`.

The credentials present in any previously shared or committed local environment file must be rotated before deployment. Removing a local environment file from the current tree does not remove copies from Git history.
