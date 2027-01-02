// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE PRO — les écrans (2 novembre ; 6 novembre)
// ════════════════════════════════════════════════════════════════════════════
// Deux pièces :
//   · `FicheFacturation` — « Ma facture » : ta fiche entreprise (tout ce qu'une
//     facture doit porter), ta personnalisation (logo, couleur, note, message,
//     mentions de paiement), ta numérotation et l'envoi. À droite (en dessous au
//     téléphone), l'APERÇU d'une facture d'exemple se redessine à chaque frappe —
//     même incomplet : chaque mention obligatoire qui manque y est écrite
//     « à compléter » (en ambre).
//   · `FactureVente` — sur une vente d'un compte Pro, dans la liste ET sur la
//     fiche de la vente : « Envoyer la facture » — seulement quand l'acheteur
//     est PROUVÉ (src/facturePro/rattachement.js : même n° de transaction dans la
//     vente Vinted et dans l'e-mail de vente Pro, heure et montant concordants) ;
//     sinon la ligne dit pourquoi, et il n'y a pas de bouton (§5 : mieux vaut un
//     blanc qu'un faux).
//
// La règle vit dans ./facturePro/regle.js et ./facturePro/rattachement.js (les
// mêmes que le serveur) ; le numéro, l'émission, la preuve relue et l'envoi se
// font côté serveur (api/_lib/facture-pro.js). L'app ne fabrique jamais un
// numéro et n'envoie jamais un acheteur : le serveur le relit lui-même.
//
// Les outils de l'app (lecture de la base, confirmation, notifications) sont
// passés par `deps` : ce fichier n'importe rien d'App.jsx.
import { fetchBorne, DELAI_ROUTE_MS, NOM_DELAI } from './reseauBorne.js';
import { tr, localeCourante, langueCourante } from './i18n/index.js';
import React from 'react';
import './facture-pro.css';
import './facture-tva.css';
import { biL, trad, langueDe, tradDe, paiementDe, morceauxDetails, langueFacture, NOM_LANGUE, LANGUES_FACTURE, marqueDuTitre, couleurDuTitre } from './facturePro/langues.js';   // (1er déc.) la langue par la destination, le détail de l'article
import { SheetShell } from './composants/SheetShell.jsx';
import { FicheEntreprisePays } from './PaysVendeur.jsx';   // (22 déc., international-22dec) hors de France : les numéros du pays
import { horsFrance } from './pays.js';
import {
  REGIMES_TVA, FORMES, TAUX_TVA, estSociete, verifierSiret, manquantsVendeur, manquantsVente,
  contenuFacture, contenuApercu, estTrou, euros, emailValide, LOGO_MAX, nomFichier, jourParis,
  adresseVintedLisible, numeroFacture, anneeParis, emailFacture, MENTIONS_OBLIGATOIRES, mentionsManquantes, refusMarge,
} from './facturePro/regle.js';
import { preuveAcheteur, phraseRefus, FENETRE_APRES_S, transactionsLues, SELECT_TXN_PREUVE, SELECT_CONV_PREUVE } from './facturePro/rattachement.js';
import { listeAEnvoyer, autoAllume, lignesRegistre, periodesRegistre, dansPeriode, trousNumerotation, csvRegistre, totauxRegistre, nomZip, SELECT_FACTURES_PRO } from './facturePro/registre.js';
import { useRechercheEntreprise, CarteVerifEntreprise, CarteMentionsForme } from './RechercheEntreprise.jsx';
import { comptesConnus, avecCompte } from './facturePro/comptes.js';
import { comptesProFacture } from './vintedPro.js';   // (11 nov., lot vinted-pro)
import { AccAvant, AccPendant } from './ui/Accompagne.jsx';   // (14 nov.) ce qui va se passer, et ce qui ne se passera pas
import { EnvoiConversation, useVuesLiens, phraseEtat } from './facturePro/EnvoiConversation.jsx';   // (29 nov., lot factures-acheteur)
import { MessageConvReglage, AttenteVentesVinted } from './facturePro/ReglagesConversation.jsx';   // (29 nov., lot factures-acheteur-2)
import { modeEnvoiCompte, avecModeCompte, remisesAPlusTard, ID_DEMANDES } from './facturePro/modeEnvoi.js';   // (11 déc., lot factures-pro-11dec)
import ReglageEnvoiComptes from './facturePro/ReglageEnvoiComptes.jsx';
import ReglageEmail from './facturePro/ReglageEmail.jsx';   // (14 déc., lot factures-simples) l'e-mail des factures, à lui
import { etatEnvoiFacture, boutonFactureVente, venteProuveePourFacture, champsManquantsFacture, resumeAEnvoyer, AMBRE, couvertureFactures, idPieceVente, moisParis, filtrerPieces, FILTRES_FACTURES, traceEnvoi, dateHeureEnvoi, rangEnvoi } from './facturePro/envoiAcheteur.js';

// (11 déc., budget-stable) La fiche de facturation partagée (lecture, état, régime de TVA) vit dans ./facturePro/fiche.js :
// Ma journée lit le régime sans charger ce fichier. Même code, même état (une seule lecture en vol).
import { ID_CFG, VIDE, poserCfg, cfgFiche, ecouterCfg, oublierCfg, lireCfgPartagee, migrerAncienne, regimeTvaFiche } from './facturePro/fiche.js';
export { regimeTvaFiche };
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais
import { Rangee, Vignette, Plaque, Pastille, Pourquoi, BoutonIcone, Glyphe } from './natif/index.js';   // (30 nov., lot facture-acheteur-pro-bouton) les rangées natives de « À envoyer »
import { lazySur } from './chargementSur.js';
import { relireFactures, useFactures, factures_perimees, etatFacturePro, FACTURES_FRAICHES_MS } from './facturePro/donnees.js';   // (24 déc., vitesse) réexportés plus bas
export { relireFactures, etatFacturePro, FACTURES_FRAICHES_MS };
// (9 déc., maquette v4 15) La page Factures du téléphone, À LA DEMANDE : ce fichier est sur le chemin de Ventes (le bouton « Facture »
// d'une vente), la page d'Argent n'y entre pas (budget de vitesse de Ventes).
const FacturesV4 = lazySur(() => import('./natif/ecrans/ArgentV4.jsx').then((m) => ({ default: m.FacturesV4 })));

export function useFicheFacturation(deps) {
  const [cfg, setCfg] = React.useState(cfgFiche());
  React.useEffect(() => {
    ecouterCfg(setCfg);
    if (cfgFiche() === undefined || cfgFiche() === null) lireCfgPartagee(deps).then((d) => poserCfg(d === null ? null : { ...VIDE, ...migrerAncienne(d) })).catch(() => poserCfg(null));
    return () => { oublierCfg(setCfg); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return cfg;
}

// ── L'état de l'envoi (serveur) : une lecture partagée, relue sur demande ────
// Trois états : undefined en cours · null pas su · l'objet du serveur.
const _ecoutesEtat = new Set(); let _etat; let _etatEnCours = null;
// (11 nov., lot DJ1) Écrire quelques champs de la fiche HORS de « Ma facture » (le choix
// d'un compte professionnel, sur une vente) : relue juste avant, fusionnée ; une lecture
// ratée n'écrit RIEN. `patch` : un objet, ou une fonction (fiche fraîche) → objet.
export async function ecrireChampsFiche(deps, patch) {
  try {
    const frais = await deps.lireReglage(ID_CFG);
    if (frais === null || frais === undefined) return false;
    const p = typeof patch === 'function' ? patch(frais || {}) : patch;
    const fusion = { ...(frais || {}), ...(p || {}) };
    const ok = await deps.ecrireReglage(ID_CFG, fusion, frais || {});
    if (ok) poserCfg({ ...VIDE, ...migrerAncienne(fusion) });
    return !!ok;
  } catch (_) { return false; }
}

// (11 déc., lot factures-pro-11dec) L'adresse de réception de chaque compte Pro (`vrm_facture_adresses`, écrit par le serveur
// sur un e-mail de vente authentique). undefined en cours · null pas su · objet.
export function useAdressesFacture(deps) {
  const [a, setA] = React.useState(undefined);
  React.useEffect(() => { let m = false; Promise.resolve(deps.lireReglage('vrm_facture_adresses')).then((x) => { if (!m) setA(x === undefined ? null : x); }).catch(() => { if (!m) setA(null); }); return () => { m = true; }; }, [deps]);
  return a;
}
// Le registre « déjà demandé » du pop-up (src/facturePro/DemandeFactures.jsx) : ce qui a été remis « à plus tard ».
export function useDemandesFacture(deps) {
  const [a, setA] = React.useState(undefined);
  React.useEffect(() => { let m = false; Promise.resolve(deps.lireReglage(ID_DEMANDES)).then((x) => { if (!m) setA(x === undefined ? null : x); }).catch(() => { if (!m) setA(null); }); return () => { m = true; }; }, [deps]);
  return a;
}
export function relireEtatEnvoi(deps) {
  if (_etatEnCours) return _etatEnCours;
  _etatEnCours = route(deps).then((r) => { _etat = r.code === 200 ? r.j : null; _etatEnCours = null; _ecoutesEtat.forEach((f) => { try { f(_etat); } catch (_) {} }); return _etat; });
  return _etatEnCours;
}
function useEtatEnvoi(deps) {
  const [e, setE] = React.useState(_etat);
  React.useEffect(() => { _ecoutesEtat.add(setE); if (_etat === undefined || _etat === null) relireEtatEnvoi(deps); return () => { _ecoutesEtat.delete(setE); }; }, [deps]);
  return e;
}
// (12 nov.) Pourquoi l'envoi par VRM n'est pas possible ('' = possible) — la même règle que la
// route (api/_lib/facture-pro.js : serveur d'envoi configuré, e-mail du vendeur, plafond du jour).
function vrmIndisponible(cfg, etat) {
  if (!etat || !etat.vrm || !etat.vrm.pret) return 'L’envoi par VRM n’est pas encore ouvert.';
  if (!emailValide(cfg && cfg.email)) return 'Pour l’envoi par VRM, ajoute ton e-mail dans « Ma facture ».';
  if (Number.isInteger(etat.vrm.aujourdhui) && etat.vrm.aujourdhui >= etat.vrm.plafond) return 'L’envoi par VRM a atteint son plafond du jour.';
  return '';
}
// Ce qui manque pour qu'une facture PARTE (pas pour qu'elle existe) : null = possible.
// Rend { geste, champ, texte } — le bouton dit le geste et y mène.
function bloqueEnvoi(cfg, etat) {
  if (!cfg || etat === undefined) return { geste: 'Lecture…', champ: null, texte: '' };
  if (etat === null) return { geste: 'Réessayer', champ: null, texte: "L'état de l'envoi n'a pas pu être lu (la base n'a pas répondu)." };
  if (cfg.envoiPar === 'boite') {
    // (12 nov., Julien, capture : la phrase disait « laisse VRM envoyer » sans bouton pour le
    // faire.) Boîte pas connectée : si l'envoi par VRM est possible, `vrm: true` ⇒ la feuille
    // offre « Envoyer avec VRM » pour CETTE facture (son clic ; le réglage reste « ma boîte ») ;
    // sinon la phrase dit pourquoi VRM ne peut pas, et seuls les deux autres gestes restent.
    if (!etat.boite || etat.boite.etat !== 'posee') {
      const pasVrm = vrmIndisponible(cfg, etat);
      return { geste: 'Connecter ma boîte', champ: 'boite', vrm: !pasVrm, texte: pasVrm ? `Ta boîte n’est pas connectée. ${pasVrm}` : 'Ta boîte n’est pas connectée : VRM peut l’envoyer à ta place.' };
    }
    return null;
  }
  if (!emailValide(cfg.email)) return { geste: 'Ajouter mon e-mail', champ: 'email', texte: "VRM met ton adresse e-mail en copie et en « répondre à » : ajoute-la dans « Ma facture »." };
  if (!etat.vrm || !etat.vrm.pret) return { geste: 'Envoyer depuis ma boîte', champ: 'boite', texte: "L'envoi par VRM n'est pas encore ouvert. Tu peux envoyer depuis ta propre boîte, ou partager le PDF." };
  if (Number.isInteger(etat.vrm.aujourdhui) && etat.vrm.aujourdhui >= etat.vrm.plafond) return { geste: 'Plafond du jour atteint', champ: null, texte: `${etat.vrm.plafond} factures envoyées par VRM aujourd'hui : c'est le plafond. Réessaie demain, ou partage le PDF.` };
  return null;
}

// ── L'APERÇU (le même instantané que le PDF) ────────────────────────────────
// La facture d'EXEMPLE de « Ma facture » : un acheteur et un article inventés.
const EXEMPLE = { acheteur: { nom: 'Camille Exemple', adresse: '8 rue des Exemples\n75011 Paris', email: 'camille@exemple.fr' }, designation: 'Nike Air Max 90 — taille 42 (exemple)', centimes: 12950, venteLe: new Date(Date.now() - 2 * 86400000).toISOString(), reference: '0000000000', plateforme: 'Vinted' };
const L = (x, k) => (estTrou(x) ? <span key={k} className="vrm-fp-a-trou" data-fp-trou={x.trou}>{x.t}</span> : <span key={k}>{x}</span>);
export function ApercuFacture({ contenu, provisoire = false, numeroLibelle = '', sensible = false }) {
  if (!contenu) return null;
  const c = contenu; const T = c.totaux; const marge = c.regime === 'marge';
  const S = sensible ? { className: 'vrm-sensible', 'data-stream-type': 'acheteur' } : {};
  const trous = [c.vendeur.nom, ...c.vendeur.adresse, ...c.vendeur.legal, ...c.mentions, c.numeroTrou].filter(estTrou).length;
  // (10 nov., lot T ; 1er déc. : cinq langues) Facture traduite : les mêmes libellés « français / traduction » que le PDF.
  const lg = langueDe(c); const en = lg !== 'fr'; const B = (fr) => biL(fr, lg); const tc = tradDe(c);
  // En-tête de colonne bilingue : le français, puis la traduction dessous (comme le PDF).
  const BH = (fr) => (en && trad(fr, lg) ? <>{fr}<br/><span className="vrm-fp-a-en">{trad(fr, lg)}</span></> : fr);
  return (
    <div className="vrm-fp-apercu" data-fp-apercu={c.numero} data-fp-trous={trous} data-fp-langue={en ? `fr-${lg}` : 'fr'} data-fp-dessin="carre">
      {/* (14 déc. — Julien : « beaucoup plus carré, beaucoup plus simple ») Le même dessin que le PDF : noir sur blanc, une
          police, une grille — titre et n° à gauche, les dates en tableau à droite ; vendeur | client ; le tableau entre deux
          filets ; « PAYÉE » dans un cadre droit ; toutes les mentions. Plus de bandeau, d'initiales ni de cases colorées. */}
      <div className="vrm-fp-a-tete">
        <div className="vrm-fp-a-titre">
          {c.logo ? <img src={c.logo} alt="" className="vrm-fp-a-logo"/> : null}
          <b>{B(c.type === 'avoir' ? 'AVOIR' : 'FACTURE')}</b>
          <span className="vrm-fp-a-num" data-fp-a-numero="">{c.numeroTrou ? L(c.numeroTrou, 'n') : provisoire ? (numeroLibelle || 'N° donné à l’émission') : `N° ${c.numero}`}</span>
          {c.origine ? <span>{B('Annule la facture')} {c.origine}</span> : null}
        </div>
        <dl className="vrm-fp-a-dates">
          <div><dt>{BH("Date d'émission")}</dt><dd>{c.emiseJour}</dd></div>
          <div><dt>{BH('Date de la vente')}</dt><dd>{c.venteJour}</dd></div>
          {c.reference ? <div><dt>{BH('Référence')}</dt><dd>{c.reference}</dd></div> : null}
          <div><dt>{BH('Nature')}</dt><dd>{en && trad(c.nature, lg) ? `${c.nature} / ${trad(c.nature, lg)}` : c.nature}</dd></div>
        </dl>
      </div>
      <div className="vrm-fp-a-parties">
        <div data-fp-a-vendeur=""><small>{B('VENDEUR')}</small><b>{estTrou(c.vendeur.nom) ? L(c.vendeur.nom, 'nom') : c.vendeur.nom}</b>{[...c.vendeur.adresse, ...c.vendeur.legal, c.vendeur.email, c.vendeur.telephone].filter((x) => estTrou(x) || x).map((l, i) => L(l, i))}</div>
        <div data-fp-a-acheteur="" {...S}><small>{B(c.type === 'avoir' ? 'CLIENT' : 'FACTURÉ À')}</small><b>{c.acheteur.nom}</b>{[...c.acheteur.adresse, c.acheteur.email].filter(Boolean).map((l, i) => <span key={i}>{l}</span>)}</div>
      </div>
      {/* (12 nov.) Largeurs posées par la facture elle-même : Qté, Prix, Total en largeur fixe,
          « Désignation » prend le reste — jamais une lettre par ligne, quel que soit l'écran. */}
      <table className="vrm-fp-a-table"><colgroup><col/><col className="vrm-fp-a-col-qte"/><col className="vrm-fp-a-col-prix"/><col className="vrm-fp-a-col-prix"/></colgroup>
        <thead><tr><th>{BH('Désignation')}</th><th>{BH('Qté')}</th><th>{BH(marge ? 'Prix unitaire' : 'Prix unit. HT')}</th><th>{BH(marge ? 'Total' : 'Total HT')}</th></tr></thead>
        <tbody>{c.lignes.map((l, i) => <tr key={i}><td><b className="vrm-fp-a-des">{l.designation}</b>{l.details ? <span className="vrm-fp-a-details" data-fp-a-details="">{morceauxDetails(l.details, lg).map((m) => `${m.t ? `${m.fr} / ${m.t}` : m.fr} : ${m.vt && m.vt !== m.v ? `${m.v} / ${m.vt}` : m.v}`).join(' · ')}</span> : null}</td><td>{l.quantite}</td><td>{euros(l.unite)}</td><td>{euros(l.total)}</td></tr>)}</tbody></table>
      <div className="vrm-fp-a-bas">{c.type !== 'avoir' ? <span className="vrm-fp-a-tampon">{B('PAYÉE')}</span> : <span/>}
      <dl className="vrm-fp-a-totaux">
        {c.regime === 'normal' ? <><div><dt>{B('Total HT')}</dt><dd>{euros(T.ht)}</dd></div><div><dt>{B('TVA')} {String(c.taux).replace('.', ',')}&nbsp;%</dt><dd>{euros(T.tva)}</dd></div><div className="is-fort"><dt>{B('Total TTC')}</dt><dd>{euros(T.ttc)}</dd></div></>
          : c.regime === 'franchise' ? <><div><dt>{B('Total HT')}</dt><dd>{euros(T.ht)}</dd></div><div><dt>{B('TVA')}</dt><dd>{B('non applicable')}</dd></div><div className="is-fort"><dt>{B(c.type === 'avoir' ? 'Montant à rembourser' : 'Net à payer')}</dt><dd>{euros(T.ttc)}</dd></div></>
          : <div className="is-fort"><dt>{B(c.type === 'avoir' ? 'Montant à rembourser' : 'Total à payer')}</dt><dd>{euros(T.ttc)}</dd></div>}
      </dl></div>
      <div className="vrm-fp-a-mentions">
        <p className="vrm-fp-a-paye">{c.paiement}</p>
        {en ? <p data-fp-a-paye-en="">{paiementDe(c)}</p> : null}
        {c.mentions.map((m, i) => (estTrou(m) ? <p key={i} className="vrm-fp-a-mention">{L(m, 'm')}</p> : <p key={i} className="vrm-fp-a-mention">{m}{tc && tc.mentions && tc.mentions[i] ? <><br/><span data-fp-a-mention-en="">{tc.mentions[i]}</span></> : null}</p>))}
        {c.note ? <p className="vrm-fp-a-note">{c.note}</p> : null}
      </div>
      <p className="vrm-fp-a-pied">{[estTrou(c.vendeur.nom) ? '' : c.vendeur.nom, ...c.vendeur.legal.filter((x) => !estTrou(x))].filter(Boolean).join(' · ')}</p>
    </div>
  );
}

// ── (12 nov.) L'aperçu en MINIATURE, dans une feuille ─────────────────────────
// Julien, captures iPhone : la facture dessinée à la largeur de la feuille (358 px)
// coupait « FACTUR… », écrasait « Désignation » à une lettre par ligne et faisait
// défiler la page de côté. Ici, comme la première page d'un PDF : la facture est
// rendue à SA largeur (`LARGEUR_PAGE_FP`), puis réduite (transform) pour tenir dans
// la place qu'elle a — jamais agrandie. Un toucher l'ouvre en grand (`ouvrir`).
export const LARGEUR_PAGE_FP = 520;
export function MiniatureFacture({ children, ouvrir, libelle = 'Voir la facture en grand' }) {
  const boite = React.useRef(null); const page = React.useRef(null);
  const [m, setM] = React.useState({ k: 1, h: null });
  React.useLayoutEffect(() => {
    const b = boite.current, p = page.current; if (!b || !p) return undefined;
    const mesurer = () => {
      const w = b.clientWidth; if (!w) return;
      const k = w >= LARGEUR_PAGE_FP ? 1 : w / LARGEUR_PAGE_FP;
      const h = k < 1 ? Math.ceil(p.offsetHeight * k) : null;
      setM((x) => (Math.abs(x.k - k) < 0.001 && x.h === h ? x : { k, h }));
    };
    mesurer();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(mesurer); ro.observe(b); ro.observe(p);
    return () => ro.disconnect();
  }, []);
  const reduit = m.k < 1;
  const toucher = (e) => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (ouvrir) ouvrir(); };
  return (
    <div ref={boite} className="vrm-fp-miniature" data-fp-miniature="" data-fp-echelle={m.k.toFixed(3)} role="button" tabIndex={0} aria-label={libelle}
      onClick={toucher} onKeyDown={toucher} style={reduit && m.h ? { height: m.h } : undefined}>
      <div ref={page} className="vrm-fp-miniature-page" style={reduit ? { width: LARGEUR_PAGE_FP, transform: `scale(${m.k})` } : undefined}>{children}</div>
      <span className="vrm-fp-miniature-loupe" aria-hidden="true">Agrandir</span>
    </div>
  );
}

// En grand, une facture PAS encore émise dit qu'elle est un aperçu (son numéro n'est donné
// qu'à l'émission) : le PDF ouvert ne passe jamais pour la facture définitive.
export const apercuEnGrand = (c) => ({ ...c, numero: `${c.numero} (aperçu)` });

// ── Le logo : réduit dans le navigateur avant d'être rangé ──────────────────
async function reduireLogo(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const k = Math.min(1, 600 / img.naturalWidth, 240 / img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * k)); const h = Math.max(1, Math.round(img.naturalHeight * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    let d = cv.toDataURL('image/png');
    if (d.length > LOGO_MAX) {                         // trop lourd : JPEG sur fond blanc
      const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h;
      const g2 = cv2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, w, h); g2.drawImage(img, 0, 0, w, h);
      d = cv2.toDataURL('image/jpeg', 0.85);
    }
    return d.length <= LOGO_MAX ? d : null;
  } catch (_) { return null; } finally { URL.revokeObjectURL(url); }
}

// ── Ouvrir / partager un PDF ────────────────────────────────────────────────
async function ouvrirPdf(contenu, deps, { partager = false } = {}) {
  const { pdfFacture } = await import('./facturePro/pdf.js');
  const octets = await pdfFacture(contenu);
  const nom = nomFichier(contenu);
  const blob = new Blob([octets], { type: 'application/pdf' });
  if (partager) {
    try {
      const f = new File([blob], nom, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nom }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return true; }
  }
  const url = URL.createObjectURL(blob);
  if (deps.ouvrirPdfOnglet && deps.ouvrirPdfOnglet(url, nom, `${contenu.type === 'avoir' ? 'Avoir' : 'Facture'} ${contenu.numero}`)) return true;
  const a = document.createElement('a'); a.href = url; a.download = nom; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

// (11 nov., réseau instable) Les champs de « Ma facture » pas encore acceptés par la base.
const CLE_ATTENTE_FP = 'vrm_fp_attente';
const lireAttenteFp = () => { try { const o = JSON.parse(localStorage.getItem(CLE_ATTENTE_FP) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } };
const poserAttenteFp = (o) => { try { if (Object.keys(o).length) localStorage.setItem(CLE_ATTENTE_FP, JSON.stringify(o)); else localStorage.removeItem(CLE_ATTENTE_FP); return true; } catch (_) { return false; } };

// ── Appeler la route du serveur ─────────────────────────────────────────────
async function route(deps, corps) {
  try {
    // (11 nov., réseau instable) Bornée : un bouton « Émettre » ne reste jamais
    // occupé sur une réponse qui ne vient pas (src/reseauBorne.js). Le serveur
    // rend la MÊME facture au rejeu (`deja`) : réessayer ne fait jamais un double.
    const r = await fetchBorne(fetch, '/api/compte?mode=facture-pro', corps ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...deps.enTeteSession() }, body: JSON.stringify(corps) } : { headers: deps.enTeteSession() }, DELAI_ROUTE_MS);
    const j = await r.json().catch(() => null);
    return { code: r.status, j: j || {} };
  } catch (e) { return { code: 0, j: { message: typeof navigator !== 'undefined' && navigator.onLine === false && !(e && e.name === NOM_DELAI) ? "Pas de réseau : rien n'a été fait." : "La réponse n'est pas arrivée (réseau trop faible). Réessaie : si elle était partie, tu retrouveras la même facture, jamais une deuxième." } }; }
}
// (6 nov.) L'état de la boîte d'envoi ne vaut que LU : un 200 qui ne porte pas
// `boite` (page HTML servie à la place de la route, réponse d'une autre version
// du serveur, corps illisible) est « pas su » (`null`), jamais un objet vide —
// l'écran Facturation Pro tombait sur le garde-fou (`b.etat` sur undefined).
const boiteLue = (r) => (r && r.code === 200 && r.j && r.j.boite && typeof r.j.boite === 'object' && typeof r.j.boite.etat === 'string' ? r.j.boite : null);

// La feuille : `SheetShell` (portail, fond opaque, poignée, croix, FermeAuRetour).
// (1er janv. 2027) Au-dessus de la FICHE (couche 19000) et sous les confirmations (20000) : depuis la fiche d'une vente, au téléphone, la feuille
// s'ouvrait DERRIÈRE elle — « Envoyer la facture » ne faisait rien de visible.
const Z_FEUILLE_FACTURE = 19900;
function Feuille({ titre, fermer, children, deps, large = false, data }) {
  return <SheetShell onClose={fermer} titre={titre} maxWidth={large ? 760 : 560} z={Z_FEUILLE_FACTURE} FermeAuRetour={deps.FermeAuRetour} className="vrm-fp-fs" {...(data || {})}>
    <div className="vrm-fp-feuille-corps">{children}</div>
  </SheetShell>;
}

// ════════════════════════════════════════════════════════════════════════════
//  « MA FACTURE » : ton entreprise, ta facture, ton envoi — et l'aperçu en direct
// ════════════════════════════════════════════════════════════════════════════
export function FicheFacturation({ deps, focus = null, surPrete = null }) {
  const lu = useFicheFacturation(deps);
  const etat = useEtatEnvoi(deps);
  // (11 nov., lot vinted-pro) Combien de comptes Vinted sont Pro — LU (profil ou e-mail Vinted Pro), jamais deviné.
  const dFact = useFactures(deps);
  const nVintedPro = dFact && dFact.comptesPro ? [...dFact.comptesPro.values()].filter((v) => v === true).length : null;
  const [cfg, setCfg] = React.useState(null);
  const [statut, setStatut] = React.useState('');
  const minuteur = React.useRef(null);
  React.useEffect(() => { if (lu && !cfg) setCfg(lu); }, [lu, cfg]);

  const apercuRef = React.useRef(null);

  // Écrire : on RELIT la ligne juste avant (une autre carte — « Ton entreprise »
  // de Comptabilité — écrit la même), on fusionne nos champs, on écrit ; une
  // lecture ratée n'écrit RIEN.
  // (11 nov., réseau instable) Les champs pas encore acceptés par la base sont
  // GARDÉS sur l'appareil (`vrm_fp_attente`, effacé à la déconnexion comme tout
  // `vrm_*`) et renvoyés tout seuls (5 s, 15 s, 1 min, puis 2 min ; au retour du
  // réseau ; à la réouverture de la fiche) — jamais un « réessaie » qui perd ce
  // qu'il a tapé si la fiche se ferme. Un champ retapé pendant l'envoi reste en
  // attente (il n'est retiré que s'il vaut encore ce qui est parti).
  const reprise = React.useRef({ n: 0, t: null, enVol: false });
  const envoyer = React.useCallback(async () => {
    const rp = reprise.current;
    if (rp.enVol) return; if (rp.t) { clearTimeout(rp.t); rp.t = null; }
    const att = lireAttenteFp(); if (!Object.keys(att).length) return;
    rp.enVol = true;
    let ok = false;
    try {
      const frais = await deps.lireReglage(ID_CFG);
      if (frais !== null) {
        const fusion = { ...frais, ...att };
        ok = await deps.ecrireReglage(ID_CFG, fusion, frais);   // (16 nov.) seul `att` est posé, par comparer-et-échanger
        if (ok) {
          const reste = lireAttenteFp();
          for (const k of Object.keys(att)) if (JSON.stringify(reste[k]) === JSON.stringify(att[k])) delete reste[k];
          poserAttenteFp(reste);
          poserCfg({ ...VIDE, ...migrerAncienne({ ...fusion, ...reste }) });
        }
      }
    } finally { rp.enVol = false; }
    if (ok && !Object.keys(lireAttenteFp()).length) { rp.n = 0; setStatut('✓ enregistré'); return; }
    if (ok) { rp.n = 0; rp.t = setTimeout(envoyer, 300); return; }
    setStatut('⏳ pas encore enregistré · réessai automatique (gardé sur cet appareil)');
    const d = [5000, 15000, 60000][rp.n] || 120000; rp.n++;
    rp.t = setTimeout(envoyer, d);
  }, [deps]);
  React.useEffect(() => {
    const f = () => { reprise.current.n = 0; envoyer(); };
    window.addEventListener('online', f);
    return () => { window.removeEventListener('online', f); if (reprise.current.t) clearTimeout(reprise.current.t); };
  }, [envoyer]);
  // À l'ouverture : ce qui attendait est remis dans la fiche, puis renvoyé.
  React.useEffect(() => { if (!lu) return; const att = lireAttenteFp(); if (Object.keys(att).length) { setCfg((c) => ({ ...(c || lu), ...att })); setStatut('⏳ pas encore enregistré · réessai automatique (gardé sur cet appareil)'); envoyer(); } }, [!!lu]);
  const ecrire = (next, champs) => {
    setCfg(next); setStatut('enregistrement…');
    const att = lireAttenteFp(); for (const k of champs) att[k] = next[k];
    if (!poserAttenteFp(att)) { setStatut("⚠ pas enregistré — cet appareil refuse de le garder, réessaie"); return; }
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => { reprise.current.n = 0; envoyer(); }, 600);
  };
  const upd = (k, v) => ecrire({ ...cfg, [k]: v }, [k]);
  const updPlusieurs = (o) => ecrire({ ...cfg, ...o }, Object.keys(o));

  // (9 nov., soir) Le SIRET fait chercher l'entreprise au registre public (SIREN EXACT) ;
  // ce qui est trouvé est PROPOSÉ dans « Vérifie ces informations » : rien n'est écrit
  // sans son « C'est bon », un champ qu'il a rempli n'est jamais écrasé sans son accord
  // (src/RechercheEntreprise.jsx, la même règle que « Ma configuration »). Avant, le nom
  // et l'adresse se posaient seuls dans les champs vides.
  const recherche = useRechercheEntreprise(deps.chercherEntreprise, cfg ? (cfg.siret || '') : null);
  // (11 nov., lot DJ1) « Pareil lorsqu'on choisit le statut » : la forme choisie montre ses mentions.
  const [formeVue, setFormeVue] = React.useState('');
  const allerAuChamp = (k) => { const el = document.querySelector(`[data-fp-champ="${k}"] input, [data-fp-champ="${k}"] select`); if (el) { try { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center' }); } catch (_) {} } };

  React.useEffect(() => { if (focus && cfg) { const el = document.querySelector(`[data-fp-champ="${focus}"] input, [data-fp-champ="${focus}"] select, [data-fp-champ="${focus}"] button`); if (el) { try { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center' }); } catch (_) {} } } }, [focus, !!cfg]);

  if (lu === undefined || (lu && !cfg)) return <div className="vrm-fp-carte" data-fp-fiche="charge">Lecture de ta fiche…</div>;
  if (lu === null) return <div className="vrm-fp-carte" data-fp-fiche="passu"><b>Ma facture</b><p className="vrm-fp-muet">Fiche pas lue : rien n'est perdu, rien n'est écrit par-dessus. Rouvre plus tard.</p></div>;

  // (22 déc., international-22dec) Hors de France : LA même fiche (`vrm_pro_facture`, une seule source), les numéros de SON
  // pays à la place du SIRET, les mentions de facture du pays ; la facture elle-même reste française (src/pays.js).
  const paysFiche = (() => { try { return deps && typeof deps.pays === 'function' ? deps.pays() : 'FR'; } catch (_) { return 'FR'; } })();
  if (horsFrance(paysFiche)) return <FicheEntreprisePays pays={paysFiche} cfg={cfg} upd={upd}/>;
  const manque = manquantsVendeur(cfg);
  const champManque = new Set(manque.map((m) => m.champ));
  // Le prochain n° : celui du COMPTEUR du serveur (jamais deviné) ; pas su ⇒ « 0001 » d'exemple, dit tel.
  const prochainN = etat && Number.isInteger(etat.prochain) ? etat.prochain : null;
  const numeroExemple = numeroFacture(cfg.prefixe, anneeParis(Date.now()), prochainN || 1);
  let apercu = null;
  // (11 nov., lot DJ2) L'article d'exemple suit ce qu'il vend (une basket seulement pour Sneakers).
  let exemple = EXEMPLE;
  try { if (deps && typeof deps.vendActuel === 'function' && deps.vendActuel() !== 'sneakers' && typeof deps.exemples === 'function') exemple = { ...EXEMPLE, designation: deps.exemples().annonce.titre + ' (exemple)' }; } catch (_) { exemple = EXEMPLE; }
  try { apercu = contenuApercu(cfg, exemple, { numero: numeroExemple, emiseLe: Date.now() }).contenu; } catch (_) { apercu = null; }
  const mentionsKo = apercu ? new Set(mentionsManquantes(apercu)) : new Set();
  // (11 nov., lot tva-marge) En TVA sur marge, une facture qui montrerait de la TVA n'est jamais faite : la raison est DITE ici
  // (sinon l'aperçu disparaîtrait sans un mot) — p. ex. « TTC » écrit dans la note.
  const refusTva = cfg.tva_regime === 'marge' ? refusMarge(cfg, exemple) : '';
  const societe = estSociete(cfg.forme);
  const champ = ({ k, label, aide, type = 'text', placeholder, mode, auto, large: lg = false, majuscules = false }) => (
    <label key={k} className={`vrm-fp-champ${lg ? ' is-large' : ''}`} data-fp-champ={k} data-fp-manque={champManque.has(k) ? '1' : undefined}>
      <span>{label}</span>
      <input type={type} value={cfg[k] || ''} placeholder={placeholder} inputMode={mode} autoComplete={auto || 'off'} onChange={(e) => upd(k, majuscules ? e.target.value.toUpperCase() : e.target.value)}/>
      {aide ? <small>{aide}</small> : null}
    </label>
  );
  return (
    <div className="vrm-fp-ma-facture" data-fp-fiche={manque.length ? 'incomplete' : 'prete'}>
      <div className="vrm-fp-fiche">
        <div className={`vrm-fp-etat${manque.length ? ' is-manque' : ''}`} data-fp-etat={manque.length ? manque.length : 0} role="status">
          {manque.length
            ? <><b>{manque.length === 1 ? 'Il manque une information' : `Il manque ${manque.length} informations`} pour faire une facture conforme</b><span>{manque.map((m) => m.l).join(' · ')}</span></>
            : <><b>Ta fiche est complète</b><span>Chaque vente prouvée d'un compte Pro peut recevoir sa facture.</span></>}
          {refusTva ? <span data-fp-refus-tva="">{refusTva}</span> : null}
          <div className="vrm-fp-voir-apercu"><BoutonBase variante="secondaire"  data-fp-voir-apercu="" onClick={() => { try { apercuRef.current && apercuRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {} }}>Voir l'aperçu</BoutonBase></div>
        </div>

        <section className="vrm-fp-section">
          <h3>Ton entreprise</h3>
          {/* (11 nov., lot DJ1) La recherche part à la VALIDATION : Entrée, sortie du champ, ou « Rechercher ». */}
          <label className="vrm-fp-champ" data-fp-champ="siret" data-fp-manque={champManque.has('siret') ? '1' : undefined}>
            <span>SIRET</span>
            <input type="text" value={cfg.siret || ''} placeholder={tr('td.14Chiffres')} inputMode="numeric" autoComplete="off" enterKeyHint="search" data-fp-siret=""
              onChange={(e) => upd('siret', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); recherche.lancer(); } }}
              onBlur={() => recherche.lancerUneFois()}/>
            <small>Sur ton avis de situation INSEE. Valide : VRM cherche ton entreprise.</small>
          </label>
          <CarteVerifEntreprise recherche={recherche} actuel={cfg} onModifier={allerAuChamp} onEcrire={(patch) => { updPlusieurs(patch); return true; }} data={{ 'data-fp-registre': '' }}/>
          <div className="vrm-fp-champ" data-fp-champ="forme" data-fp-manque={champManque.has('forme') ? '1' : undefined}>
            <span>Forme de l'entreprise</span>
            <select value={cfg.forme || ''} onChange={(e) => { upd('forme', e.target.value); setFormeVue(e.target.value); }} aria-label={tr('td.formeEntreprise')}>
              <option value="">Choisir…</option>
              {FORMES.map((f) => <option key={f.v} value={f.v}>{f.l}</option>)}
            </select>
          </div>
          {formeVue && formeVue === cfg.forme ? <CarteMentionsForme forme={cfg.forme} cfg={cfg} onModifier={allerAuChamp} onEcrire={(patch) => updPlusieurs(patch)} fermer={() => setFormeVue('')}/> : null}
          {champ({ k: 'nom', label: cfg.forme === 'EI' || !cfg.forme ? 'Nom et prénom (ou nom commercial)' : 'Raison sociale', auto: 'organization', aide: cfg.forme === 'EI' ? '« EI » est ajouté après ton nom sur la facture (obligatoire).' : null })}
          {champ({ k: 'adresse', label: 'Adresse', auto: 'street-address', large: true })}
          <div className="vrm-fp-rangee">
            {champ({ k: 'codePostal', label: 'Code postal', mode: 'numeric', auto: 'postal-code' })}
            {champ({ k: 'ville', label: 'Ville', auto: 'address-level2' })}
          </div>
          {societe ? <div className="vrm-fp-rangee">
            {champ({ k: 'rcs', label: 'Immatriculation (RCS ou RM)', placeholder: 'RCS Rennes' })}
            {champ({ k: 'capital', label: 'Capital social (€)', mode: 'decimal', placeholder: '1 000' })}
          </div> : champ({ k: 'rcs', label: 'Immatriculation RCS ou RM (le cas échéant)', placeholder: 'RCS Rennes ou RM 35', aide: 'Si tu es inscrit au registre du commerce (RCS) ou au répertoire des métiers (RM).' })}
          {champ({ k: 'email', label: 'Ton e-mail (sur la facture, en copie et pour les réponses)', type: 'email', auto: 'email', mode: 'email', large: true })}
          {champ({ k: 'telephone', label: 'Téléphone (facultatif)', type: 'tel', auto: 'tel', mode: 'tel' })}
        </section>

        <section className="vrm-fp-section" data-fp-champ="tva_regime" data-fp-manque={champManque.has('tva_regime') ? '1' : undefined}>
          <h3>TVA</h3>
          <div className="vrm-fp-choix" role="radiogroup" aria-label={tr('td.regimeTva')}>
            {REGIMES_TVA.map((r) => (
              <button key={r.v} type="button" role="radio" aria-checked={cfg.tva_regime === r.v} data-fp-regime={r.v} onClick={() => upd('tva_regime', r.v)}>
                <b>{r.l}</b><span>{r.d}</span>
              </button>
            ))}
          </div>
          {!cfg.tva_regime ? <p className="vrm-fp-muet">Micro sous le seuil de TVA : en général « Franchise ». Un doute ? Ton comptable.</p> : null}
          {cfg.tva_regime === 'normal' ? <div className="vrm-fp-champ" data-fp-champ="tva_taux" data-fp-manque={champManque.has('tva_taux') ? '1' : undefined}>
            <span>Taux de TVA</span>
            <select value={cfg.tva_taux || ''} onChange={(e) => upd('tva_taux', Number(e.target.value))} aria-label={tr('ebay.param.tva')}>
              <option value="">Choisir…</option>{TAUX_TVA.map((t) => <option key={t} value={t}>{String(t).replace('.', ',')}&nbsp;%</option>)}
            </select></div> : null}
          {cfg.tva_regime === 'normal' || cfg.tva_regime === 'marge' ? champ({ k: 'tva', label: 'N° de TVA intracommunautaire', placeholder: 'FR12345678901', majuscules: true }) : null}
        </section>

        {/* (11 nov., lot DJ1) « que sur compte professionnel, ou alors on demande au vendeur sur quel compte » */}
        <section className="vrm-fp-section" data-fp-comptes="">
          <h3>Sur quels comptes ?</h3>
          <p className="vrm-fp-muet" data-fp-vinted-pro={nVintedPro == null ? '' : String(nVintedPro)}>{nVintedPro ? `Vinted : ${nVintedPro} compte${nVintedPro > 1 ? 's' : ''} Pro, lu${nVintedPro > 1 ? 's' : ''} sur Vinted.` : nVintedPro === 0 ? 'Vinted : aucun compte Pro lu sur Vinted.' : 'Vinted : tes comptes Pro, ceux que Vinted dit professionnels.'}</p>
          {comptesConnus(cfg).length ? <div className="vrm-fp-comptes">
            {comptesConnus(cfg).map((c) => (
              <label key={c.cle} className="vrm-fp-compte" data-fp-compte={c.cle} data-fp-compte-oui={c.oui ? '1' : '0'}>
                <input type="checkbox" checked={c.oui} onChange={(e) => upd('comptesFacture', avecCompte(cfg, c.plateforme, c.compte, e.target.checked))}/>
                <span><b className="vrm-sensible" data-stream-type="compte">{c.compte}</b><small>{c.plateforme === 'ebay' ? 'eBay' : c.plateforme === 'vestiaire' ? 'Vestiaire' : 'Leboncoin'}</small></span>
              </label>
            ))}
          </div> : null}
          <p className="vrm-fp-muet">Leboncoin, eBay, Vestiaire : VRM te demande à la première vente de chaque compte.</p>
        </section>

        <section className="vrm-fp-section">
          <h3>Ta facture</h3>
          <div className="vrm-fp-logo" data-fp-champ="logo">
            {cfg.logo ? <img src={cfg.logo} alt={tr('td.logo')}/> : <span className="vrm-fp-logo-vide">Pas de logo (facultatif)</span>}
            <label className="vrm-b vrm-b-secondaire">
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={async (e) => {
                const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
                const d = await reduireLogo(f);
                if (!d) { deps.toast('Ce logo ne se lit pas (essaie un PNG ou un JPEG).'); return; }
                upd('logo', d);
              }}/>
              {cfg.logo ? 'Changer le logo' : 'Ajouter ton logo'}
            </label>
            {cfg.logo ? <BoutonBase variante="discret"  onClick={() => upd('logo', '')}>Retirer</BoutonBase> : null}
          </div>
          {/* (14 déc., lot factures-simples) Plus de choix de couleur : la facture est noire sur blanc (« plus carré, plus simple »). */}
          {champ({ k: 'mentionPaiement', label: 'Mentions de paiement (facultatif)', placeholder: 'Paiement reçu par Vinted.', large: true, aide: 'Ajouté après « Facture acquittée — payée le … via Vinted ».' })}
          <label className="vrm-fp-champ is-large" data-fp-champ="note"><span>Texte en bas de la facture (facultatif)</span>
            <textarea rows={2} value={cfg.note || ''} placeholder={tr('td.merciVotreAchat')} onChange={(e) => upd('note', e.target.value)}/></label>
        </section>

        <section className="vrm-fp-section" data-fp-numerotation="">
          <h3>Numérotation</h3>
          {champ({ k: 'prefixe', label: 'Début des numéros', majuscules: true, aide: 'Lettres majuscules et chiffres, 6 au plus. Ne le change plus une fois tes premières factures émises.' })}
          <p className="vrm-fp-muet" data-fp-prochain={prochainN == null ? '' : prochainN}>
            {prochainN != null
              ? <>Prochaine facture : <b className="vrm-fp-chiffre">{numeroExemple}</b>. Les numéros se suivent sans trou, un numéro donné n'est jamais réutilisé, et une facture émise ne se modifie plus (pour la corriger, VRM émet un avoir).</>
              : etat === undefined ? 'Lecture du compteur…' : "Le compteur n'a pas pu être lu : le numéro sera donné par le serveur à l'émission, à la suite des précédents."}
          </p>
        </section>

        <EnvoiFacture deps={deps} cfg={cfg} upd={upd} updPlusieurs={updPlusieurs} etat={etat}/>

        {/* (14 déc., lot factures-simples) L'e-mail des factures : SON objet, SON texte, des variables simples, l'aperçu. */}
        <ReglageEmail cfg={cfg} upd={upd} updPlusieurs={updPlusieurs} apercu={apercu && !manque.length ? apercu : null} via={cfg.envoiPar === 'boite' ? 'boite' : 'vrm'}/>
        {/* (29 nov., lot factures-acheteur-2) Le message dans la conversation (et eBay) : réglable, 5 langues ; l'envoi automatique aussi là. */}
        <MessageConvReglage deps={deps} cfg={cfg} upd={upd} updPlusieurs={updPlusieurs}/>
        {statut ? <p className="vrm-fp-statut" role="status">{statut}</p> : null}
        {surPrete && !manque.length ? <BoutonBase variante="primaire" plein  onClick={surPrete}>Revenir à la facture</BoutonBase> : null}
      </div>

      <aside className="vrm-fp-apercu-col" ref={apercuRef} data-fp-apercu-col="">
        <div className="vrm-fp-apercu-tete">
          <b>Aperçu</b>
          <span>Ce que recevront tes acheteurs (exemple inventé).</span>
        </div>
        {apercu ? <ApercuFacture contenu={apercu} provisoire numeroLibelle={prochainN != null ? `N° ${numeroExemple}` : `N° ${numeroExemple} (exemple)`}/> : <p className="vrm-fp-muet">L'aperçu n'a pas pu se dessiner.</p>}
        <details className="vrm-fp-mentions" data-fp-mentions={MENTIONS_OBLIGATOIRES.length - mentionsKo.size}>
          <summary>Mentions obligatoires : {MENTIONS_OBLIGATOIRES.length - mentionsKo.size} sur {MENTIONS_OBLIGATOIRES.length}{mentionsKo.size ? ` — ${mentionsKo.size} à compléter` : ''}</summary>
          <ul>{MENTIONS_OBLIGATOIRES.map((m) => <li key={m.cle} data-fp-mention={m.cle} data-ok={mentionsKo.has(m.cle) ? '0' : '1'}>{mentionsKo.has(m.cle) ? 'À compléter · ' : '✓ '}{m.l}</li>)}</ul>
        </details>
        {apercu && !manque.length ? <BoutonBase variante="secondaire"  data-fp-exemple-pdf="" onClick={() => ouvrirPdf(apercu, deps)}>Voir l'exemple en PDF</BoutonBase> : null}
      </aside>
    </div>
  );
}

// ── L'envoi : par VRM (défaut) ou depuis sa propre boîte ────────────────────
const AIDE_MDP = {
  gmail: 'Gmail : active la validation en deux étapes, puis crée un « mot de passe d’application » sur myaccount.google.com/apppasswords (16 lettres).',
  icloud: 'iCloud : sur account.apple.com → Connexion et sécurité → Mots de passe pour app.',
  yahoo: 'Yahoo : Sécurité du compte → Générer un mot de passe d’application.',
};
// (10 nov., lot Q) L'ENVOI AUTOMATIQUE — éteint par défaut, allumé seulement par SON geste
// (confirmé). Il pose `envoiAuto` ET `envoiAutoDepuis` ensemble : les ventes d'avant restent
// dans « À envoyer ». La pause (fiche incomplète, serveur d'envoi absent…) est dite telle que le
// serveur l'a écrite, avec le geste qui la lève.
// (11 déc., lot factures-pro-11dec) La case dit le MODE GÉNÉRAL (src/facturePro/modeEnvoi.js) : automatique par défaut (décision de
// Julien), « Me demander » seulement sur SON geste (`envoiAutoChoix: 'demander'`) ; chaque compte Pro se règle dessous.
function EnvoiAuto({ deps, cfg, updPlusieurs, etat }) {
  const on = modeEnvoiCompte(cfg, 'vinted', '').mode === 'auto';
  const dFact = useFactures(deps);
  const adresses = useAdressesFacture(deps);
  const j = etat && etat.auto;
  const basculer = async () => {
    if (on) { updPlusieurs({ envoiAuto: false, envoiAutoChoix: 'demander' }); return; }
    if (!(await deps.askConfirm({ title: 'Envoyer les factures tout seul ?', desc: "Chaque nouvelle vente Pro dont l'acheteur est prouvé reçoit sa facture, sans ton clic. Jamais à une adresse devinée, jamais une vente annulée. Les ventes d'avant restent dans « À envoyer ».", ok: 'Activer' }))) return;
    updPlusieurs({ envoiAuto: true, envoiAutoDepuis: new Date().toISOString(), envoiAutoChoix: 'auto' });
  };
  const ratees = j && Array.isArray(j.essais) ? j.essais.filter((e) => e.issue !== 'envoyee') : [];
  return (
    <div className="vrm-fp-auto" data-fp-auto={on ? 'on' : 'off'}>
      <label className="vrm-fp-case"><input type="checkbox" checked={on} onChange={basculer} data-fp-auto-case=""/> <span>Envoyer chaque nouvelle facture tout seul</span></label>
      {on ? <p className="vrm-fp-muet">{[jourParis(cfg.envoiAutoDepuis) ? `Depuis le ${jourParis(cfg.envoiAutoDepuis)}` : tr('fd.reglage.defaut'), j && j.at ? `vérifié le ${jourParis(j.at)} à ${heureParis(j.at)}` : 'pas encore passé'].join(' · ')}.</p> : null}
      {on && j && j.pause ? <p className="vrm-fp-muet is-ambre" data-fp-auto-pause={j.pause.code}>{j.pause.texte}</p> : null}
      {on ? <AttenteVentesVinted etat={etat}/> : null}
      {on && ratees.length ? <ul className="vrm-fp-journal" data-fp-auto-ratees={ratees.length}>{ratees.slice(0, 5).map((e) => <li key={e.tx} data-fp-journal-etat={e.issue} data-fp-journal-numero={e.numero || ''}><b>{e.avoir ? tr('fd.journal.avoir', { tx: String(e.tx).replace(/^av/, '') }) : `Vente ${e.tx}`}</b><span>{e.issue === 'pas-prouvee' ? 'pas envoyée' : e.issue === 'incertaine' ? 'envoi incertain' : 'pas envoyée'} · {e.numero ? tr('fd.echec.gardee', { numero: e.numero }) + ' · ' : ''}{e.raison}</span></li>)}</ul> : null}
      <ReglageEnvoiComptes cfg={cfg} d={dFact} adresses={adresses} manque={champsManquantsFacture(cfg)} ecrire={async (uid, mode) => { updPlusieurs({ envoiComptes: avecModeCompte(cfg, 'vinted', uid, mode) }); }}/>
    </div>
  );
}
function EnvoiFacture({ deps, cfg, upd, updPlusieurs, etat }) {
  const [proprio, setProprio] = React.useState(false);
  React.useEffect(() => { let m = false; if (deps.lireProprietaire) Promise.resolve(deps.lireProprietaire()).then((v) => { if (!m) setProprio(v === true); }).catch(() => {}); return () => { m = true; }; }, [deps]);
  const par = cfg.envoiPar === 'boite' ? 'boite' : 'vrm';
  const v = etat && etat.vrm;
  return (
    <section className="vrm-fp-section" data-fp-champ="envoi" data-fp-envoi-par={par}>
      <h3>Envoi à l'acheteur</h3>
      <div className="vrm-fp-choix" role="radiogroup" aria-label={tr('td.quiEnvoieFacture')}>
        <button type="button" role="radio" aria-checked={par === 'vrm'} data-fp-par="vrm" onClick={() => upd('envoiPar', 'vrm')}>
          <b>VRM l'envoie pour toi (conseillé)</b>
          <span>« {String(cfg.nom || 'Ta boutique').trim() || 'Ta boutique'} via VRM » ; réponses chez toi, copie pour toi.</span>
        </button>
        <button type="button" role="radio" aria-checked={par === 'boite'} data-fp-par="boite" onClick={() => upd('envoiPar', 'boite')}>
          <b>Depuis ma propre boîte e-mail</b>
          <span>Gmail, iCloud, Orange… L'acheteur voit ton adresse.</span>
        </button>
      </div>
      {par === 'vrm' ? (
        etat === undefined ? <p className="vrm-fp-muet">Lecture…</p>
          : etat === null ? <p className="vrm-fp-muet">L'état de l'envoi n'a pas pu être lu. Rouvre cet écran dans un moment.</p>
          : <div className="vrm-fp-vrm" data-fp-vrm={v && v.pret ? 'pret' : 'ferme'}>
            {v && v.pret
              ? <p className="vrm-fp-boite-ok"><b>Prêt</b><span>Au plus {v.plafond} factures par jour{Number.isInteger(v.aujourdhui) ? ` (${v.aujourdhui} aujourd'hui)` : ''}.</span></p>
              : <p className="vrm-fp-boite-ok"><b>L'envoi par VRM n'est pas encore ouvert</b><span>{proprio
                ? `Geste du propriétaire : poser sur Vercel ${(v && v.manque && v.manque.length ? v.manque : ['RELANCES_SMTP_HOTE', 'RELANCES_SMTP_UTILISATEUR', 'RELANCES_SMTP_MOT_DE_PASSE', 'RELANCES_EXPEDITEUR']).join(', ')} (docs/ouvrir-aux-clients.md, étape 2b), puis redéployer.`
                : "En attendant, choisis « Depuis ma propre boîte », ou partage le PDF depuis la vente."}</span></p>}
            {!emailValide(cfg.email) ? <p className="vrm-fp-muet" data-fp-manque-email="">Ajoute ton e-mail plus haut : VRM le met en copie et en « répondre à ».</p> : null}
          </div>
      ) : <BoiteEnvoi deps={deps} cfg={cfg} upd={upd}/>}
      {updPlusieurs ? <EnvoiAuto deps={deps} cfg={cfg} updPlusieurs={updPlusieurs} etat={etat}/> : null}
    </section>
  );
}
export function BoiteEnvoi({ deps, cfg, upd }) {
  const [e, setE] = React.useState(undefined);
  const [form, setForm] = React.useState({ adresse: '', motDePasse: '', fournisseur: '', hote: '', port: '465' });
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const charger = React.useCallback(async () => { const r = await relireEtatEnvoi(deps); setE(r || null); }, [deps]);
  React.useEffect(() => { charger(); }, [charger]);
  const domaine = (form.adresse.split('@')[1] || '').toLowerCase();
  const deduit = e && e.fournisseurs ? ({ 'gmail.com': 'gmail', 'googlemail.com': 'gmail', 'icloud.com': 'icloud', 'me.com': 'icloud', 'mac.com': 'icloud', 'orange.fr': 'orange', 'wanadoo.fr': 'orange', 'free.fr': 'free', 'sfr.fr': 'sfr', 'laposte.net': 'laposte', 'yahoo.fr': 'yahoo', 'yahoo.com': 'yahoo' })[domaine] || '' : '';
  const fourEff = form.fournisseur || deduit;
  const connecter = async () => {
    setOccupe('poser'); setMsg('');
    const r = await route(deps, { action: 'boite-poser', adresse: form.adresse, motDePasse: form.motDePasse, fournisseur: fourEff || undefined, hote: fourEff ? undefined : form.hote, port: fourEff ? undefined : Number(form.port) });
    setOccupe('');
    if (r.code === 200) { setForm({ ...form, motDePasse: '' }); relireEtatEnvoi(deps).then((x) => setE(x || null)); setMsg('Boîte connectée. Envoie-toi un essai pour vérifier.'); }
    else setMsg(r.j.message || "La connexion a échoué. Rien n'a été rangé.");
  };
  const essai = async () => { setOccupe('essai'); setMsg(''); const r = await route(deps, { action: 'boite-essai' }); setOccupe(''); setMsg(r.j.issue === 'envoye' ? `Essai envoyé à ${r.j.a}. Regarde ta boîte de réception.` : (r.j.message || "L'essai n'est pas parti.")); if (r.j.issue === 'envoye') charger(); };
  const retirer = async () => { if (!(await deps.askConfirm({ title: 'Déconnecter ta boîte ?', desc: "VRM ne pourra plus envoyer tes factures depuis cette boîte. Tes factures déjà émises ne changent pas.", ok: 'Déconnecter', danger: true }))) return; setOccupe('retirer'); const r = await route(deps, { action: 'boite-retirer', confirme: true }); setOccupe(''); if (r.code === 200) relireEtatEnvoi(deps).then((x) => setE(x || null)); else setMsg(r.j.message || 'Réessaie.'); };
  // (6 nov.) Une réponse 200 sans boîte lisible vaut « pas su » (jamais un écran qui tombe sur `b.etat`).
  const b = e && e.boite && typeof e.boite === 'object' && typeof e.boite.etat === 'string' ? e.boite : null;
  const passu = e === null || (e !== undefined && !b);
  return (
    <div className="vrm-fp-boite" data-fp-champ="boite" data-fp-boite={e === undefined ? 'charge' : passu ? 'passu' : b.etat}>
      {e === undefined ? <p className="vrm-fp-muet">Lecture…</p>
        : passu ? <p className="vrm-fp-muet">L'état de ta boîte d'envoi n'a pas pu être lu. Rouvre cet écran dans un moment.</p>
        : b.etat === 'posee' ? <>
          <p className="vrm-fp-boite-ok"><b>Les factures partent de {b.adresse}</b><span>L'acheteur voit ton adresse et peut te répondre.{b.essaiLe ? ` Dernier essai réussi le ${jourParis(b.essaiLe)}.` : ''}</span></p>
          <label className="vrm-fp-case"><input type="checkbox" checked={cfg.copie !== false} onChange={(ev) => upd('copie', ev.target.checked)}/> <span>M'envoyer une copie de chaque facture</span></label>
          <div className="vrm-fp-gestes">
            <BoutonBase variante="secondaire"  disabled={!!occupe} onClick={essai} data-fp-essai="">{occupe === 'essai' ? 'Envoi…' : "M'envoyer un essai"}</BoutonBase>
            <BoutonBase variante="discret"  disabled={!!occupe} onClick={retirer}>Déconnecter</BoutonBase>
          </div>
        </> : <>
          <p className="vrm-fp-muet">Ton mot de passe d'application reste chiffré, jamais remontré.</p>
          <label className="vrm-fp-champ"><span>Ton adresse e-mail</span><input type="email" inputMode="email" autoComplete="email" value={form.adresse} onChange={(ev) => setForm({ ...form, adresse: ev.target.value.trim() })}/></label>
          <label className="vrm-fp-champ"><span>Ta boîte</span>
            <select value={fourEff || 'autre'} onChange={(ev) => setForm({ ...form, fournisseur: ev.target.value === 'autre' ? '' : ev.target.value })}>
              {e.fournisseurs ? Object.entries(e.fournisseurs).map(([k, f]) => <option key={k} value={k}>{f.l}</option>) : null}
              <option value="autre">Autre (serveur à indiquer)</option>
            </select></label>
          {!fourEff ? <div className="vrm-fp-rangee">
            <label className="vrm-fp-champ"><span>Serveur d'envoi (SMTP)</span><input value={form.hote} placeholder="smtp.exemple.fr" onChange={(ev) => setForm({ ...form, hote: ev.target.value.trim() })}/></label>
            <label className="vrm-fp-champ"><span>Port</span><select value={form.port} onChange={(ev) => setForm({ ...form, port: ev.target.value })}><option value="465">465 (SSL)</option><option value="587">587 (STARTTLS)</option></select></label>
          </div> : null}
          <label className="vrm-fp-champ"><span>Mot de passe d'application</span><input type="password" autoComplete="new-password" value={form.motDePasse} onChange={(ev) => setForm({ ...form, motDePasse: ev.target.value })}/>
            <small>{AIDE_MDP[fourEff] || "Le mot de passe de ta boîte, ou un « mot de passe d'application » si ta boîte en demande un."}</small></label>
          <BoutonBase variante="primaire"  disabled={!!occupe || !emailValide(form.adresse) || !form.motDePasse} onClick={connecter} data-fp-connecter="">{occupe === 'poser' ? 'Vérification…' : 'Connecter ma boîte'}</BoutonBase>
        </>}
      {msg ? <p className="vrm-fp-statut" role="status">{msg}</p> : null}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  SUR UNE VENTE : « Envoyer la facture »
// ════════════════════════════════════════════════════════════════════════════
// Les ventes Pro (e-mails de vente Vinted Pro) et les factures, lues UNE fois
// pour tout l'écran, en scalaires (§4.4 : jamais le formulaire de retour, jamais
// l'instantané entier dans une liste).
// (24 déc., vitesse) Les données (lecture, relecture à 60 s, `useFactures`) et `etatFacturePro` vivent dans ./facturePro/donnees.js.
async function lireContenu(deps, id) {
  const r = await deps.lireTout(`id=eq.${encodeURIComponent(id)}&select=contenu:data->contenu`, { strict: true });
  return Array.isArray(r) && r[0] && r[0].contenu ? r[0].contenu : null;
}
const heureParis = (t) => { try { return ((globalThis.__vrmFmtHeureFP && globalThis.__vrmFmtHeureFP.resolvedOptions().locale === localeCourante() && globalThis.__vrmFmtHeureFP) || (globalThis.__vrmFmtHeureFP = new Intl.DateTimeFormat(localeCourante(), { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }))).format(new Date(t)); } catch (_) { return ''; } };
const motEnvoi = (e, av) => (av && av.emiseLe ? `annulée par l'avoir ${av.numero}` : !e ? 'émise, pas encore envoyée' : e.etat === 'envoyee' ? `envoyée le ${jourParis(e.at)}` : e.etat === 'en-cours' ? 'envoi en cours…' : e.etat === 'incertaine' ? 'envoi incertain — à vérifier' : 'pas envoyée — touche pour voir pourquoi');

// (8 nov., « restes ventes ») UNE PHRASE PAR GROUPE (CLAUDE.md §7) : le refus d'une ligne
// (« Facture : acheteur pas prouvé : … ») identique sur DEUX lignes affichées ou plus se dit
// UNE fois, en tête de la liste (`FactureRaisonsTete`) ; ces lignes ne la répètent plus. Un
// refus qui parle du COMPTE (« ouvre Vinted sur ce compte ») se groupe par compte. Un refus
// propre à la ligne (l'écart d'heure, les deux prix) reste sur elle. Même calcul que la ligne
// (`preuveAcheteur`), rien de deviné : une vente qui n'est pas Pro, ou déjà facturée, n'a pas
// de refus. `groupe` : les ventes AFFICHÉES (forme de `vente`). `d` : `useFactures`.
const CODES_PAR_COMPTE = new Set(['vinted', 'compte']);
function refusDeLigne(vente, d) {
  if (!vente || !vente.tx || !d) return null;
  const tx = String(vente.tx);
  const mails = d.ventesPro.get(tx) || [];
  const f = d.factures.get(tx) || null;
  const proCompte = vente.uid != null ? d.comptesPro.get(String(vente.uid)) : undefined;
  if (f && f.emiseLe) return null;
  if (!(mails.length > 0 || proCompte === true)) return null;
  const preuve = preuveAcheteur({ tx, mails, commandes: vente.commandes || [], transactions: (d && d.transactions) || [], brouillon: f, adresseLisible: adresseVintedLisible });
  if (preuve.prouve) return null;
  const phrase = phraseRefus(preuve);
  const parCompte = CODES_PAR_COMPTE.has(preuve.code);
  return { code: preuve.code, phrase, cle: (parCompte ? String(vente.uid || '') + '|' : '|') + phrase, uid: parCompte ? String(vente.uid || '') : '', compte: parCompte ? String(vente.compte || '') : '' };
}
const _communes = new WeakMap();
export function refusCommuns(groupe, d) {
  if (!Array.isArray(groupe) || !d) return new Map();
  const c = _communes.get(groupe);
  if (c && c.d === d) return c.m;
  const m = new Map();
  for (const v of groupe) { const r = refusDeLigne(v, d); if (!r) continue; const g = m.get(r.cle) || { ...r, txs: [] }; g.txs.push(String(v.tx)); m.set(r.cle, g); }
  for (const [k, g] of [...m]) if (g.txs.length < 2) m.delete(k);
  _communes.set(groupe, { d, m });
  return m;
}
// L'en-tête : chaque refus commun, une fois, avec le nombre de ventes (et le compte s'il en dépend).
export function FactureRaisonsTete({ ventes, deps }) {
  const d = useFactures(deps);
  const m = refusCommuns(ventes, d);
  if (!m.size) return null;
  return <div className="vrm-fp-tete" data-fp-tete="" style={{ margin: '0 2px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
    {[...m.values()].map((g) => (
      <p key={g.cle} className="vrm-fp-muet vrm-fp-raison" style={{ margin: 0, fontSize: 13, lineHeight: 1.45, overflowWrap: 'anywhere' }} data-fp-tete-code={g.code} data-fp-tete-n={g.txs.length} data-fp-tete-txs={g.txs.join(',')}>
        Facture · {g.txs.length} ventes{g.compte ? <> de <span className="vrm-sensible" data-stream-type="compte">{g.compte}</span></> : null} : {g.phrase}.
      </p>
    ))}
  </div>;
}

// `vente` = { tx, uid, compte, titre, centimes, venteLe, commandes:[ventes Vinted portant ce n°] }.
// `ligne` : la forme courte, sur la ligne de la liste (à côté de la vente).
// `groupe` (ligne seulement) : les ventes affichées — un refus commun est dit en tête, pas ici.
export function FactureVente({ vente, deps, ligne = false, groupe = null }) {
  const d = useFactures(deps);
  const [ouverte, setOuverte] = React.useState(false);
  // (11 nov., lot DJ1) Une vente d'un compte Pro dont l'e-mail de vente n'est pas (encore)
  // lu : on relit les e-mails (au plus une fois par minute) — il arrive ~1 min après la vente.
  const sansMail = !!(d && vente && vente.tx && vente.uid != null && d.comptesPro.get(String(vente.uid)) === true && !(d.ventesPro.get(String(vente.tx)) || []).length && !d.factures.get(String(vente.tx)));
  React.useEffect(() => { if (sansMail && factures_perimees()) relireFactures(deps); }, [sansMail, deps]);
  if (!vente || !vente.tx || !d) return d === null && !ligne && vente && vente.tx ? <p className="vrm-fp-muet">Les factures n'ont pas pu être lues — réessaie dans un instant.</p> : null;
  const tx = String(vente.tx);
  const mails = d.ventesPro.get(tx) || [];
  const f = d.factures.get(tx) || null;
  const av = d.avoirs.get(tx) || null;
  // Une vente Pro se PROUVE : un e-mail Vinted Pro de CETTE transaction, ou le
  // profil du compte lu « professionnel ». « Pas su » ne montre rien.
  const proCompte = vente.uid != null ? d.comptesPro.get(String(vente.uid)) : undefined;
  const emise = !!(f && f.emiseLe);
  const pro = mails.length > 0 || proCompte === true || emise;
  if (!pro) return null;
  // (27 déc.) Pas de vente PROUVÉE ⇒ aucun geste de facture (même règle que la cellule). Le formulaire de retour d'une vente annulée reste.
  const vendue = venteProuveePourFacture({ tx, emise, commandes: vente.commandes || [], mails, transactions: d.transactions || [], classer: deps.classifyOrderStatus });
  if (!vendue && !(vente.commandes || []).length) return null;
  const e = f && f.envoi;
  let corps;
  let preuve = null;
  if (emise) {
    corps = (
      <button type="button" className={ligne ? 'vrm-fp-ligne-etat' : 'vrm-fp-vente-ligne'} data-fp-vente={e ? e.etat : 'emise'} data-sans-glisse="" onClick={() => setOuverte(true)}>
        <b>{ligne ? (e && e.etat === 'envoyee' ? `Facture envoyée le ${jourParis(e.at)}` : `Facture ${f.numero}`) : `Facture ${f.numero}`}</b>
        <span>{ligne ? (e && e.etat === 'envoyee' ? f.numero : motEnvoi(e, av)) : <>{motEnvoi(e, av)}{e && e.etat === 'envoyee' ? <> à <span className="vrm-sensible" data-stream-type="acheteur">{e.a}</span></> : null}</>}</span>
      </button>
    );
  } else {
    preuve = preuveAcheteur({ tx, mails, commandes: vente.commandes || [], transactions: (d && d.transactions) || [], brouillon: f, adresseLisible: adresseVintedLisible });
    // Le même refus sur d'autres lignes affichées : dit une fois en tête (`FactureRaisonsTete`).
    // Le bon de retour reste, lui, à côté de la vente.
    if (ligne && groupe && !preuve.prouve) { const r = refusDeLigne(vente, d); if (r && refusCommuns(groupe, d).has(r.cle)) return <div className="vrm-fp-ligne" data-fp-tx={tx} data-fp-forme="ligne"><BonRetour vente={vente} preuve={preuve} facture={f} deps={deps} ligne/></div>; }
    corps = preuve.prouve
      ? <button type="button" className={`vrm-b vrm-b-secondaire${ligne ? ' vrm-fp-ligne-bouton' : ' vrm-b-plein'}`} data-fp-vente="a-faire" data-fp-preuve="ok" data-sans-glisse="" onClick={() => setOuverte(true)}>Envoyer la facture</button>
      : <p className={ligne ? 'vrm-fp-ligne-raison' : 'vrm-fp-muet vrm-fp-raison'} data-fp-vente="pas-prouve" data-fp-preuve={preuve.code}>Facture : {phraseRefus(preuve)}.</p>;
  }
  return <div className={ligne ? 'vrm-fp-ligne' : 'vrm-fp-vente'} data-fp-tx={tx} data-fp-forme={ligne ? 'ligne' : 'fiche'}>
    {corps}
    <BonRetour vente={vente} preuve={preuve} facture={f} deps={deps} ligne={ligne}/>
    {ouverte ? <FeuilleFactureVente vente={vente} preuve={preuve} facture={f} avoir={av} deps={deps} fermer={() => setOuverte(false)}/> : null}
  </div>;
}

// ── (29 nov., lot factures-acheteur) LA CELLULE « FACTURE » À CÔTÉ DE LA VENTE ─────────────────────────────────────────
// Julien (29 nov.) : « je veux qu'à côté de la vente on puisse appuyer sur « Envoyer la facture à l'acheteur » ». Dans le
// tableau de Ventes (colonne « Facture »), la rangée du téléphone et la fiche de la vente. Une vente d'un compte PRO
// seulement (e-mail Vinted Pro de CETTE transaction, profil lu « professionnel », ou facture déjà émise) ; sinon rien.
// Le toucher ouvre LA feuille d'envoi (`FeuilleFactureVente` : e-mail à l'acheteur prouvé, lien dans la conversation,
// PDF) — rien ne part sans son toucher dans la feuille. Régime de TVA pas choisi ⇒ pas de bouton, la raison et le geste.
// `vente` = { tx, uid, compte, titre, conv, venteLe }.
// Ce que Ventes doit savoir AVANT de poser la colonne « Facture » (aucune colonne vide chez un vendeur sans compte Pro) :
// { siret: fiche avec un SIRET valide, comptes: Set des comptes Vinted Pro, tx: Set des ventes Vinted facturées } · null = pas su.
const _commandesMemo = new WeakMap();
const commandesMemo = (ventes) => { if (!Array.isArray(ventes)) return commandesDeCoque(ventes); let m = _commandesMemo.get(ventes); if (!m) { m = commandesDeCoque(ventes); _commandesMemo.set(ventes, m); } return m; };
// Les refus qui ont leur phrase courte sous le bouton (le reste : « Acheteur pas prouvé », la raison entière dans la feuille).
const PREUVE_COURT = new Set(['vinted', 'mail', 'compte', 'cote', 'statut', 'pseudo', 'heure', 'montant', 'acheteur', 'ventes', 'mails']);
export function FactureCellule({ vente, deps, forme = 'cellule' }) {
  const d = useFactures(deps);
  const cfg = useFicheFacturation(deps);
  const vues = useVuesLiens(deps);
  const coque = deps.useVentesCoque ? deps.useVentesCoque() : { ventes: undefined };
  const [ouverte, setOuverte] = React.useState(false);
  const [fiche, setFiche] = React.useState(null);
  if (!vente || !vente.tx || !d || cfg === undefined) return null;
  const tx = String(vente.tx);
  const mails = d.ventesPro.get(tx) || [];
  const f = d.factures.get(tx) || null;
  const av = d.avoirs.get(tx) || null;
  const emise = !!(f && f.emiseLe);
  const cs0 = commandesMemo(coque.ventes);
  const uidV = vente.uid != null ? vente.uid : (((cs0 && cs0.get(tx)) || [])[0] || {}).uid;
  const proCompte = uidV != null && uidV !== '' ? d.comptesPro.get(String(uidV)) : undefined;
  if (!(mails.length > 0 || proCompte === true || emise)) return null;
  const cs = commandesMemo(coque.ventes);
  const commandes = (cs && cs.get(tx)) || [];
  const c0 = commandes[0] || null;
  if (!venteProuveePourFacture({ tx, emise, commandes, mails, transactions: d.transactions || [], etatVinted: vente.etatVinted || null, classer: deps.classifyOrderStatus })) return null;   // pas de vente prouvée ⇒ pas de facture
  const venteF = { ...vente, uid: vente.uid != null ? vente.uid : (c0 && c0.uid) || undefined, compte: vente.compte || (c0 && c0.compte) || '', conv: vente.conv || (c0 && c0.conv) || ((d.transactions || []).find((x) => x && String(x.transaction_id) === tx && x.conv) || {}).conv || '', commandes };
  const stop = (ev) => { try { ev.stopPropagation(); } catch (_) {} };
  const attrs = { 'data-fa-cellule': forme, 'data-fa-site': 'vinted', 'data-fa-tx': tx, 'data-fiche-ligne-ignore': '', 'data-sans-glisse': '',
    // Les clics et touches DANS la feuille (un portail) remontent l'arbre React : ils ne doivent pas ouvrir la rangée.
    onClick: (ev) => { try { ev.stopPropagation(); } catch (_) {} }, onKeyDown: (ev) => { try { if (ev.key !== 'Escape') ev.stopPropagation(); } catch (_) {} } };   // (1er janv. 2027) Échap passe : il ferme la fiche
  // (11 nov., Julien : « il doit y avoir à côté de chaque vente le bon de retour pour toutes les ventes sur un compte professionnel » ; remis
  // le 1er janv. 2027) Il ne vivait plus que dans l'ancienne liste, jamais affichée : dans la fiche de la vente, à côté de la facture.
  const retour = (preuve) => (forme === 'fiche' ? <BonRetour vente={venteF} preuve={preuve} facture={f} deps={deps} cellule/> : null);
  let corps, preuveV = null;
  if (emise) {
    const e = etatEnvoiFacture(f, { avoir: av, vue: vues ? vues[`email_invoice_tx${tx}`] : null, lien: f.lienExp ? { exp: Number(f.lienExp) } : null });
    corps = <button type="button" className={`vrm-fa-cel is-${e.cle}${AMBRE.has(e.cle) ? ' is-ambre' : ''}`} data-fa-etat={e.cle} onClick={(ev) => { stop(ev); setOuverte(true); }} aria-label={`${tr('fa.facture', { numero: f.numero })} · ${phraseEtat(e)}`}>
      {e.cle === 'envoyee' || e.cle === 'lien-ouvert' ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg> : null}
      <span>{phraseEtat(e)}</span>{forme !== 'cellule' ? <small className="vrm-fa-revoir">{tr('fa.revoir')}</small> : null}
    </button>;
  } else {
    // (30 nov., lot facture-acheteur-pro-bouton — Julien : « J'ai toujours pas le bouton pour les comptes pro ») UNE vente
    // d'un compte Pro a TOUJOURS « Envoyer la facture » ; ce qui manque est dit DESSOUS, et le toucher mène au geste qui le
    // règle (la fiche « Ma facture » sur le champ, ou la feuille qui dit pourquoi l'acheteur n'est pas prouvé). Rien ne part
    // sans son toucher dans la feuille ; le serveur refait la preuve et la fiche avant d'émettre (règle `boutonFactureVente`).
    const preuve = preuveAcheteur({ tx, mails, commandes, transactions: d.transactions || [], brouillon: f, adresseLisible: adresseVintedLisible });
    preuveV = preuve;
    const bt = boutonFactureVente({ cfg, emise: false, preuve });
    if (bt.cle === 'lecture') return null;
    const sous = bt.cle === 'manque' ? tr('fa.ilManque', { quoi: bt.champs.map((c) => tr('fa.champ.' + c)).join(', ') })
      : bt.cle === 'pas-su' ? tr('fa.ficheIllisible')
      : bt.cle === 'pas-prouvee' ? (preuve.code === 'vinted' && d.transactions === null ? tr('fa.preuveCourt.lecture') : tr('fa.preuveCourt.' + (PREUVE_COURT.has(preuve.code) ? preuve.code : 'autre')))
      : '';
    const toucher = (ev) => { stop(ev); if (bt.cle === 'manque') setFiche(bt.champ); else if (bt.cle === 'pas-su') relireFactures(deps); else setOuverte(true); };
    corps = <button type="button" className={`vrm-fa-envoyer${bt.cle === 'pret' ? '' : ' is-attente'}`} data-n-famille="second" data-fa-etat={bt.cle === 'pret' ? 'a-faire' : bt.cle}
      data-fa-manque={bt.cle === 'manque' ? bt.champs.join(',') : undefined} data-fa-preuve={bt.cle === 'pas-prouvee' ? preuve.code : undefined} title={bt.cle === 'pas-prouvee' ? phraseRefus(preuve) : undefined}
      aria-label={sous ? `${tr('fa.envoyer')} · ${sous}` : undefined} onClick={toucher}>
      <span className="vrm-fa-envoyer-t">{tr('fa.envoyer')}</span>{sous ? <small className="vrm-fa-envoyer-s">{sous}</small> : null}
    </button>;
    if (ouverte) return <span {...attrs}>{forme === 'fiche' ? <span className="vrm-fa-fiche-t">{tr('fa.col')}</span> : null}{corps}{retour(preuve)}<FeuilleFactureVente vente={venteF} preuve={preuve} facture={f} avoir={av} deps={deps} fermer={() => setOuverte(false)}/></span>;
  }
  return <span {...attrs}>
    {forme === 'fiche' ? <span className="vrm-fa-fiche-t">{tr('fa.col')}</span> : null}
    {corps}
    {retour(preuveV)}
    {ouverte && emise ? <FeuilleFactureVente vente={venteF} preuve={null} facture={f} avoir={av} deps={deps} fermer={() => setOuverte(false)}/> : null}
    {fiche ? <Feuille titre={tr('fd.maFacture')} fermer={() => { setFiche(null); relireEtatEnvoi(deps); }} deps={deps} large data={{ 'data-fp-feuille-fiche': '' }}><FicheFacturation deps={deps} focus={fiche} surPrete={() => setFiche(null)}/></Feuille> : null}
  </span>;
}

// ── (17 nov., nouveau design — Julien : « quand la facture est envoyée ça doit être un logo avec un valide, vert,
// minimaliste ») LA FACTURE ENVOYÉE, sur la rangée : une petite icône (document + coche) verte à côté du prix — le SEUL vert
// de l'app, pour ce seul état. Toucher, appui long ou survol : « Facture FA-2026-0006 envoyée le 16 nov. ». Rien d'autre :
// pas encore envoyée ⇒ rien sur la rangée (le geste est dans la fiche et « ⋯ »). La règle : celle de `FactureVente`.
export function FactureEnvoyeeIcone({ tx, deps }) {
  const d = useFactures(deps);
  const [vu, setVu] = React.useState(false);
  if (!d || !tx) return null;
  const f = d.factures.get(String(tx)) || null; const e = f && f.envoi;
  if (!(f && f.emiseLe && e && e.etat === 'envoyee')) return null;
  let quand = ''; try { quand = new Date(e.at).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { quand = jourParis(e.at); }
  const texte = tr('v2s.facture', { num: f.numero, date: quand });
  return (
    <button type="button" className="v2-facture-ok" data-v2-facture-ok={f.numero} aria-label={texte} title={texte} data-fiche-ligne-ignore="" data-sans-glisse=""
      onClick={(ev) => { ev.stopPropagation(); setVu((v) => !v); }} onContextMenu={(ev) => { ev.preventDefault(); setVu(true); }} onBlur={() => setVu(false)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 14.5 2 2 4-4.5"/></svg>
      {vu ? <span className="v2-facture-bulle" role="status">{texte}</span> : null}
    </button>
  );
}

// ── LE BON DE RETOUR (11 nov., lot DJ1) ─────────────────────────────────────
// « à côté de chaque vente le bon de retour pour toutes les ventes sur un compte
// professionnel » : le formulaire de retour que Vinted a joint à l'e-mail de CETTE
// vente (rangé avec le brouillon `email_invoice_tx{n°}`, lu seulement au clic — jamais
// dans une liste, §4.4) ; sinon un bon dessiné par VRM pour cette vente
// (src/facturePro/bonRetour.js), avec l'adresse de retour de « Ma facture ».
async function ouvrirOctetsPdf(deps, octets, nom, titre) {
  const blob = new Blob([octets], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  if (deps.ouvrirPdfOnglet && deps.ouvrirPdfOnglet(url, nom, titre)) return;
  const a = document.createElement('a'); a.href = url; a.download = nom; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function BonRetour({ vente, preuve, facture, deps, ligne, cellule }) {
  const cfg = useFicheFacturation(deps);
  const [occupe, setOccupe] = React.useState(false);
  const tx = String(vente.tx);
  const deVinted = !!(facture && facture.retour);
  const ouvrir = async () => {
    setOccupe(true);
    try {
      if (deVinted) {
        const r = await deps.lireTout(`id=eq.${encodeURIComponent('email_invoice_tx' + tx)}&select=b64:data->>retourB64,nom:data->>retourNom`, { strict: true }).catch(() => null);
        const b64 = Array.isArray(r) && r[0] && typeof r[0].b64 === 'string' ? r[0].b64 : '';
        if (b64.length > 100) {
          const bin = atob(b64); const o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i);
          await ouvrirOctetsPdf(deps, o, (r[0].nom || `Formulaire-retour-${tx}.pdf`).replace(/[^\w.-]/g, '-'), 'Bon de retour');
          return;
        }
        if (r === null) { deps.toast(tr('fa.retour.illisible')); return; }
      }
      const { contenuBonRetour, pdfBonRetour, nomFichierBonRetour } = await import('./facturePro/bonRetour.js');
      const c = contenuBonRetour(cfg || {}, { tx, designation: (preuve && preuve.designation) || vente.titre, venteLe: (preuve && preuve.venteLe) || vente.venteLe });
      if (!c.ok) { deps.toast(tr('fa.retour.ilManque', { quoi: c.manque.join(', ') })); return; }
      await ouvrirOctetsPdf(deps, await pdfBonRetour(c), nomFichierBonRetour(c), 'Bon de retour');
    } catch (_) { deps.toast(tr('fa.retour.ko')); } finally { setOccupe(false); }
  };
  return <button type="button" className={cellule ? 'vrm-fa-envoyer vrm-fa-retour' : `vrm-b vrm-b-secondaire${ligne ? ' vrm-fp-ligne-bouton' : ' vrm-b-plein'}`} data-n-famille={cellule ? 'second' : undefined} data-fp-bon-retour={deVinted ? 'vinted' : 'vrm'} data-sans-glisse="" disabled={occupe} onClick={ouvrir}>{occupe ? tr('fa.retour.instant') : tr('fa.retour')}</button>;
}

// (1er déc.) LA PUCE DE LANGUE : la langue choisie par la destination, changeable d'un toucher (un vrai
// <select> posé sur la puce : clavier, lecteur d'écran et feuille native de l'iPhone). Dessous, en une ligne, D'OÙ
// vient le choix ; « pays pas connu » quand VRM n'a que la langue du vendeur (jamais présenté comme sûr).
const nomPays = (cc) => { try { return new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(cc) || cc; } catch (_) { return cc; } };
function PuceLangue({ langue, auto, changer, occupe }) {
  const nom = langue === 'fr' ? NOM_LANGUE.fr : tr('fb.langue.bi', { nom: NOM_LANGUE[langue] });
  const source = auto.source === 'vendeur' ? tr('fb.langue.vendeur') : tr(auto.source === 'adresse' ? 'fb.langue.adresse' : 'fb.langue.vinted', { pays: nomPays(auto.pays) });
  return <div className="vrm-fb-langue" data-fp-langue-puce={langue} data-fp-langue-source={auto.source} data-fp-langue-auto={auto.langue}>
    <label className="vrm-fb-puce">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>
      <span className="vrm-fb-puce-t">{nom}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
      <select aria-label={tr('fb.langue.titre')} value={langue} disabled={occupe} onChange={(e) => changer(e.target.value)} data-fp-langue-choix="">
        {LANGUES_FACTURE.map((l) => <option key={l} value={l}>{l === 'fr' ? NOM_LANGUE.fr : tr('fb.langue.bi', { nom: NOM_LANGUE[l] })}</option>)}
      </select>
    </label>
    <small className="vrm-fb-langue-s">{langue === auto.langue ? source : tr('fb.langue.choisie')}</small>
  </div>;
}

function FeuilleFactureVente({ vente, preuve, facture, avoir, deps, fermer }) {
  const cfg = useFicheFacturation(deps);
  const etat = useEtatEnvoi(deps);
  const tx = String(vente.tx);
  const [fiche, setFiche] = React.useState(false);
  const [designation, setDesignation] = React.useState(() => (preuve && preuve.prouve ? preuve.designation : '') || vente.titre || '');
  const [occupe, setOccupe] = React.useState('');
  const [retour, setRetour] = React.useState(null);
  const [emiseIci, setEmiseIci] = React.useState(null);
  const [envoiIci, setEnvoiIci] = React.useState(null);
  const [envoisIci, setEnvoisIci] = React.useState(null);
  React.useEffect(() => { if (!fiche) relireEtatEnvoi(deps); }, [deps, fiche]);
  const prouve = !!(preuve && preuve.prouve);
  // (1er déc. — Julien : « tu ne dois pas me demander si elle est en anglais : regarde la localisation de l'acheteur »)
  // La langue suit la DESTINATION (src/facturePro/langues.js : pays de l'adresse de livraison, sinon pays Vinted de
  // l'acheteur, sinon SA langue, dite) ; la puce la montre et se change d'un toucher. Plus de case à cocher.
  const auto = langueFacture({ pays: prouve ? preuve.pays : '', paysVinted: prouve ? preuve.paysVinted : '', langueVendeur: langueCourante() });
  const [langueChoisie, setLangueChoisie] = React.useState(null);
  const langue = langueChoisie || auto.langue;
  // (1er déc. — « je vois juste "Nike P-6000 beige", ce n'est pas beau ») L'article : sa photo, son titre et son DÉTAIL.
  // Taille et état : la transaction de CE n° (Vinted) ; marque et couleur : les mots de SON titre ; N° : la fiche de
  // l'annonce (item_id de la transaction). Tout est modifiable avant l'envoi ; un champ vidé n'est pas écrit.
  const dF = useFactures(deps);
  const lues = (dF && Array.isArray(dF.transactions) ? dF.transactions : []).filter((x) => x && String(x.transaction_id) === tx);
  const tLue = lues.find((x) => x.source === 'transaction') || {};
  const m0 = dF && dF.ventesPro ? (dF.ventesPro.get(tx) || [])[0] : null;
  const photo = (m0 && /^https:\/\//.test(String(m0.photo || '')) ? m0.photo : '') || (lues.find((x) => x.photo) || {}).photo || ((vente.commandes || [])[0] || {}).photo || '';
  const itemId = (lues.find((x) => x.item) || {}).item || '';
  const unArticle = !(Number(tLue.nArticles) > 1);
  const detailsAuto = unArticle ? { marque: marqueDuTitre(designation), couleur: couleurDuTitre(designation), taille: tLue.taille || '', etat: tLue.etat || '', numero: itemId && deps.numeroDeItem ? deps.numeroDeItem(itemId) : '' } : {};
  const [detailsEdit, setDetailsEdit] = React.useState({});
  const details = unArticle ? { ...detailsAuto, ...detailsEdit } : null;
  const donnees = prouve ? { acheteur: preuve.acheteur, designation, ...(details ? { details } : {}), centimes: preuve.centimes, venteLe: preuve.venteLe, reference: tx, plateforme: 'Vinted' } : null;
  const emise = !!(facture && facture.emiseLe) || !!emiseIci;
  const numero = (emiseIci && emiseIci.numero) || (facture && facture.numero) || '';

  if (fiche) return <Feuille titre={tr('fd.maFacture')} fermer={() => { setFiche(false); relireEtatEnvoi(deps); }} deps={deps} large data={{ 'data-fp-feuille-fiche': '' }}><FicheFacturation deps={deps} focus={typeof fiche === 'string' ? fiche : null} surPrete={() => setFiche(false)}/></Feuille>;

  const mv = cfg ? manquantsVendeur(cfg) : [];
  const mvt = donnees ? manquantsVente(donnees, { pourEnvoi: true }) : [];
  const bloque = bloqueEnvoi(cfg, etat);
  let apercu = null; let mail = null;
  if (cfg && donnees && !mv.length && !manquantsVente(donnees).length) {
    try { apercu = contenuFacture(cfg, donnees, { numero: numero || (etat && Number.isInteger(etat.prochain) ? numeroFacture(cfg.prefixe, anneeParis(Date.now()), etat.prochain) : '…'), emiseLe: Date.now(), langue }); mail = emailFacture(cfg, apercu, { via: cfg.envoiPar === 'boite' ? 'boite' : 'vrm' }); } catch (_) {}
  }

  // `via` : 'vrm' seulement sur « Envoyer avec VRM » (son clic, pour CETTE facture) ; sinon
  // le serveur suit le réglage de « Ma facture ».
  const envoyerFacture = async (renvoyer, via = '') => {
    if (renvoyer && !(await deps.askConfirm({ title: 'Renvoyer la facture ?', desc: `La même facture (${numero}) repart à l'acheteur.`, ok: 'Renvoyer' }))) return false;
    setOccupe('envoyer'); setRetour(null);
    const r = await route(deps, { action: 'envoyer', confirme: true, tx, renvoyer: !!renvoyer, ...(via === 'vrm' ? { via: 'vrm' } : {}) });
    setOccupe('');
    if (r.j.envoi) setEnvoiIci(r.j.envoi);
    if (Array.isArray(r.j.envois)) setEnvoisIci(r.j.envois);
    if (r.j.issue === 'envoye') setRetour(null);
    else if (r.j.issue === 'incertain') setRetour({ ko: true, t: `On ne sait pas si elle est partie : ${r.j.envoi.message} Regarde dans les messages envoyés avant de la renvoyer.` });
    else setRetour({ ko: true, t: `Pas envoyée. ${(r.j.envoi && r.j.envoi.message) || r.j.message || "La facture n'est pas partie."}` });
    relireFactures(deps); relireEtatEnvoi(deps);
    return r.j.issue === 'envoye';
  };
  const emettre = async (envoyer, via = '') => {
    if (!(await deps.askConfirm(envoyer
      ? { title: 'Envoyer la facture ?', desc: `À ${preuve.acheteur.nom} (${preuve.acheteur.email}).${cfg.envoiPar === 'boite' && via !== 'vrm' ? '' : ' Elle part de VRM à ton nom, avec toi en copie.'} Elle reçoit son numéro définitif et ne se modifie plus (pour la corriger, il faudra un avoir).`, ok: 'Envoyer' }
      : { title: 'Émettre la facture sans l’envoyer ?', desc: 'Elle reçoit son numéro définitif et ne se modifie plus. Tu pourras l’envoyer ensuite, ou partager le PDF.', ok: 'Émettre' }))) return;
    setOccupe('emettre'); setRetour(null);
    const r = await route(deps, { action: 'emettre', confirme: true, tx, compte: vente.compte || '', designation, langue, ...(details ? { details } : {}) });
    if (r.code !== 200) { setOccupe(''); setRetour({ ko: true, t: r.j.manquants ? `Il manque : ${r.j.manquants.map((m) => m.l).join(', ')}.` : (r.j.message || "La facture n'a pas pu être émise. Réessaie : elle gardera le même numéro.") }); return; }
    setEmiseIci(r.j.facture);
    if (envoyer) { await envoyerFacture(false, via); } else { setOccupe(''); setRetour({ t: `Facture ${r.j.facture.numero} émise.` }); }
    relireFactures(deps);
  };
  const voirPdf = async (partager, quoi = 'facture') => {
    setOccupe('pdf');
    const id = quoi === 'avoir' ? `email_invoice_av${tx}` : `email_invoice_tx${tx}`;
    const c = (quoi === 'facture' && emiseIci && emiseIci.contenu) || await lireContenu(deps, id);
    setOccupe('');
    if (!c) { deps.toast("Le PDF n'a pas pu être lu — réessaie dans un instant."); return; }
    await ouvrirPdf(c, deps, { partager });
  };
  const faireAvoir = async () => {
    if (!(await deps.askConfirm({ title: `Annuler la facture ${numero} ?`, desc: "VRM émet un avoir numéroté qui l'annule (vente annulée, remboursement). La facture reste dans ta comptabilité : une facture ne se supprime jamais.", ok: "Émettre l'avoir", danger: true }))) return;
    setOccupe('avoir'); const r = await route(deps, { action: 'avoir', confirme: true, tx }); setOccupe('');
    if (r.code === 200) { setRetour({ t: `Avoir ${r.j.avoir.numero} émis.` }); relireFactures(deps); } else setRetour({ ko: true, t: r.j.message || "L'avoir n'a pas pu être émis." });
  };

  const envoi = envoiIci || (facture && facture.envoi);
  const envois = envoisIci || (facture && Array.isArray(facture.envois) ? facture.envois : []);
  const dejaParti = !!(envoi && (envoi.etat === 'envoyee' || envoi.etat === 'incertaine'));
  const geste = (b) => (b && b.champ ? <BoutonBase variante="primaire" plein  data-fp-geste-manque={b.champ} onClick={() => setFiche(b.champ)}>{b.geste}</BoutonBase> : b ? <BoutonBase variante="primaire" plein  data-fp-geste-manque="" disabled>{b.geste}</BoutonBase> : null);
  return (
    <Feuille titre={emise ? `Facture ${numero}` : 'Envoyer la facture'} fermer={fermer} deps={deps} large data={{ 'data-fp-feuille-vente': tx }}>
      {cfg === undefined ? <p className="vrm-fp-muet">Lecture de ta fiche…</p>
        : cfg === null ? <p className="vrm-fp-muet">Ta fiche n'a pas pu être lue — réessaie dans un instant.</p>
        : emise ? <>
          <div className="vrm-fp-etat" data-fp-envoi={(envoi && envoi.etat) || 'aucun'} data-acc-apres={envoi && envoi.etat === 'envoyee' ? 'facture.pro' : undefined}>
            <b>{avoir && avoir.emiseLe ? `Annulée par l'avoir ${avoir.numero}` : envoi && envoi.etat === 'envoyee' ? `Facture envoyée le ${jourParis(envoi.at)} à ${heureParis(envoi.at)}` : envoi && envoi.etat === 'incertaine' ? 'Envoi incertain' : envoi && envoi.etat === 'refusee' ? 'Pas envoyée' : 'Émise, pas encore envoyée'}</b>
            <span>{envoi && envoi.etat === 'envoyee' ? <>à <span className="vrm-sensible" data-stream-type="acheteur">{envoi.a}</span>{envoi.via === 'vrm' ? ', par VRM, toi en copie' : ''}{envoi.retour ? ', avec le formulaire de retour de Vinted' : ''}.</> : envoi && envoi.message ? envoi.message : 'Une facture émise ne se modifie plus.'}</span>
          </div>
          <div className="vrm-fp-gestes">
            <BoutonBase variante="secondaire"  disabled={!!occupe} onClick={() => voirPdf(false)} data-fp-pdf="">Voir le PDF</BoutonBase>
            <BoutonBase variante="secondaire"  disabled={!!occupe} onClick={() => voirPdf(true)}>Partager</BoutonBase>
            {!bloque && !(avoir && avoir.emiseLe) ? <BoutonBase variante="primaire"  disabled={!!occupe} data-fp-envoyer="" onClick={() => envoyerFacture(dejaParti)}>{occupe === 'envoyer' ? 'Envoi…' : dejaParti ? 'Renvoyer' : "Envoyer à l'acheteur"}</BoutonBase> : null}
            {bloque && bloque.vrm && !(avoir && avoir.emiseLe) ? <BoutonBase variante="primaire"  disabled={!!occupe} data-fp-envoyer-vrm="" onClick={() => envoyerFacture(dejaParti, 'vrm')}>{occupe === 'envoyer' ? 'Envoi…' : dejaParti ? 'Renvoyer avec VRM' : 'Envoyer avec VRM'}</BoutonBase> : null}
          </div>
          {bloque && !(avoir && avoir.emiseLe) && etat !== undefined ? <p className="vrm-fp-muet" data-fp-bloque="">{bloque.vrm ? 'Ta boîte n’est pas connectée.' : bloque.texte} {bloque.champ ? <button type="button" className="vrm-lien-action" onClick={() => setFiche(bloque.champ)}>{bloque.geste}</button> : null}</p> : null}
          {/* (29 nov., lot factures-acheteur) L'autre chemin : le lien signé, dans la conversation de la vente (panneau de l'extension). */}
          {!(avoir && avoir.emiseLe) ? <EnvoiConversation deps={deps} site="vinted" conversation={vente.conv || ''} compte={vente.uid != null ? String(vente.uid) : ''}
            prenom={(facture && facture.acheteur) || (preuve && preuve.acheteur && preuve.acheteur.nom) || ''}
            piece={{ id: `email_invoice_tx${tx}`, numero, emiseLe: (facture && facture.emiseLe) || (emiseIci && emiseIci.emiseLe) || '', envoi, annuleePar: facture && facture.annuleePar, centimes: facture && facture.ttc != null ? facture.ttc : null, conv: (facture && facture.conv) || null }}/> : null}
          {envois.length ? <section className="vrm-fp-section" data-fp-journal={envois.length}>
            <h3>Journal des envois</h3>
            <ul className="vrm-fp-journal">{[...envois].reverse().map((x, i) => <li key={i} data-fp-journal-etat={x.etat}><b>{jourParis(x.at)} à {heureParis(x.at)}</b><span>{x.etat === 'envoyee' ? 'envoyée' : x.etat === 'incertaine' ? 'incertaine' : 'pas envoyée'} · à <span className="vrm-sensible" data-stream-type="acheteur">{x.a}</span>{x.via === 'vrm' ? ' · par VRM' : ' · depuis ta boîte'}</span></li>)}</ul>
          </section> : null}
          {avoir && avoir.emiseLe ? <BoutonBase variante="discret"  onClick={() => voirPdf(false, 'avoir')}>Voir l'avoir {avoir.numero}</BoutonBase>
            : <details className="vrm-fp-plus"><summary>Vente annulée ou remboursée ?</summary><p className="vrm-fp-muet">Une facture ne se supprime pas : elle s'annule par un avoir.</p><BoutonBase variante="discret"  disabled={!!occupe} onClick={faireAvoir} data-fp-avoir="">Annuler par un avoir</BoutonBase></details>}
        </> : !prouve ? <>
          <div className="vrm-fp-etat is-manque" data-fp-preuve={preuve ? preuve.code : 'inconnu'}><b>{tr('fa.pasEncore')}</b><span>{phraseRefus(preuve) || tr('fa.pasProuvee')}.</span></div>
          {/* (30 nov., lot facture-acheteur-pro-bouton) Ce qui la débloque, dit une fois : rien n'est envoyé d'ici. Vinted
              n'a rien transmis ⇒ la conversation de la vente (ou « Mes ventes ») sur Vinted, que l'extension relit ; l'envoi
              automatique allumé ⇒ elle partira seule dès la preuve (30 jours au plus). */}
          {preuve && (preuve.code === 'vinted' || preuve.code === 'pseudo' || preuve.code === 'cote' || preuve.code === 'statut') ? <div className="vrm-fp-gestes" data-fp-debloquer={preuve.code}>
            <a className="vrm-fp-lien-geste" href={vente.conv ? `https://www.vinted.fr/inbox/${encodeURIComponent(vente.conv)}` : 'https://www.vinted.fr/my_orders/sold'} target="_blank" rel="noreferrer" data-fp-ouvrir-vinted={vente.conv ? 'conversation' : 'ventes'}>{tr(vente.conv ? 'fa.ouvrirConvVinted' : 'fa.ouvrirVentesVinted')}</a>
          </div> : null}
          {cfg && modeEnvoiCompte(cfg, 'vinted', '').mode === 'auto' ? <p className="vrm-fp-muet" data-fp-partira-seule="">{tr('fa.partiraSeule')}</p> : null}
        </>
        : <>
          {mv.length ? <div className="vrm-fp-etat is-manque" data-fp-etat={mv.length}><b>Ta fiche « Ma facture » n'est pas complète</b><span>Il manque {mv.map((m) => m.l).join(', ')}.</span>
            <BoutonBase variante="primaire"  onClick={() => setFiche(mv[0].champ)} data-fp-completer="">Compléter ma fiche</BoutonBase></div> : null}
          <section className="vrm-fp-section" data-fp-destinataire="">
            <h3>Destinataire</h3>
            <p className="vrm-fp-dest vrm-sensible" data-stream-type="acheteur"><b>{preuve.acheteur.nom}</b><span>{preuve.acheteur.email}</span></p>
            {preuve.ecartS == null ? <p className="vrm-fp-muet" data-fp-preuve="ok" data-fp-preuve-par={preuve.par || ''}>{tr(preuve.par === 'transaction' ? 'fa.prouveTransaction' : 'fa.prouveConversation', { tx, pseudo: preuve.pseudo || '' })}</p>
            : <p className="vrm-fp-muet" data-fp-preuve="ok">Acheteur prouvé : le même n° de transaction ({tx}) sur la vente et l'e-mail Pro, arrivé {preuve.ecartS < 0 ? `${-preuve.ecartS} s avant` : preuve.ecartS < 120 ? `${preuve.ecartS} s après` : `${Math.round(preuve.ecartS / 60)} min après`} la vente, même montant.</p>}
          </section>
          <section className="vrm-fp-section vrm-fb-article" data-fp-article={tx}>
            <h3>{tr('fb.article')}</h3>
            <div className="vrm-fb-art">
              <Vignette src={photo} alt="" taille={64}/>
              <div className="vrm-fb-art-t"><b data-fp-article-titre="">{designation || vente.titre || tr('fa.venteN', { tx })}</b>
                <span className="vrm-fb-art-sous">{details ? morceauxDetails(details, 'fr').map((x) => x.v).join(' · ') : ''}</span></div>
              <b className="vrm-fb-art-prix vrm-fp-chiffre">{euros(preuve.centimes)}</b>
            </div>
            <PuceLangue langue={langue} auto={auto} changer={setLangueChoisie} occupe={!!occupe}/>
            <details className="vrm-fp-plus" data-fp-modifier-article="">
            <summary>{tr('fb.modifier')}</summary>
            <label className="vrm-fp-champ is-large"><span>{tr('fb.designation')}</span><input value={designation} onChange={(e) => setDesignation(e.target.value)} disabled={!!occupe}/></label>
            {details ? <div className="vrm-fb-details" data-fp-details="">
              {[['marque', 'fb.d.marque'], ['taille', 'fb.d.taille'], ['couleur', 'fb.d.couleur'], ['etat', 'fb.d.etat'], ['numero', 'fb.d.numero']].map(([k, cle]) => (
                <label key={k} className="vrm-fp-champ"><span>{tr(cle)}</span><input value={details[k] || ''} data-fp-detail={k} disabled={!!occupe}
                  onChange={(e) => { const v = e.target.value; setDetailsEdit((o) => ({ ...o, [k]: v })); }}/></label>))}
            </div> : null}
            <p className="vrm-fp-muet">{tr('fb.prixPhrase')} <Pourquoi>{tr('fb.detailsPourquoi')}</Pourquoi></p>
            </details>
          </section>
          {mail ? <section className="vrm-fp-section" data-fp-mail="">
            <details className="vrm-fp-plus"><summary>{tr('fb.voirMail')}</summary>
            <div className="vrm-fp-mail"><small>De</small><span>{mail.nomExpediteur}{cfg.envoiPar === 'boite' ? '' : ` — réponses et copie à ${cfg.email || 'ton e-mail'}`}</span><small>Objet</small><b data-fp-objet="">{mail.sujet}</b><small>Message</small><pre className="vrm-sensible" data-stream-type="acheteur">{mail.texte}</pre><small>Pièce jointe</small><span>{nomFichier(apercu)}</span></div>
          </details>
          </section> : null}
          {apercu ? <section className="vrm-fp-section"><h3>Aperçu de la facture</h3><MiniatureFacture ouvrir={() => ouvrirPdf(apercuEnGrand(apercu), deps)}><ApercuFacture contenu={apercu} provisoire sensible numeroLibelle={etat && Number.isInteger(etat.prochain) && !numero ? `N° ${apercu.numero} (donné à l’émission)` : ''}/></MiniatureFacture></section> : null}
          {!mv.length && mvt.length ? <p className="vrm-fp-muet" data-fp-manque-vente="">Il manque {mvt.map((m) => m.l).join(', ')}.</p> : null}
          <AccAvant geste="facture.pro"/>
          <div className="vrm-fp-gestes is-bas">
            {bloque && bloque.vrm ? <><p className="vrm-fp-muet" data-fp-bloque="">Ta boîte n’est pas connectée. <button type="button" className="vrm-lien-action" data-fp-geste-manque="boite" onClick={() => setFiche('boite')}>Connecter ma boîte</button></p>
              <BoutonBase variante="primaire" plein  data-fp-envoyer-vrm="" disabled={!!occupe || !!mv.length || !!mvt.length} onClick={() => emettre(true, 'vrm')}>{occupe ? 'Un instant…' : 'Envoyer avec VRM'}</BoutonBase></>
              : bloque ? <>{bloque.texte ? <p className="vrm-fp-muet" data-fp-bloque="">{bloque.texte}</p> : null}{geste(bloque)}</>
              : <BoutonBase variante="primaire" plein  data-fp-emettre-envoyer="" disabled={!!occupe || !!mv.length || !!mvt.length} onClick={() => emettre(true)}>{occupe ? 'Un instant…' : 'Envoyer la facture'}</BoutonBase>}
            <BoutonBase variante="secondaire" plein  data-fp-emettre="" disabled={!!occupe || !!mv.length || !!manquantsVente(donnees).length} onClick={() => emettre(false)}>Émettre sans envoyer</BoutonBase>
          </div>
        </>}
      {retour ? <p className={`vrm-fp-retour-msg${retour.ko ? ' is-ko' : ''}`} role="status" data-fp-retour={retour.ko ? 'ko' : 'ok'} {...{ [retour.ko ? 'data-acc-echec' : 'data-acc-apres']: 'facture.pro' }}>{retour.t}</p> : null}
      {occupe === 'envoyer' || occupe === 'emettre' ? <AccPendant geste="facture.pro"/> : null}
    </Feuille>
  );
}


// ════════════════════════════════════════════════════════════════════════════
//  (10 nov., lot Q) « À ENVOYER » — les ventes Pro sans facture envoyée
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/facturePro/registre.js (`listeAEnvoyer`, la même que l'envoi
// automatique du serveur). Prouvée ⇒ elle part (une par une, ou « Tout envoyer »
// confirmé) ; pas prouvée ⇒ la raison, aucun bouton ; vente annulée avec une
// facture ⇒ l'avoir est PROPOSÉ (son clic). Les ventes Vinted viennent de la coque
// (`useVentesCoque`, déjà lues) : aucune lecture de plus.
const JOURS_COMPTE_PRO = 30;
function commandesDeCoque(ventes) {
  if (ventes === undefined) return undefined;
  if (!Array.isArray(ventes)) return null;
  const m = new Map();
  for (const o of ventes) {
    if (!o || o.transaction_id == null) continue;
    const k = String(o.transaction_id);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ transaction_id: k, date: o.date || null, price: o.price || null, status: o.status || '', uid: String((o._acc && o._acc.vinted_user_id) || o._uid || ''), title: o.title || '', compte: (o._acc && o._acc.login) || '', conv: o.conversation_id != null ? String(o.conversation_id) : '', photo: typeof o.photo === 'string' ? o.photo : (o.photo && o.photo.url) || '' });
  }
  return m;
}
const motEtat = (it) => (it.etat === 'a-envoyer' ? (it.emise ? `Facture ${it.numero}, pas envoyée` : 'Acheteur prouvé')
  : it.etat === 'a-annuler' ? `Vente annulée · facture ${it.numero}`
  : it.etat === 'lecture' ? 'Lecture…'
  : it.raison ? it.raison.replace(/^acheteur pas prouvé : /, 'Pas prouvé : ') : '');
// (11 nov., lot actions-serie) « Facture Pro » sur une SÉLECTION de ventes (Ventes →
// Sélectionner) : EXACTEMENT les gestes de « Tout envoyer » ci-dessous (émettre si pas
// émise, puis envoyer à SON acheteur prouvé), limités aux ventes cochées ; une vente qui
// n'est pas Pro, pas prouvée ou déjà envoyée est « pas faite » avec SA raison. Une
// confirmation d'abord ; un 429/503 arrête la série (comme l'unitaire). Rend
// { faits, pasFaits } (src/selectionSerie.js) ou null si Annuler.
export async function envoyerFacturesSerie(deps, txs, ventes) {
  const voulues = [...new Set((txs || []).map(String))];
  const [d, etat] = await Promise.all([relireFactures(deps), relireEtatEnvoi(deps)]);
  let cfg = cfgFiche();
  if (cfg === undefined || cfg === null) { try { const x = await deps.lireReglage(ID_CFG); cfg = x === null ? null : { ...VIDE, ...migrerAncienne(x) }; poserCfg(cfg); } catch (_) { cfg = null; } }
  if (!d) return { faits: [], pasFaits: voulues.map((tx) => ({ cle: tx, raison: 'ventes Pro pas lues' })) };
  const commandesParTx = commandesDeCoque(ventes) || new Map();
  const liste = listeAEnvoyer({ ventesPro: d.ventesPro, factures: d.factures, avoirs: d.avoirs, commandesParTx, transactions: d.transactions || [], classer: deps.classifyOrderStatus || (() => 'pending'), adresseLisible: adresseVintedLisible, txsEnPlus: voulues.filter((tx) => { const c = (commandesParTx.get(tx) || [])[0]; return c && d.comptesPro.get(c.uid) === true; }) });
  const parTx = new Map((liste || []).map((it) => [String(it.tx), it]));
  const prets = [], pasFaits = [];
  for (const tx of voulues) {
    const it = parTx.get(tx);
    if (!it) { pasFaits.push({ cle: tx, raison: (d.factures.get(tx) && (d.factures.get(tx).envoi || d.factures.get(tx).envois)) ? 'déjà envoyée' : 'pas une vente Pro' }); continue; }
    if (it.etat !== 'a-envoyer') { pasFaits.push({ cle: tx, raison: it.raison ? String(it.raison).replace(/^acheteur pas prouvé : /, 'pas prouvé : ') : 'acheteur pas prouvé' }); continue; }
    prets.push(it);
  }
  const mv = cfg ? manquantsVendeur(cfg) : [{ l: 'ta fiche de facturation' }];
  const bloque = mv.length ? { texte: `il manque ${mv.map((m) => m.l).join(', ')}` } : bloqueEnvoi(cfg, etat);
  // (16 nov., lot compta-donnees, reste de 2026-11-12-facture-mobile.md) Boîte pas connectée mais
  // envoi par VRM possible (`bloque.vrm`, la règle de la feuille unitaire) : la série propose
  // « Envoyer avec VRM » — son clic, pour CES factures ; le réglage « ma boîte » ne change pas.
  const viaVrm = !!(bloque && bloque.vrm && !mv.length);
  if (prets.length && bloque && !viaVrm) { for (const it of prets.splice(0)) pasFaits.push({ cle: String(it.tx), raison: (bloque.texte || bloque.geste || 'envoi pas possible').replace(/\.$/, '').toLowerCase() }); }
  if (!prets.length) return { faits: [], pasFaits };
  const resteSel = pasFaits.length ? ` ${pasFaits.length} vente${pasFaits.length > 1 ? 's' : ''} de la sélection ne ${pasFaits.length > 1 ? 'partent' : 'part'} pas (raison dite après).` : '';
  if (viaVrm) { if (!(await deps.askConfirm({ title: tr('facturePro.serieVrmTitre', { n: prets.length }), desc: `${tr('facturePro.serieVrmDesc')}${resteSel}`, ok: tr('facturePro.envoyerAvecVrm'), cancel: 'Annuler' }))) return null; }
  else if (!(await deps.askConfirm({ title: `Envoyer ${prets.length} facture${prets.length > 1 ? 's' : ''} ?`, desc: `Chacune à SON acheteur prouvé${cfg && cfg.envoiPar === 'boite' ? '' : ', par VRM, toi en copie'}.${resteSel}`, ok: 'Envoyer', cancel: 'Annuler' }))) return null;
  const faits = [];
  for (let i = 0; i < prets.length; i++) {
    const it = prets[i], tx = String(it.tx);
    if (!it.emise) {
      const r = await route(deps, { action: 'emettre', confirme: true, tx, compte: it.compte || '' });
      if (r.code !== 200) { pasFaits.push({ cle: tx, raison: r.j.manquants ? `il manque ${r.j.manquants.map((m) => m.l).join(', ')}` : (r.j.message || 'pas émise') }); if (r.code === 503 || r.j.manquants) { for (const x of prets.slice(i + 1)) pasFaits.push({ cle: String(x.tx), raison: 'série arrêtée' }); break; } continue; }
    }
    const r2 = await route(deps, { action: 'envoyer', confirme: true, tx, ...(viaVrm ? { via: 'vrm' } : {}) });
    if (r2.j.issue === 'envoye') { faits.push(tx); continue; }
    pasFaits.push({ cle: tx, raison: (r2.j.envoi && r2.j.envoi.message) || r2.j.message || 'pas envoyée' });
    if (r2.code === 429 || r2.code === 503 || r2.code === 0) { for (const x of prets.slice(i + 1)) pasFaits.push({ cle: String(x.tx), raison: 'série arrêtée' }); break; }
  }
  relireFactures(deps); relireEtatEnvoi(deps);
  return { faits, pasFaits };
}
// (1er déc., lot argent-simple — Julien : « simple mais beau ») Le bouton plein « Nouvelle facture » n'a de sens que s'il y a
// une vente Pro (un e-mail « vente à un professionnel » LU, ou une facture Pro déjà rangée) : `oui` alors, sinon `non` —
// lecture en cours ou pas su compris (« pas su » ne vaut pas « oui », CLAUDE.md §5). Aucune règle neuve : les MÊMES lectures
// que « À envoyer » (`useFactures`). Un attribut `data-fac-ventes-pro` dit ce qui a été lu (vide = pas su).
export const nVentesPro = (d) => (!d ? null : new Set([...(d.ventesPro ? d.ventesPro.keys() : []), ...(d.factures ? d.factures.keys() : [])]).size);
// (1er janv. 2027) `passu` : lecture ratée — jamais « Rien à facturer » quand rien n'a été lu (§5).
export function SiVentePro({ deps, oui = null, non = null, passu = undefined }) {
  const d = useFactures(deps);
  const n = nVentesPro(d);
  return <>{n > 0 ? oui : d === null && passu !== undefined ? passu : non}<span hidden data-fac-ventes-pro={n == null ? '' : String(n)}/></>;
}
// (11 déc., lot factures-pro-11dec) LA MÊME LISTE pour le pop-up « Envoyer la facture à l'acheteur ? » (src/facturePro/DemandeFactures.jsx)
// et « Factures à envoyer » : aucune règle de plus, celle de `listeAEnvoyer` sur les mêmes lectures.
export function listeVentesPro(d, commandesParTx, deps, maintenant = Date.now()) {
  if (!d) return null;
  const enPlus = [];
  if (commandesParTx) {
    const limite = maintenant - JOURS_COMPTE_PRO * 86400000;
    for (const [tx, cs] of commandesParTx) { const c = cs[0]; if (c && d.comptesPro.get(c.uid) === true && (Date.parse(c.date || '') || 0) >= limite) enPlus.push(tx); }
  }
  return listeAEnvoyer({ ventesPro: d.ventesPro, factures: d.factures, avoirs: d.avoirs, commandesParTx, transactions: d.transactions || [], classer: deps.classifyOrderStatus || (() => 'pending'), adresseLisible: adresseVintedLisible, txsEnPlus: enPlus });
}
export { route as routeFacture, commandesDeCoque, Feuille as FeuilleFP, FeuilleFactureVente, useFactures, useEtatEnvoi, bloqueEnvoi };
// (1er janv. 2027) Les ventes de la coque PAS ENCORE lues ne disent rien : sans elles, les ventes prêtes s'affichaient une à deux secondes sous
// « À vérifier ». On attend (12 s au plus : une lecture perdue ne cache pas la liste pour toujours).
function useVentesAttendues(deps) {
  const coque = deps.useVentesCoque ? deps.useVentesCoque() : { ventes: undefined };
  const [fini, setFini] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setFini(true), 12000); return () => clearTimeout(t); }, []);
  return { ...coque, attend: !!deps.useVentesCoque && coque.ventes === undefined && !fini };
}
// (1er janv. 2027) `tel` : la page Factures du TÉLÉPHONE — le geste de série et les ventes prêtes (à annuler, à vérifier) seulement ; les
// ventes en attente et le réglage par compte sont derrière la rangée « En attente » (`FacturesV4Hote`). La même liste, la même règle : avant,
// le téléphone disait « À envoyer 1 » quand l'ordinateur disait 2 (une vente prête mais pas encore émise n'y était nulle part).
export function FacturesAEnvoyer({ deps, tel = false }) {
  const d = useFactures(deps);
  const cfg = useFicheFacturation(deps);
  const etat = useEtatEnvoi(deps);
  const coque = useVentesAttendues(deps);
  const [ouverte, setOuverte] = React.useState(null);
  const [fiche, setFiche] = React.useState(null);
  const [lot, setLot] = React.useState(null);
  const [msg, setMsg] = React.useState(null);
  const commandesParTx = React.useMemo(() => commandesDeCoque(coque.ventes), [coque.ventes]);
  const liste = React.useMemo(() => listeVentesPro(d, commandesParTx, deps), [d, commandesParTx, deps]);
  const adresses = useAdressesFacture(deps);
  const demandes = useDemandesFacture(deps);
  // (14 déc., chiffres-coherents) En lecture : un témoin caché, pour que la page Factures ne pose rien dessous avant lui (argent-v2.css)
  // — 3 s au plus : une lecture qui traîne ne cache jamais le reste de la page.
  const [patience, setPatience] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setPatience(true), 3000); return () => clearTimeout(t); }, []);
  if (d === undefined || cfg === undefined || (d && coque.attend)) return tel ? null : <div className="vrm-skeleton" data-fp-lecture={patience ? undefined : ''} aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="vrm-skeleton-fiche"><span className="vrm-skeleton-texte"><span className="n-os n-os-second" style={{ width: '40%' }}/><span className="n-os n-os-ligne" style={{ width: '64%' }}/></span></div>)}</div>;   // (1er janv. 2027) une page blanche ressemblait à une panne
  if (d === null) return tel ? null : <p className="vrm-fp-muet">Tes ventes Pro n'ont pas pu être lues — réessaie dans un instant.</p>;
  // (11 déc., lot factures-pro-11dec) Le réglage par compte, à côté de chaque compte Pro, en tête de la page.
  const reglage = <ReglageEnvoiComptes cfg={cfg} d={d} adresses={adresses} manque={champsManquantsFacture(cfg)} ecrire={(uid, mode) => ecrireChampsFiche(deps, (frais) => ({ envoiComptes: avecModeCompte(frais, 'vinted', uid, mode) }))}/>;
  // (1er janv. 2027) La feuille ouverte TIENT quand la liste se vide : en envoyant sa seule facture prête, elle disparaissait sans dire
  // « Facture envoyée ».
  const venteDe = (it) => { const cs = (commandesParTx && commandesParTx.get(it.tx)) || []; return { tx: it.tx, uid: cs[0] ? cs[0].uid : ((d.ventesPro.get(String(it.tx)) || [])[0] || {}).uid, compte: (cs[0] && cs[0].compte) || it.compte || '', conv: (cs[0] && cs[0].conv) || ((d.transactions || []).find((x) => x && String(x.transaction_id) === String(it.tx) && x.conv) || {}).conv || '', titre: it.designation, venteLe: it.venteLe, commandes: cs }; };
  const feuilleVente = ouverte ? <FeuilleFactureVente vente={venteDe(ouverte)} preuve={ouverte.preuve || preuveDeLigne(ouverte)} facture={d.factures.get(ouverte.tx) || null} avoir={d.avoirs.get(ouverte.tx) || null} deps={deps} fermer={() => setOuverte(null)}/> : null;
  // (toujours à la même place dans l'arbre : React ne la referme pas quand la liste change)
  if (!liste || !liste.length) return <>{cfg && !tel ? <section className="vrm-fp-section vrm-fp-a-envoyer" data-fp-a-envoyer="0">{reglage}</section> : null}{feuilleVente}</>;
  const plusTard = demandes && typeof demandes === 'object' ? remisesAPlusTard(liste, demandes) : [];
  const mv = cfg ? manquantsVendeur(cfg) : [];
  const bloque = bloqueEnvoi(cfg, etat);
  // (16 nov.) Boîte pas connectée, envoi VRM possible : « Tout envoyer avec VRM » (son clic, ces factures).
  const viaVrm = !!(bloque && bloque.vrm && !mv.length);
  // (30 nov., lot facture-acheteur-pro-bouton — Julien : « c'est atroce, on dirait une liste de courses ») Le geste de série
  // ne compte QUE ce qui peut vraiment partir (acheteur prouvé, fiche complète, envoi possible) — jamais « Tout envoyer (20) »
  // au-dessus de 20 « pas prouvé » ; les refus communs sont dits UNE fois en tête (§7), pas sur chaque rangée.
  const R = resumeAEnvoyer(liste, { champs: champsManquantsFacture(cfg), bloque: viaVrm ? null : bloque });
  const prets = liste.filter((x) => R.envoyables.includes(String(x.tx)));
  const toutEnvoyer = async () => {
    if (!(await deps.askConfirm(viaVrm
      ? { title: tr('facturePro.serieVrmTitre', { n: prets.length }), desc: `${tr('facturePro.serieVrmDesc')} Elles reçoivent leur numéro définitif.`, ok: tr('facturePro.envoyerAvecVrm') }
      : { title: `Envoyer ${prets.length} facture${prets.length > 1 ? 's' : ''} ?`, desc: `Chacune à SON acheteur prouvé${cfg && cfg.envoiPar === 'boite' ? '' : ', par VRM, toi en copie'}. Elles reçoivent leur numéro définitif.`, ok: 'Tout envoyer' }))) return;
    setMsg(null); let parties = 0; const ratees = [];
    for (let i = 0; i < prets.length; i++) {
      const it = prets[i]; setLot({ i: i + 1, n: prets.length });
      if (!it.emise) {
        const r = await route(deps, { action: 'emettre', confirme: true, tx: it.tx, compte: it.compte || '' });
        if (r.code !== 200) { ratees.push(`${it.tx} : ${r.j.manquants ? `il manque ${r.j.manquants.map((m) => m.l).join(', ')}` : (r.j.message || 'pas émise')}`); if (r.code === 503 || r.j.manquants) break; continue; }
      }
      const r2 = await route(deps, { action: 'envoyer', confirme: true, tx: it.tx, ...(viaVrm ? { via: 'vrm' } : {}) });
      if (r2.j.issue === 'envoye') { parties++; continue; }
      ratees.push(`${it.tx} : ${(r2.j.envoi && r2.j.envoi.message) || r2.j.message || 'pas envoyée'}`);
      if (r2.code === 429 || r2.code === 503 || r2.code === 0) break;
    }
    setLot(null);
    setMsg({ ko: ratees.length > 0, t: `${parties} envoyée${parties > 1 ? 's' : ''}${ratees.length ? ` · ${ratees.length} pas envoyée${ratees.length > 1 ? 's' : ''} — ${ratees.join(' · ')}` : ''}.` });
    relireFactures(deps); relireEtatEnvoi(deps);
  };
  const faireAvoir = async (it) => {
    if (!(await deps.askConfirm({ title: `Annuler la facture ${it.numero} ?`, desc: 'La vente est annulée sur Vinted. VRM émet un avoir numéroté qui annule la facture ; la facture reste dans ta comptabilité.', ok: "Émettre l'avoir", danger: true }))) return;
    const r = await route(deps, { action: 'avoir', confirme: true, tx: it.tx });
    setMsg(r.code === 200 ? { t: `Avoir ${r.j.avoir.numero} émis.` } : { ko: true, t: r.j.message || "L'avoir n'a pas pu être émis." });
    relireFactures(deps);
  };
  const nPrets = R.prets;
  const geste = prets.length
    ? <BoutonBase variante="primaire" data-fp-tout-envoyer={prets.length} {...(viaVrm ? { 'data-fp-tout-envoyer-vrm': prets.length } : {})} disabled={!!lot} onClick={toutEnvoyer}>{lot ? tr('fa.lot.envoi', { i: lot.i, n: lot.n }) : tr(viaVrm ? 'fa.lot.toutVrm' : 'fa.lot.tout', { n: prets.length })}</BoutonBase>
    : null;
  const champs = champsManquantsFacture(cfg);
  const mailDe = (tx) => ((d.ventesPro.get(String(tx)) || [])[0]) || null;
  const transDe = (tx) => (d.transactions || []).filter((x) => x && String(x.transaction_id) === String(tx));
  const ouvrirLigne = (it) => setOuverte(it);
  // (5 déc., Argent lisible — Julien : « on ne comprend pas ce que sont ces factures, à qui, ni quoi faire ») UNE ligne dit ce que
  // c'est ; les ventes sont RANGÉES PAR ÉTAT, chaque groupe a SA phrase et au plus UN geste (« Envoyer les N » pour les prêtes) ;
  // une rangée entière se touche (elle ouvre la facture) ; le nom de l'acheteur n'est plus écrit (la feuille le montre). Rien du
  // calcul ne change : les états viennent de `listeAEnvoyer`, les groupes de refus de `resumeAEnvoyer`.
  const rangee = (it) => {
    const m = mailDe(it.tx); const ts = transDe(it.tx);
    const cs = (commandesParTx && commandesParTx.get(String(it.tx))) || [];
    const centimes = it.preuve && it.preuve.centimes != null ? it.preuve.centimes : (centimesPrix(m && m.prix) ?? centimesPrix(cs[0] && cs[0].price && typeof cs[0].price === 'object' ? cs[0].price.amount : cs[0] && cs[0].price));
    const item = (ts.find((x) => x.item) || {}).item || '';
    const num = item && deps.numeroDeItem ? deps.numeroDeItem(item) : '';
    const photo = (m && /^https:\/\//.test(String(m.photo || '')) ? m.photo : '') || (ts.find((x) => x.photo) || {}).photo || (cs[0] && cs[0].photo) || '';
    const puce = PUCE_ETAT[it.etat === 'a-envoyer' && it.emise ? 'emise' : it.etat] || 'autre';
    const sous = [it.compte || (cs[0] && cs[0].compte) || '', it.venteLe ? jourParis(it.venteLe) : ''].filter(Boolean).join(' · ');
    return <div role="listitem" key={it.tx} className="vrm-fa-ligne" data-fa-ligne={it.tx} data-fp-a-envoyer-tx={it.tx} data-fp-a-envoyer-etat={it.etat} data-fa-puce={puce} data-fp-preuve={it.code || (it.etat === 'a-envoyer' ? 'ok' : '')}>
      <Rangee vignette={<Vignette src={photo} alt="" taille={48}/>} titre={it.designation || tr('fa.venteN', { tx: it.tx })} lignes={2}
        valeur={centimes != null ? euros(centimes) : null} valeurForte
        plaque={num ? <Plaque numero={num}/> : null}
        sousTitre={sous}
        fin={iconeFacture(it)}
        attrs={{ 'data-fa-ligne-rangee': it.tx }}/>
    </div>;
  };
  // (5 déc., Julien : « on ne comprend pas que c'est les factures, je veux un logo facture à la place de Pourquoi et Envoyer »)
  // UN bouton icône facture par ligne (rond, 44 px) : prête ⇒ plein, il ouvre la facture pour l'envoyer (le même envoi confirmé
  // qu'hier) ; en attente / à vérifier ⇒ atténué, il dit la raison (la même feuille qu'hier) ; vente annulée ⇒ l'avoir (confirmé).
  // Le nom et le title disent le geste ; l'état est porté par `data-fa-icone-etat`. Aucune règle de preuve ne change.
  const iconeFacture = (it) => {
    const etatI = it.etat === 'a-envoyer' ? 'prete' : it.etat === 'a-annuler' ? 'avoir' : it.etat === 'pas-prouvee' ? 'attente' : 'verifier';
    const libelle = etatI === 'prete' ? tr('fa.icone.envoyer') : etatI === 'avoir' ? tr('fa.icone.avoir') : tr('fa.icone.pourquoi');
    return <BoutonIcone className={`sb-rond vrm-fa-icone is-${etatI}`} libelle={libelle} icone={<span className="vrm-fa-icone-disque" aria-hidden="true"><Glyphe nom="receipt" taille={20}/></span>}
      onClick={etatI === 'avoir' ? () => faireAvoir(it) : () => ouvrirLigne(it)}
      attrs={{ 'data-fa-ligne-geste': etatI === 'prete' ? 'envoyer' : etatI === 'avoir' ? 'avoir' : 'pourquoi', 'data-fa-icone-etat': etatI, ...(etatI === 'avoir' ? { 'data-fp-proposer-avoir': it.tx } : {}) }}/>;
  };
  const pretesL = liste.filter((x) => x.etat === 'a-envoyer');
  const verifierL = liste.filter((x) => x.etat === 'a-verifier' || x.etat === 'sans-preuve' || x.etat === 'pas-su' || x.etat === 'lecture');
  const annulerL = liste.filter((x) => x.etat === 'a-annuler');
  const autresL = liste.filter((x) => !['a-envoyer', 'pas-prouvee', 'a-annuler', 'a-verifier', 'sans-preuve', 'pas-su', 'lecture'].includes(x.etat));
  const codeDe = (x) => String(x.code || '').trim() || 'autre';
  const groupe = (cle, titre, n, phrase, pourquoi, lignesG, gesteG = null, avant = null) => (
    <section className="vrm-fa-groupe" data-fa-groupe={cle} data-n={n} key={cle}>
      <div className="vrm-fa-groupe-tete"><h4>{titre} <span className="vrm-fa-n">{n}</span></h4>{gesteG}</div>
      {phrase ? <p className="vrm-fa-groupe-phrase">{phrase}{pourquoi ? <> <Pourquoi>{pourquoi}</Pourquoi></> : null}</p> : null}
      {avant}
      <div className="vrm-fa-liste" role="list">{lignesG.map(rangee)}</div>
    </section>
  );
  const blocages = <>
        {/* Ce qui bloque TOUTES les prêtes (la fiche, l'envoi) : dit UNE fois, avec son geste. */}
        {nPrets > 0 && champs.length ? <div className="vrm-fa-raison" data-fp-manque-fiche={champs.length}>
          <span>{tr('fa.ilManque', { quoi: champs.map((c) => tr('fa.champ.' + c)).join(', ') })}</span>
          <BoutonBase variante="secondaire" data-fp-geste-manque="fiche" onClick={() => setFiche(champs[0])}>{tr('fa.completerFiche')}</BoutonBase></div> : null}
        {nPrets > 0 && !champs.length && bloque && !viaVrm && bloque.texte ? <div className="vrm-fa-raison" data-fp-bloque="">
          <span>{bloque.texte}</span>{bloque.champ ? <BoutonBase variante="secondaire" data-fp-geste-manque={bloque.champ} onClick={() => setFiche(bloque.champ)}>{bloque.geste}</BoutonBase> : null}</div> : null}
        {viaVrm && prets.length ? <div className="vrm-fa-raison" data-fp-bloque="boite"><span>{bloque.texte}</span><BoutonBase variante="secondaire" data-fp-geste-manque="boite" onClick={() => setFiche('boite')}>{bloque.geste}</BoutonBase></div> : null}
  </>;
  const finListe = <>
      {annulerL.length ? groupe('annuler', tr('fa.grp.annuler'), annulerL.length, tr('fa.grp.annulerPhrase'), null, annulerL) : null}
      {verifierL.length || autresL.length ? groupe('verifier', tr('fa.grp.verifier'), verifierL.length + autresL.length, tr('fa.grp.verifierPhrase'), null, [...verifierL, ...autresL]) : null}
      {msg ? <p className={`vrm-fp-retour-msg${msg.ko ? ' is-ko' : ''}`} role="status" data-fp-lot={msg.ko ? 'ko' : 'ok'}>{msg.t}</p> : null}
      {fiche ? <Feuille titre={tr('fd.maFacture')} fermer={() => { setFiche(null); relireEtatEnvoi(deps); }} deps={deps} large data={{ 'data-fp-feuille-fiche': '' }}><FicheFacturation deps={deps} focus={fiche} surPrete={() => setFiche(null)}/></Feuille> : null}
  </>;
  if (tel) return (
    <><section className="vrm-fa-tel" data-fp-a-envoyer={liste.length} data-fp-prets={prets.length} data-fp-prouvees={nPrets}>
      {geste}
      {blocages}
      {pretesL.length ? <div className="vrm-fa-liste" role="list" data-fa-groupe="pretes" data-n={pretesL.length}>{pretesL.map(rangee)}</div> : null}
      {finListe}
    </section>{feuilleVente}</>
  );
  return (
    <><section className="vrm-fp-section vrm-fp-a-envoyer" data-fp-a-envoyer={liste.length} data-fp-prets={prets.length} data-fp-prouvees={nPrets}>
      <div className="vrm-fp-tete-ligne"><h3 data-fa-titre-acheteurs="">{tr('fa.titreAcheteurs')} <span className="vrm-fa-n">{liste.length}</span></h3></div>
      {/* Ce que c'est, en une ligne ; le détail sous « Pourquoi ? ». */}
      <p className="vrm-fa-explique" data-fa-explique="">{tr('fa.explique')} <Pourquoi>{tr('fa.explique.pourquoi')}</Pourquoi></p>
      {reglage}
      {/* (11 déc.) « Pas maintenant » du pop-up : la rangée, sans relance (§2.10). */}
      {plusTard.length ? <p className="vrm-fa-explique" data-fd-plus-tard={plusTard.length}><b>{tr('fd.aEnvoyer')} · {plusTard.length}</b> — {tr('fd.plusTard')}</p> : null}
      {pretesL.length ? groupe('pretes', tr('fa.grp.pretes'), pretesL.length, prets.length ? '' : tr('fa.grp.pretesBloquees'), null, pretesL, geste, <>
        {blocages}
      </>) : null}
      {/* Les ventes qu'on ne peut pas encore facturer : un groupe par raison (`resumeAEnvoyer`), la raison dite UNE fois, aucun geste
          (VRM attend la preuve) ; le titre dit ce qu'il MANQUE, jamais « pas prouvée ». */}
      {R.groupes.length ? <ul className="vrm-fa-raisons" data-fa-raisons={R.groupes.length}>
        {R.groupes.map((g) => { const code = GROUPES_DITS.has(g.code) ? g.code : 'autre';
          return <li key={g.code} data-fa-raison={g.code} data-n={g.n}>
            {groupe('attente-' + g.code, tr('fa.grp.attente'), g.n, majusculeFa(tr('fa.groupe.' + code)), tr('fa.pourquoi.' + code) + (cfg && modeEnvoiCompte(cfg, 'vinted', '').mode === 'auto' && g.code === 'vinted' ? ' ' + tr('fa.partiraSeule') : ''),
              liste.filter((x) => x.etat === 'pas-prouvee' && codeDe(x) === g.code))}
          </li>; })}
      </ul> : null}
      {finListe}
    </section>{feuilleVente}</>
  );
}
// (1er déc.) La pastille d'une pièce du registre (l'état d'envoi, en un mot).
const PUCE_REGISTRE = { envoyee: 'envoyee', 'envoyee-auto': 'envoyee', 'lien-ouvert': 'lienOuvert', 'lien-pret': 'emise', emise: 'emise', echec: 'echec', incertaine: 'incertaine', 'en-cours': 'enCours', annulee: 'annulee' };
// (30 nov.) La pastille d'état d'une rangée « À envoyer » et les refus qui ont leur phrase de groupe.
const PUCE_ETAT = { 'a-envoyer': 'pret', emise: 'emise', 'pas-prouvee': 'pasProuvee', 'a-annuler': 'avoir', 'a-verifier': 'verifier', 'sans-preuve': 'sansPreuve', 'pas-su': 'pasSu', lecture: 'pasSu' };
const GROUPES_DITS = new Set(['vinted', 'mail', 'compte', 'cote', 'statut', 'pseudo', 'heure', 'montant', 'acheteur']);
const preuveDeLigne = (it) => (it && it.etat === 'pas-prouvee' ? { prouve: false, code: it.code, raison: String(it.raison || '').replace(/^acheteur pas prouvé : /, '') } : null);
const majusculeFa = (t) => { const x = String(t || ''); return x ? x.charAt(0).toLocaleUpperCase() + x.slice(1) : x; };
const centimesPrix = (v) => { const n = Number(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

// ════════════════════════════════════════════════════════════════════════════
//  (10 nov., lot Q) LE REGISTRE DES FACTURES — une période, et son zip (PDF + CSV)
// ════════════════════════════════════════════════════════════════════════════
// Factures ET avoirs émis, dans l'ordre d'émission ; les trous de la numérotation
// sont DITS (un n° pris sans pièce) ; une facture émise ne se supprime jamais (il n'y
// a aucun geste pour ça) : elle s'annule par un avoir. Le zip : chaque PDF (le même
// instantané que celui envoyé) + le registre en CSV ; une pièce illisible ⇒ AUCUN zip
// (jamais un zip partiel présenté comme complet).
async function lireContenus(deps, ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 25) {
    const part = ids.slice(i, i + 25);
    const r = await deps.lireTout(`id=in.(${part.map(encodeURIComponent).join(',')})&select=id,contenu:data->contenu`, { strict: true });
    if (!Array.isArray(r)) return null;
    for (const x of r) if (x && x.contenu) out.set(x.id, x.contenu);
  }
  return out;
}
function telecharger(octets, nom, type) {
  const url = URL.createObjectURL(new Blob([octets], { type }));
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const libelleMois = (m) => { try { const t = new Intl.DateTimeFormat(localeCourante(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-15T12:00:00Z`)); return t.charAt(0).toUpperCase() + t.slice(1); } catch (_) { return m; } };
// (9 déc., maquette v4 15-argent-factures.png) LES FACTURES ÉMISES pour la page Factures du téléphone : le MÊME registre que la liste
// d'hier (`lignesRegistre`, les pièces émises et numérotées), la plus récente d'abord. `undefined` en lecture · `null` pas lu · tableau.
// `ouvrir(id)` : le PDF de la pièce, le même chemin que la liste d'hier (rien de recalculé, rien d'écrit).
export function useFacturesEmisesV4(deps) {
  const d = useFactures(deps);
  const lignes = React.useMemo(() => {
    if (d === undefined) return undefined;
    if (d === null) return null;
    const loc = localeCourante();
    return lignesRegistre(d.toutes).slice().reverse().map((l) => {
      const t = Date.parse(l.emiseLe);
      const dt = Number.isFinite(t) ? new Date(t) : null;
      // (14 déc., lot factures-simples) « Envoyée le … à … » : la trace du serveur d'envoi seulement (`traceEnvoi`) ; pas
      // de trace ⇒ aucun état. `rang` range la page : à envoyer · envoyées.
      const dh = dateHeureEnvoi(traceEnvoi(l), loc);
      return { id: l.id, numero: l.numero, acheteur: l.acheteur, avoir: !!l.avoir, ttc: l.ttc, rang: rangEnvoi(l),
        envoyee: dh ? tr('fa.etat.envoyeeA', { date: dh.date, heure: dh.heure }) : '',
        jour: dt ? dt.toLocaleDateString(loc, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : (l.emiseJour || ''),
        mois: dt ? moisParis(t) : '' };
    });
  }, [d]);
  const ouvrir = async (id) => {
    const c = await lireContenu(deps, id);
    if (!c) { deps.toast("Le PDF n'a pas pu être lu — réessaie."); return; }
    ouvrirPdf(c, deps);
  };
  return { lignes, ouvrir };
}
export function ListeFacturesPro({ deps }) {
  const d = useFactures(deps);
  const etatEnvoi = useEtatEnvoi(deps);   // (29 nov., lot factures-acheteur-2) « En attente : tes ventes Vinted ne sont plus relues… »
  const vues = useVuesLiens(deps);
  const coque = deps.useVentesCoque ? deps.useVentesCoque() : { ventes: undefined };
  const [occupe, setOccupe] = React.useState('');
  const [periode, setPeriode] = React.useState('');
  const [msg, setMsg] = React.useState(null);
  // (29 nov., lot factures-acheteur) Le filtre (toutes · envoyées · à envoyer · échec · avoirs) et la pièce rouverte pour l'envoyer.
  const [filtre, setFiltre] = React.useState('toutes');
  const [envoyerTx, setEnvoyerTx] = React.useState('');
  const tout = React.useMemo(() => (d ? lignesRegistre(d.toutes) : []), [d]);
  const per = React.useMemo(() => periodesRegistre(tout), [tout]);
  const trous = React.useMemo(() => (d ? trousNumerotation(d.toutes) : null), [d]);
  if (d === undefined) return null;
  if (d === null) return <p className="vrm-fp-muet">Tes factures Pro n'ont pas pu être lues — réessaie dans un instant.</p>;
  const p = periode || per.mois[0] || moisParis(Date.now());
  const lignesP = p ? tout.filter((l) => dansPeriode(l, p)) : [];
  const vuesM = vues || {};
  const lignes = filtrerPieces(lignesP, filtre, { vues: vuesM });
  // LA COUVERTURE (§5 : un total partiel dit ce qu'il couvre) : les ventes Pro Vinted du mois (e-mail Pro, identité = n° de
  // transaction) et celles qui ont leur facture ; les autres plateformes : leurs pièces émises, comptées à part.
  const couv = /^\d{4}-\d{2}$/.test(p) ? couvertureFactures({
    ventes: [...d.ventesPro].map(([tx, ms]) => ({ id: idPieceVente('vinted', tx), t: Date.parse((ms[0] && ms[0].receivedAt) || ''), titre: (ms[0] && ms[0].designation) || '' })),
    pieces: new Map([...d.factures].map(([tx, f]) => [idPieceVente('vinted', tx), f])), mois: p }) : null;
  const nAutres = lignesP.filter((l) => !l.avoir && /^email_invoice_(lbc|ebay|vc)/.test(String(l.id))).length;
  const venteDe = (tx) => { const cs = (commandesMemo(coque.ventes) || new Map()).get(String(tx)) || []; const m = (d.ventesPro.get(String(tx)) || [])[0] || {}; return { tx: String(tx), uid: cs[0] ? cs[0].uid : (m.uid || undefined), compte: (cs[0] && cs[0].compte) || m.account || '', conv: (cs[0] && cs[0].conv) || '', titre: m.designation || '', commandes: cs }; };
  const tot = totauxRegistre(lignes);
  const manquants = trous ? [...trous.facture.manquants.map((n) => ({ n, s: 'facture' })), ...trous.avoir.manquants.map((n) => ({ n, s: 'avoir' }))] : [];
  const ouvrir = async (x) => {
    setOccupe(x.id);
    const c = await lireContenu(deps, x.id); setOccupe('');
    if (!c) { deps.toast("Le PDF n'a pas pu être lu — réessaie."); return; }
    ouvrirPdf(c, deps);
  };
  const exporter = async () => {
    setOccupe('zip'); setMsg(null);
    try {
      const contenus = await lireContenus(deps, lignes.map((l) => l.id));
      const manque = contenus ? lignes.filter((l) => !contenus.has(l.id)) : lignes;
      if (manque.length) { setMsg({ ko: true, t: `${manque.length} pièce${manque.length > 1 ? 's' : ''} pas lue${manque.length > 1 ? 's' : ''} : rien n'a été téléchargé. Réessaie.` }); return; }
      const [{ pdfFacture }, { zipStocke }] = await Promise.all([import('./facturePro/pdf.js'), import('./exportDonnees.js')]);
      const fichiers = [{ nom: `Registre-factures-${p}.csv`, texte: csvRegistre(lignes) }];
      for (const l of lignes) { const c = contenus.get(l.id); fichiers.push({ nom: nomFichier(c), octets: new Uint8Array(await pdfFacture(c)) }); }
      telecharger(zipStocke(fichiers), nomZip(p), 'application/zip');
      setMsg({ t: `Zip prêt : ${lignes.length} pièce${lignes.length > 1 ? 's' : ''} et le registre.` });
    } catch (_) { setMsg({ ko: true, t: "Le zip n'a pas pu être fabriqué : rien n'a été téléchargé." }); } finally { setOccupe(''); }
  };
  // (2 déc., lot argent-v2 — « je ne veux plus de texte ») Aucune pièce, aucune vente Pro, aucun trou : le registre se tait
  // (il ne dirait que « aucune ») ; ses data-* restent pour les lecteurs. Une vente Pro ou une pièce ⇒ il revient.
  if (!tout.length && !manquants.length && !(couv && couv.m) && !msg && !envoyerTx) return (
    <><AttenteVentesVinted etat={etatEnvoi}/><div hidden data-fp-liste={0} data-fp-registre-periode={p} data-fp-registre-n={0} data-fp-registre-tait=""/></>
  );
  return (
    <section className="vrm-fp-section vrm-fp-registre" data-fp-liste={tout.length} data-fp-registre-periode={p} data-fp-registre-n={lignes.length}>
      <AttenteVentesVinted etat={etatEnvoi}/>
      <div className="vrm-fp-tete-ligne">
        <h3>Registre des factures</h3>
        {tout.length ? <select className="vrm-fp-periode" aria-label={tr('fc.periode')} value={p} onChange={(e) => { setPeriode(e.target.value); setMsg(null); }} data-fp-periode="">
          {per.mois.map((m) => <option key={m} value={m}>{libelleMois(m)}</option>)}
          {per.ans.map((a) => <option key={a} value={a}>Année {a}</option>)}
        </select> : null}
      </div>
      {manquants.length ? <p className="vrm-fp-muet is-ambre" data-fp-trous={manquants.length}>Numéro{manquants.length > 1 ? 's' : ''} pris sans pièce : {manquants.slice(0, 8).map((x) => `${x.s === 'avoir' ? 'avoir ' : ''}n° ${x.n}`).join(', ')}{manquants.length > 8 ? '…' : ''}.</p> : null}
      {couv ? <p className="vrm-fp-muet vrm-fa-couv" data-fa-couv-n={couv.n} data-fa-couv-m={couv.m} data-fa-couv-envoyees={couv.envoyees}>
        {couv.m ? tr('fa.couv', { n: couv.m, f: couv.n, mois: libelleMois(p) }) : tr('fa.couvAucune', { mois: libelleMois(p) })}
        {couv.m ? ` · ${tr('fa.couvEnvoyees', { n: couv.envoyees })}` : ''}{nAutres ? ` · ${tr('fa.couvAutres', { n: nAutres })}` : ''}</p> : null}
      {!tout.length ? <p className="vrm-fp-muet">{tr('fa.aucune')}</p> : <>
        {/* Les filtres : de petites capsules qui défilent (cinq choix ne tiennent pas dans un segmenté de 390 px). */}
        <div className="vrm-fa-filtres" role="group" aria-label={tr('fa.filtre')} data-fa-filtre={filtre}>
          {FILTRES_FACTURES.map((k) => { const n = filtrerPieces(lignesP, k, { vues: vuesM }).length; return (
            <button key={k} type="button" className="vrm-fa-chip" aria-pressed={filtre === k ? 'true' : 'false'} data-fa-filtre-choix={k} onClick={() => setFiltre(k)}>
              {tr('fa.filtre.' + k)}{n ? <span className="vrm-fa-chip-n">{n}</span> : null}</button>); })}
        </div>
        {!lignes.length ? <p className="vrm-fp-muet" data-fa-filtre-vide="">{tr('fa.filtreVide')}</p> : null}
        {/* (1er déc. — Julien : « tout doit être plus beau ») Une pièce = une rangée : la photo de l'article, son titre,
            « n° · acheteur · date », le montant, une pastille d'état, et UN geste (Envoyer / Renvoyer, sinon Voir). */}
        <ul className="vrm-fb-registre">
          {lignes.map((x) => {
            const e = etatEnvoiFacture(x, { vue: vuesM[x.id] || null, lien: x.lienExp ? { exp: Number(x.lienExp) } : null });
            const tx = /^email_invoice_tx/.test(String(x.id)) ? x.transaction : '';
            const aRenvoyer = !x.avoir && tx && (e.cle === 'echec' || e.cle === 'emise' || e.cle === 'lien-pret');
            const txP = x.avoir ? (x.transaction || '') : tx;
            const cs = txP ? ((commandesMemo(coque.ventes) || new Map()).get(String(txP)) || []) : [];
            const m = txP ? (d.ventesPro.get(String(txP)) || [])[0] : null;
            const photo = (m && /^https:\/\//.test(String(m.photo || '')) ? m.photo : '') || (cs[0] && cs[0].photo) || '';
            const puce = x.avoir ? 'avoir' : PUCE_REGISTRE[e.cle] || 'emise';
            const dh = dateHeureEnvoi(traceEnvoi(x), localeCourante());   // (14 déc.) « Envoyée le … à … » : la trace seulement
            return <li key={x.id} data-fa-piece={x.id} data-fa-etat={e.cle} title={x.avoir ? undefined : phraseEtat(e)}>
              <Rangee vignette={<Vignette src={photo} alt="" taille={44}/>} titre={x.designation || x.numero} lignes={2}
                valeur={x.ttc != null ? euros(x.ttc) : '—'} valeurForte
                pastilleSous={<Pastille ton={puce === 'envoyee' ? 'accent' : 'neutre'}>{tr('fb.puce.' + puce)}</Pastille>}
                note={<>{x.designation ? `${x.numero} · ` : ''}{x.avoir ? `${tr('fa.avoirDe', { numero: x.origine })} · ` : ''}<span className="vrm-sensible" data-stream-type="acheteur">{x.acheteur || '—'}</span> · {x.emiseJour}{dh ? <> · <span className="vrm-fa-envoyee" data-fa-envoyee-le={traceEnvoi(x).at}>{tr('fa.etat.envoyeeA', { date: dh.date, heure: dh.heure })}</span></> : null}</>}
                fin={aRenvoyer
                  ? <BoutonBase variante="secondaire" taille="petit" data-fa-renvoyer={tx} onClick={() => setEnvoyerTx(tx)}>{e.cle === 'echec' ? tr('fa.renvoyer') : tr('fa.ligne.envoyer')}</BoutonBase>
                  : <BoutonBase variante="secondaire" taille="petit" data-fa-voir={x.id} disabled={occupe === x.id} onClick={() => ouvrir(x)} aria-label={`${tr('fa.ligne.voir')} ${x.numero}`}>{tr('fa.ligne.voir')}</BoutonBase>}
                attrs={{ 'data-fp-ligne': x.numero, 'data-fp-ligne-type': x.avoir ? 'avoir' : 'facture' }}/>
            </li>;
          })}
        </ul>
        <div className="vrm-fp-registre-pied">
          <span data-fp-registre-total={tot.ttc}>{tot.n} pièce{tot.n > 1 ? 's' : ''} · <b className="vrm-fp-chiffre">{tot.inconnus ? `au moins ${euros(tot.ttc)}` : euros(tot.ttc)}</b></span>
          <BoutonBase variante="secondaire"  disabled={!lignes.length || !!occupe} onClick={exporter} data-fp-export-zip="">{occupe === 'zip' ? 'Préparation…' : 'Exporter (zip)'}</BoutonBase>
        </div>
      </>}
      {msg ? <p className={`vrm-fp-retour-msg${msg.ko ? ' is-ko' : ''}`} role="status" data-fp-zip={msg.ko ? 'ko' : 'ok'}>{msg.t}</p> : null}
      {envoyerTx ? <FeuilleFactureVente vente={venteDe(envoyerTx)} preuve={null} facture={d.factures.get(envoyerTx) || null} avoir={d.avoirs.get(envoyerTx) || null} deps={deps} fermer={() => setEnvoyerTx('')}/> : null}
    </section>
  );
}

// (9 déc., maquette v4 15) La page Factures du téléphone, avec SES factures émises (chargée à la demande avec ce fichier).
export function FacturesV4Hote({ deps, F, montant }) {
  const { lignes: pro, ouvrir: ouvrirPro } = useFacturesEmisesV4(deps);
  // (27 déc., audit « chiffres ») + les Factur-X déjà numérotées (`vrm_compta`) : jamais « aucune facture » quand il y en a une. Leur PDF se
  // refait là où elle a été créée (Facture électronique) : un toucher y mène. Les Pro pas lues ⇒ « pas lues », comme avant.
  const fx = F && Array.isArray(F.fx) ? F.fx : [];
  const lignes = React.useMemo(() => {
    if (!Array.isArray(pro) || !fx.length) return pro;
    const loc = localeCourante();
    const L = fx.map((x) => { const d = x.emiseLe ? new Date(x.emiseLe) : null; return { id: x.id, numero: x.numero, acheteur: '', avoir: false, ttc: x.ttc, rang: '', envoyee: '',
      jour: d ? d.toLocaleDateString(loc, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) : '', mois: d ? moisParis(x.emiseLe) : '' }; });
    return [...pro, ...L].sort((a, b) => (a.mois < b.mois ? 1 : a.mois > b.mois ? -1 : 0));
  }, [pro, fx]);
  const ouvrir = (id) => (String(id).startsWith('fx:') ? (F && F.ouvrirFx ? F.ouvrirFx() : null) : ouvrirPro(id));
  // (1er janv. 2027) Les ventes Pro PRÊTES (acheteur prouvé), émises ou non : la liste de l'ordinateur (`FacturesAEnvoyer`), ici aussi.
  const d = useFactures(deps);
  const coque = useVentesAttendues(deps);
  const commandesParTx = React.useMemo(() => commandesDeCoque(coque.ventes), [coque.ventes]);
  const liste = React.useMemo(() => listeVentesPro(d, commandesParTx, deps), [d, commandesParTx, deps]);
  const [tout, setTout] = React.useState(false);
  const attente = (liste || []).filter((x) => x.etat === 'pas-prouvee').length;
  const ici = (liste || []).filter((x) => x.etat !== 'pas-prouvee');
  const dites = new Set(ici.map((x) => 'email_invoice_tx' + x.tx));
  const lignesV = Array.isArray(lignes) ? lignes.map((l) => (l.rang === 'a-envoyer' && dites.has(String(l.id)) ? { ...l, dite: true } : l)) : lignes;
  const autres = [...(attente ? [{ cle: 'attente', icone: 'doc', titre: tr('fa.grp.attente'), valeur: attente, onClick: () => setTout(true) }] : []), ...((F && F.autres) || [])];
  return <>
    <FacturesV4 F={{ ...F, lignes: coque.attend ? undefined : lignesV, ouvrir, autres, nPretes: ici.length, pretes: <FacturesAEnvoyer deps={deps} tel/> }} montant={montant}/>
    {tout ? <Feuille titre={tr('fa.titreAcheteurs')} fermer={() => setTout(false)} deps={deps} large data={{ 'data-fac-v4-attente-feuille': '' }}><FacturesAEnvoyer deps={deps}/></Feuille> : null}
  </>;
}
