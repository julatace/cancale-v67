// ── src/ecrans/FeteVente.jsx — LA FÊTE DU ROBOT À CHAQUE VENTE PROUVÉE (21 déc.) ────────────────────────────────────────
// Julien (21 déc., mot pour mot) : « Oui on garde la fête du robot, fait une belle animation, je le vois bien tourner en rond
// comme ça autour de l'écran. Et après exploser tu vois en confetti. » (son « oui » au robot pour les ventes ;
// scripts/audit-robot-conseiller.cjs permet CE fichier.)
//   · QUELLES ventes : src/feteVente.js (prouvées, datées, récentes, jamais fêtées ; rien d'ancien au premier lancement) ;
//   · QUAND : nuage chargé (le mémo est synchronisé) et preuves Vinted lues (ou 8 s) — plusieurs ventes = UNE fête ;
//   · L'ANIMATION (≈ 2,2 s) : le robot (le dessin de l'extension, src/robot/, jamais redessiné, sur un disque de porcelaine de 64 px,
//     80 à l'ordinateur) fait UN tour de l'écran le long du bord — un ressort critique, penché et étiré dans les virages —, un petit
//     saut, puis éclate en 130 à 160 confettis (carrés, bandes, points ; encre, ardoise, gris — aucun vert) sur la moitié haute,
//     avec la tuile « +3 ventes ». Transform et opacité seulement (le robot) ; les confettis sur UN canvas.
//   · Ne gêne rien : `pointer-events: none` ; un toucher, une molette, une touche, une navigation l'efface aussitôt.
//   · Mouvement réduit : ni tour ni confettis — le robot « bien », immobile, et l'étiquette, 1,5 s.
//   · Réglage : Paramètres → Apparence → « Fête du robot » (allumé par défaut) ; éteint, les ventes sont rangées sans fête.
//   · La feuille « Nouvelle vente » (src/ecrans/VenteArrivee.jsx) attend la fin de la fête : jamais l'une sur l'autre.
import React from 'react';
import { tr } from '../i18n/index.js';
import Robot from '../robot/Robot.jsx';
import { mouvementReduit } from '../natif/outils.js';
import { venteVcProuvee } from '../../api/_lib/vestiaire-regle.js';
import { instantVenteVc, CLE_VENTES_MONTREES } from '../venteArrivee.js';
import { CLE_VENTES_FETEES, CLE_FETE_REGLAGE, feteActive, memoNe, amorcerMemo, candidatsVinted, ventesAFeter, marquerFetees, pointDuTour } from '../feteVente.js';
import { AUTH, isCloudReady, load, onCloudReady, save, useVentesVestiaireBrut, ventesVcDeMemo } from '../App.jsx';
import { demoOuverte, surFinDemo } from '../demos/enCours.js';
import { noterVentesDites } from '../robot/parole.js';   // (26 déc.) fêtée ici ⇒ ni l'île « capté » ni la bulle de Ventes ne la redisent
import '../robot/fete.css';

const DISQUE_TEL = 64, DISQUE_ORDI = 80, ROBOT_TEL = 46, ROBOT_ORDI = 58;
// Le temps : le tour (1,25 s), le petit saut (0,24 s), l'éclat (les confettis retombent et s'effacent) — fini vers 2,2 s.
const TOUR_MS = 1250, SAUT_MS = 240, FIN_MS = 2180, REDUIT_MS = 1500, SORTIE_MS = 140, ATTENTE_PREUVES_MS = 8000;
// Ressort critique (ζ = 1) : x(t) = 1 − (1 + ωt)·e^(−ωt), ramené à 1 en fin de tour — part sans à-coup, ralentit vers l'arrivée et
// y arrive encore lancé (ω = 3,2 : la moitié du tour en 0,45 du temps).
const OMEGA = 3.2, RESSORT_FIN = 1 - (1 + OMEGA) * Math.exp(-OMEGA);
const ressort = (p) => { const q = Math.min(1, Math.max(0, p)); return (1 - (1 + OMEGA * q) * Math.exp(-OMEGA * q)) / RESSORT_FIN; };
const sortie = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
const sombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };
// Les confettis : l'encre, l'ardoise (l'accent) et les gris — AUCUN vert (le vert dit une hausse, §7).
const COULEURS_CLAIR = ['#16181D', '#16181D', '#3D4B5B', '#3D4B5B', '#55657A', '#6B7785', '#9AA4B0', '#C4CBD3'];
const COULEURS_SOMBRE = ['#F4F4F5', '#F4F4F5', '#D5DAE0', '#AEB8C4', '#7D8FA3', '#5B6B7D', '#E4E4E7', '#9AA4B0'];

export function FeteRobot({ n, cles, reduit, onFin }) {
  const couche = React.useRef(null), robot = React.useRef(null), toile = React.useRef(null), etiquette = React.useRef(null);
  const finRef = React.useRef(onFin); finRef.current = onFin;
  React.useEffect(() => {
    let raf = 0, t0 = 0, fini = false, coupe = 0, dernierA = null, dernierT = 0, penche = 0;
    const W = window.innerWidth, H = window.innerHeight, tel = W < 600;
    const taille = tel ? DISQUE_TEL : DISQUE_ORDI, marge = (tel ? 12 : 28) + taille / 2, rayon = tel ? 44 : 72;
    // Les zones sûres (encoche, barre d'accueil) : le tour passe sous elles, jamais derrière.
    let zh = 0, zb = 0;
    try { const s = document.createElement('div'); s.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.appendChild(s); const cs = getComputedStyle(s); zh = parseFloat(cs.paddingTop) || 0; zb = parseFloat(cs.paddingBottom) || 0; s.remove(); } catch (_) {}
    const tour = (u) => { const p = pointDuTour(u, W, H - zh - zb, marge, rayon); return { x: p.x, y: p.y + zh, a: p.a }; };
    const finir = () => { if (fini) return; fini = true; cancelAnimationFrame(raf); clearTimeout(coupe); finRef.current && finRef.current(); };
    const effacer = () => { if (fini) return; const c = couche.current; if (c) { c.setAttribute('data-fete-etat', 'sortie'); c.style.opacity = '0'; } cancelAnimationFrame(raf); clearTimeout(coupe); coupe = setTimeout(finir, SORTIE_MS); };
    const evts = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
    const fen = ['popstate', 'hashchange', 'vrm:aller'];
    evts.forEach((e) => window.addEventListener(e, effacer, { capture: true, passive: true }));
    fen.forEach((e) => window.addEventListener(e, effacer));
    try { window.__vrmFetes = (Number(window.__vrmFetes) || 0) + 1; window.__vrmFeteDerniere = { n, cles, reduit, at: Date.now() }; } catch (_) {}

    if (reduit) {
      // Mouvement réduit : un fondu, rien ne bouge.
      requestAnimationFrame(() => { const c = couche.current; if (c) c.style.opacity = '1'; });
      coupe = setTimeout(effacer, REDUIT_MS);
    } else {
      const cv = toile.current, ctx = cv && cv.getContext ? cv.getContext('2d') : null;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const couleurs = sombre() ? COULEURS_SOMBRE : COULEURS_CLAIR;
      let bris = null, tBris = 0;
      // L'éclat : carrés, bandes et points, lancés surtout vers le bas et les côtés (le robot éclate en haut), freinés par l'air,
      // tirés par la gravité, en rotation ; ils couvrent la moitié haute de l'écran.
      const eclater = (x, y) => {
        bris = [];
        const nb = tel ? 130 : 160, S = tel ? 900 : 1300;
        for (let i = 0; i < nb; i++) {
          const ang = -0.2 * Math.PI + Math.random() * 1.4 * Math.PI;
          const v = S * (0.3 + Math.random() * 0.9);
          const forme = i % 5 === 0 ? 'point' : (i % 2 ? 'bande' : 'carre');
          const c = forme === 'point' ? 3 + Math.random() * 1.8 : forme === 'bande' ? 12 + Math.random() * 5 : 6.5 + Math.random() * 3;
          bris.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 20,
            f: forme, w: c, h: forme === 'bande' ? 3.6 + Math.random() * 1.2 : c, phase: Math.random() * 6.3, vp: 6 + Math.random() * 10, c: couleurs[i % couleurs.length] });
        }
      };
      const pose = tour(0);
      const place = (el, x, y, rot, sx, sy, op) => { if (!el) return; el.style.opacity = String(op); el.style.transform = `translate3d(${(x - taille / 2).toFixed(1)}px, ${(y - taille / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`; };
      const tic = (now) => {
        if (fini) return;
        if (!t0) t0 = now;
        const t = now - t0;
        const el = robot.current;
        if (t < TOUR_MS) {
          const p = tour(ressort(t / TOUR_MS));
          // Le penché : la vitesse de rotation de la tangente (un virage) incline le robot vers l'intérieur, amorti ; dans le virage
          // il s'étire un peu (écrasé-étiré), puis reprend sa forme dans la ligne droite.
          const dt = Math.max(1, now - (dernierT || now - 16));
          let dA = dernierA == null ? 0 : p.a - dernierA; if (dA > Math.PI) dA -= 2 * Math.PI; if (dA < -Math.PI) dA += 2 * Math.PI;
          const cible = Math.max(-0.34, Math.min(0.34, (dA / dt) * 55));
          penche += (cible - penche) * 0.22;
          dernierA = p.a; dernierT = now;
          const entree = sortie(t / 180), pas = Math.abs(Math.sin(t / 55)) * 3 * (1 - t / TOUR_MS), ecrase = Math.abs(penche);
          const k = 0.7 + 0.3 * entree;
          place(el, p.x, p.y - pas, penche, k * (1 + 0.42 * ecrase), k * (1 - 0.32 * ecrase), entree);
        } else if (t < TOUR_MS + SAUT_MS) {
          // Le petit saut : il se tasse (70 ms), bondit (étiré) et retombe — puis il éclate.
          const u = t - TOUR_MS;
          dernierT = now; penche *= 0.6;
          if (u < 70) { const e = sortie(u / 70); place(el, pose.x, pose.y + 3 * e, penche, 1 + 0.16 * e, 1 - 0.18 * e, 1); }
          else { const q = (u - 70) / (SAUT_MS - 70), h = Math.sin(Math.PI * q) * (tel ? 22 : 28), et = Math.max(0, 1 - q * 1.6); place(el, pose.x, pose.y - h, 0, 1 - 0.08 * et, 1 + 0.12 * et, 1); }
        } else {
          // (30 déc., fete-vente rouge en CI) L'éclat compte SON temps depuis la première image où il est peint (`tBris`), plus depuis
          // l'heure prévue : sur un appareil lent (une image toutes les 0,5 à 1 s), la première image de l'éclat tombait au-delà de sa
          // vie (690 ms) — peint à l'opacité 0, puis effacé dans la même image : le robot faisait le tour et AUCUN confetti ne se voyait.
          // Sur un appareil fluide, la première image tombe à l'heure prévue (à 16 ms près) : rien ne change.
          if (!bris) { tBris = now; }
          const u = now - tBris;
          if (!bris) { eclater(pose.x, pose.y); dernierT = now; const e = etiquette.current; if (e) { e.style.left = `${pose.x}px`; e.style.top = `${pose.y + taille / 2 + 14}px`; e.setAttribute('data-fete-etiquette', 'vue'); } }
          // Il gonfle (80 ms) puis disparaît en se contractant : il « éclate ».
          { const g = u < 80 ? 1 + 0.3 * sortie(u / 80) : 1.3 - 0.6 * sortie((u - 80) / 120); place(el, pose.x, pose.y, 0, g, g, u < 80 ? 1 : Math.max(0, 1 - (u - 80) / 120)); }
          if (ctx) {
            ctx.clearRect(0, 0, W, H);
            // (21 déc., train app 3) Le temps écoulé depuis l'image d'avant, en pas de 1/60 s au plus : sur un appareil lent (5 à
            // 10 images par seconde) l'éclat parcourt le même chemin dans le même temps (avant : un pas plafonné à 1/30 s par image,
            // les confettis restaient collés au robot — 10 % de l'écran au lieu de la moitié haute).
            const ecoule = Math.min(0.5, Math.max(1 / 240, (now - dernierT) / 1000)); dernierT = now;
            const pasN = Math.max(1, Math.ceil(ecoule * 60)), k = ecoule / pasN;
            const vie = FIN_MS - TOUR_MS - SAUT_MS, fond = Math.max(0, 1 - Math.max(0, u - vie * 0.5) / (vie * 0.5));
            const air = Math.exp(-1.8 * k);
            ctx.globalAlpha = fond;
            for (const b of bris) {
              for (let j = 0; j < pasN; j++) { b.vx *= air; b.vy = b.vy * air + 1100 * k; b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k; b.phase += b.vp * k; }
              ctx.fillStyle = b.c;
              if (b.f === 'point') { ctx.beginPath(); ctx.arc(b.x, b.y, b.w, 0, Math.PI * 2); ctx.fill(); continue; }
              // Bandes et carrés tournent sur eux-mêmes ET basculent (une face, puis la tranche) : le papier qui vole.
              ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(b.phase)))); ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
            }
            ctx.globalAlpha = 1;
          }
          if (u >= FIN_MS - TOUR_MS - SAUT_MS) { effacer(); return; }
        }
        raf = requestAnimationFrame(tic);
      };
      requestAnimationFrame(() => { const c = couche.current; if (c) c.style.opacity = '1'; raf = requestAnimationFrame(tic); });
    }
    return () => { fini = true; cancelAnimationFrame(raf); clearTimeout(coupe); evts.forEach((e) => window.removeEventListener(e, effacer, { capture: true })); fen.forEach((e) => window.removeEventListener(e, effacer)); };
  }, [n, reduit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const libelle = tr('fete.plus', { n });
  return (
    <div ref={couche} className={'vrm-fete' + (reduit ? ' is-reduit' : '')} data-fete-vente={reduit ? 'reduit' : 'joue'} data-fete-n={String(n)} data-fete-cles={cles.join(' ')} data-fete-etat="joue" aria-hidden="false">
      {reduit ? null : <canvas ref={toile} className="vrm-fete__toile" aria-hidden="true"/>}
      <span ref={robot} className="vrm-fete__robot"><Robot attitude="bien" taille={typeof window !== 'undefined' && window.innerWidth < 600 ? ROBOT_TEL : ROBOT_ORDI}/></span>
      <span ref={etiquette} className="vrm-fete__etiquette" data-fete-etiquette={reduit ? 'vue' : 'attente'}>{libelle}</span>
      <span className="vrm-fete__dit" role="status">{tr('fete.dit', { n })}</span>
    </div>
  );
}

// La coque : montée une fois dans AppCoeur. `preuves` = les preuves Vinted de la coque (`lirePreuvesVenteVinted().paires`,
// undefined = en cours, null = pas su) ; `ventes` = les ventes Vinted de la coque (pour la date de chaque transaction).
export default function FeteVenteCoque({ preuves, ventes }) {
  const vc = ventesVcDeMemo(useVentesVestiaireBrut());
  const [pret, setPret] = React.useState(() => isCloudReady());
  React.useEffect(() => (pret ? undefined : onCloudReady(() => setPret(true))), [pret]);
  const [patience, setPatience] = React.useState(false);
  React.useEffect(() => { if (!pret) return undefined; const t = setTimeout(() => setPatience(true), ATTENTE_PREUVES_MS); return () => clearTimeout(t); }, [pret]);
  const [fete, setFete] = React.useState(null);   // { n, cles, reduit }
  const owner = AUTH.user && AUTH.user.id;
  const preuvesLues = preuves !== undefined || patience;
  // (22 déc.) Pendant l'espace démo, rien ne se décide ni ne s'écrit (« aucune écriture ») : la fête attend la fermeture.
  const [finDemo, setFinDemo] = React.useState(0);
  React.useEffect(() => surFinDemo(() => setFinDemo((n) => n + 1)), []);
  React.useEffect(() => {
    if (!pret || !owner || (fete && !fete.fini) || !preuvesLues || demoOuverte()) return;
    let memo = null; try { memo = load(CLE_VENTES_FETEES, null); } catch (_) { memo = null; }
    const maintenant = Date.now();
    // Premier lancement : le mémo naît, rien d'ancien n'est fêté.
    if (!memoNe(memo)) { try { save(CLE_VENTES_FETEES, amorcerMemo(maintenant)); } catch (_) {} try { window.__vrmFeteDecidee = true; } catch (_) {} return; }
    const candidats = candidatsVinted(preuves && Array.isArray(preuves.paires) ? preuves.paires : [], ventes);
    for (const v of Array.isArray(vc) ? vc : []) if (v && venteVcProuvee(v)) candidats.push({ cle: `vestiaire:${v.productId}`, t: instantVenteVc(v) });
    let montrees = null; try { montrees = load(CLE_VENTES_MONTREES, null); } catch (_) { montrees = null; }
    const cles = ventesAFeter(candidats, memo, { maintenant, montrees });
    try { window.__vrmFeteDecidee = true; } catch (_) {}
    if (!cles.length) return;
    // Fêtée = rangée dès maintenant (jamais rejouée, même coupée) ; éteinte ⇒ rangée sans fête.
    try { save(CLE_VENTES_FETEES, marquerFetees(memo, cles, maintenant)); } catch (_) {}
    let actif = true; try { actif = feteActive(load(CLE_FETE_REGLAGE, null)); } catch (_) {}
    if (!actif) return;
    noterVentesDites(candidats.filter((c) => c.tx && cles.includes(c.cle)).map((c) => c.tx));
    setFete({ n: cles.length, cles, reduit: mouvementReduit(), at: maintenant });
  }, [pret, owner, preuvesLues, preuves, ventes, vc, fete, finDemo]);
  if (!fete || fete.fini) return null;
  return <FeteRobot key={fete.at} n={fete.n} cles={fete.cles} reduit={fete.reduit} onFin={() => setFete((f) => (f ? { ...f, fini: true } : f))}/>;
}
