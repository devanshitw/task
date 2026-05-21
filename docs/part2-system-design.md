# Part 2: System Design & Architecture

## 1. Microservices Architecture Design

### Breaking Down Monolithic MERN Application

**Service Boundaries Identification:**

```
Current Monolith:
┌──────────────────────────────┐
│   MERN Monolith App          │
│                              │
│  - User Management           │
│  - Authentication            │
│  - Product Catalog           │
│  - Order Management          │
│  - Payment Processing        │
│  - Inventory Management      │
│  - Notifications             │
│  - Analytics & Reporting     │
└──────────────────────────────┘

Microservices Architecture:
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  User Service   │  │  Auth Service   │  │ Product Service │
│  - Profile CRUD │  │  - JWT tokens   │  │  - Catalog      │
│  - Preferences  │  │  - OAuth        │  │  - Search       │
└─────────────────┘  └─────────────────┘  └─────────────────┘

┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  Order Service  │  │ Payment Service │  │ Inventory Svc   │
│  - Order mgmt   │  │  - Stripe/PP    │  │  - Stock mgmt   │
│  - Cart         │  │  - Transactions │  │  - Reservations │
└─────────────────┘  └─────────────────┘  └─────────────────┘

┌─────────────────┐  ┌─────────────────┐
│ Notification Svc│  │ Analytics Svc   │
│  - Email        │  │  - Reporting    │
│  - SMS          │  │  - Metrics      │
└─────────────────┘  └─────────────────┘
```

**Service Boundary Strategy:**
1. **Domain-Driven Design (DDD):** Group by business capability
2. **Data Ownership:** Each service owns its data
3. **Loose Coupling:** Minimize inter-service dependencies
4. **High Cohesion:** Related functionality together

**Decomposition Steps:**
```javascript
1. Identify Bounded Contexts
   - User Management (User, Profile, Preferences)
   - Commerce (Products, Orders, Cart)
   - Payments (Transactions, Refunds)
   - Fulfillment (Inventory, Shipping)

2. Define Service APIs
   REST/GraphQL for external clients
   gRPC for inter-service communication

3. Extract Services Incrementally
   Start with loosely coupled services (Notifications, Analytics)
   Then core services (Products, Orders)
   Finally tightly coupled services (Auth, User)
```

### Inter-Service Communication

**Synchronous (gRPC):**
```protobuf
// user.proto
service UserService {
  rpc GetUser (UserRequest) returns (UserResponse);
  rpc ValidateUser (ValidateRequest) returns (ValidateResponse);
}

// Implementation
const client = new UserServiceClient('user-service:50051');
const user = await client.GetUser({ userId: '123' });
```

**Asynchronous (Message Queue):**
```javascript
// Order Service publishes event
await rabbitmq.publish('order.created', {
  orderId: '123',
  userId: 'abc',
  amount: 99.99
});

// Inventory Service subscribes
rabbitmq.subscribe('order.created', async (message) => {
  await reserveInventory(message.orderId);
});

// Notification Service subscribes
rabbitmq.subscribe('order.created', async (message) => {
  await sendOrderConfirmation(message.userId);
});
```

**Event Sourcing Pattern:**
```javascript
// Event Store
{
  eventId: '1',
  eventType: 'OrderCreated',
  aggregateId: 'order-123',
  timestamp: '2024-01-15T10:00:00Z',
  data: { userId: 'abc', items: [...] }
}

// Rebuild state from events
const order = events
  .filter(e => e.aggregateId === 'order-123')
  .reduce((state, event) => applyEvent(state, event), {});
```

### Shared Authentication & Data Consistency

**Authentication Strategy:**
```javascript
// API Gateway handles authentication
┌─────────────────┐
│   API Gateway   │  ← Client request with JWT
│  (Auth Proxy)   │
└─────────────────┘
        ↓
   Verify JWT
        ↓
   Extract user context
        ↓
┌─────────────────┐
│ Microservices   │  ← Request with user context in headers
└─────────────────┘

// Shared JWT validation
const jwt = require('jsonwebtoken');
const publicKey = await fetchPublicKey(); // From Auth Service

middleware.authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = jwt.verify(token, publicKey);
  req.user = decoded;
  next();
};
```

**Data Consistency Patterns:**

**1. Saga Pattern (Orchestration):**
```javascript
// Order Saga Orchestrator
async function createOrderSaga(orderData) {
  const sagaId = generateId();

  try {
    // Step 1: Reserve inventory
    await inventoryService.reserve(orderData.items);

    // Step 2: Process payment
    await paymentService.charge(orderData.payment);

    // Step 3: Create order
    const order = await orderService.create(orderData);

    // Step 4: Send notification
    await notificationService.sendConfirmation(order);

    return order;
  } catch (error) {
    // Compensating transactions (rollback)
    await inventoryService.release(orderData.items);
    await paymentService.refund(orderData.payment);
    throw error;
  }
}
```

**2. Event-Driven (Choreography):**
```javascript
// Each service reacts to events independently

// Order Service
await eventBus.publish('OrderCreated', order);

// Inventory Service listens
eventBus.on('OrderCreated', async (order) => {
  const reserved = await reserveInventory(order.items);
  if (reserved) {
    await eventBus.publish('InventoryReserved', order);
  } else {
    await eventBus.publish('InventoryReservationFailed', order);
  }
});

// Payment Service listens
eventBus.on('InventoryReserved', async (order) => {
  const charged = await chargePayment(order.payment);
  if (charged) {
    await eventBus.publish('PaymentCompleted', order);
  } else {
    await eventBus.publish('PaymentFailed', order);
    await eventBus.publish('ReleaseInventory', order);
  }
});
```

**3. Distributed Transactions (2PC - avoid if possible):**
```javascript
// Two-Phase Commit (complex, not recommended for microservices)
// Better alternatives: Saga, eventual consistency
```

## 2. Scalability: 1,000 → 100,000 Concurrent Users

### Architecture for 100,000 Concurrent Users

```
                    ┌──────────────┐
                    │   Route 53   │  DNS
                    └──────────────┘
                            ↓
                    ┌──────────────┐
                    │  CloudFront  │  CDN (static assets)
                    └──────────────┘
                            ↓
              ┌─────────────────────────┐
              │   Load Balancer (ALB)   │  SSL termination
              └─────────────────────────┘
                     ↓              ↓
         ┌─────────────────┐  ┌─────────────────┐
         │   ECS Fargate   │  │   ECS Fargate   │  Auto-scaling
         │   (API servers) │  │   (API servers) │  10-50 instances
         └─────────────────┘  └─────────────────┘
                     ↓              ↓
         ┌─────────────────────────────────┐
         │      Redis Cluster (ElastiCache)│  Session store
         │      Primary + 2 Read Replicas  │
         └─────────────────────────────────┘
                     ↓
         ┌─────────────────────────────────┐
         │   MongoDB Atlas (Sharded)       │
         │   3 Shards + 3 Replicas each    │
         └─────────────────────────────────┘
```

### 1. Load Balancing

**Application Load Balancer (ALB):**
```javascript
// Health checks
Target Health:
  - HTTP 200 on /health endpoint
  - Unhealthy threshold: 2 failed checks
  - Healthy threshold: 2 successful checks
  - Interval: 30 seconds

// Routing
Rules:
  - /api/* → API Server Target Group
  - /socket.io/* → WebSocket Target Group (sticky sessions)
  - /* → Static S3 bucket
```

**Horizontal Scaling:**
```yaml
# Auto Scaling Policy
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-server
spec:
  minReplicas: 10
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### 2. Database Sharding/Replication

**MongoDB Sharding Strategy:**
```javascript
// Shard key: userId (high cardinality, even distribution)
sh.shardCollection("mydb.users", { userId: "hashed" })

// 3 Shards with 3 replicas each = 9 nodes
Shard 0: [Primary, Secondary, Secondary]
Shard 1: [Primary, Secondary, Secondary]
Shard 2: [Primary, Secondary, Secondary]

// Reads: Distribute across replicas
db.users.find({ userId: "123" }).readPreference("secondaryPreferred")

// Writes: Go to primary
db.users.update({ userId: "123" }, { $set: { name: "John" } })
```

**Read Replicas:**
```javascript
const mongoClient = new MongoClient(uri, {
  readPreference: 'secondaryPreferred',  // Read from replicas
  w: 'majority',                          // Write concern
  retryWrites: true
});
```

### 3. Session Management

**Redis Cluster for Sessions:**
```javascript
// Store sessions in Redis
const session = require('express-session');
const RedisStore = require('connect-redis')(session);
const redis = require('redis');

const redisClient = redis.createCluster({
  rootNodes: [
    { host: 'redis-1', port: 6379 },
    { host: 'redis-2', port: 6379 },
    { host: 'redis-3', port: 6379 }
  ],
  useReplicas: true  // Read from replicas
});

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));
```

**JWT Stateless Authentication:**
```javascript
// Alternative: JWT (no server-side storage)
// Better for microservices, scales horizontally
const jwt = require('jsonwebtoken');

// Generate token
const token = jwt.sign(
  { userId, email, role },
  privateKey,
  { expiresIn: '15m' }
);

// Verify token (stateless)
const decoded = jwt.verify(token, publicKey);
```

### 4. Static Asset Delivery

**CloudFront CDN:**
```javascript
// S3 bucket for static assets
s3://my-app-static/
  ├── css/
  ├── js/
  ├── images/
  └── fonts/

// CloudFront distribution
Origin: my-app-static.s3.amazonaws.com
Cache Behavior:
  - TTL: 1 year
  - Compress objects: Yes
  - Viewer protocol: Redirect HTTP to HTTPS

// Cache invalidation on deployment
aws cloudfront create-invalidation \
  --distribution-id E123456 \
  --paths "/*"
```

**Optimization:**
```javascript
// 1. Asset versioning
output: {
  filename: '[name].[contenthash].js'
}

// 2. Compression
app.use(compression());

// 3. Image optimization
<img
  src="image.jpg"
  srcset="image-480w.jpg 480w, image-1024w.jpg 1024w"
  sizes="(max-width: 600px) 480px, 1024px"
  loading="lazy"
/>
```

## 3. Error Handling & Monitoring

### Comprehensive Strategy

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Frontend   │───▶│   Backend    │───▶│   Database   │
└──────────────┘    └──────────────┘    └──────────────┘
      │                    │                    │
      ↓                    ↓                    ↓
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Sentry     │    │  Datadog APM │    │  MongoDB     │
│  (Errors)    │    │ (Performance)│    │  Logs        │
└──────────────┘    └──────────────┘    └──────────────┘
                           │
                           ↓
                    ┌──────────────┐
                    │  PagerDuty   │  Alerting
                    └──────────────┘
```

### Frontend Error Handling

```typescript
// 1. Error Boundary Component
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    Sentry.captureException(error, {
      contexts: { react: errorInfo }
    });

    this.setState({ hasError: true });
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}

// 2. Global error handler
window.addEventListener('unhandledrejection', (event) => {
  Sentry.captureException(event.reason);
});

// 3. Axios interceptor
axios.interceptors.response.use(
  response => response,
  error => {
    const message = error.response?.data?.message || 'An error occurred';
    toast.error(message);

    Sentry.captureException(error, {
      tags: {
        endpoint: error.config?.url,
        method: error.config?.method
      }
    });

    return Promise.reject(error);
  }
);
```

### Backend Error Handling

```typescript
// 1. Custom Error Classes
class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
  }
}

// 2. Global Error Handler Middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    userId: req.user?.id
  });

  // Send to Sentry
  Sentry.captureException(err, {
    user: { id: req.user?.id },
    tags: { endpoint: req.url }
  });

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }

  // Unknown errors
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message
  });
});

// 3. Async Error Wrapper
const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Usage
app.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json(users);
}));
```

### Database Monitoring

```javascript
// MongoDB slow query logging
db.setProfilingLevel(1, { slowms: 100 });

// Connection monitoring
mongoose.connection.on('error', (error) => {
  logger.error('MongoDB connection error:', error);
  Sentry.captureException(error);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected');
});
```

### APM (Application Performance Monitoring)

```javascript
// Datadog APM
const tracer = require('dd-trace').init({
  service: 'task-api',
  env: process.env.NODE_ENV,
  logInjection: true
});

// Automatic instrumentation for Express, MongoDB, Redis

// Custom metrics
const StatsD = require('node-dogstatsd').StatsD;
const metrics = new StatsD();

app.use((req, res, next) => {
  metrics.increment('api.request', 1, [`endpoint:${req.path}`]);

  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    metrics.histogram('api.response_time', duration, [
      `endpoint:${req.path}`,
      `status:${res.statusCode}`
    ]);
  });

  next();
});
```

### Alerting Rules

```yaml
# PagerDuty / DataDog Monitors
- name: High Error Rate
  query: error_rate > 5%
  window: 5 minutes
  severity: critical

- name: Slow Response Time
  query: p95_response_time > 1000ms
  window: 10 minutes
  severity: warning

- name: Database Connection Issues
  query: mongodb.connections.failed > 10
  window: 1 minute
  severity: critical

- name: Memory Usage High
  query: memory_usage > 85%
  window: 5 minutes
  severity: warning
```
