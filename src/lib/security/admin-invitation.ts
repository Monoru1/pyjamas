export function isAdminInvitationTokenHash(value: unknown): value is string {
  // Supabase Auth hashes email verification tokens with SHA-224.
  return typeof value === 'string' && /^[a-f0-9]{56}$/i.test(value);
}
