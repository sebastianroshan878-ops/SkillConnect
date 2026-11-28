# Administrator Verification & Audit Guide

## 1. Accessing the Verification Center
Administrators access the queue at `/admin/verifications` (powered by `GET /api/admin/verifications`).

## 2. Reviewing Submissions
For each applicant, administrators inspect:
1. **Provider Profile**: Contact details, service category, experience, and service locality.
2. **AI Authenticity Report**:
   - Confidence score (0-100%).
   - Extracted text snippets & detected names.
   - Duplicate hash alerts (highlighting cross-account duplicate documents).
   - Inconsistency warnings.
3. **Private Document Preview**: Authenticated inline preview streaming the document via short-lived HMAC signed tokens (`/api/documents/:id/view?token=...`).

## 3. Decision Outcomes
- **Approve**: Provider verification status becomes `verified`. Grants permission to receive and accept bookings.
- **Reject**: Provider status becomes `rejected`. Requires detailed rejection reason provided to the user.
- **Request Additional Information**: Changes status to `additional_info_required` and delivers instructions to the provider.
- **Mark Expired**: Automatically marks credential expired.

## 4. Immutable Audit Logging
Every action records:
- Administrator ID & Email
- Action type (`VERIFICATION_APPROVE`, `VERIFICATION_REJECT`, etc.)
- Previous and new status
- Rejection reason / Audit notes
- Timestamp & Request IP address in `AdminActivityLog`

