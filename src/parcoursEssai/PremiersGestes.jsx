// ═══════════════════════════════════════════════════════════════════════════
// LE PARCOURS DE DÉMARRAGE — CE QUI SE DESSINE (23 déc. 2026, lot accueil-parcours)
// ═══════════════════════════════════════════════════════════════════════════
// Ajouté À « Premiers pas » (src/premiersPas/PremiersPas.jsx), jamais à côté : un seul parcours, une seule progression.
//   · `useParcoursEssai(etapesPP)` : les premiers gestes, leurs preuves, l'état rangé au serveur, la fête à montrer ;
//   · `GroupeGestes` : les 5 premiers gestes, chacun dit ce qu'il débloque ; coché SEULEMENT sur une preuve ;
//   · `GroupeDejaFait` : « Ce que VRM a déjà fait pour toi » (nombres lus, « — » si pas su ; le temps, une estimation) ;
//   · `LigneEssai` : le compte à rebours discret de l'essai (rien hors essai) ;
//   · `FinEssai` : l'écran de fin, une fois (le serveur range « vu »), puis le choix de l'offre (l'écran des offres de
//     toujours : payer reste SON toucher), sinon le Gratuit tel quel — rien n'est supprimé.
// Le mouvement : une coche prouvée sous ses yeux entre en douceur ; la fête est une ligne sobre (le robot content), pas de
// confettis ; `prefers-reduced-motion` ⇒ tout est posé.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Actions, Pourquoi } from '../natif/index.js';
import { Icon, useEstProprietaire, useAbonnementLu } from '../App.jsx';
import { exempleActif } from '../modeExemple.js';
import { ouvrirOffres, offreDemandeeCourante } from '../abonnement/ouvrirOffres.js';   // (24 déc., nouveau-client D3) SON offre choisie sur /tarifs
import { fonctionFermeeIci } from '../abonnement/plateformeOffre.js';
import Robot from '../mentor/Robot.jsx';
import { etapesParcours, avecFaits, faitsARanger, feteAMontrer, resteEssai, ceQueVrmAFait, recapAMontrer } from './regle.js';
import { usePremiersGestes } from './usePremiersGestes.js';
import './parcours-essai.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

export const GESTES_VISIBLES = Object.freeze(['numeros', 'benefice', 'colis', 'republier', 'favoris']);
const ICONES = { numeros: 'tag', benefice: 'euro', colis: 'printer', republier: 'sync', favoris: 'heart' };
// (1er janv. 2027) Un geste hors de SON offre (numéroter par VRM, le bénéfice : Pro) n'est pas une étape : au Gratuit, le parcours promettait « Ton
// bénéfice réel se calcule seul » et ne pouvait jamais se finir. Offre pas lue ⇒ tout reste, comme avant.
const DROIT_DU_GESTE = Object.freeze({ numeros: 'numerosVrm', benefice: 'calculs' });
const dansOffre = (abo) => (x) => !DROIT_DU_GESTE[x.cle] || !fonctionFermeeIci(DROIT_DU_GESTE[x.cle], abo);
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const ECRAN = { republier: '?tab=annonces&vue=republier', annonces: '?tab=annonces', ventes: '?tab=ventes', journee: '?tab=journee', favoris: '?tab=favoris', premierspas: '?tab=premierspas' };
const nombre = (n) => (n == null ? '—' : new Intl.NumberFormat(localeCourante()).format(n));

// etapesPP : les étapes de Premiers pas (pour l'extension et le premier compte lu).
export function useParcoursEssai(etapesPP, { actif = true } = {}) {
  const proprio = useEstProprietaire();
  const { nombres, serveur, ranger } = usePremiersGestes({ actif: actif && proprio === false });
  const pp = (cle) => (Array.isArray(etapesPP) ? etapesPP.find((x) => x.cle === cle) : undefined);
  const abo = useAbonnementLu();
  const brutes = etapesParcours({ compte: true, extension: pp('brancher') || pp('extension'), dressing: pp('vinted'), ...nombres }).filter(dansOffre(abo || null));
  const faits = serveur && serveur.parcours ? serveur.parcours.faits : null;
  const etapes = avecFaits(brutes, faits);
  const gestes = etapes.filter((x) => GESTES_VISIBLES.includes(x.cle));
  // Les preuves neuves partent au serveur (une fois : la date de la PREMIÈRE fois).
  const aRanger = serveur ? faitsARanger(etapes, faits) : {};
  const cleRanger = Object.keys(aRanger).sort().join(',');
  const envoyes = React.useRef(new Set());
  React.useEffect(() => {
    const neufs = Object.fromEntries(Object.entries(aRanger).filter(([k]) => !envoyes.current.has(k)));
    if (!Object.keys(neufs).length) return;
    // (30 déc., revue onboarding) Marquées « envoyées » pendant l'envoi seulement : un échec (réseau, 5xx ⇒ null) les rend,
    // et la prochaine relecture des preuves (ou le prochain rendu) réessaie — jamais une PREMIÈRE fois perdue en silence.
    Object.keys(neufs).forEach((k) => envoyes.current.add(k));
    Promise.resolve(ranger({ faits: neufs })).then((s) => { if (!s) Object.keys(neufs).forEach((k) => envoyes.current.delete(k)); }, () => Object.keys(neufs).forEach((k) => envoyes.current.delete(k)));
  }, [cleRanger]); // eslint-disable-line react-hooks/exhaustive-deps
  const fetables = etapes.filter((x) => x.cle !== 'extension' && x.cle !== 'dressing');
  const fete = serveur && serveur.parcours ? feteAMontrer(fetables, serveur.parcours.fetes) : null;
  // Plusieurs étapes prouvées d'un coup (une première lecture) : UNE fête, toutes rangées « vues » ensemble — jamais une rafale.
  const vues = new Set((serveur && serveur.parcours && serveur.parcours.fetes) || []);
  const fetesNeuves = fetables.filter((x) => x.cle !== 'compte' && x.etat === 'fait' && !vues.has(x.cle)).map((x) => x.cle);
  return { etapes, gestes, nombres, serveur, ranger, fete, fetesNeuves, proprio };
}

// ── Les 5 premiers gestes ────────────────────────────────────────────────────
export function GroupeGestes({ gestes, neuves = new Set() }) {
  useLangue();
  return (
    <Groupe titre={tr('pe.g.gestes')} attrs={{ 'data-pe-gestes': String(gestes.filter((x) => x.etat === 'fait').length) }}>
      {gestes.map((x) => {
        const fait = x.etat === 'fait';
        const peut = !fait && (x.etat === 'afaire' || x.etat === 'passu');
        const sous = fait ? tr('pe.debloque.' + x.cle) : x.etat === 'attend' ? tr('pe.s.attend') : x.etat === 'lecture' ? tr('pp.s.lecture') : x.etat === 'passu' ? tr('pe.s.passu') : tr('pe.s.' + x.cle);
        return (
          <Rangee key={x.cle} icone={<Icon name={ICONES[x.cle] || 'check'} size={22}/>} titre={tr('pe.t.' + x.cle)} sousTitre={sous}
            fin={fait ? 'coche' : peut ? 'chevron' : undefined} onClick={peut && ECRAN[x.geste] ? () => aller(ECRAN[x.geste]) : undefined}
            attrs={{ 'data-pe-etape': x.cle, 'data-pe-etat': x.etat, ...(fait && neuves.has(x.cle) ? { 'data-pp-neuf': '' } : {}) }}/>
        );
      })}
    </Groupe>
  );
}

// ── « Ce que VRM a déjà fait pour toi » ──────────────────────────────────────
export function GroupeDejaFait({ nombres }) {
  useLangue();
  const c = ceQueVrmAFait(nombres || {});
  if (c.gestes === 0 && !c.auMoins) return null;   // rien fait encore, tout lu : aucune carte de « 0 »
  return (
    <Groupe titre={tr('pe.g.fait')} attrs={{ 'data-pe-fait': c.gestes == null ? '' : String(c.gestes) }}>
      <div className="pe-fait-grille">
        {c.lignes.map((l) => (
          <div key={l.cle} className="pe-fait-tuile" data-pe-fait-ligne={l.cle} data-pe-n={l.n == null ? '' : String(l.n)}>
            <span className="pe-fait-n">{nombre(l.n)}</span>
            <span className="pe-fait-l">{tr('pe.f.' + l.cle, { n: l.n == null ? 2 : l.n })}</span>
          </div>
        ))}
      </div>
      <p className="pe-fait-temps" data-pe-minutes={c.minutes == null ? '' : String(c.minutes)}>
        {c.minutes == null || (c.auMoins && c.minutes === 0) ? tr('pe.f.tempsPasSu') : tr(c.auMoins ? 'pe.f.tempsAuMoins' : 'pe.f.temps', { n: c.minutes })}
      </p>
      <Pourquoi>{tr('pe.f.pourquoi')}</Pourquoi>
    </Groupe>
  );
}

// ── Le compte à rebours discret ──────────────────────────────────────────────
export function LigneEssai({ fin }) {
  useLangue();
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);
  const r = resteEssai(fin, maintenant);
  if (!r || r.fini) return null;
  return (
    <p className="pe-essai" data-pe-essai={r.dernierJour ? 'h' + r.heures : 'j' + r.jours}>
      <span className="pe-essai-point" aria-hidden="true"/>
      {r.dernierJour ? tr('pe.essai.heures', { n: r.heures }) : tr('pe.essai.jours', { n: r.jours })}
    </p>
  );
}

// ── La petite fête (une fois par étape) ──────────────────────────────────────
export function LigneFete({ cle, onVue }) {
  useLangue();
  // La fête reste à l'écran quelques secondes même après que le serveur l'a rangée « vue » (sinon elle s'efface aussitôt).
  const [montree, setMontree] = React.useState(null);
  React.useEffect(() => {
    if (!cle || montree) return undefined;
    setMontree(cle);
    const t = setTimeout(() => onVue && onVue(cle), 400);
    return () => clearTimeout(t);
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!montree) return undefined; const t = setTimeout(() => setMontree(''), 7000); return () => clearTimeout(t); }, [montree]);
  if (!montree) return null;
  return (
    <div className="pe-fete" role="status" data-pe-fete={montree}>
      <span className="pe-fete-robot"><Robot taille={32} humeur="content"/></span>
      <span className="pe-fete-texte"><strong>{tr('pe.fete.titre')}</strong> {tr('pe.debloque.' + montree)}</span>
    </div>
  );
}

// ── L'ÉCRAN DE FIN D'ESSAI (une fois) ────────────────────────────────────────
// Monté sur Aujourd'hui. Le serveur dit l'essai fini (`essai.fini`) et le plan servi (`abonnement.plan`).
function FinEssaiLue() {
  useLangue();
  const abo = useAbonnementLu();
  const { nombres, serveur, ranger } = usePremiersGestes({ actif: true });
  const [ferme, setFerme] = React.useState(false);
  const plan = abo && typeof abo === 'object' ? abo.plan : undefined;
  const montrer = !ferme && serveur && recapAMontrer({ essai: serveur.essai, recapVu: serveur.parcours && serveur.parcours.recapVu, plan, proprietaire: !!(abo && abo.proprietaire), exemple: exempleActif() });
  if (!montrer) return null;
  const c = ceQueVrmAFait(nombres);
  const fermer = () => { setFerme(true); ranger({ recapVu: true }); };
  const choisir = () => { fermer(); ouvrirOffres(offreDemandeeCourante() || 'pro'); };   // (24 déc., D3) SON offre si elle a été choisie sur /tarifs
  return createPortal(
    <div className="pe-fin-voile" role="dialog" aria-modal="true" aria-labelledby="pe-fin-titre" data-pe-fin={plan}>
      <div className="pe-fin">
        <span className="pe-fin-robot"><Robot taille={56} humeur="content"/></span>
        <h2 id="pe-fin-titre" className="pe-fin-titre">{tr('pe.fin.titre')}</h2>
        <p className="pe-fin-chapo">{tr('pe.fin.chapo')}</p>
        <ul className="pe-fin-liste">
          {c.lignes.map((l) => <li key={l.cle} data-pe-fin-ligne={l.cle}><span className="pe-fin-n">{nombre(l.n)}</span> {tr('pe.f.' + l.cle, { n: l.n == null ? 2 : l.n })}</li>)}
        </ul>
        {c.minutes != null && !(c.auMoins && c.minutes === 0) ? <p className="pe-fin-temps">{tr(c.auMoins ? 'pe.f.tempsAuMoins' : 'pe.f.temps', { n: c.minutes })}</p> : null}
        <p className="pe-fin-reste" data-pe-fin-plan={plan}>{tr(plan === 'extension' ? 'pe.fin.resteExtension' : 'pe.fin.resteGratuit', { nom: tr(plan === 'extension' ? 'offres.nom.extension' : 'offres.nom.gratuit') })}</p>
        <Actions elements={[
          { cle: 'offres', plein: true, icone: <Icon name="chevron" size={18}/>, libelle: tr('pe.fin.choisir'), onClick: choisir, attrs: { 'data-pe-fin-choisir': '' } },
          { cle: 'rester', icone: <Icon name="check" size={18}/>, libelle: tr(plan === 'extension' ? 'pe.fin.resterExtension' : 'pe.fin.resterGratuit', { nom: tr(plan === 'extension' ? 'offres.nom.extension' : 'offres.nom.gratuit') }), onClick: fermer, attrs: { 'data-pe-fin-rester': '' } },
        ]}/>
      </div>
    </div>, document.body);
}
export function FinEssai() {
  const proprio = useEstProprietaire();
  if (proprio !== false || exempleActif()) return null;   // rien n'est lu pour le propriétaire ni en exemple
  return <FinEssaiLue/>;
}
