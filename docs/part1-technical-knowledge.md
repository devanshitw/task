# Part 1: Technical Knowledge Assessment

## MongoDB & Database Design

### 1. Schema Design for Multi-Tenant SaaS

```javascript
// Tenant Collection
{
  _id: ObjectId,
  tenantId: String (indexed, unique),
  name: String,
  subdomain: String,
  plan: String,
  isActive: Boolean,
  createdAt: Date
}

// User Collection
{
  _id: ObjectId,
  tenantId: String (indexed),  // Partition key for data isolation
  email: String,
  password: String (hashed),
  role: String,
  permissions: [String],
  createdAt: Date
}

// Indexes for optimization:
db.users.createIndex({ tenantId: 1, email: 1 }, { unique: true })
db.users.createIndex({ tenantId: 1, role: 1 })
```

**Data Isolation Strategy:**
- Use `tenantId` as a partition key in every query
- Middleware to automatically inject tenantId in all queries
- Separate database per tenant for high-security requirements
- Row-level security with compound indexes

**Query Optimization:**
- Compound indexes with tenantId as first field
- Ensure all queries include tenantId in the filter
- Use projection to return only needed fields
- Implement caching layer (Redis) for frequently accessed data

### 2. Performance Optimization & Indexing

**Indexing Strategies:**

```javascript
// Single-field index: Fast lookups on one field
db.tasks.createIndex({ status: 1 })

// Compound index: Efficient for queries on multiple fields
db.tasks.createIndex({ tenantId: 1, status: 1, createdAt: -1 })

// Text index: Full-text search
db.tasks.createIndex({ title: "text", description: "text" })

// Sparse index: Only index documents with the field
db.users.createIndex({ resetToken: 1 }, { sparse: true })
```

**When to use Compound vs Single-field:**
- **Compound:** When queries consistently filter/sort on multiple fields together
- **Single-field:** Simple queries, unique constraints, or when query patterns vary
- **Rule:** Put high-cardinality fields first, equality filters before range filters

**Example:**
```javascript
// Query: Find active tasks for a tenant, sorted by date
db.tasks.find({ tenantId: "123", status: "active" }).sort({ createdAt: -1 })
// Index: { tenantId: 1, status: 1, createdAt: -1 }
```

### 3. Aggregation Pipeline for Monthly Active Users

```javascript
db.sessions.aggregate([
  {
    $match: {
      lastActivityAt: {
        $gte: new Date(new Date().setMonth(new Date().getMonth() - 12))
      }
    }
  },
  {
    $group: {
      _id: {
        tenantId: "$tenantId",
        year: { $year: "$lastActivityAt" },
        month: { $month: "$lastActivityAt" }
      },
      activeUsers: { $addToSet: "$userId" },
      totalSessions: { $sum: 1 },
      totalDuration: { $sum: "$sessionDuration" }
    }
  },
  {
    $project: {
      tenantId: "$_id.tenantId",
      year: "$_id.year",
      month: "$_id.month",
      activeUserCount: { $size: "$activeUsers" },
      totalSessions: 1,
      avgSessionDuration: {
        $divide: ["$totalDuration", "$totalSessions"]
      }
    }
  },
  {
    $sort: { year: -1, month: -1 }
  }
])
```

## Express.js & Node.js Backend

### 1. Middleware Architecture

**Optimal Order:**
```javascript
app.use(helmet())                    // 1. Security headers
app.use(cors())                      // 2. CORS
app.use(express.json())              // 3. Body parsing
app.use(morgan('combined'))          // 4. Logging
app.use(rateLimiter)                 // 5. Rate limiting
app.use(authenticate)                // 6. Authentication
app.use(authorize)                   // 7. Authorization (RBAC)
app.use(validateRequest)             // 8. Input validation
app.use(routes)                      // 9. Route handlers
app.use(errorHandler)                // 10. Error handling (last)
```

**Why Order Matters:**
1. Security first (helmet) before any processing
2. CORS before routes to handle preflight
3. Body parsing before validation
4. Auth before business logic
5. Validation before processing
6. Error handler catches all errors (must be last)

### 2. API Design: REST vs GraphQL

**RESTful Approach:**
```javascript
Pros:
- Simpler implementation and caching
- Better for CRUD operations
- HTTP caching built-in
- Clear resource boundaries

Cons:
- Over-fetching/under-fetching data
- Multiple round trips for related data
- Versioning challenges
```

**GraphQL Approach:**
```javascript
Pros:
- Single endpoint, flexible queries
- Fetch exactly what you need
- Strong typing
- Real-time with subscriptions

Cons:
- Complex caching
- Steeper learning curve
- Potential N+1 queries
- Harder to rate limit
```

**Decision Factors for 8-10 Microservices:**
- **REST:** When services are independent, simple CRUD, mobile apps need caching
- **GraphQL:** When frontend needs flexibility, complex data relationships, rapid iteration
- **Hybrid:** REST for internal service-to-service (gRPC), GraphQL as API gateway for clients

**My Recommendation:** REST with API Gateway (BFF pattern) for 8-10 microservices, considering:
- Service independence
- Caching requirements
- Team expertise
- Mobile client needs

### 3. Async Operations

**Callbacks:**
```javascript
fs.readFile('file.txt', (err, data) => {
  if (err) return handleError(err);
  processData(data, (err, result) => {
    // Callback hell
  });
});
```

**Promises:**
```javascript
fs.promises.readFile('file.txt')
  .then(data => processData(data))
  .then(result => saveResult(result))
  .catch(err => handleError(err));
```

**Async/Await:**
```javascript
try {
  const data = await fs.promises.readFile('file.txt');
  const result = await processData(data);
  await saveResult(result);
} catch (err) {
  handleError(err);
}
```

**Error Propagation in Nested Async:**
```javascript
// ❌ Bad: Errors get swallowed
async function processOrder() {
  const order = await getOrder();
  sendEmail(order.email); // Fire and forget, errors ignored
}

// ✅ Good: Proper error handling
async function processOrder() {
  try {
    const order = await getOrder();
    await sendEmail(order.email);
  } catch (error) {
    logger.error('Order processing failed:', error);
    throw new OrderProcessingError(error);
  }
}

// ✅ Better: Use Promise.allSettled for parallel operations
async function processOrder() {
  const results = await Promise.allSettled([
    updateInventory(order),
    sendEmail(order.email),
    createInvoice(order)
  ]);

  const errors = results.filter(r => r.status === 'rejected');
  if (errors.length > 0) {
    logger.error('Some operations failed:', errors);
  }
}
```

### 4. Memory Leaks in Node.js

**Common Causes:**

1. **Global Variables:**
```javascript
// ❌ Bad
global.cache = {};
app.get('/data', (req, res) => {
  global.cache[req.query.id] = fetchData(req.query.id);
});

// ✅ Good: Use proper cache with TTL
const cache = new Map();
```

2. **Event Listener Leaks:**
```javascript
// ❌ Bad
setInterval(() => {
  eventEmitter.on('data', handler);
}, 1000);

// ✅ Good
const listener = setInterval(() => {
  eventEmitter.once('data', handler);
}, 1000);
```

3. **Closures Holding References:**
```javascript
// ❌ Bad
function createHandler() {
  const largeData = Buffer.alloc(1024 * 1024 * 100); // 100MB
  return () => console.log(largeData.length);
}
```

**Identification & Fixes:**
- Use `process.memoryUsage()` monitoring
- Chrome DevTools memory profiler
- Use `clinic.js` or `0x` for flame graphs
- `node --inspect` with heap snapshots
- Implement proper cleanup (removeListener, clear timers)

## React & Frontend Architecture

### 1. State Management Comparison

**Redux:**
```javascript
Pros:
- Predictable state updates
- Time-travel debugging
- Extensive middleware ecosystem
- Great for complex state logic

Cons:
- Boilerplate heavy
- Steeper learning curve
- Overkill for small apps

Use when: 50+ components, complex state, multiple devs, need debugging
```

**Context API:**
```javascript
Pros:
- Built-in React
- Simple API
- No dependencies
- Good for theme/auth

Cons:
- Performance issues with frequent updates
- No middleware
- Limited dev tools

Use when: Simple global state, infrequent updates, small apps
```

**Zustand:**
```javascript
Pros:
- Minimal boilerplate
- Fast re-renders
- TypeScript friendly
- Middleware support

Cons:
- Less mature ecosystem
- Smaller community

Use when: Want Redux benefits with less boilerplate, 20-50 components
```

**My Choice for 50+ Components:** **Zustand** with feature-based slices
- Modern, minimal API
- Better performance than Context
- Less boilerplate than Redux
- Good TypeScript support

### 2. Performance Optimization

**Strategy:**

1. **Analyze First:**
```javascript
// React DevTools Profiler
// Chrome Performance tab
// Lighthouse audit
```

2. **Initial Load Time:**
```javascript
// Code splitting
const Dashboard = lazy(() => import('./Dashboard'));

// Route-based splitting
<Suspense fallback={<Loading />}>
  <Routes>
    <Route path="/dashboard" element={<Dashboard />} />
  </Routes>
</Suspense>

// Image optimization
<img loading="lazy" srcSet="image-sm.jpg 480w, image-lg.jpg 1080w" />
```

3. **Runtime Performance:**
```javascript
// Memoization
const MemoizedComponent = React.memo(ExpensiveComponent);

const memoizedValue = useMemo(() => computeExpensive(a, b), [a, b]);

const memoizedCallback = useCallback(() => {
  doSomething(a, b);
}, [a, b]);

// Virtualization for long lists
import { FixedSizeList } from 'react-window';
```

4. **Bundle Optimization:**
```javascript
// Vite tree-shaking
// Remove unused dependencies
// Use dynamic imports
```

### 3. Reusable Table Component Design

```typescript
interface TableColumn<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
  width?: string;
}

interface TableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
  };
  sorting?: {
    key: keyof T;
    direction: 'asc' | 'desc';
    onSort: (key: keyof T) => void;
  };
  filtering?: {
    filters: Record<string, any>;
    onFilterChange: (key: string, value: any) => void;
  };
  onRowClick?: (row: T) => void;
}

function Table<T extends Record<string, any>>({
  data, columns, pagination, sorting, filtering, onRowClick
}: TableProps<T>) {
  // Implementation with hooks
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());

  return (
    <div className="table-container">
      {/* Filters */}
      {/* Table */}
      {/* Pagination */}
    </div>
  );
}
```

### 4. React Patterns

**Higher-Order Components (HOC):**
```typescript
// Use case: Add common behavior to multiple components
function withAuth<P>(Component: React.ComponentType<P>) {
  return function AuthComponent(props: P) {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Component {...props} /> : <Redirect to="/login" />;
  };
}

const ProtectedDashboard = withAuth(Dashboard);
```

**Render Props:**
```typescript
// Use case: Share stateful logic with render flexibility
interface MouseTrackerProps {
  children: (mouse: { x: number; y: number }) => React.ReactNode;
}

function MouseTracker({ children }: MouseTrackerProps) {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  return (
    <div onMouseMove={e => setMouse({ x: e.clientX, y: e.clientY })}>
      {children(mouse)}
    </div>
  );
}

// Usage
<MouseTracker>
  {mouse => <p>Position: {mouse.x}, {mouse.y}</p>}
</MouseTracker>
```

**Custom Hooks:**
```typescript
// Use case: Extract and reuse stateful logic
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Usage
function SearchComponent() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    fetchResults(debouncedSearch);
  }, [debouncedSearch]);
}
```

## Full Stack Integration

### 1. Real-time Features

**WebSockets (Socket.io):**
```javascript
Pros:
- Bi-directional communication
- Low latency
- Event-based
- Automatic reconnection

Cons:
- Complex scaling (sticky sessions)
- More resource intensive

Use when: Chat, collaborative editing, real-time dashboards
```

**Server-Sent Events (SSE):**
```javascript
Pros:
- Simple HTTP-based
- Automatic reconnection
- Built-in event IDs
- Better for one-way communication

Cons:
- Only server → client
- Connection limits (6 per browser)

Use when: Live feeds, notifications, stock tickers
```

**Polling:**
```javascript
Pros:
- Simple implementation
- Works everywhere
- No persistent connections

Cons:
- Higher latency
- Wasteful (empty requests)
- More server load

Use when: Low real-time requirements, simple notifications
```

**My Implementation (Socket.io for Task Management):**
```javascript
// Backend
io.on('connection', (socket) => {
  socket.on('task:subscribe', (userId) => {
    socket.join(`user:${userId}`);
  });
});

// Emit to specific user
io.to(`user:${userId}`).emit('task:updated', task);

// Frontend
socket.on('task:updated', (task) => {
  updateTaskInState(task);
});
```

### 2. Large File Upload System

**Architecture:**
```javascript
// Frontend
const uploadFile = async (file) => {
  const chunkSize = 5 * 1024 * 1024; // 5MB chunks
  const chunks = Math.ceil(file.size / chunkSize);

  for (let i = 0; i < chunks; i++) {
    const chunk = file.slice(i * chunkSize, (i + 1) * chunkSize);
    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('chunkIndex', i);
    formData.append('totalChunks', chunks);
    formData.append('fileId', fileId);

    await axios.post('/upload', formData, {
      onUploadProgress: (e) => {
        const progress = ((i + e.loaded / e.total) / chunks) * 100;
        updateProgress(progress);
      }
    });
  }
};

// Backend
const multer = require('multer');
const clamav = require('clamav.js');

app.post('/upload', upload.single('chunk'), async (req, res) => {
  const { chunkIndex, totalChunks, fileId } = req.body;

  // Store chunk
  await fs.writeFile(`./uploads/${fileId}_${chunkIndex}`, req.file.buffer);

  // If last chunk, merge and scan
  if (parseInt(chunkIndex) === parseInt(totalChunks) - 1) {
    const filePath = await mergeChunks(fileId, totalChunks);

    // Virus scan
    const isInfected = await clamav.scanFile(filePath);
    if (isInfected) {
      await fs.unlink(filePath);
      return res.status(400).json({ error: 'Virus detected' });
    }

    // Upload to S3
    await s3.upload(filePath);
  }

  res.json({ success: true });
});
```

**Key Features:**
- Chunked upload (resumable)
- Progress tracking
- ClamAV virus scanning
- S3 storage
- Redis for chunk metadata

### 3. Multi-Layer Caching Strategy

```javascript
// 1. Browser Cache (Static Assets)
// webpack config
output: {
  filename: '[name].[contenthash].js',
}
// Headers
Cache-Control: public, max-age=31536000, immutable

// 2. CDN Cache (CloudFront)
// Cache API responses for 5 minutes
Cache-Control: public, max-age=300, s-maxage=300

// 3. Redis Cache (Application Layer)
const getProduct = async (id) => {
  // Try Redis first
  const cached = await redis.get(`product:${id}`);
  if (cached) return JSON.parse(cached);

  // Fetch from DB
  const product = await db.products.findOne({ id });

  // Cache for 1 hour
  await redis.setex(`product:${id}`, 3600, JSON.stringify(product));

  return product;
};

// 4. MongoDB Cache (Query Result Cache)
db.products.find({ category: 'electronics' }).maxTimeMS(100);

// Cache Strategy:
// - Static assets: Browser + CDN (1 year)
// - API responses: CDN (5 min) + Redis (1 hour)
// - User sessions: Redis
// - Product catalog: Redis (1 hour) + MongoDB queries
// - Cart data: Redis (24 hours)
```

**Cache Invalidation:**
```javascript
// Product updated
await redis.del(`product:${id}`);
await cdn.invalidate(`/api/products/${id}`);
```
