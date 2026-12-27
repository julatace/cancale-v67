// ── src/ebay/FormulaireEbay.jsx — LES PIÈCES DU FORMULAIRE « VENDRE SUR eBAY » (27 déc. 2026, ro-ebayform) ──────────────────────────
// Julien, sur son iPhone : « Tout est nul sur eBay » — un émoji vert à chaque champ obligatoire, des valeurs coupées, des cartes dans
// des cartes. UNE forme de champ : le nom à gauche, la valeur à droite, une ligne chacun (src/ebay/formulaire-ebay.css). La valeur
// d'un menu est écrite par NOUS (elle passe à la ligne, jamais coupée) ; le vrai menu du téléphone est posé dessus, invisible.
// ⚠️ Au niveau du module (jamais dans le rendu du formulaire) : sinon le champ est remonté à chaque lettre et le clavier se ferme.
import React from 'react';
import { ajouterTextes, tr } from '../i18n/index.js';
import { Glyphe } from '../natif/index.js';
import fr from '../i18n/langues/fr/ebayFormulaire.js';
import en from '../i18n/langues/en/ebayFormulaire.js';
import es from '../i18n/langues/es/ebayFormulaire.js';
import it from '../i18n/langues/it/ebayFormulaire.js';
import de from '../i18n/langues/de/ebayFormulaire.js';
import './formulaire-ebay.css';

ajouterTextes({ fr, en, es, it, de });

export const idChamp = (nom) => 'ebf-' + String(nom || '').normalize('NFD').replace(/[^a-z0-9]+/gi, '-').toLowerCase();

// Un champ : `nom` (le libellé), `verifier` (la valeur vient du titre : « à vérifier »), `sous` (la phrase d'un problème, une aide).
export function ChampEbay({ nom, pour = '', conseille = false, verifier = false, sous = null, labelAttrs = null, children, ...reste }) {
  return (
    <div className="ebf-champ" {...reste}>
      <label className="ebf-lab" htmlFor={pour || idChamp(nom)} {...(labelAttrs || {})}>
        <span>{nom}</span>{conseille ? <span className="ebf-lu"> · {tr('ebpub.asp.conseillee')}</span> : null}
        {verifier ? <small className="ebf-verifier" data-ebay-a-verifier=""> {tr('ebf.verifier')}</small> : null}
      </label>
      {children}
      {sous ? <div className="ebf-champ-sous">{sous}</div> : null}
    </div>
  );
}

// Un menu. `options` : [[valeur, texte]] ; `vide` : ce qui s'écrit quand rien n'est choisi ; `sansVide` : pas de choix vide.
export function MenuEbay({ id, valeur, options, vide, requis = false, sansVide = false, onChange, attrs = null }) {
  const lu = (options.find(([v]) => String(v) === String(valeur)) || [])[1];
  const texte = lu != null ? lu : (valeur || '');
  return (
    <span className="ebf-valeur" data-ebf-valeur="" data-vide={texte ? undefined : requis ? 'requis' : 'libre'}>
      <span className="ebf-texte" aria-hidden="true">{texte || vide}</span>
      <Glyphe nom="chevron" taille={14}/>
      <select id={id} className="ebf-menu" value={valeur || ''} aria-required={requis || undefined} onChange={(e) => onChange(e.target.value)} {...(attrs || {})}>
        {sansVide ? null : <option value="">{vide}</option>}
        {valeur && lu == null ? <option value={valeur}>{valeur}</option> : null}
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </span>
  );
}

// Le titre : 80 signes ne tiennent pas sur la ligne d'un téléphone. Au repos il est écrit en entier (il passe à la ligne) ; touché, c'est le champ.
export function TitreEbay({ valeur, onChange, exemple, libelle }) {
  return (
    <span className="ebf-titre">
      <span className="ebf-titre-lu" data-ebf-miroir="" aria-hidden="true">{valeur || exemple}</span>
      <input value={valeur} maxLength={80} aria-label={libelle} placeholder={exemple} onChange={(e) => onChange(e.target.value)}/>
    </span>
  );
}
