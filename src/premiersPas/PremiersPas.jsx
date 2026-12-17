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
import { Page, Groupe, Rangee, Progression, Pourquoi, BoutonIcone, Glyphe, LogoSite } from '../natif/index.js';
import { Icon, load, save, useStateCle, useEstProprietaire, AUTH, ouvrirEmailsRelier } from '../App.jsx';
import { LIEN_RELIER_EBAY } from '../liensEcrans.js';
import { ouvrirCompleter } from '../completer/porte.js';
import { CLE_BIEN_DEMARRER, reglageMasque } from '../bienDemarrer/regle.js';
import { exempleActif } from '../modeExemple.js';
import { usePremiersPas } from './usePremiersPas.js';
// Le robot de l'extension, composant UNIQUE de l'app (chantier « mentor », src/mentor/Robot.jsx, recopié tel quel).
import Robot from '../mentor/Robot.jsx';
import '../mentor/conseiller.css';
import { LIENS_PREMIERS_PAS, ETAPES_GESTES, ETAPES_APPAREIL, ETAPES_SITES, carteAMontrer, clePhrase, requise } from './regle.js';
import { CLE_PARCOURS_NOUVEAU, lireParcoursNouveau } from '../parcoursNouveau/regle.js';
import { CLE_AIDES, lireAides } from '../accueilReste/aides.js';
// (17 déc.) Paramètres → Aide → « Premiers pas » : éteint, la carte se tait.
const coupeeParReglage = () => { try { return !!lireAides(load(CLE_AIDES, null)).off.premiersPas; } catch (_) { return false; } };
import './premiers-pas.css';
// (17 déc.) Le tuto « VRM sur l'écran d'accueil », chargé à la demande au premier toucher (src/installer/).
import { HoteTutoInstaller, ouvrirTutoInstaller } from '../installer/Hote.jsx';

const SITES = new Set(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const ICONES = { extension: 'puzzle', brancher: 'link', achats: 'cart', kops: 'pulse', emails: 'mail', abonnement: 'wallet', installer: 'home', prix: 'tag', bordereau: 'printer', urssaf: 'receipt' };

const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const ouvrirSite = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) {} };
// LE geste d'une étape : il OUVRE, il ne coche rien.
export function faireGeste(geste) {
  if (geste === 'brancher' || geste === 'extension') return aller('?tab=extension');
  if (geste === 'comptes') return aller('?tab=vintedaccounts');
  if (geste === 'ebay') return aller(LIEN_RELIER_EBAY);
  if (geste === 'emails') { try { ouvrirEmailsRelier('adresses'); } catch (_) {} return aller('?tab=emails'); }
  if (geste === 'abonnement') return aller('?tab=settings&reglage=abonnement');
  // (17 déc.) Les premiers gestes : la porte « Compléter » (prix d'achat), les colis à poster, le statut fiscal.
  if (geste === 'installer') return ouvrirTutoInstaller();
  if (geste === 'prix') return ouvrirCompleter({ sujet: 'achat' });
  if (geste === 'bordereau') return aller('?tab=colis');
  if (geste === 'urssaf') return aller('?tab=settings&reglage=regime');
  if (LIENS_PREMIERS_PAS[geste]) return ouvrirSite(LIENS_PREMIERS_PAS[geste]);
  return undefined;
}

// (17 déc., revue de #2158) Le bouton du robot porte une flèche SEULEMENT quand le geste ouvre un autre site (eBay, vinted.fr…).
const geste_dehors = (geste) => geste === 'ebay' || !!LIENS_PREMIERS_PAS[geste];
// La carte d'Aujourd'hui dit une phrase COURTE (une ligne à 390 px, rien de coupé) ; sinon la phrase de l'étape.
const COURTES = new Set(['extension.afaire', 'brancher.afaire', 'vinted.aucun', 'leboncoin.aucun', 'ebay.aucun', 'emails.aucune', 'emails.aprouver']);
const phraseCourte = (x) => { const k = clePhrase(x).replace(/^pp\.s\./, ''); return COURTES.has(k) ? tr('pp.c.' + k) : phrase(x); };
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
    const n = etapes.filter((x) => x.etat === 'fait' && prec.get(x.cle) && prec.get(x.cle) !== 'fait').map((x) => x.cle);
    if (n.length) setNeuves((s) => new Set([...s, ...n]));
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return neuves;
}

// ── LA PAGE ──────────────────────────────────────────────────────────────────
export function EcranPremiersPas({ comptesVinted, ecarte }) {
  useLangue();
  const etat = usePremiersPas({ comptesVinted, ecarte });
  const neuves = useNeuves(etat.etapes);
  // (17 déc.) Les sites d'abord, puis « Tes premiers gestes » (prix d'achat, bordereau, URSSAF) : deux groupes, un seul compte.
  // (17 déc.) « VRM sur l'écran d'accueil » (cet appareil) ouvre les premiers gestes.
  const deGeste = (x) => ETAPES_GESTES.includes(x.cle) || ETAPES_APPAREIL.includes(x.cle);
  const deSite = (x) => ETAPES_SITES.includes(x.cle);
  const req = etat.etapes.filter((x) => requise(x) && !deGeste(x) && !deSite(x));
  const sites = etat.etapes.filter((x) => requise(x) && deSite(x));
  const gestes = etat.etapes.filter((x) => requise(x) && deGeste(x));
  // Un site qu'il n'a pas choisi (« inutile ») n'est PAS une rangée éteinte sans geste : il n'est pas dans la liste.
  const autres = etat.etapes.filter((x) => !requise(x) && x.etat !== 'inutile');
  const cour = etat.etapes.find((x) => x.cle === etat.courante) || null;
  const pct = etat.total ? Math.round((etat.faites / etat.total) * 100) : 0;
  // (revue 4 de #2158) La rangée tue (celle que dit le robot) est FIGÉE une fois les lectures finies : si une étape se coche sous ses
  // yeux (l'extension arrive), aucune rangée ne revient ni ne part — la nouvelle étape en cours est marquée « Maintenant » à sa place
  // jusqu'à la prochaine ouverture. Rien ne saute (banc premiers-pas S7). Avant la fin des lectures, la place suit `etat.place`.
  const [fige, setFige] = React.useState(null);
  React.useEffect(() => { if (fige == null && !etat.enLecture && etat.place) setFige(etat.place); }, [fige, etat.enLecture, etat.place]);
  const tue = fige != null ? fige : etat.place;
  const ligne = (x) => {
    const fait = x.etat === 'fait';
    // (revue 4 de #2158) Un geste du quotidien « en attente » (aucun article, aucune vente) mène quand même à son écran : son
    // écran vide dit quoi faire (banc premiers-pas D9 : aucune rangée éteinte sans geste).
    const peut = !fait && x.etat !== 'lecture' && (x.etat !== 'attend' || deGeste(x));
    // (revue de #2158) L'étape en cours est dite UNE fois, par le robot au-dessus : sa rangée n'est pas dans la liste (`tue`).
    // Seule exception : une étape devenue « en cours » SOUS SES YEUX garde sa rangée, marquée « Maintenant » (même hauteur).
    const maintenant = !etat.fini && cour && cour.cle === x.cle;
    if (!etat.fini && tue === x.cle) return null;
    return (
      <Rangee key={x.cle} icone={iconeEtape(x.cle)} titre={tr('pp.t.' + x.cle)} sousTitre={maintenant ? tr('pp.maintenant') : phrase(x)}
        fin={fait ? 'coche' : peut ? 'chevron' : undefined} onClick={peut ? () => faireGeste(x.geste) : undefined}
        className={maintenant ? 'pp-maintenant' : ''}
        attrs={{ 'data-pp-etape': x.cle, 'data-pp-etat': x.etat, ...(maintenant ? { 'data-pp-maintenant': '' } : {}), ...(fait && neuves.has(x.cle) ? { 'data-pp-neuf': '' } : {}) }}/>
    );
  };
  return (
    <Page titre={tr('pp.titre')} attrs={{ 'data-premiers-pas': `${etat.faites}/${etat.total}`, 'data-pp-fini': etat.fini ? '1' : '0' }}>
      <Progression pct={etat.enLecture && !etat.faites ? null : pct} texte={etat.enLecture ? tr('pp.s.lecture') : tr('pp.rang', { n: etat.faites, total: etat.total })}
        attrs={{ 'data-pp-progression': String(etat.faites) }}/>
      {/* LE ROBOT de VRM (le dessin de l'extension) dit l'étape en cours. Le bloc a UNE hauteur, quel que soit son contenu
          (lecture, étape, fini) : rien ne saute quand une étape arrive ou part (CLS 0, banc premiers-pas). */}
      <Groupe attrs={{ 'data-pp-courante': etat.fini ? 'fini' : cour ? cour.cle : '', 'data-pp-tue': tue || '', 'data-pp-tue-etat': ((etat.etapes.find((x) => x.cle === tue) || {}).etat) || '' }}>
        <div className={'pp-courante' + (etat.fini ? ' pp-fini' : '')} role="status" aria-live="polite">
          <div className="pp-conseil">
            <span className="pp-tete"><Robot taille={44} humeur={etat.fini ? 'content' : 'regarde'}/></span>
            <div className="pp-bulle" key={etat.fini ? 'fini' : cour ? cour.cle : 'lecture'}>
              <h2 className="pp-courante-titre">{etat.fini ? tr('pp.fini') : cour ? tr('pp.t.' + cour.cle) : tr('pp.s.lecture')}</h2>
              {!etat.fini && cour ? <p className="pp-courante-phrase">{phrase(cour)}</p> : null}
            </div>
          </div>
          {!etat.fini && cour ? (
            // (revue de #2158) LE plein de l'écran, une des quatre formes (`.sb-btn-plein`, en pilule) ; une flèche seulement vers un autre site.
            <div className="pp-geste"><button type="button" className="sb-btn-plein sb-btn-plein--barre pp-geste-plein" onClick={() => faireGeste(cour.geste)} data-pp-geste={cour.geste}>
              {geste_dehors(cour.geste) ? <Icon name="sortir" size={18}/> : null}{tr('pp.b.' + cour.geste)}</button></div>
          ) : <div className="pp-geste-place" aria-hidden="true"/>}
        </div>
      </Groupe>
      <Groupe titre={tr('pp.g.etapes')} attrs={{ 'data-pp-liste': '' }}>{req.map(ligne)}</Groupe>
      {sites.length ? <Groupe titre={tr('pp.g.sites')} attrs={{ 'data-pp-sites': sites.map((x) => x.cle).join(',') }}>{sites.map(ligne)}</Groupe> : null}
      {gestes.length ? <Groupe titre={tr('pp.g.gestes')} attrs={{ 'data-pp-gestes': '' }}>{gestes.map(ligne)}</Groupe> : null}
      {autres.length ? <Groupe titre={tr('pp.g.autres')} attrs={{ 'data-pp-autres': '' }}>{autres.map(ligne)}</Groupe> : null}
      {/* (17 déc., brancher-sites) Tous ses sites au même endroit : « Mes sites » dit lequel est relié et le geste de chacun. */}
      <Groupe attrs={{ 'data-pp-mes-sites': '' }}>
        <Rangee icone={<Icon name="sites" size={22}/>} titre={tr('ms.titre')} sousTitre={tr('ms.pp')} fin="chevron" onClick={() => aller('?tab=messites')} attrs={{ 'data-ms-entree': 'premierspas' }}/>
      </Groupe>
      <Pourquoi>{tr('pp.pourquoi')}</Pourquoi>
      <HoteTutoInstaller/>
    </Page>
  );
}

// ── LA CARTE D'AUJOURD'HUI ───────────────────────────────────────────────────
// Montée seulement pour un compte NOUVEAU (la coque l'a déjà vérifié) : les lectures ne partent que là.
function CarteLue({ comptesVinted, ecarte, onMasquer, onFini }) {
  useLangue();
  // (17 déc., revue de #2158) Les MÊMES entrées que la page (comptes, comptes écartés) : le même « N sur M » des deux côtés.
  const etat = usePremiersPas({ comptesVinted, ecarte });
  const proprio = useEstProprietaire();
  const base = { reglage: load(CLE_BIEN_DEMARRER, null), coupe: coupeeParReglage(), proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), parcours: lireParcoursNouveau(load(CLE_PARCOURS_NOUVEAU, null)) };
  const montrer = carteAMontrer({ etat, ...base });
  // Pendant la lecture, la carte tient DÉJÀ sa place (même hauteur, le robot qui regarde) : rien ne saute quand elle se
  // remplit (CLS 0). Rien n'est coché ni compté pendant ce temps (« Je vérifie… »).
  const enPlace = !montrer && etat.enLecture && carteAMontrer({ etat: { ...etat, enLecture: false, fini: false, total: etat.total || 1 }, ...base });
  // Tout capté : la carte s'en va pour de bon (la page reste dans le menu du compte) — elle ne reviendra pas « tenir sa place »
  // pour rien à chaque visite.
  React.useEffect(() => { if (etat.fini && !etat.enLecture && onFini) onFini(); }, [etat.fini, etat.enLecture]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!montrer && !enPlace) return null;
  const cour = montrer ? etat.etapes.find((x) => x.cle === etat.courante) || null : null;
  return (
    // Le titre et le « × » sont DANS la carte (revue de #2117 : posés au-dessus, ils flottaient hors d'elle, collés au bloc
    // d'avant) ; l'écart au bloc d'avant est celui de la page (premiers-pas.css, banc premiers-pas S8).
    <Groupe className="pp-carte" attrs={{ ...(montrer ? { 'data-pp-carte': `${etat.faites}/${etat.total}` } : { 'data-pp-carte-place': '' }),
      onClick: (e) => { if (montrer && !(e.target && e.target.closest && e.target.closest('[data-pp-masquer], [data-pp-guider]'))) aller('?tab=premierspas'); } }}>
      <div className="pp-carte-tete">
        <h2 className="pp-carte-titre">{tr('pp.titre') + ' · ' + (montrer ? tr('pp.rang', { n: etat.faites, total: etat.total }) : '…')}</h2>
        <BoutonIcone libelle={tr('pp.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-pp-masquer': '' }}/>
      </div>
      <Progression pct={montrer && etat.total ? Math.round((etat.faites / etat.total) * 100) : null}/>
      {/* (17 déc., revue de #2158) Le robot, le titre entier sur une ligne, une phrase courte, le chevron : la carte ENTIÈRE ouvre
          Premiers pas (la rangée est le bouton ; un toucher ailleurs dans la carte, hors « × », fait la même chose). */}
      <Rangee icone={<span className="pp-tete pp-tete-carte"><Robot taille={28} humeur="regarde"/></span>} titre={cour ? tr('pp.t.' + cour.cle) : tr('pp.s.lecture')}
        sousTitre={cour ? phraseCourte(cour) : '\u00a0'} fin="chevron"
        onClick={() => aller('?tab=premierspas')} attrs={{ 'data-pp-guider': '', ...(cour ? { 'data-pp-carte-suivante': cour.cle } : { 'data-pp-carte-attente': '' }) }}/>
    </Groupe>
  );
}
export function CartePremiersPas({ comptesVinted, ecarte, bienDemarrer = false }) {
  const proprio = useEstProprietaire();
  const [reglage, setReglage] = useStateCle(CLE_BIEN_DEMARRER, () => load(CLE_BIEN_DEMARRER, null));
  const [aides, setAides] = useStateCle(CLE_AIDES, () => load(CLE_AIDES, null));
  React.useEffect(() => { const f = () => setAides(load(CLE_AIDES, null)); window.addEventListener('vrm:aides-accueil', f); return () => window.removeEventListener('vrm:aides-accueil', f); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Les conditions qui ne demandent aucune lecture, d'abord : rien n'est lu pour Julien, un compte d'avant ou une carte fermée.
  // Le parcours plein écran d'un nouveau, relu quand il avance (sa fin rend la main à la carte sans recharger).
  const [, majParcours] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === CLE_PARCOURS_NOUVEAU) majParcours(); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const parcours = load(CLE_PARCOURS_NOUVEAU, null);
  const avant = carteAMontrer({ etat: { total: 1 }, reglage, coupe: !!lireAides(aides).off.premiersPas, proprietaire: proprio, inscritLe: AUTH.user && AUTH.user.created_at, exemple: exempleActif(), bienDemarrer, parcours: lireParcoursNouveau(parcours) });
  if (!avant) return null;
  const fermer = () => { const v = reglageMasque(); save(CLE_BIEN_DEMARRER, v); setReglage(v); };
  return <CarteLue comptesVinted={comptesVinted} ecarte={ecarte} onMasquer={fermer} onFini={fermer}/>;
}
export default EcranPremiersPas;
