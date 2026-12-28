// ── src/favorisPilote/LotFavoris.jsx — SES 30 MESSAGES, EN LECTURE (27 déc.) ──
// Julien : « on fait les 30 messages, et après on les affiche tous ». L'IA les écrit dans l'extension (ligne `vrm_favoris_lot_{uid}`) et ce sont eux
// qui partent d'abord : l'app les montre, elle ne les écrit jamais (aucun geste de site ici). Rien d'écrit ⇒ rien ; lecture ratée ⇒ dite.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { AUTH, SUPABASE_URL, sbAuth } from '../App.jsx';
import { iaOuverte } from '../abonnement/porteIa.js';

const euros = (n) => `${n.toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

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
  // 5.818 (28 déc.) : l'aperçu prend les valeurs de SON favori le plus récent ; une valeur pas sue reste un repère « [pseudo] » (jamais un pseudo ou
  //    un prix inventé qui aurait l'air vrai), et c'est dit sous la liste.
  const f = favori || {}, vals = { pseudo: f.pseudo || '', article: f.titre || '', prix_offre: Number(f.offre) > 0 ? euros(Number(f.offre)) : '' };
  let repere = false;
  // La clé d'un repère : SA variable et son rang parmi les repères de cette variable (« pseudo·2 »), pas la position du morceau.
  const clair = (t) => { const vu = {}; return String(t).split(/(\{(?:pseudo|article|prix_offre)\})/g).map((x) => {
    const m = /^\{(pseudo|article|prix_offre)\}$/.exec(x); if (!m) return x;
    if (vals[m[1]]) return vals[m[1]];
    vu[m[1]] = (vu[m[1]] || 0) + 1;
    repere = true; return <span key={m[1] + '·' + vu[m[1]]} className="vfl-var" data-vfl-var={m[1]}>[{tr('fpm.lot.var.' + m[1])}]</span>;
  }); };
  const lignes = textes.map((t) => clair(t));
  return (
    <section className="vfm vfl" data-vfl={textes.length} aria-label={tr('fpm.lot.titre', { n: textes.length })}>
      <details><summary><b>{tr('fpm.lot.titre', { n: textes.length })}</b><small>{tr('fpm.lot.note')}</small></summary>
        <ol>{textes.map((t, i) => <li key={t}><i aria-hidden="true">{i + 1}</i><p>{lignes[i]}</p></li>)}</ol>
        {repere ? <p className="vfl-n" data-vfl-exemple="">{tr('fpm.lot.repere')}</p> : null}
      </details>
    </section>
  );
}
