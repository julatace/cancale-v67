// ── src/admin/animations/Scenes.jsx — UNE ANIMATION, JOUÉE POUR DE VRAI (27 déc. 2026) ──────────────────────────────────────────────
// Rendue par src/main.jsx dans le CADRE de l'onglet « Animations » (Administration) et nulle part ailleurs : le bac à sable de
// src/modeExemple.js y est installé AVANT tout module (stockage en mémoire, base et /api répondus sur place, extension coupée).
// Donc : le VRAI composant, des données INVENTÉES, et rien n'est écrit ni envoyé — quel que soit le bouton touché.
//   · 'scene' : le composant seul, avec des `deps` factices ; 'app' : la vraie app, puis l'événement qui déclenche l'animation ;
//   · 'ext'  : le fichier de l'extension tel quel, avec un faux `chrome` (rien ne sort).
// `finir()` prévient l'onglet que l'animation est terminée (« Rejouer », ou la suivante).
import React from 'react';
import { tr, ajouterSourceApp } from '../../i18n/index.js';
import frApp from '../../i18n/langues/fr.js';   // tout le français : une scène se joue sans App.jsx, qui le pose d'habitude
import { useLangue } from '../../i18n/react.js';
import { lazySur } from '../../chargementSur.js';
import { animationDe } from './catalogue.js';
import { commeAnimation } from '../parcoursClient/etapes.js';   // (28 déc.) Administration → « Parcours client » : ses étapes « app » se jouent ici
import './scenes.css';

ajouterSourceApp(frApp);
const App = lazySur(() => import('../../App.jsx'));
// Un moment de l'app se joue avec TOUTES ses feuilles de style (App.jsx les pose) : le même dessin que pour l'utilisateur. La page
// publique, elle, n'a jamais l'app : `vitrine`.
const paresseux = (f) => lazySur(() => Promise.all([f(), import('../../App.jsx')]).then(([m]) => m));
const vitrine = (f) => lazySur(() => Promise.all([f(), import('../../accueil/accueil.css')]).then(([m]) => m));
const rien = () => {};
// Les trois titres d'exemple, à tour de rôle.
const article = (i) => [tr('anim.ex.article1'), tr('anim.ex.article2'), tr('anim.ex.article3')][(i - 1) % 3];
const PHOTO = '/exemple/nike-air-max-90-blanche-400.webp', PHOTO_B = '/exemple/adidas-samba-og-blanche-400.webp';

// `load` / `save` d'un composant qui les attend : une mémoire d'un instant, jamais le stockage.
const memoire = () => { const m = new Map(); return { load: (k, d) => (m.has(k) ? m.get(k) : d), save: (k, v, f) => { m.set(k, v); if (typeof f === 'function') f(true); } }; };
const depsPro = () => ({ ...memoire(), isCloudReady: () => true, estRelie: () => false, typesVinted: async () => ({ 111: 'pro' }), typesEbay: async () => null,
  lireFiche: async () => ({ nom: tr('anim.ex.entreprise'), siret: '0'.repeat(14) }), lireRegistreNuage: async () => null, logins: async () => ({ 'vinted:111': tr('anim.ex.compte') }),
  lireReglage: async () => ({}), ecrireReglage: async () => false, chercherEntreprise: async () => null, pays: () => 'FR', urssafIci: () => true, paysComptes: () => ({ 'vinted:111': 'FR' }), questionPosee: () => false, noterQuestion: rien, ouvrirFactures: rien });

// Un composant dont le fichier exporte plusieurs choses.
const Film = vitrine(() => import('../../accueil/FilmVente.jsx'));
const Demonstration = vitrine(() => import('../../accueil/Demonstration.jsx'));
const Simulations = vitrine(() => import('../../accueil/Simulations.jsx'));
const CodeEmail = paresseux(() => import('../../codeEmail/CodeEmail.jsx'));
const AccueilSites = paresseux(() => import('../../premiersPas/AccueilSites.jsx').then((m) => ({ default: m.AccueilSites })));
const LigneFete = paresseux(() => import('../../premiersPas/PremiersPas.jsx').then(() => import('../../parcoursEssai/PremiersGestes.jsx')).then((m) => ({ default: m.LigneFete })));
const CarteCompteAjoute = paresseux(() => import('../../compteAjoute/CompteAjoute.jsx').then((m) => ({ default: m.CarteCompteAjoute })));
const FeuilleComptePro = paresseux(() => import('../../CompteProSiret.jsx').then((m) => ({ default: m.FeuilleComptePro })));
const MomentPro = paresseux(() => import('../../vu/MomentPro.jsx'));
const QuestionNotifs = paresseux(() => import('../../accueilNouveaux/AccueilNouveaux.jsx').then((m) => ({ default: m.QuestionNotifs })));
const Explication = paresseux(() => import('../../reconnu/Explication.jsx'));
const TutoBoite = paresseux(() => Promise.all([import('../../TutoBoite.jsx'), import('../../relier-ma-boite.css')]).then(([m]) => m));
const StudioTuto = paresseux(() => import('../../StudioTuto.jsx'));
const GuideIphone = paresseux(() => import('../../GuideIphone.jsx'));
const FeteRobot = paresseux(() => import('../../ecrans/FeteVente.jsx').then((m) => ({ default: m.FeteRobot })));
const VenteLue = paresseux(() => import('../../robot/VenteLue.jsx'));
const ArriveeBordereau = paresseux(() => import('../../colis/ArriveeBordereau.jsx'));
const PassageCalculs = paresseux(() => import('../../robot/PassageCalculs.jsx'));
const ExpliqueMondialRelay = paresseux(() => import('../../ExpliqueMondialRelay.jsx'));
const DemoLecteur = paresseux(() => import('../../demos/DemoLecteur.jsx'));
const Aides = paresseux(() => Promise.all([import('../../composants/AideAnimation.jsx'), import('../../aideAnimations.js')]).then(([a, d]) => ({
  default: () => <div className="an-sc-aides">{Object.keys(d.ANIMATIONS_ECRANS).map((k) => <section key={k}><h2>{d.ANIMATIONS_ECRANS[k].titre}</h2><a.AideAnimation cle={k}/></section>)}</div> })));
const BienDemarrer = paresseux(() => Promise.all([import('../../bienDemarrer/BienDemarrer.jsx'), import('../../bienDemarrer/Accompagnement.jsx')]).then(([b, a]) => ({
  default: function Guide() {
    const etapes = [{ cle: 'extension', etat: 'fait' }, { cle: 'compte', etat: 'afaire' }, { cle: 'lecture', etat: 'afaire' }];
    const [cle, setCle] = React.useState('compte');
    return <><b.default etapes={etapes} onEtape={setCle} onGuider={setCle} onMasquer={rien}/>{cle ? <a.default ouverte etapes={etapes} cle={cle} setCle={setCle} nav="chrome" onGeste={rien} onFermer={() => setCle(null)}/> : null}</>;
  } })));
// « Nouveau » : trois rangées, dont deux lues depuis la dernière visite.
const RangeesNouveau = paresseux(() => Promise.all([import('../../vu/Nouveaute.jsx'), import('../../natif/index.js')]).then(([V, N]) => {
  const m = memoire(); V.brancherNouveautes(m);
  return { default: () => <N.Page titre={tr('anim.ex.ventes')}><N.Groupe>{[1, 2, 3].map((i) => (
    <N.Rangee key={i} titre={article(i)} sousTitre={tr('anim.ex.compte')} droite={<b>{[45, 60, 38][i - 1]} €</b>} fin={i < 3 ? <V.MarqueNouveau genre="ventes" id={'ex' + i} t={Date.now() + 5000}/> : undefined}/>))}</N.Groupe></N.Page> };
}));
const NouveauteEntouree = paresseux(() => Promise.all([import('../../SurbrillanceNouveaute.jsx'), import('../../surbrillanceNouveaute.js'), import('../../natif/index.js')]).then(([S, R, N]) => ({
  default: function Entouree() {
    React.useEffect(() => { const t = setTimeout(() => R.demanderSurbrillance({ id: 'exemple', tab: 'exemple', cible: '[data-anim-cible]' }), 500); return () => clearTimeout(t); }, []);
    return <N.Page titre={tr('anim.ex.ventes')}><N.Groupe>{[1, 2, 3].map((i) => <N.Rangee key={i} titre={article(i)} sousTitre={tr('anim.ex.compte')} attrs={i === 2 ? { 'data-anim-cible': '' } : null}/>)}</N.Groupe><S.default tab="exemple"/></N.Page>;
  } })));
const MonteeSite = paresseux(() => import('../../navigation/MonteeSite.jsx').then((m) => ({ default: function Montee() { React.useEffect(() => { m.ouvrirMonteeSite('ebay'); }, []); return <m.HoteMonteeSite/>; } })));
// L'île de l'app, puis ce qui la remplit.
const avecIle = (jouer) => paresseux(() => import('../../natif/Ile.jsx').then((I) => ({ default: function Ile({ a }) {
  React.useEffect(() => { let t = [], mort = false; const plus = (f, ms) => t.push(setTimeout(() => { if (!mort) f(); }, ms)); Promise.resolve(jouer({ a, plus })).catch(rien); return () => { mort = true; t.forEach(clearTimeout); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const C = I.Ile || I.default; return <><Fond/><C/></>;
} })));
const IleArrivee = avecIle(async ({ a }) => { const m = await import('../../natif/ileArrivees.js'); m.annoncerArrivee({ sorte: a.arrivee, id: 'exemple', n: a.arrivee === 'vente' ? 1 : 3, photo: a.arrivee === 'vente' ? PHOTO : null, droite: a.arrivee === 'vente' ? '45 €' : '' }); });
const IleVoyage = avecIle(async ({ plus }) => { const m = await import('../../natif/voyage.js'); const v = m.partir({ photo: PHOTO, numero: '124', titre: tr('anim.ex.article1'), sites: ['ebay'] }); plus(() => v.arrive('ebay'), 2200); });
const IleRelies = avecIle(async ({ plus }) => { const m = await import('../../natif/relier-anim.js'); let fin; const issue = new Promise((ok) => { fin = ok; });
  m.relierDeux({ a: { photo: PHOTO, numero: '124', titre: tr('anim.ex.article1') }, b: { photo: PHOTO_B, numero: '124', titre: tr('anim.ex.article1') }, numero: '124', issue, ouvrir: false }); plus(() => fin({ ok: true }), 1500); });

// Un fond d'écran calme (une liste d'exemple) derrière une île ou une fête : on voit OÙ elle se pose.
function Fond({ titre = '', enfant = null }) {
  return (
    <div className="vrm-main an-sc-fond"><header className="n-barre-titre an-sc-tete"><h1 className="n-grand-titre">{titre || tr('anim.ex.ventes')}</h1></header>
      <ul>{[1, 2, 3, 4, 5].map((i) => <li key={i} data-vn-rang={'ex' + i} data-arrivee-id={'ex' + i}><img src={i % 2 ? PHOTO : PHOTO_B} alt=""/><span><b>{article(i)}</b><small>{tr('anim.ex.compte')}</small></span><i>{[45, 60, 38, 52, 29][i - 1]} €</i></li>)}</ul>{enfant}</div>);
}
// Une vente « lue à l'instant » : le repère de l'appareil (en mémoire ici) d'abord.
function Vente() {
  const [rangs, setRangs] = React.useState(null);
  React.useEffect(() => { try { localStorage.setItem('vrm_robot_ventes_vues', JSON.stringify({ amorce: Date.now() - 60000, vus: [] })); } catch (_) {}
    const t = setTimeout(() => setRangs([{ cle: 'ex1', site: 'vinted', prix: '45 €', num: '124', vendueLe: Date.now() }]), 500); return () => clearTimeout(t); }, []);
  return <Fond enfant={<VenteLue rangs={rangs}/>}/>;
}
function Passage() {
  React.useEffect(() => { import('../../abonnement/etatAbonnement.js').then((m) => m.publierAbonnement({ ok: true, plan: 'pro', actif: true, droits: { calculs: true }, passageCalculs: { id: 'p1766800000000', de: 'extension', vers: 'pro', le: new Date().toISOString() } })).catch(rien); }, []);
  return <PassageCalculs lire={(k) => ({ vrm_stats_ventes: { l: Array.from({ length: 48 }, () => ({})) }, vinted_urssaf_mois: { mois: [1, 2, 3, 4, 5, 6] } }[k] || null)}/>;
}

// ── LA VRAIE APP, puis le vrai geste ──
function DansApp({ a }) {
  React.useEffect(() => {
    let mort = false, t = 0, essais = 0;
    const suite = (ms) => { t = setTimeout(tour, ms); };
    const tour = () => {
      if (mort) return;
      if (document.querySelector(a.voir)) { document.documentElement.setAttribute('data-anim-lancee', ''); return; }
      // La coque montée (pas seulement son attente), puis le geste, refait tant que rien n'est à l'écran.
      if (!document.querySelector('.vrm-main h1') || document.querySelector('[data-demarrage-attente]')) { suite(250); return; }
      if (essais++ > 14) { document.documentElement.setAttribute('data-anim-erreur', 'pas-ouverte'); return; }
      if (a.onglet) window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + a.onglet }));
      else window.dispatchEvent(new CustomEvent(a.evt, { detail: a.detail }));
      suite(1500);
    };
    suite(600);
    return () => { mort = true; clearTimeout(t); };
  }, [a]);
  return <App/>;
}

// ── L'EXTENSION, son vrai fichier avec un faux `chrome` ──
const script = (src) => new Promise((ok, non) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = non; document.head.appendChild(s); });
function fauxChrome() {
  const ecoutes = []; const m = {};
  const c = { runtime: { id: 'exemple', lastError: null, getURL: (x) => x, onMessage: { addListener: (f) => ecoutes.push(f) }, sendMessage: (x, f) => { const g = typeof f === 'function' ? f : null; if (g) setTimeout(() => g(undefined), 0); } },
    storage: { local: { get: (k, f) => { if (typeof f === 'function') { f({ ...m }); return undefined; } return Promise.resolve({ ...m }); }, set: (o, f) => { Object.assign(m, o); if (typeof f === 'function') f(); return Promise.resolve(); } }, onChanged: { addListener: rien } },
    i18n: { getUILanguage: () => document.documentElement.lang || 'fr' } };
  try { Object.defineProperty(window, 'chrome', { configurable: true, value: c }); } catch (_) {}
  return (msg) => { for (const f of ecoutes) f(msg, { id: 'exemple' }); };
}
const ACHATS = Array.from({ length: 6 }, (_, i) => ({ tx: String(9100000101 + i), prix: [22, 25, 28, 31, 34, 37][i] }));
const PageLue = () => <div className="an-sc-page"><h1>{tr('anim.ex.achats')}</h1><table><tbody>{ACHATS.map((x, i) => <tr key={x.tx}><td><img src={i % 2 ? PHOTO : PHOTO_B} alt=""/></td><td><a href={'/purchases/' + x.tx} onClick={(e) => e.preventDefault()}>{article(i + 1)}</a></td><td>{x.prix} €</td></tr>)}</tbody></table></div>;
function DansExtension({ a, finir }) {
  React.useEffect(() => {
    let mort = false;
    (async () => {
      const envoyer = fauxChrome();
      const S = await import('./fichiersExtension.js');
      if (mort) return;
      if (a.id === 'ext-visite') {
        const st = document.createElement('style'); st.textContent = S.styleFenetre; document.head.appendChild(st);
        document.body.setAttribute('data-connexion', 'connecte');
        await script(S.visite);
        if (!mort && window.VRM_VISITE) { window.VRM_VISITE.monter(0);
          const o = new MutationObserver(() => { if (!document.querySelector('[data-visite-ext]')) { o.disconnect(); finir(); } }); o.observe(document.body, { childList: true, subtree: true }); }
      } else if (a.id === 'ext-message') { await script(S.ui); if (!mort && window.VRM_UI) window.VRM_UI.ile('✓ ' + tr('anim.ex.message')); }
      else { await script(S.bilan);
        if (!mort) envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: { source: 't3', compte: '', vue: 'achats', lus: 6, nouveaux: { achats: 5 }, maj: 1, comptes: 1, comptesZero: 0, ecartes: {}, anomalies: [], pasSu: '', at: Date.now(), premier: true, montrer: true },
          lignes: ACHATS.map((x, i) => ({ v: i === 3 ? 'maj' : 'nouveau', tx: x.tx, items: [], photo: '' })) }); }
      document.documentElement.setAttribute('data-anim-lancee', '');
    })().catch(() => document.documentElement.setAttribute('data-anim-erreur', 'extension'));
    return () => { mort = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return a.id === 'ext-visite' ? <div className="an-sc-fenetre"><main id="auth"/></div> : <PageLue/>;
}

// `finir` : l'animation est finie. Aucune de ces fonctions ne fait autre chose que la dire finie.
export const SCENES = {
  'film-accueil': () => <Clic sel="[data-film-geste]"><div className="av an-sc-public"><Film/></div></Clic>,
  demonstration: () => <div className="av an-sc-public av-demo"><Demonstration/></div>,
  simulations: () => <div className="av an-sc-public"><Simulations/></div>,
  'code-email': (f) => <div className="an-sc-centre"><CodeEmail email="exemple@exemple.fr" onValider={async () => { f(); return { ok: true }; }} onRenvoyer={async () => ({ ok: true })} onLien={rien} onColler={async () => ''} onRetour={f} onModifier={f}/></div>,
  ouverture: () => null,   // le vrai écran d'ouverture (index.html), laissé à l'écran (src/modeExemple.js le cache pour les autres)
  'robot-bienvenue': (f) => <AccueilSites prenom={tr('anim.ex.prenom')} onChoisir={f} onPasser={f}/>,
  'fete-geste': () => <div className="vrm-main an-sc-marge"><LigneFete cle="benefice" onVue={rien}/></div>,
  'bien-demarrer': () => <div className="vrm-main an-sc-marge"><BienDemarrer/></div>,
  'compte-ajoute': (f) => <><Fond/><div className="n-ca-zone"><CarteCompteAjoute onFin={f} groupe={{ total: 1, montres: [{ cle: 'vinted:111', id: '111', site: 'vinted', source: 'vinted', nom: tr('anim.ex.compte'), photoUrl: '', photoOk: false }] }}/></div></>,
  'compte-pro': (f) => <><Fond/><FeuilleComptePro compte={{ uid: '111', login: tr('anim.ex.compte'), siretLu: null, noms: [] }} deps={depsPro()} onFermer={f} onFait={rien}/></>,
  'compte-pro-relie': () => <><Fond/><MomentPro deps={depsPro()}/></>,
  nouveau: () => <div className="vrm-main"><RangeesNouveau/></div>,
  notifications: (f) => <><Fond/><div className="vrm-an-voile"><div className="vrm-an-feuille" role="dialog" aria-modal="true"><span className="vrm-an-poignee" aria-hidden="true"/><QuestionNotifs mode="demander" moment="colis-suivi" deps={memoire()} onFini={f}/></div></div></>,
  filigrane: (f) => <><Fond/><div className="rc-hote an-sc-dessus"><Explication onFin={f}/></div></>,
  'relier-emails': (f) => <TutoBoite ouverte onFermer={f} messagerie="gmail" adresse="exemple@vrm.center"/>,
  'studio-photo': (f) => <div className="an-sc-marge"><StudioTuto reglage={null} famille="vetements" onFini={f} onFermer={f}/></div>,
  iphone: (f) => <div className="vrm-main an-sc-marge"><GuideIphone onFermer={f}/></div>,
  'vente-fete': (f) => <><Fond/><FeteRobot n={1} cles={['exemple']} reduit={reduit()} onFin={f}/></>,
  'vente-lue': () => <Vente/>,
  bordereau: () => <Fond enfant={<ArriveeBordereau nouveaux={[{ id: 'ex1', titre: tr('anim.ex.article1'), num: '124', transporteur: 'Mondial Relay', transporteurCle: 'mondialrelay', photo: PHOTO }]}/>}/>,
  'mise-en-ligne': (f, a) => <IleVoyage a={a}/>,
  'articles-relies': (f, a) => <IleRelies a={a}/>,
  'nouveaute-entouree': () => <div className="vrm-main"><NouveauteEntouree/></div>,
  'offre-superieure': () => <><Fond/><Passage/></>,
  'site-ferme': () => <><Fond/><MonteeSite/></>,
  'mondial-relay': () => <div className="vrm-main an-sc-marge"><ExpliqueMondialRelay/></div>,
  aides: () => <div className="vrm-main an-sc-marge"><Aides/></div>,
};
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Un film qui attend SON toucher : ce cadre est ouvert par son toucher sur « Voir », le film part donc seul.
function Clic({ sel, children }) {
  React.useEffect(() => { let n = 0; const t = setInterval(() => { const b = document.querySelector(sel); if (b) { clearInterval(t); b.click(); } else if (++n > 60) clearInterval(t); }, 150); return () => clearInterval(t); }, [sel]);
  return children;
}
class Garde extends React.Component {
  constructor(p) { super(p); this.state = { ko: false }; }
  static getDerivedStateFromError() { return { ko: true }; }
  componentDidCatch(e) { try { document.documentElement.setAttribute('data-anim-erreur', String((e && e.message) || e).slice(0, 200)); } catch (_) {} }
  render() { return this.state.ko ? <p className="an-sc-erreur" role="alert">{tr('anim.rate')}</p> : this.props.children; }
}
const Lancee = () => { React.useEffect(() => { document.documentElement.setAttribute('data-anim-lancee', ''); }, []); return null; };

export default function Scenes({ id }) {
  useLangue();
  const a = animationDe(id) || commeAnimation(id);
  const finir = React.useCallback(() => { try { window.parent.postMessage({ vrmAnimation: 'fini', id }, window.location.origin); } catch (_) {} }, [id]);
  React.useEffect(() => { document.documentElement.setAttribute('data-anim-scene', id); }, [id]);
  if (!a) return <p className="an-sc-erreur" role="alert">{tr('anim.rate')}</p>;
  if (a.sorte === 'app') return <Garde><React.Suspense fallback={null}><DansApp a={a}/></React.Suspense></Garde>;
  if (a.sorte === 'ext') return <Garde><DansExtension a={a} finir={finir}/></Garde>;
  const scene = a.film ? <div className="an-sc-centre"><DemoLecteur id={a.film} onFin={finir}/></div> : a.arrivee ? <IleArrivee a={a}/> : SCENES[id] ? SCENES[id](finir, a) : null;
  return <Garde><React.Suspense fallback={null}>{scene}<Lancee/></React.Suspense></Garde>;
}
