# SkillConnect Data Privacy Policy & Compliance

## 1. Compliance Standards
SkillConnect complies with the **Digital Personal Data Protection (DPDP) Act of India** and global privacy standards.

## 2. Address & Location Privacy
- **No Public Street Addresses**: Exact residential street numbers and apartment details are masked by default across search and discovery APIs.
- **Approximate Service Area**: Only the locality, town, district, state, and calculated Haversine distance are shown publicly (e.g., `Ulikkal, Kannur, Kerala • 1.4 km away`).
- **Consent-Based Sharing**: Full addresses and direct contact numbers are shared exclusively between customer and provider once an appointment booking is confirmed.

## 3. User Privacy Controls
Users can configure their privacy settings via `PUT /api/auth/privacy-settings`:
- `hideExactAddress`: Enforces address masking on all public cards.
- `showPhoneToClients`: Prevents phone disclosure prior to confirmed bookings.
- `showEmailToClients`: Restricts email exposure to confirmed bookings.
- `allowLocationDiscovery`: Controls visibility in geospatial "Near Me" radius queries.

## 4. Right to Data Portability (Data Export)
- Route: `GET /api/auth/export-data`
- Delivers an encrypted, comprehensive JSON archive of user account details, booking history, submitted reviews, complaints, and document metadata.

## 5. Right to Erasure (Account Deletion)
- Route: `POST /api/auth/delete-account`
- Requires password verification.
- Marks account as `deactivated`, increments `tokenVersion` to revoke active sessions, and queues personal records for irreversible deletion according to data retention schedules.

