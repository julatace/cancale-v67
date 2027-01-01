// ── LE FORMAT DE COLIS, POSÉ TOUT SEUL DANS LA PUBLICATION (31 déc. 2026, lot v20-reglages) ──────────────────────────────
// « Format de colis » (Paramètres) était rangé et n'était lu nulle part. Ici, la règle de src/iaCinq/formatColis.js : dès que la
// catégorie est connue et que le colis est VIDE, le plus petit format qui convient se pose ; « Je choisis moi-même » ⇒ rien.
// Un choix de sa main n'est jamais remplacé ; la catégorie change ⇒ seul un format posé ICI suit.
import React from 'react';
import { proposerFormat, CLE_FORMAT_COLIS } from './formatColis.js';

const reglageRange = () => { try { const v = localStorage.getItem(CLE_FORMAT_COLIS); return v == null ? null : JSON.parse(v); } catch (_) { return null; } };

// Ce qui se pose maintenant : un format, ou '' (rien à changer). `pose` : le dernier format posé par la règle ('' : aucun).
export function formatAPoser({ categorie, colis = '', pose = '', reglage = null }) {
  if (colis && colis !== pose) return '';
  const p = proposerFormat({ article: { categorie }, reglage });
  return p && p.format !== colis ? p.format : '';
}
export function useFormatColis({ categorie, colis, poser, actif = true }) {
  const pose = React.useRef('');
  const vuDepart = React.useRef(false);
  React.useEffect(() => {
    if (!vuDepart.current) { vuDepart.current = true; if (colis) return; }
    if (!actif || !String(categorie || '').trim()) return;
    const f = formatAPoser({ categorie, colis, pose: pose.current, reglage: reglageRange() });
    if (f) { pose.current = f; poser(f); }
  }, [categorie, actif]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Vrai quand le format montré est celui de la règle (jamais le sien).
  return !!colis && colis === pose.current;
}
