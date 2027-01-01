// ── src/natif/panneau/index.jsx — À L'ORDINATEUR, L'APP PORTE LE DESSIN DU PANNEAU DE L'EXTENSION (31 déc.) ──
// Julien : « Sur l'ordinateur, l'application doit avoir les mêmes designs d'onglets que sur l'extension […] et pareil pour les boutons.
// L'application doit être l'extension, mais qui regroupe toutes les données et beaucoup plus d'informations. »
//   · icones.js et jetons.css sont FABRIQUÉS depuis le panneau (scripts/fabriquer-dessin-panneau.cjs) : une seule source, jamais deux copies ;
//   · panneau.css applique ces mesures aux écrans (couche `vrm-panneau`, chargée par ../refonte-large.css : l'ordinateur seulement) ;
//   · ici, les trois pièces de la coque : l'icône d'un onglet, « Chercher » en tête de la colonne, « Mis à jour … ⟳ » en haut à droite.
// Le téléphone ne rend rien de ce fichier.
import React from 'react';
import { ICONES, TRAIT } from './icones.js';
import { tr } from '../../i18n/index.js';
import { ecouterLue, derniereLue } from '../../tempsReel.js';
import { useRienLu } from '../../rienLu.js';
import { observerTaille } from '../../tailleObservee.js';

export const IconePanneau = ({ nom, taille = 20 }) => (
  // Dessins constants, fabriqués depuis le paquet de l'extension : aucune donnée n'y passe.
  <svg className="px-ico" viewBox="0 0 24 24" width={taille} height={taille} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth={TRAIT} strokeLinecap="round" strokeLinejoin="round" data-px-ico={nom} dangerouslySetInnerHTML={{ __html: ICONES[nom] || '' }}/>
);

// L'entrée de la colonne (sa clé dans l'app) ⇒ l'onglet du panneau. Une entrée que le panneau n'a pas garde l'icône de l'app.
const ONGLET_DU_PANNEAU = Object.freeze({
  journee: 'accueil', garage: 'stock', compta: 'comptabilite', emails: 'emails', annonces: 'annonces', ventes: 'ventes', commandes: 'ventes', achats: 'achats', messages: 'messages',
  favoris: 'favoris', 'favoris-ext': 'favoris', offres: 'offres', performances: 'statistiques', automatisations: 'automatisations', ia: 'activite', vintedaccounts: 'moncompte', sante: 'sante', retours: 'republier', litiges: 'republier',
});
export const iconePanneau = (cle, sinon = null) => { const n = ONGLET_DU_PANNEAU[cle]; return n ? <IconePanneau nom={n}/> : sinon; };

const RACCOURCI = (() => { try { return /Mac/.test(String(navigator.platform || '')) ? '⌘ K' : 'Ctrl K'; } catch (_) { return 'Ctrl K'; } })();
// Le champ « Chercher » du panneau : un bouton, il ouvre LA recherche de la coque (⌘K et « / » inchangés).
export function ChercherColonne() {
  return (
    <button type="button" className="px-chercher" data-px-chercher="" data-recherche-zone="" data-bulle={tr('menu.chercher')} aria-label={tr('menu.chercher')} aria-keyshortcuts={RACCOURCI === '⌘ K' ? 'Meta+K' : 'Control+K'} aria-haspopup="dialog"
      onClick={() => { try { window.dispatchEvent(new Event('vrm:recherche-ouvrir')); } catch (_) { /* rien */ } }}>
      <IconePanneau nom="chercher"/><span>{tr('menu.chercher')}</span><kbd aria-hidden="true" data-px-touche={RACCOURCI}/>
    </button>
  );
}

// ── « Mis à jour il y a N min » ⟳, en haut à droite, sur chaque écran (comme l'en-tête du panneau) ──
// Un tableau qui sait l'heure de SA lecture (TableauTravail, `data-tt-maj-bloc`) la montre à cette même place (panneau.css) ; celle-ci se tait alors.
const quand = (at) => { const s = Math.max(0, Math.round((Date.now() - at) / 1000)); if (s < 45) return tr('tete.lu.instant'); const m = Math.round(s / 60); return m < 60 ? tr('tete.lu.min', { n: m }) : tr('tete.lu.h', { n: Math.round(m / 60) }); };

export function MajTete() {
  const rienLu = useRienLu();
  const [, tic] = React.useReducer((x) => x + 1, 0);
  const [lue, setLue] = React.useState(() => derniereLue());
  const [relit, setRelit] = React.useState(false);
  React.useEffect(() => {
    const off = ecouterLue((at) => setLue(at)); const t = setInterval(tic, 30000);
    return () => { off(); clearInterval(t); };
  }, []);
  const relire = () => {
    setRelit(true); setTimeout(() => setRelit(false), 1200);
    try { window.dispatchEvent(new Event('vrm:relire-coque')); if (window.__vrmVeille) window.__vrmVeille.sonder(); } catch (_) { /* rien */ }
  };
  if (rienLu === true) return null;   // aucune lecture : ni heure ni « Relire » (rien d'inventé)
  return (
    <div className="px-maj" data-px-maj="">
        {/* Pas encore de réponse : la même ligne, invisible, tient sa place (rien ne bouge, rien d'inventé). */}
        {lue ? <span className="px-maj-t" data-copie-vide="" data-px-lu={String(lue)}>{tr('tete.lu', { quand: quand(lue) })}</span>
          : <span className="px-maj-t" aria-hidden="true" style={{ visibility: 'hidden' }}>{tr('tete.lu', { quand: tr('tete.lu.instant') })}</span>}
        <button type="button" className="px-rond" data-px-relire={relit ? '1' : '0'} aria-label={tr('tete.relire')} title={tr('tete.relire')} aria-busy={relit ? 'true' : undefined} onClick={relire}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>
        </button>
    </div>
  );
}
// La fin du titre de la page (le titre, puis son « ? ») : la pastille du compte se pose juste après, comme dans le panneau.
// Mesurée AVANT l'image (requestAnimationFrame, et seulement si le titre a changé) et écrite sur <main> (`--px-titre-fin`) : rien ne saute.
export function suivreTitre(barre) {
  const main = barre && barre.closest('.vrm-main'); if (!main || typeof MutationObserver === 'undefined') return () => {};
  let vu = null, cle = '', vuComptes = false;
  const SUITE = '.vrm-aide-bouton, .av3-puce, .vms-tuile';   // ce qui suit le titre sur sa ligne : « ? », « À jour », Conversations · Favoris
  const drapeau = () => main.toggleAttribute('data-px-maj-tableau', !!main.querySelector('[data-tt-maj-bloc]'));
  // (1er janv.) Ce qui suit le titre change de largeur SANS changer de nombre (la place tenue devient « Vinted lu à 15:01 ») : sa taille est suivie,
  // sinon « Comptes » se posait par-dessus.
  let imS = 0;
  const suivis = new WeakSet(), roS = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (!imS) imS = requestAnimationFrame(() => { imS = 0; poser(true); }); }) : null;   // à l'image suivante : écrire ici même bouclait sous Safari (src/tailleObservee.js)
  const suivre = () => { if (roS) for (const a of main.querySelectorAll(SUITE)) if (!suivis.has(a)) { suivis.add(a); roS.observe(a); } };
  const poser = (force) => {
    suivre();
    drapeau();
    if (force !== true && vu && vu.isConnected && cle === vu.textContent + '|' + main.querySelectorAll(SUITE).length) return;   // rien de neuf : aucune mesure
    const h = [...main.querySelectorAll('h1')].find((x) => x.getClientRects().length); if (!h) { vu = null; return; }
    vu = h; cle = h.textContent + '|' + main.querySelectorAll(SUITE).length;
    const z = (typeof main.currentCSSZoom === 'number' && main.currentCSSZoom > 0) ? main.currentCSSZoom : 1, m = main.getBoundingClientRect(), hb = h.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(h); const rb = r.getBoundingClientRect(); if (!rb.width) { vu = null; return; }   // un titre encore VIDE rend 0 : « Comptes » partait au bord gauche (x = 8), puis revenait
    let fin = rb.right; const cy = hb.top + hb.height / 2;
    for (const a of main.querySelectorAll(SUITE)) { const q = a.getBoundingClientRect(); if (q.width && Math.abs(q.top + q.height / 2 - cy) < 20 && q.left - fin < 64 && q.right > fin) fin = q.right; }
    const v = Math.round((fin - m.left) / z) + 'px'; if (main.style.getPropertyValue('--px-titre-fin') !== v) main.style.setProperty('--px-titre-fin', v);
    // (1er janv. 2027) Achats : « Comptes » se montre quand le titre est mesuré AVEC la feuille de l'écran (src/natif/visuel/inventaire.css).
    if (!vuComptes && getComputedStyle(document.documentElement).getPropertyValue('--achats-feuille').trim()) { vuComptes = true; main.style.setProperty('--px-comptes-vu', 'visible'); }
  };
  // La place que prend la barre à droite : les lignes de titre s'arrêtent avant elle (`--px-droite`), rien ne passe dessous.
  const droite = () => { const m = main.getBoundingClientRect(), b = barre.getBoundingClientRect(); if (!b.width) return; const z = (typeof main.currentCSSZoom === 'number' && main.currentCSSZoom > 0) ? main.currentCSSZoom : 1;
    const v = Math.ceil((m.right - b.left) / z) + 'px'; if (main.style.getPropertyValue('--px-droite') !== v) main.style.setProperty('--px-droite', v); };
  const arreter = observerTaille([barre], droite); droite();
  const force = () => { poser(true); droite(); };
  // (1er janv. 2027, banc cases-fixes) Ce qui suit le titre (ou le titre) vient de NAÎTRE : la place est relue avant que l'image soit peinte ; à l'image suivante,
  // « Comptes » se montrait une image à sa place d'avant, puis sautait de 129 px (Achats).
  const NEUF = 'h1, .n-fsc-colle, ' + SUITE, neuf = (ms) => ms.some((m) => [...(m.addedNodes || [])].some((n) => n.nodeType === 1 && (n.matches(NEUF) || (n.childElementCount && n.querySelector(NEUF)))));
  let im = 0; const mo = new MutationObserver((ms) => { if (neuf(ms)) { poser(true); return; } if (!im) im = requestAnimationFrame(() => { im = 0; poser(); }); });
  mo.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ecran'] }); poser(true);
  window.addEventListener('resize', force); if (document.fonts && document.fonts.ready) document.fonts.ready.then(force).catch(() => {});
  return () => { mo.disconnect(); if (roS) roS.disconnect(); if (imS) cancelAnimationFrame(imS); arreter(); window.removeEventListener('resize', force); if (im) cancelAnimationFrame(im); };
}
