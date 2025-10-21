# Clerk UI Configuration for LEA Browser

**Goal:** Match LEA's dark, minimalist aesthetic  
**Theme:** Pure black background, minimal borders, clean typography

---

## 🎨 **Quick Setup: Use Our Custom Theme**

Update your `app/layout.tsx` with this enhanced ClerkProvider configuration:

```typescript
<ClerkProvider
  signInUrl="/sign-in"
  signUpUrl="/sign-up"
  afterSignInUrl="/chat/new"
  afterSignUpUrl="/chat/new"
  appearance={{
    baseTheme: undefined, // Don't use Clerk's themes
    variables: {
      // Colors matching LEA's design system
      colorPrimary: '#FFFFFF',
      colorBackground: '#000000',
      colorInputBackground: '#0D0D0D',
      colorInputText: '#E8E8E8',
      colorText: '#E8E8E8',
      colorTextSecondary: '#6B6B6B',
      colorDanger: '#FF4444',
      colorSuccess: '#00FF00',
      
      // Typography
      fontFamily: 'var(--font-sans)',
      fontSize: '14px',
      fontWeight: {
        normal: 400,
        medium: 500,
        semibold: 600,
        bold: 700,
      },
      
      // Border & spacing
      borderRadius: '8px',
      spacingUnit: '1rem',
    },
    elements: {
      // Root container
      rootBox: 'mx-auto',
      
      // Main card
      card: 'bg-surface border border-border shadow-2xl',
      
      // Header
      headerTitle: 'text-text-primary text-xl font-medium',
      headerSubtitle: 'text-text-secondary text-sm',
      
      // Buttons
      formButtonPrimary: 
        'bg-text-primary text-background hover:bg-text-secondary transition-colors font-medium',
      
      // Social buttons (Google, etc.)
      socialButtonsBlockButton:
        'bg-surface border border-border text-text-primary hover:bg-surface-hover transition-colors',
      socialButtonsBlockButtonText: 'text-text-primary font-medium',
      
      // Input fields
      formFieldInput: 
        'bg-main-content border border-border text-text-primary focus:border-text-secondary transition-colors',
      formFieldLabel: 'text-text-secondary text-sm font-medium',
      
      // Links
      footerActionLink: 'text-text-primary hover:text-text-secondary transition-colors',
      
      // Divider
      dividerLine: 'bg-border',
      dividerText: 'text-text-tertiary text-xs uppercase tracking-wider',
      
      // Error messages
      formFieldErrorText: 'text-red-400 text-sm',
      
      // Footer
      footer: 'hidden', // Hide Clerk branding (Pro tier only, otherwise shows)
    },
  }}
>
```

---

## 📋 **Step-by-Step Configuration:**

### **Option 1: Update Code (Recommended)**

Replace the current ClerkProvider in `app/layout.tsx` with the code above.

### **Option 2: Clerk Dashboard (Alternative)**

If you prefer configuring in Clerk dashboard:

1. **Go to Clerk Dashboard** → Your App → "Customization" → "Appearance"

2. **Theme Settings:**
   ```
   Base Theme: None (custom)
   ```

3. **Color Variables:**
   ```
   Primary Color:           #FFFFFF
   Background:              #000000
   Input Background:        #0D0D0D
   Text Color:              #E8E8E8
   Secondary Text:          #6B6B6B
   Border Color:            #2A2A2A
   ```

4. **Typography:**
   ```
   Font Family: System (or import your font)
   Font Size: 14px
   Border Radius: 8px
   ```

5. **Layout:**
   ```
   Card Background: #0D0D0D
   Card Border: 1px solid #2A2A2A
   Button Style: Filled
   Input Style: Outlined
   ```

---

## 🎨 **Complete Layout.tsx with Custom Theme:**

Here's the full file:

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ClerkProvider } from '@clerk/nextjs';
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "LEA Browser - Local Environment Assistant",
  description: "ChatGPT/Claude-style interface enhanced with persistent memory, local file access, and superior RAG capabilities",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignInUrl="/chat/new"
      afterSignUpUrl="/chat/new"
      appearance={{
        variables: {
          // LEA's color scheme
          colorPrimary: '#FFFFFF',
          colorBackground: '#000000',
          colorInputBackground: '#0D0D0D',
          colorInputText: '#E8E8E8',
          colorText: '#E8E8E8',
          colorTextSecondary: '#6B6B6B',
          colorDanger: '#FF4444',
          
          // Typography
          fontFamily: 'var(--font-sans)',
          fontSize: '14px',
          
          // Borders
          borderRadius: '8px',
        },
        elements: {
          rootBox: 'mx-auto',
          card: 'bg-[#0D0D0D] border border-[#2A2A2A] shadow-2xl',
          headerTitle: 'text-[#E8E8E8] text-xl font-medium',
          headerSubtitle: 'text-[#6B6B6B] text-sm',
          formButtonPrimary: 
            'bg-white text-black hover:bg-gray-200 transition-colors font-medium',
          socialButtonsBlockButton:
            'bg-[#0D0D0D] border border-[#2A2A2A] text-[#E8E8E8] hover:bg-[#1A1A1A] transition-colors',
          socialButtonsBlockButtonText: 'text-[#E8E8E8] font-medium',
          formFieldInput: 
            'bg-[#1A1A1A] border border-[#2A2A2A] text-[#E8E8E8] focus:border-[#6B6B6B]',
          formFieldLabel: 'text-[#6B6B6B] text-sm font-medium',
          footerActionLink: 'text-[#E8E8E8] hover:text-[#6B6B6B]',
          dividerLine: 'bg-[#2A2A2A]',
          dividerText: 'text-[#4A4A4A] text-xs uppercase',
          formFieldErrorText: 'text-red-400 text-sm',
        },
      }}
    >
      <html lang="en">
        <body className={`${inter.variable} font-sans antialiased`}>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
```

---

## 🖼️ **What It Will Look Like:**

```
┌─────────────────────────────────────┐
│  Welcome back to LEA Browser        │  ← White text
│  Sign in to continue                │  ← Gray text
├─────────────────────────────────────┤
│                                     │
│  [ 🔵 Continue with Google        ] │  ← Dark card, white text
│                                     │
│  ─────────── or ───────────         │  ← Subtle divider
│                                     │
│  Email address                      │  ← Gray label
│  [                               ]  │  ← Dark input
│                                     │
│  [ Send verification code        ]  │  ← White button
│                                     │
│  Don't have an account? Sign up     │  ← Link
│                                     │
└─────────────────────────────────────┘
  Dark background (#000000)
  Card (#0D0D0D with subtle border)
  Minimalist, clean, matches LEA perfectly!
```

---

## 🔧 **Additional Customization:**

### **Sign-In Page Custom Styling:**

Update `app/(auth)/sign-in/[[...sign-in]]/page.tsx`:

```typescript
import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md">
        <SignIn 
          appearance={{
            variables: {
              colorPrimary: '#FFFFFF',
              colorBackground: '#000000',
              colorInputBackground: '#0D0D0D',
              colorText: '#E8E8E8',
              fontSize: '14px',
              borderRadius: '8px',
            },
            elements: {
              rootBox: 'mx-auto',
              card: 'bg-[#0D0D0D] border border-[#2A2A2A] shadow-2xl px-8 py-6',
              headerTitle: 'text-[#E8E8E8] text-2xl font-light tracking-wide',
              headerSubtitle: 'text-[#6B6B6B] text-sm mt-2',
              socialButtonsBlockButton: 
                'bg-[#1A1A1A] border border-[#2A2A2A] text-[#E8E8E8] hover:bg-[#262626] transition-all duration-200',
              formButtonPrimary: 
                'bg-white text-black hover:bg-gray-200 font-medium py-3 transition-all duration-200',
              formFieldInput: 
                'bg-[#1A1A1A] border border-[#2A2A2A] text-[#E8E8E8] focus:border-white focus:ring-1 focus:ring-white transition-all',
              formFieldLabel: 'text-[#6B6B6B] text-xs uppercase tracking-wider font-medium mb-2',
              footerActionLink: 'text-white hover:text-[#6B6B6B] transition-colors',
              identityPreviewText: 'text-[#E8E8E8]',
              identityPreviewEditButton: 'text-[#6B6B6B] hover:text-white',
            },
          }}
        />
      </div>
    </div>
  );
}
```

Same for `sign-up/page.tsx` (just change `SignIn` to `SignUp`).

---

## 🎯 **Recommended Clerk Settings Summary:**

**Sign-In Methods:**
```
✅ Email verification code (primary)
✅ Google OAuth (secondary)
❌ Everything else (skip for MVP)
```

**Profile Fields:**
```
✅ Email (required)
✅ First name
✅ Last name
❌ Phone (skip)
❌ Username (skip)
```

**Security:**
```
✅ Email verification required
✅ Rate limiting enabled
❌ MFA (add later)
```

---

## 📝 **Copy-Paste Ready:**

**For .env file:**
```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_key_here"
CLERK_SECRET_KEY="your_secret_here"
CLERK_WEBHOOK_SECRET=""  # Optional, leave empty for now
```

**For Clerk Dashboard:**
1. Enable: **Email verification code**
2. Enable: **Google**
3. Disable: Everything else
4. Save

**That's it!** ✨

---

## ⚡ **Quick Action Items:**

1. **Get Clerk Keys** (5 minutes)
   - Sign up at clerk.com
   - Create "LEA Browser" app
   - Copy API keys

2. **Configure Sign-In Methods** (2 minutes)
   - Enable: Email code
   - Enable: Google
   - Done!

3. **Add Keys to .env** (1 minute)
   - Paste keys
   - Save file

4. **Restart Server** (1 minute)
   - `pkill -f "next dev"`
   - `npm run dev`

5. **Test** (2 minutes)
   - Go to http://localhost:3000/sign-up
   - Should see beautiful dark theme!

**Total time: 11 minutes** ⏱️

---

**Want me to update the sign-in/sign-up page files with the enhanced styling?**

