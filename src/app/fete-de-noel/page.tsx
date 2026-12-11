import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { CampaignImage as Image } from '@/components/marketing/campaign-image';
import { storeIdentity } from '@/lib/legal/store-identity';

const title = 'La fête de Noël de La Maison des Pyjamas';

export const metadata = {
  title,
  description: 'Contactez La Maison des Pyjamas sur WhatsApp ou rendez-vous en boutique pour participer à sa fête de Noël.',
};

export default function ChristmasEventPage() {
  const phone = storeIdentity.whatsapp.replace(/\D/g, '');

  return (
    <main className="xmas-event">
      <section className="xmas-event-hero">
        <div className="xmas-event-hero-copy">
          <h1>{title}</h1>
          <p>Chaque année, à l’occasion de Noël, La Maison des Pyjamas organise une fête.</p>
          <p><strong>Dress code :</strong> les pyjamas de La Maison des Pyjamas.</p>
          <p>Pour participer à la fête, veuillez contacter directement La Maison des Pyjamas sur WhatsApp ou vous rendre en boutique.</p>
          <div className="xmas-event-hero-actions">
            <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className="christmas-btn christmas-btn-light">
              Écrire sur WhatsApp <ArrowUpRight size={19} aria-hidden="true" />
            </a>
            <Link href="/catalogue?collection=noel" className="christmas-text-link">
              Voir les pyjamas <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="xmas-event-hero-image">
          <Image src="/christmas-2026/family-celebration.jpg" alt="Famille en pyjamas assortis dans une ambiance de Noël" fill priority sizes="(max-width: 850px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>
    </main>
  );
}
