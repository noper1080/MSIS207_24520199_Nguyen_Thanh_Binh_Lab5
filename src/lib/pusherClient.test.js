import { describe, expect, it, vi } from 'vitest';
import { createPusherPool } from './pusherClient.js';

/** Manual scheduler so the deferred disconnect runs exactly when the test says. */
function setup() {
  const clients = [];
  const createClient = vi.fn(() => {
    const client = { disconnect: vi.fn() };
    clients.push(client);
    return client;
  });
  let task = null;
  const schedule = vi.fn((fn) => {
    task = fn;
    return 1;
  });
  const cancel = vi.fn(() => {
    task = null;
  });
  const flush = () => {
    const run = task;
    task = null;
    run?.();
  };
  return { pool: createPusherPool(createClient, schedule, cancel), createClient, clients, flush, cancel };
}

describe('createPusherPool', () => {
  it('creates the client lazily, once, for any number of users', () => {
    const { pool, createClient } = setup();
    expect(createClient).not.toHaveBeenCalled();
    const a = pool.acquire();
    const b = pool.acquire();
    expect(a).toBe(b);
    expect(createClient).toHaveBeenCalledOnce();
  });

  it('keeps the same socket across a room switch (release then acquire in one commit)', () => {
    const { pool, createClient, clients, flush, cancel } = setup();
    const first = pool.acquire();
    pool.release(); // cleanup of the old room
    const second = pool.acquire(); // effect of the new room, same commit
    flush();
    expect(second).toBe(first);
    expect(cancel).toHaveBeenCalled();
    expect(clients[0].disconnect).not.toHaveBeenCalled();
    expect(createClient).toHaveBeenCalledOnce();
  });

  it('disconnects once when the last user leaves, and reconnects with a new client later', () => {
    const { pool, clients, flush, createClient } = setup();
    pool.acquire();
    pool.release();
    flush();
    expect(clients[0].disconnect).toHaveBeenCalledOnce();
    pool.acquire();
    expect(createClient).toHaveBeenCalledTimes(2);
  });

  it('does not disconnect while another user still holds the client', () => {
    const { pool, clients, flush } = setup();
    pool.acquire();
    pool.acquire();
    pool.release();
    flush();
    expect(clients[0].disconnect).not.toHaveBeenCalled();
  });

  it('ignores an extra release', () => {
    const { pool, clients, flush } = setup();
    pool.acquire();
    pool.release();
    pool.release();
    flush();
    expect(clients[0].disconnect).toHaveBeenCalledOnce();
  });
});
