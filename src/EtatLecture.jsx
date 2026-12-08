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
import { Actions, Pourquoi } from './natif/Actions.jsx';
import { Glyphe } from './natif/icones.jsx';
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

export function phraseEtat(e) {
  if (!e) return '';
  if (e.cle === 'panne') return tr(`lecture.panne.${e.type}`, { date: e.depuis ? dateI18n(e.depuis, { day: 'numeric', month: 'short' }).replace(/\.$/, '') : '—' });
  const comptes = e.comptes.length > 2 ? tr('lecture.comptesN', { n: e.comptes.length }) : e.comptes.join(', ');
  return tr(`lecture.jamais.${e.type}`, { comptes });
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
      {/* (8 déc., moins-de-phrases — Julien : « le moins de phrases possible », « que des boutons sinon ») la raison seule
          (« Favoris en cours de lecture »), le geste en BOUTON (« Ouvrir Vinted »), la phrase entière (les comptes nommés) sous
          « Pourquoi ? ». Une panne « on s'en occupe » n'a pas de geste : la raison, et la phrase repliée. */}
      {(() => { const t = phraseEtat(etat); const c = t.indexOf(':'), p = t.indexOf('. ');
        const a = c > 0 ? t.slice(0, c).replace(/[\s\u00a0]+$/, '') : p > 0 ? t.slice(0, p + 1) : t;
        const geste = etat.cle === 'jamais' || (etat.cle === 'panne' && (etat.type === 'ventes' || etat.type === 'achats'));
        return <>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <b style={{ fontWeight: 600, minWidth: 0 }} data-etat-lecture-raison="">{a}</b>
            {geste ? <Actions attrs={{ style: { padding: 0, flexShrink: 0 } }} elements={[{ cle: 'ouvrir-vinted', icone: <Glyphe nom="link" taille={18}/>, libelle: tr('lecture.ouvrir'),
              onClick: () => { try { window.open('https://www.vinted.fr/', '_blank', 'noopener'); } catch (_) {} } }]}/> : null}
          </span>
          {a !== t ? <Pourquoi attrs={{ 'data-etat-lecture-geste': '', style: { padding: 0 } }}>{t}</Pourquoi> : null}
        </>; })()}
    </div>
  );
}
export default EtatLecture;
