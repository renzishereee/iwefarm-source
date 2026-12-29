# Web

Requires Node.js 22+.

```bash
npm install
cp .env.example .env
npm run dev
```

The site runs at http://localhost:8080. Set `VITE_API_URL` and `VITE_WS_URL` in `.env` to the backend's address.

`npm run build` writes the production site to `dist/`. The `VITE_` values are fixed at build time, so set them to the production addresses first.
