// ── « L'EXTENSION A CAPTÉ » : LE TOAST DE L'APP (14 nov., extension 5.377) ─────────
// Monté une fois par la coque (App.jsx, à côté de `ConfortCoque`). Il écoute `vrm:ext`
// (les événements de l'extension, relayés par bridge.js) et `vrm:capte-direct` (le journal
// relu par ./FeuilleArrivee.jsx) :
//   · jamais par-dessus une feuille ouverte (il attend qu'elle se ferme), ni par-dessus une
//     saisie (champ, zone de texte : il se cache tant qu'on écrit) ;
//   · il part seul après ~6 s (le temps s'arrête au survol, au focus, déplié, doigt posé) ;
//   · « Voir » (la carte entière) mène à l'élément (`vrm:aller`, le chemin des liens de l'app) ;
//   · réglage coupé (Paramètres, ou la carte du logo) ⇒ rien.
// (3 déc., popups-beaux — Julien : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui
// sont captés c'est vraiment dégueulasse, c'est atroce ») Une notification d'iOS :
//   · chaque nouveauté est une CARTE (./CarteCapte.jsx) : miniature de la paire (photo PAR IDENTITÉ, ./details.js),
//     titre, « Vendu · 80 € » en gros, compte · site · heure en petit ; une identité inconnue des copies ⇒ la carte dit
//     l'essentiel sans (jamais inventé) ; une extension qui n'envoie que des nombres ⇒ une carte « 2 nouvelles ventes » ;
//   · il arrive PAR LE HAUT sur un ressort doux (transform seulement ; mouvement réduit ⇒ fondu) ;
//   · plusieurs ⇒ empilées (les suivantes dépassent derrière, « +2 »), un toucher les déplie, « Replier » les range ;
//   · glisser vers le haut ou de côté le ferme (vitesse comptée : un geste vif suffit) ; × de 44 px ;
//   · jamais deux fois la même chose : une identité dite ne revient pas (session), un lot ne redit que son reste.
// Le geste reste « Ouvrir » : accepter ou répondre se fait sur l'écran de l'élément (porte `peutAgir`, src/agir/).
// (3 déc., popups-beaux, suite — Julien REFUSE les cartes, choisit le style 2 de la galerie : « Île dynamique je veux que des
// pop up comme ça donc applique à tout ») Chaque nouveauté entre dans la FILE DE L'ÎLE (src/natif/ile.js, rendue par
// src/natif/Ile.jsx, la même pour tous les messages de l'app) : la pilule noire en haut, UNE à la fois, ~2,8 s chacune :
//   [photo par identité · initiale · icône]  « Vendu · shop_sophie » (gris)     [80 € — vert pour une vente seulement]
//                                            « Nike Air Max 90 blanche 42 » (blanc)
// Un toucher ouvre l'élément ; balayer vers le haut la renvoie. Ce composant ne dessine plus rien : il décide QUOI dire
// (une fois, par identité, jamais par-dessus une feuille ni une saisie) et le confie à l'île.
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { lotValide, resteADire, noterDit, partiesCapte, ecranCapte, capteCoupe, SORTES_CAPTE, textesLot, sansSortesNommees } from './regle.js';
import { lienDe, cleEntree } from './arrivee.js';
import { detailPropre, detailsDepuis, contenuCarte } from './details.js';
import { origineDe, ICONE_SORTE } from './CarteCapte.jsx';
import { montrerIle, dureeIle } from '../natif/ile.js';
import { rcAVoix } from '../robotVoix.js';
import { evenementRecent, venteDejaDite, noterVentesDites } from '../robot/parole.js';   // (26 déc., <robot-parle-vrai>)

// CE QUI MÉRITE UNE ÎLE (26 déc., Julien : « il dit beaucoup de la merde ») : une vente, une offre, un message, un bordereau, un code
// de retrait. « 12 annonces lues », « 3 versements datés », « 2 achats captés » (il vient de les faire) : dans la feuille « Capté depuis
// ta dernière visite » et sur leur écran, plus en île. Un compte relié la 1re fois le dit en entier.
const SE_DIT = new Set(['ventes', 'offres', 'messages', 'bordereaux', 'codes']);

const DETAILS_MAX_MS = 1200;   // ce qui n'est pas lu à temps reste sans photo (jamais plus d'attente devant le toast)
const CLE_DIT = 'vrm_capte_dit';
const CLE_IDS = 'vrm_capte_ids';
const RE_ID = /^[\w:.@+-]{1,120}$/;
const lireJson = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null') || d; } catch (_) { return d; } };
const ecrireJson = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
const rien = () => () => {};
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: String(q || '').replace(/^\//, '') })); } catch (_) {} };
// Une saisie en cours : le toast ne se pose jamais dessus.
export function saisieActive(doc = typeof document !== 'undefined' ? document : null) {
  const a = doc && doc.activeElement;
  if (!a || a === doc.body) return false;
  if (a.isContentEditable) return true;
  const tag = String(a.tagName || '').toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  return tag === 'input' && !/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i.test(String(a.type || 'text'));
}

// Un lot (ce qui reste à dire) ⇒ des cartes : une par identité quand l'extension les donne (5.519, `ids`), le reste en
// UNE carte de nombres (« 2 nouvelles ventes · 1 bordereau »). Pures (exportées pour le banc).
export function cartesDuLot(l, vus) {
  const out = [];
  if (!lotValide(l)) return out;
  const ids = l.ids && typeof l.ids === 'object' ? l.ids : {};
  const reste = {};
  for (const s of SORTES_CAPTE) {
    let r = Number(l.n[s]) || 0; if (!(r > 0)) continue;
    if (!l.relie) {
      for (const id of (Array.isArray(ids[s]) ? ids[s] : []).map(String)) {
        if (r <= 0) break;
        const e = { p: l.p, c: String(l.compte), s, id, t: Number(l.maj || l.at) || Date.now() };
        if (!RE_ID.test(id) || (vus && vus.has(cleEntree(e)))) continue;
        out.push(Object.assign(e, { k: cleEntree(e), nom: l.nom || '' }));
        r--;
      }
    }
    if (r > 0) reste[s] = r;
  }
  if (Object.keys(reste).length) out.push({ k: 'lot:' + l.lot, lot: l.lot, p: l.p, c: String(l.compte), nom: l.nom || '', relie: !!l.relie, n: reste, t: Number(l.maj || l.at) || Date.now() });
  return out;
}
// L'île d'une nouveauté (pure, exportée pour le banc) : ce qui est SU, rien d'inventé.
export function ileDeCapte(e, trf = tr) {
  // 20 déc. (`robotdiff`) : un changement NOMMÉ par l'extension — la même phrase que le robot de la page, telle quelle.
  if (e.phrase) return { t0: origineDe(e.p, e.nom) || trf('capte.titre'), t1: e.phrase, icone: ICONE_SORTE[e.s] || 'bell2', s: e.s || 'annonces' };
  if (e.n) {
    const parts = partiesCapte({ lot: e.lot, p: e.p, n: e.n, relie: e.relie }, trf);
    const s = (parts[0] || {}).s || 'annonces';
    return { t0: e.relie ? [trf('capte.relie'), e.nom].filter(Boolean).join(' · ') : (origineDe(e.p, e.nom) || trf('capte.titre')), t1: parts.map((p) => p.texte).join(' · '), icone: ICONE_SORTE[s] || 'bell2', s };
  }
  const d = e.d || {};
  const c = contenuCarte(e.s, e.d, trf);
  const origine = origineDe(e.p, e.nom);
  const f = c.fort || null;
  if (f && f.cite) return { t0: [d.nom || trf(`capte.arrivee.un.${e.s}`), origine].filter(Boolean).join(' · '), t1: d.extrait || f.cite, photo: d.avatar || d.photo || '', initiale: d.avatar || d.photo ? '' : d.nom || '', icone: ICONE_SORTE[e.s] || 'bell2', s: e.s };
  return { t0: [f && f.lib, origine].filter(Boolean).join(' · '), t1: c.titre, droite: f && f.montant ? f.montant : '', vert: !!(f && f.vert), photo: d.photo || '', icone: ICONE_SORTE[e.s] || 'bell2', s: e.s };
}

export default function CapteNotif({ feuilleOuverte = () => false, abonnerFeuilles = rien, lireCopie = null }) {
  const feuille = React.useSyncExternalStore(abonnerFeuilles, feuilleOuverte, () => false);
  const attenteLot = React.useRef(null);
  const attenteIds = React.useRef([]);
  const dit = React.useRef(lireJson(CLE_DIT, {}));
  const vus = React.useRef(new Set(lireJson(CLE_IDS, [])));
  const lotsVus = React.useRef({});   // un lot encore à l'écran (ou en file) : ce qui arrive s'y ajoute
  const ref = React.useRef({}); ref.current = { lireCopie, feuilleOuverte };

  const confier = React.useCallback((e) => {
    if (e.n) {
      const avant = lotsVus.current[e.k];
      if (avant) { const n = Object.assign({}, avant.n); for (const [s, v] of Object.entries(e.n)) n[s] = (Number(n[s]) || 0) + v; e = Object.assign({}, e, { n, relie: !!(e.relie || avant.relie) }); }
      lotsVus.current[e.k] = e;
    }
    const v = ileDeCapte(e);
    const compte = e.phrase ? {} : e.n ? e.n : { [e.s]: 1 };
    montrerIle({
      // (29 déc., robot-anim) une lecture rangée dans VRM (un lot de nombres) : la coche se dessine dans le rond — ce qui vient d'être fait.
      cle: 'capte:' + e.k, sorte: 'capte', t0: v.t0, t1: v.t1, droite: v.droite, vert: v.vert, photo: v.photo, initiale: v.initiale, icone: v.icone, coche: !!e.n && !v.photo,
      duree: dureeIle(v.t1),
      ouvrir: () => aller(e.id ? lienDe(e) : ecranCapte({ lot: e.lot, p: e.p, n: e.n || {} })),
      onFin: () => { if (e.n) delete lotsVus.current[e.k]; },
      attrs: Object.assign({ 'data-capte-toast': e.lot || e.k, 'data-capte-sorte': v.s, 'data-capte-photo': v.photo ? '1' : '0', 'data-capte-relie': e.relie ? '1' : '0' }, e.phrase ? { 'data-capte-phrase': '1' } : {},
        Object.fromEntries(Object.entries(compte).map(([s, x]) => ['data-capte-' + s, String(x)]))),
    });
  }, []);

  const montrer = React.useCallback(async () => {
    if (!attenteLot.current && !attenteIds.current.length) return;
    if (ref.current.feuilleOuverte()) return;                                  // l'effet de la feuille le relance
    if (saisieActive()) { setTimeout(montrer, 1500); return; }
    const l = attenteLot.current; attenteLot.current = null;
    const ids = attenteIds.current; attenteIds.current = [];
    let neufs = [];
    if (l) { dit.current = noterDit(dit.current, l); ecrireJson(CLE_DIT, dit.current); neufs = cartesDuLot(l, vus.current); }
    for (const e of ids) if (!vus.current.has(e.k) && !neufs.some((x) => x.k === e.k)) neufs.push(e);
    // La porte : ce qui se dit, né il y a moins de 48 h (`t` : rangé à cette heure-là), une vente jamais dite ailleurs.
    neufs = neufs.map((e) => (e.n && !e.relie ? Object.assign({}, e, { n: Object.fromEntries(Object.entries(e.n).filter(([s]) => SE_DIT.has(s))) }) : e))
      .filter((e) => (e.phrase || e.relie || (e.n ? Object.keys(e.n).length : SE_DIT.has(e.s))) && evenementRecent(e.t, Date.now()) && !(e.s === 'ventes' && e.id && venteDejaDite(e.id)));
    if (!neufs.length) return;
    // Ce que VRM sait déjà (photo, titre, prix, extrait), par identité — 1,2 s au plus.
    const aLire = neufs.filter((e) => e.id);
    if (aLire.length && typeof ref.current.lireCopie === 'function') {
      let brut = null, m = 0;
      try { brut = await Promise.race([detailsDepuis(aLire, ref.current.lireCopie), new Promise((r) => { m = setTimeout(() => r(null), DETAILS_MAX_MS); })]); } catch (_) { brut = null; }
      clearTimeout(m);
      for (const e of aLire) { const d = detailPropre(brut && brut[e.k]); if (d) e.d = d; }
    }
    for (const e of neufs) if (e.id || e.phrase) vus.current.add(e.k);
    noterVentesDites(neufs.filter((e) => e.s === 'ventes' && e.id).map((e) => e.id));
    ecrireJson(CLE_IDS, [...vus.current].slice(-300));
    // Le plus ancien d'abord : la file de l'île les dit dans l'ordre où ils sont arrivés.
    for (const e of neufs.slice().sort((a, b) => (Number(a.t) || 0) - (Number(b.t) || 0))) confier(e);
  }, [confier]);

  React.useEffect(() => {
    const prendreLot = (lot0) => {
      if (!lotValide(lot0) || capteCoupe()) return;
      // 20 déc. (`robotdiff`) : les changements nommés d'abord, une île chacun, une fois par phrase et par compte (session) ;
      //   les sortes qu'ils nomment ne sont plus redites en nombres.
      const sortes = (Array.isArray(lot0.ph) ? lot0.ph : []).map((x) => x && x.s).filter(Boolean);
      const textes = textesLot(lot0, langueCourante());
      textes.forEach((phrase, i) => {
        // (26 déc.) Une extension d'avant nomme encore tout (« Vente mise à jour : … », « 3 annonces passées en pause ») : pas une île.
        if (Array.isArray(lot0.ph) && lot0.ph.length === textes.length && !rcAVoix(lot0.ph[i])) return;
        const k = 'ph:' + lot0.p + ':' + String(lot0.compte) + ':' + phrase;
        if (!vus.current.has(k) && !attenteIds.current.some((y) => y.k === k)) attenteIds.current.push({ k, p: lot0.p, c: String(lot0.compte), s: SORTES_CAPTE.includes(sortes[i]) ? sortes[i] : (sortes[0] || 'annonces'), phrase, t: (Number(lot0.maj || lot0.at) || Date.now()) + i, nom: lot0.nom || '' });
      });
      const lot = sansSortesNommees(lot0);
      if (attenteIds.current.length) setTimeout(montrer, 600);
      const reste = resteADire(lot, dit.current);
      if (!reste) return;                       // déjà dit (une fois par lot)
      // Ce qui attend encore (feuille ouverte, saisie) se cumule par lot.
      const a = attenteLot.current;
      attenteLot.current = a && a.lot === reste.lot ? reste : a && a.compte === reste.compte && a.p === reste.p ? Object.assign({}, reste, {
        n: Object.fromEntries([...new Set([...Object.keys(a.n), ...Object.keys(reste.n)])].map((s) => [s, (Number(a.n[s]) || 0) + (Number(reste.n[s]) || 0)])),
        ids: Object.fromEntries(SORTES_CAPTE.map((s) => [s, [...((a.ids || {})[s] || []), ...((reste.ids || {})[s] || [])]])),
      }) : reste;
      // Une rafale (plusieurs lectures rangées à la suite) : un instant après, d'un coup.
      setTimeout(montrer, 600);
    };
    const surEvt = (e) => { const ev = e && e.detail; if (ev && ev.type === 'capte') prendreLot(ev.lot); };
    // (3 déc., capte-en-direct) Ce que l'extension a capté AILLEURS : le journal relu par ./FeuilleArrivee.jsx. Avec ses
    // entrées (identités) ⇒ une île chacune ; sans (ancienne forme) ⇒ les lots.
    const surDirect = (e) => {
      const d = e && e.detail; if (!d || capteCoupe()) return;
      if (Array.isArray(d.entrees) && d.entrees.length) {
        for (const x of d.entrees) {
          if (!x || !RE_ID.test(String(x.id || '')) || !SORTES_CAPTE.includes(x.s)) continue;
          const k = cleEntree(x);
          if (!vus.current.has(k) && !attenteIds.current.some((y) => y.k === k)) attenteIds.current.push({ k, p: x.p, c: String(x.c), s: x.s, id: String(x.id), t: Number(x.t) || Date.now(), nom: x.nom || '' });
        }
        setTimeout(montrer, 600);
        return;
      }
      for (const l of (Array.isArray(d.lots) ? d.lots : [])) prendreLot(l);
    };
    window.addEventListener('vrm:ext', surEvt);
    window.addEventListener('vrm:capte-direct', surDirect);
    return () => { window.removeEventListener('vrm:ext', surEvt); window.removeEventListener('vrm:capte-direct', surDirect); };
  }, [montrer]);
  // Une feuille vient de se fermer : ce qui attendait passe maintenant (s'il n'a pas plus de 2 min).
  React.useEffect(() => {
    if (feuille) return;
    const a = attenteLot.current;
    if (a && !(Date.now() - Number(a.maj || a.at || 0) < 120000)) attenteLot.current = null;
    if (attenteLot.current || attenteIds.current.length) setTimeout(montrer, 300);
  }, [feuille]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
