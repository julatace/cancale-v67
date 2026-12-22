// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES À L'ÉCRAN (Paramètres → Abonnement) — sorties telles quelles de PlansSoloPro.jsx le 21 déc.
//  Seul Réglages (chargé à la demande) les importe : leurs textes (vitrine.*, offres20.*) arrivent avec l'écran, jamais au
//  démarrage (audit-francais-differe). Les règles restent celles de PlansSoloPro.jsx et d'api/_lib/plan-regle.js.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { LigneQuotas } from './LigneQuotas.jsx';
import { OFFRES, PRIX_EXTENSION_CENTIMES, PRIX_SOLO_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, MOIS_PAYES_ANNUEL, PLANS_UNE_PLATEFORME } from '../../api/_lib/plan-regle.js';
import { Pastilles, plateformeChoisie, dateLongue, montant, montantCourt, annuelDe } from './PlansSoloPro.jsx';
import './plans.css';
import { tr } from '../i18n/index.js';
import { BoutonBase } from '../composants/Bouton.jsx';

// ── LES DEUX CARTES (Paramètres → Abonnement) ──────────────────────────────
// `x` : la réponse du serveur. Avant de payer (`x.plan` absent) : les cartes se TOUCHENT pour choisir l'offre
// (`choix`, `onChoix`) et Solo demande la plateforme (`plateforme`, `onPlateforme`) ; le seul bouton plein de
// l'écran (payer) est dessous, chez l'appelant. Abonné : sa carte porte « Ton offre » ; l'autre, un bouton
// secondaire (`onChoisirPro` / `onChoisirSolo(plateforme)`) ; une autre pastille de Solo = changer de plateforme.
export function OffresSoloPro({ x, choix, onChoix, plateforme, onPlateforme, prixActuel, onChoisirPro, onChoisirSolo, onChangerPlateforme, occupe, formule = 'mensuel', quotas = null }) {
  // (20 déc., offres 10/15/20) TROIS offres payantes : Extension 10 €, Une plateforme 15 € (`solo`), Toutes 20 € (`pro`).
  // (20 déc., vitrine — Julien : « c'est immense », « ça ne donne pas envie ») UNE LISTE COMPACTE : une rangée par offre
  // (le nom et une ligne à gauche, le prix calme à droite), le Gratuit en tête, la diode sur l'offre choisie ; les quatre
  // plateformes (logos) n'apparaissent que sous « Une plateforme » choisie.
  // (22 déc., grille 10 / 20 / 25 €) 10 € (`extension`) et 20 € (`pro`) : UNE plateforme choisie parmi celles ouvertes
  // (`plateformesExtension` du serveur) ; 25 € (`illimite`) : Vinted et eBay. L'ancien 15 € (`solo`) ne se montre qu'à ses abonnés.
  const plan = x && ['solo', 'pro', 'extension', 'illimite'].includes(x.plan) ? x.plan : null;
  const pro = (x && x.offres && x.offres.pro) || { ouvert: false };
  const ext = (x && x.offres && x.offres.extension) || { ouvert: false };
  const ill = (x && x.offres && x.offres.illimite) || { ouvert: false };
  const ouvertes = x && Array.isArray(x.plateformesExtension) && x.plateformesExtension.length ? x.plateformesExtension : ['vinted'];
  const ch = plateformeChoisie(x);
  const choisir = !plan && typeof onChoix === 'function';
  const pfSolo = plan === 'solo' || PLANS_UNE_PLATEFORME.includes(plan) ? (ch ? ch.id : (plan === 'solo' ? '' : ouvertes[0])) : (plateforme || ouvertes[0]);
  const [pourquoiGratuit, setPourquoiGratuit] = React.useState(false);
  const prixRangee = (cle, centimes) => {
    const an = formule === 'annuel' && annuelDe(x, cle);
    return (
      <div className="vrm-plan-offre-prix" data-prix={cle} data-prix-centimes={centimes} data-prix-formule={an ? 'annuel' : 'mensuel'}>
        <span className="vrm-plan-montant">{montantCourt(an ? centimes * MOIS_PAYES_ANNUEL : centimes)}</span>
        <span className="vrm-plan-par">{tr(an ? 'vitrine.parAn' : 'vitrine.parMois')}</span>
      </div>
    );
  };
  const rangee = (cle, centimes, ligne, ouverte, corps, recommandee = false) => {
    const actuelle = plan === cle;
    const choisie = choisir && choix === cle;
    const props = choisir && ouverte
      ? { role: 'radio', 'aria-checked': choisie, tabIndex: 0, onClick: () => onChoix(cle), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoix(cle); } }, 'aria-label': tr('plans20.choisirOffre', { nom: OFFRES[cle].nom }) }
      : {};
    return (
      <div className="vrm-plan-offre" data-offre={cle} data-offre-actuelle={actuelle ? '' : undefined} data-offre-choisie={choisie ? '' : undefined} data-offre-fermee={ouverte ? undefined : ''} {...props}>
        <span className="vrm-plan-diode" aria-hidden="true" data-coche={choisie || actuelle ? '' : undefined}/>
        <div className="vrm-plan-offre-texte">
          <div className="vrm-plan-offre-tete">
            <span className="vrm-plan-offre-nom">{OFFRES[cle].nom}</span>
            {actuelle ? <span className="vrm-plan-pastille" data-ton-offre="">{tr('plans20.tonOffre')}</span> : null}
          </div>
          {/* « Le plus choisi » ouvre la ligne (le nom n'est jamais coupé pour lui faire place). */}
          <div className="vrm-plan-offre-ligne">{!actuelle && recommandee ? <span className="vrm-plan-reco" data-plus-choisi="">{tr('vitrine.plusChoisi')}</span> : null}{ouverte ? ligne : tr('plans20.ferme')}</div>
        </div>
        {prixRangee(cle, centimes)}
        {corps ? <div className="vrm-plan-offre-corps" onClick={(e) => e.stopPropagation()}>{corps}</div> : null}
      </div>
    );
  };
  const attendre = (plan === 'solo' || PLANS_UNE_PLATEFORME.includes(plan)) && ch && ch.prochainChangement ? ch.prochainChangement : null;
  // Les plateformes, sous l'offre choisie (avant de payer) ou sous SON offre (changer, avec confirmation) : des tuiles à logo.
  // Une seule plateforme proposée (Vinted tant qu'eBay est fermé) : aucune tuile, rien à choisir.
  const corpsPf = (cle) => {
    const liste = cle === 'solo' ? undefined : ouvertes;
    const montrer = (plan === cle || (choisir && choix === cle)) && (cle === 'solo' || ouvertes.length > 1);
    if (!montrer) return null;
    return (<>
      <Pastilles logos liste={liste} valeur={pfSolo} attendre={attendre} desactive={!!occupe}
        onChange={(p) => { if (plan === cle) { if (onChangerPlateforme) onChangerPlateforme(p); } else { if (onPlateforme) onPlateforme(p); if (choisir) onChoix(cle); } }}/>
      {plan === 'solo' && !ch ? <div className="vrm-plan-phrase vrm-plan-geste" data-solo-a-choisir="">{tr('plans20.choisis')}</div> : null}
      {attendre && plan === cle ? <div className="vrm-plan-phrase" data-prochain-changement="">{tr('plans20.prochain', { date: dateLongue(attendre) })}</div> : null}
    </>);
  };
  const gratuitActuel = x && x.plan === 'gratuit';
  return (
    <div className="vrm-plan-zone">
      <div className="vrm-plan-offres" data-offres="" data-plan={plan || 'pas-su'} data-pro-ouvert={pro.ouvert ? '' : undefined} data-extension-ouverte={ext.ouvert ? '' : undefined} data-illimite-ouvert={ill.ouvert ? '' : undefined} role={choisir ? 'radiogroup' : undefined}>
        {!plan ? (
          <div className="vrm-plan-offre vrm-plan-gratuit" data-offre-gratuite="" data-offre-actuelle-gratuit={gratuitActuel ? '' : undefined}>
            {/* Le Gratuit ne se choisit pas (on y est sans rien payer) : sa diode reste vide, « Ton offre » dit où on en est ;
                une seule diode pleine à l'écran, celle de l'offre choisie. */}
            <span className="vrm-plan-diode" aria-hidden="true"/>
            <div className="vrm-plan-offre-texte">
              <div className="vrm-plan-offre-tete">
                <span className="vrm-plan-offre-nom">{tr('offres20.gratuit.nom')}</span>
                {gratuitActuel ? <span className="vrm-plan-pastille" data-ton-offre-gratuit="">{tr('plans20.tonOffre')}</span> : null}
                <button type="button" className="vrm-plan-pourquoi" data-gratuit-pourquoi="" aria-expanded={pourquoiGratuit} onClick={() => setPourquoiGratuit((v) => !v)}>{tr('offres20.pourquoi')}</button>
              </div>
              <div className="vrm-plan-offre-ligne">{tr('vitrine.gratuit.ligne')}</div>
              {gratuitActuel ? <LigneQuotas x={x}/> : null}{/* (22 déc., D8) les compteurs sans « Pourquoi ? » */}
            </div>
            <div className="vrm-plan-offre-prix" data-prix="gratuit" data-prix-centimes="0"><span className="vrm-plan-montant">{montantCourt(0)}</span></div>
            {pourquoiGratuit ? <div className="vrm-plan-offre-corps" data-gratuit-detail="">
              <div className="vrm-plan-phrase">{tr('offres20.gratuit.ligne')}</div>
              {gratuitActuel ? null : quotas}{/* (22 déc., D8) déjà sur la rangée : le même nombre ne s'écrit pas deux fois */}
            </div> : null}
          </div>
        ) : null}
        {rangee('extension', PRIX_EXTENSION_CENTIMES, tr('vitrine.extension.ligne'), !!ext.ouvert, corpsPf('extension'))}
        {plan === 'solo' ? rangee('solo', PRIX_SOLO_CENTIMES, tr('vitrine.solo.ligne'), true, corpsPf('solo')) : null}
        {rangee('pro', PRIX_PRO_CENTIMES, tr('vitrine.pro.ligne'), !!pro.ouvert, corpsPf('pro'), !plan)}
        {rangee('illimite', PRIX_ILLIMITE_CENTIMES, tr('vitrine.illimite.ligne'), !!ill.ouvert, null)}
      </div>
      <div className="vrm-plan-phrase vrm-plan-achats" data-achats-illimites="">{tr('plans20.achats')}</div>
    </div>
  );
}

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
// d'essai ; exigé et essai ouvert ⇒ « 3 jours gratuits sur 15 € et 20 €, sans carte » (la durée : celle du SERVEUR).
export function phraseEssai(e, joursParDefaut) {
  if (!e || typeof e !== 'object') return null;
  if (!e.obligatoire) return { cle: 'libre', texte: tr('vitrine.libre') };
  if (e.essaiDispo) return { cle: 'essai', texte: tr('vitrine.essai', { n: e.essaiJours || joursParDefaut }) };
  return null;
}
