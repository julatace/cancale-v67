// ════════════════════════════════════════════════════════════════════════════
//  LES ARTICLES CRÉÉS DANS L'EXTENSION (12 déc., ext. 5.630.0 `articlesext`) — leur reprise par VRM.
//
//  Julien : « dans l'extension, on puisse ajouter un article … avec le numéro du coup déjà étiqueté ». L'extension n'écrit
//  JAMAIS la ligne `main` (CLAUDE.md §5) : elle réserve le N° (`panel_num_reserves`, la règle des réservations), range les
//  photos dans la ligne studio du N° (`studio_photos_{N°}`) et pose la fiche dans SA ligne (`vrm_articles_ext` :
//  { articles: { id: fiche }, modifs: { id: { champs, at } } }). VRM, à l'ouverture et à chaque signal de l'extension, la
//  REPREND ici dans `vrm_fiches_neuves` (le même stockage que le studio de l'app : « Pas encore en ligne ») :
//   · une fiche inconnue entre telle quelle (liste blanche de champs), son N° entre dans le pool (jamais redonné) ;
//   · une fiche déjà là n'est JAMAIS écrasée — seules SES saisies faites dans le panneau (`modifs`), plus récentes que la
//     dernière reprise (`majExtAt`), s'appliquent ; et les photos ajoutées par l'extension complètent l'ordre du dépôt
//     quand celui de VRM en est le début (jamais un ordre qu'il a changé dans VRM) ;
//   · un N° déjà porté par UNE AUTRE fiche ⇒ rien n'est repris (dit par `conflits`), jamais deux fiches sous un N°.
//  Fonction pure : (fiches, pool, ligne) ⇒ { fiches, pool, change, repris, conflits }.
// ════════════════════════════════════════════════════════════════════════════
const ID_RE = /^e[a-z0-9]{6,30}$/;
const ETATS = ['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant'];
const COLIS = ['petit', 'moyen', 'grand'];
const txt = (v, max) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max);

// Une saisie du panneau, revalidée ici (la même liste blanche que le fond de l'extension, `artChamps`).
export function champsValides(src) {
  const s = src && typeof src === 'object' ? src : {};
  const out = {};
  for (const k of ['titre', 'prix', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleur', 'colis']) {
    if (!(k in s)) continue;
    const v = s[k];
    if (k === 'prix') {
      if (v === '' || v == null) { out.prix = null; continue; }
      const p = Math.round(Number(String(v).replace(',', '.').replace(/[^\d.]/g, '')) * 100) / 100;
      if (Number.isFinite(p) && p > 0 && p < 100000) out.prix = p;
    } else if (k === 'etat') { const t = txt(v, 40); if (!t || ETATS.includes(t)) out.etat = t; }
    else if (k === 'colis') { const t = txt(v, 10); if (!t || COLIS.includes(t)) out.colis = t; }
    else if (k === 'titre') out.titre = txt(v, 100).replace(/\s+/g, ' ');
    else if (k === 'description') out.description = txt(v, 5000);
    else out[k] = txt(v, 60);
  }
  return out;
}

const ficheReprise = (f, cleNum) => {
  const ph = Array.isArray(f.depot && f.depot.photos) ? f.depot.photos.map(String).filter((x) => /^[\w-]{1,60}$/.test(x)).slice(0, 20) : [];
  const c = f.depot && typeof f.depot.couverture === 'string' && ph.includes(f.depot.couverture) ? f.depot.couverture : ph[0] || '';
  const mid = Number(f.marqueId);
  return {
    id: String(f.id), numero: String(f.numero).slice(0, 12), origine: 'en-attente', creeAt: txt(f.creeAt, 40) || new Date(0).toISOString(),
    titre: txt(f.titre, 200), marque: txt(f.marque, 60), description: String(f.description == null ? '' : f.description).slice(0, 5000),
    photos: [], depot: { photos: ph, couverture: c }, numeroPar: 'vrm', source: 'extension',
    ...(Number.isInteger(mid) && mid > 0 && mid < 2 ** 20 ? { marqueId: mid } : {}),
    ...(f.marquees === true ? { marquees: true } : {}),
    ...(typeof f.vignette === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{100,24000}$/.test(f.vignette) ? { vignette: f.vignette } : {}),
    _cle: cleNum(f.numero),
  };
};

export function reprendreArticlesExt({ fiches, pool, ligne, cleNum, entreePool }) {
  const t = Object.assign({}, fiches && typeof fiches === 'object' ? fiches : {});
  const p = Array.isArray(pool) ? pool.slice() : [];
  const L = ligne && typeof ligne === 'object' ? ligne : {};
  const arts = L.articles && typeof L.articles === 'object' ? L.articles : {};
  const modifs = L.modifs && typeof L.modifs === 'object' ? L.modifs : {};
  let change = false;
  const repris = [], conflits = [];
  const parCle = new Map();
  for (const f of Object.values(t)) { const k = cleNum(f && f.numero); if (k) parCle.set(k, String(f.id)); }
  for (const [id, f0] of Object.entries(arts)) {
    if (!ID_RE.test(id) || !f0 || typeof f0 !== 'object' || String(f0.id) !== id || !cleNum(f0.numero)) continue;
    const g = ficheReprise(f0, cleNum);
    const cle = g._cle; delete g._cle;
    if (!/^[A-Z]{0,3}\d{1,7}$/.test(cle) || /^B/.test(cle)) { conflits.push({ id, numero: g.numero, raison: 'numero' }); continue; }
    const deja = t[id];
    if (!deja) {
      const autre = parCle.get(cle);
      if (autre && autre !== id) { conflits.push({ id, numero: g.numero, raison: 'double' }); continue; }
      t[id] = g; parCle.set(cle, id); repris.push(id); change = true;
    } else {
      // Déjà repris : seules les photos AJOUTÉES par l'extension complètent l'ordre du dépôt (le sien gardé s'il l'a changé).
      const a = Array.isArray(deja.depot && deja.depot.photos) ? deja.depot.photos.map(String) : [];
      const b = g.depot.photos;
      if (b.length > a.length && a.every((x, i) => b[i] === x)) {
        t[id] = { ...deja, depot: { photos: b, couverture: (deja.depot && deja.depot.couverture) || b[0] || '' }, ...(g.vignette && !deja.vignette ? { vignette: g.vignette } : {}), ...(g.marquees && (a.length === 0 || deja.marquees) ? { marquees: true } : {}) };
        change = true;
      }
    }
    const ep = entreePool(g.numero);
    if (ep != null && !p.some((x) => cleNum(x) === cleNum(ep))) { p.push(ep); change = true; }
  }
  // SES saisies du panneau (titre, prix, état…) : plus récentes que la dernière reprise ⇒ appliquées ; une valeur vide efface.
  for (const [id, m] of Object.entries(modifs)) {
    const f = t[id];
    if (!f || !m || typeof m !== 'object' || !(Number(m.at) > 0) || Number(m.at) <= Number(f.majExtAt || 0)) continue;
    const c = champsValides(m.champs);
    const g = { ...f };
    for (const [k, v] of Object.entries(c)) { if (v === null || v === '') delete g[k]; else g[k] = v; }
    if ('couleur' in c) delete g.couleurs;   // SA couleur tapée remplace la liste (une seule règle : `couleursDe`)
    g.majExtAt = Number(m.at);
    t[id] = g; change = true;
  }
  return { fiches: t, pool: p, change, repris, conflits };
}
