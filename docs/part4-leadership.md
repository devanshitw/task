# Part 4: Leadership & Code Quality

## 1. Code Review Scenario

### Original Code:
```javascript
app.get('/api/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  res.json(user);
});
```

### Issues Identified:

#### 1. **No Error Handling**
```javascript
// ❌ Problem: Unhandled promise rejection, server crash
// If User.findById fails, the app crashes

// ✅ Solution: Proper error handling
app.get('/api/users/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);  // Pass to error handler middleware
  }
});
```

#### 2. **No Input Validation**
```javascript
// ❌ Problem: Invalid MongoDB ObjectId causes CastError

// ✅ Solution: Validate input
import { param, validationResult } from 'express-validator';
import mongoose from 'mongoose';

app.get('/api/users/:id', [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid user ID');
    }
    return true;
  })
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  // ... rest of code
});
```

#### 3. **No Authentication/Authorization**
```javascript
// ❌ Problem: Anyone can access any user's data

// ✅ Solution: Add authentication middleware
import { authenticate } from './middleware/auth';

app.get('/api/users/:id',
  authenticate,  // Verify JWT token
  async (req, res, next) => {
    try {
      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Authorization: Users can only view their own profile
      // or admins can view any profile
      if (user._id.toString() !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Forbidden'
        });
      }

      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
);
```

#### 4. **Sensitive Data Exposure**
```javascript
// ❌ Problem: Returns password hash, private fields

// ✅ Solution: Select only public fields
const user = await User.findById(req.params.id).select('-password -__v');

// Or use toJSON transformation in schema
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    delete ret.refreshTokens;
    return ret;
  }
});
```

#### 5. **No Rate Limiting**
```javascript
// ❌ Problem: Can be abused for user enumeration

// ✅ Solution: Add rate limiting
import rateLimit from 'express-rate-limit';

const userLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});

app.get('/api/users/:id', userLimiter, authenticate, ...);
```

#### 6. **No Logging/Monitoring**
```javascript
// ❌ Problem: No visibility into API usage

// ✅ Solution: Add logging
logger.info('User fetched', {
  userId: req.params.id,
  requestedBy: req.user.id,
  ip: req.ip
});
```

### Complete Refactored Code:

```typescript
import { Router } from 'express';
import { param } from 'express-validator';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { rateLimit } from '../middleware/rateLimit';
import { User } from '../models/User';
import { logger } from '../utils/logger';
import { NotFoundError, ForbiddenError } from '../utils/errors';

const router = Router();

// Validation middleware
const validateUserId = [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid user ID');
    }
    return true;
  })
];

// Route handler
router.get(
  '/users/:id',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }),
  authenticate,
  validate(validateUserId),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      const user = await User.findById(id).select('-password -__v');

      if (!user) {
        throw new NotFoundError('User not found');
      }

      // Authorization check
      const isOwnProfile = user._id.toString() === req.user!.id;
      const isAdmin = req.user!.role === 'admin';

      if (!isOwnProfile && !isAdmin) {
        throw new ForbiddenError('You can only view your own profile');
      }

      logger.info('User profile accessed', {
        userId: id,
        accessedBy: req.user!.id,
        ip: req.ip
      });

      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
```

## 2. Team Standards as Lead Developer

### A. Coding Standards

**1. ESLint + Prettier Configuration:**
```javascript
// .eslintrc.js
module.exports = {
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'prettier'
  ],
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/explicit-function-return-type': 'warn',
    'no-console': 'error',
    'no-unused-vars': 'error',
    'prefer-const': 'error'
  }
};

// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

**2. Pre-commit Hooks (Husky):**
```json
// package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged",
      "pre-push": "npm test"
    }
  },
  "lint-staged": {
    "*.{js,ts,tsx}": [
      "eslint --fix",
      "prettier --write",
      "git add"
    ]
  }
}
```

**3. Style Guide Document:**
```markdown
# Team Coding Standards

## Naming Conventions
- **Variables/Functions**: camelCase (`getUserById`)
- **Classes/Interfaces**: PascalCase (`UserService`, `IUser`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)
- **Files**: kebab-case (`user-service.ts`)

## TypeScript
- Always define return types for functions
- Use interfaces over types when possible
- Avoid `any` type - use `unknown` if needed

## Async/Await
- Prefer async/await over .then()
- Always handle errors with try/catch
- Use Promise.all() for parallel operations

## Comments
- Write self-documenting code (good naming)
- Add comments for complex business logic
- Use JSDoc for public APIs

## File Structure
- Max 300 lines per file
- One component per file
- Group related files in folders
```

### B. Git Workflow & Branching Strategy

**Git Flow:**
```
main (production)
  └── develop (integration)
       ├── feature/user-auth
       ├── feature/task-crud
       ├── bugfix/login-error
       └── hotfix/security-patch
```

**Branch Naming:**
```bash
feature/TICKET-123-add-user-authentication
bugfix/TICKET-456-fix-login-redirect
hotfix/critical-security-patch
```

**Commit Message Convention:**
```bash
# Format: <type>(<scope>): <subject>

feat(auth): add JWT refresh token mechanism
fix(api): handle null values in user response
docs(readme): update installation instructions
refactor(user): extract validation logic to service
test(auth): add unit tests for login flow
chore(deps): update express to v4.18.2

# Types:
# feat: New feature
# fix: Bug fix
# docs: Documentation
# style: Code style (formatting, etc.)
# refactor: Code refactoring
# test: Add/update tests
# chore: Maintenance tasks
```

**Pull Request Template:**
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-reviewed code
- [ ] Added/updated tests
- [ ] All tests passing
- [ ] Updated documentation
- [ ] No console.log statements

## Screenshots (if applicable)

## Related Issues
Closes #123
```

### C. Code Review Process

**1. Review Checklist:**
```markdown
## Code Review Checklist

### Functionality
- [ ] Code works as intended
- [ ] Edge cases handled
- [ ] No breaking changes

### Code Quality
- [ ] Follows coding standards
- [ ] No code duplication
- [ ] Proper error handling
- [ ] Logging added where needed

### Security
- [ ] No sensitive data exposed
- [ ] Input validation present
- [ ] Authentication/authorization checked
- [ ] No SQL/NoSQL injection vulnerabilities

### Performance
- [ ] No N+1 queries
- [ ] Efficient algorithms used
- [ ] Proper indexing on database queries

### Testing
- [ ] Unit tests added/updated
- [ ] Integration tests passing
- [ ] Test coverage maintained

### Documentation
- [ ] Comments for complex logic
- [ ] README updated if needed
- [ ] API documentation updated
```

**2. Review Guidelines:**
```typescript
// Review standards
1. Response time: Within 24 hours
2. Constructive feedback only
3. Suggest improvements, don't demand
4. Approve if minor issues (can be fixed later)
5. Request changes if major issues
6. At least 2 approvals for main branch

// Example feedback:
// ❌ Bad: "This code is terrible"
// ✅ Good: "Consider extracting this logic into a separate function
//          for better reusability. Example: ..."

// ❌ Bad: "You should use async/await"
// ✅ Good: "Using async/await here would improve readability.
//          Would you like me to show you an example?"
```

**3. Automated Checks (CI/CD):**
```yaml
# .github/workflows/pr-checks.yml
name: Pull Request Checks

on: [pull_request]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: npm install
      - run: npm run lint

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: npm install
      - run: npm test

  coverage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: npm install
      - run: npm run test:coverage
      - name: Coverage check
        run: |
          if [ $(cat coverage/coverage-summary.json | jq '.total.lines.pct') -lt 80 ]; then
            echo "Coverage below 80%"
            exit 1
          fi
```

## 3. Technical Debt Management

### Strategy: Balance New Features & Refactoring

**1. Technical Debt Assessment:**
```typescript
interface TechnicalDebt {
  id: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
  effort: 'small' | 'medium' | 'large';
  category: 'code' | 'architecture' | 'documentation' | 'testing';
}

// Example technical debt items
const technicalDebtBacklog: TechnicalDebt[] = [
  {
    id: 'TD-001',
    description: 'Replace deprecated auth library',
    impact: 'high',
    effort: 'medium',
    category: 'code'
  },
  {
    id: 'TD-002',
    description: 'Add missing unit tests for user service',
    impact: 'medium',
    effort: 'small',
    category: 'testing'
  },
  {
    id: 'TD-003',
    description: 'Refactor monolithic controller into services',
    impact: 'medium',
    effort: 'large',
    category: 'architecture'
  }
];
```

**2. Prioritization Framework:**
```
High Priority (Do First):
- High impact + Small/Medium effort
- Critical security issues
- Blocking new features

Medium Priority (Plan for Next Sprint):
- Medium impact + Small effort
- High impact + Large effort (break into smaller tasks)

Low Priority (Backlog):
- Low impact + Any effort
- Nice-to-have improvements
```

**3. Allocation Strategy:**
```typescript
// 20% Rule: Dedicate 20% of each sprint to technical debt

Sprint Planning:
- 80% new features/bug fixes
- 20% technical debt/refactoring

Weekly:
- Monday-Thursday: Feature development
- Friday: Tech debt day (team tackles 1-2 debt items)

// Incremental refactoring
// Don't stop the world to refactor
// Improve code as you touch it (Boy Scout Rule)

Example:
"When working on feature X in file Y, if you notice technical debt:
 - Small fix (<30 min): Fix it in the same PR
 - Medium fix (1-2 hours): Create a separate ticket
 - Large fix (>2 hours): Add to backlog with proper priority"
```

**4. Preventing New Tech Debt:**
```typescript
// Code review checklist additions
- [ ] No TODOs without tickets
- [ ] No commented-out code
- [ ] No copy-paste code (DRY principle)
- [ ] No overly complex functions (>50 lines)
- [ ] Proper error handling
- [ ] Tests included

// Definition of Done includes:
- Code reviewed
- Tests passing
- Documentation updated
- No new ESLint warnings
- Coverage maintained
```

**5. Communicate with Stakeholders:**
```markdown
## Monthly Tech Debt Report

### Current State
- Total tech debt items: 23
- High priority: 5
- Resolved this month: 8

### Impact on Velocity
- Estimated velocity boost after top 5 items: +15%
- Risk if ignored: Slower feature delivery, more bugs

### Proposed Plan
- Dedicate 2 days this sprint to refactor auth system
- Expected outcome: 30% faster onboarding, better security

### Business Value
- Faster feature delivery
- Fewer production bugs
- Easier onboarding for new devs
- Better system reliability
```

## 4. Mentorship: React Hooks

### Mentoring Strategy for Junior Developer

**Phase 1: Understanding (Week 1)**

1. **Explain Concepts:**
```typescript
// Start with the "why"
"React Hooks let us use state and lifecycle in functional components.
Before hooks, we needed class components, which were more verbose."

// Show simple example
import { useState } from 'react';

function Counter() {
  // useState hook manages component state
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

2. **Provide Resources:**
- Official React Hooks docs
- Kent C. Dodds blog posts
- Video tutorials (recommend specific ones)
- Interactive exercises (React.dev tutorial)

**Phase 2: Practice (Week 2-3)**

3. **Pair Programming Sessions:**
```typescript
// Session 1: useState
// Task: Build a form with multiple inputs
// I write one input, they write the rest

function UserForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  // Let them add: age, phone

  return (
    <form>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      {/* They complete email, age, phone */}
    </form>
  );
}

// Session 2: useEffect
// Task: Fetch data on component mount
// Walk through together, explain dependencies

function UserList() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    // Explain: "This runs after component mounts"
    fetch('/api/users')
      .then(res => res.json())
      .then(data => setUsers(data));

    // Explain: "Empty array means run once"
  }, []);

  return <ul>{/* render users */}</ul>;
}
```

4. **Assign Progressive Tasks:**
```markdown
Week 2 Tasks:
- [ ] Simple counter with useState
- [ ] Form with multiple inputs
- [ ] Fetch and display data with useEffect

Week 3 Tasks:
- [ ] Search filter (useState + derived state)
- [ ] Debounced search (useEffect cleanup)
- [ ] Custom hook for form handling

Code Review:
- Review their code daily
- Provide constructive feedback
- Highlight good practices
```

**Phase 3: Advanced Concepts (Week 4)**

5. **Teach Best Practices:**
```typescript
// Common mistakes and solutions

// ❌ Mistake 1: Unnecessary re-renders
function ParentComponent() {
  const [count, setCount] = useState(0);

  // This function is recreated on every render
  const handleClick = () => console.log('clicked');

  return <ChildComponent onClick={handleClick} />;
}

// ✅ Solution: useCallback
import { useCallback } from 'react';

function ParentComponent() {
  const [count, setCount] = useState(0);

  const handleClick = useCallback(() => {
    console.log('clicked');
  }, []);  // Dependencies array

  return <ChildComponent onClick={handleClick} />;
}

// ❌ Mistake 2: Missing dependencies
useEffect(() => {
  fetchData(userId);
}, []);  // Missing userId dependency!

// ✅ Solution: Include all dependencies
useEffect(() => {
  fetchData(userId);
}, [userId]);

// Or use ESLint plugin
// npm install eslint-plugin-react-hooks
```

6. **Create Custom Hooks Together:**
```typescript
// Build a reusable hook together

// Step 1: Identify repeated logic
// "I notice you're writing this fetch logic in multiple components.
//  Let's extract it into a custom hook."

// Step 2: Create the hook
function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(url);
        const json = await response.json();

        if (!cancelled) {
          setData(json);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err as Error);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    // Cleanup function
    return () => {
      cancelled = true;
    };
  }, [url]);

  return { data, loading, error };
}

// Step 3: Use it
function UserList() {
  const { data: users, loading, error } = useFetch<User[]>('/api/users');

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return <ul>{users?.map(user => <li key={user.id}>{user.name}</li>)}</ul>;
}
```

**Phase 4: Evaluation (Ongoing)**

7. **Regular Check-ins:**
- Weekly 1:1 meetings
- Discuss challenges
- Review progress
- Set next goals

8. **Provide Feedback:**
```markdown
Feedback Template:

Strengths:
- Great job implementing the search filter!
- I like how you organized your state
- Good variable naming

Areas for Improvement:
- Consider moving this API call to a custom hook
- The useEffect dependency array needs [userId]
- Let's refactor this to use useCallback

Next Steps:
- Practice building a TODO app with hooks
- Read article on useReducer
- Pair session on complex state management
```

**Key Mentorship Principles:**
- **Patient:** Everyone learns at their own pace
- **Encouraging:** Celebrate small wins
- **Practical:** Focus on real examples
- **Available:** Open door for questions
- **Gradual:** Start simple, increase complexity
