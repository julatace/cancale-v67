// ══════════════════════════════════════════════════════════════════════════════
//  LA ZONE DU ROBOT (22 déc. 2026, robot-ia) — fin de Ma journée, téléphone et ordinateur
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « le robot devient l'IA du site ». UNE entrée : le robot. Sa zone, à la FIN de Ma journée (rien
//  n'est poussé, rien ne se pose par-dessus) :
//    · « Pose-moi une question » ⇒ la feuille « Demander au robot » (./DemanderRobot.jsx) ;
//    · le lundi, le BILAN de la semaine passée (le même que l'e-mail ; disparaît dès qu'il est lu ; se coupe) ;
//    · sinon, AU PLUS UN conseil par jour (../conseils/jour.js), avec SON geste, « Plus tard », « Ne plus me le dire ».
//  Rien n'est fait sans SON toucher ; un geste ouvre un écran (vrm:aller), sauf « +10 % aux prochaines » qui range un
//  réglage pour les PROCHAINES annonces (jamais une annonce en ligne).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateTr } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { Bouton } from '../../natif/Bouton.jsx';
import { Pourquoi } from '../../natif/Actions.jsx';
import { montant } from '../../format.js';
import { LiveStatsCarte, load, lireExtrasRepartition, dateMiseEnLigneMs, useLigneSynchro } from '../../App.jsx';
import { useSemaine } from '../../ecrans/MaSemaine.jsx';
import { semainePassee } from '../../../api/_lib/semaine-paris.js';   // la semaine de l'e-mail du lundi
import { lireTableFamilles, lireCategoriesFiches, fabriqueFamDe } from '../../categoriesLecture.js';
import { CLE_CATEGORIES_MAIN } from '../../statsCategories.js';
import { memo as memoGuide, poserMemo as poserGuide } from '../memoire.js';
import Robot from '../Robot.jsx';
import { useCalculsVite } from '../../abonnement/calculsVite.js';
import { choisirConseil, repondreConseil, carteLundi, lireCarteLundi, estLundi } from '../conseils/jour.js';
import { memoireJour, poserMemoireJour, abonnerMemoireJour } from '../conseils/memoireJour.js';
import { saisonDe } from '../conseils/saison.js';
import { partentTropVite, hausseProchaines } from '../conseils/prixBas.js';
import { ventesPourRobot } from '../conseils/ventesRobot.js';
import { jourParis } from '../../dateParis.js';
import { ditsDuJour, noterSujet, ventesFraichesSauf } from '../parole.js';
import { comptesARelireDe } from '../../aTrancher.js';
import '../../mentor/conseiller.css';
import '../robot.css';

const aller = (tab) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: tab })); } catch (_) {} };
export const demanderAuRobot = () => { try { window.dispatchEvent(new Event('vrm:robot-demander')); } catch (_) {} };
const lireMain = () => { try { const v = load(CLE_CATEGORIES_MAIN, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
const lireLocal = (k) => { try { const v = load(k, null); return v && typeof v === 'object' ? v : null; } catch (_) { return null; } };

// La mémoire du conseil (synchronisée) : undefined tant que le nuage n'est pas arrivé.
export function useMemoireJour() {
  const [m, setM] = React.useState(() => memoireJour());
  React.useEffect(() => abonnerMemoireJour(setM), []);
  return m;
}

// Les ventes du robot (saison, prix trop bas) : lues SEULEMENT si le conseil du jour n'est pas encore choisi.
function useVentesRobot(actif) {
  const [main] = useLigneSynchro(CLE_CATEGORIES_MAIN, lireMain);
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    (async () => {
      try {
        const releve = lireLocal('vrm_stats_ventes');
        if (!releve || !Array.isArray(releve.l)) { if (!mort) setV(null); return; }
        const [extras, table] = await Promise.all([lireExtrasRepartition().catch(() => null), lireTableFamilles().catch(() => null)]);
        const ids = [];
        if (extras && extras.txn && extras.items) for (const r of releve.l) { const t = Array.isArray(r) && r[0] === 'Vinted' ? extras.txn[String(r[2])] : null; const it = t && t.item ? String(t.item) : ''; if (it && !(extras.items[it] && extras.items[it].cat)) ids.push(it); }
        const fiches = ids.length ? await lireCategoriesFiches(ids.sort()).catch(() => null) : {};
        const famDe = fabriqueFamDe({ extras, fiches, table, main });
        if (!mort) setV(ventesPourRobot({ releve: releve.l, extras, famDe, fiches: lireLocal('vinted_annonce_numeros'), enLigneDe: (x) => dateMiseEnLigneMs(x, extras && extras.dates) }));
      } catch (_) { if (!mort) setV(null); }
    })();
    return () => { mort = true; };
  }, [actif, main]);
  return v;
}

// LE CONSEIL DU JOUR (ou rien). `pret` : toutes les lectures ont rendu (même « pas su »).
export function useConseilJour() {
  const live = React.useContext(LiveStatsCarte);   // l'âge des ventes de chaque compte (la règle de la puce de Colis)
  const memoire = useMemoireJour();
  const t = Date.now();
  const j = jourParis(t);
  const dejaChoisi = !!memoire && memoire.jour && memoire.jour.j === j;
  const lundi = estLundi(t) && !(memoire && memoire.reglages && memoire.reglages.lundi === false);
  const ventes = useVentesRobot(memoire !== undefined && !dejaChoisi && !lundi);
  const r = React.useMemo(() => {
    if (memoire === undefined) return { conseil: null, pret: false };
    if (!dejaChoisi && !lundi && ventes === undefined) return { conseil: null, pret: false };
    const g = memoGuide();
    const autre = !!g && g.jour && g.jour.j === j && Number(g.jour.n) >= 1;
    const donnees = {
      ventesFraiches: ventesFraichesSauf(comptesARelireDe(live)),
      colis: lireLocal('vrm_colis_aposter'), republier: lireLocal('vrm_republier_proposees'), stock: lireLocal('vrm_stats_stock'),
      saison: ventes ? saisonDe(ventes, t) : null, prixBas: ventes ? partentTropVite(ventes, t) : null,
    };
    const { conseil, memoire: m2 } = choisirConseil({ donnees, memoire, maintenant: t, lundi, autreDitAujourdhui: autre, dejaDits: ditsDuJour(g, t).sujets });
    return { conseil, m2, pret: true };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memoire, ventes, dejaChoisi, lundi, j, live]);
  // Le conseil choisi aujourd'hui est écrit (une fois) : le même sur chaque appareil, et le robot qui guide le sait
  // (« un conseil par jour » au total : il compte le nôtre).
  React.useEffect(() => {
    if (!r.m2 || !memoire || (memoire.jour && memoire.jour.j === r.m2.jour.j)) return;
    poserMemoireJour(r.m2);
    if (r.conseil) { try { const g = memoGuide(); const jr = g.jour && g.jour.j === j ? g.jour : { j, n: 0, na: 0 }; poserGuide(noterSujet({ ...g, jour: { ...jr, n: (Number(jr.n) || 0) + 1 } }, r.conseil.id, Date.now()), true); } catch (_) {} }
  }, [r.m2, memoire, r.conseil, j]);
  return { conseil: r.conseil, pret: r.pret, memoire };
}

const nomFamille = (f) => { const v = tr('rbia.fam.' + f); return v === 'rbia.fam.' + f ? f : v; };
const nomMois = (m) => dateTr(Date.UTC(2026, m, 15), { month: 'long' });
export function textesConseil(c) {
  const v = c.v || {};
  if (c.id === 'saison') return { phrase: tr('rbia.c.saison', { famille: nomFamille(v.famille), ratio: nombre(v.ratio), mois: nomMois(v.mois) }), pourquoi: tr('rbia.c.saison.p', { n: String(v.n || '—'), total: String(v.nTotal || '—'), mois: nomMois(v.mois) }) };
  if (c.id === 'prix-bas') return { phrase: tr('rbia.c.prix-bas', { marque: v.marque }), geste: tr('rbia.c.prix-bas.g', { hausse: String(v.hausse) }), pourquoi: tr('rbia.c.prix-bas.p', { n: String(v.n), mediane: nombre(v.mediane), medianeVendeur: nombre(v.medianeVendeur) }) };
  return { phrase: tr('rbia.c.' + c.id, { n: String(v.n) }), pourquoi: tr('rbia.c.' + c.id + '.p') };
}

// La bulle du conseil : la phrase, SON geste, « Plus tard », « Ne plus me le dire », « Pourquoi ? ».
export function BulleConseil({ conseil, memoire, apresGeste = null }) {
  useLangue();
  const [fait, setFait] = React.useState('');
  if (!conseil) return null;
  const T = textesConseil(conseil);
  const repondre = (etat) => poserMemoireJour(repondreConseil(memoire, conseil.id, etat, Date.now()));
  const geste = () => {
    if (conseil.geste === 'prix-prochaines') {
      // UN réglage pour les PROCHAINES annonces : rien d'autre n'est écrit, aucune annonce en ligne ne change.
      poserMemoireJour(repondreConseil(hausseProchaines(memoire, conseil.v, Date.now()), conseil.id, 'fait', Date.now()));
      setFait(tr('rbia.c.prix-bas.fait'));
      return;
    }
    repondre('fait'); aller(conseil.geste); if (apresGeste) apresGeste();
  };
  if (fait) return <p className="mentor-mention" data-robot-ia-conseil-fait="">{fait}</p>;
  return (
    <aside className="mentor rbia-conseil" data-mentor="robot-ia" data-robot-ia-conseil={conseil.id} aria-label={T.phrase}>
      <span className="mentor-tete"><Robot attitude="bien" taille={32}/></span>
      <div className="mentor-bulle" data-mentor-bulle="">
        <p className="mentor-phrase" data-mentor-phrase="">{T.phrase}</p>
        <div className="mentor-pied rbia-pied">
          <Bouton variante="teinte" className="mentor-touche" onClick={geste} attrs={{ 'data-robot-ia-geste': conseil.geste }}>{T.geste || tr('rbia.c.' + conseil.id + '.g')}</Bouton>
          <Bouton variante="texte" onClick={() => repondre('plustard')} attrs={{ 'data-robot-ia-plustard': '' }}>{tr('rbia.c.plusTard')}</Bouton>
          <Bouton variante="texte" onClick={() => repondre('jamais')} attrs={{ 'data-robot-ia-jamais': '' }}>{tr('rbia.c.jamais')}</Bouton>
        </div>
        <Pourquoi attrs={{ 'data-robot-ia-pourquoi': '' }}>{T.pourquoi}</Pourquoi>
      </div>
    </aside>
  );
}

// LE BILAN DU LUNDI : les chiffres de `maSemaine` sur la semaine passée (ceux de l'e-mail), l'action de `gestesSemaine`.
function useCarteLundi(liveStats, memoire) {
  const t = Date.now();
  const lundiAvant = semainePassee(t).lundi;
  const { M, colis } = useSemaine({ liveStats, lundi: lundiAvant, maintenant: t - (t % 60000) });
  return carteLundi({ M, colis, memoire, maintenant: t });
}
const valeurN = (x) => (x && x.valeur != null ? (x.partiel ? tr('rbia.auMoins') + ' ' : '') + nombre(x.valeur) : '—');
const valeurE = (x) => (x && x.valeur != null ? (x.partiel ? tr('rbia.auMoins') + ' ' : '') + montant(x.valeur) : '—');
const ACTION_CIBLE = { colis: 'cat_bord', prix: 'cat_ventes', dorment: 'annonces' };
export function CarteLundi({ liveStats, memoire }) {
  useLangue();
  const C = useCarteLundi(liveStats, memoire);
  if (!C) return null;
  const lu = () => poserMemoireJour(lireCarteLundi(memoire, Date.now()));
  const a = C.action;
  const libAction = a ? tr(a.id === 'colis' ? 'rbia.l.colis' : a.id === 'prix' ? 'rbia.l.prix' : 'rbia.l.dorment.action', { n: String(a.n) }) : tr('rbia.l.rien');
  const dorment = C.dorment && C.dorment.etat === 'su' ? (C.dorment.auMoins ? tr('rbia.auMoins') + ' ' : '') + nombre(C.dorment.n) : '—';
  return (
    <aside className="mentor rbia-lundi" data-mentor="robot-ia-lundi" data-robot-ia-lundi={C.lundi} aria-label={tr('rbia.l.titre')}>
      <span className="mentor-tete"><Robot attitude="lit" taille={32}/></span>
      <div className="mentor-bulle" data-mentor-bulle="">
        <p className="mentor-phrase" data-mentor-phrase="">{tr('rbia.l.titre')}</p>
        <dl className="rbia-chiffres">
          <div data-robot-ia-lundi-ventes={C.ventes && C.ventes.valeur != null ? String(C.ventes.valeur) : ''}><dt>{tr('rbia.l.ventes')}</dt><dd>{valeurN(C.ventes)}</dd></div>
          <div data-robot-ia-lundi-vendu={C.vendu && C.vendu.valeur != null ? String(Math.round(C.vendu.valeur * 100)) : ''}><dt>{tr('rbia.l.vendu')}</dt><dd className="vrm-sensible">{valeurE(C.vendu)}</dd></div>
          <div data-robot-ia-lundi-dorment={C.dorment && C.dorment.etat === 'su' ? String(C.dorment.n) : ''}><dt>{tr('rbia.l.dorment')}</dt><dd>{dorment}</dd></div>
        </dl>
        <div className="mentor-pied rbia-pied">
          {a ? <Bouton variante="teinte" className="mentor-touche" onClick={() => { lu(); aller(ACTION_CIBLE[a.id] || 'semaine'); }} attrs={{ 'data-robot-ia-lundi-action': a.id }}>{libAction}</Bouton>
            : <span className="mentor-mention" data-robot-ia-lundi-action="">{libAction}</span>}
          <Bouton variante="texte" onClick={() => { lu(); aller('semaine'); }} attrs={{ 'data-robot-ia-lundi-semaine': '' }}>{tr('rbia.l.semaine')}</Bouton>
          <Bouton variante="texte" onClick={lu} attrs={{ 'data-robot-ia-lundi-lu': '' }}>{tr('rbia.fermer')}</Bouton>
        </div>
        <Pourquoi attrs={{ 'data-robot-ia-pourquoi': '' }}>{tr('rbia.l.pourquoi')}</Pourquoi>
      </div>
    </aside>
  );
}

export default function ZoneRobot() {
  useLangue();
  const liveStats = React.useContext(LiveStatsCarte);
  const { conseil, memoire } = useConseilJour();
  const calculs = useCalculsVite();   // (31 déc.) le bilan du lundi est fait de sommes : hors offre, il ne vient pas
  const lundi = memoire !== undefined && estLundi(Date.now());
  return (
    <section className="rbia-zone" data-robot-ia-zone="" aria-label={tr('rbia.titre')}>
      <button type="button" className="rbia-demander" onClick={demanderAuRobot} data-robot-ia-ouvrir="">
        <Robot attitude="pose" taille={36}/>
        <span className="rbia-demander-texte"><b>{tr('rbia.titre')}</b><span>{tr('rbia.zone.dis')}</span></span>
      </button>
      {lundi && calculs === true ? <CarteLundi liveStats={liveStats} memoire={memoire}/> : null}
      {conseil ? <BulleConseil conseil={conseil} memoire={memoire}/> : null}
    </section>
  );
}
