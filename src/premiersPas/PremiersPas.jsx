// ═══════════════════════════════════════════════════════════════════════════
// « PREMIERS PAS » — LA PAGE ET LA CARTE (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (étapes, preuves, qui voit la carte) : ./regle.js ; les lectures : ./usePremiersPas.js. Ici seulement ce qui se
// dessine, en composants natifs (docs/design/NATIF.md) :
//   · `EcranPremiersPas` (`?tab=premierspas`, menu du compte) : la progression, l'étape en cours (une petite scène,
//     UN bouton plein qui mène au geste), puis toutes les étapes — une coche SEULEMENT quand VRM l'a constaté ;
//   · `CartePremiersPas` (Aujourd'hui) : « Premiers pas · 6 sur 9 », l'étape suivante, son « × » (pour de bon).
// Rien n'est coché par un toucher : un toucher OUVRE le geste (extension, vinted.fr, Mes comptes…). Rien ne s'ouvre seul.
// Le mouvement : la scène de l'étape en cours se dessine une fois (≤ 900 ms), une coche qui vient d'être PROUVÉE entre en
// douceur ; `prefers-reduced-motion` ⇒ tout est posé.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { RangeeVerrou } from '../abonnement/ProposerOffre.jsx';
import { siteFermeIci, fonctionFermeeIci } from '../abonnement/plateformeOffre.js';
import { phraseSiteHors } from '../abonnement/phraseSiteHors.js';
import { Page, Groupe, Rangee, Attente, Progression, Actions, Pourquoi, BoutonIcone, Glyphe, LogoSite } from '../natif/index.js';
import { Icon, load, save, useStateCle, useEstProprietaire, AUTH, ouvrirEmailsRelier } from '../App.jsx';
import { LIEN_RELIER_EBAY } from '../liensEcrans.js';
import { CLE_BIEN_DEMARRER, reglageMasque } from '../bienDemarrer/regle.js';
import { exempleActif } from '../modeExemple.js';
import { usePremiersPas } from './usePremiersPas.js';
// Le robot de l'extension, composant UNIQUE de l'app (chantier « mentor », src/mentor/Robot.jsx, recopié tel quel).
import Robot from '../mentor/Robot.jsx';
import '../mentor/conseiller.css';
import { LIENS_PREMIERS_PAS, carteAMontrer, clePhrase, requise } from './regle.js';
import { CLE_PARCOURS_NOUVEAU, lireParcoursNouveau } from '../parcoursNouveau/regle.js';
import './premiers-pas.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début
// (23 déc., accueil-parcours) UN SEUL parcours : les premiers gestes de l'essai s'ajoutent à Premiers pas (src/parcoursEssai/).
import { ecrireParcoursServeur } from '../parcoursEssai/usePremiersGestes.js';
import { useParcoursEssai, GroupeGestes, GroupeDejaFait, LigneEssai, LigneFete } from '../parcoursEssai/PremiersGestes.jsx';
import { AlerteDejaRelie } from '../AlerteDejaRelie.jsx';
import { lireLitigesVinted, changerCompteVrm } from '../App.jsx';
import { contactEmail } from '../contact.js';

const SITES = new Set(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const ICONES = { extension: 'device', brancher: 'link', achats: 'cart', kops: 'pulse', emails: 'mail', abonnement: 'wallet' };

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const ouvrirSite = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} };
// LE geste d'une étape : il OUVRE, il ne coche rien.
export function faireGeste(geste) {
  if (geste === 'brancher') return aller('?tab=extension');
  if (geste === 'comptes') return aller('?tab=vintedaccounts');
  if (geste === 'ebay') return aller(LIEN_RELIER_EBAY);
  if (geste === 'emails') { try { ouvrirEmailsRelier('adresses'); } catch (_) {} return aller('?tab=emails'); }
  if (geste === 'abonnement') return aller('?tab=settings&reglage=abonnement');
  if (LIENS_PREMIERS_PAS[geste]) return ouvrirSite(LIENS_PREMIERS_PAS[geste]);
  return undefined;
}

const iconeEtape = (cle, taille = 22) => (SITES.has(cle) ? <span className="pp-logo"><LogoSite site={cle} taille={taille}/></span> : <Icon name={ICONES[cle] || 'check'} size={taille}/>);
const phrase = (x) => tr(clePhrase(x), { n: x.n || 0, total: x.total || 0, compte: x.compte || '', jours: x.jours == null ? '' : x.jours });

// Les coches qui viennent de passer « faites » SOUS SES YEUX (pas celles déjà faites à l'ouverture).
function useNeuves(etapes) {
  const avant = React.useRef(null);
  const [neuves, setNeuves] = React.useState(() => new Set());
  const cle = etapes.map((x) => x.cle + ':' + x.etat).join('|');
  React.useEffect(() => {
    const prec = avant.current;
    avant.current = new Map(etapes.map((x) => [x.cle, x.etat]));
    if (!prec) return;
    const n = etapes.filter((x) => x.etat === 'fait' && prec.get(x.cle) && !['fait', 'lecture', 'passu'].includes(prec.get(x.cle))).map((x) => x.cle);
    if (n.length) setNeuves((s) => new Set([...s, ...n]));
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return neuves;
}

// ── LA PAGE ──────────────────────────────────────────────────────────────────
export function EcranPremiersPas({ comptesVinted, ecarte }) {
  useLangue();
  const etat = usePremiersPas({ comptesVinted, ecarte });
  const pe = useParcoursEssai(etat.etapes);
  const neuves = useNeuves([...etat.etapes, ...pe.gestes]);
  // UNE progression : les étapes de mise en route + les premiers gestes.
  const gFaits = pe.gestes.filter((x) => x.etat === 'fait').length;
  const nFaites = etat.faites + gFaits, nTotal = etat.total + pe.gestes.length;
  const essaiFin = pe.serveur && pe.serveur.essai && !pe.serveur.essai.fini ? pe.serveur.essai.fin : null;
  const req = etat.etapes.filter(requise);
  const [voirFaites, setVoirFaites] = React.useState(false);
  // (1er janv. 2027) RIEN NE SAUTE : la liste se pose quand tout est lu (3 s au plus : le robot dit « Je vérifie… »), et ce qui était
  // déjà fait À CE MOMENT va sous « N faites ». Une étape faite ENSUITE se coche à sa place, même passée par une relecture ; elle
  // quittait la liste, et toutes les rangées remontaient sous le doigt.
  const [assez, setAssez] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setAssez(true), 3000); return () => clearTimeout(t); }, []);
  const posees = React.useRef(null);
  if (!posees.current && (!etat.enLecture || assez)) posees.current = new Set(req.filter((x) => x.etat === 'fait').map((x) => x.cle));
  const posee = !!posees.current;
  const faitesR = posee ? req.filter((x) => x.etat === 'fait' && posees.current.has(x.cle)) : [], aFaireR = req.filter((x) => !faitesR.includes(x));
  // Un site qu'il n'a pas choisi (« inutile ») n'est PAS une rangée éteinte sans geste : il n'est pas dans la liste.
  const autres = etat.etapes.filter((x) => !requise(x) && x.etat !== 'inutile');
  const cour = etat.etapes.find((x) => x.cle === etat.courante) || null;
  const pct = nTotal ? Math.round((nFaites / nTotal) * 100) : 0;
  const ligne = (x) => {
    const fait = x.etat === 'fait';
    const peut = !fait && x.etat !== 'lecture' && x.etat !== 'attend';
    // L'étape en cours est DITE par le robot, au-dessus : ici sa rangée est seulement marquée (fond d'appui, « Maintenant »),
    // sans redire sa phrase. Même hauteur que les autres rangées (une ligne de sous-titre) : rien ne saute quand elle change.
    const maintenant = !etat.fini && cour && cour.cle === x.cle;
    // (1er janv. 2027) Un site ou un outil d'achat hors de SON offre : la rangée le dit et ouvre l'offre qui l'a (le serveur refuserait).
    const horsOffre = fait ? null : SITES.has(x.cle) && x.cle !== 'vinted' && siteFermeIci(x.cle) ? 'sites' : x.cle === 'kops' && fonctionFermeeIci('kops') ? 'kops' : null;
    // (2 janv., v25) eBay au choix de son offre : la phrase vraie (src/abonnement/phraseSiteHors.js), jamais « Elite » seul au bout de la rangée.
    if (horsOffre === 'sites') return <RangeeVerrou key={x.cle} raison="sites" titre={tr('pp.t.' + x.cle)} sousTitre={phraseSiteHors(x.cle)} valeur={null} attrs={{ 'data-pp-etape': x.cle, 'data-pp-etat': 'offre' }}/>;
    if (horsOffre) return <RangeeVerrou key={x.cle} raison={horsOffre} titre={tr('pp.t.' + x.cle)} attrs={{ 'data-pp-etape': x.cle, 'data-pp-etat': 'offre' }}/>;
    return (
      <Rangee key={x.cle} icone={iconeEtape(x.cle)} titre={tr('pp.t.' + x.cle)} sousTitre={maintenant ? tr('pp.maintenant') : phrase(x)}
        fin={fait ? 'coche' : peut ? 'chevron' : undefined} onClick={peut ? () => faireGeste(x.geste) : undefined}
        className={maintenant ? 'pp-maintenant' : ''}
        attrs={{ 'data-pp-etape': x.cle, 'data-pp-etat': x.etat, ...(maintenant ? { 'data-pp-maintenant': '' } : {}), ...(fait && neuves.has(x.cle) ? { 'data-pp-neuf': '' } : {}) }}/>
    );
  };
  return (
    <Page titre={tr('pp.titre')} attrs={{ 'data-premiers-pas': `${etat.faites}/${etat.total}`, 'data-parcours': `${nFaites}/${nTotal}`, 'data-pp-fini': etat.fini ? '1' : '0', 'data-pp-posee': posee ? '1' : '0' }}>
      <Progression pct={etat.enLecture && !etat.faites ? null : pct} texte={etat.enLecture ? tr('pp.s.lecture') : tr('pp.rang', { n: nFaites, total: nTotal })}
        attrs={{ 'data-pp-progression': String(nFaites) }}/>
      {essaiFin ? <LigneEssai fin={essaiFin}/> : null}
      <AlerteDejaRelie lire={lireLitigesVinted} comptes={Array.isArray(comptesVinted) ? comptesVinted : []} contact={contactEmail()} onChangerCompte={changerCompteVrm} ou="premierspas"/>
      <LigneFete cle={pe.fete} onVue={() => pe.ranger({ fetes: pe.fetesNeuves })}/>
      {/* LE ROBOT de VRM (le dessin de l'extension) dit l'étape en cours. Le bloc a UNE hauteur, quel que soit son contenu
          (lecture, étape, fini) : rien ne saute quand une étape arrive ou part (CLS 0, banc premiers-pas). */}
      <Groupe attrs={{ 'data-pp-courante': etat.fini ? 'fini' : cour ? cour.cle : '' }}>
        <div className={'pp-courante' + (etat.fini ? ' pp-fini' : '')} role="status" aria-live="polite">
          <div className="pp-conseil">
            <span className="pp-tete"><Robot taille={44} humeur={etat.fini ? 'content' : 'regarde'}/></span>
            <div className="pp-bulle" key={etat.fini ? 'fini' : cour ? cour.cle : 'lecture'}>
              <h2 className="pp-courante-titre">{etat.fini ? tr('pp.fini') : cour ? tr('pp.t.' + cour.cle) : tr('pp.s.lecture')}</h2>
              {!etat.fini && cour ? <p className="pp-courante-phrase">{phrase(cour)}</p> : null}
            </div>
          </div>
          {!etat.fini && cour ? (
            <Actions elements={[{ cle: 'geste', plein: true, icone: <Icon name="chevron" size={18}/>, libelle: tr('pp.b.' + cour.geste), onClick: () => faireGeste(cour.geste), attrs: { 'data-pp-geste': cour.geste } }]}/>
          ) : <div className="pp-geste-place" aria-hidden="true"/>}
        </div>
      </Groupe>
      {/* (31 déc., revue, constat 22) Ce qui RESTE d'abord ; les étapes faites tiennent sur une rangée (« 3 faites »), un toucher les montre.
          L'étape en cours est déjà dite, en grand, par le robot : elle n'est plus réécrite dans la liste quand elle est seule. */}
      {!posee ? <Attente forme="rangees" n={Math.max(3, req.length)}/> : <>
      {aFaireR.length ? <Groupe titre={tr('pp.g.etapes')} attrs={{ 'data-pp-liste': '' }}>{aFaireR.map(ligne)}</Groupe> : null}
      {faitesR.length ? <Groupe attrs={{ 'data-pp-faites': String(faitesR.length), ...(aFaireR.length ? {} : { 'data-pp-liste': '' }) }}>
        <Rangee icone={<Icon name="check" size={22}/>} titre={tr('pp.faitesN', { n: faitesR.length })} sousTitre={voirFaites ? '' : faitesR.slice(0, 3).map((x) => tr('pp.t.' + x.cle)).join(' · ')} fin="chevron" onClick={() => setVoirFaites((v) => !v)} attrs={{ 'data-pp-voir-faites': voirFaites ? '1' : '0', 'aria-expanded': voirFaites ? 'true' : 'false' }}/>
        {voirFaites ? faitesR.map(ligne) : null}
      </Groupe> : null}
      <GroupeGestes gestes={pe.gestes} neuves={neuves}/>
      <GroupeDejaFait nombres={pe.nombres}/>
      {autres.length ? <Groupe titre={tr('pp.g.autres')} attrs={{ 'data-pp-autres': '' }}>{autres.map(ligne)}</Groupe> : null}
      {/* (17 déc., brancher-sites) Tous ses sites au même endroit : « Mes sites » dit lequel est relié et le geste de chacun. */}
      <Groupe attrs={{ 'data-pp-mes-sites': '' }}>
        <Rangee icone={<Icon name="sites" size={22}/>} titre={tr('ms.titre')} sousTitre={tr('ms.pp')} fin="chevron" onClick={() => aller('?tab=messites')} attrs={{ 'data-ms-entree': 'premierspas' }}/>
      </Groupe>
      <Pourquoi>{tr('pp.pourquoi')}</Pourquoi>
      </>}
    </Page>
  );
}

// ── LA CARTE D'AUJOURD'HUI ───────────────────────────────────────────────────
// Montée seulement pour un compte NOUVEAU (la coque l'a déjà vérifié) : les lectures ne partent que là.
function CarteLue({ comptesVinted, ecarte, onMasquer, onFini }) {
  useLangue();
  const etat0 = usePremiersPas({ comptesVinted, ecarte });   // (30 déc.) le même `ecarte` que la page
  const proprio = useEstProprietaire();
  // (23 déc.) La carte compte AUSSI les premiers gestes : elle reste tant qu'un geste manque (un seul parcours).
  const pe = useParcoursEssai(etat0.etapes);
  const gestesFaits = pe.gestes.filter((x) => x.etat === 'fait').length;
  const gesteCourant = pe.gestes.find((x) => x.etat === 'afaire' || x.etat === 'passu') || null;
  const finiTout = etat0.fini && !gesteCourant && gestesFaits === pe.gestes.length;
  const etat = { ...etat0, faites: etat0.faites + gestesFaits, total: etat0.total + pe.gestes.length, fini: finiTout,
    courante: etat0.fini ? (gesteCourant ? gesteCourant.cle : null) : etat0.courante };
  const base = { reglage: load(CLE_BIEN_DEMARRER, null), proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), parcours: lireParcoursNouveau(load(CLE_PARCOURS_NOUVEAU, null)) };
  const montrer = carteAMontrer({ etat, ...base });
  // Pendant la lecture, la carte tient DÉJÀ sa place (même hauteur, le robot qui regarde) : rien ne saute quand elle se
  // remplit (CLS 0). Rien n'est coché ni compté pendant ce temps (« Je vérifie… »).
  const enPlace = !montrer && etat.enLecture && carteAMontrer({ etat: { ...etat, enLecture: false, fini: false, total: etat.total || 1 }, ...base });
  // Tout capté : la carte s'en va pour de bon (la page reste dans le menu du compte) — elle ne reviendra pas « tenir sa place »
  // pour rien à chaque visite.
  React.useEffect(() => { if (etat.fini && !etat.enLecture && onFini) onFini(); }, [etat.fini, etat.enLecture]); // eslint-disable-line react-hooks/exhaustive-deps
  if ((!montrer && !enPlace) || (pe.serveur && pe.serveur.parcours && pe.serveur.parcours.masque)) return null;   // masqué sur un autre appareil
  const courPP = montrer ? etat.etapes.find((x) => x.cle === etat.courante) || null : null;
  const courG = montrer && !courPP ? pe.gestes.find((x) => x.cle === etat.courante) || null : null;
  const cour = courPP;
  return (
    // Le titre et le « × » sont DANS la carte (revue de #2117 : posés au-dessus, ils flottaient hors d'elle, collés au bloc
    // d'avant) ; l'écart au bloc d'avant est celui de la page (premiers-pas.css, banc premiers-pas S8).
    <Groupe className="pp-carte" attrs={montrer ? { 'data-pp-carte': `${etat.faites}/${etat.total}` } : { 'data-pp-carte-place': '' }}>
      <div className="pp-carte-tete">
        <h2 className="pp-carte-titre">{tr('pp.titre') + ' · ' + (montrer ? tr('pp.rang', { n: etat.faites, total: etat.total }) : '…')}</h2>
        <BoutonIcone libelle={tr('pp.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-pp-masquer': '' }}/>
      </div>
      <Progression pct={montrer && etat.total ? Math.round((etat.faites / etat.total) * 100) : null}/>
      <Rangee icone={<span className="pp-tete pp-tete-carte"><Robot taille={28} humeur="regarde"/></span>} titre={cour ? tr('pp.t.' + cour.cle) : courG ? tr('pe.t.' + courG.cle) : tr('pp.s.lecture')}
        sousTitre={cour ? phrase(cour) : courG ? tr('pe.s.' + courG.cle) : '\u00a0'} fin="chevron"
        onClick={() => aller('?tab=premierspas')} attrs={cour ? { 'data-pp-carte-suivante': cour.cle } : courG ? { 'data-pp-carte-suivante': courG.cle } : { 'data-pp-carte-attente': '' }}/>
    </Groupe>
  );
}
export function CartePremiersPas({ comptesVinted, ecarte, bienDemarrer = false }) {
  const proprio = useEstProprietaire();
  const [reglage, setReglage] = useStateCle(CLE_BIEN_DEMARRER, () => load(CLE_BIEN_DEMARRER, null));
  // Les conditions qui ne demandent aucune lecture, d'abord : rien n'est lu pour Julien, un compte d'avant ou une carte fermée.
  // Le parcours plein écran d'un nouveau, relu quand il avance (sa fin rend la main à la carte sans recharger).
  const [, majParcours] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === CLE_PARCOURS_NOUVEAU) majParcours(); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const parcours = load(CLE_PARCOURS_NOUVEAU, null);
  const avant = carteAMontrer({ etat: { total: 1 }, reglage, proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), bienDemarrer, parcours: lireParcoursNouveau(parcours) });
  if (!avant) return null;
  const fermer = () => { const v = reglageMasque(); save(CLE_BIEN_DEMARRER, v); setReglage(v); };
  // (23 déc.) « Masquer » (son toucher) est aussi rangé au serveur : sur tout appareil, une fois. La fin seule ne range rien.
  const masquer = () => { fermer(); ecrireParcoursServeur({ masque: true }); };
  return <CarteLue comptesVinted={comptesVinted} ecarte={ecarte} onMasquer={masquer} onFini={fermer}/>;
}
export default EcranPremiersPas;
