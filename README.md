# iWE FARM - Source code

| Folder | Contents | Stack |
| --- | --- | --- |
| `backend/` | API, realtime socket, scheduled jobs | Node.js, Express, Sequelize, MySQL, Redis |
| `web/` | Customer website and admin pages | React, Vite, TypeScript |
| `app/` | Mobile app (Android, iOS) | Flutter |

Each folder has its own README with setup steps. Start with `backend/`, since `web/` and `app/` call its API.

Passwords, API secrets, the Firebase service account and app signing keys are not in this repository. Fill them in from the `.env.example` files.
