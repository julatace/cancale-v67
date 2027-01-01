// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES À L'ÉCRAN (Paramètres → Compte et abonnement → Abonnement) — sorties telles quelles de PlansSoloPro.jsx le 21 déc.
//  Seul Réglages (chargé à la demande) les importe : leurs textes (vitrine.*, offres20.*) arrivent avec l'écran, jamais au
//  démarrage (audit-francais-differe). Les règles restent celles de PlansSoloPro.jsx et d'api/_lib/plan-regle.js.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { iaEnLigneDuPlan } from '../../api/_lib/plan-regle.js';
import { annuelDe } from './PlansSoloPro.jsx';
import { OFFRES_VENDUES, cleNomOffre } from './offresInclus.js';
import CartesOffres from './CartesOffres.jsx';
import { VersionsSite } from './VersionsSite.jsx';
import { useEtatOffres } from './mentionPro.js';
import { negoParIa } from './lignesCartes.js';
import './choixForfait.css';
import './plans.css';
import { tr } from '../i18n/index.js';
import { ESSAI_JOURS as ESSAI_JOURS_PUBLIC } from '../accueil-reglages.js';

// Ce qu'on gagne en montant : la ligne IA suit l'état du serveur, comme les cartes (lignesCartes.js).
export const gainsMontee = (cle, etat) => (cle === 'pro' ? ['co.gain.pro.1', negoParIa(etat) ? 'co.gain.pro.2' : 'co.gain.pro.2.paliers', etat && etat.iaEnLigne ? 'co.gain.pro.3' : 'co.gain.ia.chrome']
  : ['co.gain.illimite.1', 'co.gain.illimite.2', ...(etat && etat.iaEnLigne ? ['co.gain.illimite.3'] : [])]);
// ── LES TROIS OFFRES (Paramètres → Compte et abonnement → Abonnement) — décision finale de Julien, 21 déc. ──────────────────────────────────
// Gratuit, Extension (10 €), Tout VRM (20 €) : rien d'autre (plus d'offre à 15 €). Une liste groupée au rayon 12, une
// rangée par offre : le nom, le prix calme à droite, puis ce qu'elle comprend en lignes courtes (les nombres viennent
// d'api/_lib/plan-offres.js). Aucune pastille : « Ton offre » s'écrit en gris à côté du nom. Le seul bouton plein (payer,
// essayer) est chez l'appelant ; ici, au plus un bouton secondaire « Passer à … » sur l'autre offre payante d'un abonné.
// `x` : la réponse du serveur. Avant de payer (`x.plan` absent ou Gratuit) : les deux offres payantes se TOUCHENT pour
// choisir (`choix`, `onChoix`). Abonné : sa rangée porte « Ton offre » ; l'autre, `onChanger(plan)`.
// (26 déc.) Les mêmes cartes que partout (CartesOffres.jsx). Abonné : SA carte le dit en toutes lettres et montre SON prix (celui de son
// abonnement chez Stripe, au mois, en euros ; illisible ⇒ le catalogue), les autres « Passer à … » (`onChanger`). Sans plan : il choisit.
export function OffresSoloPro({ x, choix, onChoix, onChanger, occupe, formule = 'mensuel', site = '', onSite = null, voulue = '' }) {
  const plan = x && ['pro', 'extension', 'illimite'].includes(x.plan) ? x.plan : null;
  const ouverte = (cle) => cle === 'gratuit' || !!(x && x.offres && x.offres[cle] && x.offres[cle].ouvert);
  const pa = x && x.prixAbonnement && typeof x.prixAbonnement === 'object' ? x.prixAbonnement : null;
  const sienCentimes = pa && Number.isFinite(Number(pa.montant)) && pa.montant != null && String(pa.devise || '').toLowerCase() === 'eur' && pa.intervalle === 'month' && (pa.nIntervalles == null || pa.nIntervalles === 1)
    ? Math.round(Number(pa.montant) * 100) : null;
  const prevue = x && x.prochainChangementOffre && x.prochainChangementOffre.plan;   // (23 déc.) déjà prévue : « Changement prévu » le dit
  // (26 déc.) L'offre demandée par ce qu'il vient de toucher arrive déjà choisie ; la sienne n'est jamais proposée : un abonné Pro mené vers
  // « Pro » voit Elite (la même règle que le panneau de l'extension).
  const cibleDe = (v) => (!plan || !v || v === 'gratuit' ? '' : v !== plan && !(plan === 'illimite') && !(plan === 'pro' && v === 'extension') ? v : plan === 'pro' ? 'illimite' : '');
  const [vue, setVue] = React.useState(() => cibleDe(voulue));
  React.useEffect(() => { const c = cibleDe(voulue); if (c) setVue(c); }, [voulue, plan]);
  // (26 déc.) Des boutons nus : le bouton commun impose sa pilule et son gris (règles en couche), la carte garde SON dessin (cartesOffres.css).
  const geste = (cle) => {
    // (29 déc., revue abonnement) Aucun bouton qui ne dit qu'un état (§7) : SA carte porte déjà le badge « Ton offre » (`co-lui`),
    // la carte choisie est allumée ; une offre prévue ou fermée s'écrit en texte gris. Seul le bouton qui paie (chez l'appelant) est plein.
    const etat = (cle2) => <p className="co-suite" data-offre-etat="">{tr(cle2)}</p>;
    if (plan) {
      if (cle === plan) return null;
      if (cle === prevue) return etat('co.prevue');
      return ouverte(cle) && typeof onChanger === 'function'
        ? <button type="button" className="co-btn" disabled={!!occupe} onClick={() => onChanger(cle)} data-passer-offre={cle}>{occupe === cle ? tr('plans20.unInstant') : tr('offres.passer', { nom: tr(cleNomOffre(cle)) })}</button>
        : etat('plans20.ferme');
    }
    if (cle === 'gratuit') return null;
    if (!ouverte(cle)) return etat('plans20.ferme');
    return choix === cle ? null : <button type="button" className="co-btn" onClick={() => onChoix && onChoix(cle)}>{tr('plans20.choisirOffre', { nom: tr(cleNomOffre(cle)) })}</button>;
  };
  // Ce qu'on gagne en montant : trois points, les mêmes que la proposition de l'app (ProposerOffre `AVANTAGES`).
  const etatOffres = useEtatOffres();
  const dessus = plan === 'extension' ? 'pro' : plan === 'pro' ? 'illimite' : null;
  return (
    <div className="vrm-plan-zone" data-offres-vitrine="" data-offres-n={OFFRES_VENDUES.length} data-plan={plan || (x && x.plan === 'gratuit' ? 'gratuit' : 'pas-su')} data-pro-ouvert={ouverte('pro') ? '' : undefined} data-extension-ouverte={ouverte('extension') ? '' : undefined}>
      <CartesOffres x={x} choix={plan ? vue : choix} onChoix={plan ? setVue : onChoix} actuelle={plan} geste={geste} titre={false} bas={false} periodeEl={null} essai={!!(x && x.essaiDispo)}
        annuel={formule === 'annuel'} annuelPossible={(c) => !!annuelDe(x, c)} prixSien={plan && sienCentimes != null ? { cle: plan, centimes: sienCentimes } : null}
        cacher={['gratuit']} fermee={(c) => !ouverte(c)}
        versions={(cle, nom) => <VersionsSite offre={cle} court nom={nom} valeur={site} onChange={!plan && typeof onSite === 'function' ? (s) => { onSite(s); if (choix !== cle && onChoix) onChoix(cle); } : null}/>}/>
      {dessus && ouverte(dessus) ? (
        <div className="vf-monter" data-gain-montee={dessus}>
          <h3>{tr('co.gagnes', { nom: tr(cleNomOffre(dessus)) })}</h3>
          <ul>{gainsMontee(dessus, etatOffres).map((k) => <li key={k}><Coche/><span>{tr(k, { a: (iaEnLigneDuPlan(dessus) || {}).annonces, r: (iaEnLigneDuPlan(dessus) || {}).reponses })}</span></li>)}</ul>
        </div>
      ) : null}
      <p className="co-tva" style={{ margin: '14px 0 0', textAlign: 'center' }}><MentionTva x={x}/></p>
    </div>
  );
}
const Coche = () => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m2.8 8.6 3.3 3.3 7.1-7.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// ── (20 déc., vitrine — Julien : « ça ne donne pas du tout envie d'acheter ») LA VALEUR D'ABORD ───────────────────────
// Une phrase, trois atouts (icône + 3 ou 4 mots), puis la liste des offres. Aucun prix ici.
const ICONES_ATOUTS = {
  capte: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>,
  offre: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 12.5 12 21l-8.5-8.5V4h8.5z"/><circle cx="8" cy="8" r="1.4"/><path d="m10 13 2 2 4-4"/></svg>,
  benefice: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 19h16"/><path d="m5 15 4.5-4.5 3 3L19 7"/><path d="M15 7h4v4"/></svg>,
};
export function HerosOffres() {
  return (
    <div className="vrm-vitrine-heros" data-vitrine-heros="">
      <div className="vrm-vitrine-titre">{tr('vitrine.titre')}</div>
      <ul className="vrm-vitrine-atouts">
        {[['capte', 'vitrine.atout1'], ['offre', 'vitrine.atout2'], ['benefice', 'vitrine.atout3']].map(([ic, cleAtout]) => (
          <li key={cleAtout} className="vrm-vitrine-atout" data-atout={ic}><span className="vrm-vitrine-ic">{ICONES_ATOUTS[ic]}</span><span>{tr(cleAtout)}</span></li>
        ))}
      </ul>
    </div>
  );
}
// LA phrase de l'essai, d'une seule source : abonnement pas encore exigé ⇒ « VRM est gratuit pour l'instant », sans un mot
// d'essai ; exigé et essai ouvert ⇒ « 3 jours gratuits sur Tout VRM, sans carte » (la durée : celle du SERVEUR ; 21 déc.).
// (21 déc. soir) LA durée de l'essai, d'UNE source : celle que le serveur rend (api/_lib/essai-regle.js `ESSAI_JOURS`), sinon
// la valeur publique (src/accueil-reglages.js, vérifiée égale par audit-offres-finales). Jamais un 7 écrit en dur.
export const joursEssai = (e) => { const n = Number(e && e.essaiJours); return Number.isInteger(n) && n > 0 ? n : Number(ESSAI_JOURS_PUBLIC); };
export function phraseEssai(e, joursParDefaut) {
  if (!e || typeof e !== 'object') return null;
  if (!e.obligatoire) return { cle: 'libre', texte: tr('vitrine.libre') };
  if (e.essaiDispo) return { cle: 'essai', texte: tr('vitrine.essai', { n: joursEssai(e) || joursParDefaut }) };
  return null;
}
