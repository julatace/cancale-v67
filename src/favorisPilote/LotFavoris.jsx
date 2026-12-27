// ── src/favorisPilote/LotFavoris.jsx — SES 30 MESSAGES, EN LECTURE (27 déc.) ──
// Julien : « on fait les 30 messages, et après on les affiche tous ». L'IA les écrit dans l'extension (ligne `vrm_favoris_lot_{uid}`) et ce sont eux
// qui partent d'abord : l'app les montre, elle ne les écrit jamais (aucun geste de site ici). Rien d'écrit ⇒ rien ; lecture ratée ⇒ dite.
import React from 'react';
import { tr } from '../i18n/index.js';
import { AUTH, SUPABASE_URL, sbAuth } from '../App.jsx';
import { iaOuverte } from '../abonnement/porteIa.js';

export async function lireLotFavoris({ base, headers, owner, uid, fetcher = fetch }) {
  if (!owner || !/^\d{1,20}$/.test(String(uid || ''))) return undefined;
  try {
    const r = await fetcher(`${base}/rest/v1/app_data?id=eq.vrm_favoris_lot_${uid}&owner=eq.${encodeURIComponent(owner)}&select=t:data->lot->textes`, { headers, cache: 'no-store' });
    const l = r.ok ? await r.json() : null;
    return Array.isArray(l) ? (Array.isArray(l[0] && l[0].t) ? l[0].t : []).filter((x) => typeof x === 'string' && x).slice(0, 30) : undefined;
  } catch (_) { return undefined; }
}
export default function LotFavoris({ uid = '', favori = null }) {
  const [textes, setTextes] = React.useState(null);   // null : on lit · undefined : pas su · liste
  const ouvert = iaOuverte();
  React.useEffect(() => { let vivant = true; setTextes(null); if (uid && ouvert) lireLotFavoris({ base: SUPABASE_URL, headers: sbAuth(), owner: AUTH.user?.id, uid }).then((l) => { if (vivant) setTextes(l); }); return () => { vivant = false; }; }, [uid, ouvert]);
  if (!ouvert || !uid || textes === null) return null;
  if (textes === undefined) return <section className="vfm vfl" data-vfl="pas-su"><p className="vfl-n">{tr('fpm.lot.pasSu')}</p></section>;
  if (!textes.length) return null;
  const f = favori || {}, clair = (t) => t.replace(/\{pseudo\}/g, f.pseudo || 'marie_35').replace(/\{article\}/g, f.titre || tr('fpm.lot.article')).replace(/\{prix_offre\}/g, '24 €');
  return (
    <section className="vfm vfl" data-vfl={textes.length} aria-label={tr('fpm.lot.titre', { n: textes.length })}>
      <details><summary><b>{tr('fpm.lot.titre', { n: textes.length })}</b><small>{tr('fpm.lot.note')}</small></summary>
        <ol>{textes.map((t, i) => <li key={t}><i aria-hidden="true">{i + 1}</i><p>{clair(t)}</p></li>)}</ol>
      </details>
    </section>
  );
}
