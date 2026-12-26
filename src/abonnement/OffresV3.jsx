// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN OFFRES, 3e JET (23 déc. soir, Julien : « garder ce style ici, de l'app actuelle… et pour les offres, ça doit
//  vraiment être visuel, super bien montré, c'est le plus important : c'est là où les personnes vont faire le choix »).
//  Le style de SON app (Aujourd'hui sur iPhone) : noir profond, cartes anthracite très arrondies, gros chiffres blancs,
//  libellés gris, pilule segmentée, le BLANC pour accent. Les seules couleurs : de petits ronds d'icône teintés
//  (offresV3.css, palette « touches » : sauge = ce que tu gagnes, glacier = ce qui tourne seul, sable = l'offre de lancement),
//  jamais un aplat, jamais un fond de carte coloré, le bouton plein reste blanc.
//  Deux propositions, le même contenu (grille lue dans api/_lib/plan-offres.js et catalogueOffres.js, aucun chiffre écrit
//  à la main) :
//    · 'a' — « La recommandée d'abord » : Tout VRM en grande carte en tête, l'Essentiel dessous, Gratuit et Vinted + eBay
//      en lignes compactes ; on décide sans défiler ;
//    · 'b' — « Le sélecteur » : la pilule de l'app (Gratuit · Essentiel · Tout VRM), le prix en chiffre d'affiche, ce que
//      l'offre AJOUTE en tuiles, une petite illustration de l'app.
//  À l'ordinateur (≥ 900 px) les deux deviennent quatre colonnes côte à côte et le comparatif complet est posé dessous.
//  Communs : mensuel / annuel, « Ce que VRM fait à ta place » (mini-écrans de l'app), « En un coup d'œil » (8 lignes du
//  catalogue), le comparatif des 43 lignes en feuille, « Sans surprise », questions.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { tr, langueCourante, ajouterTextes, localeCourante } from '../i18n/index.js';
import { trj } from '../i18n/react.js';   // (24 déc.) les noms de bots dans un <small data-noms-bots> (compatibilité, pas concurrent)
import { LIMITES_OFFRES } from '../../api/_lib/plan-offres.js';
import { illimiteOuvertAuxClients, PRIX_ANNUEL_CENTIMES, prixRemise, droitsIa } from '../../api/_lib/plan-regle.js';
// (24 déc.) Les annonces IA d'une offre : la porte unique `droitsIa` (audit-ia-offre-unique), jouée pour un abonnement payé de ce plan.
const annoncesIa = (plan) => droitsIa({ abonnement: { plan, statut: 'active', fin_periode: '9999-12-31T00:00:00Z' } }).annonces || 0;
import ComparatifOffres, { OFFRE_RECOMMANDEE_CMP, PRIX_OFFRES } from './ComparatifOffres.jsx';
import { Feuille } from './OffresDetail.jsx';
import { LIGNES_OFFRES, valeurOffre, formeValeur, texteValeur, NOMS_BOTS_ACHAT } from './catalogueOffres.js';
import { Glyphe } from '../natif/icones.jsx';
import { VersionsSite } from './VersionsSite.jsx';   // (24 déc., Julien) 9,99 € et 19,99 € : une version Vinted, une version eBay
import fr from '../i18n/langues/fr/offresV3.js';
import en from '../i18n/langues/en/offresV3.js';
import es from '../i18n/langues/es/offresV3.js';
import it from '../i18n/langues/it/offresV3.js';
import de from '../i18n/langues/de/offresV3.js';
import './offresV3.css';

ajouterTextes({ fr, en, es, it, de });

const PAYANTES = ['extension', 'pro'];
// Les gains de chaque offre : [icône d'ICON_PATHS, teinte, clé]. Teintes : 'sauge' (argent gagné), 'glacier' (ce qui tourne
// seul), 'neutre'. Chaque phrase est une ligne de la grille (api/_lib/plan-offres.js `LIMITES_OFFRES`).
// (23 déc., décision de Julien relayée) La ligne « Sans … » d'une offre se DÉDUIT de la règle du serveur (LIMITES_OFFRES) : un mot
// par droit à false, dans cet ordre ; plus aucun texte écrit à la main. Rien de false ⇒ pas de ligne. (L'IA a sa propre ligne.)
export const DROITS_SANS = Object.freeze(['stock', 'numerosVrm', 'achatsRelies', 'filigrane', 'compta', 'crm']);
export function ligneSans(offre, limites = LIMITES_OFFRES) {
  const L = limites && limites[offre]; if (!L) return '';
  const mots = DROITS_SANS.filter((k) => L[k] === false).map((k) => tr('o3.sans.mot.' + k));
  if (!mots.length) return '';
  let liste = mots.join(', ');
  try { liste = new Intl.ListFormat(localeCourante(), { style: 'long', type: 'conjunction' }).format(mots); } catch { /* navigateur ancien : virgules */ }
  return tr('o3.sans.liste', { liste });
}

const GAINS = {
  gratuit: [['sync', 'neutre', 1], ['heart', 'neutre', 2], ['box', 'neutre', 3]],
  extension: [['sync', 'glacier', 1], ['heart', 'glacier', 2], ['users', 'neutre', 3]],
  pro: [['euro', 'sauge', 1], ['cart', 'glacier', 2], ['spark', 'neutre', 3], ['users', 'neutre', 4]],
  illimite: [['sites', 'neutre', 1], ['spark', 'neutre', 2]],
};
// « En un coup d'œil » : 8 lignes du catalogue (la valeur de chaque case vient de la règle du serveur).
const COUP_D_OEIL = ['comptes', 'republier', 'favoris', 'offresPaliers', 'benefice', 'urssaf', 'botsLecture', 'iaAnnonce'];

function nombre(c) {
  const entier = c % 100 === 0;
  try { return new Intl.NumberFormat(langueCourante() === 'en' ? 'en-IE' : langueCourante(), { minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(c / 100); } catch (_) { return (c / 100).toFixed(entier ? 0 : 2); }
}
const euros = (c) => nombre(c) + '\u00a0€';
const nomOffre = (c) => (c === 'illimite' ? tr('offres.nomCourt.illimite') : tr('offres.nom.' + c));
// L'année : son montant écrit (PRIX_ANNUEL_CENTIMES), l'équivalent par mois et la remise sur 12 mois, arrondis.
const annuel = (o) => PRIX_ANNUEL_CENTIMES[o] || 0;
const parMoisAn = (o) => Math.round(annuel(o) / 12);
const remiseAn = (o) => (PRIX_OFFRES[o] ? Math.round((1 - annuel(o) / (12 * PRIX_OFFRES[o])) * 100) : 0);

function Ic({ nom, teinte = 'neutre', taille = 18 }) {
  return <span className="o3-ic" data-teinte={teinte} aria-hidden="true"><Glyphe nom={nom} taille={taille}/></span>;
}
function Prix({ offre, periode, grand = false }) {
  const c = PRIX_OFFRES[offre];
  const an = periode === 'an' && c;
  return (
    <span className={'o3-prix' + (grand ? ' o3-prix-g' : '')} data-o3-prix={an ? parMoisAn(offre) : c} data-montant={offre}>
      {nombre(an ? parMoisAn(offre) : c)}<small>€{c ? tr('o3.parMois') : ''}</small>
    </span>
  );
}
function SousPrix({ offre, periode }) {
  if (!PRIX_OFFRES[offre]) return null;
  return <p className="o3-sousprix">{periode === 'an' ? tr('o3.anSoit', { an: euros(annuel(offre)), mois: euros(parMoisAn(offre)) }) : tr('o3.ouAn', { an: euros(annuel(offre)), p: remiseAn(offre) })} <MentionTva/></p>;
}
function Gains({ offre }) {
  return (
    <ul className="o3-gains">
      {(GAINS[offre] || []).map(([ic, t, num]) => <li key={num}><Ic nom={ic} teinte={t}/><span>{trj(`o3.g.${offre}.${num}`, { n: nombre(annoncesIa(offre)), noms: <small data-noms-bots="">{NOMS_BOTS_ACHAT.join(', ')}</small> })}</span></li>)}
    </ul>
  );
}
function Etiquette({ offre, bientot }) {
  if (offre === OFFRE_RECOMMANDEE_CMP) return <span className="o3-etq" data-fort="">{tr('o3.recommande')}</span>;
  if (bientot) return <span className="o3-etq">{tr('o3.bientot')}</span>;
  return null;
}
function Periode({ periode, setPeriode }) {
  return (
    <div className="o3-periode" role="group" aria-label={tr('o3.annuel')}>
      <button type="button" aria-pressed={periode === 'mois'} onClick={() => setPeriode('mois')}>{tr('o3.mensuel')}</button>
      <button type="button" aria-pressed={periode === 'an'} onClick={() => setPeriode('an')}>{tr('o3.annuel')}<span className="o3-remise">{tr('o3.deuxMois')}</span></button>
    </div>
  );
}

// ── Les petites illustrations : des morceaux d'écrans de VRM, au style de l'app (aucune photo, aucune donnée réelle). ──
// Les exemples des mini-écrans : des NOMS DE MODÈLES (pas des phrases à traduire), génériques, aucune donnée réelle.
const EX = Object.freeze(['Air Max 1', 'Dunk Low', 'Air Force 1', 'Shox TL', 'Air Max 90', 'Asics Gel-1130']);
// Une rangée d'article de VRM, en miniature : vignette, titre, taille · prix, l'état à droite (exemples génériques).
function MiniRangee({ titre, meta, droite, pale }) {
  return (
    <div className={'o3-ill-r' + (pale ? ' o3-ill-pale' : '')}>
      <span className="o3-ill-v"><Glyphe nom="tag" taille={16}/></span>
      <span className="o3-ill-l"><b>{titre}</b><i>{meta}</i></span>
      {droite}
    </div>
  );
}
const Pastille = ({ teinte, ic, children }) => <span className="o3-ill-p" data-teinte={teinte}><Glyphe nom={ic} taille={12}/>{children}</span>;
function Illustration({ sorte }) {
  if (sorte === 'favoris') return (
    <div className="o3-ill" aria-hidden="true">
      <MiniRangee titre={EX[0]} meta={'43 · 65\u00a0€'} droite={<Pastille teinte="glacier" ic="heart">{tr('o3.ill.offre')}</Pastille>}/>
      <MiniRangee titre={EX[1]} meta={'42 · 80\u00a0€'} droite={<Pastille teinte="glacier" ic="heart">{tr('o3.ill.offre')}</Pastille>} pale/>
    </div>
  );
  if (sorte === 'repub') return (
    <div className="o3-ill" aria-hidden="true">
      <MiniRangee titre={EX[2]} meta={'44 · 55\u00a0€'} droite={<Pastille teinte="glacier" ic="sync">{tr('o3.ill.republiee')}</Pastille>}/>
      <MiniRangee titre={EX[3]} meta={'41 · 49\u00a0€'} droite={<span className="o3-ill-h">{'14:02'}</span>} pale/>
    </div>
  );
  if (sorte === 'benef') return (
    <div className="o3-ill o3-ill-col" aria-hidden="true">
      <div className="o3-ill-chiffre"><small>{EX[0] + ' · ' + tr('o3.ill.benef')}</small><b data-teinte="sauge">+23,40 €</b></div>
      <div className="o3-ill-calc"><span><i>{tr('o3.ill.vendu')}</i>65,00</span><span><i>{tr('o3.ill.achete')}</i>−32,00</span><span><i>{tr('o3.ill.frais')}</i>−9,60</span></div>
    </div>
  );
  if (sorte === 'achats') return (
    <div className="o3-ill" aria-hidden="true">
      <MiniRangee titre={EX[4]} meta={'Achat · 32\u00a0€'} droite={<Pastille teinte="sauge" ic="relier">{tr('o3.ill.achat')}</Pastille>}/>
      <MiniRangee titre={EX[5]} meta={'Achat · 28\u00a0€'} droite={<Pastille teinte="sauge" ic="relier">{tr('o3.ill.achat')}</Pastille>} pale/>
    </div>
  );
  return (
    <div className="o3-ill o3-ill-col" aria-hidden="true">
      <div className="o3-ill-chiffre"><small>{tr('o3.ill.decembre')} · {tr('o3.ill.aDeclarer')}</small><b>{'2\u202f664\u00a0€'}</b></div>
      <div className="o3-ill-anneau"><svg viewBox="0 0 36 36" width="48" height="48"><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="3.5"/><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray="50 100" strokeLinecap="round" transform="rotate(-90 18 18)"/></svg></div>
    </div>
  );
}
const GAINS_ILLUSTRES = [['favoris', 'extension'], ['repub', 'extension'], ['benef', 'pro'], ['achats', 'pro'], ['urssaf', 'pro']];
function CeQueVrmFait() {
  return (
    <section className="o3-section" data-o3-gains="">
      <h3 className="o3-h">{tr('o3.gain.titre')}</h3>
      <div className="o3-piste">
        {GAINS_ILLUSTRES.map(([s, o]) => (
          <article key={s} className="o3-carte o3-gain" data-o3-gain={s}>
            <Illustration sorte={s}/>
            <b className="o3-gain-t">{tr(`o3.gain.${s}.t`)}</b>
            <span className="o3-gain-s">{tr(`o3.gain.${s}.s`)}</span>
            <span className="o3-gain-o">{tr('o3.des.' + o)}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

// ── « En un coup d'œil » : trois colonnes (Gratuit · Essentiel · Tout VRM), huit lignes du catalogue. ──
const Coche = () => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const Tiret = () => <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
function Case({ ligne, offre }) {
  const v = valeurOffre(ligne, offre);
  const f = formeValeur(v);
  const t = texteValeur(v);
  const txt = t ? tr(t[0], t[1]).replace(' / ', '/') : '';
  return (
    <span className="o3-cc" data-oc-offre={offre} data-valeur={f} data-reco={offre === OFFRE_RECOMMANDEE_CMP ? '' : undefined}>
      {f === 'non' ? <span className="o3-non"><Tiret/><span className="o3-sr">{tr('od.non')}</span></span> : txt ? <span className="o3-cc-t">{txt === tr('od.v.illimite') ? '∞' : txt}</span> : <span className="o3-oui"><Coche/><span className="o3-sr">{tr('od.oui')}</span></span>}
    </span>
  );
}
function CoupDOeil({ ouvrir }) {
  const offres = ['gratuit', 'extension', 'pro'];
  const lignes = COUP_D_OEIL.map((id) => LIGNES_OFFRES.find((l) => l.id === id)).filter(Boolean);
  return (
    <section className="o3-section" data-o3-coup="">
      <h3 className="o3-h">{tr('o3.coup.titre')}</h3>
      <div className="o3-carte o3-coup" role="table" aria-label={tr('o3.coup.titre')}>
        <div className="o3-coup-r o3-coup-e" role="row">
          <span role="columnheader"/>
          {offres.map((o) => <span key={o} role="columnheader" className="o3-coup-o" data-reco={o === OFFRE_RECOMMANDEE_CMP ? '' : undefined}><b>{nomOffre(o)}</b><small>{euros(PRIX_OFFRES[o])}</small></span>)}
        </div>
        {lignes.map((l) => (
          <div key={l.id} className="o3-coup-r" role="row" data-ligne-offre={l.id}>
            <span role="rowheader" className="o3-coup-l">{tr('od.l.' + l.id)}</span>
            {offres.map((o) => <span key={o} role="cell"><Case ligne={l} offre={o}/></span>)}
          </div>
        ))}
      </div>
      <button type="button" className="o3-btn" data-od-comparer="" onClick={ouvrir}>{tr('o3.coup.comparer', { n: LIGNES_OFFRES.length })}<Glyphe nom="chevron" taille={16}/></button>
    </section>
  );
}

function Confiance() {
  return (
    <section className="o3-section">
      <h3 className="o3-h">{tr('o3.conf.titre')}</h3>
      <ul className="o3-carte o3-conf">
        {[['shield', 1], ['archive', 2], ['lock', 3]].map(([ic, num]) => <li key={num}><Ic nom={ic}/><span>{tr('o3.conf.' + num)}</span></li>)}
      </ul>
    </section>
  );
}
function Questions() {
  const [ouverte, setOuverte] = React.useState(null);
  return (
    <section className="o3-section" data-o3-faq="">
      <h3 className="o3-h">{tr('o3.faq.titre')}</h3>
      <div className="o3-carte o3-faq">
        {[['o3.faq.q1', 'o3.faq.r1'], ['o3.faq.q2', 'o3.faq.r2'], ['o3.faq.q3', 'o3.faq.r3'], ['o3.faq.q4', 'o3.faq.r4'], ['o3.faq.q5', 'o3.faq.r5'], ['o3.faq.q6', 'o3.faq.r6']].map(([q, r], i) => (
          <div key={q} className="o3-faq-i">
            <button type="button" aria-expanded={ouverte === i} onClick={() => setOuverte(ouverte === i ? null : i)}>
              <span>{tr(q)}</span><span className="o3-faq-c" aria-hidden="true"><Glyphe nom="chevron" taille={16}/></span>
            </button>
            {ouverte === i ? <p>{tr(r)}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

// ── L'essai expliqué par une frise (étude : Blinkist) — sans carte, rien ne peut être prélevé. ──
function Frise() {
  return (
    <section className="o3-section" data-o3-frise="">
      <h3 className="o3-h">{tr('o3.frise.titre')}</h3>
      <ol className="o3-carte o3-frise">
        {[['spark', 'sauge', 1, 'o3.frise.j1', 'o3.frise.t1'], ['bell2', 'glacier', 2, 'o3.frise.j2', 'o3.frise.t2'], ['check', 'neutre', 3, 'o3.frise.j3', 'o3.frise.t3']].map(([ic, t, num, j, d]) => (
          <li key={num}><Ic nom={ic} teinte={t}/><span><b>{tr(j)}</b><small>{tr(d)}</small></span></li>
        ))}
      </ol>
    </section>
  );
}
function Fondateur() {
  const p = (o) => euros(prixRemise(PRIX_OFFRES[o], 30)) + tr('o3.parMois');
  return <p className="o3-fond" data-o3-fondateur=""><span className="o3-point" data-teinte="sable"/><span>{tr('o3.fondateurPrix', { pro: p('pro'), ess: p('extension') })}</span></p>;
}

// ── Une carte d'offre (variante 'a' et ordinateur). `grande` : la recommandée en tête au téléphone. ──
// (23 déc.) `lien(offre)` (page publique /tarifs) : chaque geste est un VRAI lien (`data-offre-cta`), pas un bouton.
function Geste({ offre, lien, onChoisir, className, attrs = null, children, label }) {
  if (lien) return <a href={lien(offre)} className={className} data-offre-cta={offre} aria-label={label} {...(attrs || {})}>{children}</a>;
  return <button type="button" className={className} aria-label={label} onClick={() => onChoisir && onChoisir(offre)} {...(attrs || {})}>{children}</button>;
}
function CarteOffre({ offre, periode, bientot, onChoisir, plein, lien = null }) {
  const reco = offre === OFFRE_RECOMMANDEE_CMP;
  const c = PRIX_OFFRES[offre];
  return (
    <article className="o3-carte o3-offre" data-o3-offre={offre} data-offre={offre} data-reco={reco ? '' : undefined} data-bientot={bientot ? '' : undefined}>
      <div className="o3-offre-h"><b>{nomOffre(offre)}</b><Etiquette offre={offre} bientot={bientot}/></div>
      <p className="o3-pourqui">{tr('o3.pourQui.' + offre)}</p>
      <Prix offre={offre} periode={periode} grand={reco}/>
      <SousPrix offre={offre} periode={periode}/>
      <VersionsSite offre={offre} nom={nomOffre(offre)}/>
      {reco ? <p className="o3-enplus">{tr('o3.enPlus', { nom: nomOffre('extension') })}</p> : null}
      <Gains offre={offre}/>
      {ligneSans(offre) ? <p className="o3-sans" data-o3-sans={offre}>{ligneSans(offre)}</p> : null}
      <div className="o3-offre-pied">
        {bientot ? <button type="button" className="o3-btn" disabled aria-disabled="true">{tr('o3.bientot')}</button>
          : offre === 'gratuit' ? <Geste offre={offre} lien={lien} onChoisir={onChoisir} className="o3-lien">{tr('o3.resterGratuit')}</Geste>
          : plein ? <><Geste offre={offre} lien={lien} onChoisir={onChoisir} className="o3-btn-plein" attrs={{ 'data-o3-plein': '' }}>{tr('o3.essayer')}</Geste><p className="o3-puis">{tr('o3.puis', { prix: euros(periode === 'an' ? annuel(offre) : c) + (periode === 'an' ? tr('o3.parAn') : tr('o3.parMois')) })}</p></>
          : <Geste offre={offre} lien={lien} onChoisir={onChoisir} className="o3-btn">{tr('o3.essayer')}</Geste>}
      </div>
    </article>
  );
}
function LigneCompacte({ offre, bientot, onChoisir, lien = null }) {
  const Bal = lien && !bientot ? 'a' : 'button';
  const props = Bal === 'a' ? { href: lien(offre), 'data-offre-cta': offre } : { type: 'button', disabled: bientot, onClick: () => !bientot && onChoisir && onChoisir(offre) };
  return (
    <Bal className="o3-carte o3-compacte" data-o3-offre={offre} data-offre={offre} data-bientot={bientot ? '' : undefined} {...props}>
      <span className="o3-compacte-g"><b>{nomOffre(offre)}<span className="o3-compacte-p" data-montant={offre}>{euros(PRIX_OFFRES[offre])}{PRIX_OFFRES[offre] ? tr('o3.parMois') : ''}</span></b><small>{offre === 'gratuit' ? tr('o3.g.gratuit.1') + ' · ' + tr('o3.g.gratuit.2court') : tr('o3.g.illimite.1')}</small></span>
      {bientot ? <span className="o3-etq">{tr('o3.bientot')}</span> : <Glyphe nom="chevron" taille={16}/>}
    </Bal>
  );
}

// ── Variante 'b' : ce que l'offre choisie AJOUTE à celle du dessous, en tuiles. ──
const AJOUTS = {
  gratuit: [['sync', 'neutre', 'o3.g.gratuit.1'], ['heart', 'neutre', 'o3.g.gratuit.2']],
  extension: [['sync', 'glacier', 'o3.g.extension.1'], ['heart', 'glacier', 'o3.g.extension.2'], ['offreAuto', 'glacier', 'od.l.offresPaliers'], ['users', 'neutre', 'o3.g.extension.3']],
  pro: [['euro', 'sauge', 'o3.g.pro.1'], ['receipt', 'sauge', 'od.l.urssaf'], ['cart', 'glacier', 'o3.g.pro.2'], ['spark', 'neutre', 'o3.g.pro.3']],
};

export default function OffresV3({ variante = 'a', onChoisir = null, bientot = null, theme = null, titre = true, lien = null, comparatif = true, bas = true }) {
  const [periode, setPeriode] = React.useState('mois');
  const [offre, setOffre] = React.useState(OFFRE_RECOMMANDEE_CMP);
  const [feuille, setFeuille] = React.useState(false);
  const fermer = React.useCallback(() => setFeuille(false), []);
  const estBientot = (c) => (typeof bientot === 'function' ? !!bientot(c) : c === 'illimite' && !illimiteOuvertAuxClients());
  const ouvrir = () => setFeuille(true);
  // (23 déc.) UNE seule mise en page dans la page (téléphone OU ordinateur, 900 px comme offresV3.css) : chaque offre une fois
  // dans le DOM, ses repères (`data-offre`, `data-montant`, `data-offre-cta`) jamais en double ni cachés.
  const mq = '(min-width: 900px)';
  const [ordi, setOrdi] = React.useState(() => { try { return window.matchMedia(mq).matches; } catch (_) { return false; } });
  React.useEffect(() => { let m; try { m = window.matchMedia(mq); } catch (_) { return undefined; } const f = () => setOrdi(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);

  return (
    <section className={'o3 o3-' + variante} data-od-theme={theme || undefined} data-offres-v3={variante} aria-label={tr('o3.titre')}>
      {titre ? <header className="o3-tete"><p className="o3-sur">{tr('o3.titre')}</p><h1 className="o3-titre">{tr('o3.accroche')}</h1><p className="o3-sous">{tr('o3.sousEssai')}</p></header> : null}
      <div className={variante === 'b' ? 'o3-ordi-seul' : undefined}><Periode periode={periode} setPeriode={setPeriode}/></div>

      {/* Téléphone */}
      {!ordi ? <div className="o3-tel">
        {variante === 'a' ? (<>
          <CarteOffre offre="pro" periode={periode} bientot={estBientot('pro')} onChoisir={onChoisir} lien={lien} plein/>
          <CarteOffre offre="extension" periode={periode} bientot={estBientot('extension')} onChoisir={onChoisir} lien={lien}/>
          <Fondateur/>
          <Frise/>
          <h3 className="o3-h">{tr('o3.autres')}</h3>
          <LigneCompacte offre="gratuit" onChoisir={onChoisir} lien={lien}/>
          <LigneCompacte offre="illimite" bientot={estBientot('illimite')} onChoisir={onChoisir} lien={lien}/>
          <p className="o3-note">{tr('o3.autresSites')}</p>
        </>) : (<>
          <div className="o3-seg" role="group" aria-label={tr('o3.titre')}>
            {['gratuit', 'extension', 'pro'].map((c) => <button key={c} type="button" aria-pressed={offre === c} data-od-offre={c} onClick={() => setOffre(c)}>{nomOffre(c)}</button>)}
          </div>
          <div className="o3-heros" data-o3-heros={offre}>
            <div className="o3-heros-n"><span>{tr('o3.pourQui.' + offre)}</span><Etiquette offre={offre}/></div>
            <div className="o3-heros-p"><Prix offre={offre} periode={periode} grand/></div>
            {offre !== 'gratuit' ? <div className="o3-periode-petit"><Periode periode={periode} setPeriode={setPeriode}/></div> : null}
            <SousPrix offre={offre} periode={periode}/>
            <VersionsSite offre={offre} nom={nomOffre(offre)}/>
            {offre === 'pro' ? <p className="o3-fondateur"><span className="o3-point" data-teinte="sable"/>{tr('o3.fondateur', { prix: euros(prixRemise(PRIX_OFFRES.pro, 30)) + tr('o3.parMois') })}</p> : null}
          </div>
          {offre !== 'gratuit' ? <h3 className="o3-h o3-h-p">{tr('o3.passer', { nom: nomOffre(offre) })}</h3> : null}
          <div className="o3-tuiles">
            {AJOUTS[offre].map(([ic, t, cle]) => <div key={cle} className="o3-carte o3-tuile"><Ic nom={ic} teinte={t} taille={20}/><span>{tr(cle)}</span></div>)}
          </div>
          {ligneSans(offre) ? <p className="o3-sans o3-sans-b" data-o3-sans={offre}>{ligneSans(offre)}</p> : null}
          <div className="o3-pied-b">
            {offre === 'gratuit' ? <button type="button" className="o3-btn" onClick={() => onChoisir && onChoisir('gratuit')}>{tr('o3.resterGratuit')}</button>
              : <><button type="button" className="o3-btn-plein" data-o3-plein="" onClick={() => onChoisir && onChoisir(offre)}>{tr('o3.essayer')}</button>
                <p className="o3-puis">{tr('o3.puis', { prix: euros(periode === 'an' ? annuel(offre) : PRIX_OFFRES[offre]) + (periode === 'an' ? tr('o3.parAn') : tr('o3.parMois')) })}</p></>}
          </div>
          <LigneCompacte offre="illimite" bientot={estBientot('illimite')} onChoisir={onChoisir}/>
        </>)}
      </div> : null}

      {/* Ordinateur : quatre colonnes */}
      {ordi ? <div className="o3-ordi">
        {['gratuit', 'extension', 'pro'].map((c) => <CarteOffre key={c} offre={c} periode={periode} bientot={estBientot(c)} onChoisir={onChoisir} lien={lien} plein={c === OFFRE_RECOMMANDEE_CMP}/>)}
      </div> : null}

      {ordi ? <div className="o3-ordi-bloc o3-ordi-suite"><LigneCompacte offre="illimite" bientot={estBientot('illimite')} onChoisir={onChoisir} lien={lien}/><div className="o3-ordi-duo"><Frise/><div><Fondateur/></div></div></div> : null}
      <CeQueVrmFait/>
      {!ordi ? <div className="o3-tel"><CoupDOeil ouvrir={ouvrir}/></div> : null}
      {ordi && comparatif ? <section className="o3-section o3-ordi-bloc"><h3 className="o3-h">{tr('od.comparer')}</h3><ComparatifOffres bientot={bientot} titre={false} theme={theme}/></section> : null}
      {bas ? <div className="o3-bas"><Confiance/><Questions/></div> : null}
      <Feuille ouverte={feuille} fermer={fermer} bientot={bientot} theme={theme}/>
    </section>
  );
}
