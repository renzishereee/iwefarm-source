# Backend

Requires Node.js 22+, MySQL 8 and, optionally, Redis (see `REDIS_SETUP.md`).

```bash
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` before starting. The API listens on `PORT` (8081 in the example).

To create the tables in a new, empty database named in `DB_NAME`:

```bash
node --input-type=module -e "const { sequelize } = await import('./src/config/database.js'); await import('./src/models/index.js'); await sequelize.sync(); process.exit(0)"
```

Run the tests with `npm test`.

- `Sam-Ngoc-Linh-Farm-API.postman_collection.json`: API examples for Postman
- `TRADING_SOCKET_REACTJS_GUIDE.md`: realtime trading events
