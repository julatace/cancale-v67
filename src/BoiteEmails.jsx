// ── L'ÉCRAN « E-MAILS » ──────────────────────────────────────────────────────────────────────────────
// (5 nov.) « Un onglet dédié aux e-mails… une vraie boîte de réception » ; (6 nov., v36) lu / non lu, code de
// retrait copiable, piles de rafales, carte « ce qu'il faut savoir », message d'origine dans un cadre isolé ;
// (17 nov.) segments, « Ranger », e-mails à rattacher.
//
// (19 nov., lot emails-mail — Julien : « L'onglet e-mails est absolument catastrophique, les e-mails sont
// moches, et quand je ne clique sur rien tout est regroupé à gauche, condensé. "À traiter · Colis · Ventes"
// peut être en haut et prendre toute la largeur, et après on a le beau mail directement dans l'application. »)
// Refait comme Mail d'Apple, en « VRM natif » (docs/design/NATIF.md, classes `n-mail-*`, src/emails-mail.css) :
//   · le segmenté À traiter · Colis · Ventes · Achats · Tout EN HAUT, sur toute la largeur, puis la recherche ;
//   · la liste : expéditeur (ou plateforme), sujet, ce que VRM a compris en UNE ligne, date ;
//   · SANS sélection, la liste prend toute la place (à l'ordinateur : une rangée par e-mail, colonnes
//     expéditeur | sujet — compris | date) ; un e-mail ouvert ⇒ DEUX volets (liste | lecture) ;
//   · l'e-mail ouvert : en tête « Ce que VRM a compris » (colis, code de retrait en grand, point, date
//     limite, vente / achat relié PAR IDENTITÉ), puis le message d'origine lisible (HTML assaini dans le
//     cadre isolé de src/CadreEmail.jsx, images à la demande, liens dans un nouvel onglet), « Ranger ».
//   · « Relier ma boîte » : le parcours accompagné, une étape par écran (src/RelierMaBoite.jsx).
//
// ⚠️ Lecture : la route existante `/api/email-rattacher?mode=journal` (aucune fonction serverless de plus).
//    Une page = scalaires projetés ; le corps d'UN e-mail se lit sur son clic (`lire=`). Jamais `select=data`.
// ⚠️ Trois états partout : `undefined` en cours · `null` pas su · valeur lue.
// ⚠️ AUCUN HTML n'est rendu dans cet écran : le texte gardé est dessiné en éléments React (`lireCorps`) ;
//    un lien n'est gardé qu'en http(s), ouvert ailleurs (`noopener noreferrer`). Le HTML d'origine ASSAINI
//    (api/_lib/email-html.js) ne vit QUE dans le cadre isolé (src/CadreEmail.jsx), pas en mode stream.
// ⚠️ §5 : un geste (« Voir le colis… ») ne part QUE d'une identité lue ; le N° n'est jamais retrouvé par titre.
// ⚠️ On ne jette rien : « Ranger » est une marque (`vrm_emails_ranges`), les rangés restent en bas de leur vue ;
//    les e-mails qu'aucune adresse de réception n'attribue restent conservés au propriétaire neutre (20 déc. : sans réclamation).
// ⚠️ Au téléphone, la feuille de lecture est OPAQUE dès sa première image.
import { useKopsRelie, allerKops } from './kops/LigneKops.jsx';   // (27 déc.)
import { MarqueSite } from './plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la marque unique
import React, { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RUBRIQUES_BOITE, rubriqueEmail } from '../api/_lib/boite-email.js';
import { expediteurLisible, dateEmail, poidsLisible, ceQueVrmAFait, titreSimple, titreEnClair, groupesParJour, siteExpediteur, ligneEmail, gesteAmbre, monogramme, empiler, groupesParFamille, FAMILLES_EMAIL, carteHeros, gestesEmail, lireCorps, lieuLisible, codeSurLigne, adresseLisible, enClair, titreEnClairLangue } from './boiteEmails.js';
import { requeteJsonBornee } from './requeteJsonBornee.js';
import { LogoTransporteur } from './PastilleTransporteur.jsx';
import { cleTransporteur, nomDuTransporteur } from './transporteursVisuels.js';
import RelierBoite from './RelierBoite.jsx';
import RelierMaBoite from './RelierMaBoite.jsx';
import { phraseARelier } from './relierCompte.js';
import CadreEmail from './CadreEmail.jsx';
import { MarqueNouveau, useNouveautes } from './vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : un e-mail capté pas encore vu (variante forte)
import { streamAllume } from './modeStream.js';
import { prendreDemande, DEMANDE_RECHERCHE } from './rechercheEcran.js';
import { SEGMENTS_EMAILS, filtresDuSegment, segmentDesFiltres, numeroEmail, estRange, separerRanges } from './designV2/messagesV2.js';
import { lectureEmail } from './journalEmail.js';
import { CompteEmailAVerifier } from './ActionsClaires.jsx';
import { useSelectionSerie, CaseSerie, BarreSerie } from './composants/SelectionSerie.jsx';   // (11 nov., lot actions-serie)
import { trierSerie, resumeSerie } from './selectionSerie.js';
import { Bouton, BoutonIcone, Feuille, Groupe, Rangee, Vide, Attente, Plaque, Glyphe, useOrdinateur } from './natif/index.js';
import { tr, nombre, localeCourante } from './i18n/index.js';
import { ChoixCompte, titreCompte } from './natif/ChoixCompte.jsx';   // (4 déc., lot selecteur-comptes) LE choix de compte
import { comptesDesAdresses, rangerComptes } from './choixCompte.js';
import { trj } from './i18n/react.js';
import { nomSecable } from './nomSecable.jsx';
import './natif/refonte-onglets.css';
import './boite-emails.css';   // le cadre du message d'origine et l'ancienne scène (adresse VRM pas ouverte)
import './emails-mail.css';

const PAR_PAGE = 50;
const formeListe = (j) => j && j.ok === true && Array.isArray(j.emails) && j.compteurs && typeof j.compteurs.sur === 'number';
const heure = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? new Date(t).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : ''; };
// (29 déc., revue e-mails #18) Dans la vue « Tout », rangée par nature (aucun titre de jour), la ligne porte son JOUR quand
// ce n'est pas aujourd'hui (heure de Paris) : « 2 déc. », jamais « 14:32 » seul pour un e-mail vieux de trois semaines.
const JourDansLigne = createContext(false);
const jourParis = (t) => new Date(t).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' });
const heureOuJour = (v, avecJour) => {
  const t = Date.parse(v || '');
  if (!Number.isFinite(t) || !avecJour || jourParis(t) === jourParis(Date.now())) return heure(v);
  return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
};
const quandLong = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? new Date(t).toLocaleString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : tr('mail.dateNonLue'); };
const reduitMvt = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
// Une liste qui a plus d'une minute : « Actualiser » devient utile.
const VIEILLE = 60e3;
// (1er déc., coque-logo-nom) Les natures, dans l'ordre où on les cherche.
// (31 déc., Julien : « les mails peuvent être dans l'app pour tout le monde et pas dans l'extension ») + « Litiges » : le rang
// « Remboursements et litiges » de l'ancien onglet de l'extension (le `tri` du serveur, api/_lib/boite-email.js `rangEmail`).
const NATURES_MAIL = ['tout', 'atraiter', 'nonlus', 'ventes', 'colis', 'codes', 'offres', 'achats', 'litiges'];
function raisonPanne(err, statut) {
  try { if (typeof navigator !== 'undefined' && navigator.onLine === false) return tr('mail.panne.horsLigne'); } catch (_) { /* rien */ }
  if (err && err.name === 'AbortError') return tr('mail.panne.delai');
  if (statut === 401 || statut === 403) return tr('mail.panne.session');
  if (err) return tr('mail.panne.connexion');
  return tr('mail.panne.lecture');
}
// Copier un code : le presse-papiers de l'appareil, sinon un champ sélectionné.
async function copier(texte) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(texte); return true; } } catch (_) { /* repli */ }
  try { const t = document.createElement('textarea'); t.value = texte; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (_) { return false; }
}

const Ic = {
  trombone: <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10.5 4.5 5.8 9.2a1.4 1.4 0 0 0 2 2l5-5a2.8 2.8 0 0 0-4-4l-5.2 5.2a4.2 4.2 0 0 0 6 6l4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  copier: <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="7" y="7" width="9.5" height="9.5" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M13 4.5A1.5 1.5 0 0 0 11.5 3h-6A2.5 2.5 0 0 0 3 5.5v6A1.5 1.5 0 0 0 4.5 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>,
  coche: <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  chevron: <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  lieu: <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 17.5s5.5-5 5.5-9.5a5.5 5.5 0 0 0-11 0c0 4.5 5.5 9.5 5.5 9.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><circle cx="10" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>,
  horloge: <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M10 6v4.2l2.8 1.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>,
  lu: <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 6.5 10 11l7-4.5M3.5 5h13a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>,
};

// ── L'AVATAR DE L'EXPÉDITEUR (rond) ─────────────────────────────────────────────────────────────────────
// Le logo du site (fichiers de l'app), le logo du transporteur (celui que l'app montre déjà), sinon un
// monogramme neutre. Jamais une couleur ni un logo inventés.
// (3 déc., lot emails-premium) La SORTE de l'e-mail (sa rubrique, celle du classement : rien n'est redéduit) en petit
// badge d'icône au coin de la marque, comme une pastille d'app : une vente, un achat, un colis, un retrait, une offre.
const ICONE_TYPE = { ventes: 'tag', achats: 'bag', colis: 'box', codes: 'pin', offres: 'euro' };
// (20 déc., emails-utiles) L'icône de chaque famille (« Tout » rangé par ce que VRM a compris).
const ICONE_FAMILLE = { averifier: 'alert', codes: 'pin', arrives: 'check', bordereaux: 'printer', ventes: 'tag', achats: 'bag', colis: 'truck', offres: 'euro', gardes: 'archive' };
function Avatar({ from, grande = false, type = '' }) {
  const marque = <AvatarMarque from={from} grande={grande}/>;
  if (!ICONE_TYPE[type]) return marque;
  return <span className="n-mail-avatar" data-boite-type-ic={type}>{marque}<span className="n-mail-type-ic" aria-hidden="true"><Glyphe nom={ICONE_TYPE[type]} taille={11}/></span></span>;
}
function AvatarMarque({ from, grande = false }) {
  const site = siteExpediteur(from);
  const nom = expediteurLisible(from);
  const tp = site ? '' : cleTransporteur(nom);
  const mono = <span className="n-mail-mono">{monogramme(nom)}</span>;
  // (30 nov., capture de Julien : « un rond gris avec un V mou ») Un site : SA marque, comme une icône d'app.
  // (15 déc., rendu-sites) La marque UNIQUE (src/plateformes/MarqueSite.jsx), à l'encre, sur la tuile neutre de l'avatar : plus
  // de tuile turquoise, orange ni des quatre couleurs d'eBay (« sobre et minimaliste »).
  if (site) return <span className={'n-mail-marque' + (grande ? ' is-grande' : '')} data-marque={site} data-logo-tuile={site} data-stream-libre="" aria-hidden="true"><MarqueSite site={site} taille={grande ? 24 : 20} ton="encre"/></span>;
  return <span className={'n-mail-marque' + (grande ? ' is-grande' : '')} data-marque={tp ? 'transporteur' : 'monogramme'} data-transporteur={tp || undefined} data-stream-libre="" aria-hidden="true">
    {tp ? <LogoTransporteur cle={tp} taille={grande ? 44 : 40} repli={mono}/> : mono}
  </span>;
}

// ── LE CODE DE RETRAIT, COPIABLE D'UN TOUCHER ──────────────────────────────────────────────────────────
// Le code LU dans le résumé ; un toucher le copie (sans espace) et le dit. En mode stream, caché.
function PuceCode({ code, grande = false }) {
  const [copie, setCopie] = useState(false);
  useEffect(() => { if (!copie) return undefined; const t = setTimeout(() => setCopie(false), 1600); return () => clearTimeout(t); }, [copie]);
  const brut = String(code).replace(/\s+/g, '');
  return <button type="button" className={'n-mail-code' + (grande ? ' is-grande' : '')} data-boite-code-copier={brut} data-copie={copie ? '1' : undefined}
    aria-label={copie ? tr('emails.codeCopie', { code: String(code) }) : tr('emails.copierCodeRetrait', { code: String(code) })}
    onClick={async (ev) => { ev.stopPropagation(); setCopie(await copier(brut)); }}>
    {grande ? null : <span className="n-mail-code-chiffres vrm-sensible" data-stream-type="code">{code}</span>}
    <span className="n-mail-code-ic" aria-hidden="true">{copie ? Ic.coche : Ic.copier}</span>
    {grande ? <span className="n-mail-code-mot">{copie ? tr('emails.copie') : tr('mail.copierCode')}</span> : <span className="n-mail-sr" aria-live="polite">{copie ? tr('emails.copie') : ''}</span>}
  </button>;
}

// La photo d'une paire vient de la vente VINTED reliée (`photoDe`) : elle passe par la règle des photos
// Vinted de l'app (`PhotoVinted`, reçue en `Photo`) — jamais un <img> nu (audit-photos-vinted).
const PhotoBoite = createContext(null);
// (26 déc., e-mails dès 9,99 €) Les gestes que l'offre laisse voir (src/abonnement/porteApp.js `gesteEmailMontre`) ; sans filtre, tous.
const GestesPermis = createContext(null);
const useGestes = (e, delies) => { const f = useContext(GestesPermis); const l = e ? gestesEmail(e, delies) : []; return f ? l.filter(f) : l; };
const REMPLIT = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
function PhotoPaire({ src, className, data }) {
  const Photo = useContext(PhotoBoite);
  if (!src || !Photo) return null;
  return <span className={className} {...data}><Photo src={src} loading="lazy" decoding="async" style={REMPLIT}/></span>;
}

// ── « CE QUE VRM A COMPRIS » (en tête de l'e-mail ouvert) ──────────────────────────────────────────────
// Le titre en mots simples (tiré de ce que VRM a rangé, jamais du sujet), puis les faits LUS : code de
// retrait en grand, point, date limite ; ou le montant, l'article, le N° lu ; puis l'objet relié PAR
// IDENTITÉ (le geste) et ce que VRM en a fait.
function Compris({ e, delies, photo, onGeste }) {
  const t = titreSimple(e, delies);
  const h = carteHeros(e, delies);
  const lecture = ceQueVrmAFait(e, delies);
  const gestes = useGestes(e, delies);
  const aVerifier = lecture && (lecture.etat === 'verifier' || lecture.etat === 'incompris');
  // Un nombre, une fois : ce que les faits disent déjà sort de la ligne de détails.
  const dejaDit = (x) => (h && ((h.code && /^code /.test(x)) || (h.lieu && h.lieu.nom && x === (e.resume && e.resume.lieu)) || (h.limite && /avant le /.test(x)) || (h.montant && x.endsWith('€') && x.includes(h.montant.replace(/\s*€$/, ''))) || (h.article && (x === h.article || x === `sur ${h.article}`)) || (h.num && x === `N°${h.num}`)));
  const details = t.details.filter((x) => !dejaDit(x) && !/^code pas encore lu$/.test(x));
  const tp = h.transporteur ? cleTransporteur(h.transporteur) : null;
  const relies = gestesEmail(e, delies).filter((g) => g.ident);   // un geste caché par l'offre n'enlève pas le lien
  // (29 déc., revue #23) chaque identité UNE fois (colis et vente d'un bordereau portent la même) ; le N° déjà gravé sur la
  // plaque n'est pas redit. (#21) Sans identité : trois mots, plus une phrase de vingt.
  const idents = [...new Set(relies.map((g) => enClair(g.ident)))].filter((x) => !(h.num && x === `N°${h.num}`));
  return (
    <section className="n-mail-compris-carte" data-boite-heros={h.genre} data-boite-haut="" data-etat={lecture.etat} aria-label={tr('mail.compris')}>
      <p className="n-mail-compris-sur">{tr('mail.compris')}</p>
      <div className="n-mail-compris-tete">
        {photo ? <PhotoPaire className="n-mail-compris-photo" src={photo} data={{ 'data-boite-photo': '' }}/> : null}
        <div className="n-mail-compris-txt">
          <p className="n-mail-compris-titre" data-boite-compris-titre={t.titre}>{enClair(t.titre)}</p>
          {h.article ? <p className="n-mail-compris-article">{h.article}</p> : null}
          {details.length ? <p className="n-mail-compris-details">{details.map(enClair).join(' · ')}{t.rien ? ` · ${tr('emails.rienFaire')}` : ''}</p> : t.rien ? <p className="n-mail-compris-details">{tr('emails.rienFaire')}</p> : null}
        </div>
        {h.num ? <span className="n-mail-compris-plaque" data-boite-num={h.num}><Plaque numero={h.num} grand/></span> : null}
      </div>
      {h.genre === 'retrait' ? <div className="n-mail-retrait" aria-label={tr('mail.colisRetirer')}>
        <p className="n-mail-fait-lib">{tp ? <LogoTransporteur cle={tp} taille={18} repli={null}/> : null}<span>{tr('mail.codeRetrait')}{tp ? ` · ${nomDuTransporteur(tp)}` : ''}</span></p>
        {h.code
          ? <div className="n-mail-retrait-code" data-boite-code={h.code}><span className="n-mail-retrait-chiffres vrm-sensible" data-stream-type="code">{h.code}</span><PuceCode code={h.code} grande/></div>
          : <p className="n-mail-retrait-sans" data-boite-code="">{tr('mail.codeAbsent')}</p>}
      </div> : null}
      {h.montant || h.lieu || h.limite ? <dl className="n-mail-faits">
        {h.montant ? <div data-boite-montant={h.montant}><dt>{h.montantMot || tr('mail.montant')}</dt><dd>{h.montant}</dd></div> : null}
        {h.lieu ? <div data-boite-lieu=""><dt>{Ic.lieu}<span>{tr('mail.point')}</span></dt><dd><b>{h.lieu.nom}</b>{h.lieu.adresse ? <span>{h.lieu.adresse}</span> : null}</dd></div> : null}
        {h.limite ? <div data-boite-limite={h.limite.jours == null ? '' : h.limite.jours} data-ambre={h.limite.proche ? '1' : undefined}><dt>{Ic.horloge}<span>{h.genre === 'retrait' ? tr('mail.retirerAvant') : tr('emails.envoyerAvant')}</span></dt><dd><b>{h.limite.date}</b>{h.limite.mot ? <span>{h.limite.mot}</span> : null}</dd></div> : null}
      </dl> : null}
      {!e.compte && (e.compteAmbigu || siteExpediteur(e.from) === 'vinted') ? <CompteEmailAVerifier ambigu={e.compteAmbigu} onVerifier={onGeste && onGeste.relier}/> : null}
      {aVerifier ? <div className="n-mail-averif" data-boite-averif="">
        {lecture.raison ? <p><b>{tr('emails.verifier')}</b> {lecture.raison}</p> : null}
        {lecture.geste ? <p><b>{tr('emails.faire')}</b> {lecture.geste}</p> : null}
      </div> : null}
      {gestes.length ? <div className="n-mail-gestes" data-boite-gestes={gestes.length}>
        {gestes.map((g) => <Bouton key={g.k} variante={g.principal ? 'plein' : 'teinte'} large onClick={() => onGeste && onGeste.aller(g)}
          attrs={{ 'data-boite-objet': g.principal ? g.k : undefined, 'data-boite-geste-id': g.k, 'data-boite-ident': g.ident || '' }}>{enClair(g.mot)}</Bouton>)}
      </div> : null}
      <p className="n-mail-compris-fait" data-boite-fait="" data-boite-objet={relies.length ? undefined : 'aucun'}>
        {idents.length ? tr('mail.relie', { ident: idents.join(' · ') }) + ' · ' : ''}{tr('emails.dansVrm')} {lecture.fait}{relies.length ? '' : tr('mail29.relieRien')}
      </p>
    </section>
  );
}

// ── LE MESSAGE D'ORIGINE, EN ÉLÉMENTS REACT (jamais du HTML dans l'écran) ──────────────────────────────
function Morceau({ p }) {
  const t = p.lien ? <a href={p.lien} target="_blank" rel="noopener noreferrer nofollow" data-boite-lien="">{p.t}</a> : p.t;
  return p.gras ? <b>{t}</b> : <>{t}</>;
}
function Corps({ texte, coupe }) {
  const c = useMemo(() => lireCorps(texte), [texte]);
  if (!c || !c.blocs.length) return null;
  const blocs = [];
  let liste = null;
  c.blocs.forEach((b, i) => {
    const contenu = b.parts.map((p, j) => <Morceau key={j} p={p}/>);
    if (b.k === 'li') { if (!liste) { liste = []; blocs.push(<ul key={'l' + i} className="n-mail-msg-liste">{liste}</ul>); } liste.push(<li key={i} data-n={b.n || undefined}>{b.n ? <span className="n-mail-msg-n">{b.n}.</span> : null}<span>{contenu}</span></li>); return; }
    liste = null;
    if (b.k === 'etiquette') blocs.push(<p key={i} className="n-mail-msg-etiq">{contenu}</p>);
    else if (b.k === 'note') blocs.push(<p key={i} className="n-mail-msg-note">{contenu}</p>);
    else blocs.push(<p key={i} className={b.fin ? 'is-fin' : undefined}>{contenu}</p>);
  });
  return <div className="n-mail-msg" data-boite-corps={coupe ? 'extrait' : 'lu'}>
    {blocs}
    {coupe ? <p className="n-mail-doux" data-boite-extrait="">{tr('emails.extraitVrmGarde')}</p> : null}
    {c.pied ? <details className="n-mail-msg-pied" data-boite-mentions=""><summary>{tr('emails.mentionsExpediteur')}</summary><p>{c.pied}</p></details> : null}
  </div>;
}

// Le mode stream, suivi ici (l'évènement que pose l'interrupteur de l'app).
function useStreamIci() {
  const [on, setOn] = useState(() => { try { return streamAllume(); } catch (_) { return false; } });
  useEffect(() => { const f = (ev) => setOn(!!(ev && ev.detail)); window.addEventListener('vrm:stream', f); return () => window.removeEventListener('vrm:stream', f); }, []);
  return on;
}
const appSombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };
// Sa MISE EN PAGE (HTML assaini, cadre isolé, images à la demande) quand elle est gardée, sinon le texte
// remis en forme — et une ligne qui dit pourquoi, s'il y en a une.
function MessageOrigine({ e, stream }) {
  const o = e.origine;
  const texte = typeof e.texte === 'string' && e.texte.trim()
    ? <Corps texte={e.texte} coupe={!!e.texteCoupe}/>
    : <p className="n-mail-doux" data-boite-corps="absent">{tr('emails.texteGardeDans')}</p>;
  if (stream) return <><p className="n-mail-doux" data-boite-origine="stream">{tr('emails.misePageOrigine')}</p>{texte}</>;
  if (o && o.etat === 'garde' && typeof o.html === 'string') return <div data-boite-origine="html"><CadreEmail html={o.html} images={Number(o.images) || 0} sombreEmail={!!o.sombre} appSombre={appSombre()} titre={tr('mail.cadreTitre', { sujet: e.subject || tr('emails.eMailSans') })}/></div>;
  const [cle, note] = o === null ? ['pas-su', tr('mail.origine.pasLue')]
    : o && o.etat === 'trop' ? ['trop', tr('mail.origine.trop', { poids: o.octets ? poidsLisible(o.octets) : '—' })]
    : o && o.raison === 'trop-vieux' ? ['trop-vieux', tr('mail.origine.vieux')]
    : ['texte', ''];
  return <>{note ? <p className="n-mail-doux" data-boite-origine={cle}>{note}</p> : <span hidden data-boite-origine={cle}/>}{texte}</>;
}

// ── LIRE UN E-MAIL ─────────────────────────────────────────────────────────────────────────────────────
function Lecture({ id, entetes, delies, onFermer, onAller, onNum, plein, FermeAuRetour, lu, onLu, photoDe, onRelier, range = null, onRanger = null, libelleFermer = null, phraseAbsent = null, attrs = null }) {
  const [m, setM] = useState(undefined); // undefined en cours · null pas su · {email}
  const [essai, setEssai] = useState(0);
  const titre = useRef(null);
  const stream = useStreamIci();
  useEffect(() => {
    let vivant = true; setM(undefined);
    (async () => {
      try {
        // (6 nov.) `html=1` : la mise en page d'origine, jamais demandée en mode stream.
        const r = await requeteJsonBornee(`/api/email-rattacher?mode=journal&lire=${encodeURIComponent(id)}${stream ? '' : '&html=1'}`, { headers: entetes(), cache: 'no-store' });
        if (!vivant) return;
        setM(r.ok && r.json && r.json.ok === true && r.json.id === id ? { email: r.json.email || null } : null);
      } catch (_) { if (vivant) setM(null); }
    })();
    return () => { vivant = false; };
  }, [id, entetes, essai, stream]);
  // Au téléphone (feuille plein écran), le titre prend le focus ; à l'ordinateur il reste sur la ligne (↑ ↓).
  useEffect(() => { if (plein && m && m.email && titre.current) { try { titre.current.focus({ preventScroll: true }); } catch (_) { /* rien */ } } }, [m, plein]);
  const e = m && m.email;
  const photo = e && photoDe ? photoDe(e) : null;
  const pdfConnu = e && e.resume && e.resume.pdf === 1;
  const gestes = useGestes(e, delies);
  const aller = (g) => (g.k === 'num' ? onNum && onNum(g.num) : onAller && onAller(g.url));
  const contenu = (
    <article className="n-mail-lecture" data-boite-lecture={id} data-plein={plein ? '1' : '0'} aria-label={tr('emails.eMailOuvert')} aria-busy={m === undefined ? 'true' : undefined}>
      <div className="n-mail-lecture-barre" data-boite-barre="">
        <button type="button" className="n-mail-barre-btn" data-boite-fermer="" onClick={onFermer}>{plein && libelleFermer ? <><span className="n-mail-chevron-g" aria-hidden="true">‹</span>{libelleFermer}</> : plein ? <><span className="n-mail-chevron-g" aria-hidden="true">‹</span>{tr('nav.emails')}</> : tr('commun.fermer')}</button>
        <span className="n-mail-barre-droite">
          {e && onRanger ? <button type="button" className="n-mail-barre-btn" data-boite-ranger={range ? 'sortir' : 'ranger'} onClick={() => onRanger(e, !range)}>{range ? tr('v2.mail.sortir') : tr('v2.mail.ranger')}</button> : null}
          {e && lu !== null ? <button type="button" className="n-mail-barre-btn" data-boite-basculer-lu={lu ? 'nonlu' : 'lu'} onClick={() => onLu(e, !lu)}>{lu ? tr('emails.marquerNonLu') : tr('emails.marquerLu')}</button> : null}
        </span>
      </div>
      {m === undefined ? <div className="n-mail-lecture-attente" role="status"><span className="n-mail-sr">{tr('emails.ouvertureEMail')}</span><Attente forme="texte" n={6}/></div> : null}
      {m === null ? <div className="n-mail-etat" role="alert" data-boite-lecture-etat="pas-su"><Vide phrase={tr('mail.passu.email')} detail={tr('mail.lecturePasAboutie')} action={<Bouton onClick={() => setEssai((n) => n + 1)}>{tr('commun.reessayer')}</Bouton>}/></div> : null}
      {m && !e ? <div className="n-mail-etat" data-boite-lecture-etat="absent"><Vide phrase={phraseAbsent || tr('emails.eMailPlus')}/></div> : null}
      {e ? <>
        <header className="n-mail-entete">
          <h2 tabIndex={-1} ref={titre} className="n-mail-sujet-grand" data-boite-titre={titreSimple(e, delies).titre} data-boite-sujet="">{e.subject || tr('emails.eMailSans')}</h2>
          <div className="n-mail-entete-de">
            <Avatar from={e.from} grande/>
            <p className="n-mail-entete-txt">
              <b>{expediteurLisible(e.from)}</b>
              <span>{e.compte ? <span className="vrm-sensible" data-stream-type="compte">{e.compte.nom}</span> : e.compteAmbigu ? tr('emails.plusieursComptes2') : null}{e.compte || e.compteAmbigu ? ' · ' : ''}<time dateTime={dateEmail(e) || ''}>{quandLong(dateEmail(e))}</time></span>
            </p>
          </div>
        </header>
        <Compris e={e} delies={delies} photo={photo} onGeste={{ aller, relier: onRelier }}/>
        <section className="n-mail-origine" aria-label={tr('emails.messageOrigine')} data-boite-gestes-n={gestes.length}>
          <p className="n-mail-section-titre">{tr('emails.messageOrigine')}</p>
          <div className="n-mail-message"><MessageOrigine e={e} stream={stream}/></div>
        </section>
        <section className="n-mail-pieces" data-boite-pieces={e.pieces == null ? 'pas-su' : e.pieces.length}>
          {e.pieces == null
            ? <><p className="n-mail-section-titre">{tr('emails.piecesJointes')}</p><p className="n-mail-doux">{tr('emails.listeNonGardee')}{pdfConnu ? ' ' + tr(e.resume.t === 'achat' ? 'mail.pdfRecu' : 'mail.pdfBordereau') : ''}</p></>
            : e.pieces.length === 0 ? <p className="n-mail-doux">{tr('emails.aucunePieceJointe')}</p>
            : <><p className="n-mail-section-titre">{tr('emails.piecesJointes')}</p><ul className="n-mail-pieces-liste">{e.pieces.map((p, i) => <li key={i} data-boite-piece={p.n}><span className="n-mail-piece-ic" aria-hidden="true">{p.t === 'application/pdf' ? 'PDF' : Ic.trombone}</span><span className="n-mail-piece-nom">{p.n}</span><small>{[p.t === 'application/pdf' ? 'PDF' : p.t, poidsLisible(p.o)].filter(Boolean).join(' · ')}</small></li>)}</ul>
              <p className="n-mail-doux">{gestes.some((g) => g.k === 'colis') ? tr('emails.bordereauImprimeDepuis') : tr('emails.imprimerBordereauRecu')}</p></>}
        </section>
        <p className="n-mail-meta" data-boite-meta="">
          {/* (29 déc., revue #22) l'en-tête dit déjà l'expéditeur, le compte et la date : ici seulement les ADRESSES (de, sur). */}
          <span data-boite-de="">{tr('emails.texte')} <b>{adresseLisible(e.from) || expediteurLisible(e.from)}</b></span>
          <span aria-hidden="true"> · </span>
          <span data-boite-recu="">{tr('emails.recu')} {e.adresses && e.adresses.length ? e.adresses.join(', ') : tr('emails.adresseNonLue')}</span>
        </p>
      </> : null}
    </article>
  );
  if (!plein) return contenu;
  return createPortal(<div className="n-mail-feuille" data-boite-feuille="" role="dialog" aria-modal="true" aria-label={tr('emails.eMailOuvert')} {...(attrs || {})}>{FermeAuRetour ? <FermeAuRetour fermer={onFermer}/> : null}{contenu}</div>, document.body);
}

// ── (28 déc., lot mailpreuve) L'E-MAIL D'UNE PREUVE, OUVERT DEPUIS LE DÉTAIL D'UN COLIS À RETIRER ──────────────────────────
// Julien : « mettre le lien du mail qui a permis de voir que c'était bien ça ». LA MÊME lecture que la boîte (route du journal,
// `lire=<id>`, filtrée par SON owner côté serveur), en feuille plein écran (portail, `FermeAuRetour`) : l'e-mail de CETTE
// identité, jamais un autre. Ni geste vers un objet (on vient du colis), ni « lu / non lu », ni « Ranger ». Absent ⇒ « E-mail
// introuvable » (src/preuvesEmailRetrait.js).
const AUCUN_GESTE = () => false;
export function LectureEmailPreuve({ id, entetes, onFermer, FermeAuRetour }) {
  return (
    <GestesPermis.Provider value={AUCUN_GESTE}>
      <Lecture id={id} entetes={entetes} delies={{}} onFermer={onFermer} plein FermeAuRetour={FermeAuRetour} lu={null}
        libelleFermer={tr('mailpreuve.retour')} phraseAbsent={tr('mailpreuve.introuvable')} attrs={{ 'data-mail-preuve': id, className: 'n-mail-feuille est-preuve' }}/>
    </GestesPermis.Provider>
  );
}

// ── UNE LIGNE (comme Mail) ─────────────────────────────────────────────────────────────────────────────
// L'expéditeur (gras si non lu) et la date ; le sujet ; ce que VRM a compris en UNE ligne (la nature, les
// faits courts, le geste en ambre s'il est proche). À droite, le code de retrait copiable ou la photo.
// Au doigt : glisser à droite = lu / non lu, à gauche = Ranger (rien n'est jamais caché sans un mot).
const SEUIL_GLISSE = 76;
const Ligne = memo(function Ligne({ e, delies, ouvert, lu, photo, onOuvrir, onLu, maintenant, attrsSerie = null, caseSerie = null, range = false, onRanger = null, onAction = null, codeEnTete = false }) {
  // (20 déc., emails-utiles) Ce que l'e-mail CONCERNE, à droite de sa ligne : le geste qu'il permet vers l'article, la vente, l'achat
  // ou le colis relié PAR IDENTITÉ (`gestesEmail`, §5 : rien de retrouvé par titre). Le toucher sur la ligne ouvre l'e-mail brut.
  const gestesLigne = useGestes(e, delies);
  const action = onAction ? (gestesLigne.find((x) => x.principal) || null) : null;
  const r = rubriqueEmail(e);
  const t = titreSimple(e, delies);
  const l = ligneEmail(e, delies, maintenant);
  const g = l.geste;
  const h = heureOuJour(dateEmail(e), useContext(JourDansLigne));
  const res = e.resume && typeof e.resume === 'object' ? e.resume : null;
  const code = codeSurLigne(e);
  const lieu = res && res.lieu ? lieuLisible(res.lieu) : null;
  const lec = lectureEmail(e, delies);
  const num = numeroEmail(lec, res);
  // (3 déc., lot emails-premium) Le n° de SUIVI ou de COMMANDE lu dans l'e-mail (son résumé : `s`, `tx`), en évidence sur sa
  // ligne — tel quel ; un code de retrait garde sa place à droite (il prime).
  const refNo = !code && res ? (typeof res.s === 'string' && res.s ? { k: 'suivi', v: res.s } : (typeof res.tx === 'string' || typeof res.tx === 'number') && String(res.tx) ? { k: 'commande', v: String(res.tx) } : null) : null;
  // (30 nov., capture de Julien) Le TITRE de la rangée est ce qui sert : l'article LU dans l'e-mail (« Blouson en jean »), sinon
  // le sujet ; l'expéditeur, c'est la marque à gauche. L'article n'est donc pas redit dans la ligne d'en dessous.
  const article = res && typeof res.a === 'string' && res.a.trim() ? res.a.trim() : '';
  const titreL = article || e.subject || tr('emails.eMailSans');
  const essentiel = l.essentiel.filter((x) => !(code && /^code /.test(x)) && x !== 'N°' + num && !(article && (x === article || x === 'sur ' + article))).map((x) => (lieu && x === res.lieu ? lieu.nom : x));
  const pasLu = lu === false;
  const ref = useRef(null), fond = useRef(null), geste = useRef(null), glisse = useRef(false);
  const [fondVu, setFondVu] = useState(false);
  const relacher = (ev) => {
    const gs = geste.current; geste.current = null;
    if (!gs || !gs.parti) { if (ev && ev.currentTarget) delete ev.currentTarget.dataset.appui; return; }
    const v = gs.dx / Math.max(1, performance.now() - gs.t0);
    const bascule = gs.dx > SEUIL_GLISSE || (gs.dx > 24 && v > 0.6);
    const el = ref.current;
    if (el) { el.style.transition = reduitMvt() ? 'none' : 'transform .34s cubic-bezier(.32,.72,0,1)'; el.style.transform = ''; }
    if (fond.current) fond.current.dataset.actif = '0';
    if (bascule && gs.gauche) { if (onRanger) onRanger(e, !range); }
    else if (bascule && lu !== null) onLu(e, pasLu);
    setTimeout(() => { glisse.current = false; }, 0);
    setTimeout(() => setFondVu(false), reduitMvt() ? 0 : 360);
  };
  const de = expediteurLisible(e.from);
  // Sans marque (ni site, ni transporteur connu) : le nom de l'expéditeur reste écrit, en tête de la 2e ligne.
  const sansMarque = !siteExpediteur(e.from) && !cleTransporteur(de);
  return <li {...(attrsSerie || {})} className="n-mail-item" data-pas-lu={pasLu ? '1' : undefined} data-ouvert={ouvert ? '1' : undefined}>
    {caseSerie}
    {fondVu && lu !== null ? <span ref={fond} className="n-mail-glisse-fond" aria-hidden="true" data-actif="0" data-sens={geste.current && geste.current.gauche ? 'gauche' : 'droite'}>{Ic.lu}<span>{geste.current && geste.current.gauche ? (range ? tr('v2.mail.sortir') : tr('v2.mail.ranger')) : pasLu ? tr('emails.lu') : tr('emails.nonLu')}</span></span> : null}
    <button ref={ref} type="button" className="n-mail-ligne" data-boite-email={e.id} data-rubrique={r} data-etat={e.etat} data-lu={lu === null ? undefined : lu ? '1' : '0'}
      data-boite-geste={g ? g.k : undefined} data-boite-proche={g && g.proche ? '1' : undefined} data-boite-rien={l.rien ? '1' : undefined} data-boite-a-code={code ? '1' : undefined} data-boite-a-photo={photo ? '1' : undefined} data-v2-range={range ? '1' : undefined} data-v2-num={num || undefined}
      aria-current={ouvert ? 'true' : undefined}
      aria-label={`${pasLu ? tr('mail.nonLuPoint') : ''}${de}. ${e.subject || tr('emails.eMailSans')}. ${titreEnClairLangue(t)}${e.compte ? ', ' + e.compte.nom : ''}${h ? ', ' + h : ''}`}
      onClick={() => { if (glisse.current) return; onOuvrir(e); }}
      onPointerDown={(ev) => { ev.currentTarget.dataset.appui = '1'; if (ev.pointerType === 'touch' && lu !== null) geste.current = { x: ev.clientX, y: ev.clientY, t0: performance.now(), dx: 0, parti: false }; }}
      onPointerMove={(ev) => {
        const gs = geste.current; if (!gs) return;
        const dx = ev.clientX - gs.x, dy = ev.clientY - gs.y;
        if (!gs.parti) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { geste.current = null; delete ev.currentTarget.dataset.appui; return; } if (dx < 10 && !(onRanger && dx < -10)) return; gs.gauche = dx < 0; gs.parti = true; glisse.current = true; setFondVu(true); delete ev.currentTarget.dataset.appui; try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (_) { /* rien */ } }
        const d = gs.gauche ? Math.max(0, -dx) : Math.max(0, dx); const x0 = d <= 96 ? d : 96 + ((d - 96) * 0.35); const x = gs.gauche ? -x0 : x0;
        gs.dx = d;
        ev.currentTarget.style.transition = 'none'; ev.currentTarget.style.transform = `translateX(${x}px)`;
        if (fond.current) fond.current.dataset.actif = d > SEUIL_GLISSE ? '1' : '0';
      }}
      onPointerUp={relacher} onPointerCancel={relacher} onPointerLeave={(ev) => { if (!geste.current) delete ev.currentTarget.dataset.appui; }}>
      <span className="n-mail-point" aria-hidden="true"/>{/* (22 déc., nouveau-fin) non lu = le sujet en GRAS (`data-pas-lu`, dit par l'aria-label), plus un point : le seul point de l'app est « Nouveau ». La place reste (colonne alignée). */}
      <Avatar from={e.from} type={r}/>
      {/* (9 déc., v4 maquette 22) Au téléphone : une tuile d'icône par nature, le sujet, « expéditeur · heure ». */}
      <span className="n-mail-v4-ic" aria-hidden="true"><Glyphe nom={ICONE_TYPE[r] || 'mail'} taille={18}/></span>
      <span className="n-mail-txt">
        <span className="n-mail-de" data-boite-de-ligne=""><span className="n-mail-sujet" data-boite-sujet-ligne="" data-mail-sujet="" data-boite-titre-article={article ? '1' : undefined}><MarqueNouveau genre="emails" id={e.id} t={dateEmail(e)}/>{titreL}</span></span>
        <span className="n-mail-date">{e.pj > 0 ? <span className="n-mail-pj" data-boite-pj={e.pj} aria-label={tr('emails.piecesJointes')}>{Ic.trombone}</span> : null}<time dateTime={dateEmail(e) || ''}>{h}</time></span>
        <span className="n-mail-v4-2" data-mail-v4-2="">{/* (31 déc.) Au téléphone : QUI l'envoie, et SUR QUEL COMPTE (plusieurs comptes mêlés) ; l'heure est à droite du titre ; ce que c'est, le titre du groupe le dit. */}
          <span>{de}</span>{e.compte ? <><span aria-hidden="true">{' · '}</span><span className="vrm-sensible" data-stream-type="compte" data-mail-compte="">{e.compte.nom}</span></> : null}</span>
        <span className="n-mail-milieu">
          <span className="n-mail-compris" data-boite-compris="">
            <span className="n-mail-quoi" data-boite-quoi={l.titre} data-boite-type="" data-mail-nature={r || 'autres'}>{enClair(l.titre)}</span>
            {num ? <span className="n-mail-plaque" data-v2-etiquette={num}><Plaque numero={num}/></span> : null}
            {/* (1er déc., coque-logo-nom) L'APERÇU d'une ligne, comme un client de messagerie : ce que VRM a lu (sinon le sujet quand le
                titre est l'article, sinon l'expéditeur) — jamais une rangée sans aperçu. */}
            <span className="n-mail-essentiel" data-boite-essentiel={essentiel.length || sansMarque ? '' : undefined} data-mail-apercu="">{sansMarque ? <span className="n-mail-de-nom">{de}</span> : null}{essentiel.length ? essentiel.map((x, i) => <span key={i} className={/^(?:de|par) /.test(x) ? 'vrm-sensible' : undefined} data-stream-type={/^(?:de|par) /.test(x) ? 'acheteur' : undefined}>{i || sansMarque ? ' · ' : ''}{enClair(x)}</span>) : sansMarque ? null : <span className="n-mail-apercu-repli">{article && e.subject ? e.subject : de}</span>}</span>
            {g ? <span className="n-mail-geste" data-boite-geste-mot={g.k} data-ambre={gesteAmbre(g) ? '1' : '0'} data-passe={g.passe ? '1' : undefined} data-boite-averifier={g.k === 'verifier' ? '' : undefined}>{enClair(g.mot)}</span> : null}
            {e.compte ? <span className="n-mail-compte vrm-sensible" data-stream-type="compte">{e.compte.nom}</span> : null}
          </span>
          {refNo ? <span className="n-mail-ref" data-boite-ref={refNo.k}><Glyphe nom={refNo.k === 'suivi' ? 'truck' : 'receipt'} taille={13}/><span className="n-mail-ref-mot">{tr(refNo.k === 'suivi' ? 'emails.ref.suivi' : 'emails.ref.commande')}</span><span className="n-mail-ref-n vrm-sensible" data-stream-type="code">{refNo.v}</span></span> : null}
        </span>
      </span>
      {!code && photo ? <PhotoPaire className="n-mail-vignette" src={photo} data={{ 'data-boite-vignette': '' }}/> : null}
    </button>
    {code && !codeEnTete ? <PuceCode code={code}/> : null}
    {!code && action ? <button type="button" className="n-mail-action" data-mail-ligne-action={action.k} data-mail-ident={action.ident || ''} aria-label={enClair(action.mot)}
      title={action.ident ? tr('mail.relie', { ident: enClair(action.ident) }) : undefined}
      onClick={(ev) => { ev.stopPropagation(); onAction(action); }}>
      <span className="n-mail-action-mot">{enClair(action.mot)}</span><span className="n-mail-action-chevron" aria-hidden="true">›</span>
    </button> : null}
  </li>;
});

// ── LES CODES DE RETRAIT EN TÊTE, AU TÉLÉPHONE (26 déc.) ── comme les achats à retirer (style validé par Julien) : la photo (l'achat relié
// PAR IDENTITÉ, sinon la marque de l'expéditeur) à côté du code en gros, à faire glisser. Le code LU dans l'e-mail (`codeSurLigne`),
// son délai pas passé (sans délai lu : un e-mail de moins de 8 jours) ; un code une fois. Toucher le code le copie, le bas ouvre l'e-mail.
function codesEnTete(emails, delies, maintenant) {
  const vus = new Set(), L = [];
  for (const e of emails || []) {
    const code = codeSurLigne(e); if (!code || vus.has(code)) continue;
    const h = carteHeros(e, delies, maintenant); const t = Date.parse(dateEmail(e) || '');
    if (h.limite && h.limite.jours != null ? h.limite.passe : !(maintenant - t < 8 * 864e5)) continue;
    vus.add(code); L.push({ e, code, h });
  }
  return L;
}
function CarteCode({ x, photo, onOuvrir }) {
  const { e, code, h } = x;
  const [copie, setCopie] = useState(false);
  useEffect(() => { if (!copie) return undefined; const t = setTimeout(() => setCopie(false), 1600); return () => clearTimeout(t); }, [copie]);
  const brut = String(code).replace(/\s+/g, '');
  const lieu = h.lieu && h.lieu.nom ? h.lieu.nom : expediteurLisible(e.from);
  return <div className="ro-mc" data-ro-code={e.id} data-photo={photo ? '' : undefined}>
    <button type="button" className="ro-mc-code" onClick={async () => setCopie(await copier(brut))} data-boite-code-copier={brut} data-copie={copie ? '1' : undefined} aria-label={copie ? tr('emails.codeCopie', { code: String(code) }) : tr('emails.copierCodeRetrait', { code: String(code) })}>
      <span className="ro-mc-photo" aria-hidden="true">{photo ? <PhotoPaire className="ro-mc-img" src={photo}/> : <Avatar from={e.from} grande type={rubriqueEmail(e)}/>}</span>
      <span className="ro-mc-droite"><b className="vrm-sensible" data-stream-type="code" data-large={((l) => (l <= 4 ? 'g' : l <= 7 ? 'm' : 'p'))(Math.max(...String(code).split(/\s+/).map((y) => y.length)))}>{code}</b><small>{copie ? tr('emails.copie') : tr('mail.copierCode')}</small></span>
    </button>
    <button type="button" className="ro-mc-pied" onClick={() => onOuvrir(e)} data-ro-code-ouvrir={e.id} data-boite-email={e.id} aria-label={tr('ro.mail.ouvrir') + ' · ' + lieu}>
      <b>{lieu}</b>{h.limite && h.limite.date ? <span>{tr('ro.mail.jusquau', { d: enClair(h.limite.date) })}</span> : null}</button>
  </div>;
}

// Une PILE : une rafale d'e-mails identiques, en une ligne qui se déplie.
function Pile({ p, rendre, deplie, onDeplier, lus, delies, maintenant }) {
  const e = p.emails[0];
  const l = ligneEmail(e, delies, maintenant);
  const nonLus = p.emails.filter((x) => lus(x) === false).length;
  const h1 = heureOuJour(dateEmail(e), useContext(JourDansLigne));
  return <li className="n-mail-item n-mail-pile" data-boite-pile={p.emails.length} data-deplie={deplie ? '1' : '0'} data-pas-lu={nonLus ? '1' : undefined}>
    <button type="button" className="n-mail-ligne" data-boite-pile-tete="" data-boite-rien={l.rien ? '1' : undefined} aria-expanded={deplie} onClick={onDeplier}
      aria-label={tr('mail.pile', { titre: enClair(l.titre), n: p.emails.length })}>
      <span className="n-mail-point" aria-hidden="true"/>
      <span className="n-mail-pile-avatar" aria-hidden="true"><Avatar from={e.from}/><span className="n-mail-pile-n">{p.emails.length}</span></span>
      <span className="n-mail-txt">
        <span className="n-mail-de"><span className="n-mail-sujet">{tr('mail.pileSujet', { n: p.emails.length })}</span></span>
        <span className="n-mail-v4-2">{enClair(l.titre)}</span>
        <span className="n-mail-date"><time>{h1}</time><span className="n-mail-pile-chevron" aria-hidden="true">{Ic.chevron}</span></span>
        <span className="n-mail-milieu">
          <span className="n-mail-compris"><span className="n-mail-quoi" data-boite-quoi={l.titre} data-boite-type="">{enClair(l.titre)}</span>{l.essentiel.length ? <span className="n-mail-essentiel">{l.essentiel.map(enClair).join(' · ')}</span> : null}{l.geste ? <span className="n-mail-geste" data-ambre={gesteAmbre(l.geste) ? '1' : '0'}>{enClair(l.geste.mot)}</span> : null}</span>
        </span>
      </span>
    </button>
    {deplie ? <ul className="n-mail-pile-liste">{p.emails.map(rendre)}</ul> : null}
  </li>;
}

// ── LES COMPTES DONT LES E-MAILS N'ARRIVENT PAS (6 nov.) ───────────────────────────────────────────────
// (30 nov., capture de Julien : « Reli / er » sur deux lignes, la même phrase longue sur chaque compte, la moitié de l'écran à
// chaque visite) UNE rangée compacte : un compte ⇒ son nom et « Relier » (le pas-à-pas, d'un toucher) ; plusieurs ⇒ « 3 comptes à
// relier » qui ouvre une feuille, une rangée par compte (le pseudo, UN chiffre court). La preuve entière (`phraseARelier`) reste le
// nom accessible de chaque rangée : rien n'est perdu, rien n'est répété à l'écran.
const courtARelier = (c) => (c.nSansEmail > 0 ? tr('emails.arelier.ventes', { n: c.nSansEmail }) : c.jours != null ? tr('emails.arelier.jours', { n: c.jours }) : tr('emails.arelier.jamais'));
const IconeRelier = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M8.6 11.4a3 3 0 0 0 4.2 0l2.8-2.8a3 3 0 0 0-4.2-4.2l-1 1M11.4 8.6a3 3 0 0 0-4.2 0l-2.8 2.8a3 3 0 0 0 4.2 4.2l1-1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
// Le geste « Relier », DANS la rangée (la rangée entière se touche : jamais un bouton dans un bouton), sur une ligne.
const MotRelier = () => <span className="n-mail-arelier-geste" aria-hidden="true"><IconeRelier/><span>{tr('emails.relierCourt')}</span></span>;
// (27 déc., Julien) Kops dans « Comptes à relier » : une rangée sobre, relié ou pas relié, vers la mise en route existante (Comptes).
function RangeeKops() {
  const relie = useKopsRelie();
  return <button type="button" className="n-mail-arelier-rangee" data-arelier-kops={relie === undefined ? 'lecture' : relie === null ? 'pas-su' : relie ? 'relie' : 'non'} onClick={allerKops}>
    <span className="n-mail-arelier-qui"><b className="n-mail-arelier-nom">{tr('kops.titre')}</b><span className="n-mail-arelier-pourquoi">{relie === undefined || relie === null ? '—' : tr(relie ? 'lk.relie' : 'lk.pasRelie')}</span></span>
    <span className="n-mail-arelier-chevron" aria-hidden="true">{Ic.chevron}</span>
  </button>;
}
function ARelier({ comptes, onRelier }) {
  const [feuille, setFeuille] = useState(false);
  if (!Array.isArray(comptes) || !comptes.length) return null;
  const n = comptes.length;
  const seul = n === 1 ? comptes[0] : null;
  const decrit = (c) => `${trj('emails.relierBoite', { login: c.login })} — ${phraseARelier(c)}`;
  return <>
    <button type="button" className="n-mail-arelier" data-boite-a-relier={n} data-boite-a-relier-compte={seul ? seul.uid : undefined} data-boite-relier-compte={seul ? seul.uid : undefined}
      aria-label={seul ? decrit(seul) : tr('emails.arelier.ligne', { n })} aria-haspopup={seul ? undefined : 'dialog'}
      onClick={() => (seul ? onRelier(seul.uid) : setFeuille(true))}>
      <span className="n-mail-arelier-ic" aria-hidden="true"><Glyphe nom="mail" taille={20}/></span>{/* (29 déc., revue #44) plus de point : le seul point de l’app est « Nouveau » */}
      <span className="n-mail-arelier-qui">
        <span className="n-mail-arelier-titre">{seul ? <span className="vrm-sensible" data-stream-type="compte">{seul.login}</span> : tr('emails.arelier.ligne', { n })}</span>
        <span className="n-mail-arelier-pourquoi">{seul ? courtARelier(seul) : tr('emails.arelier.sous')}</span>
      </span>
      {seul ? <MotRelier/> : <span className="n-mail-arelier-chevron" aria-hidden="true">{Ic.chevron}</span>}
    </button>
    {seul ? null : <Feuille ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('emails.arelier.feuille')} className="n-mail-arelier-feuille" attrs={{ 'data-v2-mail-arelier-feuille': String(n) }}>
      <Groupe pied={tr('emails.arelier.pourquoi')}>
        {comptes.map((c) => <button key={c.uid} type="button" className="n-mail-arelier-rangee" data-boite-a-relier-compte={c.uid} data-boite-relier-compte={c.uid} aria-label={decrit(c)}
          onClick={() => { setFeuille(false); onRelier(c.uid); }}>
          <span className="n-mail-arelier-qui"><b className="n-mail-arelier-nom vrm-sensible" data-stream-type="compte">{c.login}</b><span className="n-mail-arelier-pourquoi">{courtARelier(c)}</span></span>
          <MotRelier/>
        </button>)}
        <RangeeKops/>
      </Groupe>
    </Feuille>}
  </>;
}

// (20 déc., décision de Julien) Plus d'« e-mails à rattacher » ni de « C'est à moi » : un e-mail appartient
// au vendeur de l'ADRESSE DE TRANSFERT qui lui est attribuée ; ce qu'aucune n'attribue reste conservé, sans geste.

// ── LA BOÎTE ───────────────────────────────────────────────────────────────────────────────────────────
function Boite({ headers, delies, onAller, onNum, FermeAuRetour, onRelier, tete = null, ecrireLus, photoDe, ranges = null, onRanger = null }) {
  const [feuille, setFeuille] = useState(false);
  const [rubrique, setRubrique] = useState('');
  const [adresse, setAdresse] = useState('');
  const [aVerif, setAVerif] = useState(false);
  const [nonLus, setNonLus] = useState(false);
  const [tri, setTri] = useState('');   // (31 déc.) '' · 'litiges' (le tri fin du serveur)
  const [saisie, setSaisie] = useState('');
  const [cherche, setCherche] = useState('');
  useEffect(() => { const t = setTimeout(() => setCherche(saisie.trim().length >= 2 ? saisie.trim() : ''), 150); return () => clearTimeout(t); }, [saisie]);
  const [pages, setPages] = useState(undefined);
  const [lecture, setLecture] = useState(false);
  const [ouvert, setOuvert] = useState('');
  const [panne, setPanne] = useState('');
  // Un e-mail choisi dans la loupe (src/rechercheEcran.js) : il s'ouvre ici, par l'id de SA ligne.
  useEffect(() => { const f = () => { const id = prendreDemande('email'); if (id) setOuvert(id); }; f(); window.addEventListener('vrm:recherche-ouvrir', f); return () => window.removeEventListener('vrm:recherche-ouvrir', f); }, []);
  const [luA, setLuA] = useState(0);
  const [vieille, setVieille] = useState(false);
  const [deplies, setDeplies] = useState(() => new Set());
  const [lusLocaux, setLusLocaux] = useState(() => new Map());
  const [avis, setAvis] = useState('');
  // Deux volets à l'ordinateur (≥ 1024, la règle de la coque) ; en dessous, la lecture est une feuille.
  const large = useOrdinateur();
  // (9 déc., v4 maquette 22) Au téléphone : le « ⋯ » de la barre du haut (`vrm:v4-plus`) ouvre la feuille ; la recherche s'ouvre de là.
  const [chercheV4, setChercheV4] = useState(false);
  useEffect(() => {
    if (large) return undefined;
    const f = (ev) => { if (ev.defaultPrevented || !ev.detail || ev.detail.tab !== 'emails') return; ev.preventDefault(); setFeuille(true); };
    window.addEventListener('vrm:v4-plus', f);
    return () => window.removeEventListener('vrm:v4-plus', f);
  }, [large]);
  useEffect(() => { if (!avis) return undefined; const t = setTimeout(() => setAvis(''), 2600); return () => clearTimeout(t); }, [avis]);
  const gen = useRef(0);
  const auth = useRef(headers); auth.current = headers;
  const entetes = useCallback(() => (auth.current ? auth.current() : {}), []);
  const charger = useCallback(async (page = 0) => {
    const g = ++gen.current;
    setLecture(true);
    if (page === 0) { setPages(undefined); setPanne(''); }
    let statut = 0;
    try {
      const q = new URLSearchParams({ mode: 'journal', page: String(page), parPage: String(PAR_PAGE) });
      if (rubrique) q.set('boite', rubrique); if (adresse) q.set('adresse', adresse);
      if (aVerif) q.set('etat', 'a-verifier'); if (cherche) q.set('cherche', cherche); if (nonLus) q.set('nonlus', '1'); if (tri) q.set('tri', tri);
      const r = await requeteJsonBornee(`/api/email-rattacher?${q}`, { headers: entetes(), cache: 'no-store' });
      statut = r.status;
      if (g !== gen.current) return;
      if (!r.ok || !formeListe(r.json)) { if (page === 0) { setPages(null); setPanne(raisonPanne(null, statut)); } else setPages((p) => (p ? { ...p, suiteKO: true } : p)); return; }
      // (29 déc., revue #31) une page redonnée (le serveur a sa dernière page) n'est jamais une suite : on s'arrête et on le dit.
      const j = { ...(Number(r.json.page) !== page ? { ...r.json, suite: false, plafond: true } : r.json), duCompte: adresse || '' };   // (#11) le compte de CES nombres
      setPages((p) => (page === 0 || !p ? j : { ...j, compteurs: p.compteurs, emails: [...p.emails, ...j.emails.filter((x) => !p.emails.some((y) => y.id === x.id))] }));
      if (page === 0) { setLuA(Date.now()); setVieille(false); }
    } catch (err) { if (g === gen.current) { if (page === 0) { setPages(null); setPanne(raisonPanne(err, statut)); } else setPages((p) => (p ? { ...p, suiteKO: true } : p)); } }
    finally { if (g === gen.current) setLecture(false); }
  }, [rubrique, adresse, aVerif, cherche, nonLus, tri, entetes]);
  useEffect(() => { charger(0); }, [charger]);
  useEffect(() => {
    if (!luA) return undefined;
    const voir = () => { if (Date.now() - luA >= VIEILLE) setVieille(true); };
    const t = setTimeout(voir, Math.max(0, VIEILLE - (Date.now() - luA)) + 50);
    document.addEventListener('visibilitychange', voir); window.addEventListener('focus', voir);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', voir); window.removeEventListener('focus', voir); };
  }, [luA]);
  // (16 nov.) Un e-mail vient d'être rangé chez le serveur : « Actualiser » paraît — la liste n'est relue
  // que sur SON geste (rien ne bouge sous ses yeux pendant qu'il lit).
  useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && Array.isArray(d.quoi) && d.quoi.some((q) => q && q.quoi === 'emails')) setVieille(true); };
    window.addEventListener('vrm:neuf', f);
    return () => window.removeEventListener('vrm:neuf', f);
  }, []);
  const [adressesLues, setAdresses] = useState(null);
  const adresses = adressesLues || (pages && Array.isArray(pages.adresses) ? pages.adresses : null);
  useEffect(() => { if (pages && Array.isArray(pages.adresses)) setAdresses(pages.adresses); }, [pages]);
  const c = pages && pages.compteurs;
  const parR = c && c.parRubrique && typeof c.parRubrique === 'object' ? c.parRubrique : null;
  const lusSus = !!(pages && pages.lus === 'lu');
  const luDe = useCallback((e) => (lusLocaux.has(e.id) ? lusLocaux.get(e.id) : (typeof e.lu === 'boolean' ? e.lu : null)), [lusLocaux]);
  // (29 déc., revue #52) « Tout marquer lu » sans filtre marque TOUT jusqu'au plus récent : le compteur ne garde pas les non-lus
  // pas chargés — seuls comptent ceux remis en non lu depuis.
  const [toutLuJusqua, setToutLuJusqua] = useState('');
  const nNonLus = useMemo(() => {
    if (toutLuJusqua && pages && pages.dernierAt === toutLuJusqua) return ((pages && pages.emails) || []).filter((e) => lusLocaux.get(e.id) === false).length;
    if (!c || !Number.isFinite(c.nonLus)) return null;
    let n = c.nonLus;
    for (const e of (pages && pages.emails) || []) if (lusLocaux.has(e.id) && typeof e.lu === 'boolean' && lusLocaux.get(e.id) !== e.lu) n += lusLocaux.get(e.id) ? -1 : 1;
    return Math.max(0, n);
  }, [c, pages, lusLocaux, toutLuJusqua]);
  const ecrire = useRef(ecrireLus); ecrire.current = ecrireLus;
  const poserLu = useCallback((liste, valeur, gestes) => {
    setLusLocaux((m) => { const n = new Map(m); for (const e of liste) n.set(e.id, valeur); return n; });
    if (!ecrire.current) return;
    Promise.resolve(ecrire.current(gestes)).then((ok) => { if (!ok) setAvis(tr('emails.enregistreAutresAppareils')); }).catch(() => setAvis(tr('emails.enregistreAutresAppareils')));
  }, []);
  const onLu = useCallback((e, valeur) => poserLu([e], valeur, [{ k: valeur ? 'lu' : 'nonlu', id: e.id, at: e.at }]), [poserLu]);
  const ouvrir = useCallback((e) => { setOuvert(e.id); if (luDe(e) === false) onLu(e, true); }, [luDe, onLu]);
  const filtreActif = !!(rubrique || adresse || aVerif || cherche || nonLus || tri);
  const toutMarquerLu = () => {
    const charges = ((pages && pages.emails) || []).filter((e) => luDe(e) === false);
    if (!filtreActif && pages && pages.dernierAt) { poserLu(charges, true, [{ k: 'tout', jusqua: pages.dernierAt }]); setToutLuJusqua(pages.dernierAt); }
    else if (charges.length) poserLu(charges, true, charges.map((e) => ({ k: 'lu', id: e.id, at: e.at })));
    setAvis(filtreActif ? tr('mail.marquesLus', { n: charges.length }) : tr('mail.toutLu'));
  };
  const maintenant = useMemo(() => Date.now(), [pages]);
  useNouveautes('emails', pages && Array.isArray(pages.emails) ? pages.emails.map((e) => ({ id: e.id, t: dateEmail(e) })) : null);   // (21 déc.) le nombre pour le menu
  // Comme Mail : pendant que la boîte cherche chez VRM, les e-mails DÉJÀ lus qui contiennent le mot se montrent.
  const motLocal = saisie.trim().length >= 2 && saisie.trim() !== cherche ? saisie.trim().toLowerCase() : '';
  const groupes = useMemo(() => {
    if (!(pages && Array.isArray(pages.emails))) return [];
    const l = motLocal ? pages.emails.filter((e) => [e.subject, e.from, e.compte && e.compte.nom, JSON.stringify(e.resume || {})].join(' ').toLowerCase().includes(motLocal)) : pages.emails;
    // (20 déc., emails-utiles) La vue « Tout » (aucun filtre, aucune recherche) se range par ce que VRM a compris ; un filtre
    // ou une recherche garde l'ordre par jour (une seule nature : le jour est ce qui sert).
    if (!rubrique && !aVerif && !nonLus && !tri && !cherche && !motLocal) return groupesParFamille(l, delies).map((g) => ({ ...g, mot: tr('mail.famille.' + g.famille), items: empiler(g.emails, delies, maintenant) }));
    return groupesParJour(l).map((g) => ({ ...g, items: empiler(g.emails, delies, maintenant) }));
  }, [pages, delies, maintenant, motLocal, rubrique, aVerif, nonLus, tri, cherche]);
  // Rangés à part (mêmes e-mails, même ordre), repliés en bas de LEUR vue.
  const { groupesV, rangesV } = useMemo(() => {
    const tous = [];
    const gs = groupes.map((g) => { const { visibles, ranges: rr } = separerRanges(g.items, ranges); tous.push(...rr); return { ...g, items: visibles }; });
    return { groupesV: gs, rangesV: tous };
  }, [groupes, ranges]);
  // (4 déc., lot selecteur-comptes — Julien : « Une liste comme ça n'est pas possible ») Les adresses de réception deviennent
  // des COMPTES par identité (le registre lu par la route : `comptes`), sous leur pseudo ; les adresses qu'aucun compte présent
  // ne reçoit vont à part (« Adresses non reliées »). La valeur filtrée reste l'ADRESSE (c'est elle que la route sait filtrer).
  const choixAdr = useMemo(() => comptesDesAdresses(adresses), [adresses]);
  const nomCompte = (adr) => { const r = rangerComptes(choixAdr.comptes, []); const c = r.groupes.flatMap((g) => g.comptes).find((x) => x.valeur === adr); return c ? titreCompte(c) : adr; };
  const libelleCompte = (a) => nomCompte(a.adresse);
  const choixCompte = Array.isArray(adresses) && (adresses.length > 1 || (adresse && adresses.length > 0));
  const filtre = !!(cherche || aVerif || nonLus || tri);
  // (6 nov.) Les rubriques ne portent leur nombre que s'il est COMPLET (la route compte les 200 derniers).
  const complet = !!(c && parR && !c.plus);
  // Les nombres des segments : relevés sur la vue « Tout » (sans filtre), gardés quand un segment filtre.
  const nombres = useRef(null);
  // (29 déc., revue #11) …et ceux d'UN compte : un autre compte choisi (rubrique ou « À traiter » active) relève les siens, jamais
  // ceux de l'ancien compte gardés. La route suit le compte pour ses compteurs, pas la rubrique.
  const compteDesNombres = pages ? (pages.duCompte || '') : null;
  if (nombres.current && compteDesNombres != null && nombres.current.compte !== compteDesNombres) nombres.current = null;
  if (c && compteDesNombres != null && (!filtre || !nombres.current) && (!rubrique || !nombres.current)) nombres.current = { compte: compteDesNombres, tout: complet ? c.sur : null, colis: complet && Number.isFinite(parR.colis) ? parR.colis : null, ventes: complet && Number.isFinite(parR.ventes) ? parR.ventes : null,
    achats: complet && Number.isFinite(parR.achats) ? parR.achats : null, codes: complet && Number.isFinite(parR.codes) ? parR.codes : null, offres: complet && Number.isFinite(parR.offres) ? parR.offres : null, atraiter: c.aVerifier > 0 ? c.aVerifier : (Number.isFinite(c.aVerifier) ? 0 : null), plus: !!c.plus };
  const motRubrique = (RUBRIQUES_BOITE.find((x) => x.id === rubrique) || {}).mot || '';
  const vide = pages && pages.emails.length === 0;
  // (29 déc., revue #20) la boîte vide SANS filtre porte « Relier ma boîte » en plein : ni la rangée d'outils ni la rangée
  // « Ma boîte » ne le redisent.
  const videRelier = !!(vide && !cherche && !nonLus && !aVerif && !adresse && !rubrique && !tri);
  // La suite se charge au défilement (une sentinelle en bas de la liste).
  const sentinelle = useRef(null);
  const suiteRef = useRef(null); suiteRef.current = () => { if (pages && pages.suite && !pages.suiteKO && !lecture) charger((pages.page || 0) + 1); };
  useEffect(() => {
    const n = sentinelle.current; if (!n || typeof IntersectionObserver === 'undefined' || lecture) return undefined;
    let racine = null;
    for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') { racine = p; break; } }
    const io = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) suiteRef.current(); }, { root: racine, rootMargin: '600px 0px' });
    io.observe(n);
    return () => io.disconnect();
  }, [pages, lecture]);
  const photoLigne = useCallback((e) => (photoDe ? photoDe(e) : null), [photoDe]);
  const lectureCol = useRef(null);
  useEffect(() => { if (large && lectureCol.current) lectureCol.current.scrollTop = 0; }, [ouvert, large]);
  // Deux volets : le volet de lecture tient dans la fenêtre (il défile seul) — sa hauteur = ce qui reste sous son haut,
  // relue au défilement de la page et au redimensionnement (il est collant : son haut remonte jusqu'à 12 px).
  useEffect(() => {
    const n = lectureCol.current;
    if (!large || !ouvert || !n) return undefined;
    let defile = null;
    for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') { defile = p; break; } }
    let raf = 0;
    const maj = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const haut = Math.max(12, n.getBoundingClientRect().top); n.style.maxHeight = `${Math.max(320, Math.round(window.innerHeight - haut - 12))}px`; }); };
    maj();
    const cible = defile || window;
    cible.addEventListener('scroll', maj, { passive: true }); window.addEventListener('resize', maj);
    return () => { cancelAnimationFrame(raf); cible.removeEventListener('scroll', maj); window.removeEventListener('resize', maj); };
  }, [large, ouvert]);
  // Le clavier, comme Mail (ordinateur) : ↓ / ↑ ouvrent l'e-mail voisin, Échap ferme la lecture.
  const auClavier = (ev) => {
    if (!large || ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const ligne = ev.target && ev.target.closest ? ev.target.closest('.n-mail-ligne') : null;
    if (ev.key === 'Escape' && ouvert && !/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName || '')) { ev.preventDefault(); setOuvert(''); return; }
    if (!ligne || (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp')) return;
    const toutes = [...ev.currentTarget.querySelectorAll('.n-mail-ligne[data-boite-email], .n-mail-ligne[data-boite-pile-tete]')];
    const i = toutes.indexOf(ligne);
    const suiv = toutes[i + (ev.key === 'ArrowDown' ? 1 : -1)];
    if (i < 0 || !suiv) return;
    ev.preventDefault();
    try { suiv.focus({ preventScroll: true }); suiv.scrollIntoView({ block: 'nearest' }); } catch (_) { /* rien */ }
    const id = suiv.getAttribute('data-boite-email');
    const e = id && pages && pages.emails.find((x) => x.id === id);
    if (e) ouvrir(e);
  };
  // (11 nov., lot actions-serie) Plusieurs e-mails, « Lu » / « Non lu » une fois, en UNE écriture.
  const ordreSerie = useMemo(() => ((pages && pages.emails) || []).map((e) => String(e.id)), [pages]);
  const serie = useSelectionSerie(ordreSerie, { nom: 'emails' });
  const actionsSerie = [true, false].map((valeur) => ({ k: valeur ? 'lu' : 'nonlu', libelle: valeur ? tr('emails.lu') : tr('emails.nonLu'), variante: valeur ? 'primaire' : 'secondaire', faire: (cles) => {
    const parId = new Map(((pages && pages.emails) || []).map((e) => [String(e.id), e]));
    const { ok, pasFaits } = trierSerie(cles.map((k) => parId.get(k)).filter(Boolean), (e) => luDe(e) === valeur ? (valeur ? 'déjà lu' : 'déjà non lu') : true);
    if (ok.length) poserLu(ok, valeur, ok.map((e) => ({ k: valeur ? 'lu' : 'nonlu', id: e.id, at: e.at })));
    return resumeSerie({ faits: ok, pasFaits }, valeur ? { un: 'marqué lu', plusieurs: 'marqués lus' } : { un: 'marqué non lu', plusieurs: 'marqués non lus' });
  } }));
  // Le geste d'une ligne : le N° ouvre sa fiche, le reste son écran (la même règle que la lecture, `aller`).
  const actionLigne = useCallback((g) => (g.k === 'num' ? onNum && onNum(g.num) : onAller && onAller(g.url)), [onNum, onAller]);
  // (26 déc.) Au téléphone, sans recherche ni filtre étranger aux colis : les codes à retirer, avant la liste.
  const enTete = !large && pages && !cherche && !motLocal && !nonLus && !aVerif && !tri && (!rubrique || rubrique === 'colis' || rubrique === 'codes') ? codesEnTete(pages.emails, delies, maintenant) : [];
  // Un e-mail montré en tête n'est pas redit dans la liste (sauf pendant une sélection : tout s'y coche).
  const dejaEnTete = (it) => !serie.actif && it.k !== 'pile' && enTete.some((x) => x.e.id === it.e.id);
  const rendreEmail = (e) => <Ligne key={e.id} e={e} delies={delies} ouvert={ouvert === e.id} lu={luDe(e)} photo={photoLigne(e)} onOuvrir={ouvrir} onLu={onLu} maintenant={maintenant}
    attrsSerie={serie.ligne(String(e.id))} caseSerie={serie.actif ? <CaseSerie serie={serie} cle={String(e.id)} etiquette={e.subject || tr('emails.eMailSans')}/> : null}
    range={estRange(ranges, e.id)} onRanger={onRanger} onAction={actionLigne} codeEnTete={enTete.some((x) => x.e.id === e.id)}/>;
  const N = nombres.current || {};
  const segActif = nonLus || tri ? '' : segmentDesFiltres({ rubrique, aVerif });
  const MOT_SEG = { atraiter: tr('v2.mail.atraiter'), colis: tr('v2.mail.colis'), ventes: tr('v2.mail.ventes'), achats: tr('v2.mail.achats'), tout: tr('v2.mail.tout') };
  const choisirSeg = (v) => { const f = filtresDuSegment(v); setNonLus(false); setTri(''); setAVerif(f.aVerif); setRubrique(f.rubrique); setOuvert(''); };
  const MOT_NATURE = { ...MOT_SEG, nonlus: tr('emails.nonLus'), codes: (RUBRIQUES_BOITE.find((x) => x.id === 'codes') || {}).mot, offres: (RUBRIQUES_BOITE.find((x) => x.id === 'offres') || {}).mot, litiges: tr('v2.mail.litiges') };
  const natureActive = tri || (nonLus ? 'nonlus' : aVerif && !rubrique ? 'atraiter' : aVerif ? '' : rubrique || 'tout');
  const choisirNature = (k) => {
    setTri(k === 'litiges' ? 'litiges' : '');
    if (k === 'litiges') { setNonLus(false); setAVerif(false); setRubrique(''); }
    else if (k === 'nonlus') { setNonLus(true); setAVerif(false); setRubrique(''); }
    else { const f = filtresDuSegment(k); setNonLus(false); setAVerif(k === 'atraiter' ? true : f.aVerif); setRubrique(k === 'tout' || k === 'atraiter' ? '' : k); }
    setOuvert('');
  };
  const filtreHorsSeg = aVerif && rubrique;
  // (30 déc., lancement — « bien ranger les e-mails ») au téléphone, les MÊMES mots qu'à l'ordinateur (« À traiter », plus
  // « À vérifier » d'un côté et « À traiter » de l'autre) et « Non lus » visible (il n'était que dans « ⋯ ») ; le reste dans « ⋯ ».
  const NATURES_V4 = ['tout', 'nonlus', 'colis', 'atraiter'];
  const natureCachee = !large && !!natureActive && !NATURES_V4.includes(natureActive);
  const MOT_V4 = { tout: tr('v4.em.tous'), nonlus: MOT_NATURE.nonlus, colis: tr('v4.em.colis'), atraiter: MOT_NATURE.atraiter };
  const relieeV4 = Array.isArray(adresses) ? adresses.length > 0 : null;
  const emailOuvert = ouvert && pages ? pages.emails.find((x) => x.id === ouvert) : null;
  // ⚠️ Deux volets SEULEMENT quand un e-mail est ouvert (Julien, 19 nov. : « quand je ne clique sur rien tout est regroupé à
  // gauche, condensé ») : sans sélection, la liste prend toute la largeur. (1er déc., coque-logo-nom : essayé « deux volets en
  // permanence », retiré pour cette décision — ne pas le remettre sans lui.)
  const deuxVolets = !!(large && ouvert);
  const lectureProps = { onRelier, id: ouvert, entetes, delies, onFermer: () => setOuvert(''), photoDe, onLu, lu: emailOuvert ? luDe(emailOuvert) : null, range: emailOuvert ? estRange(ranges, emailOuvert.id) : null, onRanger: emailOuvert ? onRanger : null };
  return (
    <div className="n-mail-boite" data-mail-v4={large ? undefined : ''} data-mail-v4-cherche={!large && (chercheV4 || saisie) ? '' : undefined} data-boite-large={large ? '1' : '0'} data-boite-ouvert={ouvert ? '1' : '0'} data-deux-volets={deuxVolets ? '1' : '0'} onKeyDown={auClavier}>
      {/* LE HAUT, sur toute la largeur : le segmenté, puis la recherche, le compte, « ⋯ ». */}
      <div className="n-mail-haut" data-v2-mail-tete="">
        {/* ⚠️ (1er déc., coque-logo-nom — Julien : « tu peux faire 10 fois mieux ») LES NATURES, en pastilles qui défilent, comme
            un client de messagerie : Tout · À traiter · Non lus · Ventes · Colis · Retraits · Offres · Achats. Un toucher filtre
            (la même requête qu'avant : `boite`, `etat`, `nonlus`) ; les trois d'hier gardent leur nom de banc
            (`data-boite-rubrique-v2`, leurs nombres lus de la route) ; la feuille « ⋯ » ne les répète plus. */}
        <div className={'n-mail-seg n-mail-natures' + (large ? '' : ' n-v3-pilules')} role="group" aria-label={tr('emails.trierEMails')} data-mail-natures="">
          {/* Au téléphone, le COMPTE est la première pastille (un menu) : filtrer par compte d'un toucher, sans passer par « ⋯ ». */}
          {false && choixCompte ? <label className={'n-mail-nature n-mail-nature-compte' + (adresse ? ' is-actif' : '')} data-mail-filtre-compte="">
            <span className="n-mail-sr">{tr('ventes.compte4')}</span>
            <span className="n-mail-nature-compte-mot" aria-hidden="true">{adresse ? nomCompte(adresse) : tr('achats.tousComptes')}</span>
            <Glyphe nom="chevron" taille={12}/>
            <select value={adresse} onChange={(ev) => { setAdresse(ev.target.value); setOuvert(''); }} aria-label={tr('ventes.compte4')}>
              <option value="">{tr('achats.tousComptes')}</option>
              {(adresses || []).map((a) => <option key={a.adresse} value={a.adresse}>{libelleCompte(a)}</option>)}
            </select>
          </label> : null}
          {/* Les pastilles paraissent avec leurs nombres (premier chargement lu) : la rangée garde sa hauteur en attendant,
              rien ne se décale quand les nombres arrivent (un élément qui PARAÎT ne décale rien). */}
          {/* (28 déc., v18-visuel2) …et la hauteur est TENUE par une pastille invisible de la même classe : à l'ordinateur la rangée
              tombait à 1 px pendant la lecture, la recherche et la liste descendaient de 38 px (banc boutons-stables-partout S2, E-mails 1512). */}
          {pages === undefined && !nombres.current ? <span className={'n-mail-nature' + (large ? '' : ' n-v3-pilule')} aria-hidden="true" data-mail-nature-place="" style={{ visibility: 'hidden' }}><span>{'\u00a0'}</span></span> : (large ? NATURES_MAIL : NATURES_V4).map((k) => {
            const on = natureActive === k;
            const n = k === 'nonlus' ? nNonLus : N[k];
            const montre = n != null && n > 0 && (k !== 'tout' || !N.plus);
            return <button key={k} type="button" className={'n-mail-nature' + (large ? '' : ' n-v3-pilule') + (on ? ' is-actif' : '')} onClick={() => choisirNature(k)}
              data-mail-filtre-nature={k} data-boite-rubrique-v2={SEGMENTS_EMAILS.includes(k) ? k : undefined} data-boite-n={SEGMENTS_EMAILS.includes(k) && N[k] != null ? String(N[k]) : undefined}
              data-v2-mail-choix={SEGMENTS_EMAILS.includes(k) ? undefined : k} aria-pressed={on ? 'true' : 'false'}>
              {k === 'nonlus' ? <span className="n-mail-nature-point" aria-hidden="true"/> : null}
              <span>{large ? MOT_NATURE[k] : MOT_V4[k]}</span>{montre ? <span className={'n-mail-nature-n' + (large ? '' : ' n-v3-pilule-n')}>{nombre(n) + ((k === 'atraiter' || k === 'nonlus') && N.plus ? '+' : '')}</span> : null}
            </button>;
          })}
        </div>
        <div className="n-mail-outils" data-v2-mail-outils="">
          <label className="n-mail-cherche" data-boite-cherche={cherche ? '1' : '0'} data-mail-recherche="">
            <span className="n-mail-sr">{tr('emails.chercherEMail')}</span>
            <Glyphe nom="search" taille={18}/>
            <input type="search" value={saisie} onChange={(ev) => { setSaisie(ev.target.value); setOuvert(''); }} placeholder={tr('emails.articleCodeSuivi')} aria-label={tr('emails.chercherEMail')} data-boite-cherche-champ="" aria-describedby={saisie.trim().length === 1 ? 'vrm-mail-aide-recherche' : undefined} enterKeyHint="search" autoComplete="off"/>
          </label>
          {choixCompte ? <span className="n-mail-compte-choix" data-v2-mail-compte="" data-mail-filtre-compte={large ? '' : undefined}>
            <ChoixCompte comptes={choixAdr.comptes} nonRelies={choixAdr.nonRelies} valeur={adresse} onChange={(v) => { setAdresse(v || ''); setOuvert(''); }} onRelier={onRelier}/>
            <select className="vrm-compte-select-cache" tabIndex={-1} aria-hidden="true" value={adresse} onChange={(ev) => { setAdresse(ev.target.value); setOuvert(''); }} data-boite-adresse="">
              <option value="">{tr('achats.tousComptes')}</option>
              {(adresses || []).map((a) => <option key={a.adresse} value={a.adresse}>{libelleCompte(a)}</option>)}
            </select>
          </span> : null}
          {large && vieille && pages !== null ? <Bouton variante="texte" chargement={lecture} onClick={() => charger(0)} attrs={{ 'data-boite-actualiser': '', title: luA ? tr('emails.lue', { heure: String(heure(new Date(luA).toISOString())) }) : undefined }}>{tr('emails.actualiser')}</Bouton> : null}
          {large && !videRelier ? <Bouton variante="texte" onClick={onRelier} attrs={{ 'data-boite-relier': '' }}>{tr('v2.mail.relier')}</Bouton> : null}
          <BoutonIcone libelle={tr('v2.mail.plus')} icone={<Glyphe nom="more" taille={22}/>} onClick={() => setFeuille(true)} attrs={{ 'data-v2-mail-plus': '' }}/>
        </div>
        {saisie.trim().length === 1 ? <p className="n-mail-aide" id="vrm-mail-aide-recherche" role="status" data-boite-aide-recherche="">{tr('emails.saisisMoins2')}</p> : null}
        {/* (1er janv., v20) Au téléphone « Ventes », « Achats »… se choisissent dans « ⋯ » et n'ont pas de pastille : la liste filtrée ne disait
            pas qu'elle l'était. La même ligne que « À vérifier » la nomme, et « Tout » la rend entière. Banc ux-reglages E4. */}
        {/* (1er janv., v25) …et le COMPTE choisi dans « ⋯ » : rien ne le disait non plus au téléphone. « Tout » rend la boîte entière. */}
        {filtreHorsSeg || natureCachee || (!large && adresse) ? <div className="n-mail-filtre" data-v2-mail-filtre="">
          <span>{natureCachee ? MOT_NATURE[natureActive] : filtreHorsSeg ? tr('journee.verifier') : null}{!large && adresse ? <>{natureCachee || filtreHorsSeg ? ' · ' : ''}<span className="vrm-sensible" data-stream-type="compte" data-mail-filtre-nom="">{nomSecable(nomCompte(adresse))}</span></> : null}</span>
          <Bouton variante="texte" onClick={() => { setRubrique(''); setNonLus(false); setAVerif(false); setTri(''); if (!large) setAdresse(''); setOuvert(''); }}>{tr('v2.mail.tout')}</Bouton>
        </div> : null}
        {tete}
      </div>
      <Feuille ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('v2.mail.plus')} attrs={{ 'data-v2-mail-feuille': '' }}>
        {choixCompte ? <div className="n-mail-compte-feuille" data-v2-mail-compte-feuille="">
          <ChoixCompte comptes={choixAdr.comptes} nonRelies={choixAdr.nonRelies} valeur={adresse} onChange={(v) => { setAdresse(v || ''); setOuvert(''); setFeuille(false); }} onRelier={() => { setFeuille(false); onRelier && onRelier(); }}/>
          <select className="vrm-compte-select-cache" tabIndex={-1} aria-hidden="true" value={adresse} onChange={(ev) => { setAdresse(ev.target.value); setOuvert(''); setFeuille(false); }}>
            <option value="">{tr('achats.tousComptes')}</option>
            {(adresses || []).map((a) => <option key={a.adresse} value={a.adresse}>{libelleCompte(a)}</option>)}
          </select>
        </div> : null}
        {!large ? <Groupe attrs={{ 'data-mail-v4-natures': '' }}>
          <Rangee titre={tr('v4.chercher')} icone={<Glyphe nom="search" taille={18}/>} attrs={{ 'data-mail-v4-chercher': '' }} onClick={() => { setFeuille(false); setChercheV4(true); }}/>
          {NATURES_MAIL.filter((k) => !NATURES_V4.includes(k)).map((k) => <Rangee key={k} titre={MOT_NATURE[k]} fin={natureActive === k ? 'coche' : null} valeur={natureActive !== k && (k === 'nonlus' ? nNonLus : N[k]) > 0 ? nombre(k === 'nonlus' ? nNonLus : N[k]) : null}
            attrs={{ 'data-mail-v4-nature': k, 'aria-pressed': natureActive === k ? 'true' : 'false' }} onClick={() => { choisirNature(k); setFeuille(false); }}/>)}
        </Groupe> : null}
        <Groupe>
          {/* (1er janv., v25) au téléphone la rangée d'outils est fermée : une liste de plus d'une minute n'avait AUCUN moyen de se relire. */}
          {!large && vieille && pages !== null ? <Rangee titre={tr('emails.actualiser')} sousTitre={luA ? tr('emails.lue', { heure: String(heure(new Date(luA).toISOString())) }) : ''} attrs={{ 'data-boite-actualiser': '' }} onClick={() => { setFeuille(false); charger(0); }}/> : null}
          {lusSus && nNonLus > 0 ? <Rangee titre={filtreActif ? tr('emails.marquerCeuxCi') : tr('emails.toutMarquerLu')} attrs={{ 'data-boite-tout-lu': '' }} onClick={() => { toutMarquerLu(); setFeuille(false); }}/> : null}
          {!serie.actif && serie.total && ordreSerie.length > 1 ? <Rangee titre={tr('v2.mail.selectionner')} attrs={{ 'data-v2-mail-choix': 'selectionner' }} onClick={() => { setFeuille(false); setOuvert(''); serie.ouvrir(); }}/> : null}{/* (29 déc., #17) l'e-mail ouvert se ferme : son geste plein ne côtoie pas « Lu » */}
          {/* (19 déc., sans-doublons) À l'ordinateur, « Relier ma boîte » est déjà sur la rangée des outils : pas deux fois. */}
          {large ? null : <Rangee titre={tr('v2.mail.relier')} fin="chevron" attrs={{ 'data-v2-mail-choix': 'relier' }} onClick={() => { setFeuille(false); onRelier && onRelier(); }}/>}
        </Groupe>
      </Feuille>
      <BarreSerie serie={serie} actions={actionsSerie} unite={{ un: 'e-mail sélectionné', plusieurs: 'e-mails sélectionnés' }}/>
      <div className="n-mail-corps" data-boite-corps-ecran="">
        <div className="n-mail-liste-col" data-boite-liste-col="">
          {pages === undefined ? <div className="n-mail-attente" data-boite-chargement="" role="status" aria-busy="true"><span className="n-mail-sr">{tr('emails.lectureBoite')}</span><Attente forme="rangees" n={7} vignette={44} titre/></div> : null}
          {pages === null ? <div className="n-mail-etat" role="alert" data-boite-etat="panne" data-boite="pas-su"><Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('mail.passu.boite')} detail={`${panne || tr('mail.panne.lecture')} ${tr('mail.rienPerdu')}`} action={<Bouton onClick={() => charger(0)} chargement={lecture} attrs={{ 'data-boite-reessayer': '' }}>{tr('commun.reessayer')}</Bouton>}/></div> : null}
          {/* (29 déc., revue #41) la rubrique vide la liste avant le compte */}{vide ? <div className="n-mail-etat" data-boite-etat={cherche ? 'recherche-vide' : nonLus ? 'nonlus-vide' : aVerif && !rubrique && !tri ? 'rien-a-verifier' : rubrique || tri ? 'rubrique-vide' : adresse ? 'compte-vide' : 'vide'} data-boite={cherche ? undefined : 'vide'}>
            {cherche ? <Vide icone={<Glyphe nom="search" taille={40}/>} phrase={tr('emails.aucunEMail', { cherche: String(cherche) })} detail={tr('mail.vide.rechercheDetail')} action={<Bouton onClick={() => { setSaisie(''); setCherche(''); }} attrs={{ 'data-boite-etat-geste': 'effacer' }}>{tr('mail.vide.effacer')}</Bouton>}/>
              : nonLus ? <Vide icone={Ic.lu} phrase={tr('emails.toutLu')} action={<Bouton onClick={() => setNonLus(false)} attrs={{ 'data-boite-etat-geste': 'tout' }}>{tr('mail.vide.voirTout')}</Bouton>}/>
              : aVerif && !rubrique ? <Vide icone={Ic.lu} phrase={tr('mail.vide.rienATraiter')} detail={tr('mail.vide.rienATraiterDetail')} action={<Bouton onClick={() => choisirSeg('tout')} attrs={{ 'data-boite-etat-geste': 'tout' }}>{tr('mail.vide.voirTout')}</Bouton>}/>
              : rubrique || tri ? <Vide icone={Ic.lu} phrase={tr('emails.aucunEMail2', { motRubrique: String(tri ? MOT_NATURE[tri] : motRubrique) })} action={<Bouton onClick={() => choisirSeg('tout')} attrs={{ 'data-boite-etat-geste': 'tout' }}>{tr('mail.vide.voirTout')}</Bouton>}/>
              : adresse ? <Vide icone={Ic.lu} phrase={tr('mail.vide.compte', { compte: nomCompte(adresse) })} action={<Bouton onClick={() => setAdresse('')} attrs={{ 'data-boite-etat-geste': 'comptes' }}>{tr('achats.tousComptes')}</Bouton>}/>
              : <Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('emails.boiteVrmVide')} detail={tr('mail.vide.relierDetail')} action={<Bouton variante="plein" onClick={onRelier} attrs={{ 'data-boite-etat-geste': 'relier' }}>{tr('v2.mail.relier')}</Bouton>}/>}
          </div> : null}
          {enTete.length ? <section className="ro-mcs" data-ro-codes={String(enTete.length)} aria-label={tr('ro.mail.codes')}>
            <h2 className="ro-titre">{tr('ro.mail.codes')} <small>{nombre(enTete.length)}</small></h2>
            <div className="ro-rail">{enTete.map((x) => <CarteCode key={x.code} x={x} photo={photoLigne(x.e)} onOuvrir={ouvrir}/>)}</div>
          </section> : null}
          {groupes.length > 0 ? <JourDansLigne.Provider value={groupes.some((g) => !!g.famille)}><div key={tri || segActif || rubrique || (nonLus ? 'nonlus' : 'tout')} className="n-mail-liste" data-boite-liste="" data-n-fondu="">
            {groupesV.map((g0) => { const items = enTete.length ? g0.items.filter((it) => !dejaEnTete(it)) : g0.items; return items === g0.items ? g0 : { ...g0, items, ...(g0.famille === 'codes' ? { mot: tr('ro.mail.autres') } : {}), emails: items.flatMap((it) => (it.k === 'pile' ? it.emails : [it.e])) }; }).map((g) => (g.items.length ? <section key={g.cle} className={'n-mail-jour' + (g.famille ? ' n-mail-famille' : '')} data-boite-jour={g.famille ? undefined : g.mot} data-mail-famille={g.famille || undefined}
              data-mail-famille-n={g.famille ? String(g.emails.length) : undefined} aria-label={enClair(g.mot)}>
              {g.famille ? <h2 className="n-mail-jour-titre n-mail-famille-titre" data-ambre={g.famille === 'averifier' ? '1' : undefined}>
                <span className="n-mail-famille-ic" aria-hidden="true"><Glyphe nom={ICONE_FAMILLE[g.famille] || 'mail'} taille={15}/></span>
                <span>{g.mot}</span><span className="n-mail-famille-n">{nombre(g.emails.length)}</span>
                {g.famille === 'gardes' ? <span className="n-mail-famille-sous">{tr('mail.famille.gardesSous')}</span> : null}
              </h2> : <h2 className="n-mail-jour-titre">{enClair(g.mot)}</h2>}
              <ul>
                {g.items.map((it) => (it.k === 'pile'
                  ? <Pile key={it.cle} p={it} rendre={rendreEmail} lus={luDe} delies={delies} maintenant={maintenant} deplie={deplies.has(it.cle)} onDeplier={() => setDeplies((s) => { const n = new Set(s); if (n.has(it.cle)) n.delete(it.cle); else n.add(it.cle); return n; })}/>
                  : rendreEmail(it.e)))}
              </ul>
            </section> : null))}
            {rangesV.length > 0 ? <details className="n-mail-ranges" data-v2-mail-ranges={rangesV.length}>
              <summary><span>{tr('v2.mail.ranges')}</span><span className="n-mail-n">{rangesV.length}</span></summary>
              <ul>{rangesV.map((it) => (it.k === 'pile' ? it.emails.map((x) => rendreEmail(x)) : rendreEmail(it.e)))}</ul>
            </details> : null}
          </div></JourDansLigne.Provider> : null}
          {/* (28 déc., v18-visuel2) la rangée de la boîte est au BOUT de la liste : posée pendant la lecture, sous un squelette court, la
              liste qui arrive la chassait de l'écran (banc boutons-stables-partout S1 : CLS 0,05 à 390). Elle paraît avec la liste. */}
          {!large && pages !== undefined && !videRelier ? <div className="n-mail-v4-boite" data-mail-v4-boite={relieeV4 == null ? 'pas-su' : relieeV4 ? 'reliee' : 'a-relier'}>
            <Groupe><Rangee titre={tr('v4.em.boite')} icone={<Glyphe nom="link" taille={18}/>} valeur={relieeV4 == null ? '—' : relieeV4 ? tr('v4.em.reliee') : tr('v4.em.aRelier')} fin="chevron" onClick={onRelier} attrs={{ 'data-mail-v4-relier': '' }}/></Groupe>
          </div> : null}
          <div ref={sentinelle} className="n-mail-sentinelle" aria-hidden="true"/>
          {pages && pages.suiteKO ? <div className="n-mail-etat" role="alert" data-boite-suite="pas-su"><Vide phrase={tr('mail.passu.suite')} detail={tr('mail.suiteRestent')} action={<Bouton onClick={() => charger((pages.page || 0) + 1)}>{tr('commun.reessayer')}</Bouton>}/></div> : null}
          {pages && pages.suite && !pages.suiteKO ? <div className="n-mail-plus"><Bouton variante="texte" chargement={lecture} onClick={() => charger((pages.page || 0) + 1)} attrs={{ 'data-boite-plus': '' }}>{tr('achats.voirPlus')}</Bouton></div> : null}
          {pages && !pages.suite && pages.emails.length > 0 ? <p className="n-mail-fin" data-boite-fin={pages.plafond ? 'plafond' : ''}>{pages.plafond ? tr('mail29.plafond', { n: pages.emails.length }) : tr('mail.fin', { n: pages.emails.length })}</p> : null}
        </div>
        {deuxVolets ? <div ref={lectureCol} className="n-mail-lecture-col" data-boite-lecture-col="" data-mail-volet="lecture">
          <Lecture key={ouvert} {...lectureProps} onAller={onAller} onNum={onNum} plein={false}/>
        </div> : null}
      </div>
      {!large && ouvert ? <Lecture key={ouvert} {...lectureProps} onAller={(u) => { setOuvert(''); onAller && onAller(u); }} onNum={(n) => { setOuvert(''); onNum && onNum(n); }} plein FermeAuRetour={FermeAuRetour}/> : null}
      {avis ? createPortal(<div className="n-mail-avis" role="status" data-boite-avis="">{avis}</div>, document.body) : null}
    </div>
  );
}

// (5 nov., chantier G) UN seul écran « E-mails » : la boîte, et « Relier ma boîte » (le parcours accompagné,
// src/RelierMaBoite.jsx ; l'ancienne scène vers la boîte collective seulement si l'adresse VRM n'est pas ouverte).
// `ecrireLus(gestes)` : l'écriture des lus (src/emailsLusEcriture.js) ; `photoDe(e)` : la photo de la paire
// reliée PAR IDENTITÉ (n° de transaction), ou `null`.
const VUES = ['boite', 'relier'];
export default function BoiteEmails({ headers, delies: deliesRecus = {}, onAller, onNum, onAdresses, FermeAuRetour, vueInitiale = 'boite', reglages = null, aRelier, boites = [], compteInitial = '', lireDernier, ecrireLus, photoDe, Photo = null, ranges = null, onRanger = null, gesteMontre = null, demande = null }) {
  // L'app repasse un objet neuf à chaque rendu : on le garde tant que son CONTENU ne change pas.
  const deliesCle = JSON.stringify(deliesRecus || {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const delies = useMemo(() => deliesRecus || {}, [deliesCle]);
  const [vue, setVue] = useState(VUES.includes(vueInitiale) ? (compteInitial ? 'relier' : vueInitiale) : 'boite');
  const [compte, setCompte] = useState(String(compteInitial || ''));
  const [relies, setRelies] = useState(() => new Set());
  const [pret, setPret] = useState(undefined);   // l'adresse VRM est-elle ouverte ? (undefined en cours · null pas su)
  const haut = useRef(null);
  const [voirReglages, setVoirReglages] = useState(false);
  // (29 déc., revue e-mails #12 #13) Une demande venue d'ailleurs (`DEMANDE_ADRESSES` de l'app) est SERVIE puis éteinte ici :
  // « Voir mes adresses » / le journal déplient les réglages (EmailsSetting l'éteint en montant, sur SON onglet) ; sinon la
  // demande est éteinte tout de suite — l'écran E-mails ne se rouvre plus sur « Relier » à chaque visite.
  const servirDemande = useCallback(() => {
    const d = typeof demande === 'function' ? demande() : null;
    if (!d || !d.on) return;
    setVue('relier');
    if (d.vers === 'adresses' || d.vers === 'journal') setVoirReglages(true);
    else d.on = false;
  }, [demande]);
  useEffect(() => {
    servirDemande();
    const f = () => { setVue('relier'); servirDemande(); };
    const g = (ev) => { const u = String((ev && ev.detail) || ''); setVue('relier'); if (u) setCompte(u); servirDemande(); };
    const h = () => { if (DEMANDE_RECHERCHE.email) setVue('boite'); };
    h();
    window.addEventListener('vrm:ouvrir-adresses', f);
    window.addEventListener('vrm:relier-compte', g);
    window.addEventListener('vrm:recherche-ouvrir', h);
    return () => { window.removeEventListener('vrm:ouvrir-adresses', f); window.removeEventListener('vrm:relier-compte', g); window.removeEventListener('vrm:recherche-ouvrir', h); };
  }, [servirDemande]);
  const aRelierListe = Array.isArray(aRelier) ? aRelier : [];
  const bandeau = aRelierListe.filter((c) => !relies.has(c.uid));
  const compteOuvert = compte && aRelierListe.some((c) => c.uid === compte) ? compte : '';
  const relierCompte = (uid) => { setCompte(String(uid)); setVue('relier'); };
  const noterRelie = useCallback((uid) => setRelies((s) => (s.has(uid) ? s : new Set([...s, uid]))), []);
  const versAdresses = () => {
    setVoirReglages(true);
    if (onAdresses) onAdresses();
    try { haut.current && haut.current.scrollIntoView({ block: 'start', behavior: reduitMvt() ? 'auto' : 'smooth' }); } catch (_) { /* rien */ }
  };
  return (
    <PhotoBoite.Provider value={Photo}>
    <GestesPermis.Provider value={gesteMontre}>
    <section className="n-mail" data-boite-emails="" data-vue={vue}>
      {vue === 'boite' ? <Boite headers={headers} delies={delies} onAller={onAller} onNum={onNum} FermeAuRetour={FermeAuRetour} onRelier={() => setVue('relier')} ecrireLus={ecrireLus} photoDe={photoDe} ranges={ranges} onRanger={onRanger}
        tete={<ARelier comptes={bandeau} onRelier={relierCompte}/>}/> : null}
      {vue === 'relier' ? <div className="n-mail-relier" data-boite-relier="">
        {FermeAuRetour ? <FermeAuRetour fermer={() => setVue('boite')}/> : null}{/* (29 déc., #14) le retour du système ramène à la boîte */}
        <div className="n-mail-relier-retour"><Bouton variante="texte" onClick={() => setVue('boite')} attrs={{ 'data-v2-mail-retour': '' }}>{'‹ ' + tr('v2.mail.boite')}</Bouton></div>
        <RelierMaBoite headers={headers} onBoite={() => setVue('boite')} comptes={aRelierListe} uid={compteOuvert} onChoisir={setCompte} boites={boites} lireDernier={lireDernier} onRelie={noterRelie} onPret={setPret}/>
        {/* (19 nov.) L'ancien panneau « Aperçu · Journal · Adresses · À rattacher » (le suivi technique de la réception) :
            rangé, replié sous le parcours — il s'ouvre sur SON toucher (ou quand l'ancienne scène demande « Mes adresses »). */}
        {reglages ? <details ref={haut} className="n-mail-reglages" data-boite-reglages="" open={voirReglages} onToggle={(ev) => setVoirReglages(ev.currentTarget.open)}>
          <summary className="n-mail-reglages-tete"><span className="n-mail-reglages-titre">{tr('mail.reglages.titre')}</span><span className="n-mail-reglages-sous">{tr('mail.reglages.sous')}</span><Glyphe nom="chevron" taille={16}/></summary>
          {voirReglages ? <div className="n-mail-reglages-corps">{reglages}</div> : null}
        </details> : null}
        {pret === false && <section className="vrm-boite-guide" aria-label={tr('emails.faireSuivreE')} data-boite-guide="">
          <div className="vrm-boite">
            {reglages ? <h2 className="vrm-boite-guide-titre">{tr('emails.faireSuivreE')}</h2> : null}
            <RelierBoite messagerieInitiale={(aRelierListe.find((c) => c.uid === compteOuvert) || {}).messagerie} onAdresses={onAdresses ? versAdresses : undefined}/>
          </div>
        </section>}
      </div> : null}
    </section>
    </GestesPermis.Provider>
    </PhotoBoite.Provider>
  );
}
