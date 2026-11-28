# SkillConnect Google OAuth 2.0 Integration & Setup Guide

## 1. Overview
SkillConnect provides actual Google OAuth 2.0 authentication for fast, one-click sign-in and sign-up. 

### Security Highlights
- **No Password Exposure:** Users never enter their Google password inside SkillConnect.
- **Backend Verification:** Identity tokens or OAuth access tokens are verified against official Google APIs (`google-auth-library` or `googleapis.com/oauth2/v3/userinfo`).
- **Automatic Account Provisioning / Linking:**
  - If a user with the verified Google email already exists, their account is securely linked to their `googleId`.
  - If no account exists, a new verified account is created under the requested role (`customer` or `provider`).
- **Application JWT Generation:** Once authenticated via Google, SkillConnect issues its own standard, encrypted JWT session token.

---

## 2. Setting Up Google Cloud Console Credentials

### Step 1: Create a Project in Google Cloud
1. Visit the [Google Cloud Console](https://console.cloud.google.com/).
2. Click the project dropdown and select **New Project**.
3. Name your project (e.g., `SkillConnect Platform`) and click **Create**.

### Step 2: Configure the OAuth Consent Screen
1. Navigate to **APIs & Services** &rarr; **OAuth consent screen**.
2. Select **External** as User Type and click **Create**.
3. Fill in the required details:
   - **App name:** `SkillConnect`
   - **User support email:** Your email address
   - **Developer contact information:** Your email address
4. Under **Scopes**, add the standard OpenID scopes:
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `openid`
5. Save and continue. For local development, add your test email under **Test users**.

### Step 3: Create OAuth 2.0 Client Credentials
1. Navigate to **APIs & Services** &rarr; **Credentials**.
2. Click **+ Create Credentials** &rarr; **OAuth client ID**.
3. Choose Application type: **Web application**.
4. Set Name: `SkillConnect Web Client`.
5. Under **Authorized JavaScript origins**, add:
   - `http://localhost:5173`
   - `http://localhost:5000`
   - `http://127.0.0.1:5173`
   - (Your production domain, e.g., `https://skillconnect.com`)
6. Under **Authorized redirect URIs**, add:
   - `http://localhost:5173`
   - `http://localhost:5000/api/auth/google/callback`
   - (Your production callback URL)
7. Click **Create**.
8. Copy the generated **Client ID** and **Client Secret**.

---

## 3. Configuring Environment Variables

### In `frontend/.env`
```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_URL=http://localhost:5000
```

### In `backend/.env`
```env
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

---

## 4. Local Testing & Graceful Fallback Mode

If Google OAuth credentials have not yet been placed in `.env`:
1. The Google button displays an informative setup card explaining how to configure `VITE_GOOGLE_CLIENT_ID`.
2. Standard email and username password authentication continues to work normally.
3. For immediate development verification, click **Test Google Auth (Dev Demo)** on the sign-in form to simulate a verified Google payload end-to-end.
