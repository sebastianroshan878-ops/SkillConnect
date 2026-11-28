# API Security Documentation & Protected Endpoints

## 1. Authentication Headers
Authenticated requests require standard Bearer token authorization:
```http
Authorization: Bearer <JWT_TOKEN>
```

## 2. Key Security Endpoints

| Endpoint | Method | Role | Description |
|---|---|---|---|
| `/api/documents/upload` | POST | Provider | Secure document upload with magic byte inspection & AI report |
| `/api/documents/:id/view` | GET | Owner / Admin / Signed Token | Streams private document with `nosniff` & no-store headers |
| `/api/documents/:id/signed-url` | GET | Owner / Admin | Generates 15-minute HMAC signed access URL |
| `/api/customer/services` | GET | Public / Customer | Geospatial Near Me search with Haversine distance & masked addresses |
| `/api/admin/verifications` | GET | Admin | Administrator queue for inspecting pending provider credentials |
| `/api/admin/verifications/:id/decision` | POST | Admin | Final approval, rejection, or info request decision |
| `/api/admin/users/:id/ban` | POST | Admin | Bans user and invalidates all active sessions via `tokenVersion` |
| `/api/auth/privacy-settings` | GET/PUT | Authenticated | Retrieves & updates personal privacy and contact masking options |
| `/api/auth/export-data` | GET | Authenticated | Downloads complete user data archive in JSON |
| `/api/auth/delete-account` | POST | Authenticated | Deactivates account with password confirmation |

