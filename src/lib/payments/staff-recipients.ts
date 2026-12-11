import { z } from 'zod';

const emailAddress = z.email();

/** ORDER_ADMIN_EMAIL accepts a comma-separated list of operational recipients. */
export function staffRecipients(value = process.env.ORDER_ADMIN_EMAIL) {
  const seen = new Set<string>();
  return (value || '').split(',').map(item => item.trim()).filter(item => {
    const key = item.toLowerCase();
    if (!item || seen.has(key) || !emailAddress.safeParse(item).success) return false;
    seen.add(key);
    return true;
  }).slice(0, 5);
}
