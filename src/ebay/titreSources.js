// ═════════════════════════════════════════════════════════════════════════════
//  LA FICHE D'UNE PAIRE POUR LE TITRE ET LES RÉPONSES eBay (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Ce que la règle du titre (./titre.js) et les réponses (./ReponsesQuestion.jsx) lisent d'UNE paire, par son
// IDENTITÉ seulement (§5) : la paire de `useEbayPaires` (son N°), la fiche Sneakers posée sous ce N°
// (`vrm_sneakers` : référence, pointure, marque), le genre de SA catégorie Vinted (jamais du titre).
// Trois états pour le genre : undefined (en cours) · '' (pas su ⇒ aucune conversion) · 'homme'|'femme'|'enfant'.
// ═════════════════════════════════════════════════════════════════════════════
import { SUPABASE_URL, sbAuth, cheminCatalogueVinted, familleArticle, load, cleNum } from '../App.jsx';
import { ficheDe, CLE_SNEAKERS } from '../sneakers/stockage.js';
import { refEffective } from '../sneakers/reference.js';
import { vendCourant } from '../profilVendeur.js';

// Le catalogue Vinted (~550 Ko) : lu UNE fois, projeté (`data->>corps`), gardé une heure (§4.4).
let _cat = null, _catA = 0, _enVol = null;
async function catalogue() {
  if (_cat && Date.now() - _catA < 3600000) return _cat;
  if (!_enVol) _enVol = (async () => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_catalogue&select=c:data->>corps`, { headers: sbAuth() });
      const rows = r.ok ? await r.json() : null; const c = rows && rows[0] && rows[0].c;
      if (c) { _cat = JSON.parse(c); _catA = Date.now(); }
    } catch (_) { /* pas su : aucun genre */ }
    _enVol = null;
  })();
  await _enVol;
  return _cat;
}
// Le genre de la catégorie Vinted d'une paire : '' quand il n'est pas su (catalogue illisible, pas de catégorie).
export async function genreDePaire(p) {
  if (!p || p.catalogId == null || p.catalogId === '') return '';
  const cat = await catalogue();
  if (!cat) return '';
  try { return familleArticle({ chemin: cheminCatalogueVinted(cat, p.catalogId) }).genre || ''; } catch (_) { return ''; }
}
export function genresDePaires(paires) {
  return Promise.all((paires || []).map((p) => genreDePaire(p).then((g) => [String(p.id), g]))).then((l) => new Map(l));
}

// La paire d'un N° (lu dans SON SKU) parmi les paires de `useEbayPaires`, ou null — par N°, jamais par titre.
export function paireDuNum(paires, num) {
  const k = cleNum(num);
  if (!k || !Array.isArray(paires)) return null;
  const l = paires.filter((p) => cleNum(p.num) === k);
  return l.length === 1 ? l[0] : null;   // deux paires sous un N° ⇒ aucune (elle pourrait décrire l'autre)
}

// La fiche pour la règle du titre : seulement des FAITS (Vinted, ou posés par lui).
export function ficheTitre(p, genre) {
  if (!p) return null;
  // (9 déc.) Les tables de pointures (EU/US/UK) ne servent qu'à un vendeur de Sneakers : ailleurs, pas de genre ni de
  // pointure ⇒ aucune conversion (« taille 42 » reste telle quelle), comme l'outil Sneakers (audit-vendeur-generaliste B7).
  const sn = vendCourant() === 'sneakers';
  const fs = ficheDe(load(CLE_SNEAKERS, {}), p.num) || {};
  const ref = refEffective(fs.ref, p.title).ref;
  return { num: p.num, titre: p.title || '', marque: fs.marque || p.marque || '', couleur: p.couleur || '', ref,
    taille: p.tailleVinted || p.taille || '', pointure: sn ? (fs.pointure || null) : null, genre: sn ? (genre || '') : '', etat: p.etat || '' };
}
