# SkillConnect Login & Registration Flow Architecture

## 1. Complete Authentication Journey

SkillConnect features a multi-step, unified authentication flow designed to prevent role confusion and ensure clean role-based onboarding.

```mermaid
flowchart TD
    Step1["STEP 1: Main Login Page (/login)"] --> UserChoice{"User Action"}
    
    UserChoice -- "Continue as User" --> Step2["STEP 2: Role Selection (/select-role)"]
    UserChoice -- "Customer Login" --> Step3["STEP 3: Customer Login (/login/customer)"]
    UserChoice -- "Provider Login" --> Step4["STEP 4: Provider Login (/login/provider)"]
    UserChoice -- "Administrator Login" --> Step5["STEP 5: Admin Login (/admin/login)"]
    UserChoice -- "Continue with Google" --> GoogleOAuth["Official Google Identity Flow"]

    Step2 -- "Customer Card" --> CustomerPortalChoice{"Action"}
    CustomerPortalChoice -- "Sign In" --> Step3
    CustomerPortalChoice -- "Register" --> CustomerReg["Customer Registration (/register/customer)"]

    Step2 -- "Provider Card" --> ProviderPortalChoice{"Action"}
    ProviderPortalChoice -- "Sign In" --> Step4
    ProviderPortalChoice -- "Register" --> ProviderReg["Provider Registration (/register/provider)"]

    Step3 --> CustomerDash["Customer Dashboard (/customer/dashboard)"]
    CustomerReg --> CustomerDash

    Step4 --> CheckVerification{"Is Approved?"}
    CheckVerification -- Yes --> ProviderDash["Provider Dashboard (/provider/dashboard)"]
    CheckVerification -- No (Pending) --> ProviderPending["Verification Status Page (/provider/verification-status)"]

    ProviderReg --> ProviderPending

    Step5 --> AdminDash["Administrator Console (/admin/dashboard)"]
```

---

## 2. Step-by-Step Flow Breakdown

### STEP 1 — Main Login Page (`/login`)
- **Visuals:** Apple logo badge with gradient, SF Pro typography, "Welcome to SkillConnect", theme switcher.
- **Actions:**
  - **Continue as User:** Primary button leading to Step 2 role selector.
  - **Customer Login & Provider Login:** Fast-path buttons for returning users.
  - **Continue with Google:** One-click OAuth login.
  - **Create Account Link:** Redirects to role selector.
  - **Administrator Login:** Discreet security link at bottom of container.

---

### STEP 2 — User Role Selection (`/select-role`)
Displays two curated Apple-style cards:
1. **Option A: Customer (Homeowner & Client)**
   - Professional User Icon
   - Clear description of hiring and booking benefits
   - "Customer Login" button
   - "Customer Register" button
2. **Option B: Service Provider (Tradesperson & Professional)**
   - Professional Briefcase Icon
   - Description of lead generation, scheduling, and verified status
   - "Provider Login" button
   - "Provider Register" button

---

### STEP 3 — Customer Sign In & Registration

#### Customer Login (`/login/customer`)
- Identifier: Email Address or Username
- Password with Show/Hide toggle
- Remember Me checkbox
- Forgot Password link
- Sign in with Google option
- Redirects on success to `/customer/dashboard`

#### Customer Registration (`/register/customer`)
- Full Name
- Optional Username
- Email Address
- Phone Number
- Password & Confirm Password
- Location: Street, City, District, State, Postal Code
- Profile Picture (optional)
- Redirects on success to `/customer/dashboard`

---

### STEP 4 — Service Provider Sign In & Registration

#### Provider Login (`/login/provider`)
- Identifier: Email Address or Username
- Password with Show/Hide toggle
- Remember Me checkbox
- Forgot Password link
- Sign in with Google option
- Verification Check:
  - If verified &rarr; `/provider/dashboard`
  - If pending &rarr; `/provider/verification-status`

#### Provider Registration (`/register/provider`)
Multi-section comprehensive application:
1. **Personal Information:** Full Name, Username, Email, Phone, Password, Profile Avatar.
2. **Professional Information:** Primary Category, Skills, Work Experience, Hourly Rate, Service Charges, Bio, Service Location (Street, City, District, State, Postal Code).
3. **Portfolio & Verification:** Multi-file upload of previous work samples, portfolio description, optional trade certificates / ID proofs.
- Post-registration: Account is initialized in `pending` status. Provider is redirected to `/provider/verification-status` with booking capabilities restricted until approved by an administrator.

---

### STEP 5 — Administrator Login (`/admin/login` or `/login/admin`)
- Independent, high-security login gateway.
- Accepts Admin Email or Admin Username and master password.
- No public registration link.
- Redirects authenticated administrators to `/admin/dashboard`.
