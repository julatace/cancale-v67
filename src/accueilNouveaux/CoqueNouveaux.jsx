// ── src/accueilNouveaux/CoqueNouveaux.jsx — QUAND montrer le bilan, le premier colis, la question des notifications ─────────────
// (1er janv., budget-vitesse) Sorti d'AccueilNouveaux.jsx : cette coque est montée à CHAQUE ouverture, pour tous ; ses trois scènes (dessins,
// styles, 26 Ko compressés) ne servent qu'une fois dans la vie d'un compte. Elles n'arrivent qu'au moment où l'une d'elles s'ouvre. Mêmes règles.
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { CLE_BILAN_MINUTE, bilanMinute, doitMontrerBilan, marqueurBilan } from '../bilanMinute.js';
import { CLE_PREMIER_COLIS, EVT_BORDEREAU_IMPRIME, doitAccompagner, fenetreOuverte } from '../premierColis.js';
import { CLE_NOTIFS_DEMANDE, quoiProposer, estLienSuivi } from '../notifsBonMoment.js';
import { CLE_ECRANS_VUS, premiereListe, marquerVu, signalerEcransVus } from '../ecransVus.js';
import { estInstallee } from '../guideIphone.js';
const scene = (nom) => lazySur(() => import('./AccueilNouveaux.jsx').then((m) => ({ default: m[nom] })));
const BilanMinute = scene('BilanMinute'), PremierColis = scene('PremierColis'), FeuilleNotifs = scene('FeuilleNotifs');
const estIos = () => { try { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (_) { return false; } };
const permission = () => { try { return typeof Notification === 'undefined' ? 'absent' : Notification.permission; } catch (_) { return 'absent'; } };


// ══ LE MONTAGE DANS LA COQUE ════════════════════════════════════════════════
// `deps` : { load, save, isCloudReady, onCloudReady, exempleActif, enTeteSession, FermeAuRetour,
//            bilanLignes, aExpedierPourCarte, lireImports, creeLe }.
// `donnees` : { vendu, caParMois, enLigne, luUneFois, parcours }. `retenu` : une autre feuille devant.
export function AccueilNouveauxCoque({ tab, retenu = false, donnees = {}, deps }) {
  const [pret, setPret] = React.useState(() => !!deps.isCloudReady());
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => {
    const off = deps.onCloudReady(() => { setPret(true); maj(); });
    const f = (e) => { const k = e && e.detail && e.detail.k; if ([CLE_ECRANS_VUS, CLE_BILAN_MINUTE, CLE_PREMIER_COLIS, CLE_NOTIFS_DEMANDE].includes(k)) { maj(); if (k === CLE_ECRANS_VUS) signalerEcransVus(); } };
    window.addEventListener('vrm:save', f);
    return () => { if (typeof off === 'function') off(); window.removeEventListener('vrm:save', f); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const exemple = !!deps.exempleActif();

  // 138 — la liste des écrans vus : commencée une fois (compte neuf), puis chaque écran ouvert.
  React.useEffect(() => {
    if (!pret || exemple || !tab) return;
    const brut = deps.load(CLE_ECRANS_VUS, null);
    const w = premiereListe(brut, { creeLe: deps.creeLe(), ecran: tab }) || marquerVu(brut, tab);
    if (w) { deps.save(CLE_ECRANS_VUS, w); signalerEcransVus(); }
  }, [pret, exemple, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // 132 — le bilan : une fois, après la première lecture ; ou rejoué (Paramètres → Aide).
  const [bilanOuvert, setBilanOuvert] = React.useState(false);
  const [imports, setImports] = React.useState(undefined);
  React.useEffect(() => { const o = () => setBilanOuvert(true); window.addEventListener('vrm:bilan-minute', o); return () => window.removeEventListener('vrm:bilan-minute', o); }, []);
  const montrer = doitMontrerBilan({ pret, exemple, retenu: retenu || tab !== 'journee', marqueur: deps.load(CLE_BILAN_MINUTE, null), parcours: donnees.parcours, luUneFois: donnees.luUneFois });
  // (1er janv. 2027) La place est prise à la DÉCISION, pas à l'arrivée du morceau : sinon « La communauté VRM » s'ouvrait par-dessus.
  const place = React.useRef(null);
  const rendrePlace = () => { const f = place.current; place.current = null; if (f) f(); };
  React.useEffect(() => rendrePlace, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (montrer && !bilanOuvert && (place.current = deps.reserverFeuille())) { deps.save(CLE_BILAN_MINUTE, marqueurBilan('vu')); setBilanOuvert(true); } }, [montrer]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!bilanOuvert) return undefined; let mort = false; Promise.resolve(deps.lireImports(donnees.uids || [])).then((v) => { if (!mort) setImports(v); }, () => { if (!mort) setImports(null); }); return () => { mort = true; }; }, [bilanOuvert]); // eslint-disable-line react-hooks/exhaustive-deps
  const bilan = bilanOuvert ? bilanMinute({ vendu: donnees.vendu, somme: deps.bilanLignes, caParMois: donnees.caParMois, aExpedier: deps.aExpedierPourCarte(deps.load('vrm_colis_aposter', null)), retirer: deps.load('vrm_colis_retirer', null), enLigne: donnees.enLigne, imports }) : null;
  const finirBilan = (f) => { deps.save(CLE_BILAN_MINUTE, marqueurBilan(f)); setBilanOuvert(false); rendrePlace(); };

  // 137 — le premier colis : le signal d'un bordereau imprimé seul, puis l'attente des fenêtres.
  const [colis, setColis] = React.useState(false);
  const [notifs, setNotifs] = React.useState(null);   // { mode, moment } — la feuille seule
  React.useEffect(() => {
    let attente = 0;
    const surImpression = (e) => {
      if (!doitAccompagner({ pret: deps.isCloudReady(), exemple: !!deps.exempleActif(), marqueur: deps.load(CLE_PREMIER_COLIS, null), evt: e && e.detail })) return;
      const t0 = Date.now();
      clearInterval(attente);
      attente = setInterval(() => {
        if (Date.now() - t0 > 30 * 60000) { clearInterval(attente); return; }
        if (fenetreOuverte([...document.querySelectorAll('[role="dialog"][aria-modal="true"], [data-visionneuse-pdf]')])) return;
        clearInterval(attente); setColis(true);
      }, 500);
    };
    const rejouer = () => setColis(true);
    window.addEventListener(EVT_BORDEREAU_IMPRIME, surImpression); window.addEventListener('vrm:premier-colis', rejouer);
    return () => { clearInterval(attente); window.removeEventListener(EVT_BORDEREAU_IMPRIME, surImpression); window.removeEventListener('vrm:premier-colis', rejouer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 142 — « Suivre » un colis touché, puis le retour dans VRM : la question, une fois.
  const plateforme = () => ({ notif: permission(), ios: estIos(), installee: estInstallee() });
  React.useEffect(() => {
    let suivi = false;
    const clic = (e) => { try { const a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && estLienSuivi(a.getAttribute('href'))) suivi = true; } catch (_) {} };
    const retour = () => {
      if (!suivi || document.visibilityState !== 'visible') return;
      suivi = false;
      const mode = quoiProposer({ moment: 'colis-suivi', marqueur: deps.load(CLE_NOTIFS_DEMANDE, null), plateforme: plateforme(), exemple: !!deps.exempleActif(), pret: deps.isCloudReady() });
      if (mode) setNotifs({ mode, moment: 'colis-suivi' });
    };
    document.addEventListener('click', clic, true);
    document.addEventListener('visibilitychange', retour); window.addEventListener('focus', retour);
    return () => { document.removeEventListener('click', clic, true); document.removeEventListener('visibilitychange', retour); window.removeEventListener('focus', retour); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const notifsColis = colis ? quoiProposer({ moment: 'premier-colis', marqueur: deps.load(CLE_NOTIFS_DEMANDE, null), plateforme: plateforme(), exemple, pret }) : null;

  return <React.Suspense fallback={null}>
    {bilan ? <BilanMinute bilan={bilan} FermeAuRetour={deps.FermeAuRetour} onFin={() => finirBilan('fini')} onPasser={() => finirBilan('passe')} /> : null}
    {colis && !bilan ? <PremierColis deps={deps} notifs={notifsColis} onFini={() => setColis(false)} /> : null}
    {notifs && !colis && !bilan ? <FeuilleNotifs mode={notifs.mode} moment={notifs.moment} deps={deps} onFini={() => setNotifs(null)} /> : null}
  </React.Suspense>;
}
