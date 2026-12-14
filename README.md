# oms-frontend

React + TypeScript front end for the Order Management System (Vite, React Router, CSS modules, plain `fetch`).

## Run it

1. Start the three services (user management on 8080, orders/inventory on 8081, deliveries on 8082), for example:

   ```sh
   cd ../oms-deploy && docker compose up -d --build
   ```

2. Start the front end:

   ```sh
   npm install
   npm run dev        # http://localhost:5173
   ```

In development, Vite proxies API calls, so the services need no CORS settings:

| Path              | Service               |
| ----------------- | --------------------- |
| `/api/auth`       | http://localhost:8080 |
| `/api/inventory`  | http://localhost:8081 |
| `/api/orders`     | http://localhost:8081 |
| `/api/deliveries` | http://localhost:8082 |

`npm run build` type-checks and writes a production build to `dist/`. Serving it in production needs the same
path routing (a reverse proxy or gateway in front of the three services), because the app calls relative `/api/...` URLs.

## Admin account

Registration always creates CUSTOMER accounts. To get an ADMIN (needed for the Deliveries page and for adding
inventory), set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) for user management before it starts, e.g. in
`oms-deploy/.env`. See `AdminAccountInitializer` in the user management service.

## Where things are

- `src/api/`: one typed module per service, plus `client.ts`, the single `fetch` wrapper (Bearer token, error parsing, 401 handling)
- `src/auth/`: JWT session (`AuthContext`), sessionStorage handling, route guards
- `src/cart/`: the cart (`CartContext`)
- `src/components/`: layout shell, icons, status badges, loading/empty/error states
- `src/pages/`: one file per screen
