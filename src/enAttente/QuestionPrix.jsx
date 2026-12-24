// ── « TU ES D'ACCORD AVEC CE PRIX ? » (23 déc. 2026, lot article-pilote) ───────────────────────────────────────────────────
// Julien : « sauf pour le prix, bien sûr. Et l'intelligence artificielle demandera : "Est-ce que tu es bien d'accord avec ces
// prix-là ?" Et donc après, tu dis oui ou non ». LA question du prix (src/publier/prixAccord.js) : le prix proposé en grand,
// d'où il vient en une ligne, « Changer » (la saisie du prix) ; « Oui » est le bouton plein du pied (un seul plein par écran).
// Puis, après 12 accords d'affilée, « Ne plus te demander ? » UNE fois (Oui / Continuer à demander).
import React from 'react';
import { Bouton, Glyphe, Pourquoi, Feuille } from '../natif/index.js';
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

// ── « PRIX : 68 € — PUBLIER À CE PRIX ? » (24 déc. 2026, lot ia-prix-propose) ────────────────────────────────────────────
// Julien (24 déc.) : « [l'IA] choisit le prix et après, juste, ça demande confirmation. Juste avant de publier. » Remplace la
// question posée à l'étape du prix (« Tu es d'accord avec ce prix ? ») : la feuille s'ouvre sur SON « Créer », juste avant que
// l'annonce parte. Deux gestes : « Publier » (le seul plein) et « Changer le prix ». La raison en une ligne (la même source que
// le prix : src/publier/prixIA.js), la fourchette, et « Confiance faible » quand rien ne l'étaye. Le moteur n'est jamais nommé.
export function raisonPrix(p) {
  if (!p) return '';
  if (p.source === 'ventes') return tr('na.cp.ventes', { n: p.n, min: p.min, max: p.max });
  if (p.source === 'marge') return tr('na.qp.marge');
  const s = p.stats;
  const code = s && s.n ? tr('na.cp.ventes', { n: s.n, min: s.min, max: s.max }) + (s.joursMoyen != null ? ', ' + tr('na.cp.jours', { j: s.joursMoyen }) : '') : tr('na.cp.sansComparable');
  return code;
}
export function ConfirmerPrix({ ouverte = false, p = null, prix = '', onPublier, onChanger, onFermer }) {
  const v = String(prix || (p && p.prix) || '').replace('.', ',');
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('na.cp.titre')} detente="auto"
      attrs={{ 'data-na-confirmer-prix': v, 'data-na-question-prix': v, 'data-na-cp-source': (p && p.source) || 'sien', 'data-na-cp-confiance': (p && p.confiance) || '' }}
      pied={<Bouton variante="plein" large icone={<Glyphe nom="check" taille={18}/>} onClick={() => { onPublier && onPublier(); return ''; }} attrs={{ 'data-na-prix-oui': v, 'data-na-cp-publier': '' }}>{tr('na.cp.publier')}</Bouton>}>
      <div className="na-carte na-qp" role="group" data-na-cp="">
        <p className="na-qp-prix" data-na-qp-valeur={v}><span>{tr('na.cp.prix')}</span> <b>{v}</b><span>€</span></p>
        {p ? <p className="na-qp-dit" data-na-cp-raison="">{raisonPrix(p)}</p> : null}
        {p && p.source === 'ia' && p.raison ? <p className="na-note" data-na-cp-raison-ia="">{p.raison}</p> : null}
        {p && p.min != null && p.max != null && p.max > p.min ? <p className="na-note" data-na-cp-fourchette={`${p.min}-${p.max}`}>{tr('na.cp.fourchette', { min: p.min, max: p.max })}</p> : null}
        {p && p.confiance === 'faible' ? <p className="na-note" role="status" data-na-cp-faible="">{tr('na.cp.faible')}</p> : null}
        <div className="na-qp-gestes">
          <Bouton variante="teinte" icone={<Glyphe nom="pencil" taille={16}/>} onClick={() => { onChanger && onChanger(); return ''; }} attrs={{ 'data-na-prix-changer': '', 'data-na-cp-changer': '' }}>{tr('na.cp.changer')}</Bouton>
        </div>
        <Pourquoi>{[tr('na.cp.pourquoi'), p && p.plancher ? tr('na.qp.plancher', { prix: String(p.plancher).replace('.', ',') }) : ''].filter(Boolean).join(' ')}</Pourquoi>
      </div>
    </Feuille>);
}
