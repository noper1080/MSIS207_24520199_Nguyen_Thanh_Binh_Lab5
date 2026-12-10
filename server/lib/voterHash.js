import { createHash } from 'node:crypto';

/**
 * Anonymous, stable voter fingerprint: sha256(ip + uid) as hex. The raw uid/ip are never stored.
 * @param {string} ip
 * @param {string} uid
 */
export function voterHash(ip, uid) {
  return createHash('sha256').update(`${ip}${uid}`).digest('hex');
}
