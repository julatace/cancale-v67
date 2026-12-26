// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES À L'ÉCRAN (Paramètres → Compte et abonnement → Abonnement) — sorties telles quelles de PlansSoloPro.jsx le 21 déc.
//  Seul Réglages (chargé à la demande) les importe : leurs textes (vitrine.*, offres20.*) arrivent avec l'écran, jamais au
//  démarrage (audit-francais-differe). Les règles restent celles de PlansSoloPro.jsx et d'api/_lib/plan-regle.js.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { PRIX_ANNUEL_CENTIMES } from '../../api/_lib/plan-regle.js';   // (22 déc., 19 h 45) 99,99 / 199,99 / 249,99 €
import { montantCourt, annuelDe } from './PlansSoloPro.jsx';
import { OFFRES_VENDUES, PRIX_OFFRES_CENTIMES, inclusDe, cleNomOffre } from './offresInclus.js';
import { LigneQuotas } from './LigneQuotas.jsx';
import { VersionsSite } from './VersionsSite.jsx';   // (24 déc., Julien) 9,99 € et 19,99 € : une version Vinted, une version eBay   // (22 déc., D8, fusion de main) les compteurs du Gratuit sur SA rangée
import './plans.css';
import { tr } from '../i18n/index.js';
import { BoutonBase } from '../composants/Bouton.jsx';
import { ESSAI_JOURS as ESSAI_JOURS_PUBLIC } from '../accueil-reglages.js';

// ── LES TROIS OFFRES (Paramètres → Compte et abonnement → Abonnement) — décision finale de Julien, 21 déc. ──────────────────────────────────
// Gratuit, Extension (10 €), Tout VRM (20 €) : rien d'autre (plus d'offre à 15 €). Une liste groupée au rayon 12, une
// rangée par offre : le nom, le prix calme à droite, puis ce qu'elle comprend en lignes courtes (les nombres viennent
// d'api/_lib/plan-offres.js). Aucune pastille : « Ton offre » s'écrit en gris à côté du nom. Le seul bouton plein (payer,
// essayer) est chez l'appelant ; ici, au plus un bouton secondaire « Passer à … » sur l'autre offre payante d'un abonné.
// `x` : la réponse du serveur. Avant de payer (`x.plan` absent ou Gratuit) : les deux offres payantes se TOUCHENT pour
// choisir (`choix`, `onChoix`). Abonné : sa rangée porte « Ton offre » ; l'autre, `onChanger(plan)`.
// `quotas` : les compteurs du Gratuit (« 3/5 ce mois-ci »), posés sous sa rangée.
export function OffresSoloPro({ x, choix, onChoix, onChanger, occupe, formule = 'mensuel', quotas = null, site = '', onSite = null }) {
  const plan = x && ['pro', 'extension', 'illimite'].includes(x.plan) ? x.plan : null;   // (22 déc.) + 25 €
  const ouverte = (cle) => cle === 'gratuit' || !!(x && x.offres && x.offres[cle] && x.offres[cle].ouvert);
  const choisir = !plan && typeof onChoix === 'function';
  const gratuitActuel = !!(x && x.plan === 'gratuit');
  // (23 déc., prix gelé) SA carte (« Ton offre ») dit SON prix, celui de son abonnement chez Stripe (au mois, en euros) — pas
  // celui du catalogue, qui peut avoir changé depuis sa souscription. Illisible ⇒ le prix du catalogue.
  const pa = x && x.prixAbonnement && typeof x.prixAbonnement === 'object' ? x.prixAbonnement : null;
  const sienCentimes = pa && Number.isFinite(Number(pa.montant)) && pa.montant != null && String(pa.devise || '').toLowerCase() === 'eur' && pa.intervalle === 'month' && (pa.nIntervalles == null || pa.nIntervalles === 1)
    ? Math.round(Number(pa.montant) * 100) : null;
  const prix = (cle) => {
    const sien = plan === cle && sienCentimes != null && formule !== 'annuel';
    const c = sien ? sienCentimes : PRIX_OFFRES_CENTIMES[cle];
    const an = !sien && cle !== 'gratuit' && formule === 'annuel' && annuelDe(x, cle);
    return (
      <div className="vrm-plan-offre-prix" data-prix={cle} data-prix-centimes={c} data-prix-sien={sien ? '' : undefined} data-prix-formule={cle === 'gratuit' ? undefined : (an ? 'annuel' : 'mensuel')}>
        <span className="vrm-plan-montant">{montantCourt(an ? PRIX_ANNUEL_CENTIMES[cle] : c)}</span>
        {cle === 'gratuit' ? null : <span className="vrm-plan-par">{tr(an ? 'vitrine.parAn' : 'vitrine.parMois')}</span>}
        {cle === 'gratuit' ? null : <MentionTva x={x}/>}
      </div>
    );
  };
  const rangee = (cle) => {
    const actuelle = plan ? plan === cle : (cle === 'gratuit' && gratuitActuel);
    const payante = cle !== 'gratuit';
    const ok = ouverte(cle);
    const choisie = choisir && payante && choix === cle;
    const props = choisir && payante && ok
      ? { role: 'radio', 'aria-checked': choisie, tabIndex: 0, onClick: () => onChoix(cle), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoix(cle); } }, 'aria-label': tr('plans20.choisirOffre', { nom: tr(cleNomOffre(cle)) }) }
      : {};
    const prevue = !!(x && x.prochainChangementOffre && x.prochainChangementOffre.plan === cle);   // (23 déc.) déjà prévue : « Changement prévu » le dit
    const passer = plan && payante && !actuelle && !prevue && ok && typeof onChanger === 'function'
      ? <BoutonBase variante="secondaire" disabled={!!occupe} onClick={() => onChanger(cle)} data-passer-offre={cle}>{occupe === cle ? tr('plans20.unInstant') : tr('offres.passer', { nom: tr(cleNomOffre(cle)) })}</BoutonBase>
      : null;
    return (
      <div key={cle} className="vrm-plan-offre" data-offre={cle} data-offre-actuelle={actuelle ? '' : undefined} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ok ? undefined : ''} {...props}>
        <span className="vrm-plan-diode" aria-hidden="true" data-coche={choisie || (plan && actuelle) ? '' : undefined}/>
        <div className="vrm-plan-offre-texte">
          <div className="vrm-plan-offre-tete">
            <span className="vrm-plan-offre-nom">{tr(cleNomOffre(cle))}</span>
            {actuelle ? <span className="vrm-plan-actuelle" data-ton-offre={cle}>{tr('offres.tonOffre')}</span> : null}
          </div>
          {ok ? null : <div className="vrm-plan-offre-ligne">{tr('plans20.ferme')}</div>}
          {cle === 'gratuit' && gratuitActuel ? <LigneQuotas x={x}/> : null}{/* (22 déc., D8) les compteurs sans « Pourquoi ? » */}
        </div>
        {prix(cle)}
        {choisir && payante && ok ? <VersionsSite offre={cle} nom={tr(cleNomOffre(cle))} valeur={site} onChange={typeof onSite === 'function' ? (s) => { onSite(s); if (!choisie) onChoix(cle); } : null}/> : null}
        <ul className="vrm-plan-inclus" data-inclus={cle}>
          {inclusDe(cle).map(([k, p]) => <li key={k} data-inclus-ligne={k}><Coche/>{tr(k, p)}</li>)}
        </ul>
        {(cle === 'gratuit' && quotas && !gratuitActuel) || passer ? <div className="vrm-plan-offre-corps" onClick={(e) => e.stopPropagation()}>{cle === 'gratuit' && !gratuitActuel ? quotas : null}{passer}</div> : null}{/* (22 déc., D8) déjà sur la rangée : le même nombre ne s'écrit pas deux fois */}
      </div>
    );
  };
  return (
    <div className="vrm-plan-zone">
      <div className="vrm-plan-offres" data-offres="" data-offres-n={OFFRES_VENDUES.length} data-plan={plan || (gratuitActuel ? 'gratuit' : 'pas-su')} data-pro-ouvert={ouverte('pro') ? '' : undefined} data-extension-ouverte={ouverte('extension') ? '' : undefined} role={choisir ? 'radiogroup' : undefined}>
        {OFFRES_VENDUES.filter((cle) => !(plan && cle === 'gratuit')).map(rangee)}
      </div>
    </div>
  );
}
const Coche = () => <svg className="vrm-plan-coche" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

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
