# SkillConnect Security Architecture

## 1. Executive Summary
SkillConnect implements a multi-tier, zero-trust security architecture protecting user identities, personal data, uploaded credentials, and marketplace transactions across India. This document details the defense-in-depth principles governing the platform.

```mermaid
flowchart TD
    Client["Client (Browser / Mobile)"] --> WAF["Security Headers & Rate Limiting (Helmet, CORS)"]
    WAF --> Sanitizer["NoSQL Injection Sanitizer (express-mongo-sanitize)"]
    Sanitizer --> Auth["JWT Token & Role-Based Authorization Guard"]
    Auth --> PrivateStorage["Secure Document Storage (/secure_storage/documents/)"]
    Auth --> GeoEngine["Geospatial Location Engine (MongoDB 2dsphere)"]
    Auth --> DB[("MongoDB Replica Set")]
```

## 2. Core Security Pillars

### 2.1 Password Security & Hashing
- **Algorithm**: `bcrypt` with salt rounds = 10.
- Plain-text passwords are never logged, serialized, or stored in persistent databases.
- Passwords are encrypted before persisting in the Mongoose `pre('save')` middleware.

### 2.2 JWT Authentication & Session Invalidation
- Cryptographically signed JSON Web Tokens (HMAC SHA-256).
- Every token payload embeds a `tokenVersion` property.
- When an administrator bans a user or a user changes their password/deactivates their account, `tokenVersion` increments, invalidating all previously issued tokens globally.

### 2.3 Role-Based Access Control (RBAC)
Three distinct access tiers:
1. `customer`: Access limited to searching services, placing bookings, writing reviews, managing privacy.
2. `provider`: Access to portfolio, incoming bookings, revenue, and private credential uploads. Gated by administrator verification (`requireVerifiedProvider`).
3. `admin`: Access to verification queues, AI reports, audit activity logs, user bans, and dispute resolution.

### 2.4 API Hardening & Injection Defense
- **Helmet**: Enforces strict HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`).
- **express-mongo-sanitize**: Strips potentially malicious keys containing `$` or `.` to prevent NoSQL query injection attacks.
- **Payload Limits**: Limits JSON and URL-encoded request bodies to 10MB to protect against denial-of-service memory exhaustion.

