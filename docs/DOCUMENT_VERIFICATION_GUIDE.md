# Document Verification Guide for Service Providers

## 1. Overview
To ensure consumer trust and prevent unqualified service delivery, service providers must submit valid identification and trade documents before accepting customer bookings.

## 2. Permitted Document Categories
1. **Identity Proof**: Aadhaar Card, Indian Voter ID, Passport, or Driving License.
2. **Address Proof**: Utility electricity bill, piped gas bill, or registered rental lease.
3. **Resume / CV**: Professional PDF curriculum vitae outlining trade experience and qualifications.
4. **Trade Licenses**: Electrical inspectorate wireman license, municipal contractor license, plumber certificate.
5. **Experience & Skill Certificates**: Apprenticeship records, technical institute diplomas (e.g., ITI, polytechnic), and verified client letters.

## 3. Submission Lifecycle & Statuses
Documents transition through the following 8 states:
1. `not_submitted` - Initial registration state.
2. `pending_review` - Uploaded by provider, queued for analysis.
3. `automated_checks_completed` - Magic bytes validated, SHA-256 hash calculated, text extracted.
4. `under_manual_review` - Flagged for elevated administrator scrutiny (e.g. duplicate hash alert).
5. `additional_info_required` - Administrator requested clearer scan or supplemental document.
6. `verified` - Formally approved by admin; grants provider booking rights.
7. `rejected` - Document denied with detailed administrative reasoning.
8. `expired` - Document past its legal validity date.

