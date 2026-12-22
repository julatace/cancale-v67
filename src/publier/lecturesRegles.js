// ════════════════════════════════════════════════════════════════════════════
//  LA DEUXIÈME LECTURE, PAR RÈGLES (22 déc. 2026, annonce-complete) — indépendante de l'IA (src/publier/autonomie.js).
//  Ses sources : le TEXTE de l'étiquette lu SUR L'APPAREIL (`TextDetector`, l'API de détection de forme de Chrome, quand elle
//  existe ici — sinon rien, jamais un service), et ce qu'IL a tapé ou dicté. Jamais la sortie de l'IA (sinon ce ne serait pas
//  une deuxième lecture).
//   · catégorie : les feuilles de l'arbre RÉEL dont le nom se lit dans ce texte (src/publier/categoriePropose.js) ;
//   · marque : UNE marque du catalogue écrite en toutes lettres (deux marques ⇒ rien) ;
//   · taille : un nombre précédé de « taille », « pointure », « EU », « FR » ou « size » (deux tailles ⇒ rien).
// `lecturesRegles` est PURE ; `lireTexteLocal` touche le navigateur (et rend '' sans l'API).
// ════════════════════════════════════════════════════════════════════════════
import { proposerParRegles } from './categoriePropose.js';
import { choixFeuille } from './arbres.js';

const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export async function lireTexteLocal(images, w = (typeof window !== 'undefined' ? window : null)) {
  try {
    if (!w || typeof w.TextDetector !== 'function' || typeof w.createImageBitmap !== 'function') return '';
    const d = new w.TextDetector(); const out = [];
    for (const im of (Array.isArray(images) ? images : []).slice(0, 4)) {
      try { const bm = await w.createImageBitmap(im); const r = await d.detect(bm); for (const x of r || []) if (x && x.rawValue) out.push(String(x.rawValue)); } catch (_) {}
    }
    return out.join(' ').slice(0, 2000);
  } catch (_) { return ''; }
}

export function lecturesRegles({ texte = '', arbre = null, at = '', marques = [] } = {}) {
  const t = String(texte || '');
  const nt = ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const categorie = arbre && norm(t) ? proposerParRegles(arbre, t).map((x) => choixFeuille(arbre, x.id, at)).filter(Boolean).map((c) => c.noms.join(' > ')).slice(0, 3) : [];
  const lm = (Array.isArray(marques) ? marques : Object.values(marques || {})).map(String).filter((m) => { const k = norm(m).replace(/[^a-z0-9]+/g, ' ').trim(); return k.length >= 3 && nt.includes(' ' + k + ' '); });
  const fin = lm.filter((x) => !lm.some((y) => y !== x && norm(y).includes(norm(x))));
  const marque = fin.length === 1 ? fin[0] : '';
  const tailles = [...new Set([...norm(t).matchAll(/\b(?:taille|pointure|eu|fr|size)\s*:?\s*(\d{2}(?:[.,]5)?)\b/g)].map((m) => m[1].replace('.', ',')))];
  const taille = tailles.length === 1 ? tailles[0] : '';
  return { categorie, marque, taille };
}
