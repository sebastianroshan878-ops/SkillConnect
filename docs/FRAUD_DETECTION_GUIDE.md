# Fraud Detection & Duplicate Document Prevention

## 1. Attack Vectors Prevented
SkillConnect prevents common marketplace fraud patterns:
1. **Duplicate Account Creation**: Single individuals registering multiple accounts to manipulate ratings.
2. **Re-used Stolen Documents**: Unscrupulous providers using certificates or identity proofs downloaded from other websites.
3. **Phishing & Contact Harvesting**: Scrapers attempting to gather phone numbers from public marketplace profiles.

## 2. SHA-256 Document Fingerprinting
Every document is indexed by its SHA-256 cryptographic digest.
- When User B uploads a file previously submitted by User A, the verification service flags:
  `HIGH_RISK_POSSIBLE_TAMPERING_OR_DUPLICATE`.
- Alerts are immediately routed to the administrator verification queue (`GET /api/admin/fraud-alerts`).

## 3. Contact Detail Masking
Phone numbers and emails are hidden until a customer books a service and the provider accepts, preventing spam communication and off-platform solicitation.

