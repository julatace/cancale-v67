// ═══════════════════════════════════════════════════════════════════════════
// LES DONNÉES DES DÉMOS (20 déc. 2026) — INVENTÉES, en mémoire de la page seulement.
// Aucun nom d'acheteur, aucun n° de suivi, aucun code de retrait réel (le dépôt est public, CLAUDE.md §2.3) :
// les pseudos finissent par « _demo », le code est « DEMO 42 », les N° commencent par « D ». Rien n'est écrit nulle part.
// ═══════════════════════════════════════════════════════════════════════════
import { localeCourante } from '../i18n/index.js';
// L'argent des démos : en euros, écrit dans la langue choisie (jamais figé en français).
const montantEntier = (n) => { try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(n)); } catch (_) { return Math.round(n) + ' €'; } };

// Un dessin de chaussure (aucune photo réelle), teinté par article.
export const dessin = (fond, trait) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${fond}"/>`
  + `<path d="M10 40c6 0 10-8 16-8 5 0 7 4 14 6l12 3c3 1 3 6-1 6H12c-3 0-4-2-2-7z" fill="${trait}"/>`
  + `<path d="M12 46h40" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/></svg>`);

export const ARTICLES = Object.freeze([
  { titre: 'Air Max 90', couleur: 'Blanc', taille: '42', prix: 85, achat: 48, n: 'D12', photo: dessin('#E7E4DE', '#5B6470'), jours: 46 },
  { titre: 'Samba OG', couleur: 'Noir', taille: '41', prix: 70, achat: 39, n: 'D7', photo: dessin('#DCE3E0', '#2F3A36'), jours: 38 },
  { titre: '550', couleur: 'Vert', taille: '43', prix: 95, achat: 55, n: 'D21', photo: dessin('#E2E8E1', '#3F6B4E'), jours: 61 },
  { titre: 'Gel-Kayano 14', couleur: 'Argent', taille: '44', prix: 110, achat: 62, n: 'D3', photo: dessin('#E4E6EA', '#6F7782'), jours: 52 },
]);

export const MEMBRES = Object.freeze(['sneak_demo', 'pas_demo', 'lacet_demo']);
export const CODE_RETRAIT = 'DEMO 42';
export const SITES = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const NOMS = Object.freeze({ vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' });
export const DOMAINES = Object.freeze({ vinted: 'vinted.fr', leboncoin: 'leboncoin.fr', vestiaire: 'vestiairecollective.com', ebay: 'ebay.fr' });
// Les chiffres d'Argent (inventés) et leur courbe.
export const ARGENT = Object.freeze({ vendu: 1240, benefice: 512, urssaf: 154, courbe: [320, 410, 380, 560, 610, 720, 690, 880, 940, 1040, 1120, 1240] });
export const eur = (n) => montantEntier(n);
