// ═══════════════════════════════════════════════════════════════════════════
// « TOUT VA BIEN ? » EN TÊTE DES PARAMÈTRES — quand quelque chose ne va pas (15 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Une rangée ambre, UN geste (« Voir » ⇒ le panneau « Tout va bien ? »), et rien du
// tout quand tout va bien OU quand on ne sait pas (« pas su » n'est ni une alerte ni
// un feu vert, §5). Les sources sont celles qui existent déjà, jamais recalculées :
//   · un compte pas relu (une panne de capture) : `useEtatCapture` (src/ToutVaBien.jsx,
//     la règle `api/_lib/garde-capture.js`, la même que le cron qui notifie) ;
//   · l'extension d'un appareil actif en retard : `etatVersion` (même fichier) ;
//   · la base injoignable : l'état de la synchro (`onSyncChange`, celui du nuage).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { useEtatCapture } from '../etatCapture.js';
import { etatVersion, ACTIF_MS } from '../../api/_lib/garde-capture.js';
import { EXT_ATTENDUE, onSyncChange, _syncInfo } from '../App.jsx';
import { tr } from '../i18n/index.js';
import { useARegler } from '../aRegler.js';   // (12 déc., une-verite) le nombre de « Tout va bien ? »

// La règle, sans React (le banc et l'audit la jugent) : la liste des choses à regarder.
export function chosesARegarder({ etat, base, maintenant = Date.now(), attendue = EXT_ATTENDUE }) {
  const out = [];
  if (base === 'error' || base === 'refus') out.push({ id: 'base' });
  if (etat && Array.isArray(etat.pannes) && etat.pannes.length) out.push({ id: 'comptes', n: etat.pannes.length });
  if (etat && Array.isArray(etat.appareils)) {
    const vieux = etat.appareils.filter((a) => a && maintenant - (a.at || 0) <= ACTIF_MS && etatVersion(a, attendue) === 'ancienne');
    if (vieux.length) out.push({ id: 'extension', n: vieux.length });
  }
  return out;
}

const texte = (c) => c.id === 'base' ? tr('parametres.alerte.base') : c.id === 'comptes' ? tr('parametres.alerte.comptes', { n: c.n }) : tr('parametres.alerte.extension', { n: c.n });

// (6 déc., Paramètres 3/4) Le hook seul : Paramètres le lit UNE fois et décide où poser la rangée (alerte en tête,
// sinon « Tout va bien ? » dans la carte du compte) — jamais les deux.
export function useChosesARegarder() {
  const { etat } = useEtatCapture();
  const [base, setBase] = React.useState(() => (_syncInfo && _syncInfo.etat) || '');
  React.useEffect(() => onSyncChange((st) => setBase(String(st || ''))), []);
  const out = chosesARegarder({ etat, base });
  // (9 déc., rien-ne-bouge) `lu` : l'état des captures est-il là ? Paramètres l'attend (donnée essentielle) : la rangée d'alerte
  // arrivée après l'écran poussait toutes les catégories de 64 px (banc rien-ne-bouge).
  out.lu = etat !== undefined;
  // …et tant qu'il ne l'est pas, la DERNIÈRE réponse lue sur cet appareil (pour ce compte VRM) tient la place, comme la copie
  // d'écran : la rangée est là dès la première image, la lecture fraîche la confirme ou la retire. Jamais un nom, un compte :
  // seulement « quoi » et « combien ». Première ouverture (rien de gardé) : l'écran attend, au plus le plafond habituel.
  React.useEffect(() => { if (out.lu) ecrireMemo(out.filter((c) => c.id !== 'base')); });
  if (!out.lu) { const m = lireMemo(); if (m) { const avec = out.concat(m); avec.lu = true; avec.memoire = true; return avec; } }
  return out;
}
const CLE_MEMO = 'vrm_alerte_parametres_memo';
const proprio = () => { try { return localStorage.getItem('vrm_local_owner') || ''; } catch (_) { return ''; } };
function lireMemo() {
  try { const m = JSON.parse(localStorage.getItem(CLE_MEMO) || 'null'); if (!m || m.o !== proprio() || !Array.isArray(m.c)) return null;
    return m.c.filter((c) => c && (c.id === 'comptes' || c.id === 'extension') && Number(c.n) > 0).map((c) => ({ id: c.id, n: Number(c.n) })); } catch (_) { return null; }
}
function ecrireMemo(c) {
  try { const v = JSON.stringify({ o: proprio(), c: c.map((x) => ({ id: x.id, n: x.n })) }); if (localStorage.getItem(CLE_MEMO) !== v) localStorage.setItem(CLE_MEMO, v); } catch (_) {}
}

export function AlerteParametres({ onVoir }) {
  const choses = useChosesARegarder();
  const publie = useARegler();
  return <AlerteParametresVue choses={choses} onVoir={onVoir} publie={publie}/>;
}

export function AlerteParametresVue({ choses, onVoir, publie }) {
  // (12 déc., une-verite) LE nombre est celui de « Tout va bien ? » (src/aRegler.js), jamais recompté ici : publié ⇒ « N choses à
  // régler » (0 ⇒ rien) ; pas encore publié ⇒ « À vérifier » sans nombre (pas su ≠ 0) — ce qui suit dit seulement QUOI regarder.
  const n = publie && Number.isFinite(publie.n) ? publie.n : null;
  if (n === 0) return null;
  if (!choses || !choses.length) { if (!n) return null; }
  return (
    <div className="vrm-set-liste vrm-pm-alerte-liste" role="status">
    <button type="button" className="vrm-set-ligne vrm-pm-alerte" data-reglages-alerte={(choses || []).map((c) => c.id).join(' ')} data-a-regler={n === null ? 'passu' : String(n)} onClick={onVoir}>
      <span className="vrm-pm-alerte-point vg-pm-alerte-ic" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10Z"/></svg></span>
      <span className="vrm-set-lib">
        <b>{n === null ? tr('uv.aVerifier') : tr('tvb.resume.points', { n })}</b>
        {choses && choses.length ? <small className="vrm-set-desc">{(() => { const t = choses.map(texte).join(' · '); return t.charAt(0).toLocaleUpperCase() + t.slice(1); })()}</small> : null}
      </span>
      <span className="vrm-pm-alerte-geste"><span className="vg-sr">{tr('parametres.alerte.voir')}</span><svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1.5 1.5 6 6-6 6"/></svg></span>
    </button>
    </div>
  );
}
