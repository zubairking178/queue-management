# SMS & Email Notification Setup Guide

## 🎯 What's New
Your Kiosk system now collects guest contact details and sends **SMS & Email notifications** when tickets are issued!

## ✨ Workflow

### 1. **Guest Visits Kiosk**
   - Clicks "ACTIVATE ZONE SCANNER"
   - Fills in contact form (Name, Phone, Email)
   - At least one contact method required (Phone OR Email)

### 2. **Face Scanning**
   - Camera detects guest
   - Face image captured & saved
   - Ticket generated automatically

### 3. **Notifications Sent**
   - **SMS**: "Your ticket A-001 is ready. Please proceed to Counter 2. Expected wait: 10 mins."
   - **Email**: Professional HTML email with ticket details

### 4. **20-Second Cooldown**
   - System prevents duplicate scanning
   - Auto-returns to home after cooldown

---

## 📧 Email Setup

### Option 1: Using Gmail (Recommended)
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Factor Authentication
3. Generate [App Password](https://myaccount.google.com/apppasswords)
4. Update `.env` file:
```
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_HOST_PASSWORD=your_16_char_app_password
DEFAULT_FROM_EMAIL=your_email@gmail.com
```

### Option 2: Using Any SMTP Server
Update `.env` with your email provider's SMTP settings:
```
EMAIL_HOST=your.emailprovider.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your_email@example.com
EMAIL_HOST_PASSWORD=your_password
```

### Testing Email (Console Mode - Default)
By default, emails print to console instead of sending:
- Great for development & testing
- No real email sent
- See output in Django terminal

---

## 📱 SMS Setup

### Using Twilio (Required for SMS)
1. Sign up free at [Twilio.com](https://www.twilio.com)
2. Get your numbers:
   - Account SID
   - Auth Token
   - Twilio Phone Number (e.g., +1234567890)
3. Update `.env` file:
```
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### Testing SMS (Without Twilio)
By default (if not configured):
- SMS logs to console with "[SMS]" prefix
- No real SMS sent
- Perfect for development

---

## 🗄️ Database

### New Table: `Person`
Stores guest contact information:
- Name
- Phone Number
- Email Address
- Face Data (Base64 encoded image)
- Created Timestamp

### Updated Ticket Tables
All ticket tables now have:
- `phone_number` field
- `email` field
- `user_photo` (face image)

---

## 🔧 Configuration Summary

### Environment Variables (.env)
```
# Email
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your_email@gmail.com
EMAIL_HOST_PASSWORD=your_app_password

# SMS Notification
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

### API Changes
**POST /api/batch-tickets/** now accepts:
```json
{
  "count": 1,
  "name": "John Doe",
  "phone_number": "+1 (555) 123-4567",
  "email": "john@example.com",
  "face_data": "base64_encoded_image"
}
```

### Frontend Changes
**Kiosk Component**:
- New contact form modal before scanning
- Face image capture during detection
- Contact data sent with ticket request
- Improved UI with form validation

---

## 📊 Testing Checklist

- [ ] Run both servers: `run it`
- [ ] Open Kiosk page
- [ ] Click "ACTIVATE ZONE SCANNER"
- [ ] Fill contact form (try phone only, email only, both)
- [ ] Submit form
- [ ] Position face in camera
- [ ] Check console for SMS/Email logs
- [ ] Verify ticket is generated
- [ ] Check cooldown timer (20 seconds)
- [ ] Confirm navigation to home page

---

## 🐛 Troubleshooting

### Emails Not Sending
1. Check `.env` EMAIL_BACKEND is `django.core.mail.backends.smtp.EmailBackend`
2. Verify email credentials
3. Check Django terminal for error messages
4. Gmail: Ensure app password is correct (16 characters)

### SMS Not Working
1. Ensure `TWILIO_ACCOUNT_SID` is set in `.env`
2. Check Twilio phone number format: `+1234567890`
3. Verify in Django terminal: `[SMS]` logs should appear
4. If not configured, will show mock SMS in console

### Camera Not Loading
1. Refresh page
2. Allow camera permissions when prompted
3. Check browser console (F12) for errors
4. Ensure `videoConstraints` are supported by camera

---

## 📝 Example Response

When ticket is generated:
```json
{
  "id": 1,
  "number": "A-001",
  "name": "John Doe",
  "phone": "+1 (555) 123-4567",
  "email": "john@example.com",
  "assigned_counter": 2,
  "waiting": 2,
  "est_time": "10 mins",
  "notifications_sent": {
    "sms": true,
    "email": true
  }
}
```

---

## 🎨 Frontend Form Validation
- Name: Optional
- Phone/Email: At least one required
- Email format validation included
- Real-time error messages

---

## 🚀 Next Steps
1. Configure email credentials in `.env`
2. (Optional) Set up Twilio for SMS
3. Test the complete workflow
4. Customize email template if needed
5. Deploy to production!
