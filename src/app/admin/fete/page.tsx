import Link from 'next/link';
import { ArrowUpRight, ClipboardList } from 'lucide-react';
import { createAdminClient as createClient } from '@/lib/supabase/admin';
import { updateChristmasRequestStatus } from './actions';

const states: Record<string,string> = {
  requested: 'Demande reçue',
  contacted: 'Contacté',
  confirmed: 'Confirmé par l’équipe',
  cancelled: 'Annulé',
};

export default async function ChristmasEventAdminPage() {
  const supabase = await createClient();
  const { data: requests, error: requestsError } = await supabase.from('christmas_event_requests')
    .select('id,full_name,phone,email,requested_places,status,created_at')
    .order('created_at', { ascending: false }).limit(150);

  return (
    <div className="admin-page space-y-7">
      <header className="admin-heading">
        <div><p>LA MAISON DES PYJAMAS · NOËL 2026</p><h1>La fête de Noël.</h1><span>Consultez et mettez à jour les anciennes demandes de places.</span></div>
        <Link href="/fete-de-noel" target="_blank" className="admin-store-link">Voir la page <ArrowUpRight size={17}/></Link>
      </header>
      <section className="admin-panel p-5 md:p-8">
        <div className="admin-panel-title">
          <div><h2>Historique des demandes de places</h2></div>
          <ClipboardList size={24} className="text-[#b3203a]" />
        </div>
        {requestsError ? (
          <p role="alert" className="admin-medias-message">Impossible de lire les demandes. Vérifiez vos autorisations.</p>
        ) : !requests?.length ? (
          <div className="admin-empty">Aucune demande enregistrée.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="xmas-admin-event-table">
              <thead><tr><th>Date</th><th>Personne</th><th>Contact</th><th>Places demandées</th><th>Suivi</th></tr></thead>
              <tbody>
                {requests.map(request => (
                  <tr key={request.id}>
                    <td>{new Date(request.created_at).toLocaleDateString('fr-FR')}</td>
                    <td><strong>{request.full_name}</strong></td>
                    <td><a className="text-[#b3203a] underline" href={`tel:${request.phone}`}>{request.phone}</a>{request.email && <p className="mt-1 text-xs">{request.email}</p>}</td>
                    <td>{request.requested_places}</td>
                    <td>
                      <form action={updateChristmasRequestStatus} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={request.id}/>
                        <select name="status" defaultValue={request.status} aria-label={`Statut de ${request.full_name}`}>
                          {Object.entries(states).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                        <button type="submit" className="rounded-lg bg-[#b3203a] px-3 py-2 text-xs font-bold text-white">OK</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-upload-note mt-4">Le statut « confirmé » est réservé à une confirmation manuelle. Aucun paiement ni billet numérique n’est déclenché depuis cette page.</p>
      </section>
    </div>
  );
}
