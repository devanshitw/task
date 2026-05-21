# Part 3: Security & Best Practices

## 1. JWT-Based Authentication with Refresh Tokens

### Implementation

```typescript
// Token Generation
interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

class AuthService {
  generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, {
      expiresIn: '15m',  // Short-lived
      issuer: 'task-app',
      audience: 'task-api'
    });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, {
      expiresIn: '7d',  // Long-lived
      issuer: 'task-app',
      audience: 'task-api'
    });
  }

  async login(email: string, password: string) {
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const payload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role
    };

    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    // Store refresh token in database
    await RefreshToken.create({
      userId: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    return { accessToken, refreshToken, user };
  }

  async refreshAccessToken(refreshToken: string) {
    try {
      // Verify refresh token
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET!
      ) as TokenPayload;

      // Check if token exists in database
      const storedToken = await RefreshToken.findOne({
        userId: decoded.userId,
        token: refreshToken
      });

      if (!storedToken) {
        throw new UnauthorizedError('Invalid refresh token');
      }

      // Generate new access token
      const accessToken = this.generateAccessToken({
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role
      });

      return { accessToken };
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }

  async logout(userId: string, refreshToken: string) {
    await RefreshToken.deleteOne({ userId, token: refreshToken });
  }
}
```

### Token Storage - Frontend

```typescript
// ❌ BAD: LocalStorage (vulnerable to XSS)
localStorage.setItem('accessToken', token);

// ✅ GOOD: Memory + Refresh token in HttpOnly cookie
class TokenManager {
  private accessToken: string | null = null;

  // Store access token in memory
  setAccessToken(token: string) {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  // Refresh token stored in HttpOnly cookie (server-side)
  async refreshToken(): Promise<string> {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include'  // Send HttpOnly cookie
    });

    const { accessToken } = await response.json();
    this.setAccessToken(accessToken);
    return accessToken;
  }
}

// Backend: Set refresh token as HttpOnly cookie
res.cookie('refreshToken', refreshToken, {
  httpOnly: true,      // Not accessible via JavaScript
  secure: true,        // HTTPS only
  sameSite: 'strict',  // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
});
```

### Token Expiration Handling

```typescript
// Axios interceptor for automatic token refresh
axios.interceptors.response.use(
  response => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { accessToken } = await tokenManager.refreshToken();
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axios(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
```

## 2. Security Vulnerabilities & Prevention

### SQL/NoSQL Injection

**MongoDB Injection Example:**
```javascript
// ❌ Vulnerable
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  // Attacker can send: { "email": { "$ne": null }, "password": { "$ne": null } }
  const user = await User.findOne({ email, password });
});

// ✅ Secure
import { body, validationResult } from 'express-validator';

app.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isString().trim().escape()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new UnauthorizedError('Invalid credentials');
  }
});

// Additional protection: Mongoose strict mode
const userSchema = new Schema({
  email: String,
  password: String
}, { strict: true });  // Ignore unknown fields
```

### XSS (Cross-Site Scripting)

**Prevention Strategies:**
```typescript
// 1. Input Sanitization
import DOMPurify from 'dompurify';

const sanitizeInput = (input: string): string => {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong'],
    ALLOWED_ATTR: []
  });
};

// 2. Output Encoding
// React automatically escapes content
<div>{user.name}</div>  // Safe

// Dangerous: dangerouslySetInnerHTML
// ❌ Vulnerable
<div dangerouslySetInnerHTML={{ __html: comment }} />

// ✅ Secure
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(comment) }} />

// 3. Content Security Policy (CSP)
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],  // Avoid 'unsafe-inline' in production
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'https:'],
    connectSrc: ["'self'", 'https://api.example.com']
  }
}));

// 4. HTTPOnly Cookies
res.cookie('sessionId', value, {
  httpOnly: true,  // Prevents JavaScript access
  secure: true,
  sameSite: 'strict'
});
```

### CSRF (Cross-Site Request Forgery)

**Prevention:**
```typescript
// 1. CSRF Token (for non-API routes)
import csrf from 'csurf';

const csrfProtection = csrf({ cookie: true });

app.get('/form', csrfProtection, (req, res) => {
  res.render('form', { csrfToken: req.csrfToken() });
});

app.post('/submit', csrfProtection, (req, res) => {
  // Token verified automatically
});

// Frontend
<form method="POST" action="/submit">
  <input type="hidden" name="_csrf" value={csrfToken} />
</form>

// 2. SameSite Cookies
res.cookie('token', value, {
  sameSite: 'strict'  // Browser won't send cookie in cross-site requests
});

// 3. Custom Headers (for APIs)
// Browsers prevent setting custom headers in cross-origin requests
app.use((req, res, next) => {
  const customHeader = req.headers['x-requested-with'];
  if (!customHeader || customHeader !== 'XMLHttpRequest') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
});

// Frontend
axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
```

### Rate Limiting & DDoS Protection

```typescript
// 1. Express Rate Limiter
import rateLimit from 'express-rate-limit';

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,  // 100 requests per window
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      endpoint: req.path
    });
    res.status(429).json({ error: 'Too many requests' });
  }
});

// Stricter limit for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,  // 5 attempts per 15 minutes
  skipSuccessfulRequests: true  // Don't count successful logins
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);

// 2. Redis-based Rate Limiting (distributed)
import Redis from 'ioredis';
import { RateLimiterRedis } from 'rate-limiter-flexible';

const redis = new Redis();

const rateLimiter = new RateLimiterRedis({
  storeClient: redis,
  points: 100,  // Number of requests
  duration: 900,  // Per 15 minutes (900 seconds)
  blockDuration: 900  // Block for 15 minutes if exceeded
});

app.use(async (req, res, next) => {
  try {
    await rateLimiter.consume(req.ip);
    next();
  } catch (error) {
    res.status(429).json({ error: 'Too many requests' });
  }
});

// 3. Cloudflare / AWS WAF for DDoS protection
// - IP reputation blocking
// - Challenge pages (CAPTCHA)
// - Automatic DDoS mitigation
```

## 3. GDPR-Compliant Data Deletion

### Implementation Strategy

```typescript
interface DataDeletionService {
  // 1. User initiates deletion request
  async requestDeletion(userId: string): Promise<void> {
    // Create deletion request (30-day grace period)
    await DeletionRequest.create({
      userId,
      requestedAt: new Date(),
      scheduledFor: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'pending'
    });

    // Notify user
    await emailService.send(userId, 'deletion-confirmation', {
      gracePeriod: '30 days'
    });
  }

  // 2. Cancel deletion within grace period
  async cancelDeletion(userId: string): Promise<void> {
    await DeletionRequest.updateOne(
      { userId, status: 'pending' },
      { status: 'cancelled' }
    );
  }

  // 3. Execute deletion (runs via cron job)
  async executeDeletion(userId: string): Promise<void> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Delete from all collections
      await Promise.all([
        // Primary collections
        User.deleteOne({ _id: userId }, { session }),
        Profile.deleteOne({ userId }, { session }),

        // Related data
        Task.deleteMany({ createdBy: userId }, { session }),
        Comment.deleteMany({ userId }, { session }),
        Notification.deleteMany({ userId }, { session }),

        // Session data
        RefreshToken.deleteMany({ userId }, { session }),
        Session.deleteMany({ userId }, { session })
      ]);

      // Delete from external services
      await Promise.all([
        // S3 user files
        s3Service.deleteUserFolder(userId),

        // Third-party services
        analyticsService.deleteUser(userId),
        emailService.unsubscribe(userId)
      ]);

      // Log deletion for compliance
      await AuditLog.create({
        action: 'user_data_deleted',
        userId,
        timestamp: new Date(),
        reason: 'gdpr_right_to_erasure'
      }, { session });

      await session.commitTransaction();

      // Update deletion request
      await DeletionRequest.updateOne(
        { userId },
        { status: 'completed', completedAt: new Date() }
      );

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // 4. Handle data retention requirements
  async anonymizeInsteadOfDelete(userId: string): Promise<void> {
    // For data that must be retained (legal, financial)
    await User.updateOne(
      { _id: userId },
      {
        $set: {
          email: `deleted_${userId}@anonymous.com`,
          name: 'Deleted User',
          phone: null,
          address: null,
          isAnonymized: true
        }
      }
    );

    // Keep transaction records but anonymize
    await Transaction.updateMany(
      { userId },
      {
        $set: {
          userEmail: '[REDACTED]',
          userName: '[REDACTED]'
        }
      }
    );
  }
}

// Cron job for scheduled deletions
cron.schedule('0 2 * * *', async () => {  // 2 AM daily
  const pendingDeletions = await DeletionRequest.find({
    status: 'pending',
    scheduledFor: { $lte: new Date() }
  });

  for (const request of pendingDeletions) {
    try {
      await dataDeletionService.executeDeletion(request.userId);
      logger.info('User data deleted', { userId: request.userId });
    } catch (error) {
      logger.error('Deletion failed', { userId: request.userId, error });
      // Retry mechanism
      await DeletionRequest.updateOne(
        { _id: request._id },
        { $inc: { retryCount: 1 } }
      );
    }
  }
});

// Export user data (GDPR right to data portability)
async exportUserData(userId: string): Promise<object> {
  const [user, tasks, comments] = await Promise.all([
    User.findById(userId),
    Task.find({ createdBy: userId }),
    Comment.find({ userId })
  ]);

  return {
    user: {
      email: user.email,
      name: user.name,
      createdAt: user.createdAt
    },
    tasks: tasks.map(t => ({
      title: t.title,
      description: t.description,
      createdAt: t.createdAt
    })),
    comments: comments.map(c => ({
      content: c.content,
      createdAt: c.createdAt
    }))
  };
}
```

### Compliance Checklist

✅ Right to erasure (delete data within 30 days)
✅ Right to data portability (export in JSON format)
✅ Consent management (track user consent)
✅ Data retention policies (auto-delete old data)
✅ Audit logging (track all data access/deletion)
✅ Anonymization for retained data
✅ Encryption at rest and in transit
✅ Privacy policy & terms of service
✅ Data breach notification procedures

## Additional Security Best Practices

### 1. Password Security

```typescript
import bcrypt from 'bcryptjs';
import zxcvbn from 'zxcvbn';

// Strong password validation
const validatePassword = (password: string): boolean => {
  const result = zxcvbn(password);
  return result.score >= 3;  // Minimum score of 3/4
};

// Password hashing
const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(12);  // Cost factor 12
  return bcrypt.hash(password, salt);
};

// Password comparison
const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};
```

### 2. Environment Variables

```bash
# ❌ Never commit .env files
# ✅ Use secrets management

# Development: .env files (gitignored)
DB_URI=mongodb://localhost/dev
JWT_SECRET=dev-secret-change-in-prod

# Production: AWS Secrets Manager / Vault
const secrets = await secretsManager.getSecretValue({ SecretId: 'prod/app' });
const config = JSON.parse(secrets.SecretString);
```

### 3. Secure Headers

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: true,
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: true,
  dnsPrefetchControl: true,
  frameguard: true,
  hidePoweredBy: true,
  hsts: true,
  ieNoOpen: true,
  noSniff: true,
  referrerPolicy: true,
  xssFilter: true
}));
```
