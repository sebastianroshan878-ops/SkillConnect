# File Upload Security & Magic Bytes Validation

## 1. Multi-Layer File Upload Defense
SkillConnect enforces strict validation on all uploaded files to protect against remote code execution, web shell injection, and directory traversal:

```mermaid
flowchart LR
    Upload["Client File Upload"] --> Memory["In-Memory Buffer (Multer)"]
    Memory --> SizeCheck{"Size <= 10MB?"}
    SizeCheck -- No --> RejectSize["Reject: Size Exceeded"]
    SizeCheck -- Yes --> MagicBytes{"Magic Bytes Valid?"}
    MagicBytes -- No --> RejectMagic["Reject: Forged File Signature"]
    MagicBytes -- Yes --> Hash["Calculate SHA-256 Hash"]
    Hash --> SafeName["Generate Random Crypto Filename"]
    SafeName --> Disk["Write to /secure_storage/documents/"]
```

## 2. Magic Byte Signatures Verified
- **PDF**: `%PDF-` (`0x25 0x50 0x44 0x46 0x2D`)
- **JPEG**: `0xFF 0xD8 0xFF`
- **PNG**: `0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A`
- **WebP**: `RIFF` ... `WEBP`

Renaming a dangerous executable or script file to `.pdf` or `.png` is immediately detected and rejected with HTTP 400.

## 3. Storage Isolation
Private documents (Aadhaar, IDs, CVs) are saved directly in `backend/secure_storage/documents/` — completely outside the public `/uploads/` directory. They can only be accessed through authenticated streaming endpoints or HMAC short-lived signed URLs.

