// ── src/favorisPilote/LotFavoris.jsx — SES 30 MESSAGES, EN LECTURE (27 déc.) ──
// Julien : « on fait les 30 messages, et après on les affiche tous ». L'IA les écrit dans l'extension (ligne `vrm_favoris_lot_{uid}`) et ce sont eux
// qui partent d'abord : l'app les montre, elle ne les écrit jamais (aucun geste de site ici). Rien d'écrit ⇒ rien ; lecture ratée ⇒ dite.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { AUTH, SUPABASE_URL, sbAuth } from '../App.jsx';
import { iaOuverte } from '../abonnement/porteIa.js';
import { lotFavoriQuiSert, sourceLotFavori, styleFavoriPropre, STYLE_FAVORI_DEFAUT } from '../favorisIa.js';
import { fnLotMontre } from '../favorisNaturels.js';

const euros = (n) => `${n.toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

// (29 déc., son choix « Messages écrits par VRM ») LE LOT QUI SERT, la même règle que l'extension (`lotFavoriQuiSert`) : rien choisi ⇒ les trente
//    écrits par VRM (ou SA copie modifiée), pour SON offre et SON tu / vous ; une IA choisie ⇒ le lot qu'elle a écrit. `source` : 'ecrit' | 'chrome' | 'vrm'.
export async function lireLotFavoris({ base, headers, owner, uid, fetcher = fetch, avecSource = false }) {
  if (!owner || !/^\d{1,20}$/.test(String(uid || ''))) return undefined;
  try {
    const o = `&owner=eq.${encodeURIComponent(owner)}`;
    const [r, g] = await Promise.all([fetcher(`${base}/rest/v1/app_data?id=eq.vrm_favoris_lot_${uid}${o}&select=t:data->lot->textes,lo:data->lot->>offre,li:data->lot->>ia,i:data->>ia`, { headers, cache: 'no-store' }),
      fetcher(`${base}/rest/v1/app_data?id=eq.vrm_favoris_reglages_${uid}${o}&select=s:data->style,om:data->>offreMode`, { headers, cache: 'no-store' })]);
    const l = r.ok ? await r.json() : null, x = g.ok ? await g.json() : null;
    if (!Array.isArray(l) || !Array.isArray(x)) return undefined;
    const y = l[0] || {}, t = (Array.isArray(y.t) ? y.t : []).filter((v) => typeof v === 'string' && v).slice(0, 30), rg = x[0] || {};
    const stocke = t.length ? { textes: t, offre: y.lo === 'true', ia: y.li || '' } : null, offre = ['pct', 'euros', 'prix'].includes(rg.om);
    const servi = fnLotMontre(lotFavoriQuiSert(stocke, y.i || '', offre, styleFavoriPropre(rg.s) || STYLE_FAVORI_DEFAUT)), textes = servi ? servi.textes.slice(0, 30) : [];
    return avecSource ? { textes, source: sourceLotFavori(y.i || '') } : textes;
  } catch (_) { return undefined; }
}
// (1er janv. 2027) Gardés par compte le temps de la page : changer de compte et revenir ne fait ni disparaître ni sauter la liste.
const MEMOIRE = new Map();
export default function LotFavoris({ uid = '', favori = null }) {
  const cle = String(AUTH.user?.id || '') + ':' + uid, garde = MEMOIRE.get(cle);   // l'appelant monte une liste par compte (`key`)
  const [textes, setTextes] = React.useState(garde ? garde.textes : null);   // null : on lit · undefined : pas su · liste
  const [source, setSource] = React.useState(garde ? garde.source : '');
  const ouvert = iaOuverte();
  React.useEffect(() => { let vivant = true; if (uid && ouvert) lireLotFavoris({ base: SUPABASE_URL, headers: sbAuth(), owner: AUTH.user?.id, uid, avecSource: true }).then((l) => { if (l) MEMOIRE.set(cle, l); if (!vivant) return; if (l) { setTextes(l.textes); setSource(l.source); } else setTextes((x) => x || undefined); }); return () => { vivant = false; }; }, [uid, ouvert]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!ouvert || !uid) return null;
  if (textes === null) return <section className="vfm vfl" data-vfl="lecture" aria-busy="true"><p className="vfl-n vfl-attend">{tr('eva.m.lecture')}</p></section>;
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
      <details><summary><b>{tr('fpm.lot.titre', { n: textes.length })}</b><small data-vfl-source={source || undefined}>{source === 'ecrit' ? tr('fpm.lot.vrm') : tr('fpm.lot.note')}</small></summary>
        <ol>{textes.map((t, i) => <li key={t}><i aria-hidden="true">{i + 1}</i><p>{lignes[i]}</p></li>)}</ol>
        {repere ? <p className="vfl-n" data-vfl-exemple="">{tr('fpm.lot.repere')}</p> : null}
      </details>
    </section>
  );
}
