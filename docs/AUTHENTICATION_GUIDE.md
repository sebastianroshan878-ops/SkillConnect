# SkillConnect Authentication & Role-Based Access Control (RBAC) Guide

## 1. Security Architecture
SkillConnect implements an enterprise-grade authentication and authorization system based on **JSON Web Tokens (JWT)**, **bcrypt password hashing**, **strict server-side role validation**, and **account status verification**.

### Security Tenets
1. **Never Trust the Client:** Account roles (`customer`, `provider`, `admin`) are determined and validated solely on the backend. Any attempt to modify user roles via client payload is rejected.
2. **Strict Route Partitioning:**
   - Customers cannot access Provider or Administrator routes.
   - Providers cannot access Customer or Administrator routes.
   - Only accounts with `role: 'admin'` and verified credentials can access the Administrator Console.
3. **Provider Verification Gate:** Service Provider accounts are created in a `pending` verification state. The backend middleware (`requireVerifiedProvider`) blocks unverified or rejected providers from accepting bookings, creating services, or appearing in client search results.
4. **Independent Administrator Gateway:** Administrative registration is prohibited from all public web endpoints. The initial administrator account is generated securely using environment variables (`ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_INITIAL_PASSWORD`) and a dedicated seed script.

---

## 2. Authentication Methods Supported
- **Identifier + Password Login:** Supports logging in using either the user's **registered email address** OR **unique username**.
- **Official Google OAuth 2.0:** Secure identity verification using `@react-oauth/google` and Google Identity Services.
- **Remember Me Session Management:**
  - When selected: JWT token stored in `localStorage` for 7 days.
  - When deselected: Token stored in temporary `sessionStorage` (cleared on browser close).
- **Cryptographic Password Reset:** Uses `crypto.randomBytes(32)` to generate secure, timed reset tokens with SHA-256 database hashing.

---

## 3. Account Roles & Hierarchy

```mermaid
graph TD
    User([User Model in MongoDB]) --> CustomerRole["Role: customer"]
    User --> ProviderRole["Role: provider"]
    User --> AdminRole["Role: admin"]

    CustomerRole --> CustomerDashboard["/customer/* (Bookings, Reviews, Payments)"]
    ProviderRole --> VerificationGate{"Admin Verified?"}
    VerificationGate -- Yes --> ProviderDashboard["/provider/* (Accept Jobs, Earnings)"]
    VerificationGate -- No --> PendingStatus["/provider/verification-status (Restricted)"]
    AdminRole --> AdminDashboard["/admin/* (19 Core Platform Controls)"]
```

---

## 4. Backend Authentication Middleware

### `protect`
Verifies the HTTP `Authorization: Bearer <token>` header:
- Decodes JWT using `process.env.JWT_SECRET`.
- Verifies user existence in MongoDB.
- Checks if the user status is `'active'` (rejects `'suspended'` or `'deactivated'` accounts).
- Attaches the authenticated `req.user` object to the Express request pipeline.

### `authorize(...roles)`
Enforces role-based permissions:
```javascript
router.get('/dashboard-stats', protect, authorize('admin'), adminController.getDashboardStats);
```
If `req.user.role` does not match the allowed list, the server immediately returns `403 Forbidden` with an audit warning.

### `requireVerifiedProvider`
Validates that a provider's profile has `verificationStatus === 'verified'`:
```javascript
router.put('/bookings/:id/status', protect, authorize('provider'), requireVerifiedProvider, providerController.updateBookingStatus);
```
Prevents pending or rejected providers from accepting bookings or publishing services.

---

## 5. Frontend Route Protection
Protected routes are wrapped with `<ProtectedRoute allowedRoles={[...]}>`:
```jsx
<Route
  path="/customer/dashboard"
  element={
    <ProtectedRoute allowedRoles={['customer']}>
      <CustomerDashboard />
    </ProtectedRoute>
  }
/>
```
- If the user is unauthenticated, they are redirected to `/login` with the attempted path saved for post-login return.
- If the user attempts to enter a portal not matching their role, they are directed to `/unauthorized`.
