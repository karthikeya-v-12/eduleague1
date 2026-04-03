# 🔒 SECURITY NOTICE

## ⚠️ IMPORTANT: Credentials Management

### Never Commit Credentials to Git!

Your `.env` files contain sensitive information and should **NEVER** be committed to version control.

---

## ✅ What's Protected

The following files are already in `.gitignore`:
- `.env` (frontend)
- `server/.env` (backend)
- All `.env.*` files except `.env.example`

---

## 🔐 If You've Exposed Credentials

If you've accidentally committed credentials to Git, follow these steps:

### 1. Rotate All Credentials Immediately

**MongoDB:**
- Go to MongoDB Atlas → Database Access
- Delete old user or change password
- Create new user with strong password
- Update `server/.env` with new connection string

**JWT Secrets:**
- Generate new random secrets (32+ characters)
- Update `JWT_SECRET` and `JWT_REFRESH_SECRET` in `server/.env`
- All users will need to log in again

**API Keys:**
- Regenerate all API keys (Judge0, SendGrid, etc.)
- Update in `server/.env`

**GitHub OAuth:**
- Go to GitHub Settings → Developer Settings → OAuth Apps
- Regenerate client secret
- Update in `server/.env`

### 2. Remove from Git History

**Option A: Remove specific file from history**
```bash
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch server/.env" \
  --prune-empty --tag-name-filter cat -- --all

git push origin --force --all
```

**Option B: Use BFG Repo-Cleaner (easier)**
```bash
# Install BFG
# Download from: https://rtyley.github.io/bfg-repo-cleaner/

# Remove .env files from history
bfg --delete-files .env

# Clean up
git reflog expire --expire=now --all
git gc --prune=now --aggressive

# Force push
git push origin --force --all
```

### 3. Verify Removal

```bash
# Check if credentials are still in history
git log --all --full-history -- server/.env
git log --all --full-history -- .env

# Should return nothing
```

---

## 🛡️ Best Practices

### 1. Use Strong Secrets

**Generate random secrets:**
```bash
# Linux/Mac
openssl rand -base64 32

# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 2. Environment-Specific Configuration

**Development (.env):**
```env
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/eduleague
JWT_SECRET=dev_secret_not_for_production
```

**Production (server environment variables):**
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/eduleague
JWT_SECRET=<strong-random-32-char-secret>
```

### 3. Use Environment Variable Services

**For Production Deployment:**
- **Render.com**: Environment Variables in dashboard
- **Vercel**: Environment Variables in project settings
- **Heroku**: Config Vars in settings
- **AWS**: Systems Manager Parameter Store
- **Azure**: Key Vault

### 4. Regular Rotation

Rotate credentials regularly:
- **JWT Secrets**: Every 90 days
- **API Keys**: Every 180 days
- **Database Passwords**: Every 90 days
- **OAuth Secrets**: Every 180 days

---

## 📋 Credential Checklist

Before deploying, ensure:

- [ ] All `.env` files are in `.gitignore`
- [ ] No credentials in Git history
- [ ] Strong random secrets (32+ characters)
- [ ] Different secrets for dev/staging/production
- [ ] MongoDB user has minimal required permissions
- [ ] API keys are restricted to specific domains/IPs
- [ ] OAuth callback URLs are whitelisted
- [ ] All credentials are stored in secure environment variable service

---

## 🚨 Emergency Response

If credentials are exposed publicly:

### Immediate Actions (Within 1 Hour):
1. ✅ Rotate all credentials
2. ✅ Remove from Git history
3. ✅ Force push to remote
4. ✅ Check for unauthorized access
5. ✅ Review access logs

### Follow-up Actions (Within 24 Hours):
1. ✅ Audit all systems for suspicious activity
2. ✅ Review and update security policies
3. ✅ Enable 2FA on all services
4. ✅ Set up monitoring and alerts
5. ✅ Document incident and lessons learned

---

## 🔍 Monitoring

Set up alerts for:
- Failed login attempts
- Unusual database queries
- API rate limit violations
- Unauthorized access attempts
- Configuration changes

**Tools:**
- MongoDB Atlas: Built-in monitoring
- Sentry: Error tracking
- LogRocket: Session replay
- Datadog: Infrastructure monitoring

---

## 📚 Additional Resources

- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [GitHub: Removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [MongoDB Security Checklist](https://www.mongodb.com/docs/manual/administration/security-checklist/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

---

## ✅ Current Status

Your project is configured correctly:
- ✅ `.env` files are gitignored
- ✅ Only `.env.example` files are tracked
- ✅ No credentials in example files
- ✅ Documentation uses generic examples

**Action Required:**
1. Generate strong secrets for production
2. Never commit `.env` files
3. Rotate credentials if previously exposed
4. Use environment variable services in production

---

**Last Updated:** March 27, 2026  
**Status:** ✅ Secure Configuration
