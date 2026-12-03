# URL Shortener API

A secure, production-ready RESTful API for the Authenticated URL Shortener application. Built with Node.js, Express, TypeScript, MongoDB (Mongoose), and JWT-based authentication with email OTP verification, structured with a layered **Repository Pattern** and **Dependency Injection** architecture.

---

## Features

- **User Registration** with email OTP verification (single-use, 10-minute expiry, 5-attempt brute-force lock)
- **Secure Login** with bcrypt password verification and unverified account blocking
- **JWT Authentication** stored in HTTP-Only cookies and returned for cross-origin Bearer auth
- **Email OTP System** with 60-second resend cooldown and previous-OTP invalidation (Brevo HTTP API & Nodemailer SMTP)
- **URL Shortening** with cryptographically secure 7-character short codes and collision-safe retry loop
- **Duplicate URL Prevention** — canonical URL normalization per user, compound partial unique MongoDB index on `(userId, normalizedOriginalUrl)`, and atomic HTTP `409 Conflict` (`URL_ALREADY_EXISTS`) responses
- **Safe Legacy Migration** — idempotent backfill script (`npm run migrate:urls`) that preserves existing records without silently deleting data
- **Ownership Enforcement** — users can only manage their own URLs (server-side IDOR protection)
- **Public Redirect** endpoint (`GET /s/:shortCode`) with atomic click counter increment
- **Rate Limiting** — 100 req/15min globally, 10 req/15min on auth routes
- **Security Headers** via Helmet
- **Centralized Error Handling** with operational vs programmer error distinction and structured error codes
- **Fail-Fast Environment Validation** via Zod

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Runtime | Node.js (v20+) |
| Framework | Express.js v5 |
| Language | TypeScript (strict mode) |
| Database | MongoDB via Mongoose ODM |
| Architecture | Repository Pattern + Manual DI Container |
| Authentication | JSON Web Tokens (`jsonwebtoken`) |
| Password Hashing | `bcryptjs` (12 salt rounds) |
| Validation & DTOs | Zod v4 |
| Email | Brevo HTTP API / Nodemailer |
| Security | Helmet, `express-rate-limit`, `cookie-parser` |

---

## Architecture (Repository Pattern & SOLID)

The backend strictly separates **Presentation**, **Application**, **Domain/Contract**, and **Infrastructure** layers:

```
HTTP Request
    │
    ▼
Express Router + Middleware (Helmet, CORS, Rate Limiter, Auth Guard, Zod DTO Validator)
    │
    ▼
Controller (AuthController, UrlController) — depends only on Service interfaces
    │
    ▼
Service Layer (AuthService, UrlService) — business logic, depends only on Repository interfaces
    │
    ▼
Mapper Layer (UserMapper, OtpMapper, UrlMapper) — Mongoose Document <-> Domain Entity <-> Response DTO
    │
    ▼
Repository Layer (UserRepository, OtpRepository, UrlRepository) — encapsulates Mongoose models
    │
    ▼
MongoDB Atlas
```

### Key Architectural Principles
- **Dependency Inversion**: `AuthService` and `UrlService` depend on `IUserRepository`, `IOtpRepository`, `IUrlRepository`, and `IEmailService` interfaces — never directly on Mongoose models.
- **Dependency Injection**: `src/di/container.ts` wires concrete repositories, infrastructure services, application services, controllers, and auth middleware.
- **No Raw Mongoose Documents in Controllers**: Repositories map Mongoose documents into plain Domain Entities (`UserEntity`, `OtpEntity`, `UrlEntity`), and Services return plain Response DTOs (`UserResponseDto`, `UrlResponseDto`).

### Directory Structure

```
api/
└── index.ts                   # Vercel serverless entry point
src/
├── config/                    # Zod-validated env config (env.ts) & CORS helper (cors.ts)
├── constants/                 # Error codes, error messages, success messages
├── controllers/               # Thin HTTP handlers (AuthController, UrlController)
├── di/                        # Composition root / DI container (container.ts)
├── dtos/                      # Zod request schemas & request/response DTO interfaces
├── interfaces/
│   ├── repositories/          # IRepository, IUserRepository, IOtpRepository, IUrlRepository
│   └── services/              # IAuthService, IUrlService, IEmailService
├── lib/                       # MongoDB connection manager & safe legacy URL migration
├── mappers/                   # UserMapper, OtpMapper, UrlMapper
├── middleware/                # Auth middleware factory, error handler, rate limiter, validator
├── models/                    # Mongoose UserModel, OtpModel, UrlModel schemas
├── repositories/              # BaseRepository, UserRepository, OtpRepository, UrlRepository
├── routes/                    # Express routers wired via DI container
├── scripts/                   # Standalone CLI scripts (migrate-urls.ts)
├── services/                  # AuthService, UrlService, EmailService
├── types/                     # Domain entities, HttpStatusCode, Express Request extension
├── utils/                     # AppError hierarchy, asyncHandler, urlNormalizer, token, nanoid
├── app.ts                     # Express application configuration
└── server.ts                  # HTTP server bootstrap and DB connection
```

---

## Duplicate URL Prevention

The same user cannot shorten the same destination URL twice (while different users remain able to shorten the same URL independently):

1. **Canonical Normalization (`src/utils/url-normalizer.ts`)**:
   - Lowercases scheme and hostname, strips default ports (`:80`, `:443`), normalizes root and trailing slashes, and sorts query parameters deterministically.
   - Preserves meaningful path casing, query parameters, and URL fragments (`#section`).
2. **Service Pre-Check + Atomic Index**:
   - `UrlService.createUrl` checks `findByUserAndNormalizedUrl(userId, normalizedOriginalUrl)` before inserting.
   - `UrlModel` enforces a compound partial unique index `unique_user_normalized_url` on `{ userId: 1, normalizedOriginalUrl: 1 }` (`partialFilterExpression: { normalizedOriginalUrl: { $type: 'string' } }`), guaranteeing race-condition safety under simultaneous requests.
   - `UrlRepository.create` distinguishes MongoDB `11000` errors on `unique_user_normalized_url` (throws `409 Conflict` with code `URL_ALREADY_EXISTS`) from `shortCode` collisions (retries short code generation).
3. **Safe Migration for Existing Records (`src/lib/url-migration.ts`)**:
   - Available on demand via `npm run migrate:urls` for any environment with pre-existing URL records.
   - Backfills `normalizedOriginalUrl` on the earliest canonical record for each `(userId, normalizedUrl)` pair and preserves any pre-existing duplicate records untouched without silently deleting user data.

---

## Prerequisites

- Node.js v20 or higher
- npm v9 or higher
- MongoDB Atlas account or local MongoDB instance

---

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/mhdadil-kk/url-shortener-api.git
cd url-shortener-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/url_shortener_dev
JWT_SECRET=your_super_secret_jwt_key_at_least_32_characters_long
JWT_EXPIRES_IN=2h

# Optional: Production Email Delivery (Brevo HTTP API or SMTP)
BREVO_API_KEY=your_brevo_api_key
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@email.com
SMTP_PASS=your_smtp_password
FROM_EMAIL="ShortLink <noreply@shortlink.app>"
```

### 4. Start development server

```bash
npm run dev
```

The server starts on `http://localhost:5000`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start development server with hot reload (`tsx watch`) |
| `npm run build` | Install dev dependencies and compile TypeScript to `dist/` |
| `npm run start` | Run compiled production build (`node dist/src/server.js`) |
| `npm run migrate:urls` | Safely backfill `normalizedOriginalUrl` and ensure unique index |
| `npx tsc --noEmit` | Type-check without emitting |

---

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user, send OTP |
| `POST` | `/api/auth/verify-otp` | Public | Verify OTP, activate account, issue JWT |
| `POST` | `/api/auth/resend-otp` | Public | Resend OTP (60s cooldown) |
| `POST` | `/api/auth/login` | Public | Login (verified accounts only) |
| `GET` | `/api/auth/me` | Protected | Get current user profile DTO |
| `POST` | `/api/auth/logout` | Protected | Clear auth cookie |

### URL Management

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/urls` | Protected | Create shortened URL (`409` `URL_ALREADY_EXISTS` if duplicate for user) |
| `GET` | `/api/urls` | Protected | List user's URLs |
| `GET` | `/api/urls/:id` | Protected | Get single URL (ownership enforced) |
| `DELETE` | `/api/urls/:id` | Protected | Delete URL (ownership enforced) |

### Public

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/s/:shortCode` | Public | Redirect to original URL (increments clicks) |

---

## Error Responses

All operational errors follow a consistent structure:

```json
{
  "status": "error",
  "statusCode": 409,
  "code": "URL_ALREADY_EXISTS",
  "message": "You have already shortened this URL."
}
```

| Status Code | Meaning |
| :--- | :--- |
| `400` | Validation error or bad request |
| `401` | Missing or invalid authentication token |
| `403` | Authenticated but forbidden (unverified account or wrong ownership) |
| `404` | Resource not found |
| `409` | Conflict (duplicate verified email or `URL_ALREADY_EXISTS`) |
| `429` | Too many requests (rate limit or OTP attempt limit) |
| `500` | Internal server error |
