# SkillConnect Administrator Setup & Governance Guide

## 1. Overview
The SkillConnect Administrator Console provides centralized executive management across the platform.

### Security Restrictions
- Public administrative registration is **strictly disabled**.
- Regular customer and provider registration endpoints cannot create or promote accounts to `role: 'admin'`.
- The initial administrator account is provisioned securely through an automated seed process driven by environment variables.
- All administrator logins and actions (provider approvals, suspensions, refund issuances, settings updates) are permanently recorded in the `AdminActivityLog` collection.

---

## 2. Administrator Environment Configuration
In `backend/.env`:

```env
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@skillconnect.com
ADMIN_USERNAME=admin
ADMIN_INITIAL_PASSWORD=AdminSecure2026!
```

---

## 3. Running the Administrator Seed Script

To seed the initial administrator account, run the dedicated seed script:

```bash
cd backend
node scripts/seedAdmin.js
```

Or from the root directory:
```bash
node run-tests.cjs
```

The script will:
1. Verify if an administrator account already exists.
2. If not found, hash the `ADMIN_INITIAL_PASSWORD` with `bcryptjs` (salt rounds: 10).
3. Create the user document with `role: 'admin'`, `status: 'active'`, and `isEmailVerified: true`.
4. Populate default core categories (Plumbing, Electrical, Carpentry, Cleaning, HVAC) if empty.
5. Log the seed event to `AdminActivityLog`.

---

## 4. Administrator Console Access
- **URL:** Navigate to `/admin/login` or `/login/admin`
- **Identifier:** Enter your Admin Email (`admin@skillconnect.com`) or Admin Username (`admin`)
- **Password:** Enter your master password (`AdminSecure2026!`)
- **Portal Redirect:** Upon successful verification, you will be redirected to `/admin/dashboard`.

---

## 5. 19 Core Administrative Capabilities

| # | Management Area | Route | Capabilities |
| :--- | :--- | :--- | :--- |
| **1** | **Dashboard Overview** | `/admin/dashboard` | 12 real-time database KPIs, revenue calculations, registration trends |
| **2** | **User Management** | `/admin/users` | View all users, inspect activity, filter by status, suspend or activate |
| **3** | **Customer Management** | `/admin/customers` | Review customer profiles, order history, total spent |
| **4** | **Provider Management** | `/admin/providers` | Comprehensive provider roster, trade ratings, completed jobs |
| **5** | **Provider Verification** | `/admin/verifications` | Review credentials, approve or reject provider applicants |
| **6** | **Category Management** | `/admin/categories` | Create, edit, activate, or archive service categories and icons |
| **7** | **Service Management** | `/admin/services` | Audit listed services, pricing tiers, and descriptions |
| **8** | **Booking Management** | `/admin/bookings` | View all platform bookings, override status, manage cancellations |
| **9** | **Payment Management** | `/admin/payments` | Audit transactions, issue refunds, view commission earnings |
| **10** | **Transaction History** | `/admin/transactions` | Full ledger of payments and payouts |
| **11** | **Reviews & Ratings** | `/admin/reviews` | Moderate feedback, remove abusive comments |
| **12** | **Complaint Management**| `/admin/complaints` | Dispute resolution between customers and providers |
| **13** | **Reports & Analytics** | `/admin/reports` | Export platform performance and revenue spreadsheets |
| **14** | **Notifications** | `/admin/notifications` | Send platform-wide broadcasts or targeted alerts |
| **15** | **Message Monitoring** | `/admin/messages` | Audit communications while respecting platform privacy policies |
| **16** | **Platform Settings** | `/admin/settings` | Commission rate (%), maintenance mode, branding, theme mode |
| **17** | **Admin Profile** | `/admin/profile` | Update admin account details and credentials |
| **18** | **Security & Activity Logs** | `/admin/logs` | Tamper-proof audit logs with IP addresses and actions |
| **19** | **Session & RBAC Guard**| System-Wide | Automatic session validation and unauthorized intrusion blocking |
