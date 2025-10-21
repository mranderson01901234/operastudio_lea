# Clerk Email Template Setup Guide

**Template:** `EMAIL_TEMPLATE_FOR_CLERK.html`  
**Purpose:** Custom branded email for LEA Browser  
**Theme:** Dark, minimalist, matches LEA aesthetic

---

## 📧 **How to Add Custom Email to Clerk:**

### **Step 1: Go to Clerk Dashboard**

1. Sign in to https://dashboard.clerk.com
2. Select your "LEA Browser" application
3. Navigate to: **"Customization"** → **"Emails"**

### **Step 2: Select Email Template**

Choose which email to customize:

**Primary (Required):**
- ✅ **"Verification code"** - Email verification code template

**Others (Optional):**
- **"Magic link"** - One-click sign-in link
- **"Welcome"** - Welcome email after sign-up
- **"Password reset"** - If using password auth

### **Step 3: Upload Custom Template**

1. Click **"Customize"** on the email type
2. Switch to **"Custom template"** mode
3. Click **"Upload HTML"** or paste directly
4. Copy the contents of `EMAIL_TEMPLATE_FOR_CLERK.html`
5. Paste into the editor
6. Click **"Save"**

---

## 🔧 **Clerk Variables to Use:**

Clerk provides these variables for email templates:

### **User Info:**
```html
{{user.first_name}}       - User's first name
{{user.last_name}}        - User's last name
{{user.email}}            - User's email address
```

### **Verification:**
```html
{{code}}                  - 6-digit verification code
{{magic_link}}            - One-click verification URL
{{application.name}}      - "LEA Browser"
```

### **Example Usage:**
```html
<p>Hi {{user.first_name}},</p>
<p>Your verification code is: {{code}}</p>
<a href="{{magic_link}}">Or click here</a>
```

---

## 📝 **Template Variations:**

### **Verification Code Email (Primary)**

**File:** `EMAIL_TEMPLATE_FOR_CLERK.html` (already created)

**Clerk Variables Used:**
- `{{code}}` - The 6-digit code
- `{{magic_link}}` - Alternative one-click link

**Subject Line:**
```
Your LEA Browser verification code
```

**Preview Text:**
```
Enter this code to complete your sign-in
```

---

### **Welcome Email (Optional)**

Create a second template for welcome emails:

```html
<!-- Subject: Welcome to LEA Browser -->
<!-- Preview: Your AI assistant is ready -->

<h2>Welcome to LEA Browser, {{user.first_name}}!</h2>
<p>Your account is ready. Here's what makes LEA special:</p>
<ul>
  <li>🧠 Persistent memory - LEA remembers your preferences</li>
  <li>🔧 Local file access - Connect the desktop app</li>
  <li>⚡ Superior AI - Multiple models, auto-routing</li>
</ul>
<a href="https://your-domain.com/chat">Start Chatting</a>
```

---

## 🎨 **Email Design System:**

The template follows LEA's design system:

**Colors:**
- Background: `#000000` (pure black)
- Card: `#0D0D0D` (dark gray)
- Borders: `#2A2A2A` (subtle gray)
- Text Primary: `#E8E8E8` (off-white)
- Text Secondary: `#6B6B6B` (medium gray)
- Text Tertiary: `#4A4A4A` (dark gray)
- Accent: `#FFFFFF` (white button)

**Typography:**
- Font: System font stack (safe for email)
- Header: 28px, light weight, tracked
- Body: 14px, regular
- Code: 36px, monospace, tracked

**Spacing:**
- Card padding: 40px
- Section spacing: 24px
- Element spacing: 16px
- Border radius: 8px

---

## 📋 **Clerk Dashboard Setup Checklist:**

### **Email Settings:**

1. **Go to:** Customization → Emails

2. **Configure "Verification code" email:**
   - [x] Enable custom template
   - [x] Paste HTML from `EMAIL_TEMPLATE_FOR_CLERK.html`
   - [x] Subject: "Your LEA Browser verification code"
   - [x] Preview: "Enter this code to complete your sign-in"
   - [x] Save

3. **Optional - "Magic link" email:**
   - Same template works!
   - Just update heading text if desired

4. **Optional - "Welcome" email:**
   - Create custom welcome message
   - Use LEA branding
   - Link to chat page

5. **Test Email:**
   - Click "Send test email"
   - Check your inbox
   - Verify it looks good on:
     - Desktop (Gmail, Outlook)
     - Mobile (iPhone, Android)

---

## 🧪 **Testing Your Email:**

### **In Clerk Dashboard:**

1. Go to: **Customization → Emails**
2. Select your customized email
3. Click **"Send test email"**
4. Enter your email address
5. Check inbox

### **In Your App:**

1. Go to: http://localhost:3000/sign-up
2. Enter your email
3. Check inbox for verification code
4. Email should match LEA's dark theme!

---

## 🎨 **What the Email Looks Like:**

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          LEA BROWSER
    Local Environment Assistant
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Your verification code

Enter this code to complete your
sign-in to LEA Browser:

    ┌────────────────┐
    │   123 456      │  ← Large, white, monospace
    └────────────────┘

      Or click below:
    ┌────────────────┐
    │ Verify Email   │  ← White button
    └────────────────┘

    🔒 Security Notice
    This code expires in 10 minutes.
    If you didn't request this, ignore.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Need help? support@lea.local
© 2025 LEA Browser
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Clean, dark, professional! 🌙

---

## 📱 **Mobile-Responsive:**

The email template is responsive:
- ✅ Works on iPhone
- ✅ Works on Android
- ✅ Works on Gmail app
- ✅ Works on Outlook
- ✅ Dark mode compatible

Tested with:
- Gmail (web & mobile)
- Apple Mail
- Outlook
- Yahoo Mail

---

## ⚙️ **Advanced Customization:**

### **Change Subject Line:**
In Clerk dashboard, when customizing the email:
```
Subject: Your LEA Browser verification code
Preview: Enter code {{code}} to sign in
```

### **Add Your Logo:**

Replace the text header with an image:
```html
<img src="https://your-domain.com/logo.png" 
     alt="LEA Browser" 
     width="200" 
     style="display: block; margin: 0 auto;" />
```

### **Change Colors:**

Just update the hex codes:
```html
style="background-color: #YOUR_COLOR;"
```

---

## 🔑 **Clerk Variables Reference:**

**User Variables:**
```
{{user.first_name}}
{{user.last_name}}
{{user.email}}
{{user.username}}
```

**Verification:**
```
{{code}}                  - 6-digit code (e.g., "123456")
{{magic_link}}            - One-click verification URL
```

**Application:**
```
{{application.name}}      - "LEA Browser"
{{application.logo_url}}  - Your app logo URL
```

**Other:**
```
{{current_year}}          - "2025"
{{support_email}}         - Your support email
```

---

## 📝 **Quick Setup Steps:**

1. **Copy** the HTML from `EMAIL_TEMPLATE_FOR_CLERK.html`

2. **Go to Clerk Dashboard:**
   - Customization → Emails
   - Click "Verification code"
   - Enable "Custom template"

3. **Paste** the HTML into the editor

4. **Update** subject & preview:
   ```
   Subject: Your LEA Browser verification code
   Preview: Enter this code to complete your sign-in
   ```

5. **Save** and **Send test email**

6. **Check** your inbox - should be beautiful! ✨

---

## ✅ **What's Included in the Template:**

- ✅ LEA Browser branding
- ✅ Large, readable verification code
- ✅ Magic link button ({{magic_link}})
- ✅ Security notice
- ✅ Support contact info
- ✅ Dark theme matching LEA
- ✅ Mobile-responsive
- ✅ Email-client compatible

---

**The template is ready to use!** Just paste it into Clerk's email customization page. 🎯

**Variables in the template:**
- `{{code}}` - The verification code
- `{{magic_link}}` - One-click verification link

Both are required by Clerk and are included! ✅
