// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTAT D'UNE LECTURE, EN UNE LIGNE (1er déc.) — Ventes, Achats, Argent, Messages
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/etatLecture.js (pure). Ici : deux petites lectures, gardées 60 s pour
// tous les écrans —
//   · les lignes de ce type, PROJETÉES (`id`, `meta->>capturedAt` : jamais `data`, §4.4),
//     toutes les pages (`lireTout` de l'appelant, §4.5), aux droits du vendeur (RLS) ;
//   · `/api/sante` → `captures` (la sonde des captures du serveur, public, sans donnée).
// Une lecture ratée ⇒ « pas su » ⇒ RIEN n'est ajouté (l'écran dit déjà « pas lu »).
// UNE phrase, sans couleur de reproche (neutre ; ambre seulement quand il y a un geste
// à faire chez lui : ouvrir Vinted sur ce compte, §7).
// ════════════════════════════════════════════════════════════════════════════
import { useRienLu, useRienLuDit } from './rienLu.js';
import React from 'react';
import { tr, date as dateI18n } from './i18n/index.js';
import { Actions } from './natif/Actions.jsx';
import { LigneAlerte } from './natif/v3.jsx';   // (8 déc.) la ligne d'alerte des onglets v3
import { Glyphe } from './natif/icones.jsx';
import { SUFFIXES, TYPES_ECRAN, lusDeLignes, etatEcran } from './etatLecture.js';
import { useHorsLigneEtat } from './horsLigneEtat.js';
import { useVivant, estCache } from './ecransGardes.jsx';

const GARDE_MS = 60e3;
const memo = new Map();   // clé → { t, p }
function garde(cle, f) {
  const x = memo.get(cle);
  if (x && Date.now() - x.t < GARDE_MS) return x.p;
  const p = f().catch(() => null);
  memo.set(cle, { t: Date.now(), p });
  return p;
}
export const oublierEtatLecture = () => memo.clear();

// `lire(query)` → tableau · null : la lecture paginée de l'app (`lireTout`).
function lireLus(type, lire) {
  return garde('lus:' + type, async () => {
    const r = await lire(`id=like.harvest_%25_${SUFFIXES[type]}&select=id,cap:meta->>capturedAt`);
    return lusDeLignes(r, type);
  });
}
function lireCaptures(fetcher) {
  return garde('captures', async () => {
    const r = await fetcher('/api/sante', { cache: 'no-store' });
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    return j && j.ok === true && j.captures && typeof j.captures === 'object' ? j.captures : null;
  });
}

export function phraseEtat(e) {
  if (!e) return '';
  if (e.cle === 'panne') return tr(`lecture.panne.${e.type}`, { date: e.depuis ? dateI18n(e.depuis, { day: 'numeric', month: 'short' }).replace(/\.$/, '') : '—' });
  const comptes = e.comptes.length > 2 ? tr('lecture.comptesN', { n: e.comptes.length }) : e.comptes.join(', ');
  return tr(`lecture.jamais.${e.type}`, { comptes });
}

//   ecran    : 'ventes' · 'achats' · 'compta' · 'messages'
//   comptes  : [{ uid, nom }] (les comptes Vinted reliés, gardés dans les totaux)
//   lire     : (query) → Promise<tableau | null>
// (8 déc., cases-fixes — Julien : « ça bouge quand ça charge ») La DERNIÈRE ligne dite pour cet écran et ces comptes est
// redite dès la première image (cet appareil seulement) puis remplacée par la relecture : avant, la ligne naissait au-dessus
// d'un écran déjà peint et le poussait (Messages : 71 px). Rien n'est inventé : c'est la ligne déjà lue, relue aussitôt.
const CLE_VU = 'vrm_etat_lecture_vu';
function dernierVu(cle) {
  try { const m = JSON.parse(localStorage.getItem(CLE_VU) || '{}'); const e = m && m[cle]; return e && typeof e === 'object' && e.cle ? e : null; } catch (_) { return null; }
}
// (8 déc., cases-fixes-2) Gardée aussi sous `ecran|*` : redite avant que les comptes soient lus (`comptes` null), puis relue.
function retenirVu(cle, e) {
  try { const m = JSON.parse(localStorage.getItem(CLE_VU) || '{}') || {}; const tous = cle.split('|')[0] + '|*';
    for (const k of [cle, tous]) { if (e) m[k] = e; else delete m[k]; } localStorage.setItem(CLE_VU, JSON.stringify(m)); } catch (_) { /* rien */ }
}

// L'écran de l'onglet a-t-il déjà montré quelque chose ? (10 déc., chargement stable) Son attente aussi : ses os, sa copie
// ou son instantané sont peints — une ligne née au-dessus les poussait (Argent : ~70 px).
function ecranMontre() {
  try { return [...document.querySelectorAll('.vrm-main .vrm-attente')].some((x) => x.getClientRects().length); } catch (_) { return false; }
}
const copiePerimee = (ecran) => { try { window.dispatchEvent(new CustomEvent('vrm:copie-perimee', { detail: ecran })); } catch (_) {} };
// (17 déc., ouverture-instantanee — audit de performance §4 : Messages n'avait JAMAIS de copie) La copie de CET écran montrée en ce
// moment porte-t-elle la ligne, et où ? 'tete' (dans le flux) · 'flotte' · 'aucune' · undefined (pas de copie montrée).
// À l'ouverture de l'app le morceau arrive toujours `tard` : la ligne gardée flottait ET déclarait la copie périmée, donc la copie
// n'était jamais reprise, à chaque visite. Désormais la ligne prend la place que la copie lui a gardée — la copie montrée et
// l'écran vrai ont la même forme — et la copie reprise pendant la visite porte la ligne là où elle est.
function ligneDeLaCopie(ecran) {
  try {
    const c = [...document.querySelectorAll('[data-copie-ecran="' + ecran + '"]')].find((x) => x.getClientRects().length);
    if (!c) return undefined;
    const l = c.querySelector('.vrm-etat-lecture');
    return !l ? 'aucune' : l.hasAttribute('data-etat-lecture-flottante') ? 'flotte' : 'tete';
  } catch (_) { return undefined; }
}

//   tard     : le morceau est arrivé après le premier rendu de l'écran (App.jsx). Une ligne qui arrive quand l'écran a déjà
//              montré quelque chose est dite FLOTTANTE au-dessus de la barre d'onglets (rien ne bouge, « rien lu » reste dit),
//              puis en tête dès la première image à la prochaine ouverture.
// (13 déc., fix-messages) « Flottante » ne veut plus dire posée SUR l'écran : fixe, elle masquait le pseudo et l'heure des
//              conversations (nuit iPhone S11). Elle prend la place réservée à la fin du défilement (src/natif/v3.css) : rien de caché.
// (10 déc., CI offres-objectif) La ligne FLOTTANTE ne passe jamais devant une feuille ouverte : elle couvrait « Envoyer » d'une
// conversation (390, Messages · eBay). Une feuille = `FermeAuRetour` (`__vrmFeuilles`), une boîte `aria-modal` ou `role="dialog"`
// visible, l'entrée d'historique d'une feuille — les mêmes signes que `momentSur` (src/chargementSur.js). Relu tant qu'elle flotte.
function feuilleOuverte() {
  try {
    if (Number(window.__vrmFeuilles) > 0) return true;
    if (window.history && window.history.state && window.history.state.vrmFeuille) return true;
    for (const d of document.querySelectorAll('[aria-modal="true"], [role="dialog"], .vrm-chat-panel, [data-fil-ebay]')) { const r = d.getBoundingClientRect(); if (r.width > 1 && r.height > 1) return true; }
    // Au téléphone, une feuille qui monte couvre la barre d'onglets : ce qui est sous son milieu n'est plus la barre ⇒ couverte.
    const nav = document.querySelector('nav[data-n-onglets]:not([hidden])');
    if (nav) { const r = nav.getBoundingClientRect(); if (r.width > 1 && r.top < window.innerHeight) { const e = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(20, r.height / 2)); if (e && !nav.contains(e) && !e.closest('.vrm-etat-lecture')) return true; } }
  } catch (_) {}
  return false;
}
// (28 déc., fluide2) Un écran gardé CACHÉ (src/ecransGardes.jsx) ne relève plus rien : sa ligne n'est pas dans la page, et chaque relevé
// forçait le style et la mise en page de l'écran montré (4 fois par seconde et par écran gardé), y compris pendant un changement d'onglet.
// Il relit au premier tour après son retour (250 ms au plus).
function useFeuilleOuverte(actif) {
  const [oui, setOui] = React.useState(false);
  const vivant = useVivant();
  React.useEffect(() => {
    if (!actif) { setOui(false); return undefined; }
    const voir = () => { if (estCache(vivant)) return; setOui(feuilleOuverte()); };
    voir(); const t = setInterval(voir, 250);
    return () => clearInterval(t);
  }, [actif]);
  return oui;
}
// (11 déc., vestiaire-finitions — coordinateur : « le bandeau couvre la rangée de l'achat Vestiaire ») La ligne FLOTTANTE ne
// cache jamais la fin de l'écran : tant qu'une ligne flotte ET se voit (un écran gardé caché n'en compte aucune), la racine
// porte `data-etat-flotte` et `--vrm-etat-flotte-h` (sa hauteur) ; la feuille ajoute alors cet espace au bas du défilement
// (src/natif/v3.css), comme `data-serie-ouverte`. Plusieurs instances : un registre, l'attribut tant qu'UNE se voit.
const FLOTTANTES = new Map();
function poserEspaceFlottant() {
  try {
    const root = document.documentElement; let h = 0;
    for (const v of FLOTTANTES.values()) if (v > h) h = v;
    // (28 déc., fluide2) La hauteur reste posée quand plus rien ne flotte : seul l'ATTRIBUT dit si l'espace est ajouté (la seule règle qui
    // la lit est `html[data-etat-flotte] .vrm-main::after`, v3.css / v4.css). Une variable posée ou retirée sur <html> fait recalculer le
    // style de TOUTE la page (mesuré, 390 px ×4 : 190 à 290 ms ; l'attribut seul : 14 ms) — et elle changeait à chaque passage entre un
    // écran qui a sa ligne flottante (Messages) et un autre. Elle ne change plus que si la hauteur change.
    if (h > 0) { root.setAttribute('data-etat-flotte', ''); const v = Math.ceil(h) + 'px'; if (root.style.getPropertyValue('--vrm-etat-flotte-h') !== v) root.style.setProperty('--vrm-etat-flotte-h', v); }
    else root.removeAttribute('data-etat-flotte');
  } catch (_) {}
}
function useEspaceFlottant(ref, actif) {
  const vivant = useVivant();
  // Avant la première peinture (useLayoutEffect) : cachée dès sa naissance, jamais un éclair au mauvais endroit.
  React.useLayoutEffect(() => {
    if (!actif) return undefined;
    const cle = {};
    // Caché : sa ligne n'est pas dans la page — compté 0 une fois (l'attribut suit l'écran montré), puis plus aucun relevé.
    const voir = () => { if (estCache(vivant)) { if (FLOTTANTES.get(cle)) { FLOTTANTES.set(cle, 0); poserEspaceFlottant(); } return; } const el = ref.current; const r = el && el.getClientRects().length ? el.getBoundingClientRect() : null; const h = r && r.height > 0 ? r.height : 0; if ((FLOTTANTES.get(cle) || 0) !== h) { FLOTTANTES.set(cle, h); poserEspaceFlottant(); } poser(el); };
    // (2 janv. 2027) Posée sous le DERNIER contenu, elle descendait à chaque bloc qui se remplit (Favoris, 390 : CLS 0,10). Elle se peint
    // quand sa place n'a plus bougé d'un relevé à l'autre ; `visibility` garde sa place et son espace.
    let haut = null, posee = false;
    const poser = (el) => { if (!el || posee) return; const y = el.offsetTop; posee = haut === y; haut = y; el.style.visibility = posee ? '' : 'hidden'; };
    voir(); const t = setInterval(voir, 250);
    return () => { clearInterval(t); if (ref.current) ref.current.style.visibility = ''; FLOTTANTES.delete(cle); poserEspaceFlottant(); };
  }, [ref, actif]);
}
export function EtatLecture({ ecran, comptes, lire, tard = false, fetcher = (typeof fetch === 'function' ? fetch.bind(globalThis) : null) }) {
  const horsLigne = useHorsLigneEtat();   // (31 déc., v19) hors ligne, aucune lecture n'est « en cours » : la ligne se tait (src/horsLigneRegle.js §4)
  const cleComptes = (Array.isArray(comptes) ? comptes : []).map((c) => c && c.uid).join(',');
  const comptesPasLus = comptes == null;   // les comptes pas encore lus : la dernière ligne de l'écran, rien de relu
  const cleVu = ecran + '|' + (comptesPasLus ? '*' : cleComptes);
  const [flotte, setFlotte] = React.useState(() => {
    if (!dernierVu(cleVu)) return false;
    const lc = ligneDeLaCopie(ecran);
    if (lc === 'tete') return false;                 // la copie lui a gardé sa place en tête
    if (lc === 'flotte' || lc === 'aucune') return true;   // en tête, elle pousserait la copie montrée
    return !!(tard && ecranMontre());
  });
  const [etat, setEtat] = React.useState(() => dernierVu(cleVu) || undefined);
  const montree = React.useRef(!!etat); montree.current = !!etat;
  const flotteRef = React.useRef(flotte); flotteRef.current = flotte;
  React.useEffect(() => {
    let vivant = true;
    const types = TYPES_ECRAN[ecran] || [];
    if (comptesPasLus) return undefined;
    if (!cleComptes || !types.length || typeof lire !== 'function' || !fetcher) { setEtat(null); return undefined; }
    Promise.all([lireCaptures(fetcher), ...types.map((t) => lireLus(t, lire))]).then(([captures, ...lus]) => {
      if (!vivant) return;
      const lusParType = Object.fromEntries(types.map((t, i) => [t, lus[i]]));
      const e = etatEcran({ ecran, comptes, lusParType, captures });
      retenirVu(cleVu, e || null);
      // Une ligne NOUVELLE qui arrive quand l'écran a déjà montré quelque chose (ses os, sa copie, son contenu) ne le pousse pas
      // sous le doigt : (10 déc.) elle FLOTTE au-dessus de la barre d'onglets — « rien lu » reste dit tout de suite — et la
      // prochaine ouverture la dit en tête dès la première image. Une ligne qui s'en va part tout de suite.
      if (e && !montree.current && ecranMontre()) {
        // (17 déc.) Elle FLOTTE : la copie reprise pendant la visite la porte flottante, et la prochaine ouverture la redit à la
        // même place (`ligneDeLaCopie`) — plus de copie périmée ici (elle l'était à chaque visite : Messages n'en avait jamais).
        setFlotte(true);
      }
      // (17 déc.) Une ligne montrée EN TÊTE qui s'en va : la copie qui la porte en tête n'a plus la forme de l'écran.
      if (!e && montree.current && !flotteRef.current) copiePerimee(ecran);
      setEtat(e);
    }).catch(() => { if (vivant) setEtat(null); });
    return () => { vivant = false; };
  }, [ecran, cleComptes, comptesPasLus]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [ouvert, setOuvert] = React.useState(false);
  const couverte = useFeuilleOuverte(flotte);
  const refFlotte = React.useRef(null);
  useEspaceFlottant(refFlotte, !!(flotte && etat && !couverte));
  // (24 déc., nouvel-utilisateur) Sur Argent, RIEN n'est encore lu (src/rienLu.js, PROUVÉ) : l'écran le dit déjà en grand, avec LE
  // geste (« Rien n'est encore lu · Brancher l'extension ») — « Ventes en cours de lecture » au-dessus le redisait.
  const rienLu = useRienLu(ecran === 'compta');
  const dejaDit = useRienLuDit(ecran);   // (2 janv., v25) l'écran dit déjà « pas encore lues », avec son geste
  if (horsLigne || !etat || (dejaDit && etat.cle === 'jamais') || (ecran === 'compta' && rienLu === true && etat.cle === 'jamais')) return null;
  // (8 déc., onglets v3 validés par Julien) UNE ligne cerclée : l'icône, la raison (« Pas relues depuis le 23 nov. ») et
  // « Pourquoi › » (src/natif/v3.jsx `LigneAlerte`). Le toucher déplie la phrase entière (les comptes nommés) et le geste
  // « Ouvrir Vinted » quand il y en a un — rien n'est perdu de l'ancienne carte, rien n'est écrit en plus.
  const t = phraseEtat(etat); const c = t.indexOf(':'), p = t.indexOf('. ');
  const a = c > 0 ? t.slice(0, c).replace(/[\s\u00a0]+$/, '') : p > 0 ? t.slice(0, p + 1).replace(/\.$/, '') : t;
  const geste = etat.cle === 'jamais' || (etat.cle === 'panne' && (etat.type === 'ventes' || etat.type === 'achats'));
  const plus = a !== t || geste;
  return (
    <div ref={refFlotte} className="vrm-etat-lecture" role="status" data-etat-lecture={etat.cle} data-etat-lecture-type={etat.type} data-etat-lecture-flottante={flotte ? '' : undefined} data-etat-lecture-sous-feuille={flotte && couverte ? '' : undefined}>
      <LigneAlerte icone={<Glyphe nom="info" taille={15}/>} texte={<span data-etat-lecture-raison="">{a}</span>} lien={plus ? 'pourquoi' : ''}
        onClick={plus ? () => setOuvert((o) => !o) : null} attrs={{ 'aria-expanded': plus ? (ouvert ? 'true' : 'false') : undefined, 'data-etat-lecture-geste': plus ? '' : undefined }}/>
      {ouvert ? <div className="n-v3-alerte-detail" data-etat-lecture-detail="">
        {a !== t ? <p>{t}</p> : null}
        {geste ? <Actions attrs={{ style: { padding: 0 } }} elements={[{ cle: 'ouvrir-vinted', icone: <Glyphe nom="link" taille={18}/>, libelle: tr('lecture.ouvrir'),
          onClick: () => { try { window.open('https://www.vinted.fr/', '_blank', 'noopener'); } catch (_) {} } }]}/> : null}
      </div> : null}
    </div>
  );
}
export default EtatLecture;
