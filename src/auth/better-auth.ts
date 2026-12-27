import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { Pool } from 'pg';

export const authPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const auth = betterAuth({
  database: authPool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [process.env.FRONTEND_URL ?? 'http://localhost:5173'],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword({ user, url }) {
      // Swap this log for your email provider (Resend, SES, Postmark)
      console.log(`[auth] Password reset link for ${user.email}: ${url}`);
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh session expiry once a day
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5, // 5 minute signed cookie cache
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
