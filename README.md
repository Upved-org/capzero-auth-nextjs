# CapZero Auth for Next.js

Sign a customer into a Next.js App Router application and call its protected API. The browser holds one opaque session cookie. The server stores the OpenID Connect tokens and checks the access token with CapZero on every request to the account page or API.

[Open the CapZero Auth quickstart](https://docs.capzero.ai/auth/nextjs/)

## Run it

1. Install Node.js 24 or later and run `npm ci`.
2. In your workspace, open **Auth → Developer → Application settings** and connect a **Development** application. Register the callback `https://localhost:3000/callback`, API resource `https://localhost:3000/api/me` and sign-out return `https://localhost:3000/signed-out`.
3. Copy `.env.example` to `.env.local`. Copy the issuer, client ID and API resource from the application. Confirm the API credential handoff using your workspace MFA session. Put the credential ID and revealed value in the two server-only variables. Keep these values out of source control and browser bundles.
4. In **Users → All users**, invite an inbox you control. Run `npm run dev`. Next.js starts a local HTTPS server. On first use, follow the local development certificate prompt. Open the exact origin `https://localhost:3000`.
5. Select **Sign in**, enter the invited email and redeem the code. Open **Call the protected API**. Its JSON response contains your customer’s subject ID.

If access was revoked, choose **Sign in again** on the denial page to start a fresh hosted sign-in. A temporary verification outage leaves the existing session available for retry.

**Refresh session** requests a new access token for the same API. **Sign out** disables the app session, revokes the grant and visits the hosted sign-out endpoint. An interrupted revocation stays pending on disk and retries on sign-out or the next sign-in.

## How the integration works

| Path | Behavior |
| --- | --- |
| `POST /login` | Stores a short-lived transaction on the server and redirects with state, nonce, S256 PKCE and the API resource. |
| `GET /callback` | Consumes the transaction once, validates the authorization response, and creates a fresh server session. |
| `GET /account`, `GET /api/me` | Checks the issuer’s live token status, issuer, audience, client, subject and expiry. The API accepts the session cookie or a Bearer access token. An unavailable issuer denies access. |
| `POST /refresh` | Rotates the refresh token once and retains the new token server-side. |
| `POST /logout` | Revokes the grant and completes hosted sign-out. |

`npm test` runs synthetic authorization checks without credentials. `npm run build` produces a production build. The example uses SQLite in `.data/` for a single Node process with persistent storage. A multi-instance deployment needs a transactional session store shared by all instances. Put the deployed HTTPS origin, callback, sign-out return and API URL in the corresponding production registration. Configure your proxy to omit authentication request query strings, credentials and cookies from logs.

## Add to an existing application

Copy the login, callback, refresh, logout and signed-out routes from `app/` into your App Router project. Keep `lib/` server-only and install the exact `openid-client` and `server-only` dependencies from package.json. Use the account page and API route as examples for your own protected pages and handlers. Configure the same environment settings on the server and register your deployed URLs. If you already use a session store, preserve the transaction, rotation, expiry and revocation behavior in lib/session.js.
