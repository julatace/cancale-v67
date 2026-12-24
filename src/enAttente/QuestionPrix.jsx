// ── « TU ES D'ACCORD AVEC CE PRIX ? » (23 déc. 2026, lot article-pilote) ───────────────────────────────────────────────────
// Julien : « sauf pour le prix, bien sûr. Et l'intelligence artificielle demandera : "Est-ce que tu es bien d'accord avec ces
// prix-là ?" Et donc après, tu dis oui ou non ». LA question du prix (src/publier/prixAccord.js) : le prix proposé en grand,
// d'où il vient en une ligne, « Changer » (la saisie du prix) ; « Oui » est le bouton plein du pied (un seul plein par écran).
// Puis, après 12 accords d'affilée, « Ne plus te demander ? » UNE fois (Oui / Continuer à demander).
import React from 'react';
import { Bouton, Glyphe, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';

export function QuestionPrix({ prix, source, plancher, onChanger }) {
  const d = source === 'ventes' ? tr('na.qp.ventes') : source === 'marge' ? tr('na.qp.marge') : tr('na.qp.estime');
  return (
    <div className="na-carte na-qp" role="group" aria-labelledby="na-qp-titre" data-na-question-prix={String(prix)} data-na-qp-source={source || ''}>
      <p className="na-qp-tete" id="na-qp-titre"><span className="na-qp-robot" aria-hidden="true"><Glyphe nom="spark" taille={16}/></span><span>{tr('na.qp.titre')}</span></p>
      <p className="na-qp-prix" data-na-qp-valeur={String(prix)}><b>{String(prix).replace('.', ',')}</b><span>€</span></p>
      <p className="na-qp-dit">{d}</p>
      <div className="na-qp-gestes">
        <Bouton variante="teinte" icone={<Glyphe nom="pencil" taille={16}/>} onClick={() => { onChanger(); return ''; }} attrs={{ 'data-na-prix-changer': '' }}>{tr('na.qp.changer')}</Bouton>
      </div>
      {plancher ? <Pourquoi>{tr('na.qp.plancher', { prix: String(plancher).replace('.', ',') })}</Pourquoi> : null}
    </div>);
}

export function NePlusDemander({ onRepondre }) {
  return (
    <div className="na-carte na-qp na-qp-neplus" role="group" aria-labelledby="na-neplus-titre" data-na-neplus="">
      <p className="na-qp-tete" id="na-neplus-titre"><span className="na-qp-robot" aria-hidden="true"><Glyphe nom="check" taille={16}/></span><span>{tr('na.qp.nePlusTitre')}</span></p>
      <p className="na-qp-dit">{tr('na.qp.nePlusSous')}</p>
      <div className="na-qp-gestes">
        <Bouton variante="teinte" icone={<Glyphe nom="check" taille={16}/>} onClick={() => onRepondre(true)} attrs={{ 'data-na-neplus-oui': '' }}>{tr('na.qp.nePlusOui')}</Bouton>
        <button type="button" className="sb-lien na-qp-lien" onClick={() => onRepondre(false)} data-na-neplus-non="">{tr('na.qp.nePlusNon')}</button>
      </div>
      <Pourquoi>{tr('na.qp.nePlusPq')}</Pourquoi>
    </div>);
}
