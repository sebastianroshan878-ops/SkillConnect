# SkillConnect – Advanced Authentication & Role Management Platform

SkillConnect is a full-stack MERN application engineered with an enterprise-grade authentication system, server-enforced Role-Based Access Control (RBAC), and specialized dashboards for Customers, Service Providers, and Administrators.

---

## 🏛 Architecture Overview

SkillConnect implements strict server-validated role separation across three primary user roles:
1. **`customer`**: Can search vetted trades, place bookings, submit reviews, log complaints, manage favorites, and maintain residential service addresses.
2. **`provider`**: Dedicated workspace with verification gating. Pending providers cannot accept customer bookings until administrative verification is completed. Can manage trade services, availability hours, portfolio galleries, and track net earnings.
3. **`admin`**: Full platform authority with exclusive access to the administrator portal. Manages users, verifies provider applications, moderates reviews, resolves disputes, configures platform commission policies, and monitors audit logs.

> **Security Guarantee**: Roles are strictly verified from the database token on every request. Frontend manipulation or modified role parameters in request payloads are completely ignored and prohibited.

---

## 🔐 Authentication & Security Architecture

- **JWT Authentication**: Signed with HS256 algorithm and expiration checks (`JWT_EXPIRES_IN=7d`).
- **Bcrypt Password Hashing**: Passwords salted and hashed with 10 rounds pre-save.
- **Backend Role Authorization (`authorize` middleware)**: Blocks unauthorized roles with HTTP 403 Forbidden.
- **Provider Verification Gate (`requireVerifiedProvider` & controller checks)**: Enforces that providers with status `pending` or `rejected` cannot accept bookings or schedule jobs.
- **Account Status Guard (`checkAccountStatus`)**: Immediate session invalidation if an account is suspended or deactivated by an administrator.
- **Independent Admin Login**: Separate login endpoint `/api/auth/admin/login` restricted exclusively to accounts with `role === 'admin'`. Public admin registration is disabled.
- **Audit & Security Logging**: Critical administrative actions (`USER_STATUS_CHANGE`, `PROVIDER_VERIFY`, `CATEGORY_UPDATE`, `ADMIN_LOGIN`, `SETTINGS_UPDATE`) are permanently tracked in `AdminActivityLog`.
- **Crypto-secure Password Reset**: Sha256-hashed one-time tokens with 1-hour expiration window.

---

## 🔄 5-Step Professional Login Flow

1. **Step 1 – Main Login Page (`/login`)**:
   - SkillConnect Logo & Welcome banner
   - "Continue as User" primary action
   - Direct Customer and Provider shortcuts
   - Administrator Login portal entry link
2. **Step 2 – Role Selection (`/select-role`)**:
   - Customer Option (Icon, description, Login button, Register button)
   - Service Provider Option (Icon, description, Login button, Register button)
3. **Step 3 – Customer Login & Registration**:
   - Login: `/login/customer` (Email, Password, Remember Me, Forgot Password)
   - Registration: `/register/customer` (Full Name, Email, Phone, Password, Address, City, District, Profile Picture)
   - Authenticated redirect: `/customer/dashboard`
4. **Step 4 – Service Provider Login & Registration**:
   - Login: `/login/provider`
   - Registration: `/register/provider` (Personal info, Category, Skills, Experience, Bio, Location, Hourly Rate, Service Charges, Portfolio Work Images, Trade License Document)
   - Status: Accounts are created in **`pending`** status
   - Approval Gate: Pending providers are redirected to `/provider/verification-status` and cannot accept bookings until approved. Approved providers access `/provider/dashboard`.
5. **Step 5 – Administrator Secure Login**:
   - Route: `/admin/login`
   - Restricted dark console theme with security warnings
   - Seeded initial admin account via environment variables

---

## 📊 Database Schema (13 Mongoose Models)

1. **`User`**: Base identity (name, email, password, phone, role, status, avatar, address, resetPasswordToken, lastLogin).
2. **`ProviderProfile`**: Professional details (user ref, category, skills, experienceYears, bio, serviceLocation, hourlyRate, startingPrice, verificationStatus ['pending', 'verified', 'rejected'], rejectionReason, portfolio, ratings, stats).
3. **`Category`**: Service classifications (name, slug, description, icon, image, subcategories, isActive, sortOrder).
4. **`Service`**: Provider trade offerings (provider ref, category ref, title, description, price, priceUnit, durationHours, city, district, isActive).
5. **`Booking`**: Service appointments (bookingNumber, customer ref, provider ref, service ref, category ref, bookingDate, timeSlot, serviceAddress, status, paymentStatus, totalAmount).
6. **`Review`**: Feedback & ratings (booking ref, customer ref, provider ref, rating, comment, moderationStatus ['approved', 'pending_review', 'hidden']).
7. **`Complaint`**: Dispute management (complaintNumber, complainant ref, targetUser ref, booking ref, subject, description, priority, status, adminResponse).
8. **`Payment`**: Transaction records (transactionId, booking ref, customer ref, provider ref, amount, platformFee, providerPayout, status, paymentMethod).
9. **`Notification`**: Real-time user alerts (recipient ref, title, message, type, link, isRead).
10. **`Message`**: Direct communication records (sender ref, recipient ref, booking ref, content, read).
11. **`VerificationDocument`**: Provider trade proofs (provider ref, documentType, documentName, documentUrl, status, rejectionReason).
12. **`Favorite`**: Saved providers (customer ref, provider ref, unique compound index).
13. **`AdminActivityLog`**: Audit trails (admin ref, action, details, targetId, ipAddress, userAgent, timestamp).

---

## 🚀 API Endpoint Reference

### Public & Authentication (`/api/auth`)
- `POST /api/auth/register/customer` – Register customer account
- `POST /api/auth/register/provider` – Submit provider application (pending status)
- `POST /api/auth/login` – Customer & provider login (with role validation)
- `POST /api/auth/admin/login` – Dedicated administrator authentication
- `POST /api/auth/forgot-password` – Generate crypto reset token
- `PUT /api/auth/reset-password/:token` – Reset account password
- `GET /api/auth/me` – Retrieve authenticated session identity
- `PUT /api/auth/profile` – Update user profile & avatar
- `PUT /api/auth/change-password` – Authenticated password update

### Customer Operations (`/api/customer`) [Role: customer]
- `GET /api/customer/dashboard-stats` – Customer metrics, recent bookings & recommended providers
- `GET /api/customer/services` – Search services with category & keyword filters
- `GET /api/customer/bookings` – Customer appointment records
- `POST /api/customer/bookings` – Schedule service booking (verified providers only)
- `PUT /api/customer/bookings/:id/cancel` – Cancel pending appointment
- `GET /api/customer/favorites` & `POST /api/customer/favorites/toggle` – Manage favorite providers
- `GET /api/customer/reviews` & `POST /api/customer/reviews` – Submit review for completed job
- `GET /api/customer/complaints` & `POST /api/customer/complaints` – File dispute

### Service Provider Operations (`/api/provider`) [Role: provider]
- `GET /api/provider/dashboard-stats` – Provider metrics, verification status & job requests
- `GET /api/provider/profile` & `PUT /api/provider/profile` – Manage rates, skills & availability
- `GET /api/provider/bookings` – Filter bookings by pending, active, completed
- `PUT /api/provider/bookings/:id/status` – Accept (gated by verification), decline, complete
- `GET /api/provider/services` & `POST /api/provider/services` – Manage service catalog
- `POST /api/provider/portfolio` & `DELETE /api/provider/portfolio/:itemId` – Showcase gallery
- `POST /api/provider/verification-documents` – Upload trade proof / certificates
- `GET /api/provider/earnings` – Net payout breakdown & payment ledger

### Administrator Operations (`/api/admin`) [Role: admin]
- `GET /api/admin/dashboard-stats` – Real database statistics, KPIs, charts & queues
- `GET /api/admin/users` – Search, filter and list all users
- `PUT /api/admin/users/:id/status` – Suspend or reactivate user account
- `PUT /api/admin/users/:id` – Edit permitted user details
- `GET /api/admin/providers` – Inspect applicant profiles and trade credentials
- `PUT /api/admin/providers/:id/verify` – Approve or reject provider with reason
- `GET /api/admin/categories` – Manage categories and subcategories
- `POST /api/admin/categories` & `PUT /api/admin/categories/:id` – Add/Edit category
- `GET /api/admin/bookings` – Global booking management & monitoring
- `GET /api/admin/payments` – Complete payment ledger & commission revenue
- `GET /api/admin/reviews` & `PUT /api/admin/reviews/:id` – Moderate review content
- `GET /api/admin/complaints` & `PUT /api/admin/complaints/:id` – Dispute resolution
- `GET /api/admin/reports` – Business intelligence reports
- `GET /api/admin/settings` & `PUT /api/admin/settings` – Platform configuration
- `GET /api/admin/logs` – System security audit logs

---

## 🧪 Automated 12-Point Test Results

The automated test runner executes the 12 required scenarios against real MongoDB data:

| # | Verification Scenario | Tested Status | Result |
|---|----------------------|---------------|--------|
| 1 | Customer Registration & Login | 201 Created / 200 OK | **PASSED** |
| 2 | Provider Registration & Login (Pending State) | 201 Created / 200 OK | **PASSED** |
| 3 | Dedicated Admin Login & Rejection of Non-Admins | 200 OK / 403 Forbidden | **PASSED** |
| 4 | Customer Accessing Customer Dashboard | 200 OK (Stats Returned) | **PASSED** |
| 5 | Provider Accessing Provider Dashboard (Pending Flag) | 200 OK (Gated State) | **PASSED** |
| 6 | Admin Accessing Admin Dashboard | 200 OK (Platform KPIs) | **PASSED** |
| 7 | Customer Accessing Admin Routes | **403 Forbidden** | **PASSED** |
| 8 | Provider Accessing Admin Routes | **403 Forbidden** | **PASSED** |
| 9 | Unverified Provider Attempting to Accept Bookings | **403 Forbidden Blocked** | **PASSED** |
| 10 | Admin Approving Provider & Subsequent Acceptance | 200 OK (Verified) | **PASSED** |
| 11 | Unauthenticated Access to Protected Routes | **401 Unauthorized** | **PASSED** |
| 12 | Crypto Password Reset Flow (Token -> Reset -> Login) | 200 OK (Password Changed) | **PASSED** |

**Summary: 18 Assertions Tested — 18 Passed, 0 Failed.**

---

## 💻 How to Run the Application

### 1. Prerequisites
- Node.js v18+ (tested on Node v24)
- MongoDB running locally on port 27017 or remote URI in `.env`

### 2. Configure Environment (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/skillconnect
JWT_SECRET=skillconnect_super_secure_jwt_secret_key_2026_x89q2
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@skillconnect.com
ADMIN_PASSWORD=AdminSecure2026!
ADMIN_NAME=Platform Administrator
CLIENT_URL=http://localhost:5173
```

### 3. Seed Database & Admin Account
```bash
npm run seed
```

### 4. Run Test Suite
```bash
npm run test:auth
```

### 5. Start Servers
- **Backend**:
  ```bash
  cd backend && npm start
  ```
- **Frontend**:
  ```bash
  cd frontend && npm run dev
  ```
- Access Frontend at: `http://localhost:5173`
- Backend API at: `http://localhost:5000/api`

---

## 👥 Default Seeded Credentials for Testing

- **Administrator**: `admin@skillconnect.com` / `AdminSecure2026!`
- **Verified Provider**: `provider.verified@skillconnect.com` / `ProviderPass123!`
- **Pending Provider**: `provider.pending@skillconnect.com` / `ProviderPass123!`
- **Customer**: `customer@skillconnect.com` / `CustomerPass123!`
