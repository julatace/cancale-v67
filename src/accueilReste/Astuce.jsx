// ═══════════════════════════════════════════════════════════════════════════
// L'ASTUCE D'UN GESTE QUI NE SE VOIT PAS (17 déc., accompagnement-app)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « que tout soit beaucoup plus accompagné », « pas trop de texte », « pouvoir tout contrôler soi-même ».
// UNE astuce par écran, pour un geste qu'aucun bouton ne montre (glisser une annonce, une vente à envoyer, un colis à retirer) :
//   · un petit dessin du geste + UNE phrase (≤ 8 mots) + « OK » ;
//   · montrée UNE fois, pour de bon : vue notée à l'affichage dans les aides du COMPTE (`vrm_aides_accueil.astucesVues`,
//     synchronisée — jamais revue sur un autre appareil), « OK » la range ;
//   · coupable : Paramètres → Aide → « Astuces des gestes » (`off.astuces`) ;
//   · au doigt seulement (le geste n'existe pas à la souris) ; jamais pour un compte installé (plus de 30 jours, ou date
//     pas sue : un vendeur installé n'est jamais interrompu, src/accueilReste/aides.js) ;
//   · RIEN NE BOUGE : la décision est prise UNE fois, au montage, quand le nuage est déjà lu (sinon rien, jamais une astuce
//     qui arrive après coup et pousse la liste) ; seul SON « OK » la retire.
// La règle (quand la montrer) : `aideActive`/`astuceVue` exécutées par scripts/audit-accueil-reste.cjs (§U), le rendu par le banc
// scripts/bancs/accompagnement-app.cjs (§A).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { OUTILS } from './deps.js';
import { CLE_AIDES, aideActive, astuceVue, noterAstuceVue, lireAides } from './aides.js';

// Les écrans qui ont une astuce, et son geste (le dessin).
export const ASTUCES = Object.freeze({ annonces: 'glisser', ventes: 'glisser', achats: 'glisser' });

export function astuceAMontrer(ecran, { reglage, creeLe, exemple = false, doigt = false, nuagePret = false } = {}) {
  if (!ASTUCES[ecran] || !doigt || !nuagePret) return false;
  if (!aideActive(reglage, 'astuces', { creeLe, exemple })) return false;
  return !astuceVue(lireAides(reglage), ecran);
}

const auDoigt = () => { try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (_) { return false; } };
const nuageLu = () => { try { return globalThis.__vrmNuagePret === true; } catch (_) { return false; } };

// Le dessin du geste : une rangée, et la flèche qui la glisse à gauche (trait fin, couleur du texte).
function Dessin({ geste }) {
  return (
    <svg width="44" height="32" viewBox="0 0 44 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="2" y="6" width="34" height="14" rx="4" opacity=".55"/>
      <path d="M8 13h12" opacity=".55"/>
      {geste === 'glisser'
        ? <><path d="M40 13H26"/><path d="M29 10l-3 3 3 3"/></>
        : <><circle cx="27" cy="13" r="3"/><circle cx="27" cy="13" r="6.5" opacity=".45"/></>}
      <path d="M27 20v6" opacity=".55"/>
    </svg>
  );
}

export function Astuce({ ecran, colonne = '' }) {
  useLangue();
  // La décision, UNE fois, au montage (rien n'apparaît après coup).
  const [montrer, setMontrer] = React.useState(() => {
    try {
      return astuceAMontrer(ecran, { reglage: OUTILS.load(CLE_AIDES, null), creeLe: OUTILS.creeLe(), exemple: OUTILS.exemple(), doigt: auDoigt(), nuagePret: nuageLu() });
    } catch (_) { return false; }
  });
  // Vue = notée tout de suite (montrée une fois) ; l'astuce reste à l'écran jusqu'à son « OK » ou la sortie de l'écran.
  React.useEffect(() => {
    if (!montrer) return;
    try {
      const avant = OUTILS.load(CLE_AIDES, null);
      OUTILS.save(CLE_AIDES, noterAstuceVue(avant, ecran));
    } catch (_) {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!montrer) return null;
  const carte = (
    <div className="vrm-astuce" role="note" data-astuce={ecran}
      style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '0 0 12px', padding: '0 4px 0 12px', minHeight: 52,
        background: 'var(--n-carte)', border: '1px solid var(--n-bord)', borderRadius: 'var(--n-r-carte, 12px)', color: 'var(--n-encre-2)' }}>
      <span style={{ flex: '0 0 auto', display: 'grid', placeItems: 'center', color: 'var(--n-encre-2)' }}><Dessin geste={ASTUCES[ecran]}/></span>
      <p style={{ flex: '1 1 auto', margin: 0, fontSize: 'var(--n-t-corps, 14px)', lineHeight: 1.35, color: 'var(--n-encre)' }}>{tr('astuce.' + ecran)}</p>
      <button type="button" className="sb-lien" data-astuce-ok="" onClick={() => setMontrer(false)} style={{ flex: '0 0 auto', minWidth: 44, minHeight: 44 }}>{tr('astuce.ok')}</button>
    </div>
  );
  // `colonne` : la gouttière de l'écran (ex. `n-v4-col`), posée AUTOUR de la carte, seulement quand elle se montre.
  return colonne ? <div className={colonne}>{carte}</div> : carte;
}

export default Astuce;
