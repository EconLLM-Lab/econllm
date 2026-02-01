

## Password Reset Feature Using Native Authentication

This plan implements password reset using the built-in authentication system, requiring no external email services.

### How It Works

1. User clicks "Forgot password?" on the login page
2. User enters their email on a reset request page
3. The system sends a password reset email automatically
4. User clicks the link in their email, which redirects them to the app
5. User enters their new password and it's updated

### Files to Create

**1. Forgot Password Page** (`src/pages/admin/ForgotPassword.tsx`)
- Simple form with email input
- Calls `supabase.auth.resetPasswordForEmail()` with redirect URL
- Shows success message after submission

**2. Reset Password Page** (`src/pages/admin/ResetPassword.tsx`)
- Form with new password and confirm password fields
- Validates passwords match and meet requirements
- Calls `supabase.auth.updateUser()` to set new password
- Redirects to login on success

### Files to Modify

**1. Login Page** (`src/pages/admin/Login.tsx`)
- Add "Forgot password?" link below the form

**2. App Router** (`src/App.tsx`)
- Add routes for `/admin/forgot-password` and `/admin/reset-password`

**3. Auth Context** (`src/contexts/AuthContext.tsx`)
- Add `resetPassword()` function for requesting reset emails
- Add `updatePassword()` function for setting new password

### Technical Details

The redirect URL will be set to `window.location.origin + '/admin/reset-password'` so that when users click the email link, they land on the password update page with the necessary tokens in the URL hash.

