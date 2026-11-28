# SkillConnect – Secure Local Service Provider & Freelancer Marketplace

SkillConnect is a full-stack MERN application engineered with an enterprise-grade authentication system, server-enforced Role-Based Access Control (RBAC), AI-assisted document verification, India-wide geospatial location discovery, and Apple-inspired modern UI for Customers, Service Providers, and Administrators.

---

## 🏛 Architecture Overview

SkillConnect implements strict server-validated role separation across three primary user roles:
1. **`customer`**: Can search vetted trades across India, utilize "Near Me" GPS proximity discovery, place bookings, submit reviews, log complaints, manage favorites, and maintain privacy controls.
2. **`provider`**: Dedicated workspace with verification gating. Pending providers cannot accept customer bookings until administrative verification is completed. Can manage trade services, availability hours, portfolio galleries, track net earnings, and upload private credentials & resumes.
3. **`admin`**: Full platform authority with exclusive access to the administrator portal. Manages users, inspects submitted credentials via signed URLs, reviews AI authenticity reports, moderates services, resolves disputes, configures platform commission policies, and monitors audit logs.

> **Security Guarantee**: Roles are strictly verified from the database token on every request. Frontend manipulation or modified role parameters in request payloads are completely ignored and prohibited.

---

## 🔐 Advanced Security & Privacy Architecture

- **JWT Authentication with Session Invalidation**: Signed with HS256 algorithm and expiration checks (`JWT_EXPIRES_IN=7d`). Banning a user or changing passwords increments `tokenVersion`, invalidating active sessions immediately.
- **Bcrypt Password Hashing**: Passwords salted and hashed with 10 rounds pre-save.
- **Helmet Security Headers & NoSQL Injection Sanitization**: Implements HTTP security headers and `express-mongo-sanitize` to strip `$` and `.` operators.
- **Address & Privacy Masking**: Exact residential street addresses are hidden across search APIs. Only approximate localities (e.g., *Ulikkal, Kannur, Kerala*) and real calculated distances are displayed publicly.
- **Data Portability & Erasure**: Compliant with India's Digital Personal Data Protection (DPDP) Act with self-service JSON data export (`GET /api/auth/export-data`) and account deactivation (`POST /api/auth/delete-account`).

---

## 📄 Secure Document & Resume Verification

- **Magic Bytes Validation**: Binary file signatures (`%PDF-`, `FF D8 FF`, `89 PNG`, `RIFF...WEBP`) are inspected before files are accepted. Dangerous or renamed executables are rejected immediately.
- **Isolated Private Storage**: Sensitive documents (Aadhaar, IDs, CVs) are stored in `backend/secure_storage/documents/` — completely outside the public `/uploads/` directory.
- **HMAC Signed URLs**: Authorized access via short-lived HMAC-SHA256 signed tokens (`/api/documents/:id/view?token=...`).
- **AI-Assisted Authenticity Analysis**:
  - Deterministic text extraction via `pdf-parse` and OCR inspection.
  - Fuzzy name matching against `User.name` with similarity scoring.
  - Cross-database SHA-256 duplicate detection to catch stolen or re-used documents.
  - Resume section parsing (Contact, Work Experience, Education, Skills).
  - Decision-support evidence for human administrators (no auto-approval / auto-rejection without admin oversight).

---

## 📍 India-Wide Geospatial & "Near Me" Search

- **All 36 States & Union Territories**: Comprehensive geographic coverage across India.
- **Kannur & Kerala Localities**: Built-in coordinate registry for Ulikkal `[75.6027, 11.9866]`, Iritty, Kannur, Thalassery, Payyanur, Mattannur, Taliparamba, Kochi, Kozhikode, and all major Indian metropolitan hubs.
- **Browser Geolocation API**: One-click "Near Me" proximity search with distance calculation.
- **Real Trigonometric Distance**: Haversine spherical formula calculating actual kilometers and meters.
- **Radius Filters**: Quick pills for 5 km, 10 km, 25 km, 50 km, 100 km, and nationwide search.

---

## 🚀 Running the Project

### Prerequisites
- Node.js (v18+)
- MongoDB running on `127.0.0.1:27017`

### Backend Setup
```bash
cd backend
npm install
node scripts/seedAdmin.js
node server.js
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Running Automated Test Suite
```bash
node run-tests.cjs
```
