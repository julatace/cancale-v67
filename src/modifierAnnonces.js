// ═══════════════════════════════════════════════════════════════════════════
// « ÉDITER LES ANNONCES » COMME VINTEX (7 déc., extension 5.569 `modifannonce`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ». La feuille de Vintex : « Éditer les
// annonces — N articles, modifiez titre, description, prix et taille » ; en haut Champ (Titre / Description / Prix) +
// Action (Préfixe / Suffixe / Remplacer) + texte + « Appliquer à tout » ; dessous, par article : titre, description,
// prix, Taille (la grille de Vinted pour SA catégorie) ; « Annuler » / « Enregistrer ».
// Ce module est PUR (règles) + deux lectures projetées. L'envoi : une commande `modifier` par annonce (la file « À
// distance », src/agir/porte.js), exécutée par l'extension par les requêtes de la page vinted.fr (lu → attributs → relu →
// PUT → relu), au nom du compte de CHAQUE annonce. Seul ce qu'il a CHANGÉ part ; un champ vide ne part jamais (« rien lu »
// ne vaut pas « rien », §5) ; une taille hors de la grille lue de Vinted n'existe pas dans le menu.
import { SUPABASE_URL, sbAuth } from './App.jsx';

export const CHAMPS_EDITION = ['titre', 'description', 'prix'];
export const ACTIONS_EDITION = ['prefixe', 'suffixe', 'remplacer'];
export const TITRE_MAX = 100, DESCRIPTION_MAX = 5000;

const propre = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n');
// Le prix tapé (« 54 », « 54,5 », « 54.50 ») en euros, ou null.
export function prixTape(v) {
  const s = String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const n = Math.round(Number(s) * 100);
  return n >= 100 && n < 10000000 ? n / 100 : null;
}
// « Appliquer à tout » : le même geste sur CHAQUE article (Préfixe / Suffixe / Remplacer). Le prix ne prend que « Remplacer ».
export function appliquerATout(valeurs, champ, action, texte) {
  const t = propre(texte);
  if (!CHAMPS_EDITION.includes(champ) || !ACTIONS_EDITION.includes(action) || !t.trim()) return valeurs;
  if (champ === 'prix' && (action !== 'remplacer' || prixTape(t) == null)) return valeurs;
  const out = {};
  for (const [k, v] of Object.entries(valeurs || {})) {
    const cur = propre(v && v[champ]);
    let nv = cur;
    if (champ === 'prix') nv = t.trim();
    else if (action === 'prefixe') nv = cur ? (t + (/\s$/.test(t) ? '' : ' ') + cur) : t;
    else if (action === 'suffixe') nv = cur ? (cur + (/^\s/.test(t) ? '' : ' ') + t) : t;
    else nv = t;
    if (champ === 'titre') nv = nv.replace(/\s+/g, ' ').trim().slice(0, TITRE_MAX);
    if (champ === 'description') nv = nv.slice(0, DESCRIPTION_MAX);
    out[k] = { ...v, [champ]: nv };
  }
  return out;
}
// Ce qui part pour UN article : seulement les champs changés et lisibles. Rend { args, erreur } (args null : rien à changer).
// `initial` : ce que VRM a lu ; `courant` : ce qu'il a tapé ; `grille` : les tailles de Vinted pour sa catégorie ([{id, t}]).
export function changementsDe(initial, courant, grille) {
  const a = {}; let erreur = '';
  const i = initial || {}, c = courant || {};
  const titre = String(c.titre == null ? '' : c.titre).replace(/\s+/g, ' ').trim();
  if (titre && titre !== String(i.titre || '').replace(/\s+/g, ' ').trim()) { if (titre.length > TITRE_MAX) erreur = 'titre'; else a.titre = titre; }
  const desc = propre(c.description).trim();
  if (desc && desc !== propre(i.description).trim()) { if (desc.length > DESCRIPTION_MAX) erreur = 'description'; else a.description = desc; }
  const cp = String(c.prix == null ? '' : c.prix).trim();
  if (cp) { const p = prixTape(cp); if (p == null) erreur = 'prix'; else if (!(Number(i.prix) > 0) || Math.round(p * 100) !== Math.round(Number(i.prix) * 100)) a.prix = p; }
  const tl = String(c.taille == null ? '' : c.taille);
  if (tl && tl !== String(i.taille == null ? '' : i.taille)) {
    const n = Number(tl);
    if (Array.isArray(grille) && grille.some((o) => o && Number(o.id) === n)) a.taille = n; else erreur = erreur || 'taille';
  }
  return { args: Object.keys(a).length ? a : null, erreur };
}
// Les fiches lues des annonces (`vinted_item_details`, projetées clé par clé : description, catégorie, taille ; §4.4).
// Clé entre guillemets DANS l'expression (`->"123"`, jamais un index nu) : trois scalaires par annonce.
const cleModif = (id, i) => `d${i}:data->${encodeURIComponent('"' + id + '"')}->>description,c${i}:data->${encodeURIComponent('"' + id + '"')}->>catalogId,s${i}:data->${encodeURIComponent('"' + id + '"')}->codes->>size_id`;
export async function lireFichesModif(ids) {
  const uniq = [...new Set((ids || []).map(String).filter((x) => /^\d{4,15}$/.test(x)))].slice(0, 60);
  if (!uniq.length) return {};
  const out = {};
  try {
    for (let k = 0; k < uniq.length; k += 20) {
      const l = uniq.slice(k, k + 20);
      // La projection (clé par clé, `cleModif`) écrite DANS le select= : audit-lectures-lourdes la juge.
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vinted_item_details&select=${l.map(cleModif).join(',')}`, { headers: sbAuth() });
      if (!r.ok) return null;
      const j = await r.json(); const row = Array.isArray(j) ? j[0] : null;
      if (!row) continue;
      l.forEach((id, i) => { const c = row['c' + i], s = row['s' + i]; out[id] = { description: typeof row['d' + i] === 'string' ? row['d' + i] : null, catalogId: c && /^\d+$/.test(String(c)) ? String(c) : null, taille: s && /^\d+$/.test(String(s)) ? String(s) : null }; });
    }
    return out;
  } catch (_) { return null; }
}
// Les grilles de tailles que Vinted a servies (publiées par l'extension, `vinted_tailles_{catégorie}`).
export async function lireGrilles(cats) {
  const l = [...new Set((cats || []).map(String).filter((x) => /^\d{1,9}$/.test(x)))].slice(0, 40);
  if (!l.length) return {};
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=in.(${l.map((c) => 'vinted_tailles_' + c).join(',')})&select=id,o:data->options`, { headers: sbAuth() });
    if (!r.ok) return null;
    const j = await r.json(); const out = {};
    for (const x of Array.isArray(j) ? j : []) { const c = String(x.id || '').replace('vinted_tailles_', ''); if (Array.isArray(x.o)) out[c] = x.o.filter((o) => o && Number.isSafeInteger(Number(o.id)) && typeof o.t === 'string'); }
    return out;
  } catch (_) { return null; }
}
