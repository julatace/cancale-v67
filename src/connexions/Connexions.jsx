// ═══════════════════════════════════════════════════════════════════════════
// « CONNEXIONS » — TOUT CE QUI SE BRANCHE À VRM, EN UN ENDROIT (21 déc. 2026, parametres-clairs)
// ═══════════════════════════════════════════════════════════════════════════
// La règle : ./toutesConnexions.js. Ici, les lectures (celles de toujours) et le dessin, en composants natifs.
//   <Connexions comptesVinted={…}/>          la liste complète (Paramètres → Connexions, en tête) : l'e-mail d'abord, avec
//                                            l'invitation la plus forte, puis les sites, l'extension et Orion, les outils d'achat.
//   <Connexions comptesVinted={…} compact/>  un bloc d'une rangée : les dix marques (brillantes ou estompées), « 4 sur 9 »,
//                                            un toucher ouvre Paramètres → Connexions (`onOuvrir` pour faire autre chose).
// Connecté : la marque nette, l'état court (« À jour · il y a 2 min »), « Gérer ». Pas encore : visible mais estompé, UNE ligne
// sur ce que ça débloque, « Connecter ». Fermé par l'offre (Gratuit, Extension : Vinted seul) : « Voir les offres »
// (`renduVerrou` permet de poser la carte d'offre partagée à la place). Pas su : « — » et sa raison, jamais « connecté ».
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Glyphe, Bouton } from '../natif/index.js';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { enTeteSession, useEstProprietaire, lireSuiviTiers, lireAbonnement } from '../App.jsx';
import { texteQuotas } from '../abonnement/LigneQuotas.jsx';
import { useMesSites, faireGesteSite, ageCourt } from '../mesSites/MesSites.jsx';
import { gesteSite, sousTitreSite } from '../mesSites/regle.js';
import { useAppareils } from '../brancher/useBrancher.js';
import { etatSuiviOutil, OUTILS } from '../outilSuivi.js';
import { reglePlanCourante, suivrePlan } from '../abonnement/planVentes.js';
import { RAISONS_OFFRE } from '../abonnement/ProposerOffre.jsx';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';
import { ouvrirMonteeSite } from '../navigation/MonteeSite.jsx';
import { phraseSiteHors } from '../abonnement/phraseSiteHors.js';
import { CONNEXIONS, GROUPES_CONNEXIONS, BRILLE, ESTOMPE, VERROUS, verrouDe, etatEmail, etatOrion, etatExtensionIci, etatOutil, etatSiteConnexion, gesteConnexion, bilanConnexions } from './toutesConnexions.js';
import './connexions-tout.css';
import { plateformeCachee } from '../plateformesVisibles.js';
import BientotLigne from '../natif/BientotLigne.jsx';
import { estBientotIci, usePlateformesOuvertes } from '../plateformesOuvertesApp.js';   // (22 déc., Julien) Leboncoin, Vestiaire et eBay « Bientôt » pour les clients

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
// Ouvrir Paramètres sur la catégorie « Connexions » : la demande est posée AVANT d'y aller (Reglages la lit au montage),
// et dite par un événement si Paramètres est déjà ouvert.
export function ouvrirConnexions() {
  try { window.__vrmCategorieDemandee = 'plateformes'; window.dispatchEvent(new Event('vrm:parametres-categorie')); } catch (_) {}
  aller('?tab=settings');
}
// L'adresse de chaque outil vient de SA liste (src/outilSuivi.js `OUTILS`, déclarée dans audit-politique-hotes) : une seule copie.
const URL_OUTIL = Object.fromEntries(OUTILS.map((o) => [o.via, o.url]));

// LES LECTURES (aucune écriture). La réception des e-mails : la route de l'écran « E-mails », relue au retour sur l'onglet.
function useReception() {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    const lire = () => fetch('/api/email-rattacher?mode=reception', { headers: enTeteSession(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (!mort) setV(j && j.ok !== false ? j : null); })
      .catch(() => { if (!mort) setV(null); });
    lire();
    const f = () => { if (document.visibilityState === 'visible') lire(); };
    document.addEventListener('visibilitychange', f);
    return () => { mort = true; document.removeEventListener('visibilitychange', f); };
  }, []);
  return v;
}
function useSuiviOutils() {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => { let mort = false; Promise.resolve(lireSuiviTiers()).then((s) => { if (!mort) setV(s === undefined ? null : s); }, () => { if (!mort) setV(null); }); return () => { mort = true; }; }, []);
  return v;
}
// L'abonnement lu (pour les compteurs du Gratuit) : `undefined` · `null` · l'objet du serveur.
function useAbonnementLu(actif) {
  const [x, setX] = React.useState(undefined);
  React.useEffect(() => { if (!actif) return undefined; let mort = false; Promise.resolve(lireAbonnement()).then((v) => { if (!mort) setX(v || null); }, () => { if (!mort) setX(null); }); return () => { mort = true; }; }, [actif]);
  return x;
}
function useRegle() {   // { plan, plateforme } de SON offre (le site d'une offre à un site)
  const [r, setR] = React.useState(() => reglePlanCourante() || {});
  React.useEffect(() => suivrePlan(() => setR(reglePlanCourante() || {})), []);
  return r;
}

// Toutes les connexions : { etats, verrous, s (Mes sites), bilan }.
export function useConnexions({ comptesVinted, ecarte } = {}) {
  const s = useMesSites({ comptesVinted, ecarte });
  const reception = useReception();
  const appareils = useAppareils(true);
  const suivi = useSuiviOutils();
  const { plan = null, plateforme = null } = useRegle();
  const proprietaire = useEstProprietaire() === true;
  const outil = (code) => (suivi === undefined ? undefined : suivi === null ? null : etatSuiviOutil({ suivi, code, maintenant: s.maintenant }));
  const etats = {
    email: etatEmail(reception),
    vinted: etatSiteConnexion(s.etats.vinted), leboncoin: etatSiteConnexion(s.etats.leboncoin),
    vestiaire: etatSiteConnexion(s.etats.vestiaire), ebay: etatSiteConnexion(s.etats.ebay),
    extension: etatExtensionIci({ ext: s.ext, telephone: s.telephone, appareils, maintenant: s.maintenant }),
    orion: etatOrion(appareils, s.maintenant),
    kops: etatOutil('kops', outil('t3')), souk: etatOutil('souk'),
  };
  const verrous = Object.fromEntries(CONNEXIONS.map((id) => [id, verrouDe(id, { plan, plateforme, proprietaire })]));
  return { etats, verrous, s, bilan: bilanConnexions(etats) };
}

// L'icône d'une connexion : la marque du site, sinon un glyphe au trait, dans une tuile de 36.
const GLYPHE = { email: 'mail', extension: 'spark', orion: 'device', kops: 'cart', souk: 'bag' };
const NOMS = { kops: 'Kops', souk: 'Souk', orion: 'Orion' };
const nomDe = (id) => nomMarqueSite(id) || NOMS[id] || tr(`cxt.nom.${id}`);
function Tuile({ id, taille = 20 }) {
  return <span className="cxt-tuile" data-cxt-tuile={id} aria-hidden="true">{nomMarqueSite(id) ? <MarqueSite site={id} taille={taille} forme="serree" ton="encre"/> : <Glyphe nom={GLYPHE[id]} taille={taille - 2}/>}</span>;
}

// LA LIGNE sous le nom : UNE phrase courte.
function ligneDe(id, x, verrou, s) {
  if (x.etat === 'lecture') return tr('cxt.s.lecture');
  if (x.etat === 'passu') return tr('cxt.s.passu');
  if (x.etat === 'bientot') return tr('cxt.s.bientot');
  if (BRILLE.includes(x.etat)) {
    if (s.etats[id]) {   // un site : la phrase de « Mes sites » (« 3 comptes · à jour »)
      const st = sousTitreSite(s.etats[id], { ext: s.ext, telephone: s.telephone, maintenant: s.maintenant });
      const m = (k) => (k.cle === 'ms.s.age' ? ageCourt(k.lu, s.maintenant) : tr(k.cle, k.vars));
      return st.suite ? `${m(st)} · ${m(st.suite)}` : m(st);
    }
    if (x.etat === 'arouvrir') return x.lu ? tr('cxt.s.vu', { age: ageCourt(x.lu, s.maintenant) }) : tr('cxt.s.arouvrir');
    if (id === 'extension' && x.ici) return tr('cxt.s.ici');
    return x.lu ? tr('cxt.s.ajour', { age: ageCourt(x.lu, s.maintenant) }) : tr('cxt.s.relie');
  }
  if (verrou === 'sites') { const p = phraseSiteHors(id); if (p) return p; }   // (2 janv., v25) un site au choix de son offre n'est jamais « Inclus dans Elite »
  if (verrou) return tr('calculs.inclusCourt', { offre: tr(cleNomOffre(RAISONS_OFFRE[verrou].cible)) });   // le nom de l'offre qui l'ouvre, lu de la règle
  if (id === 'extension' && x.maj) return tr('cxt.s.maj');
  if (id === 'ebay' && x.etat === 'arelier') return tr('ms.s.arefaire');
  return tr(`cxt.d.${id}`);   // ce que ça débloque
}

// LE GESTE joué.
function jouer(id, geste, s) {
  if (geste === 'offre') {   // un site : la feuille « Passer à l'offre supérieure » ; un outil d'achat : les offres, sur celle qui l'ouvre
    if (VERROUS[id] === 'sites') ouvrirMonteeSite(id); else ouvrirOffres(RAISONS_OFFRE[VERROUS[id]].cible);
    return undefined;
  }
  if (geste === 'relire') return s.relire && s.relire();
  if (s.etats[id]) {   // un site : le geste de « Mes sites » (relier eBay, ouvrir le site, l'extension, son espace)
    const g = gesteSite(s.etats[id], { ext: s.ext, telephone: s.telephone });
    return g.geste ? faireGesteSite(s.etats[id], g, s.relire) : aller('?tab=messites');
  }
  if (id === 'email') return aller('?tab=emails');
  if (id === 'extension' || id === 'orion') return aller('?tab=extension');
  if (id === 'kops') {
    if (geste === 'connecter') { try { window.open(URL_OUTIL[id], '_blank', 'noopener'); } catch (_) {} return undefined; }
    return aller('?tab=vintedaccounts');
  }
  return undefined;
}
const MOT_GESTE = { gerer: 'cxt.g.gerer', connecter: 'cxt.g.connecter', offre: 'cxt.g.offre', relire: 'cxt.g.relire' };

function RangeeConnexion({ id, x, verrou, s, renduVerrou }) {
  // (22 déc.) Une plateforme FERMÉE à ce compte : sa marque, « Bientôt », AUCUN geste (ni relier, ni ouvrir).
  if (estBientotIci(id)) return <Rangee icone={<Tuile id={id}/>} titre={nomDe(id)} sousTitre={tr('pf.bientot')} className="cxt-rangee is-estompe" attrs={{ 'data-cxt-id': id, 'data-cxt-etat': 'bientot', 'data-plateforme-bientot': id }}/>;
  const geste = gesteConnexion(x, verrou);
  const estompe = ESTOMPE.includes(x.etat);
  if (geste === 'offre' && typeof renduVerrou === 'function') { const r = renduVerrou({ id, raison: verrou }); if (r) return r; }
  return (
    <Rangee icone={<Tuile id={id}/>} titre={nomDe(id)} sousTitre={ligneDe(id, x, verrou, s)}
      fin={geste ? <span className={'cxt-geste' + (geste === 'gerer' ? '' : ' is-fort')} data-cxt-geste={geste}>{tr(MOT_GESTE[geste])}<Glyphe nom="chevron" taille={14}/></span> : undefined}
      onClick={geste ? () => jouer(id, geste, s) : undefined}
      className={'cxt-rangee' + (estompe ? ' is-estompe' : '') + (BRILLE.includes(x.etat) ? ' is-brille' : '')}
      attrs={{ 'data-cxt-id': id, 'data-cxt-etat': x.etat, 'data-cxt-verrou': verrou || ''}}/>
  );
}

// L'E-MAIL, pas encore branché : la carte d'invitation (le seul bouton plein de la page).
function InvitationEmail({ x, s }) {
  return (
    <div className="cxt-invite" data-cxt-invite="email" data-cxt-etat={x.etat}>
      <Tuile id="email" taille={24}/>
      <div className="cxt-invite-txt">
        <b>{tr('cxt.email.titre')}</b>
        <span>{tr('cxt.email.phrase')}</span>
      </div>
      <Bouton variante="plein" onClick={() => jouer('email', 'connecter', s)} attrs={{ 'data-cxt-geste': 'connecter' }}>{tr('cxt.email.bouton')}</Bouton>
    </div>
  );
}

export function Connexions({ comptesVinted, ecarte, compact = false, onOuvrir = null, renduVerrou = null, attrs = null }) {
  useLangue();
  const c = useConnexions({ comptesVinted, ecarte });
  const { etats, verrous, s, bilan } = c;
  usePlateformesOuvertes();   // (22 déc.) relu quand la coque sait si le compte est le propriétaire
  const abo = useAbonnementLu(!compact);
  if (compact) {
    return (
      <Groupe className="cxt-compact" attrs={{ 'data-connexions': 'compact', 'data-cxt-relies': String(bilan.relies), 'data-cxt-sur': String(bilan.sur), ...(attrs || {}) }}>
        <Rangee titre={tr('cxt.titre')}
          sousTitre={bilan.sur ? tr('cxt.bilan', { n: bilan.relies, sur: bilan.sur }) : tr('cxt.s.lecture')}
          pied={<span className="cxt-marques" aria-hidden="true">{CONNEXIONS.filter((id) => !plateformeCachee(id)).map((id) => <span key={id} className={'cxt-marque' + (BRILLE.includes(etats[id].etat) ? ' is-brille' : ' is-estompe')} data-cxt-marque={id} data-cxt-etat={etats[id].etat}><Tuile id={id} taille={16}/></span>)}</span>}
          fin="chevron" onClick={onOuvrir || ouvrirConnexions} className="cxt-compact-rangee" attrs={{ 'data-cxt-ouvrir': '' }}/>
      </Groupe>
    );
  }
  const emailInvite = etats.email.etat === 'pasrelie';
  const quotas = texteQuotas(abo);   // (22 déc., D8) Gratuit : ce qu'il reste ce mois, cette semaine, aujourd'hui ; hors Gratuit ''
  return (
    <div className="cxt" data-connexions="complet" data-cxt-relies={String(bilan.relies)} data-cxt-sur={String(bilan.sur)} {...(attrs || {})}>
      {emailInvite ? <InvitationEmail x={etats.email} s={s}/> : null}
      {GROUPES_CONNEXIONS.map(([g, ids]) => {
        const liste = ids.filter((id) => !(id === 'email' && emailInvite) && !plateformeCachee(id));   // (30 déc., lancement) une plateforme cachée : la ligne « Bientôt » seule
        if (!liste.length) return null;
        return (
          <Groupe key={g} titre={g === 'email' ? '' : tr(`cxt.g.${g}`)} attrs={{ 'data-cxt-groupe': g }}>
            {liste.map((id) => <RangeeConnexion key={id} id={id} x={etats[id]} verrou={verrous[id]} s={s} renduVerrou={renduVerrou}/>)}
            {g === 'sites' && ids.some((id) => plateformeCachee(id)) ? <BientotLigne/> : null}
          </Groupe>
        );
      })}
      {quotas ? (
        <Groupe titre={tr('cxt.g.offre.gratuit')} attrs={{ 'data-cxt-groupe': 'quotas' }}>
          <Rangee icone={<span className="cxt-tuile" aria-hidden="true"><Glyphe nom="spark" taille={18}/></span>} titre={tr('cxt.quotas.titre')} sousTitre={quotas} sousLignes={2}
            fin="chevron" onClick={() => jouer('', 'offre', s)} attrs={{ 'data-cxt-quotas': '' }}/>
        </Groupe>
      ) : null}
    </div>
  );
}

export default Connexions;
