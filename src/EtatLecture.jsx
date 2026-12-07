// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTAT D'UNE LECTURE, EN UNE LIGNE (1er déc.) — Ventes, Achats, Argent, Messages
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/etatLecture.js (pure). Ici : deux petites lectures, gardées 60 s pour
// tous les écrans —
//   · les lignes de ce type, PROJETÉES (`id`, `meta->>capturedAt` : jamais `data`, §4.4),
//     toutes les pages (`lireTout` de l'appelant, §4.5), aux droits du vendeur (RLS) ;
//   · `/api/sante` → `captures` (la sonde des captures du serveur, public, sans donnée).
// Une lecture ratée ⇒ « pas su » ⇒ RIEN n'est ajouté (l'écran dit déjà « pas lu »).
// UNE phrase, sans couleur de reproche (neutre ; ambre seulement quand il y a un geste
// à faire chez lui : ouvrir Vinted sur ce compte, §7).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateI18n } from './i18n/index.js';
import { Pourquoi } from './natif/Actions.jsx';
import { SUFFIXES, TYPES_ECRAN, lusDeLignes, etatEcran } from './etatLecture.js';

const GARDE_MS = 60e3;
const memo = new Map();   // clé → { t, p }
function garde(cle, f) {
  const x = memo.get(cle);
  if (x && Date.now() - x.t < GARDE_MS) return x.p;
  const p = f().catch(() => null);
  memo.set(cle, { t: Date.now(), p });
  return p;
}
export const oublierEtatLecture = () => memo.clear();

// `lire(query)` → tableau · null : la lecture paginée de l'app (`lireTout`).
function lireLus(type, lire) {
  return garde('lus:' + type, async () => {
    const r = await lire(`id=like.harvest_%25_${SUFFIXES[type]}&select=id,cap:meta->>capturedAt`);
    return lusDeLignes(r, type);
  });
}
function lireCaptures(fetcher) {
  return garde('captures', async () => {
    const r = await fetcher('/api/sante', { cache: 'no-store' });
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    return j && j.ok === true && j.captures && typeof j.captures === 'object' ? j.captures : null;
  });
}

const comptesDits = (e) => (e.comptes.length > 2 ? tr('lecture.comptesN', { n: e.comptes.length }) : e.comptes.join(', '));
export function phraseEtat(e) {
  if (!e) return '';
  if (e.cle === 'panne') return tr(`lecture.panne.${e.type}`, { date: e.depuis ? dateI18n(e.depuis, { day: 'numeric', month: 'short' }).replace(/\.$/, '') : '—' });
  return tr(`lecture.jamais.${e.type}`, { comptes: comptesDits(e) });
}

//   ecran    : 'ventes' · 'achats' · 'compta' · 'messages'
//   comptes  : [{ uid, nom }] (les comptes Vinted reliés, gardés dans les totaux)
//   lire     : (query) → Promise<tableau | null>
export function EtatLecture({ ecran, comptes, lire, fetcher = (typeof fetch === 'function' ? fetch.bind(globalThis) : null) }) {
  const [etat, setEtat] = React.useState(undefined);
  const cleComptes = (Array.isArray(comptes) ? comptes : []).map((c) => c && c.uid).join(',');
  React.useEffect(() => {
    let vivant = true;
    const types = TYPES_ECRAN[ecran] || [];
    if (!cleComptes || !types.length || typeof lire !== 'function' || !fetcher) { setEtat(null); return undefined; }
    Promise.all([lireCaptures(fetcher), ...types.map((t) => lireLus(t, lire))]).then(([captures, ...lus]) => {
      if (!vivant) return;
      const lusParType = Object.fromEntries(types.map((t, i) => [t, lus[i]]));
      setEtat(etatEcran({ ecran, comptes, lusParType, captures }));
    }).catch(() => { if (vivant) setEtat(null); });
    return () => { vivant = false; };
  }, [ecran, cleComptes]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!etat) return null;
  return (
    <div className="vrm-etat-lecture" role="status" data-etat-lecture={etat.cle} data-etat-lecture-type={etat.type}
      style={{ margin: '10px 16px 0', padding: '10px 14px', borderRadius: 12, border: '1px solid var(--n-bord)', background: 'var(--n-carte)', color: 'var(--n-encre)', fontSize: 14, lineHeight: 1.4, fontWeight: etat.cle === 'jamais' ? 600 : 500 }}>
      {/* (7 déc., revue textes/boutons, §7) « jamais lu » : le fait en une phrase courte, le geste (le compte à ouvrir) sous « Pourquoi ? ». */}
      {etat.cle === 'jamais' ? <>
        <span data-etat-lecture-court="">{tr(`lecture.court.${etat.type}`)}</span>
        <Pourquoi attrs={{ 'data-etat-lecture-geste': '' }}>{tr('lecture.geste', { comptes: comptesDits(etat) })}</Pourquoi>
      </> : phraseEtat(etat)}
    </div>
  );
}
export default EtatLecture;
