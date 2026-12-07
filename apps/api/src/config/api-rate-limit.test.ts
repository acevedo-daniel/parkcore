import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

const originalApiRateLimitMax = process.env.API_RATE_LIMIT_MAX;

describe('API-wide rate limit', () => {
  afterEach(() => {
    if (originalApiRateLimitMax === undefined) {
      delete process.env.API_RATE_LIMIT_MAX;
    } else {
      process.env.API_RATE_LIMIT_MAX = originalApiRateLimitMax;
    }
  });

  it('returns 429 on API routes after exceeding the configured limit while keeping /healthz unlimited', async () => {
    vi.resetModules();
    process.env.API_RATE_LIMIT_MAX = '2';

    const { default: app } = await import('../../app.js');

    const first = await request(app).get('/users/me');
    const second = await request(app).get('/users/me');
    const third = await request(app).get('/users/me');
    const health = await request(app).get('/healthz');

    expect(first.status).toBe(401);
    expect(second.status).toBe(401);
    expect(third.status).toBe(429);
    expect(third.body).toEqual({ error: true, message: 'Too many requests, try again later' });
    expect(third.headers.ratelimit).toBeTypeOf('string');
    expect(third.headers['retry-after']).toBeTypeOf('string');
    expect(health.status).toBe(200);
  });
});
