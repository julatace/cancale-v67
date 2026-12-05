// ── src/natif/FiltrePlateformes.jsx — le filtre « Toutes · Vinted · Leboncoin · eBay · Vestiaire » d'un onglet (25 nov.) ──
// Julien : « On doit avoir un filtre avec toutes les plateformes et par plateforme dans les onglets. » — « laisse le design
// de l'app actuel ». Aucune forme neuve :
//   · au téléphone, LA RANGÉE DE PUCES d'Annonces (`.n-ad-puces` / `.n-ad-puce`, src/natif/visuel/inventaire.css : défile de
//     côté, 44 au doigt, la pilule 32), chaque puce avec le VRAI logo du site (`LogoSite`) et son nombre ;
//   · à l'ordinateur, une entrée du menu de filtres EXISTANT du tableau de travail (`filtreTableau`, le logo dans le menu).
// La règle (quelle ligne est de quel site, quelles entrées, le choix retenu) : src/filtrePlateforme.js — une seule.
// `useFiltrePlateforme(ecran)` : [choix, choisir] — le choix de CET appareil pour CET écran, partagé entre les morceaux d'un
// même écran (Ventes : À envoyer, En route, Terminées), relu au retour sur l'écran ; il ne touche à aucune donnée.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Puce } from './Puce.jsx';
import { LogoSite } from './LogoSite.jsx';
import { nomPlateforme } from '../plateformes.js';
import { TOUTES, lireChoixPlateforme, ecrireChoixPlateforme, lireChoixCompte, ecrireChoixCompte } from '../filtrePlateforme.js';
import './visuel/inventaire.css';

const EVT = 'vrm:filtre-plateforme';

// (4 déc., lot reprise-ecrans-natif) LE CHOIX SUIT AUSSI LE COMPTE VRM (Julien, 11 nov. : « chaque écran se rouvre comme on
// l'a laissé, sur n'importe quel appareil ») : la coque (src/App.jsx) pose ici comment lire et noter le choix retenu pour le
// compte (`vrm_reprise_ecrans`, `filtre_<écran>`, src/repriseSynchro.js). Celui du compte d'abord, sinon celui de cet appareil ;
// le nuage relu (ou l'autre appareil) ne remplace qu'un choix pas touché ici depuis l'ouverture.
let synchro = null;
const touches = new Set();
export function poserSynchroFiltrePlateforme(s) { synchro = s && typeof s.lire === 'function' ? s : null; }
const choixRetenu = (ecran) => { try { const v = synchro ? synchro.lire(ecran) : null; return v === TOUTES || (typeof v === 'string' && v) ? v : null; } catch (_) { return null; } };

export function useFiltrePlateforme(ecran) {
  const [choix, setChoix] = React.useState(() => choixRetenu(ecran) || lireChoixPlateforme(ecran));
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.ecran === ecran) setChoix(d.choix); };
    window.addEventListener(EVT, f);
    const adopter = () => { if (touches.has(ecran)) return; const v = choixRetenu(ecran); if (v) setChoix(v); };
    const off = synchro && typeof synchro.ecouter === 'function' ? synchro.ecouter(adopter) : null;
    return () => { window.removeEventListener(EVT, f); if (typeof off === 'function') off(); };
  }, [ecran]);
  const choisir = React.useCallback((c) => {
    setChoix(c);
    touches.add(ecran);
    ecrireChoixPlateforme(ecran, c);
    try { if (synchro && typeof synchro.noter === 'function') synchro.noter(ecran, c); } catch (_) { /* rien : le choix reste posé sur cet appareil */ }
    try { window.dispatchEvent(new CustomEvent(EVT, { detail: { ecran, choix: c } })); } catch (_) { /* rien : le choix reste posé ici */ }
  }, [ecran]);
  return [choix, choisir];
}

// (27 nov.) Le choix du filtre « Compte » d'un écran, retenu PAR VENDEUR (`vendeur` : l'identifiant de sa session VRM) sur
// cet appareil, comme le choix du site (src/filtrePlateforme.js). Sans vendeur connu : rien n'est retenu, « Tous les comptes ».
export function useFiltreCompte(ecran, vendeur) {
  const [choix, setChoix] = React.useState(() => lireChoixCompte(ecran, vendeur));
  React.useEffect(() => { setChoix(lireChoixCompte(ecran, vendeur)); }, [ecran, vendeur]);
  const choisir = React.useCallback((c) => { setChoix(c); ecrireChoixCompte(ecran, vendeur, c); }, [ecran, vendeur]);
  return [choix, choisir];
}

// (3 déc., lot gestes-partout) LES SITES PAS LUS d'un écran, posés par celui qui SAIT (la coque : la lecture d'un site a raté,
// `null`) et lus par le filtre du même écran. Mémoire de la page seulement ; rien n'est écrit.
const pasLusEcrans = new Map();
const EVT_PL = 'vrm:filtre-pas-lus';
export function poserPasLus(ecran, sites) {
  const v = (Array.isArray(sites) ? sites : []).filter(Boolean).join(',');
  if ((pasLusEcrans.get(ecran) || '') === v) return;
  if (v) pasLusEcrans.set(ecran, v); else pasLusEcrans.delete(ecran);
  try { window.dispatchEvent(new CustomEvent(EVT_PL, { detail: { ecran } })); } catch (_) { /* rien */ }
}
export const lirePasLus = (ecran) => { const v = pasLusEcrans.get(ecran); return v ? v.split(',') : []; };
export function usePasLus(ecran) {
  const [v, setV] = React.useState(() => pasLusEcrans.get(ecran) || '');
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.ecran === ecran) setV(pasLusEcrans.get(ecran) || ''); };
    window.addEventListener(EVT_PL, f); setV(pasLusEcrans.get(ecran) || '');
    return () => window.removeEventListener(EVT_PL, f);
  }, [ecran]);
  return React.useMemo(() => (v ? v.split(',') : []), [v]);
}

const nom = (cle) => (cle === TOUTES ? tr('fp.toutes') : nomPlateforme(cle));

// La rangée du téléphone. `options` : optionsPlateformes(…) ; vide ⇒ rien (moins de deux sites : rien à filtrer).
export function FiltrePlateformes({ ecran, options, valeur, onChange, className = '' }) {
  if (!Array.isArray(options) || options.length < 3) return null;
  return (
    <div className={'n-ad-puces n-fp' + (className ? ' ' + className : '')} role="toolbar" aria-label={tr('fp.libelle')} data-fp={ecran} data-fp-choix={valeur}>
      {options.map((o) => {
        // (3 déc.) Un site PAS LU : son nom et « — pas lu », jamais 0 ; ce n'est pas un bouton (rien à montrer).
        if (o.pasLu) return (
          <span key={o.cle} className="n-ad-puce n-fp-paslu" data-fp-site={o.cle} data-fp-paslu="1" role="note" aria-label={nom(o.cle) + ' ' + tr('fp.pasLu')}>
            <span className="n-ad-puce-pilule">
              <LogoSite site={o.cle} taille={16}/>
              {o.cle === 'ebay' ? null : nom(o.cle)}{' '}<span className="n-ad-puce-n">{tr('fp.pasLu')}</span>
            </span>
          </span>
        );
        const choisi = o.cle === valeur;
        const n = Number.isFinite(o.n) ? o.n : null;
        return (
          <Puce key={o.cle} className="n-ad-puce" presse={choisi} onClick={() => { if (!choisi) onChange(o.cle); }}
            attrs={{ 'data-fp-site': o.cle, 'data-fp-n': n != null ? String(n) : undefined, 'aria-label': n != null ? nom(o.cle) + ' · ' + n : nom(o.cle) }}>
            <span className="n-ad-puce-pilule">
              {o.cle === TOUTES ? null : <LogoSite site={o.cle} taille={16}/>}
              {o.cle === 'ebay' ? null : nom(o.cle)}
              {/* (26 nov.) Un espace entre le nom et le compte : le texte VU se lit « Toutes 5 », comme le nom « Toutes · 5 »
                  (axe label-content-name-mismatch : « Toutes5 » collé n'était pas dans le nom ; banc accessibilite, 390 px). */}
              {n != null ? <>{' '}<span className="n-ad-puce-n">{n}</span></> : null}
            </span>
          </Puce>
        );
      })}
    </div>
  );
}

// L'entrée du menu de filtres du tableau de travail (ordinateur) : la MÊME liste, le logo devant chaque site.
// Une entrée de ce menu : son nom et son logo (le nombre, l'écran le pose de SA règle).
export const optionTableau = (cle) => ({ cle, libelle: nom(cle), icone: cle === TOUTES ? null : <LogoSite site={cle} taille={16}/> });
export function filtreTableau(options, valeur, onChange) {
  if (!Array.isArray(options) || options.filter((o) => !o.pasLu).length < 3) return null;
  return { cle: 'site', libelle: tr('tableau.col.site'), valeur, onChange,
    // (3 déc.) Une entrée « — pas lu » n'est pas un choix : elle reste hors du menu (la rangée du téléphone la dit).
    options: options.filter((o) => !o.pasLu).map((o) => ({ ...optionTableau(o.cle), n: Number.isFinite(o.n) ? o.n : undefined })) };
}

// « Leboncoin seulement » : la phrase d'un nombre filtré (un total partiel ne se présente jamais comme complet, §5).
export const phraseFiltre = (choix) => (choix && choix !== TOUTES ? tr('fp.seulement', { site: nomPlateforme(choix) }) : '');

export default FiltrePlateformes;
