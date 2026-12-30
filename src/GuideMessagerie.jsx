// ══════════════════════════════════════════════════════════════════════════════
// LE GUIDE « RELIER MA BOÎTE » : les écrans des messageries REDESSINÉS, et où il en est (30 déc., lot v18-mails)
// ══════════════════════════════════════════════════════════════════════════════
// Les règles (src/guideMessageries.js) : chaque étape montre l'écran que le vendeur va voir chez SA messagerie, redessiné
// (même disposition, mêmes mots, le bouton à toucher au même endroit), cerclé de sarcelle avec une pastille numérotée.
// Jamais une capture, jamais un logo (le nom en texte), des adresses inventées ; un cadre de navigateur et « Exemple ».
// Mouvement réduit : les pastilles ne battent pas.
// `Avancement` : les preuves VUES par le serveur (code reçu, adresse qui reçoit, transfert qui marche), la première qui
// manque nommée avec son geste. `BandeauCode` : le code de Gmail, dès qu'il arrive, en haut de CHAQUE écran.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { Glyphe } from './natif/index.js';
import { accesDe, avancement, NOM_GUIDE } from './guideMessageries.js';
import './guide-messageries.css';

const EX_SOURCE = 'exemple@gmail.com';
// Une cible : cerclée si elle est dans la liste, avec SA pastille (le rang dans la liste).
const ciblage = (cibles) => (nom) => {
  const i = (cibles || []).indexOf(nom);
  return i < 0 ? {} : { 'data-gm-cible': nom, 'data-gm-n': i + 1 };
};
// Le début de la liste d'expéditeurs que l'écran fait copier (une donnée, pas une phrase : la même dans toutes les langues).
const DEBUT_FILTRE = 'vinted OR vintedgo OR mondialrelay…';
const Pin = ({ n }) => <span className="n-gm-pin" aria-hidden="true">{n}</span>;
// Un élément à toucher : son contenu, puis la pastille s'il est ciblé.
function C({ c, nom, as: As = 'span', className = '', children, ...reste }) {
  const a = c(nom);
  return <As className={className} {...a} {...reste}>{children}{a['data-gm-n'] ? <Pin n={a['data-gm-n']}/> : null}</As>;
}
const Roue = () => <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4L10.7 6a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L4.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>;

function Cadre({ web, nom, children, mobile }) {
  return (
    <figure className="n-gm" data-gm-cadre="" aria-hidden="true">
      <div className="n-gm-nav">
        <span className="n-gm-points"><i/><i/><i/></span>
        <span className="n-gm-url" translate="no">{web || tr('guide.mq.taMessagerie')}</span>
        <span className="n-gm-exemple">{tr('guide.mq.exemple')}</span>
      </div>
      <div className="n-gm-ecran">
        <div className="n-gm-marque"><b translate="no">{nom}</b>{mobile ? <span className="n-gm-ordi">{tr('guide.mq.surOrdinateur')}</span> : null}</div>
        {children}
      </div>
    </figure>
  );
}

// ── GMAIL (web, ordinateur) ─────────────────────────────────────────────────
const ONGLETS_GMAIL = ['general', 'libelles', 'boite', 'comptes', 'filtres', 'transfert', 'modules'];
function OngletsGmail({ c, actif }) {
  return <div className="n-gm-onglets" role="presentation">{ONGLETS_GMAIL.map((o) => (
    o === actif ? <C key={o} c={c} nom="onglet" className="n-gm-onglet" data-gm-actif="1">{tr(`guide.mq.g.onglet.${o}`)}</C>
      : <span key={o} className="n-gm-onglet">{tr(`guide.mq.g.onglet.${o}`)}</span>))}</div>;
}
function Gmail({ k, cibles, adresseVrm }) {
  const c = ciblage(cibles);
  const tete = <div className="n-gm-g-tete"><span className="n-gm-g-titre">{tr('guide.mq.g.parametres')}</span><C c={c} nom="roue" className="n-gm-roue"><Roue/></C></div>;
  if (k === 'gmail-onglets') return <>{tete}
    <div className="n-gm-pop" data-gm-pop=""><span className="n-gm-pop-titre">{tr('guide.mq.g.rapides')}</span><C c={c} nom="voirTous" className="n-gm-bouton-c">{tr('guide.mq.g.voirTous')}</C></div>
    <OngletsGmail c={c} actif="transfert"/>
    <div className="n-gm-g-corps"><p className="n-gm-lib"><b>{tr('guide.mq.g.transfert')}</b></p><span className="n-gm-bouton-c">{tr('guide.mq.g.ajouter')}</span></div></>;
  if (k === 'gmail-ajouter') return <>{tete}<OngletsGmail c={() => ({})} actif="transfert"/>
    <div className="n-gm-g-corps"><p className="n-gm-lib"><b>{tr('guide.mq.g.transfert')}</b></p><C c={c} nom="ajouter" className="n-gm-bouton-c">{tr('guide.mq.g.ajouter')}</C></div>
    <div className="n-gm-modale"><p className="n-gm-modale-titre">{tr('guide.mq.g.ajouterTitre')}</p><p className="n-gm-lib">{tr('guide.mq.g.saisir')}</p>
      <span className="n-gm-champ" translate="no">{adresseVrm}</span>
      <div className="n-gm-boutons"><span className="n-gm-bouton-c">{tr('guide.mq.g.annuler')}</span><C c={c} nom="suivant" className="n-gm-bouton">{tr('guide.mq.g.suivant')}</C></div></div></>;
  if (k === 'gmail-code') return <>{tete}<OngletsGmail c={() => ({})} actif="transfert"/>
    <div className="n-gm-g-corps"><p className="n-gm-lib"><b>{tr('guide.mq.g.transfert')}</b></p>
      <p className="n-gm-lib">{tr('guide.mq.g.codeEnvoye')}</p>
      <div className="n-gm-ligne"><C c={c} nom="code" className="n-gm-champ n-gm-champ-court" translate="no">482 913 765</C><C c={c} nom="valider" className="n-gm-bouton-c">{tr('guide.mq.g.valider')}</C></div></div></>;
  if (k === 'gmail-radio') return <>{tete}<OngletsGmail c={() => ({})} actif="transfert"/>
    <div className="n-gm-g-corps"><p className="n-gm-lib"><b>{tr('guide.mq.g.transfert')}</b></p>
      <C c={c} nom="desactiver" className="n-gm-radio" data-gm-coche={(cibles || []).includes('desactiver') ? '1' : '0'}><i/>{tr('guide.mq.g.desactiver')}</C>
      <C c={c} nom="copie" className="n-gm-radio" data-gm-coche={(cibles || []).includes('copie') ? '1' : '0'}><i/>{tr('guide.mq.g.copie')} <span translate="no">{adresseVrm}</span></C>
      <div className="n-gm-pied"><C c={c} nom="enregistrer" className="n-gm-bouton-c">{tr('guide.mq.g.enregistrer')}</C></div></div></>;
  if (k === 'gmail-filtres') return <>{tete}<OngletsGmail c={c} actif="filtres"/>
    <div className="n-gm-g-corps"><p className="n-gm-lib">{tr('guide.mq.g.filtresPhrase')}</p><C c={c} nom="creer" className="n-gm-lien">{tr('guide.mq.g.creerNouveau')}</C></div></>;
  if (k === 'gmail-de' || k === 'gmail-transferer') {
    const de = k === 'gmail-de';
    return <><div className="n-gm-g-recherche"><span>{tr('guide.mq.g.rechercher')}</span></div>
      <div className="n-gm-modale n-gm-modale-haut">
        {de ? <>
          <div className="n-gm-form"><span className="n-gm-form-lib">{tr('guide.mq.g.de')}</span><C c={c} nom="de" className="n-gm-champ" translate="no">{DEBUT_FILTRE}</C></div>
          {['a', 'objet', 'contient'].map((x) => <div key={x} className="n-gm-form"><span className="n-gm-form-lib">{tr(`guide.mq.g.${x}`)}</span><span className="n-gm-champ n-gm-vide"/></div>)}
          <div className="n-gm-boutons"><C c={c} nom="creer" className="n-gm-bouton">{tr('guide.mq.g.creerFiltre')}</C></div>
        </> : <>
          {['archiver', 'lu', 'suivi', 'libelle'].map((x) => <span key={x} className="n-gm-case"><i/>{tr(`guide.mq.g.act.${x}`)}</span>)}
          <C c={c} nom="transferer" className="n-gm-case" data-gm-coche="1"><i/>{tr('guide.mq.g.act.transferer')} <span className="n-gm-select" translate="no">{adresseVrm} ▾</span></C>
          {['supprimer', 'spam'].map((x) => <span key={x} className="n-gm-case"><i/>{tr(`guide.mq.g.act.${x}`)}</span>)}
          <div className="n-gm-boutons"><C c={c} nom="creer" className="n-gm-bouton">{tr('guide.mq.g.creerFiltre')}</C></div>
        </>}
      </div></>;
  }
  return null;
}

// ── OUTLOOK (outlook.com) ───────────────────────────────────────────────────
function Outlook({ k, cibles, adresseVrm }) {
  const c = ciblage(cibles);
  const tete = <div className="n-gm-g-tete"><span className="n-gm-g-titre">{tr('guide.mq.o.parametres')}</span><C c={c} nom="roue" className="n-gm-roue"><Roue/></C></div>;
  const gauche = <div className="n-gm-o-gauche">{['compte', 'general', 'courrier', 'calendrier'].map((x) => <span key={x} className="n-gm-o-rub" data-gm-actif={x === 'courrier' ? '1' : undefined}>{tr(`guide.mq.o.${x}`)}</span>)}</div>;
  if (k === 'outlook-menu') return <>{tete}<div className="n-gm-o">{gauche}
    <div className="n-gm-o-milieu">{['disposition', 'composer', 'pj', 'regles', 'balayer', 'indesirable', 'synchro'].map((x) => <span key={x} className="n-gm-o-item">{tr(`guide.mq.o.${x}`)}</span>)}
      <C c={c} nom="transfert" className="n-gm-o-item" data-gm-actif="1">{tr('guide.mq.o.transfert')}</C></div></div></>;
  return <>{tete}<div className="n-gm-o">{gauche}<div className="n-gm-o-droite">
    <p className="n-gm-modale-titre">{tr('guide.mq.o.transfert')}</p>
    <C c={c} nom="activer" className="n-gm-bascule"><i data-gm-on="1"/>{tr('guide.mq.o.activer')}</C>
    <p className="n-gm-lib">{tr('guide.mq.o.transfererA')}</p>
    <C c={c} nom="champ" className="n-gm-champ" translate="no">{adresseVrm}</C>
    <C c={c} nom="copie" className="n-gm-case" data-gm-coche="1"><i/>{tr('guide.mq.o.conserver')}</C>
    <div className="n-gm-boutons"><span className="n-gm-bouton-c">{tr('guide.mq.o.ignorer')}</span><C c={c} nom="enregistrer" className="n-gm-bouton">{tr('guide.mq.o.enregistrer')}</C></div>
  </div></div></>;
}

// ── ICLOUD MAIL (icloud.com) ────────────────────────────────────────────────
function Icloud({ k, cibles, adresseVrm, mot }) {
  const c = ciblage(cibles);
  if (k === 'icloud-reglages') return <div className="n-gm-i">
    <div className="n-gm-i-gauche"><div className="n-gm-i-haut"><span className="n-gm-i-titre">{tr('guide.mq.i.boites')}</span><C c={c} nom="roue" className="n-gm-roue"><Roue/></C></div>
      {['reception', 'vip', 'brouillons', 'envoyes'].map((x) => <span key={x} className="n-gm-o-rub">{tr(`guide.mq.i.${x}`)}</span>)}</div>
    <div className="n-gm-i-menu"><span className="n-gm-o-item">{tr('guide.mq.i.nouvelleBoite')}</span><C c={c} nom="reglages" className="n-gm-o-item" data-gm-actif="1">{tr('guide.mq.i.reglages')}</C>
      <div className="n-gm-i-onglets">{['general', 'confidentialite', 'redaction'].map((x) => <span key={x} className="n-gm-onglet">{tr(`guide.mq.i.${x}`)}</span>)}<C c={c} nom="regles" className="n-gm-onglet" data-gm-actif="1">{tr('guide.mq.i.regles')}</C></div></div>
  </div>;
  const etape3 = (cibles || []).includes('adresse');
  return <><div className="n-gm-g-tete"><span className="n-gm-g-titre">{tr('guide.mq.i.regles')}</span><span className="n-gm-bouton-c">{tr('guide.mq.i.ajouter')}</span></div>
    <div className="n-gm-modale">
      <p className="n-gm-lib"><b>{tr('guide.mq.i.si')}</b></p>
      <div className="n-gm-ligne"><C c={c} nom="condition" className="n-gm-select">{tr('guide.mq.i.provientDe')} ▾</C><C c={c} nom="mot" className="n-gm-champ n-gm-champ-court" translate="no">{mot || 'vinted'}</C></div>
      <p className="n-gm-lib"><b>{tr('guide.mq.i.alors')}</b></p>
      <div className="n-gm-ligne"><C c={c} nom="action" className="n-gm-select">{tr('guide.mq.i.transfererA')} ▾</C><C c={c} nom="adresse" className="n-gm-champ" translate="no">{etape3 ? adresseVrm : ''}</C></div>
      <div className="n-gm-boutons"><span className="n-gm-bouton-c">{tr('guide.mq.g.annuler')}</span><C c={c} nom="termine" className="n-gm-bouton">{tr('guide.mq.i.termine')}</C></div>
    </div></>;
}

// ── LES AUTRES WEBMAILS (Orange, SFR, Free, La Poste, Bouygues, GMX, Yahoo, Proton, une autre) ──
function Webmail({ m, k, cibles, adresseVrm }) {
  const c = ciblage(cibles);
  const L = (x) => tr(`guide.mq.w.${m}.${x}`) === `guide.mq.w.${m}.${x}` ? tr(`guide.mq.w.inconnue.${x}`) : tr(`guide.mq.w.${m}.${x}`);
  const tete = <div className="n-gm-g-tete"><span className="n-gm-g-titre">{L('reglages')}</span><C c={c} nom="roue" className="n-gm-roue"><Roue/></C></div>;
  if (k === 'w-menu') return <>{tete}<div className="n-gm-o"><div className="n-gm-o-milieu">
    {['r1', 'r2'].map((x) => <span key={x} className="n-gm-o-item">{L(x)}</span>)}
    <C c={c} nom="rubrique" className="n-gm-o-item" data-gm-actif="1">{L('rubrique')}</C>
    <span className="n-gm-o-item">{L('r3')}</span></div></div></>;
  if (k === 'w-code') return <>{tete}<div className="n-gm-modale"><p className="n-gm-lib">{tr('guide.mq.w.codePhrase')}</p>
    <C c={c} nom="lien" className="n-gm-lien">{tr('guide.mq.w.codeLien')}</C></div></>;
  return <>{tete}<div className="n-gm-modale"><p className="n-gm-modale-titre">{L('rubrique')}</p>
    <p className="n-gm-lib">{L('champ')}</p>
    <C c={c} nom="champ" className="n-gm-champ" translate="no">{adresseVrm}</C>
    <C c={c} nom="copie" className="n-gm-case" data-gm-coche="1"><i/>{L('copie')}</C>
    <div className="n-gm-boutons"><C c={c} nom="bouton" className="n-gm-bouton">{L('bouton')}</C></div></div></>;
}

// L'écran redessiné d'une étape. `adresseVrm` : une adresse d'EXEMPLE (jamais la vraie : le dessin se lit en tuto).
export function Maquette({ maquette, messagerie }) {
  if (!maquette) return null;
  const a = accesDe(messagerie);
  const nom = NOM_GUIDE[messagerie] || tr('guide.mq.taMessagerie');
  const adresseVrm = tr('guide.mq.adresseVrm');
  const k = maquette.k;
  let corps = null;
  if (k.startsWith('gmail-')) corps = <Gmail k={k} cibles={maquette.cibles} adresseVrm={adresseVrm}/>;
  else if (k.startsWith('outlook-')) corps = <Outlook k={k} cibles={maquette.cibles} adresseVrm={adresseVrm}/>;
  else if (k.startsWith('icloud-')) corps = <Icloud k={k} cibles={maquette.cibles} adresseVrm={adresseVrm} mot={maquette.mot}/>;
  else corps = <Webmail m={maquette.m || messagerie} k={k} cibles={maquette.cibles} adresseVrm={adresseVrm}/>;
  return <div className="n-gm-bloc" data-gm-maquette={k} data-gm-cibles={(maquette.cibles || []).length}>
    <Cadre web={a.web} nom={nom} mobile={a.ordinateur}>{corps}</Cadre>
    {!a.verifie ? <p className="n-gm-legende" data-gm-non-verifie="">{tr('guide.mq.motsVarient')}</p> : null}
  </div>;
}

// Ce que SA messagerie permet, dit avant la première étape : sur ordinateur, payant, impossible, à vérifier.
export function InfoMessagerie({ messagerie, onGmail }) {
  const a = accesDe(messagerie);
  const nom = NOM_GUIDE[messagerie] || tr('guide.mq.taMessagerie');
  const lignes = [];
  if (a.ordinateur) lignes.push(<li key="ordi" data-gm-info="ordinateur"><Glyphe nom="info" taille={16}/><span>{tr(messagerie.startsWith('gmail') ? 'guide.info.ordiGmail' : 'guide.info.ordi')}</span></li>);
  if (a.acces === 'payant') lignes.push(<li key="payant" data-gm-info="payant"><Glyphe nom="info" taille={16}/><span>{tr(`guide.info.payant.${messagerie}`)}</span></li>);
  if (a.acces === 'impossible') lignes.push(<li key="impossible" data-gm-info="impossible"><Glyphe nom="info" taille={16}/><span>{tr(`guide.info.impossible.${messagerie}`)}</span></li>);
  if (a.acces === 'a-verifier') lignes.push(<li key="verif" data-gm-info="a-verifier"><Glyphe nom="info" taille={16}/><span>{tr('guide.info.aVerifier', { nom })}</span></li>);
  if (a.delai) lignes.push(<li key="delai" data-gm-info="delai"><Glyphe nom="clock" taille={16}/><span>{tr('guide.info.delai', { n: a.delai })}</span></li>);
  const autre = a.acces !== 'gratuit';
  return <div className="n-gm-info" data-gm-acces={a.acces}>
    {lignes.length ? <ul>{lignes}</ul> : null}
    {autre ? <div className="n-gm-autre" data-gm-autre-chemin=""><p>{tr('guide.info.autreChemin')}</p>
      <div className="n-gm-liens">
        <a className="n-gm-lien-btn" href="https://accounts.google.com/signup" target="_blank" rel="noopener noreferrer" data-gm-creer-gmail="">{tr('guide.info.creerGmail')} ↗</a>
        {onGmail ? <button type="button" className="n-gm-lien-btn" onClick={onGmail} data-gm-vers-gmail="">{tr('guide.info.versGmail')}</button> : null}
      </div></div> : null}
    {a.aide || a.video ? <div className="n-gm-liens">
      {a.aide ? <a className="n-gm-lien-btn" href={a.aide} target="_blank" rel="noopener noreferrer" data-gm-aide="">{tr('guide.info.aide', { nom })} ↗</a> : null}
      {a.video ? <a className="n-gm-lien-btn" href={a.video} target="_blank" rel="noopener noreferrer" data-gm-video="">{tr('guide.info.video')} ↗</a> : null}
    </div> : null}
  </div>;
}

// Où il en est : les preuves vues par le serveur. Le geste de la première qui manque est dit là où il se fait : au pas du
// code (le code), à l'essai et à « Reçu » (l'essai, puis le premier e-mail transféré) — pas au milieu des étapes.
export function Avancement({ messagerie, d, essaiRecu, ecran }) {
  const { preuves, bloque, fini } = avancement({ messagerie, d, essaiRecu });
  const MOT = { fait: 'guide.av.fait', attente: 'guide.av.attente', 'pas-su': 'guide.av.passu', lecture: 'guide.av.lecture' };
  return <section className="n-gm-av" data-gm-avancement="" data-gm-bloque={bloque || undefined} data-gm-fini={fini ? '1' : undefined} aria-label={tr('guide.av.titre')}>
    <p className="n-gm-av-titre">{tr('guide.av.titre')}</p>
    <ol>{preuves.map((p) => <li key={p.id} data-gm-preuve={p.id} data-gm-etat={p.etat}>
      <span className="n-gm-av-rond" aria-hidden="true">{p.etat === 'fait' ? <Glyphe nom="check" taille={14}/> : null}</span>
      <span className="n-gm-av-txt"><b>{tr(`guide.av.${p.id}`)}</b><span>{tr(MOT[p.etat])}</span></span>
    </li>)}</ol>
    {bloque && (ecran === 'essai' || ecran === 'recu' || (ecran === 'code' && bloque === 'code')) ? <p className="n-gm-av-geste" role="status" data-gm-geste={bloque}>{tr(`guide.av.geste.${bloque}`)}</p> : null}
  </section>;
}

// Le code de confirmation, dès qu'il arrive : en haut de chaque écran (celui du code le montre en grand lui-même).
export function BandeauCode({ code, onAller, children }) {
  if (!code || !(code.code || code.lien)) return null;
  return <section className="n-gm-bandeau" data-gm-bandeau-code="" role="status" aria-live="polite">
    <span className="n-gm-bandeau-ic" aria-hidden="true"><Glyphe nom="mail" taille={20}/></span>
    <span className="n-gm-bandeau-txt"><b>{tr('guide.code.arrive')}</b>{code.code ? <span className="n-gm-bandeau-code" translate="no">{String(code.code).replace(/(\d{3})(?=\d)/g, '$1 ')}</span> : null}</span>
    {children}
    {onAller ? <button type="button" className="n-gm-lien-btn" onClick={onAller} data-gm-aller-code="">{tr('guide.code.aller')}</button> : null}
  </section>;
}
