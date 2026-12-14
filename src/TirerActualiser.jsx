// ════════════════════════════════════════════════════════════════════════════
//  TIRER VERS LE BAS POUR ACTUALISER (9 déc., Julien : « comme une application classique »)
//
//  Sur Aujourd'hui, Annonces, Ventes, Achats et Messages (téléphone, au doigt) : la liste est EN HAUT, le doigt tire vers le
//  bas ⇒ un petit cercle gris paraît sous la barre du haut (position fixe : il ne pousse rien, rien ne saute) ; relâché
//  au-delà du seuil ⇒ il tourne le temps des relectures, puis s'efface.
//  Ce qui part : les LECTURES EXISTANTES de l'app seulement (`vrm:actualiser`, écouté par la coque) — la version de la ligne
//  `main` (`relireNuage`, ligne entière seulement si elle a changé) et la sonde des versions de la veille (src/tempsReel.js :
//  ce qui a changé est relu par l'écran qui le montre). AUCUNE requête à Vinted ni à un autre site (§3), aucune écriture.
//  Jamais pendant que le défilement natif travaille : écouteurs PASSIFS (rien n'est empêché), et seulement quand chaque
//  défileur sous le doigt est déjà en haut, sans feuille ouverte, sans champ de saisie, mouvement nettement vertical.
//  Hors ligne : rien ne part (le point gris de la cloche le dit déjà). Mouvement réduit : le cercle ne tourne pas.
//  Banc : scripts/bancs/fluide.cjs (cas P).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { horsLigneMaintenant } from './horsLigneEtat.js';
import './styles-temps-reel.css';   // le cercle vit avec la pastille « Mis à jour » (même fichier)

export const ECRANS_TIRER = /^(journee|annonces|paires|ventes|achats|messages)\b/;
export const SEUIL_PX = 64;          // distance (après résistance) qui déclenche
const RESISTANCE = 0.5;
const MIN_VISIBLE_MS = 450, MAX_ATTENTE_MS = 6000;

// Les relectures demandées : chaque écouteur de `vrm:actualiser` pousse sa promesse dans `detail.attendre`.
export function actualiser() {
  const attendre = [];
  try { window.dispatchEvent(new CustomEvent('vrm:actualiser', { detail: { attendre } })); } catch (_) {}
  const borne = new Promise((ok) => setTimeout(ok, MAX_ATTENTE_MS));
  return Promise.race([Promise.allSettled(attendre), borne]).then(() => attendre.length);
}

function enHaut(cible, main) {
  for (let e = cible; e && e !== document.body; e = e.parentElement) {
    if (e.scrollTop > 0) return false;
    if (e === main) break;
  }
  const d = document.scrollingElement || document.documentElement;
  return !d || d.scrollTop <= 0;
}
function permis(cible) {
  if (!cible || !cible.closest) return null;
  const main = document.querySelector('.vrm-main');
  if (!main || !main.contains(cible)) return null;
  if (!ECRANS_TIRER.test(main.getAttribute('data-ecran') || '')) return null;
  if (cible.closest('input, textarea, select, [contenteditable="true"], [data-noswipe], [data-sans-tirer], [role="slider"]')) return null;
  // Une feuille OUVERTE (visible) arrête tout ; une feuille gardée montée mais cachée ne compte pas.
  for (const f of document.querySelectorAll('[aria-modal="true"]')) { const r = f.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return null; }
  return main;
}

export default function TirerActualiser() {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const el = ref.current; if (!el) return undefined;
    const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
    let suivi = null, enCours = false;
    const poser = (p, etat) => {
      el.setAttribute('data-tirer', etat);
      el.style.opacity = String(Math.min(1, p));
      el.style.transform = `translate(-50%, ${Math.round(Math.min(1, p) * 10)}px)`;
      const anneau = el.firstChild; if (anneau && etat === 'tire') anneau.style.transform = `rotate(${Math.round(p * 300)}deg)`;
      // Le mot n'est dit (lecteur d'écran) que pendant l'actualisation : jamais au montage, jamais « à jour ».
      const mot = el.lastChild; if (mot) mot.textContent = /^actualise/.test(etat) ? tr('fluide.actualisation') : '';
    };
    const debut = (e) => {
      if (enCours || !e.touches || e.touches.length !== 1) return;
      const main = permis(e.target); if (!main || !enHaut(e.target, main)) return;
      suivi = { x: e.touches[0].clientX, y: e.touches[0].clientY, main, cible: e.target, actif: false, p: 0 };
    };
    const bouge = (e) => {
      if (!suivi || !e.touches || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - suivi.x, dy = e.touches[0].clientY - suivi.y;
      if (!suivi.actif) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        // Vers le bas, nettement vertical, et toujours en haut (le défilement natif n'a pas commencé) — sinon on lâche.
        if (dy <= 0 || Math.abs(dy) < Math.abs(dx) * 1.5 || !enHaut(suivi.cible, suivi.main)) { suivi = null; return; }
        suivi.actif = true;
      }
      suivi.p = Math.max(0, dy * RESISTANCE) / SEUIL_PX;
      poser(suivi.p, suivi.p >= 1 ? 'pret' : 'tire');
    };
    const fin = () => {
      const s = suivi; suivi = null;
      if (!s || !s.actif) return;
      if (s.p < 1 || horsLigneMaintenant()) { poser(0, 'repos'); return; }
      enCours = true; poser(1, reduit() ? 'actualise-fixe' : 'actualise');
      const t0 = Date.now();
      actualiser().then(() => new Promise((ok) => setTimeout(ok, Math.max(0, MIN_VISIBLE_MS - (Date.now() - t0))))).then(() => { enCours = false; poser(0, 'repos'); });
    };
    const opts = { passive: true, capture: true };
    document.addEventListener('touchstart', debut, opts);
    document.addEventListener('touchmove', bouge, opts);
    document.addEventListener('touchend', fin, opts);
    document.addEventListener('touchcancel', fin, opts);
    return () => {
      document.removeEventListener('touchstart', debut, opts); document.removeEventListener('touchmove', bouge, opts);
      document.removeEventListener('touchend', fin, opts); document.removeEventListener('touchcancel', fin, opts);
    };
  }, []);
  return (
    <div ref={ref} className="vrm-tirer" data-tirer="repos" role="status" aria-live="polite">
      <span className="vrm-tirer-anneau" aria-hidden="true"/>
      <span className="vrm-tirer-mot"/>
    </div>
  );
}
