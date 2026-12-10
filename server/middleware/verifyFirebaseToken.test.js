import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/firebaseAdmin.js', () => ({ getAdminAuth: vi.fn() }));

const { getAdminAuth } = await import('../lib/firebaseAdmin.js');
const { verifyFirebaseToken } = await import('./verifyFirebaseToken.js');

const verifyIdToken = vi.fn();

/** Minimal Express doubles. */
const makeReq = (authorization) => ({ get: (name) => (name === 'Authorization' ? authorization : undefined) });
function makeRes() {
  return {
    statusCode: 0,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

beforeEach(() => {
  verifyIdToken.mockReset();
  getAdminAuth.mockReturnValue({ verifyIdToken });
});

describe('verifyFirebaseToken', () => {
  it.each([undefined, '', 'Basic abc', 'Token abc', 'Bearer', 'Bearer ', 'Bearer    '])(
    'answers 401 Missing token for header %j and never reaches the route',
    async (header) => {
      const res = makeRes();
      const next = vi.fn();
      await verifyFirebaseToken(makeReq(header), res, next);
      expect(res.statusCode).toBe(401);
      expect(res.body).toEqual({ error: 'Missing token' });
      expect(next).not.toHaveBeenCalled();
      expect(verifyIdToken).not.toHaveBeenCalled();
    },
  );

  it('answers 401 Unauthorized when Firebase rejects the token', async () => {
    verifyIdToken.mockRejectedValue(new Error('auth/id-token-expired'));
    const res = makeRes();
    const next = vi.fn();
    await verifyFirebaseToken(makeReq('Bearer expired-token'), res, next);
    expect(verifyIdToken).toHaveBeenCalledWith('expired-token');
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
    expect(next).not.toHaveBeenCalled();
  });

  it('sets req.user and continues for a valid token', async () => {
    const decoded = { uid: 'u1', name: 'Sample User' };
    verifyIdToken.mockResolvedValue(decoded);
    const req = makeReq('Bearer good-token');
    const res = makeRes();
    const next = vi.fn();
    await verifyFirebaseToken(req, res, next);
    expect(req.user).toBe(decoded);
    expect(next).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(0);
  });

  it('accepts the scheme case-insensitively (RFC 7235) and trims the token', async () => {
    verifyIdToken.mockResolvedValue({ uid: 'u1' });
    const next = vi.fn();
    await verifyFirebaseToken(makeReq('bearer   good-token  '), makeRes(), next);
    expect(verifyIdToken).toHaveBeenCalledWith('good-token');
    expect(next).toHaveBeenCalledOnce();
  });
});
