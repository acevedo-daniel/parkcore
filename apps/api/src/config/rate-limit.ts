import rateLimit from 'express-rate-limit';
import { env } from './env.js';

function buildRateLimitMessage() {
  return { error: true, message: 'Too many requests, try again later' };
}

function buildRateLimiter(windowMs: number, limit: number) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: buildRateLimitMessage(),
  });
}

export function createApiRateLimiter() {
  return buildRateLimiter(env.API_RATE_LIMIT_WINDOW_MS, env.API_RATE_LIMIT_MAX);
}

export function createAuthRateLimiter() {
  return buildRateLimiter(env.AUTH_RATE_LIMIT_WINDOW_MS, env.AUTH_RATE_LIMIT_MAX);
}

export function createDemoResetRateLimiter() {
  return buildRateLimiter(env.DEMO_RESET_RATE_LIMIT_WINDOW_MS, env.DEMO_RESET_RATE_LIMIT_MAX);
}

export function createDemoCreationRateLimiter() {
  return buildRateLimiter(env.DEMO_CREATION_RATE_LIMIT_WINDOW_MS, env.DEMO_CREATION_RATE_LIMIT_MAX);
}
