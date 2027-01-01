// ════════════════════════════════════════════════════════════════════════════
//  ABONNEMENT : L'OFFRE DU DESSUS, SON ESSAI, L'ANNUEL, LA PROLONGATION D'UN ESSAI (24 déc. 2026, propositions 61, 62, 81, 84)
// ════════════════════════════════════════════════════════════════════════════
//  Trois groupes, rendus par Paramètres → Compte et abonnement → Abonnement (src/ecrans/Reglages.jsx `MonAbonnement`) avec SES briques (Groupe,
//  Rangee, confirmer, dire) — comme src/abonnement/PlacesComptes.jsx :
//   · `<OffreDessus>` (61, 62) : « Ce que Tout VRM ouvrirait chez toi » — les FAITS lus (src/abonnement/montee.js) ; aucun
//     fait ⇒ aucune ligne de faits. Puis « Essayer 3 jours, sans payer » (une fois par abonné, le serveur décide :
//     `mode=essai-dessus`), ou l'essai en cours et sa fin. Rien n'est prélevé ; à la fin, retour seul à son offre.
//   · `<AnnuelPropose>` (81) : après deux factures payées, une fois (retenu dès qu'il l'a vue) : l'annuel de SON offre,
//     prix et mois offerts tels que le serveur les lit chez Stripe ; le toucher ouvre le changement de formule existant.
//   · `<ProlongerEssai>` (84) : un essai sans carte dont l'extension n'a encore rien lu, dans ses dernières 24 h : +3 jours,
//     une fois (`mode=prolonger-essai`). Le serveur ne la propose qu'avec la migration 080 appliquée.
//  Les mots : tr() (src/i18n/langues/*/abonnementMontee.js). On dit « article ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { MentionTva } from './MentionTva.jsx';
import { tr, date as dateTr } from '../i18n/index.js';
import { faitsOffreDessus, enLigneLu, annuelAProposer, annuelDejaPropose, noterAnnuelPropose } from './montee.js';

const dateCourte = (iso) => { const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return '—'; try { return dateTr(t, { day: 'numeric', month: 'long' }); } catch (_) { return '—'; } };
const nomOffre = (p) => tr('offres.nom.' + p);

async function poster(mode, entetes, corps) {
  try {
    const r = await fetch(`/api/compte?mode=${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes() }, body: JSON.stringify(corps || {}) });
    const j = await r.json().catch(() => ({}));
    return { ok: !!(r.ok && j && j.ok), j: j || {} };
  } catch (_) { return { ok: false, j: { raison: 'reseau' } }; }
}
const raisonTexte = (r) => tr('montee.raison.' + (['essai-utilise', 'deja-prolonge', 'deja-lu', 'pas-abonne', 'pas-ouvert', 'fini'].includes(r) ? r : 'autre'));

export function OffreDessus({ x, comptes, Groupe, Rangee, confirmer, dire, entetes, onRelire, occupe, setOccupe }) {
  const ed = x && x.essaiDessus;
  const enCours = ed && ed.enCours;
  const cible = enCours ? enCours.plan : ed && ed.possible;
  if (!cible || !x || !x.plan) return null;
  const faits = faitsOffreDessus({ plan: x.plan, cible, comptes: Array.isArray(comptes) ? comptes.length : null,
    plafond: x.comptesVinted && Number.isInteger(x.comptesVinted.plafond) ? x.comptesVinted.plafond : null, enLigne: enLigneLu() });
  const essayer = async () => {
    const oui = await confirmer({ title: tr('montee.conf.titre', { nom: nomOffre(cible), n: 3 }), desc: tr('montee.conf.desc', { nom: nomOffre(cible), actuelle: nomOffre(x.plan) }), ok: tr('montee.conf.ok'), cancel: tr('plans20.annuler') });
    if (!oui) return;
    setOccupe('essai-dessus');
    const r = await poster('essai-dessus', entetes, { plan: cible });
    setOccupe('');
    if (r.ok) { dire(tr('montee.ouvert', { nom: nomOffre(cible), date: dateCourte(r.j.essaiDessus && r.j.essaiDessus.fin) })); onRelire(); }
    else dire(raisonTexte(r.j.raison));
  };
  return (
    <Groupe titre={tr('montee.titre', { nom: nomOffre(cible) })} pied={enCours ? tr('montee.piedEnCours', { actuelle: nomOffre(x.plan) }) : tr('montee.pied')} data-offre-dessus={cible} data-faits={faits.length}>
      {faits.map((f) => <Rangee key={f.cle} titre={tr('montee.fait.' + f.cle, { n: f.n })} data-fait={f.cle} data-fait-n={f.n}/>)}
      {enCours
        ? <Rangee titre={tr('montee.enCours', { nom: nomOffre(cible), date: dateCourte(enCours.fin) })} data-essai-dessus-en-cours={enCours.plan}/>
        : <Rangee titre={occupe === 'essai-dessus' ? tr('plans20.unInstant') : tr('montee.essayer', { n: 3 })} onClick={occupe ? undefined : essayer} data-essai-dessus={cible}/>}
    </Groupe>
  );
}

// (29 déc., revue abonnement) `sinon` : ce qui s'affiche quand la proposition ne se montre pas (le groupe « Formule » de l'écran).
// Les deux proposaient « passer à l'année » au même prix, l'un sous l'autre : quand celle-ci se montre, elle le REMPLACE.
export function AnnuelPropose({ x, factures, annuel, Groupe, Rangee, onPasser, sinon = null }) {
  const intervalle = x && x.prixAbonnement && x.prixAbonnement.intervalle;
  const [vu] = React.useState(() => annuelDejaPropose());
  const montrer = !vu && annuelAProposer({ statut: x && x.statut, intervalle, annuelOuvert: !!(annuel && annuel.texte), factures: factures && Array.isArray(factures.factures) ? factures.factures : null });
  React.useEffect(() => { if (montrer) noterAnnuelPropose(); }, [montrer]);
  if (!montrer) return sinon;
  return (
    <Groupe titre={tr('montee.annuel.titre')} data-annuel-propose="">
      <Rangee titre={<>{tr('montee.annuel.ligne', { prix: annuel.texte })} <MentionTva x={x}/></>} detail={Number.isInteger(annuel.moisOfferts) && annuel.moisOfferts > 0 ? tr('montee.annuel.offerts', { n: annuel.moisOfferts }) : undefined} onClick={onPasser} data-annuel-passer=""/>
    </Groupe>
  );
}

export function ProlongerEssai({ x, dire, entetes, onRelire, occupe, setOccupe, Bouton }) {
  const p = x && x.prolongation;
  if (!p || p.possible !== true) return null;
  const prolonger = async () => {
    setOccupe('prolonger');
    const r = await poster('prolonger-essai', entetes, {});
    setOccupe('');
    if (r.ok) { dire(tr('montee.prolonge', { date: dateCourte(r.j.fin) })); onRelire(); }
    else dire(raisonTexte(r.j.raison));
  };
  return (
    <div className="vf-note" data-prolonger-essai="" role="status">
      <span>{tr('montee.prolonger.phrase')}</span>{' '}
      <Bouton className="vf-btn" disabled={!!occupe} onClick={prolonger} data-prolonger-bouton="">{occupe === 'prolonger' ? tr('plans20.unInstant') : tr('montee.prolonger.bouton', { n: 3 })}</Bouton>
    </div>
  );
}
