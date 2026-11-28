# AI-Assisted Document Verification Workflow

## 1. Automated Analysis Engine
When a document is uploaded, the backend verification pipeline executes deterministic OCR and NLP checks via `backend/services/aiVerificationService.js`.

```mermaid
sequenceDiagram
    autonumber
    actor Provider as Service Provider
    participant API as /api/documents/upload
    participant Storage as Secure Disk (/secure_storage/)
    participant AI as AI Verification Engine
    participant DB as MongoDB

    Provider->>API: Upload Document (PDF / Image)
    API->>API: Validate Magic Bytes & Calc SHA-256
    API->>Storage: Store with safe random filename
    API->>AI: analyzeDocumentAuthenticity()
    AI->>AI: Extract Text (pdf-parse / OCR)
    AI->>DB: Check fileHash duplicates across DB
    AI->>AI: Fuzzy match name with Provider name
    AI->>AI: Extract validity dates & resume sections
    AI-->>API: Structured AI Verification Report
    API->>DB: Save Document with AI Report
    API-->>Provider: Upload Success & Preview Token
```

## 2. Cross-Verification Capabilities
- **Fuzzy Name Matching**: Dice coefficient bigram algorithm matching extracted text against `User.name`. Flags discrepancies when similarity is low.
- **SHA-256 Duplicate Hash Detection**: Searches every document ever registered. If an identical file was submitted by another user, raises a `HIGH_RISK_POSSIBLE_TAMPERING_OR_DUPLICATE` alert.
- **Date Extraction**: Identifies issue and expiration dates to flag expired credentials.
- **Resume Section Extraction**: Confirms presence of Contact Information, Work History, Education, and Trade Skills.

## 3. Human Oversight Principle
> **CRITICAL ARCHITECTURAL RULE**: AI verification reports provide structured decision-support evidence to human administrators. The AI **never** automatically approves or auto-rejects a provider without explicit administrator review.

