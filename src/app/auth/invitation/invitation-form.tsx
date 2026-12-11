'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAdminInvitationTokenHash } from '@/lib/security/admin-invitation';
import { createClient } from '@/lib/supabase/client';

export function InvitationForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function acceptInvitation() {
    if (pending) return;
    const tokenHash = new URLSearchParams(window.location.hash.slice(1)).get('token_hash');
    if (!isAdminInvitationTokenHash(tokenHash)) {
      setError(true);
      return;
    }

    setPending(true);
    setError(false);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.verifyOtp({ type: 'invite', token_hash: tokenHash });
      if (authError) {
        setError(true);
        return;
      }
      window.history.replaceState(null, '', window.location.pathname);
      const { data: isAdmin, error: roleError } = await supabase.rpc('is_admin_account');
      if (roleError || !isAdmin) {
        await supabase.auth.signOut();
        setError(true);
        return;
      }
      router.replace('/admin/reset-password');
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-page">
      <section>
        <p>LA MAISON DES PYJAMAS</p>
        <h1>Accepter votre invitation.</h1>
        <span>Confirmez votre accès à l’administration de la boutique, puis choisissez votre mot de passe.</span>
        <div className="login-form">
          {error && <p role="alert" className="login-error">Invitation invalide ou expirée. Contactez le propriétaire de la boutique.</p>}
          <button type="button" disabled={pending} onClick={acceptInvitation}>
            {pending ? 'Vérification…' : 'Accepter l’invitation'}
          </button>
        </div>
      </section>
    </main>
  );
}
