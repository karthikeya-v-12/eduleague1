# ✅ PRODUCTION DEPLOYMENT CHECKLIST

Quick reference for deploying EduLeague to production.

---

## 🚨 CRITICAL (Must Fix)

- [ ] **Create uploads directory**
  ```bash
  mkdir -p server/uploads/{avatars,resumes,projects}
  echo "" > server/uploads/.gitkeep
  ```

- [ ] **Add environment validation** (server/server.js)
  ```javascript
  const required = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'FRONTEND_URL'];
  required.forEach(v => { if (!process.env[v]) throw new Error(`Missing ${v}`); });
  ```

- [ ] **Strengthen password requirements** (server/models/User.js)
  - Change minlength from 6 to 8
  - Add regex validation for uppercase, lowercase, number

- [ ] **Add rate limiting to auth routes** (server/routes/auth.js)
  ```javascript
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5 });
  router.post('/login', authLimiter, ...);
  ```

- [ ] **Fix Socket.io authentication** (server/socket/socketHandler.js)
  - Add authentication middleware before connection
  - Verify JWT token on socket connection

- [ ] **Add input sanitization** (server/server.js)
  ```bash
  npm install express-mongo-sanitize xss-clean
  ```
  ```javascript
  app.use(mongoSanitize());
  app.use(xss());
  ```

- [ ] **Secure code execution** (server/utils/codeExecutor.js)
  - Add code length validation (max 10000 chars)
  - Add pattern blacklist for dangerous operations
  - Implement per-user rate limiting

---

## ⚠️ HIGH PRIORITY

- [ ] **Add database indexes** (all models)
  ```javascript
  userSchema.index({ email: 1 });
  userSchema.index({ xp: -1 });
  ```

- [ ] **Add error boundaries** (src/App.js)
  ```javascript
  import { ErrorBoundary } from './utils/sentry';
  ```

- [ ] **Secure file uploads** (server/middleware/upload.js)
  - Add file type validation
  - Add file size limits (5MB)
  - Scan for malware

- [ ] **Fix CORS configuration** (server/server.js)
  - Whitelist specific origins only
  - Remove wildcard in production

- [ ] **Add pagination** (all list routes)
  - Implement page/limit query params
  - Return total count and pages

- [ ] **Initialize monitoring** (src/index.js)
  ```javascript
  if (process.env.NODE_ENV === 'production') {
    initSentry();
    initGA();
  }
  ```

---

## 📝 MEDIUM PRIORITY

- [ ] **Add password reset flow**
  - POST /api/auth/forgot-password
  - POST /api/auth/reset-password/:token

- [ ] **Add email verification**
  - Send verification email on registration
  - GET /api/auth/verify-email/:token

- [ ] **Add proper logging** (Winston)
  ```bash
  npm install winston express-winston
  ```

- [ ] **Add health check monitoring**
  - Check database connection
  - Check Redis connection
  - Return system metrics

- [ ] **Add Redis caching**
  ```bash
  npm install redis
  ```
  - Cache frequently accessed data
  - Set appropriate TTL

- [ ] **Add API documentation** (Swagger)
  ```bash
  npm install swagger-jsdoc swagger-ui-express
  ```

- [ ] **Optimize frontend bundle**
  - Implement code splitting with React.lazy()
  - Compress images
  - Enable gzip compression

- [ ] **Add activity logging**
  - Create ActivityLog model
  - Log sensitive operations

- [ ] **Add data export feature**
  - GET /api/users/export-data
  - GDPR compliance

- [ ] **Add account deletion**
  - DELETE /api/users/account
  - Soft delete or hard delete

---

## 🔐 SECURITY HARDENING

- [ ] **Enable HTTPS only**
  - Redirect HTTP to HTTPS
  - Set secure cookie flags

- [ ] **Add security headers**
  ```javascript
  app.use(helmet({
    contentSecurityPolicy: true,
    hsts: { maxAge: 31536000 }
  }));
  ```

- [ ] **Implement CSRF protection**
  ```bash
  npm install csurf
  ```

- [ ] **Add request size limits**
  ```javascript
  app.use(express.json({ limit: '10mb' }));
  ```

- [ ] **Run security audit**
  ```bash
  npm audit
  npm audit fix
  ```

- [ ] **Update dependencies**
  ```bash
  npm outdated
  npm update
  ```

---

## 🚀 DEPLOYMENT SETUP

### Environment Variables
- [ ] Set NODE_ENV=production
- [ ] Configure MONGODB_URI (Atlas)
- [ ] Set strong JWT_SECRET (32+ chars)
- [ ] Configure FRONTEND_URL
- [ ] Set up email service credentials
- [ ] Configure Sentry DSN
- [ ] Set Google Analytics ID

### Infrastructure
- [ ] Set up MongoDB Atlas cluster
- [ ] Configure Redis instance (optional)
- [ ] Set up CDN for static assets
- [ ] Configure SSL/TLS certificates
- [ ] Set up reverse proxy (Nginx)
- [ ] Configure firewall rules

### Monitoring
- [ ] Set up Sentry error tracking
- [ ] Configure Google Analytics
- [ ] Set up uptime monitoring
- [ ] Configure log aggregation
- [ ] Set up performance monitoring

### Backup & Recovery
- [ ] Configure database backups
- [ ] Set up backup retention policy
- [ ] Test restore procedure
- [ ] Document recovery process

---

## 🧪 TESTING

- [ ] **Run all tests**
  ```bash
  npm test
  cd server && npm test
  ```

- [ ] **Add more tests** (target 60%+ coverage)
  - API endpoint tests
  - Authentication flow tests
  - Database model tests
  - React component tests

- [ ] **Load testing**
  - Use Apache Bench or k6
  - Test with 100+ concurrent users
  - Identify bottlenecks

- [ ] **Security testing**
  - Run OWASP ZAP scan
  - Test for SQL injection
  - Test for XSS vulnerabilities
  - Test authentication bypass

---

## 📦 BUILD & DEPLOY

- [ ] **Build frontend**
  ```bash
  npm run build
  ```

- [ ] **Test production build locally**
  ```bash
  npm install -g serve
  serve -s build
  ```

- [ ] **Deploy backend**
  - Choose platform (Render/Railway/AWS)
  - Configure environment variables
  - Deploy code
  - Verify health endpoint

- [ ] **Deploy frontend**
  - Choose platform (Vercel/Netlify)
  - Connect GitHub repository
  - Configure build settings
  - Deploy

- [ ] **Configure DNS**
  - Point domain to hosting
  - Set up SSL certificate
  - Configure CDN

---

## ✅ POST-DEPLOYMENT

- [ ] **Smoke tests**
  - Test login/registration
  - Test problem submission
  - Test file uploads
  - Test real-time features

- [ ] **Monitor errors**
  - Check Sentry dashboard
  - Review server logs
  - Monitor API response times

- [ ] **Performance check**
  - Run Lighthouse audit
  - Check page load times
  - Monitor database queries
  - Check memory usage

- [ ] **Set up alerts**
  - Error rate threshold
  - Response time threshold
  - Server down alert
  - Database connection alert

---

## 📊 RECOMMENDED TOOLS

### Development
- ESLint - Code linting
- Prettier - Code formatting
- Husky - Git hooks
- Jest - Testing

### Production
- PM2 - Process management
- Nginx - Reverse proxy
- Redis - Caching
- Winston - Logging

### Monitoring
- Sentry - Error tracking
- Google Analytics - User analytics
- New Relic - Performance monitoring
- Uptime Robot - Uptime monitoring

---

## 💡 QUICK WINS

These can be done in < 1 hour each:

1. Create uploads directory
2. Add environment validation
3. Strengthen password requirements
4. Add rate limiting to auth
5. Initialize Sentry and GA
6. Add .gitkeep to uploads
7. Update .env.example with all vars
8. Add health check improvements
9. Enable compression
10. Add request size limits

---

## 🎯 PRIORITY ORDER

**Week 1:** Critical security fixes (items 1-7 from Critical section)
**Week 2:** High priority items + password reset + email verification
**Week 3:** Medium priority items + testing
**Week 4:** Deployment + monitoring + post-deployment checks

---

**Last Updated:** March 27, 2026  
**Status:** Ready for implementation  
**Estimated Time:** 2-4 weeks
