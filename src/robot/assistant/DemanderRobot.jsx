// ══════════════════════════════════════════════════════════════════════════════
//  « DEMANDER AU ROBOT » — LA FEUILLE (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Une question ⇒ UN outil d'une liste FERMÉE de lectures (./comprendre.js, ./outils.js) ⇒ LE chiffre de l'app
//  (`valeurChiffre`, la règle de la carte des chiffres de Ma journée et d'Argent, mêmes sources, même sélection) ⇒ une
//  phrase courte écrite PAR VRM autour du chiffre exact, « Pourquoi ? » dessous, et UN bouton « Ouvrir » (l'écran du
//  chiffre). L'IA (celle de Chrome, quand elle est prête) ne fait QUE choisir l'outil dans la liste — elle ne donne
//  jamais un chiffre et n'écrit jamais la réponse. Sans elle : les mots-clés. « Pas su » ⇒ « — » et la raison. Question
//  inconnue ⇒ « Je ne sais pas encore répondre à ça » et des questions possibles, AUCUN chiffre.
//  AUCUNE action : lecture et navigation seulement (aucune écriture, aucune commande à l'extension, aucun envoi :
//  scripts/audit-robot-ia.cjs le vérifie). Tout reste dans la page : rien ne part à un serveur.
//  L'IA en ligne (abonné, pack-ia) : la route n'a pas de sorte « question » ⇒ le robot passe aux mots-clés (dit).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateTr, langueCourante } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { Feuille } from '../../natif/Feuille.jsx';
import { Bouton } from '../../natif/Bouton.jsx';
import { Pourquoi } from '../../natif/Actions.jsx';
import { montant } from '../../format.js';
import { LiveStatsCarte, REGLES_CARTE, useSourcesCarte, load } from '../../App.jsx';
import { valeurChiffre, raisonCourte, sansCompteSur } from '../../design/carteChiffres.js';
import { fichesPour, emmener } from '../../aideFiches.js';
import { sitesPasProposes } from '../../sitesProposes.js';   // (27 déc., Julien) seuls les sites proposés
import { AIDE_ECRANS } from '../../aideEcrans.js';
import { reponsesQuestion } from '../../uneQuestion.js';
import { etatModele, ouvrirSession, demanderJSON, fermerSession } from '../../iaNavigateur.js';
import Robot from '../Robot.jsx';
import { comprendreMots, consigneIA, schemaIA, validerChoixIA } from './comprendre.js';
import { repondre, phraseReponse, QUESTIONS_PROPOSEES, UNITE } from './outils.js';
import { useCalculsVite } from '../../abonnement/calculsVite.js';
import { OFFRE_CIBLE_CALCULS } from '../../abonnement/calculsOffre.js';
import { cleNomOffre } from '../../abonnement/offresInclus.js';
import { etatMoteurRobot } from '../ia/moteur.js';
import { lireJournalIA, abonnerJournalIA } from '../ia/robotDit.js';
import { useConseilJour, BulleConseil } from './ZoneRobot.jsx';
import { lireVus, abonnerVus } from '../parole.js';   // (26 déc., <robot-parle-vrai>) ce qu'il voit, dit ou pas
import '../robot.css';

const SEL = { site: 'toutes', compte: null, periode: null };
const lireLocal = (k) => { try { const v = load(k, null); return v && typeof v === 'object' ? v : null; } catch (_) { return null; } };
const langue = () => { try { return langueCourante(); } catch (_) { return 'fr'; } };

// LA COMPRÉHENSION : l'IA de Chrome choisit l'outil (validé contre la liste) ; sinon, ou si elle répond hors liste, les mots-clés.
export async function comprendre(question, moteur) {
  const mots = comprendreMots(question);
  if (moteur !== 'chrome') return { ...mots, par: 'regles' };
  let s = null;
  try {
    s = await ouvrirSession({ systeme: consigneIA(), langue: langue() });
    const o = await demanderJSON(s, String(question).slice(0, 200), schemaIA());
    const v = validerChoixIA(o);
    if (v) return { ...mots, ...v, mot: v.mot || mots.mot, jours: mots.jours, par: 'chrome' };
  } catch (_) { /* les mots-clés */ } finally { fermerSession(s); }
  return { ...mots, par: 'regles' };
}

function useJournal() {
  const [j, setJ] = React.useState(() => lireJournalIA());
  React.useEffect(() => abonnerJournalIA(setJ), []);
  return j;
}

// CE QUE LE ROBOT VOIT (26 déc.) : tout ce que ses règles trouvent vrai maintenant — même ce qu'il ne dit plus de lui-même.
// `sauf` : le conseil du jour, déjà au-dessus.
function CeQuIlVoit({ sauf = '', fermer }) {
  const [l, setL] = React.useState(lireVus);
  React.useEffect(() => abonnerVus(() => setL(lireVus())), []);
  const vus = l.filter((x) => x.id !== sauf);
  const ouvrir = (g) => { fermer(); if (g.aller) { g.aller(); return; } try { window.dispatchEvent(new CustomEvent('vrm:sante-aller', { detail: g.sante })); } catch (_) {} };
  return (
    <details className="rbia-journal" data-robot-vus={vus.length}>
      <summary>{tr('rbia.vus.titre')}{vus.length ? ' · ' + nombre(vus.length) : ''}</summary>
      {vus.length ? <ul>{vus.map((x) => (
        <li key={x.id} data-robot-vu={x.id}>
          <span>{x.titre ? <b>{x.titre} · </b> : null}{x.texte}</span>
          {x.geste ? <Bouton variante="texte" onClick={() => ouvrir(x.geste)} attrs={{ 'data-robot-vu-geste': x.id }}>{x.geste.libelle}</Bouton> : null}
        </li>))}</ul> : <p className="rbia-doux">{tr('rbia.vus.vide')}</p>}
    </details>
  );
}

const RAISONS = { publication: 'rbia.raison.publication', colis: 'rbia.raison.colis', partiel: 'rbia.raison.partiel' };
function Reponse({ r, fermer }) {
  useLangue();
  if (r.etat === 'inconnu') return null;
  if (r.etat === 'aide') {
    const f = r.aide.sorte === 'fiche' ? r.aide.f : null;
    const titre = f ? f.q : (r.aide.x && r.aide.x.q) || '';
    const etapes = f && Array.isArray(f.etapes) ? f.etapes : [];
    return (
      <div className="rbia-reponse" data-robot-ia-reponse="aide" data-robot-ia-outil="aide">
        <p className="rbia-phrase">{tr('rbia.r.aide')}</p>
        <p className="rbia-aide-titre">{titre}</p>
        {etapes.length ? <ol className="rbia-etapes">{etapes.map((e) => <li key={e}>{e}</li>)}</ol> : null}
        {f && f.aller ? <Bouton variante="plein" large onClick={() => { fermer(); emmener(f); }} attrs={{ 'data-robot-ia-aller': f.id }}>{tr('rbia.ouvrir')}</Bouton> : null}
      </div>
    );
  }
  const P = phraseReponse(r);
  const periode = r.periode ? tr('rbia.p.' + r.periode) : '';
  const phrase = tr(P.cle, { ...P.v, p: periode, n: String(P.v.n == null ? '—' : P.v.n) });
  const chiffre = r.valeur == null ? '—' : r.unite === 'eur' ? montant(r.valeur) : nombre(r.valeur);
  const raison = r.etat === 'passu' ? (RAISONS[r.raison] ? tr(RAISONS[r.raison]) : raisonCourte(r.x || { raison: r.raison })) : '';
  const ecran = r.ouvrir ? tr('rbia.ecran.' + r.ouvrir) : '';
  return (
    <div className="rbia-reponse" data-robot-ia-reponse={r.etat} data-robot-ia-outil={r.outil}
      data-robot-ia-valeur={r.valeur == null ? '' : String(r.unite === 'eur' ? Math.round(r.valeur * 100) : r.valeur)} data-robot-ia-partiel={r.partiel ? '1' : undefined}>
      {r.outil !== 'colis-article' || r.etat !== 'ok' ? <>
        <p className="rbia-phrase">{phrase}</p>
        <p className={'rbia-chiffre' + (r.unite === 'eur' ? ' vrm-sensible' : '')} data-robot-ia-chiffre="">{r.partiel && r.valeur != null ? <small>{tr('rbia.auMoins')} </small> : null}{chiffre}</p>
        {raison ? <p className="rbia-raison" data-robot-ia-raison={r.raison || ''}>{raison}</p> : null}
      </> : <>
        <p className="rbia-phrase">{phrase}</p>
        {r.colis && r.colis.length ? <ul className="rbia-colis">{r.colis.map((c, i) => (
          <li key={c.num + i} data-robot-ia-colis={c.num}>
            <b>{c.num ? 'N° ' + c.num + ' · ' : ''}{c.nom}</b>
            {c.jour ? <span>{tr('rbia.limite', { jour: dateTr(c.jour + 'T12:00:00Z', { day: 'numeric', month: 'short' }) })}{c.estimee ? ' · ' + tr('rbia.estimee') : ''}</span> : null}
          </li>))}</ul> : null}
      </>}
      {ecran ? <Pourquoi attrs={{ 'data-robot-ia-pourquoi': '' }}>{tr('rbia.source', { ecran })}</Pourquoi> : null}
      {r.ouvrir ? <Bouton variante="plein" large onClick={() => { fermer(); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: r.ouvrir })); } catch (_) {} }}
        attrs={{ 'data-robot-ia-aller': r.ouvrir }}>{tr('rbia.ouvrir')}</Bouton> : null}
    </div>
  );
}

export default function DemanderRobot({ ouverte, onFermer, vend = null }) {
  useLangue();
  const liveCoque = React.useContext(LiveStatsCarte);
  const S = useSourcesCarte(liveCoque);
  const [q, setQ] = React.useState('');
  const [r, setR] = React.useState(null);
  const [encours, setEncours] = React.useState(false);
  const [moteur, setMoteur] = React.useState('regles');
  const journal = useJournal();
  const { conseil, memoire } = useConseilJour();
  const fiches = React.useMemo(() => fichesPour({ vend, mode: 'complet', fermes: sitesPasProposes() }), [vend]);
  React.useEffect(() => {
    if (!ouverte) return undefined;
    let mort = false;
    etatMoteurRobot({ lireChrome: () => etatModele({ langue: langue() }), lireEnLigne: async () => null }).then((m) => { if (!mort) setMoteur(m); }).catch(() => {});
    return () => { mort = true; };
  }, [ouverte]);
  const calculs = useCalculsVite();
  const ferme = React.useMemo(() => new Set(calculs === true ? [] : [...Object.keys(UNITE), 'ventes']), [calculs]);
  const sources = React.useMemo(() => ({
    // (31 déc.) Hors offre, le robot ne dit aucune somme (ni le nombre de ventes d'une période) : il dit où elles sont.
    lire: (id, p) => ferme.has(id) ? { valeur: null, hors: tr('calculs.inclusCourt', { offre: tr(cleNomOffre(OFFRE_CIBLE_CALCULS)) }) } : sansCompteSur(valeurChiffre(id, { id, p: p || 'mois' }, S, SEL, REGLES_CARTE), S),
    colisPub: lireLocal('vrm_colis_aposter'), stockPub: lireLocal('vrm_stats_stock'),
    aide: (texte) => reponsesQuestion({ fiches, AIDE_ECRANS, q: texte }),
  }), [S, fiches, ferme]);
  const demander = async (texte) => {
    const t = String(texte || '').trim();
    if (!t) return;
    setQ(t); setEncours(true);
    // L'IA en ligne n'a pas de sorte « question » : seule celle de Chrome comprend ; sinon les mots-clés.
    const choix = await comprendre(t, moteur === 'chrome' ? 'chrome' : 'regles');
    setR(repondre(choix, { ...sources, question: t }, Date.now()));
    setEncours(false);
  };
  const proposer = (id) => demander(tr('rbia.q.' + id));
  const fermer = () => { if (onFermer) onFermer(); };
  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('rbia.titre')} detente="pleine" attrs={{ 'data-robot-ia-feuille': '' }}>
      <div className="rbia-feuille">
        {/* (22 déc. soir, Julien : « ça fait pas très vendeur ») le moteur reste INVISIBLE : aucune mention de l'IA qui a compris. */}
        <div className="rbia-tete" data-robot-ia-moteur={moteur}>
          <Robot attitude={encours ? 'lit' : r && r.etat === 'inconnu' ? 'souci' : 'bien'} taille={40}/>
        </div>
        <form className="rbia-champ" onSubmit={(e) => { e.preventDefault(); demander(q); }}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('rbia.champ')} aria-label={tr('rbia.champ')} enterKeyHint="search" maxLength={200} data-robot-ia-champ=""/>
          <Bouton variante="teinte" type="submit" chargement={encours} attrs={{ 'data-robot-ia-envoyer': '' }}>{tr('rbia.envoyer')}</Bouton>
        </form>
        {r ? <Reponse r={r} fermer={fermer}/> : null}
        {!r || r.etat === 'inconnu' ? (
          <div className="rbia-propositions" data-robot-ia-propositions={r ? 'inconnu' : 'accueil'}>
            {r ? <p className="rbia-phrase" data-robot-ia-inconnu="">{tr('rbia.inconnu')}</p> : null}
            <p className="rbia-doux">{tr('rbia.essaie')}</p>
            <div className="rbia-liste">
              {QUESTIONS_PROPOSEES.map((id) => <Bouton key={id} variante="texte" onClick={() => proposer(id)} attrs={{ 'data-robot-ia-question': id }}>{tr('rbia.q.' + id)}</Bouton>)}
            </div>
          </div>
        ) : null}
        {conseil ? <BulleConseil conseil={conseil} memoire={memoire} apresGeste={fermer}/> : null}
        <CeQuIlVoit sauf={conseil ? conseil.id : ''} fermer={fermer}/>
        <details className="rbia-journal" data-robot-ia-journal={journal.length}>
          <summary>{tr('rbia.journal.titre')}</summary>
          {journal.length ? <ul>{journal.slice(0, 20).map((f) => (
            <li key={f.id || f.at} data-robot-ia-fait={f.type} data-robot-ia-gravite={f.gravite}>
              <span>{f.texte}{f.x > 1 ? ' ' + tr('rbia.journal.fois', { n: String(f.x) }) : ''}</span>
              <time>{dateTr(f.at, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</time>
            </li>))}</ul> : <p className="rbia-doux">{tr('rbia.journal.vide')}</p>}
        </details>
        <Pourquoi attrs={{ 'data-robot-ia-pourquoi-moteur': '' }}>{tr('rbia.lecture')} {tr('rbia.pourquoiChiffres')}</Pourquoi>
      </div>
    </Feuille>
  );
}
