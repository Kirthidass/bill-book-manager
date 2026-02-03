# SMS Testing Guide

## How to Test SMS Notifications

### 1. **Via Order Creation**
- Navigate to Orders page
- Click "New Order"
- Fill in:
  - Order Number: TEST-001
  - Supplier Name: Test Supplier
  - **Supplier Contact: 9876543210** (important!)
  - Add at least one item
- Click "Create Order"
- Check console (F12) for SMS notification log

### 2. **Via Status Change**
- Create an order (or use existing)
- Click "Mark Shipped" button
- Check console for SMS notification
- Click "Mark Delivered"
- Check console again for delivery SMS

### 3. **Via SMS Button**
- On any order card with supplier contact
- Click the MessageSquare icon (💬)
- Check console for SMS log
- Toast notification will confirm

## Expected Console Output

When SMS is sent successfully, you should see:

```
📱 =============== SMS NOTIFICATION ===============
📞 To: 9876543210
📦 Order: TEST-001
📋 Status: Shipped
💬 Message: Dear Test Supplier,

Your order TEST-001 has been SHIPPED.
Expected delivery: 1/15/2026

Track your order for updates.

- Bill Book Manager
================================================
```

## Troubleshooting

### SMS Not Showing in Console
1. **Open DevTools**: Press F12 or right-click → Inspect
2. **Go to Console tab**
3. **Clear console**: Click trash icon
4. **Try sending SMS again**
5. **Look for** 📱 icon in logs

### No Toast Notification
- Check if Toaster component is properly mounted in App.jsx
- Verify showSuccess/showError functions are working
- Check browser console for errors

### Phone Number Validation Failed
Valid formats:
- ✅ 9876543210 (Indian 10-digit)
- ✅ +919876543210 (International)
- ❌ 123456 (too short)
- ❌ abc123 (contains letters)

## Production Setup (Real SMS)

To enable actual SMS sending:

1. **Choose SMS Provider:**
   - Twilio (easiest)
   - AWS SNS
   - MSG91 (India)
   - Fast2SMS (India)

2. **Get API Credentials:**
   - Sign up with provider
   - Get Account SID & Auth Token

3. **Update src/services/sms.js:**
   - Uncomment the production code section
   - Replace placeholders with your credentials
   - Test with real phone number

4. **Environment Variables:**
   Add to .env:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=your_twilio_number
   ```

## Current Status

✅ SMS Mock Implementation Working
✅ Console Logging Active
✅ Toast Notifications Working
✅ Phone Validation Working
⏳ Production SMS (Needs API Integration)
