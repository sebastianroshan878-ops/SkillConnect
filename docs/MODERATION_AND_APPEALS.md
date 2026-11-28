# Moderation, Complaints & Appeals Process

## 1. Complaint & Incident Reporting
Customers and providers can report suspicious accounts, misleading pricing, or unprofessional behavior directly via `/api/customer/complaints` or `/api/customer/reports`.

## 2. Service Listing Moderation
Administrators can moderate any marketplace listing via `PUT /api/admin/services/:id/moderate`:
- `approved`: Active and discoverable in search results.
- `hidden`: Hidden from search due to investigation or policy violation.
- `rejected`: Ineligible for discovery.

## 3. Account Suspension & Ban Appeals
- Banning an account (`POST /api/admin/users/:id/ban`) immediately revokes all authentication tokens by incrementing `tokenVersion`.
- Users attempting to access the platform with a banned session receive HTTP 403 with the recorded administrative reason.
- Users wishing to appeal a suspension can submit a formal review request to `support@skillconnect.com`.

