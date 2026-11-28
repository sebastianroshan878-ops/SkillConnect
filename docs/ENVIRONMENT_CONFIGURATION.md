# SkillConnect Environment Configuration & Deployment Reference

## 1. Directory Structure of Configurations

SkillConnect uses separate `.env` files for the frontend Vite application and the backend Express server:

```
SkillConnect/
├── backend/
│   ├── .env               # Server runtime variables (secrets, DB, Admin seed)
│   └── .env.example       # Template for backend deployment
├── frontend/
│   ├── .env               # Client environment variables (Vite prefix)
│   └── .env.example       # Template for client deployment
└── docs/                  # System documentation
```

---

## 2. Backend Environment Variables (`backend/.env`)

| Variable | Required | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Yes | `5000` | Port on which the Express server listens |
| `NODE_ENV` | Yes | `development` | Runtime environment (`development` / `production`) |
| `MONGO_URI` | Yes | `mongodb://127.0.0.1:27017/skillconnect` | MongoDB connection connection string |
| `JWT_SECRET` | Yes | `[cryptographic-secret]` | Secret key used to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | Yes | `7d` | Token expiration period |
| `ADMIN_NAME` | Yes | `System Administrator` | Full name of the initial platform administrator |
| `ADMIN_EMAIL` | Yes | `admin@skillconnect.com` | Email used for initial administrator login |
| `ADMIN_USERNAME`| Yes | `admin` | Username used for initial administrator login |
| `ADMIN_INITIAL_PASSWORD` | Yes | `AdminSecure2026!` | Initial password for the administrator account |
| `GOOGLE_CLIENT_ID` | Optional | `""` | Google Cloud Console OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | `""` | Google Cloud Console OAuth 2.0 Client Secret |
| `CLIENT_URL` | Yes | `http://localhost:5173` | Frontend URL for CORS configuration |

---

## 3. Frontend Environment Variables (`frontend/.env`)

> [!IMPORTANT]
> All frontend environment variables consumed in React must begin with the `VITE_` prefix to be bundled by Vite.

| Variable | Required | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `VITE_GOOGLE_CLIENT_ID` | Optional | `""` | Client ID for Google Identity Services OAuth button |
| `VITE_API_URL` | Yes | `http://localhost:5000` | Backend API base URL for network requests |

---

## 4. Production Deployment Checklist

1. **Database:** Configure a production MongoDB Atlas replica set string for `MONGO_URI`.
2. **Secrets:** Generate a 64-character random string for `JWT_SECRET` using `openssl rand -base64 48`.
3. **Admin Credentials:** Update `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` to a secure, unique password before running `node backend/scripts/seedAdmin.js`.
4. **Google OAuth:** Configure authorized origins and redirect URIs in Google Cloud Console matching your production domain (e.g., `https://skillconnect.com`).
5. **CORS:** Ensure `CLIENT_URL` in `backend/.env` exactly matches your public domain.
6. **Build:** Execute `npm --prefix frontend run build` to generate the production client bundle in `frontend/dist/`.
