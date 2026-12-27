# NestJS authentication with Better Auth and Postgres

Companion code for the article **Add Authentication to a NestJS API with Better Auth: Sign Up, Login, Logout, and Forgot Password**.

A small NestJS 11 API that uses [Better Auth](https://www.better-auth.com/) with Postgres for:

- Email and password sign up, sign in, and sign out
- Forgot password and reset password (the reset link is printed to the server console for local testing)
- A `SessionGuard` and `@CurrentUser()` decorator that protect your own NestJS routes, shown on `GET /profile/me`

Better Auth is mounted directly on Express at `/api/auth/*splat`, before the JSON body parser, so Better Auth can read the raw request stream while every other NestJS route still receives parsed request bodies.

## Requirements

- Node.js 20 or newer
- Docker, or any local Postgres database

## Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/oniseun/nestjs-better-auth-postgres.git
   cd nestjs-better-auth-postgres
   npm install
   ```

2. Start Postgres (skip this if you already have a database):

   ```bash
   docker run --name auth-postgres \
     -e POSTGRES_USER=postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=app_dev \
     -p 5432:5432 \
     -d postgres:16-alpine
   ```

3. Create your `.env` file from the example and put a real random secret in `BETTER_AUTH_SECRET`:

   ```bash
   cp .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   ```env
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/app_dev
   BETTER_AUTH_SECRET=replace-me-with-at-least-32-random-characters
   BETTER_AUTH_URL=http://localhost:3000
   FRONTEND_URL=http://localhost:5173
   PORT=3000
   ```

4. Create the Better Auth tables (`user`, `session`, `account`, and `verification`):

   ```bash
   npx @better-auth/cli migrate --config src/auth/better-auth.ts
   ```

5. Build and start the API:

   ```bash
   npm run build
   npm start
   ```

The API now listens on http://localhost:3000.

## Try the auth flows

Sign up and store the session cookie:

```bash
curl -i -c cookies.txt \
  -X POST http://localhost:3000/api/auth/sign-up/email \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "password": "super-secret-password-123"
  }'
```

Call the protected route:

```bash
curl -i -b cookies.txt http://localhost:3000/profile/me
```

Sign out, then call the protected route again. It now returns `401 Unauthorized`:

```bash
curl -i -b cookies.txt -c cookies.txt \
  -X POST http://localhost:3000/api/auth/sign-out \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{}'

curl -i -b cookies.txt http://localhost:3000/profile/me
```

Sign back in:

```bash
curl -i -c cookies.txt \
  -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{
    "email": "ada@example.com",
    "password": "super-secret-password-123"
  }'
```

Request a password reset. The reset link, including the token in the `/reset-password/<token>` path, is printed in the server terminal:

```bash
curl -i -X POST http://localhost:3000/api/auth/request-password-reset \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{
    "email": "ada@example.com",
    "redirectTo": "http://localhost:5173/reset-password"
  }'
```

Submit the token with a new password:

```bash
curl -i -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:5173" \
  -d '{
    "token": "PASTE_THE_TOKEN_FROM_LOGS_HERE",
    "newPassword": "brand-new-password-456"
  }'
```

## Project layout

```text
src/
  main.ts                          Boots NestJS, mounts Better Auth before the JSON body parser
  app.module.ts                    Registers the profile controller
  auth/
    better-auth.ts                 Better Auth instance backed by a pg Pool
    session.guard.ts               Validates the session cookie and rejects with 401
    current-user.decorator.ts      @CurrentUser() reads the user from the request
  profile/
    profile.controller.ts          GET /profile/me, protected by SessionGuard
```

## Before you ship to production

- Send real reset emails instead of logging the reset link, and consider requiring email verification.
- Use an `https://` base URL so cookies are marked `Secure`, and set `trust proxy` behind a reverse proxy.
- Add rate limiting to the sign in and password reset endpoints.
- Never log tokens or passwords.
- Pin CORS and `trustedOrigins` to your real frontend domains.

## License

MIT
