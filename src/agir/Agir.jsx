// ═══════════════════════════════════════════════════════════════════════════
// LES BOUTONS DE LA PORTE (24 nov., lot agir-si-connecte) — la règle : src/agir/peutAgir.js
// ═══════════════════════════════════════════════════════════════════════════
//   <BoutonAgir site compte geste onClick>…</BoutonAgir>   un geste ; NON ⇒ visible, éteint, la raison et le geste dessous
//   <BadgeLectureSeule site compte/>                       « Lecture seule » à côté d'un compte qui ne peut rien faire
//   <ComposerReponse site compte conv/>                     le champ « Répondre » d'une conversation (Vinted, Leboncoin, Vestiaire)
//   <GestesOffreVinted compte tx oid conv prix contre/>     Accepter (confirmé) · Refuser · Proposer N €
//   <GesteContreOffre site compte offre …/>                 la contre-offre (5.472), trois sites
// Un bouton éteint ne cache RIEN et n'envoie RIEN : le toucher ne fait que dire la raison (lecteur d'écran compris).
// Tout ce qui part passe par `envoyerGeste` (src/agir/porte.js) ⇒ la file `cmd_dist_*` exécutée par l'extension.
import { useCroisees, enGarde, useRetenue } from '../offresCroisees.js';   // (24 déc., proposition 108) la même offre sur deux sites
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { risquesMessage, phraseRisqueMessage } from '../messageSur.js';
import { messagePermis } from '../messages/gardeMessage.js';   // (1er janv. 2027) un mot qui fait bannir : dit pendant la saisie, demandé avant l'envoi
import { Bouton, Feuille, Glyphe } from '../natif/index.js';
import { phraseSuivi, suiviTermine } from './suivi.js';
import { usePeutAgir, useCompteAgir, envoyerGeste, envoyerPhotosGeste, useSuiviCommande, agirOuPanneau, useFaitsAgir as useFaitsAgirA, envoyerSerie as envoyerSerieA, agirMaintenant as agirMaintenantA, faitsAgir as faitsAgirA, useJugerCibles as useJugerCiblesA } from './porte.js';
import { NOMS_SITES_AGIR } from './peutAgir.js';
import { motsNavigateur } from '../navigateurExtension.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';   // (28 nov., messages-parfaits) l'extension ne sait pas recevoir le geste d'ici ⇒ son panneau, sur CETTE conversation
import { jugerPrixMain, prixAReconfirmer } from './gardeApp.js';   // (29 nov., 5.463) la garde du prix, à la main, AVANT d'accepter — (7 déc., revue n° 51) avec SON seuil, comme l'extension
import { lazySur } from '../chargementSur.js';
import { cleCourte, familleCourte } from './court.js';
import { useTelephoneV4 } from '../messages/v4Messages.js';   // (9 déc., v4 maquette 20) le champ « Message » et le rond d'envoi, au téléphone
import './agir.css';
import '../messages/messages-parfaits.css';   // (30 nov., 5.472) la saisie de la contre-offre (`GesteContreOffre`), où qu'elle soit montrée

// La phrase d'un « non » : la raison ET le geste, en une phrase (« Connecte l'extension sur shop_x : ouvre Vinted dans {nav} »).
// (28 déc., v18) Rend `true` seulement si un champ OUVERT a pris le texte (`d.pris`) : jamais « Dans ta réponse » pour un texte nulle part.
export const remplirReponse = (site, conv, texte) => { const d = { site, conv: String(conv), texte, pris: false }; try { window.dispatchEvent(new CustomEvent('vrm:agir-remplir', { detail: d })); } catch (_) {} return d.pris === true; };

export function texteRaison(v) {
  if (!v || v.ok) return '';
  // Le navigateur NOMMÉ tel qu'il est (Chrome, Orion…), jamais « Chrome » en dur (`motsNavigateur`, audit-chrome-en-dur).
  const N = motsNavigateur();
  const vars = { compte: '—', site: 'Vinted', autre: '', version: '?', attendue: '', ou: '', nav: N.connu ? N.nom : tr('agir.nav.inconnu'), ...(v.vars || {}) };
  return tr(v.cle || 'agir.raison.passu', vars);
}

// (1er déc., lot agir-connecte-partout — Julien : « un petit message à côté : l'extension n'est pas connectée, tu ne peux pas
// agir ») LA LIGNE COURTE, la même sous chaque bouton éteint par la porte : un cadenas et « Extension pas connectée sur ce
// compte » (ou « à mettre à jour », « en pause »… : src/agir/court.js, jamais un mensonge). La phrase longue de la porte
// (la raison ET le geste) reste dans l'infobulle et pour le lecteur d'écran (`title`, texte masqué), jamais un paragraphe.
export const texteCourt = (v) => { const c = cleCourte(v); return c ? tr(c) : ''; };
export function PasConnectee({ verdict, id = undefined, attrs = null }) {
  const v = verdict;
  if (!v || v.ok) return null;
  const long = texteRaison(v);
  return (
    <span className="vrm-agir-pc" id={id} title={long} data-agir-pc={familleCourte(v)} data-agir-raison={v.raison || ''} {...(attrs || {})}>
      <span className="vrm-agir-pc-ic" aria-hidden="true"><Glyphe nom="lock" taille={12}/></span>
      <span className="vrm-agir-pc-t">{texteCourt(v)}</span>
      {long && long !== texteCourt(v) ? <span className="vrm-sr">{' · ' + long}</span> : null}
    </span>
  );
}

// Les attributs d'un bouton tenu par la porte (un bouton d'un écran ancien, une rangée) : `data-agir` jugé par le banc, et,
// refusé, `aria-disabled` + la phrase longue en infobulle. Le bouton ne doit RIEN faire au toucher quand `v.ok` est faux.
export const attrsPorte = (v, site, geste) => (v && v.ok ? { 'data-agir': 'ok', 'data-agir-site': site, 'data-agir-geste': geste }
  : { 'data-agir': 'lecture', 'data-agir-site': site, 'data-agir-geste': geste, 'data-agir-raison': (v && v.raison) || 'passu', 'aria-disabled': 'true', title: texteRaison(v) });
// UN geste sur PLUSIEURS annonces (une sélection, une rangée qui porte plusieurs comptes) : allumé si une cible passe la porte.
export function BoutonCibles({ cibles, site = 'vinted', geste, pars = undefined, onClick, children, variante = 'teinte', icone = null, large = false, taille = 'normal', attrs = null, className = '' }) {
  const j = useJugerCiblesA(cibles, geste, pars);
  return <Bouton variante={variante} icone={icone} large={large} taille={taille} className={className} indisponible={!j.ok} raison={j.ok ? '' : <PasConnectee verdict={j.verdict}/>}
    onClick={j.ok ? onClick : undefined} attrs={{ ...attrsPorte(j.verdict, site, geste), ...(attrs || {}) }}>{children}</Bouton>;
}

// (24 nov., lot messages-pro) `decrit` : l'id d'un bandeau qui dit DÉJÀ la raison (une fois par écran, CLAUDE.md §7) ⇒ le
// bouton éteint ne la répète pas dessous ; le lecteur d'écran la lit quand même (aria-describedby vers le bandeau).
// (7 déc., revue textes/boutons) `bloque` : un envoi de la même rangée est en cours ⇒ éteint, n'agit pas (la porte reste ouverte).
export function BoutonAgir({ site, compte, geste, par = '', onClick, children, variante = 'teinte', icone = null, large = false, taille = 'normal', attrs = null, className = '', decrit = '', bloque = false }) {
  const v = usePeutAgir(site, compte, geste, par);
  const a = { 'data-agir': v.ok ? 'ok' : 'lecture', 'data-agir-site': site, 'data-agir-geste': geste, 'data-agir-raison': v.ok ? undefined : v.raison, 'data-agir-voie': v.ok ? v.voie : undefined,
    ...(!v.ok && decrit ? { 'aria-describedby': decrit } : {}), ...(attrs || {}) };
  return <Bouton variante={variante} icone={icone} large={large} taille={taille} className={className} indisponible={!v.ok || !!bloque} raison={v.ok || decrit ? '' : <PasConnectee verdict={v}/>}
    onClick={v.ok && !bloque ? onClick : undefined} attrs={bloque ? { ...a, 'data-agir-bloque': '1' } : a}>{children}</Bouton>;
}

// (24 nov., lot messages-pro — Julien : « ça fait encore beaucoup trop vieux ») LE bandeau « Lecture seule » d'une
// conversation : UNE fois, en tête du fil, la raison de la porte (`peutAgir`, la même phrase qu'avant) et, quand le geste
// est d'ouvrir le site, « Ouvrir Vinted ». Les boutons éteints dessous ne la répètent pas (`decrit`). Rien n'est envoyé
// d'ici : ouvrir le site est un lien. La porte dit oui pour répondre ET pour l'offre ⇒ rien (ou `repli`, l'ancienne note).
export const idBandeau = (site, conv) => `vrm-mp-ro-${site}-${String(conv || '').replace(/[^A-Za-z0-9_-]/g, '')}`;
// (1er déc., debutant-2 — revue « débutant ») `parLeChamp` : le champ de réponse est montré sous le fil et dit LUI-MÊME pourquoi
// il est fermé, avec le geste (`ComposerReponse`, son id = celui du bandeau) ⇒ le bandeau ne se pose plus en tête quand c'est
// la réponse qui est fermée (la raison une fois par écran, là où l'on veut écrire). Il reste si seule l'offre est fermée.
export function BandeauLectureSeule({ site, compte, conv, lien = '', gestes = ['repondre'], repli = null, parLeChamp = false }) {
  const v1 = usePeutAgir(site, compte, gestes[0], 'file');
  const v2 = usePeutAgir(site, compte, gestes[1] || gestes[0], 'file');
  const v = !v1.ok ? v1 : (!v2.ok ? v2 : null);
  if (!v) return repli;
  if (parLeChamp && !v1.ok) return null;
  const nom = NOMS_SITES_AGIR[site] || '';
  return (
    <div className="vrm-mp-bandeau" role="status" id={idBandeau(site, conv)} data-mp-bandeau={site} data-agir-raison={v.raison} data-agir-compte={String(compte == null ? '' : compte)}>
      <span className="vrm-mp-bandeau-ic" aria-hidden="true"><Glyphe nom="lock" taille={16}/></span>
      <span className="vrm-mp-bandeau-t"><b>{tr('agir.badge')}</b><span data-mp-raison=""><PasConnectee verdict={v}/></span></span>
      {lien && v.geste === 'ouvrir-site' ? <a className="vrm-mp-bandeau-a" href={lien} target="_blank" rel="noreferrer" data-mp-ouvrir={site} data-n-famille="second">{tr('mpro.ouvrir', { site: nom })}</a> : null}
    </div>
  );
}

// (1er déc., debutant-2) `forme="icone"` : le cadenas seul (le nom « Lecture seule » et la raison au lecteur d'écran et au survol),
// pour l'en-tête d'un groupe de la liste Messages où la pastille répétée sur chaque compte faisait du bruit.
export function BadgeLectureSeule({ site, compte, forme = '' }) {
  const e = useCompteAgir(site, compte);
  // 5.469 : un compte servi par l'ordinateur allumé, prêt ⇒ « ordinateur allumé · compte X prêt » (neutre, aucune couleur).
  if (e && !e.lecture && e.serveur) return <span className="vrm-agir-badge" data-agir-badge="serveur" data-agir-site={site} data-agir-compte={String(compte == null ? '' : compte)}>{tr(e.cle, e.vars)}</span>;
  if (!e || !e.lecture) return null;
  const raison = texteRaison(e.raison);
  if (forme === 'icone') return <span className="vrm-agir-badge-ic" role="img" data-agir-badge="lecture" data-agir-badge-forme="icone" data-agir-site={site} data-agir-compte={String(compte == null ? '' : compte)} title={tr('agir.badge') + ' · ' + raison} aria-label={tr('agir.badge') + ' · ' + raison}>
    <Glyphe nom="lock" taille={14}/></span>;
  return <span className="vrm-agir-badge" data-agir-badge="lecture" data-agir-site={site} data-agir-compte={String(compte == null ? '' : compte)} title={raison} aria-label={tr('agir.badge') + ' · ' + raison}>
    <span aria-hidden="true" className="vrm-agir-badge-point"/>{tr('agir.badge')}</span>;
}

// (24 nov., lot messages-pro) Montre ses enfants seulement si la porte laisse agir pour CES gestes (sinon le bandeau
// « Lecture seule » parle déjà : la raison n'est pas dite deux fois).
export function SiAgir({ site, compte, gestes = ['repondre'], children }) {
  const v1 = usePeutAgir(site, compte, gestes[0], 'file');
  const v2 = usePeutAgir(site, compte, gestes[1] || gestes[0], 'file');
  return v1.ok && v2.ok ? children : null;
}

// La ligne de l'issue d'un envoi : « Parti vers l'extension » · « Déjà en attente » · « Pas envoyé ».
export function issueTexte(r) {
  if (!r) return '';
  if (r.ok) return tr(r.voie === 'distance' ? 'agir.envoi.distance' : 'agir.envoi.ici');
  if (r.raison === 'deja') return tr('agir.envoi.deja');
  if (r.verdict) return texteRaison(r.verdict);
  if (r.raison === 'forme') return tr('agir.envoi.forme');
  return tr('agir.envoi.base');
}

// (25 nov., 5.452 `envoisurs`) L'ISSUE RÉELLE d'un geste déposé : relue jusqu'à ce que l'extension l'écrive (réponse LUE de
// Vinted) — « Envoyé : Vinted l'a confirmé », « Pas encore parti : plafond… reprise vers 14 h 10 », « Pas envoyé : … »,
// « Pas sûr : regarde avant de refaire ». Jamais « envoyé » sur un simple dépôt.
// (30 nov., 5.466 `lbcaccepteroffre`) `cles` : les phrases propres à un geste (« Offre acceptée : vue sur Leboncoin »), par état.
export function LigneSuivi({ id, onVue = null, cles = null, beau = null }) {
  const vue = useSuiviCommande(id);
  React.useEffect(() => { if (onVue) { try { onVue(vue); } catch (_) {} } }, [vue, onVue]);
  if (!id) return null;
  if (beau) return <EtatEnvoi vue={vue} cles={cles} {...beau}/>;
  const p = phraseSuivi(vue);
  const cle = cles && cles[p.cle] ? cles[p.cle] : p.cle;
  return <p className="vrm-agir-issue" role="status" aria-live="polite" data-agir-issue={p.etat === 'fait' ? 'ok' : p.etat} data-agir-suivi={p.etat}>{tr(cle, p.vars)}</p>;
}
// Le premier retour (avant le suivi) : déposé ⇒ le suivi prend la suite ; sinon la raison.
// `beau` (3 déc., messages-beaux) : l'état court et horodaté (`EtatEnvoi`) au lieu de la phrase — { vars, forme, apres }.
export const IssueOuSuivi = ({ issue, onVue, cles = null, beau = null }) => (!issue ? null : issue.ok && issue.id ? <LigneSuivi id={issue.id} onVue={onVue} cles={cles} beau={beau}/>
  : beau ? <p className="vrm-agir-issue vrm-mb-etat" role="status" data-agir-issue={issue.raison || 'non'} data-mb-ton="echec" data-mb-forme={beau.forme || undefined}>
      <Glyphe nom="close" taille={14}/><span data-mb-mot="">{tr('beau.echec')}</span>{beau.apres || null}<span className="vrm-mb-etat-raison" data-mb-raison="">{issueTexte(issue)}</span></p>
  : <p className="vrm-agir-issue" role="status" data-agir-issue={issue.raison || 'non'}>{issueTexte(issue)}</p>);

// ═══ (3 déc., messages-beaux — Julien : « ce n'est pas clair quand un message est envoyé, quand on refuse ou accepte une
// offre ») L'ÉTAT D'UN ENVOI OU D'UN GESTE, en un mot : en file → envoi… → envoyé ✓ · 14:02 ; échec + la raison (celle que
// l'extension a écrite : quoi faire) + « Réessayer ». Même source que la phrase longue (`phraseSuivi`) : jamais « envoyé » sur
// un simple dépôt. `cles` : les mots propres à un geste (« Offre acceptée · {prix} »), `vars` : leurs valeurs ; l'heure est
// celle de la fin LUE (`finiLe`), sinon du dépôt. Vert seulement pour ce qui est fait.
const TON_ETAT = { attente: 'file', pris: 'file', fait: 'ok', incertain: 'doute', passu: 'doute', refuse: 'echec', perimee: 'echec', annulee: 'echec' };
const ICONE_TON = { file: 'clock', ok: 'check', doute: 'alert', echec: 'close' };
export const MOTS_BEAUX = { 'agir.suivi.attente': 'beau.file', 'agir.suivi.attend': 'beau.attend', 'agir.suivi.pris': 'beau.pris', 'agir.suivi.fait': 'beau.envoye',
  'agir.suivi.refuse': 'beau.echec', 'agir.suivi.refuseSans': 'beau.echec', 'agir.suivi.incertain': 'beau.doute', 'agir.suivi.perimee': 'beau.perime',
  'agir.suivi.annulee': 'beau.annule', 'agir.suivi.passu': 'beau.passu' };
const heureCourte = (ms) => { const d = Number(ms) > 0 ? new Date(Number(ms)) : null; return d && Number.isFinite(d.getTime()) ? d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : ''; };
const PhraseRetourDiff = lazySur(() => import('../retourAction/RetoursAction.jsx').then((m) => ({ default: m.PhraseRetour })));
export function etatCourt(vue, cles = null) {
  const p = phraseSuivi(vue);
  const ton = TON_ETAT[p.etat] || 'doute';
  const cle = cles && cles[p.cle] ? cles[p.cle] : (MOTS_BEAUX[p.cle] || p.cle);
  const v = vue && typeof vue === 'object' ? vue : {};
  const quand = ton === 'file' ? v.demandeLe : (v.finiLe || v.demandeLe);
  return { etat: p.etat, ton, cle, vars: p.vars || {}, raison: p.vars && p.vars.raison ? String(p.vars.raison) : '', quand: Number(quand) || 0 };
}
export function EtatEnvoi({ vue, cles = null, vars = null, forme = '', apres = null, neutre = false }) {
  const e = etatCourt(vue, cles);
  const h = heureCourte(e.quand);
  return (
    <p className="vrm-agir-issue vrm-mb-etat" role="status" aria-live="polite" data-agir-issue={e.etat === 'fait' ? 'ok' : e.etat} data-agir-suivi={e.etat} data-mb-ton={e.ton} data-mb-forme={forme || undefined} data-mb-neutre={neutre ? '' : undefined}>
      <Glyphe nom={ICONE_TON[e.ton]} taille={14}/>
      <span data-mb-mot="">{tr(e.cle, { ...e.vars, ...(vars || {}) })}</span>
      {h ? <time dateTime={new Date(e.quand).toISOString()} data-mb-heure="">{h}</time> : null}
      {e.ton === 'echec' && apres ? apres : null}
      {e.raison && e.ton !== 'ok' ? <span className="vrm-mb-etat-raison" data-mb-raison="">{e.raison}</span> : null}
      {/* (11 déc., ext. 5.599) l'état RÉEL après l'échec, relu par l'extension : la MÊME phrase que son pop-up (chargée à la demande) */}
      {e.ton !== 'ok' && vue && vue.retour && vue.retour.issue === 'echec' ? <React.Suspense fallback={null}><PhraseRetourDiff retour={vue.retour}/></React.Suspense> : null}
    </p>
  );
}

// (24 nov., lot messages-pro) Le champ « Répondre » d'une messagerie de 2026 : une pilule qui grandit avec le texte (jusqu'à
// 5 lignes), le bouton d'envoi rond (une icône, nommé pour le lecteur d'écran), la zone sûre de l'iPhone respectée.
// `puces` : SES réponses rapides en puces défilantes au-dessus (un toucher REMPLIT le champ, rien ne part) — seulement quand
// on peut répondre. Lecture seule : PAS de champ géant gris — une barre fine qui dit pourquoi ; si un bandeau le dit déjà
// en tête du fil (`decrit` = son id), la barre ne le répète pas (la raison une fois par écran).
// (1er déc., debutant-2) Fermé : UNE phrase courte qui dit quoi faire (« Pour répondre, ouvre Vinted sur atelier_b. »), le geste
// à côté (« Ouvrir Vinted » quand `lien` est connu, sinon la page qui règle), la raison entière sous « Pourquoi ? ». La barre porte
// l'id du bandeau (`decrit`) : les boutons éteints du fil la désignent au lecteur d'écran, rien n'est écrit deux fois.
const COURT_RO = { 'ouvrir-site': 'deb2.ro.ouvrir', 'mettre-a-jour': 'deb2.ro.maj', brancher: 'deb2.ro.brancher', 'ouvrir-comptes': 'deb2.ro.comptes', reprendre: 'deb2.ro.reprendre' };
export function phraseCourteRo(v, site) {
  const nom = NOMS_SITES_AGIR[site] || '';
  const compte = v && v.vars && v.vars.compte && v.vars.compte !== '—' ? String(v.vars.compte) : '';
  const cle = v && COURT_RO[v.geste];
  if (cle === 'deb2.ro.ouvrir') return compte ? tr('deb2.ro.ouvrir', { site: nom, compte }) : tr('deb2.ro.ouvrirSans', { site: nom });
  return tr(cle || 'deb2.ro.autre');
}
// (3 déc., messages-beaux) UN envoi de cette visite : SA bulle à droite, l'état dessous (`EtatEnvoi`). Rien n'est dit
// « envoyé » avant que l'extension ait écrit l'issue LUE de Vinted. Un échec dit la raison et propose « Réessayer » : SON
// toucher dépose une nouvelle commande avec le MÊME texte (jamais rejouée seule).
function BulleEnvoi({ e, onVue, onReessayer, desactive }) {
  const apres = <button type="button" className="vrm-mb-reessayer" data-mb-reessayer="" disabled={desactive} onClick={() => onReessayer(e)}>{tr('beau.reessayer')}</button>;
  const [ton, setTon] = React.useState('file');
  const surVue = React.useCallback((v) => { if (v === undefined) return; setTon(etatCourt(v).ton); onVue(e, v); }, [e, onVue]);
  const t = e.issue && !e.issue.ok ? 'echec' : ton;
  return (
    <div className="vrm-mb-envoi" data-mb-envoi={e.issue && e.issue.id ? String(e.issue.id) : 'non'} data-mb-ton={t} {...(e.photos ? { 'data-mph-envoi': e.photos.length } : {})}>
      {e.photos && e.photos.length ? <div className={'vrm-mph-envoi-p' + (e.photos.length > 1 ? ' is-plusieurs' : '')}>{e.photos.map((src) => <img key={src} src={src} alt="" decoding="async"/>)}</div> : null}
      {e.texte ? <div className="vrm-mb-envoi-b vrm-sensible">{e.texte}</div> : null}
      <IssueOuSuivi issue={e.issue} onVue={surVue} beau={{ apres }}/>
    </div>
  );
}
// (23 déc., ext. 5.784 `photomessage`) « + photo » : le rond, la feuille et la bande vivent dans src/messages/PhotosComposer.jsx,
// chargé avec le champ d'une conversation Vinted (jamais au démarrage).
const BoutonPhotoDiffere = lazySur(() => import('../messages/PhotosComposer.jsx').then((m) => ({ default: m.BoutonPhoto })));
const BandePhotosDiffere = lazySur(() => import('../messages/PhotosComposer.jsx').then((m) => ({ default: m.BandePhotos })));
export function ComposerReponse({ site, compte, conv, max = 2000, onEnvoye = null, puces = null, decrit = '', lien = '', dejaDansFil = null, photosArticle = null, onFaitVu = null }) {
  const onFait = React.useRef(onFaitVu); onFait.current = onFaitVu;   // (28 déc., v18) SA réponse relue « fait » ⇒ le fil ouvert est relu
  const [texte, setTexte] = React.useState('');
  const [envois, setEnvois] = React.useState([]);   // (3 déc.) [{ k, texte, issue }] : SES envois de cette visite, chacun son état
  // (28 déc., v18) Seulement le temps du DÉPÔT : un second message, différent, se met en file à la suite du premier (avant, le bouton ne
  // faisait rien, en silence, tant que le premier attendait). Le vrai doublon reste arrêté par `enVol` et la file (`deja`).
  const [enCours, setEnCours] = React.useState(false);
  const [pourquoi, setPourquoi] = React.useState(false);   // (1er déc., debutant-2) la raison entière, sous « ? »
  // Échec, pas sûr, périmé : le texte reste dans SA bulle, avec « Réessayer » (rien n'est perdu ; rien ne repart seul).
  // (23 déc., `photomessage`) SES photos choisies (aperçu local) ; une phrase courte si l'une ne se prépare pas.
  const [photos, setPhotos] = React.useState([]);
  const [notePh, setNotePh] = React.useState('');
  React.useEffect(() => { setEnvois([]); setEnCours(false); setPhotos([]); setNotePh(''); }, [site, compte, conv]);
  const champ = React.useRef(null);
  const v = usePeutAgir(site, compte, 'repondre', 'file');
  const vPh = usePeutAgir(site, compte, 'photo', 'file');
  const avecPhoto = site === 'vinted' && conv != null && String(conv) !== '';
  // (28 nov., messages-parfaits) La file refuse, mais l'extension de CE navigateur a CE compte dans son onglet (une extension
  // qui ne sait pas recevoir ce geste depuis l'app) : son PANNEAU, ouvert sur CETTE conversation — c'est dit, rien ne part d'ici.
  const vp = usePeutAgir(site, compte, 'repondre', 'panneau');
  const telV4 = useTelephoneV4();
  // Une réponse rapide touchée (src/ReponsesRapidesApp.jsx) remplit CE champ — rien ne part avant « Envoyer ».
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.site === site && String(d.conv) === String(conv) && typeof d.texte === 'string' && champ.current) { d.pris = true; setTexte(d.texte.slice(0, max)); try { if (champ.current) champ.current.focus({ preventScroll: true }); } catch (_) {} } };
    window.addEventListener('vrm:agir-remplir', f);
    return () => window.removeEventListener('vrm:agir-remplir', f);
  }, [site, conv, max]);
  // La pilule suit le texte (1 à 5 lignes), sans saut : la hauteur se mesure après le rendu.
  React.useLayoutEffect(() => { const t = champ.current; if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 132) + 'px'; }, [texte, v.ok]);
  const deposer = async (t) => {
    if (!t || enCours) return;
    setEnCours(true);
    const r = await envoyerGeste({ site, compte, geste: 'repondre', distGeste: 'repondre', args: { conv: String(conv), texte: t } });
    // (3 déc., messages-beaux) Le texte passe du champ à SA bulle « En file » : la bulle dit l'état réel (pas « envoyé » au
    // dépôt) ; un refus de la porte laisse le texte dans le champ.
    setEnvois((l) => [...l.slice(-4), { k: Date.now() + ':' + l.length, texte: t, issue: r }]);
    setEnCours(false);
    if (r.ok) {
      setTexte((x) => (x.trim() === t ? '' : x)); if (onEnvoye) { try { onEnvoye(r); } catch (_) {} }
      // (22 déc., ia-reponses-22dec) ce qui est PARTI (accepté par la porte) : la réponse proposée en apprend (src/messages/ReponseProposee.jsx).
      try { window.dispatchEvent(new CustomEvent('vrm:agir-envoye', { detail: { site, conv: String(conv), texte: t } })); } catch (_) {}
    }
  };
  // (23 déc., `photomessage`) SES photos (+ SON texte) : UNE commande `photo` ; la bulle dit l'état réel (envoi… / envoyé relu / pas parti).
  const deposerPhotos = async (t) => {
    if (enCours || !photos.length) return;
    setEnCours(true); setNotePh('');
    const lot = photos.slice();
    let prep = null; try { prep = await (await import('../messages/PhotosComposer.jsx')).preparerPhotos(lot); } catch (_) { prep = { erreur: tr('msgph.illisible', { n: 1 }) }; }
    if (!prep || prep.erreur) { setNotePh((prep && prep.erreur) || ''); setEnCours(false); return; }
    const r = await envoyerPhotosGeste({ site, compte, conv: String(conv), texte: t, photos: prep.photos });
    setEnvois((l) => [...l.slice(-4), { k: Date.now() + ':' + l.length, texte: t, photos: lot.map((p) => p.src), lot, issue: r }]);
    setEnCours(false);
    if (r.ok) { setPhotos([]); setTexte((x) => (x.trim() === t ? '' : x)); if (onEnvoye) { try { onEnvoye(r); } catch (_) {} } }
  };
  const risques = risquesMessage(texte, site);
  const envoyer = async () => { const t = texte.trim(); if (enCours || !(await messagePermis(t, site))) return; if (photos.length) deposerPhotos(t); else deposer(t); };
  // Une photo pas partie : SES photos reviennent dans la bande et SON texte dans le champ — rien ne repart sans SON toucher.
  const reessayer = (e) => { setEnvois((l) => l.filter((x) => x !== e)); if (e.lot) { setPhotos(e.lot); if (e.texte) setTexte(e.texte); return; } setTexte((x) => (x.trim() === e.texte ? '' : x)); deposer(e.texte); };
  // Une bulle faite dont le texte est arrivé dans le fil relu n'est plus montrée deux fois.
  // Les deux derniers seulement : le pied ne mange pas le fil.
  const visibles = envois.filter((e) => !(dejaDansFil && e.fait && !e.photos && dejaDansFil(e.texte))).slice(-2);
  // (29 déc., revue messages n° 31) La réponse RELUE « faite » (pas seulement déposée) : la mémoire de l'IA n'apprend que de ce qui est
  //    vraiment parti (src/messages/ReponseProposee.jsx écoute `vrm:agir-reponse-faite`) ; un dépôt refusé ensuite n'apprend rien.
  const ouFil = React.useRef({ site, conv }); ouFil.current = { site, conv };
  const surVueBulle = React.useCallback((e, v) => { if (v && v.etat === 'fait' && !e.fait) { e.fait = true; if (onFait.current) { try { onFait.current(); } catch (_) {} }
    if (!e.photos) { try { window.dispatchEvent(new CustomEvent('vrm:agir-reponse-faite', { detail: { site: ouFil.current.site, conv: String(ouFil.current.conv), texte: e.texte } })); } catch (_) {} } } }, []);
  const nom = NOMS_SITES_AGIR[site] || '';
  const attrs = { 'data-agir-composer': site, 'data-agir-compte': String(compte == null ? '' : compte), 'data-agir': v.ok ? 'ok' : 'lecture' };
  const allerA = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
  // (9 déc., v4 maquette 20) Au téléphone, en lecture seule : le MÊME champ « Message » et le rond d'envoi, ÉTEINTS (rien ne
  // bouge quand la porte s'ouvre) ; la raison courte est dite au lecteur d'écran, « Ouvrir Vinted » est dans le « ⋯ » du fil.
  if (!v.ok && telV4) return (
    <div className="vrm-agir-composer vrm-mp-compose vrm-mp-compose-v4ro" {...attrs} id={decrit || undefined}>
      {vp.ok && conv != null ? <BoutonPanneauConv site={site} compte={compte} conv={conv} action="repondre" libelle={tr('mparf.panneau.repondre')}/> : null}
      <div className="vrm-mp-compose-l">
        <textarea rows={1} disabled className="vrm-mp-champ" aria-label={tr('agir.repondre.place', { site: nom })} placeholder={tr('v4.msg.message')} title={phraseCourteRo(v, site)} data-mp-compose-ro="raison" data-mp-raison=""/>
        <button type="button" disabled className="vrm-mp-envoyer vrm-mp-envoyer-v4" aria-label={tr('agir.repondre.envoyer')} data-agir-envoyer={site}><Glyphe nom="send" taille={18}/></button>
      </div>
      <span className="vrm-sr">{phraseCourteRo(v, site)}</span>
    </div>
  );
  if (!v.ok) return (
    <div className="vrm-agir-composer vrm-mp-compose vrm-mp-compose-ro" {...attrs} id={decrit || undefined}>
      {pourquoi ? <p className="vrm-mp-compose-ro-pq" data-mp-raison-entiere="">{texteRaison(v)}</p> : null}
      <div className="vrm-mp-compose-ro-l">
        {/* (2 déc., Julien : « je ne veux plus de texte ») Visible : le cadenas, le geste, « ? ». La phrase (quoi faire) est dite
            au lecteur d'écran et la raison entière sous « ? ». */}
        <span className="vrm-mp-compose-ro-ic" aria-hidden="true"><Glyphe nom="lock" taille={18}/></span>
        <span className="vrm-mp-compose-ro-t vrm-sr" data-mp-compose-ro="raison" data-mp-raison="" title={phraseCourteRo(v, site)}>{phraseCourteRo(v, site)}</span>
        <span className="vrm-mp-compose-ro-vide" aria-hidden="true"/>
        <button type="button" className="vrm-mp-compose-ro-q" aria-expanded={pourquoi ? 'true' : 'false'} aria-label={tr('natif.pourquoi')} data-mp-ro-pourquoi="" onClick={() => setPourquoi((x) => !x)}><span className="vrm-mp-q" aria-hidden="true">?</span></button>
        {v.geste === 'ouvrir-site' && lien ? <a className="vrm-mp-compose-ro-a" href={lien} target="_blank" rel="noreferrer" data-mp-ouvrir={site}>{tr('mpro.ouvrir', { site: nom })}</a>
          : v.geste === 'mettre-a-jour' || v.geste === 'brancher' ? <button type="button" className="vrm-mp-compose-ro-a" data-mp-ro-geste={v.geste} onClick={() => allerA('?tab=extension')}>{tr('deb2.statut.voir')}</button>
          : v.geste === 'ouvrir-comptes' ? <button type="button" className="vrm-mp-compose-ro-a" data-mp-ro-geste={v.geste} onClick={() => allerA('?tab=vintedaccounts')}>{tr('commun.relierCompte')}</button> : null}
        {vp.ok && conv != null ? <BoutonPanneauConv site={site} compte={compte} conv={conv} action="repondre" libelle={tr('mparf.panneau.repondre')}/> : null}
      </div>
    </div>
  );
  return (
    <div className="vrm-agir-composer vrm-mp-compose" {...attrs}>
      {visibles.length ? <div className="vrm-mb-envois" data-mb-envois={visibles.length}>
        {visibles.map((e) => <BulleEnvoi key={e.k} e={e} onVue={surVueBulle} onReessayer={reessayer} desactive={enCours}/>)}
      </div> : null}
      {puces}
      {avecPhoto && photos.length ? <React.Suspense fallback={null}><BandePhotosDiffere photos={photos} desactive={enCours} onRetirer={(k) => setPhotos((l) => l.filter((p) => p.k !== k))}/></React.Suspense> : null}
      {notePh ? <p className="vrm-mph-erreur" role="alert" data-mph-erreur="">{notePh}</p> : null}
      {risques.length ? <p className="vrm-message-risque" role="status" data-message-risque={risques.map((r) => r.code).join(' ')}>{risques[0].texte} · {phraseRisqueMessage(site)}</p> : null}
      <div className="vrm-mp-compose-l">
        {avecPhoto ? <React.Suspense fallback={<span className="vrm-mph-plus-l" aria-hidden="true"/>}><BoutonPhotoDiffere verdict={vPh} raison={phraseCourteRo(vPh, site)} nb={photos.length} photosArticle={photosArticle} desactive={enCours}
          onAjouter={(l) => { setNotePh(''); setPhotos((x) => [...x, ...l].slice(0, 4)); }} onAllerExtension={() => allerA('?tab=extension')}/></React.Suspense> : null}
        <textarea ref={champ} value={texte} onChange={(e) => setTexte(e.target.value.slice(0, max))} rows={1} maxLength={max} className="vrm-mp-champ"
          aria-label={tr('agir.repondre.place', { site: nom })} placeholder={telV4 ? tr('v4.msg.message') : tr('agir.repondre.place', { site: nom })}/>
        <BoutonAgir site={site} compte={compte} geste="repondre" par="file" variante="plein" className="vrm-mp-envoyer" icone={<Glyphe nom="send" taille={18}/>}
          onClick={texte.trim() || photos.length ? envoyer : undefined} attrs={{ 'data-agir-envoyer': site, 'aria-label': tr('agir.repondre.envoyer'), 'data-mp-vide': texte.trim() || photos.length ? undefined : '1', ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}><span className="vrm-sr">{tr('agir.repondre.envoyer')}</span></BoutonAgir>
      </div>
    </div>
  );
}

export const eur = (n) => { const x = Number(n); return Number.isFinite(x) ? x.toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(x) ? 0 : 2 }) : '—'; };

// Les gestes d'une offre Vinted reçue (5.135 → file 5.436) : Accepter vend la paire ⇒ SA confirmation (§2.10) ;
// Refuser part en un toucher ; Proposer N € seulement quand N vient de SON prix mini (`contreOffreMini`).
// (24 nov., lot messages-pro) La paire de gestes d'une carte d'offre de 2026 : « Refuser » (second) et « Accepter N € »
// (LE geste, plein) côte à côte ; « Proposer N € » en geste discret dessous (tertiaire). Mêmes gestes, mêmes data-* ;
// Accepter DEMANDE toujours (il vend la paire). `decrit` : l'id du bandeau « Lecture seule » (la raison n'est pas répétée).
// Le bouton « … dans l'extension » d'une conversation : le panneau de l'extension de CE navigateur, sur CETTE conversation
// (`?vrm=panneau&page=messages&ids={conv}`, lu par l'extension depuis la 5.410), le geste pré-choisi. Rien ne part d'ici.
export function BoutonPanneauConv({ site, compte, conv, action, libelle }) {
  const [dit, setDit] = React.useState('');
  return (
    <span className="vrm-mp-panneau" data-mp-panneau={action}>
      <Bouton variante="teinte" icone={<Glyphe nom="link" taille={15}/>} attrs={{ 'data-mp-panneau-ouvrir': String(conv) }}
        onClick={() => { const u = ouvrirPanneau({ site, compte: String(compte), page: 'messages', ids: [String(conv)], action }); setDit(u ? tr('mparf.panneau.ouvert') : ''); }}>{libelle}</Bouton>
      {dit ? <small className="vrm-agir-issue" role="status" data-mp-panneau-dit="">{dit}</small> : null}
    </span>
  );
}

// (28 nov., messages-parfaits — Julien : « faire une contre-offre DEPUIS L'APP », « jamais sous le plancher sauf si je le force »)
// `plancher` : { c (centimes), de: 'mini' | 'achat' } — le prix mini, sinon ta règle générale (src/reglesAuto.js `plancherBaisse`,
// la règle de la baisse) ; null = aucun plancher connu. « Autre prix » : un montant SAISI par lui, jugé par `prixContreOffre`
// (src/messages/contreOffre.js) ; sous le plancher (ou sans plancher connu) ⇒ rien ne part sans SA case « je le veux quand
// même » ET sa confirmation. `affiche` : le prix de l'annonce (une contre-offre au-dessus n'a pas de sens : refusée, dite).
// (29 nov., 5.463 `accepteroffre` — Julien : « dans les messages pouvoir accepter les offres », « c'est à l'extension d'aller
// appuyer sur accepter, elle doit tout faire ») — « Accepter » est SON toucher puis SA confirmation (« Accepter vend la paire à
// X € ») : l'extension ouvre la conversation dans l'onglet de travail, touche le vrai « Accepter » de Vinted et le VOIT accepté ;
// rien d'autre à faire sur Vinted. Sous son plancher (ou une chute suspecte, `gardePrixRegle` à la main) la feuille le DIT avec le
// chiffre et part avec SA confirmation du prix exact (`confirmeC`). `avisNote` : l'avertissement sur la note de l'acheteur.
// Le geste a sa capacité (`accepteroffre`) : une extension plus ancienne ne le promet pas (bouton éteint, la raison dite).
// (3 déc., messages-beaux) Les mots d'un geste d'offre, par état (le reste : `MOTS_BEAUX`).
export const CLES_GESTE_OFFRE = {
  accepter: { 'agir.suivi.pris': 'beau.offre.acceptation', 'agir.suivi.fait': 'beau.offre.acceptee' },
  refuser: { 'agir.suivi.pris': 'beau.offre.refus', 'agir.suivi.fait': 'beau.offre.refusee' },
};
// (3 déc., messages-beaux 2) Une offre TRANCHÉE ici (la ligne de la commande lue « fait » : jamais sur un simple dépôt, jamais
// sur un échec) : son identité (`oid` = offer_request_id) et le geste. La ligne de cette offre dans le fil prend le même état
// sans attendre la relecture de Vinted (plus de « En attente » sous « Offre acceptée »). Mémoire de la page seulement.
const TRANCHEES = new Map();
const ABONNES_TRANCHEES = new Set();
export function poserOffreTranchee(oid, geste) {
  const k = oid != null ? String(oid) : '';
  if (!k || !['accepter', 'refuser'].includes(geste) || (TRANCHEES.get(k) || {}).geste === geste) return;
  TRANCHEES.set(k, { geste, at: Date.now() });
  for (const f of ABONNES_TRANCHEES) { try { f(); } catch (_) {} }
}
export function useOffreTranchee(oid) {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { ABONNES_TRANCHEES.add(maj); return () => { ABONNES_TRANCHEES.delete(maj); }; }, []);
  return oid != null ? TRANCHEES.get(String(oid)) || null : null;
}
// (24 déc., proposition 108) Toutes les offres tranchées ici, pour CE rendu : rend `(oid) => true` si elle a été ACCEPTÉE (relue
// « fait »). Une offre acceptée met en garde la même offre d'un autre site (src/offresCroisees.js).
export function useOffresAcceptees() {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { ABONNES_TRANCHEES.add(maj); return () => { ABONNES_TRANCHEES.delete(maj); }; }, []);
  return React.useCallback((oid) => ((TRANCHEES.get(String(oid == null ? '' : oid)) || {}).geste === 'accepter'), [TRANCHEES.size]);   // eslint-disable-line react-hooks/exhaustive-deps
}
// La même offre en attente sur un autre site : « aussi en attente » ; une autre acceptée ici : « en garde ». Une ligne, ou rien.
export function LigneOffreCroisee({ autres, garde }) {
  if (garde) return <p className="vrm-mp-offre-raison" data-offre-en-garde={garde.site}>{tr('ofc.enGarde', { site: NOMS_SITES_OFFRE[garde.site] || garde.site })}</p>;
  if (Array.isArray(autres) && autres.length) return <p className="vrm-mp-offre-raison" data-offre-croisee={autres.map((a) => a.site).join(',')}>{tr('ofc.aussi', { sites: [...new Set(autres.map((a) => NOMS_SITES_OFFRE[a.site] || a.site))].join(', ') })}</p>;
  return null;
}
export const NOMS_SITES_OFFRE = { vinted: 'Vinted', vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' };
// Rendu conditionnel dans une boucle (le fil) : `children(t)` reçoit l'offre tranchée ici, sinon null.
export function OffreTrancheeIci({ oid, children }) { const t = useOffreTranchee(oid); return children(t); }
// (7 déc., revue n° 51) LE FILET : l'extension a refusé le geste par SA garde du prix (« garde-confirmer » : un seuil ou
// un plancher que cet appareil n'avait pas encore relu). SON toucher sur « Confirmer N € » redépose le MÊME geste avec
// `confirmeC` = ce prix exact (src/agir/gardeApp.js) — jamais un autre chiffre, jamais rejoué seul.
export function BoutonReconfirmer({ prixC, onClick }) {
  return <Bouton variante="teinte" onClick={onClick} attrs={{ 'data-agir-reconfirmer': String(prixC) }}>{tr('popups.garde.reconfirmer', { prix: eur(prixC / 100) })}</Bouton>;
}
export function GestesOffreVinted({ compte, tx, oid, conv, prix, contre = null, decrit = '', plancher = null, affiche = null, item = null, avisNote = null }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  const vOffre = usePeutAgir('vinted', compte, 'offre', 'file');
  const vAccepter = usePeutAgir('vinted', compte, 'accepter', 'file');
  const vPanneau = usePeutAgir('vinted', compte, 'offre', 'panneau');
  const vContre = usePeutAgir('vinted', compte, 'contre', 'file');
  const prixC0 = Math.round(Number(prix) * 100);
  const base = { site: 'vinted', compte, geste: 'offre', decrit };
  const [enCours, setEnCours] = React.useState(false);   // un geste déposé, pas encore d'issue : aucun second geste sur CETTE offre
  // (3 déc., messages-beaux) Le geste parti (`dernier`) et son issue LUE : « Offre acceptée · 70 € · 14:02 » ou « Refusée · 14:02 »
  // REMPLACE les boutons (plus rien à trancher) ; tant que ce n'est pas fait, les boutons restent, éteints pendant l'envoi.
  const [dernier, setDernier] = React.useState('');
  const [fini, setFini] = React.useState(false);
  const [vueA, setVueA] = React.useState(null);
  const [reconf, setReconf] = React.useState(false);   // (7 déc., n° 51) « Confirmer N € » rouvre LA feuille « Accepter » : SON « Oui » part avec confirmeC = ce prix   // (7 déc., revue n° 51) la dernière issue relue : un refus « confirme ce prix » ⇒ « Confirmer N € »
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setVueA(v); setEnCours(!suiviTermine(v)); if (v.etat === 'fait') setFini(true); }, []);
  React.useEffect(() => { if (fini) poserOffreTranchee(oid, dernier); }, [fini, oid, dernier]);
  const partir = async (distGeste, args, confirme = false) => { if (enCours) return; setEnCours(true); setDernier(distGeste); setVueA(null); const r = await envoyerGeste({ site: 'vinted', compte, geste: distGeste === 'accepter' ? 'accepter' : 'offre', distGeste, args, confirme }); setIssue(r); if (!r.ok) setEnCours(false); };
  const prixC = Math.round(Number(prix) * 100);
  const gardeA = jugerPrixMain({ prixC, actuelC: Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null, plancher });
  const aConfirmer = !gardeA.ok && gardeA.aConfirmer === true;
  const ecartPct = Number(affiche) > 0 && Number(prix) > 0 && Number(prix) < Number(affiche) ? Math.round((1 - Number(prix) / Number(affiche)) * 100) : null;
  const ids = { tx: String(tx), oid: String(oid), ...(conv != null ? { conv: String(conv) } : {}) };
  // (24 déc., proposition 108) La même offre en attente sur un autre site (même N°) : dit ; l'une acceptée ici ⇒ celle-ci en garde.
  const autresSites = useCroisees(`v:${compte}:${tx}:${oid}`);
  const accepteeDe = useOffresAcceptees();
  const gardeSite = fini ? null : enGarde(autresSites, accepteeDe);
  const retenue = useRetenue(item);   // (24 déc., proposition 109) en enchère sur eBay avec enchérisseurs : dit (l'automatique s'arrête)
  return (
    <div className="vrm-agir-offre vrm-mp-gestes" data-agir-offre={String(oid)} data-mb-tranchee={fini ? dernier : undefined} data-mp-contre={!fini && (vContre.ok || vOffre.ok) ? '' : undefined}>
      {fini ? null : <div className="vrm-mp-gestes-l">
        <BoutonAgir {...base} par="file" variante="teinte" className="vrm-mp-refuser" onClick={() => partir('refuser', ids)} attrs={{ 'data-agir-refuser': '' }}>{tr('agir.offre.refuser')}</BoutonAgir>
        <BoutonAgir {...base} geste="accepter" decrit={vOffre.ok ? '' : decrit} par="file" variante="plein" className="vrm-mp-accepter" icone={<Glyphe nom="check" taille={17}/>} bloque={!!gardeSite} onClick={enCours || gardeSite ? undefined : () => setConfirmer(true)} attrs={{ 'data-agir-accepter': String(prix), ...(ecartPct != null ? { 'data-agir-ecart': String(ecartPct) } : {}), ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}>{tr('agir.offre.accepter', { prix: eur(prix) })}</BoutonAgir>
      </div>}
      {/* (16 déc., repris de #2031) Gestes éteints par la porte (extension pas à jour, pas connectée…) ⇒ UNE ligne SUR la carte
          dit pourquoi : la raison du champ de réponse est en bas de l'écran, loin des boutons gris (banc messages-justes). */}
      {!fini ? <LigneOffreCroisee autres={autresSites} garde={gardeSite}/> : null}
      {!fini && retenue ? <p className="vrm-mp-offre-raison" data-offre-retenue={retenue.motif} data-offre-retenue-n={String(retenue.n)}>{tr('ofc.enchere', { n: retenue.n })}</p> : null}
      {!fini && !vOffre.ok ? <p className="vrm-mp-offre-raison" data-agir-offre-raison={vOffre.raison || 'passu'}><PasConnectee verdict={vOffre}/></p> : null}
      {/* (30 nov., 5.472 `contreoffrepage`) La contre-offre : CETTE offre (`oid`), son prix VU (`vuC`), l'article, SA confirmation du
          chiffre sous la garde — l'extension relit le fil, tape SON prix, touche « Proposer », la VOIT partie. */}
      {!fini && (vContre.ok || vOffre.ok) ? <GesteContreOffre site="vinted" compte={compte} offre={prix} affiche={affiche} plancher={plancher} decrit={decrit}
        envoyer={(prixC, confirmeC) => envoyerGeste({ site: 'vinted', compte, geste: 'contre', distGeste: 'contreOffre', args: { tx: String(tx), oid: String(oid), prix: prixC / 100, vuC: prixC0, ...(conv != null ? { conv: String(conv) } : {}), ...(item != null && /^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}), ...(confirmeC ? { confirmeC } : {}) } })}/> : null}
      {!vOffre.ok && vPanneau.ok && conv != null ? <BoutonPanneauConv site="vinted" compte={compte} conv={conv} action="offre" libelle={tr('mparf.panneau.offre')}/> : null}
      <IssueOuSuivi issue={issue} onVue={surVue} cles={CLES_GESTE_OFFRE[dernier] || null} beau={{ forme: 'geste', vars: { prix: eur(prix) }, neutre: dernier === 'refuser' }}/>
      {dernier === 'accepter' && prixAReconfirmer(vueA, prixC) ? <BoutonReconfirmer prixC={prixC} onClick={() => { setReconf(true); setConfirmer(true); }}/> : null}
      {confirmer && vAccepter.ok ? <Feuille ouverte titre={tr('agir.offre.accepter', { prix: eur(prix) })} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={() => { setConfirmer(false); partir('accepter', { ...ids, prix, ...(item != null && /^\d{4,15}$/.test(String(item)) ? { item: String(item) } : {}), ...(aConfirmer || reconf ? { confirmeC: prixC } : {}) }, true); setReconf(false); }}
          attrs={{ 'data-agir-accepter-confirmer': '', ...(aConfirmer ? { 'data-agir-garde': String(prixC) } : {}) }}>{aConfirmer ? tr('agir.offre.ouiA', { prix: eur(prix) }) : tr('agir.offre.confirmerOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-agir-vend={String(prixC)}><b>{tr('agir.offre.vend', { prix: eur(prix) })}</b></p>
        {aConfirmer ? <p className="vrm-agir-feuille-p" data-agir-garde-raison={gardeA.raisons.join(' ')}>{gardeA.raisons.includes('plancher') && gardeA.plancherC ? tr('agir.offre.sousPlancher', { plancher: eur(gardeA.plancherC / 100) }) : tr('agir.offre.chute', { n: gardeA.chutePct != null ? gardeA.chutePct : '—' })}</p> : null}
        {avisNote}
        {retenue ? <p className="vrm-agir-feuille-p" data-agir-retenue={retenue.motif}><b>{tr('ofc.enchere', { n: retenue.n })}</b></p> : null}
        {autresSites && autresSites.length ? <p className="vrm-agir-feuille-p" data-agir-croisee={autresSites.map((a) => a.site).join(',')}><b>{tr('ofc.confirmer', { sites: [...new Set(autresSites.map((a) => NOMS_SITES_OFFRE[a.site] || a.site))].join(', ') })}</b></p> : null}
        <p className="vrm-agir-feuille-p" data-agir-fait-par="">{tr('agir.offre.faitPar')}</p>
      </Feuille> : null}
    </div>
  );
}

// ── (30 nov., ext. 5.472) LA CONTRE-OFFRE, trois sites : le composant vit dans ./ContreOffre.jsx, chargé à la demande
// (1er déc. : ses phrases `contre.*` hors du français du démarrage, audit-francais-differe). Mêmes props, même rendu.
const GesteContreOffreDiffere = lazySur(() => import('./ContreOffre.jsx'));
export function GesteContreOffre(props) {
  return <React.Suspense fallback={null}><GesteContreOffreDiffere {...props}/></React.Suspense>;
}

// ── (1er déc., ext. 5.474 `offreacheteur` — Julien : « faire une offre depuis l'extension, d'accepter etc », « pareil dans vrm ») ──
// « FAIRE UNE OFFRE » à l'acheteur d'une conversation Vinted (aucune offre reçue en attente) : SON prix, jugé (sous le prix
// affiché, plancher ⇒ SA case, garde du prix ⇒ SA confirmation du chiffre), SA confirmation, puis l'extension relit le fil,
// tape SON prix dans « Faire une offre » de Vinted, touche « Proposer » et la VOIT partie. La file : `contreOffre` + `proactif`
// (clé : CETTE conversation à CE prix). `avisNote` : l'avertissement sur la note de l'acheteur, dans la feuille.
export function GesteFaireOffreVinted({ compte, tx, conv, item = null, affiche = null, plancher = null, decrit = '', avisNote = null }) {
  return (
    <div className="vrm-agir-offre vrm-mp-faire-offre" data-agir-faire-offre-conv={String(conv)}>
      <GesteContreOffre mode="offrir" site="vinted" compte={compte} offre={null} affiche={affiche} plancher={plancher} decrit={decrit} avis={avisNote}
        envoyer={(prixC, confirmeC) => envoyerGeste({ site: 'vinted', compte, geste: 'offrir', distGeste: 'contreOffre', args: { tx: String(tx), conv: String(conv), prix: prixC / 100, proactif: true, ...(item != null && /^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}), ...(confirmeC ? { confirmeC } : {}) } })}/>
    </div>
  );
}

// « Republier » d'UNE annonce Vinted depuis l'app (l'atelier de l'extension, `recreerVinted` : coffre → brouillon →
// suppression → en ligne, §3). Il supprime l'ancienne annonce ⇒ SA confirmation, toujours.
export function BoutonRepublierAgir({ compte, id, num = '', libelle = '' }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  return (
    <span className="vrm-agir-repub" data-agir-repub={String(id)}>
      <BoutonAgir site="vinted" compte={compte} geste="republier" par="file" onClick={() => setConfirmer(true)} attrs={{ 'data-agir-republier': String(id) }}>{libelle || tr('agir.republier')}</BoutonAgir>
      {issue ? <span className="vrm-agir-issue" role="status" data-agir-issue={issue.ok ? 'ok' : issue.raison || 'non'}>{issueTexte(issue)}</span> : null}
      {confirmer ? <Feuille ouverte titre={tr('agir.republier')} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={async () => { setConfirmer(false); setIssue(await envoyerGeste({ site: 'vinted', compte, geste: 'republier', distGeste: 'republier', args: { id: String(id) }, confirme: true, num })); }} attrs={{ 'data-agir-republier-confirmer': String(id) }}>{tr('agir.republier.oui')}</Bouton>}>
        <p className="vrm-agir-feuille-p">{tr('agir.republier.confirmer')}</p>
      </Feuille> : null}
    </span>
  );
}

// (30 nov., 5.466 `lbcaccepteroffre` — Julien : « fait pareil pour leboncoin ») LES GESTES D'UNE OFFRE LEBONCOIN : « Refuser »
// (un toucher) et « Accepter N € » (SON toucher puis SA confirmation : « Accepter vend l'article à N € ») — l'extension ouvre
// CETTE conversation (son identifiant) dans un onglet de travail leboncoin.fr, touche le vrai bouton de Leboncoin (appris de
// SON geste à la main) et le VOIT fait à l'écran ; jamais une requête. Sous son plancher (ou une chute suspecte) la feuille le
// DIT avec le chiffre et part avec SA confirmation du prix exact (`confirmeC`). La contre-offre (5.472) : apprise de SA
// contre-offre à la main (rien n'est deviné). Une extension plus ancienne que la capacité : boutons éteints, la raison.
const CLES_SUIVI_LBC = { 'agir.suivi.attente': 'agir.lbc.offre.suivi.attente', 'agir.suivi.pris': 'agir.lbc.offre.suivi.pris', 'agir.suivi.fait': 'agir.lbc.offre.suivi.fait', 'agir.suivi.incertain': 'agir.lbc.offre.suivi.incertain' };
// (30 nov., 5.472 `lbccontreoffre`) + « Contre-offre » : seulement par le geste APPRIS de SA contre-offre à la main
// (`apprisContre` : la ligne `lbc_offres_ui` ; false ⇒ éteint avec le geste à faire une fois ; jamais deviné).
export function GestesOffreLbc({ compte, conv, offre, prix, plancher = null, affiche = null, decrit = '', apprisContre = null }) {
  const [issue, setIssue] = React.useState(null);
  const [confirmer, setConfirmer] = React.useState(false);
  const vAccepter = usePeutAgir('leboncoin', compte, 'accepter', 'file');
  const [enCours, setEnCours] = React.useState(false);
  const [vueA, setVueA] = React.useState(null);
  const [reconf, setReconf] = React.useState(false);   // (7 déc., n° 51) « Confirmer N € » rouvre LA feuille « Accepter » : SON « Oui » part avec confirmeC = ce prix   // (7 déc., revue n° 51) le filet « Confirmer N € »
  const [dernier, setDernier] = React.useState('');
  const [fini, setFini] = React.useState(false);   // (28 déc., v18) l'issue LUE « fait » ⇒ plus rien à trancher, comme Vinted
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setVueA(v); setEnCours(!suiviTermine(v)); if (v.etat === 'fait') setFini(true); }, []);
  React.useEffect(() => { if (fini) poserOffreTranchee(offre, dernier); }, [fini, offre, dernier]);
  const ids = { conv: String(conv), offre: String(offre), prix };
  const partir = async (verbe, args, confirme = false) => { if (enCours) return; setEnCours(true); setDernier(verbe); setVueA(null); const r = await envoyerGeste({ site: 'leboncoin', compte, geste: verbe === 'accepter' ? 'accepter' : 'offre', distGeste: verbe, args, confirme }); setIssue(r); if (!r.ok) setEnCours(false); };
  const prixC = Math.round(Number(prix) * 100);
  const gardeA = jugerPrixMain({ prixC, actuelC: Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null, plancher });
  const aConfirmer = !gardeA.ok && gardeA.aConfirmer === true;
  const base = { site: 'leboncoin', compte, decrit };
  return (
    <div className="vrm-agir-offre vrm-mp-gestes" data-agir-offre-lbc={String(offre)} data-mb-tranchee={fini ? dernier : undefined} data-mp-contre={fini ? undefined : ''}>
      {fini ? null : <><div className="vrm-mp-gestes-l">
        <BoutonAgir {...base} geste="offre" par="file" variante="teinte" className="vrm-mp-refuser" onClick={enCours ? undefined : () => partir('refuser', ids)} attrs={{ 'data-agir-refuser': '', ...(enCours ? { 'aria-busy': 'true' } : {}) }}>{tr('agir.offre.refuser')}</BoutonAgir>
        <BoutonAgir {...base} geste="accepter" par="file" variante="plein" className="vrm-mp-accepter" icone={<Glyphe nom="check" taille={17}/>} onClick={enCours ? undefined : () => setConfirmer(true)} attrs={{ 'data-agir-accepter': String(prix), ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}>{tr('agir.offre.accepter', { prix: eur(prix) })}</BoutonAgir>
      </div>
      <GesteContreOffre site="leboncoin" compte={compte} offre={prix} affiche={affiche} plancher={plancher} appris={apprisContre} decrit={decrit}
        envoyer={(c, confirmeC) => envoyerGeste({ site: 'leboncoin', compte, geste: 'contre', distGeste: 'contreOffre', args: { conv: String(conv), offre: String(offre), prix: c / 100, vuC: prixC, ...(confirmeC ? { confirmeC } : {}) } })}/></>}
      <IssueOuSuivi issue={issue} onVue={surVue} cles={CLES_SUIVI_LBC}/>
      {dernier === 'accepter' && prixAReconfirmer(vueA, prixC) ? <BoutonReconfirmer prixC={prixC} onClick={() => { setReconf(true); setConfirmer(true); }}/> : null}
      {confirmer && vAccepter.ok ? <Feuille ouverte titre={tr('agir.offre.accepter', { prix: eur(prix) })} onFermer={() => setConfirmer(false)}
        pied={<Bouton variante="plein" onClick={() => { setConfirmer(false); partir('accepter', { ...ids, ...(aConfirmer || reconf ? { confirmeC: prixC } : {}) }, true); setReconf(false); }}
          attrs={{ 'data-agir-accepter-confirmer': '', ...(aConfirmer ? { 'data-agir-garde': String(prixC) } : {}) }}>{aConfirmer ? tr('agir.offre.ouiA', { prix: eur(prix) }) : tr('agir.offre.confirmerOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-agir-vend={String(prixC)}><b>{tr('agir.offre.vend.art', { prix: eur(prix) })}</b></p>
        {aConfirmer ? <p className="vrm-agir-feuille-p" data-agir-garde-raison={gardeA.raisons.join(' ')}>{gardeA.raisons.includes('plancher') && gardeA.plancherC ? tr('agir.offre.sousPlancher', { plancher: eur(gardeA.plancherC / 100) }) : tr('agir.offre.chute', { n: gardeA.chutePct != null ? gardeA.chutePct : '—' })}</p> : null}
        <p className="vrm-agir-feuille-p" data-agir-fait-par="">{tr('agir.lbc.offre.faitPar')}</p>
      </Feuille> : null}
    </div>
  );
}

// ── (24 nov., lot agir-tout) LES GESTES LEBONCOIN DEPUIS VRM ─────────────────────────────────────────────────────────
// Le compte d'une annonce Leboncoin, par SON identité (`compte` / `account` / `lbcUser`, « lbc-account: » retiré) ; '' = pas su.
export const compteLbcDe = (r) => String((r && (r.compte || r.account || r.lbcUser)) || '').replace(/^lbc-account:/i, '');
// `confirmer({ titre, desc, ok, danger })` : la boîte de l'app (askConfirm) ; `panneau()` : l'ancien chemin (gardé).
export function pauseLbcAgir(r, { panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte: compteLbcDe(r), geste: 'pause', distGeste: 'pause', args: { id: String(r.id) }, num: String(r.numero || ''), panneau, textes: { issue: issueTexte } });
}
export function supprimerLbcAgir(r, { confirmer, panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte: compteLbcDe(r), geste: 'supprimer', distGeste: 'supprimer', num: String(r.numero || ''), panneau, textes: { issue: issueTexte },
    args: { id: String(r.id), numero: String(r.numero || ''), titre: String(r.titre || r.title || r.subject || '') },
    // SA confirmation « sans retour » (la même exigence que l'extension, `sansRetour`) : sans elle, rien ne part.
    confirmer: () => (typeof confirmer === 'function' ? confirmer({ title: tr('agir.lbc.supprimerTitre', { n: String(r.numero || '') }), desc: tr('agir.lbc.sansRetour'), ok: tr('agir.lbc.supprimerOui'), danger: true }) : Promise.resolve(false)) });
}
export function publierLbcAgir({ id, compte, numero = '' }, { panneau } = {}) {
  return agirOuPanneau({ site: 'leboncoin', compte, geste: 'publier', distGeste: 'publier', args: { id: String(id) }, num: String(numero || ''), panneau, textes: { issue: issueTexte } });
}

// ── (24 nov., lot agir-tout) MODE VACANCES DEPUIS VRM ────────────────────────────────────────────────────────────────
// Par compte Vinted : « Mettre en vacances » / « Retirer » — UNE commande `vacances` (la file ; l'extension lit l'état
// `is_on_holiday` avant, le RELIT après, geste rejoué seulement s'il a été APPRIS sur SON propre geste vinted.fr).
export function VacancesAgir({ comptes = [] }) {
  const [issue, setIssue] = React.useState({});
  const l = (Array.isArray(comptes) ? comptes : []).filter((a) => a && /^\d{1,20}$/.test(String(a.vinted_user_id || '')));
  const partir = async (uid, on) => { const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'vacances', distGeste: 'vacances', args: { vacances: on } }); setIssue((x) => ({ ...x, [uid]: r })); };
  if (!l.length) return null;
  return (
    <div className="vrm-agir-vacances" data-agir-vacances={l.length} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {l.map((a) => { const uid = String(a.vinted_user_id), r = issue[uid]; return (
        <div key={uid} data-agir-vacances-compte={uid} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <b className="vrm-sensible">{a.label || a.login || uid} <BadgeLectureSeule site="vinted" compte={uid}/></b>
          <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <BoutonAgir site="vinted" compte={uid} geste="vacances" par="file" taille="compact" onClick={() => partir(uid, true)} attrs={{ 'data-agir-vacances-on': uid }}>{tr('agir.vacances.on')}</BoutonAgir>
            <BoutonAgir site="vinted" compte={uid} geste="vacances" par="file" taille="compact" variante="texte" onClick={() => partir(uid, false)} attrs={{ 'data-agir-vacances-off': uid }}>{tr('agir.vacances.off')}</BoutonAgir>
          </span>
          {r ? <small className="vrm-agir-issue" role="status" data-agir-issue={r.ok ? 'ok' : r.raison || 'non'}>{issueTexte(r)}</small> : null}
        </div>); })}
    </div>
  );
}

// ── (24 nov., lot agir-tout) « CRÉER SUR VINTED » DEPUIS VRM ──────────────────────────────────────────────────────────
// UN brouillon par fiche (la file `creer` ⇒ `creerVintedFiche`, le chemin du clic : compte de l'onglet, 45/h, N° lié à
// l'identifiant rendu ; IL publie). La fiche voyage LÉGÈRE : ses champs texte et les ADRESSES https de ses photos (une photo
// gardée seulement dans le navigateur ne voyage pas : la fiche est dite « à créer depuis l'ordinateur »).
export function ficheLegere(f) {
  if (!f || typeof f !== 'object') return null;
  const photos = (Array.isArray(f.photos) ? f.photos : []).map((p) => (typeof p === 'string' ? p : p && (p.url || p.src))).filter((u) => typeof u === 'string' && /^https:\/\//.test(u) && u.length <= 600).slice(0, 20);
  if (!photos.length) return null;
  const o = {};
  for (const [k, v] of Object.entries(f)) if (k !== 'photos' && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') && String(v).length <= 4000) o[k] = v;
  o.id = String(f.id || f.numero || ''); o.photos = photos; if (f.filigrane && typeof f.filigrane === 'object') o.filigrane = f.filigrane;   // (1er janv. 2027) SON exception de filigrane voyage avec la fiche
  try { if (JSON.stringify(o).length > 28000) return null; } catch (_) { return null; }
  return o;
}
export function CreerVintedAgir({ fiches = [], onParti = null, avant = null }) {
  const faits = useFaitsAgirA();
  const [issue, setIssue] = React.useState(null);
  // (1er janv. 2027, v25-deux-sens) `sansNumero` : une annonce eBay sans N° VRM, son identité est `vxebay{itemId}` ; `reponses` : ce que VRM a déjà traduit.
  const l = (fiches || []).filter((f) => f && (f.numero || f.sansNumero));
  const reponsesDe = (id) => { const f = l.find((x) => String(x.id) === String(id)); return f && f.reponses && typeof f.reponses === 'object' ? { reponses: f.reponses } : {}; };
  const legeres = l.map(ficheLegere).filter(Boolean);
  const comptes = Object.entries((faits && faits.noms && faits.noms.vinted) || {});
  return (
    <div className="vrm-agir-creer" data-agir-creer={legeres.length} style={{ margin: '0 var(--n-marge, 16px) 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {comptes.map(([uid, nom]) => (
        <BoutonAgir key={uid} site="vinted" compte={uid} geste="creer" par="file" attrs={{ 'data-agir-creer-compte': uid }}
          onClick={async () => { if (avant && !(await avant())) return; const r = await envoyerSerieA('creer', 'creer', legeres.map((f) => ({ site: 'vinted', compte: uid, num: String(f.numero || ''), args: { fiche: f, ...reponsesDe(f.id) } }))); setIssue(r); if (r && r.n && onParti) onParti(r); }}>
          {tr('agir.creer.sur', { n: legeres.length, compte: nom || uid })}</BoutonAgir>))}
      {legeres.length < l.length ? <small data-agir-creer-lourdes={l.length - legeres.length}>{tr('agir.creer.lourdes', { n: l.length - legeres.length })}</small> : null}
      {issue ? <small className="vrm-agir-issue" role="status" data-agir-issue={issue.n ? 'ok' : 'non'}>{issue.n ? tr('agir.baisse.parti', { n: issue.n }) : (texteRaison(issue.verdict) || tr('agir.envoi.base'))}</small> : null}
    </div>
  );
}

// ── (24 nov., lot agir-tout) PUBLIER SUR LEBONCOIN DEPUIS VRM ─────────────────────────────────────────────────────────
// Leboncoin publie au nom du compte de l'onglet : le compte Leboncoin choisi est celui qu'une extension connectée a ouvert
// (la porte, voie file) ; aucun ⇒ le panneau (gardé). `id` : l'identifiant de l'annonce Vinted source (la paire, §5).
export function compteLbcOuvertAgir(faits) {
  const noms = (faits && faits.noms && faits.noms.leboncoin) || {};
  const ids = new Set(Object.keys(noms));
  for (const p of Array.isArray(faits && faits.presences) ? faits.presences : []) for (const c of p.comptes || []) if (c && c.site === 'leboncoin') ids.add(String(c.id).replace(/^lbc-account:/i, ''));
  for (const id of ids) if (agirMaintenantA('leboncoin', id, 'publier', 'file').ok) return id;
  return '';
}
// (1er déc., agir-connecte-partout) Le bouton « Publier sur Leboncoin » : allumé si un compte Leboncoin passe la porte (la file)
// ou si l'extension de CE navigateur a Leboncoin ouvert (le panneau) — sinon éteint d'avance, la ligne courte à côté.
// `onClick` : le geste de l'écran (publierLbcDepuisVrm sur CETTE fiche) — appelé seulement quand la porte dit oui.
// (19 déc., sans-doublons) `sansRaison` : dans la grille « à publier », la ligne courte est dite UNE fois en tête
// (`RaisonPublierLbc`, la même porte) — §7, la même phrase sur chaque carte est UNE phrase ; l'infobulle reste sur chaque bouton.
const porteLbcPublier = (f) => (compteLbcOuvertAgir(f) ? { ok: true } : agirMaintenantA('leboncoin', '*', 'publier', 'panneau'));
export function BoutonPublierLbc({ className = '', onClick, attrs = null, children, sansRaison = false }) {
  const f = useFaitsAgirA();
  const v = porteLbcPublier(f);
  return <><button type="button" className={className} {...attrsPorte(v, 'leboncoin', 'publier')} {...(attrs || {})}
    onClick={v.ok ? onClick : undefined}>{children}</button>{v.ok || sansRaison ? null : <PasConnectee verdict={v}/>}</>;
}
export function RaisonPublierLbc({ attrs = null }) {
  const v = porteLbcPublier(useFaitsAgirA());
  return v.ok ? null : <PasConnectee verdict={v} attrs={attrs}/>;
}
export function publierLbcDepuisVrm(id, { panneau, numero = '' } = {}) {
  const compte = compteLbcOuvertAgir(faitsAgirA());
  if (!compte) { if (typeof panneau === 'function') panneau(); return Promise.resolve({ panneau: true }); }
  return publierLbcAgir({ id, compte, numero }, { panneau });
}

// ── (24 nov., lot agir-tout) eBAY : LE JETON ─────────────────────────────────────────────────────────────────────────
// Jeton expiré ou compte pas relié ⇒ lecture seule : les données eBay restent, une ligne grise dit pourquoi, UN bouton
// « Reconnecter eBay ». Pas su ⇒ rien (les écrans eBay disent déjà leurs refus).
export function EbayLectureSeule({ compte = 'principal', onReconnecter = null }) {
  const v = usePeutAgir('ebay', compte, 'x');
  if (v.ok || (v.raison !== 'ebay-expire' && v.raison !== 'ebay-jeton')) return null;
  return (
    <div className="vrm-agir-ebay" role="status" data-agir-ebay={v.raison} data-agir-compte={String(compte)} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '8px 0', padding: '10px 12px', borderRadius: 12, background: 'var(--n-inactif, rgba(118,118,128,0.12))', color: 'var(--n-encre-2, #6e6e73)' }}>
      <span className="vrm-agir-badge"><span aria-hidden="true" className="vrm-agir-badge-point"/>{tr('agir.badge')}</span>
      <span style={{ flex: 1, minWidth: 160 }}><PasConnectee verdict={v}/></span>
      {onReconnecter ? <Bouton variante="teinte" taille="compact" onClick={onReconnecter} attrs={{ 'data-agir-ebay-reconnecter': '' }}>{tr('agir.ebay.reconnecter')}</Bouton> : null}
    </div>
  );
}
