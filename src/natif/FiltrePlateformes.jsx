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

export function useFiltrePlateforme(ecran) {
  const [choix, setChoix] = React.useState(() => lireChoixPlateforme(ecran));
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.ecran === ecran) setChoix(d.choix); };
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, [ecran]);
  const choisir = React.useCallback((c) => {
    setChoix(c);
    ecrireChoixPlateforme(ecran, c);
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

const nom = (cle) => (cle === TOUTES ? tr('fp.toutes') : nomPlateforme(cle));

// (1er déc., messages-comptes — Julien : « Vestiaire Collective 24 », le nombre lu comme une partie du nom) Le NOMBRE d'une puce
// est un BADGE à part (une pastille, `n-ad-puce-n`), jamais collé au nom ; `unite(n)` dit ce qu'il compte (« 24 conversations »,
// lecteur d'écran et infobulle). `o.n` : un nombre lu · null avec `o.passu` = pas su ⇒ « — » (jamais 0) · absent = en cours.
const Badge = ({ n, passu, unite }) => {
  if (n == null && !passu) return null;
  const t = n == null ? '—' : String(n);
  return <>{' '}<span className="n-ad-puce-n" data-puce-badge="" title={n != null && unite ? unite(n) : undefined} aria-hidden="true">{t}</span></>;
};
const nomAria = (libelle, n, passu, unite) => (n != null ? libelle + ' · ' + (unite ? unite(n) : n) : passu ? libelle + ' · —' : libelle);

// La rangée du téléphone. `options` : optionsPlateformes(…) ; vide ⇒ rien (moins de deux sites : rien à filtrer).
export function FiltrePlateformes({ ecran, options, valeur, onChange, className = '', unite = null }) {
  if (!Array.isArray(options) || options.length < 3) return null;
  return (
    <div className={'n-ad-puces n-fp' + (className ? ' ' + className : '')} role="toolbar" aria-label={tr('fp.libelle')} data-fp={ecran} data-fp-choix={valeur}>
      {options.map((o) => {
        const choisi = o.cle === valeur;
        const n = Number.isFinite(o.n) ? o.n : null;
        return (
          <Puce key={o.cle} className="n-ad-puce" presse={choisi} onClick={() => { if (!choisi) onChange(o.cle); }}
            attrs={{ 'data-fp-site': o.cle, 'data-fp-n': n != null ? String(n) : o.passu ? 'passu' : undefined, 'aria-label': nomAria(nom(o.cle), n, o.passu, unite) }}>
            <span className="n-ad-puce-pilule">
              {o.cle === TOUTES ? null : <LogoSite site={o.cle} taille={16}/>}
              {o.cle === 'ebay' ? null : <span className="n-ad-puce-nom">{nom(o.cle)}</span>}
              {/* (26 nov.) Un espace entre le nom et le compte : le texte VU se lit « Toutes 5 », comme le nom « Toutes · 5 »
                  (axe label-content-name-mismatch : « Toutes5 » collé n'était pas dans le nom ; banc accessibilite, 390 px). */}
              <Badge n={n} passu={o.passu} unite={unite}/>
            </span>
          </Puce>
        );
      })}
    </div>
  );
}

// (1er déc., messages-comptes — Julien : « les mêmes puces horizontales pour chaque COMPTE ») La rangée des COMPTES, sous celle des
// plateformes : « Tous les comptes » puis une puce par compte (le logo de SON site, SON nom, le badge de SON nombre). Un compte
// est une IDENTITÉ (`cle`), jamais un nom (deux comptes « Julien » restent deux puces). `options` : [{ cle, libelle, site, n }].
export function FiltreComptes({ ecran, options, valeur, onChange, tous, unite = null, className = '' }) {
  if (!Array.isArray(options) || options.length < 2) return null;
  const L = [{ cle: '', libelle: tous, site: '', n: options.reduce((t, o) => t + (Number.isFinite(o.n) ? o.n : 0), 0) }, ...options];
  return (
    <div className={'n-ad-puces n-fp n-fc' + (className ? ' ' + className : '')} role="toolbar" aria-label={tr('tableau.filtre.compte')} data-fc={ecran} data-fc-choix={valeur || 'tous'}>
      {L.map((o) => {
        const choisi = (o.cle || '') === (valeur || '');
        const n = Number.isFinite(o.n) ? o.n : null;
        return (
          <Puce key={o.cle || 'tous'} className="n-ad-puce" presse={choisi} onClick={() => { if (!choisi) onChange(o.cle); }}
            attrs={{ 'data-fc-compte': o.cle || 'tous', 'data-fc-site': o.site || undefined, 'data-fc-n': n != null ? String(n) : undefined,
              'aria-label': nomAria(o.site ? o.libelle + ' · ' + nomPlateforme(o.site) : o.libelle, n, false, unite) }}>
            <span className="n-ad-puce-pilule">
              {o.site ? <LogoSite site={o.site} taille={16}/> : null}
              <span className="n-ad-puce-nom">{o.libelle}</span>
              <Badge n={n} unite={unite}/>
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
  if (!Array.isArray(options) || options.length < 3) return null;
  return { cle: 'site', libelle: tr('tableau.col.site'), valeur, onChange,
    options: options.map((o) => ({ ...optionTableau(o.cle), n: Number.isFinite(o.n) ? o.n : undefined })) };
}

// « Leboncoin seulement » : la phrase d'un nombre filtré (un total partiel ne se présente jamais comme complet, §5).
export const phraseFiltre = (choix) => (choix && choix !== TOUTES ? tr('fp.seulement', { site: nomPlateforme(choix) }) : '');

export default FiltrePlateformes;
