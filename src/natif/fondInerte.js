// ── src/natif/fondInerte.js — sous une feuille ou une page modale, l'écran de dessous est INERTE (13 déc., cibles-entete) ──
// Contrôle de nuit iPhone (banc stabilite-iphone S7) : la cloche ouverte (feuille `.vrm-fs`, portail sur <body>) ou la fiche
// d'un article (page poussée `[data-n-poussee]`, portail `.n-portail`) recouvrent l'écran — mais la coque d'en dessous
// (`.vrm-app-shell` : la barre de titre « Scanner », « Menu », la barre du bas…) restait une cible VIVANTE : nommée au lecteur
// d'écran, atteignable par Tab avant que le piège ne la rattrape, et désignée par un toucher dès que le voile laisse passer
// (le bord, une animation de sortie). Une fenêtre `aria-modal="true"` promet le contraire.
// Ici, la règle tenue par le DOM : tant qu'une fenêtre modale VISIBLE est ouverte HORS de la coque (un portail), la coque porte
// `inert` (aucun toucher, aucun focus) et `aria-hidden="true"` ; à sa fermeture, les deux s'en vont. Une fenêtre rendue DANS la
// coque ne la rend jamais inerte (elle s'y éteindrait elle-même). On ne retire que ce qu'on a posé (`data-vrm-fond-inerte`).
// Filet : un toucher n'importe où relit l'état (une fenêtre cachée sans quitter le DOM ne laisse jamais l'app morte).
// Le focus rendu : une page ou une feuille rend le focus au bouton d'où elle a été ouverte DÈS sa fermeture, pendant son
// animation de sortie — la coque est encore inerte et `focus()` n'y fait rien. Quand la coque redevient vivante et que le focus
// est perdu (<body>), il revient ici au dernier élément de la coque qui l'avait (ce que la fenêtre voulait rendre).
const MODALE = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
const COQUE = '.vrm-app-shell';
const MARQUE = 'data-vrm-fond-inerte';

// (14 déc., intégration) Une fenêtre EN SORTIE (`data-n-etat="sortie"` sur sa couche, Feuille.jsx et Page.jsx) n'est plus modale : elle ne prend
// aucun toucher (natif.css) et peut rester montée longtemps — l'écran qui la porte est GELÉ quand le geste qui la ferme change d'écran
// (« ⋯ » de Ventes → Menu, src/ecransGardes.jsx). La compter laissait la coque inerte : Menu affiché, aucune entrée touchable.
const visible = (el) => {
  if (el.closest('[data-n-etat="sortie"]')) return false;
  if (!el.getClientRects().length) return false;
  try { const c = getComputedStyle(el); return c.visibility !== 'hidden' && c.display !== 'none'; } catch (_) { return true; }
};

let dernierDansCoque = null;
function rendreFocus(coque) {
  const ici = document.activeElement;
  // (14 déc., intégration) Le focus resté dans une fenêtre EN SORTIE (`data-n-etat="sortie"`, hors de la coque) est un focus perdu :
  // la fenêtre a lu « d'où je viens » APRÈS que la coque soit devenue inerte (<body>), et sa croix garde le focus jusqu'au démontage
  // (banc accessibilite-contrat G : « Nouveau », « ⋯ » de Ventes). On le rend comme s'il était sur <body>.
  const enSortie = !!(ici && ici.closest && !coque.contains(ici) && ici.closest('[data-n-etat="sortie"]'));
  if (ici && ici !== document.body && ici !== document.documentElement && !enSortie) return;   // quelqu'un a déjà posé le focus
  const a = dernierDansCoque;
  if (!a || !a.isConnected || !coque.contains(a) || typeof a.focus !== 'function' || !a.getClientRects().length || a.closest('[inert]')) return;
  try { a.focus({ preventScroll: true }); } catch (_) {}
}

export function evaluerFondInerte() {
  if (typeof document === 'undefined') return false;
  let coques = [];
  try { coques = [...document.querySelectorAll(COQUE)]; } catch (_) { return false; }
  if (!coques.length) return false;
  let modales = [];
  // (14 déc., intégration) L'inertie posée ICI ne cache pas une fenêtre ouverte ensuite DANS la coque (le studio photo, ouvert de la
  // feuille « Photos » d'une fiche, est une modale de la coque, au-dessus du portail) : sinon la coque, déjà inerte, éteignait le studio
  // et ne se rallumait jamais (la fenêtre du dedans, filtrée, ne comptait pas). Seule une inertie posée par quelqu'un d'autre l'exclut.
  try { modales = [...document.querySelectorAll(MODALE)].filter((m) => !m.closest('[inert]:not([' + MARQUE + '])') && visible(m)); } catch (_) { modales = []; }
  let pose = false, rendue = null;
  for (const coque of coques) {
    const dedans = modales.some((m) => coque.contains(m));
    const dehors = modales.some((m) => !coque.contains(m) && !m.contains(coque));
    const inerte = dehors && !dedans;
    if (inerte && !coque.hasAttribute(MARQUE)) {
      if (coque.hasAttribute('inert') || coque.getAttribute('aria-hidden') === 'true') continue;   // posé par quelqu'un d'autre : on n'y touche pas
      coque.setAttribute(MARQUE, '');
      coque.setAttribute('inert', '');
      coque.setAttribute('aria-hidden', 'true');
    } else if (!inerte && coque.hasAttribute(MARQUE)) {
      coque.removeAttribute(MARQUE);
      coque.removeAttribute('inert');
      coque.removeAttribute('aria-hidden');
      rendue = coque;
    }
    if (inerte) pose = true;
  }
  if (rendue) rendreFocus(rendue);
  return pose;
}

const touche = (n) => { try { return n.nodeType === 1 && (n.matches(MODALE) || n.matches(COQUE) || !!n.querySelector(MODALE)); } catch (_) { return true; } };
function concerne(records) {
  for (const r of records) {
    if (r.type === 'attributes') {
      const t = r.target;
      if (t.nodeType !== 1) continue;
      if (r.attributeName === 'role' || r.attributeName === 'aria-modal') return true;
      // une fenêtre (ou son portail, hors de la coque) cachée / montrée sans quitter le DOM
      try { if (t.matches(MODALE)) return true; if (!t.closest(COQUE) && t !== document.body && t !== document.documentElement && t.querySelector(MODALE)) return true; } catch (_) {}
      continue;
    }
    for (const n of r.addedNodes) if (touche(n)) return true;
    for (const n of r.removedNodes) if (touche(n)) return true;
  }
  return false;
}

let observateur = null;
export function demarrerFondInerte() {
  if (observateur || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  observateur = new MutationObserver((records) => { if (concerne(records)) evaluerFondInerte(); });
  observateur.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['role', 'aria-modal', 'hidden', 'class', 'style', 'data-n-etat'] });
  // (28 déc., fluide2) Le filet ne force plus la mise en page AU DÉBUT de chaque toucher (`getClientRects` de chaque fenêtre, avant
  // même que le geste ne soit traité : mesuré jusqu'à 1,8 s de mise en page forcée au toucher d'une rangée d'Achats, CPU ×4).
  // Coque INERTE (posé par nous) : relu tout de suite, comme avant (jamais d'app morte). Sinon rien ne peut être bloqué : relu au
  // repos, après le geste (l'observateur de mutations, lui, relit toujours aussitôt qu'une fenêtre s'ouvre ou se ferme).
  let differe = 0;
  const relire = () => {
    let inerte = false; try { inerte = !!document.querySelector(COQUE + '[' + MARQUE + ']'); } catch (_) { inerte = true; }
    if (inerte) { evaluerFondInerte(); return; }
    if (differe) return;
    differe = setTimeout(() => { differe = 0; evaluerFondInerte(); }, 300);
  };
  try { document.addEventListener('pointerdown', relire, true); } catch (_) {}
  try { document.addEventListener('focusin', (e) => { const t = e.target; try { if (t && t.nodeType === 1 && t.closest(COQUE)) dernierDansCoque = t; } catch (_) {} relire(); }, true); } catch (_) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => evaluerFondInerte(), { once: true });
  else evaluerFondInerte();
  try { window.__vrmFondInerte = evaluerFondInerte; } catch (_) {}
}
demarrerFondInerte();
