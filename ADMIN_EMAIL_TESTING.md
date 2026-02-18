# Admin Email Dashboard - Quick Testing Guide

## Quick Start (5 minutes)

### Step 1: Log in as Admin
```bash
# Register an admin user (if not already done)
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@pharmacy.com",
    "password": "admin123",
    "role": "ADMIN"
  }'

# Then login to get JWT token
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@pharmacy.com",
    "password": "admin123"
  }'

# Save the accessToken from response
export TOKEN="your_jwt_token_here"
```

### Step 2: View Dashboard Summary
Quick health check - shows today's email stats:
```bash
curl -X GET http://localhost:5000/api/v1/admin/dashboard-summary \
  -H "Authorization: Bearer $TOKEN"
```

**Expected output**:
```json
{
  "status": "success",
  "data": {
    "emailsSentToday": 5,
    "emailsFailedToday": 0,
    "adminCount": 1,
    "lastFailureAt": null,
    "lastFailureReason": null
  }
}
```

### Step 3: View All Email Logs
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

### Step 4: Trigger a New Email
Register a new user to generate a welcome email:
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New User",
    "email": "newuser@example.com",
    "password": "password123",
    "role": "STAFF"
  }'

# Then check logs again
curl -X GET http://localhost:5000/api/v1/admin/email-logs?templateUsed=authEmail \
  -H "Authorization: Bearer $TOKEN"
```

---

## Test Scenarios

### Scenario 1: Test Welcome Email on Registration
**Objective**: Verify welcome emails are sent to new users

**Steps**:
1. Check SMTP is configured in `.env` (or emails will be console-logged)
2. Register a new user:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Jane Doe","email":"jane@test.com","password":"pass123","role":"STAFF"}'
   ```
3. Check email log:
   ```bash
   curl -X GET "http://localhost:5000/api/v1/admin/email-logs?templateUsed=authEmail&status=sent" \
     -H "Authorization: Bearer $TOKEN"
   ```

**Expected**: One email log with status=`sent`, templateUsed=`authEmail`, to=`jane@test.com`

---

### Scenario 2: Test Low Stock Alert
**Objective**: Verify low stock alerts trigger after sales

**Prerequisites**:
- Database must have: Drug with minReorderLevel=10, PurchaseBatch with quantityRemaining=15
- Admin user exists

**Steps**:
1. Get a valid drug ID and admin token
2. Process a sale that reduces stock below reorder point:
   ```bash
   curl -X POST http://localhost:5000/api/v1/sales \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "items": [{
         "drugId": "drug-123",
         "quantity": 8,
         "sellingPrice": 50
       }]
     }'
   ```
3. Check for low stock alert emails:
   ```bash
   curl -X GET "http://localhost:5000/api/v1/admin/email-logs?templateUsed=lowStockAlert" \
     -H "Authorization: Bearer $TOKEN"
   ```

**Expected**: Email log appears with templateUsed=`lowStockAlert`, status=`sent`, sent to admin email

---

### Scenario 3: Test Email Delivery Stats
**Objective**: View email health metrics

**Steps**:
```bash
# Get stats for last 7 days
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/stats?days=7" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**:
```json
{
  "status": "success",
  "data": {
    "summary": {
      "period": "Last 7 days",
      "total": 5,
      "sent": 5,
      "failed": 0,
      "pending": 0,
      "successRate": "100.00%",
      "failureRate": "0.00%"
    },
    "topFailureReasons": [],
    "emailsByTemplate": [
      { "template": "authEmail", "count": 5 }
    ],
    "dailyStats": [...]
  }
}
```

---

### Scenario 4: Test Template Performance
**Objective**: See which email templates have issues

**Steps**:
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/templates" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**:
```json
{
  "status": "success",
  "data": {
    "templates": [
      {
        "template": "authEmail",
        "total": 5,
        "sent": 5,
        "failed": 0,
        "pending": 0,
        "successRate": "100.00%"
      }
    ]
  }
}
```

---

### Scenario 5: Test Failed Email Retrieval
**Objective**: Find and troubleshoot failed emails

**Steps**:
1. Manually set a log to failed status (or intentionally trigger a failure):
   ```bash
   # This would happen automatically if SMTP is misconfigured
   ```

2. Get failed emails:
   ```bash
   curl -X GET "http://localhost:5000/api/v1/admin/email-logs/failed" \
     -H "Authorization: Bearer $TOKEN"
   ```

**Expected**: Returns array of failed email logs with `failureReason` field populated

---

### Scenario 6: Test Filtering and Pagination
**Objective**: Verify advanced filtering works

**Steps**:
```bash
# Filter by status and template
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?status=sent&templateUsed=authEmail&limit=5&offset=0" \
  -H "Authorization: Bearer $TOKEN"

# Filter by recipient
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?to=admin@pharmacy.com" \
  -H "Authorization: Bearer $TOKEN"

# Filter by date range
curl -X GET "http://localhost:5000/api/v1/admin/email-logs?startDate=2025-02-15T00:00:00Z&endDate=2025-02-17T23:59:59Z" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected**: Logs filtered correctly based on parameters

---

### Scenario 7: Test Authorization (Non-Admin Access)
**Objective**: Verify admin-only endpoints reject non-admin users

**Steps**:
1. Register a STAFF user:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Staff","email":"staff@test.com","password":"pass123","role":"STAFF"}'
   ```

2. Login as staff and try to access admin endpoint:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"staff@test.com","password":"pass123"}'

   export STAFF_TOKEN="staff_jwt_token"

   curl -X GET "http://localhost:5000/api/v1/admin/email-logs" \
     -H "Authorization: Bearer $STAFF_TOKEN"
   ```

**Expected**: 403 Forbidden error:
```json
{
  "status": "error",
  "message": "You do not have permission to perform this action"
}
```

---

## Email Log Inspection via Database

### View email logs directly in Prisma Studio:
```bash
npx prisma studio
```
Then navigate to `EmailLog` table in the UI.

### Or via raw SQL:
```bash
psql -U postgres -d zenith_hack -c "SELECT id, to, subject, status, \"sentAt\", \"failureReason\" FROM email_logs ORDER BY \"createdAt\" DESC LIMIT 20;"
```

---

## Troubleshooting

### Emails Not Sending (Status=Pending or Console Output Only)
**Cause**: SMTP not configured

**Fix**:
1. Check `.env` has SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD
2. For Gmail, use App Password (not your regular Gmail password)
3. Restart backend: `npm run dev`
4. Check console for `[EMAIL] Nodemailer configured successfully`

---

### SMTP Authentication Failed
**Cause**: Wrong credentials

**Steps**:
1. Verify Gmail App Password at https://myaccount.google.com/apppasswords
2. Check `.env` SMTP_PASSWORD matches exactly
3. Verify SMTP_PORT=587 for Gmail TLS

---

### View Pending/Failed Emails by Reason
```bash
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/stats" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.topFailureReasons'
```

---

## Load Testing

### Generate multiple emails at once:
```bash
for i in {1..10}; do
  curl -X POST http://localhost:5000/api/v1/auth/register \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"User $i\",
      \"email\": \"user$i@test.com\",
      \"password\": \"pass123\",
      \"role\": \"STAFF\"
    }" &
done
wait

# Check overall stats
curl -X GET "http://localhost:5000/api/v1/admin/email-logs/stats?days=1" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.summary'
```

---

## Next Steps

1. **Add to Frontend**: Create React components to display email dashboard
2. **Implement Retry Logic**: `POST /api/v1/admin/email-logs/:id/retry` endpoint
3. **Setup Email Notifications**: Notify admins when email failures exceed threshold
4. **Export Functionality**: Add CSV/PDF export of email logs
5. **Webhook Integration**: Track email opens/clicks via email service provider
