// ═══════════════════════════════════════════════════════════════════════════
// UN COMPTE AJOUTÉ À VRM — LA RÈGLE DE L'ANIMATION (19 déc., lot compte-ajoute) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (19 déc.) : « je veux que tu me fasses une animation dans VRM quand un compte est ajouté, lorsqu'on est sur l'app
// et quand l'extension capte un nouveau compte ». Ce module décide QUI est nouveau ; ./CompteAjoute.jsx le montre.
//
// LES SOURCES (toutes passent par `annoncerComptes(source, liste)`, ./bus.js) :
//   · 'vinted'    la table `vinted_accounts` (l'extension l'écrit quand elle capte un compte sur vinted.fr) ;
//   · 'leboncoin' · 'vestiaire'  les comptes lus des autres sites (l'extension, `lbc_accounts`, `vc_session`) ;
//   · 'ebay'      le registre eBay (relié dans VRM) ;
//   · 'tiers'     les comptes d'achat lus sur un outil (Kops, V-Tools ; demain Souk) : chaque entrée porte `via` ;
//   · 'main'      les comptes ajoutés à la main (« Mes comptes », ligne `vrm_comptes_ajoutes`).
// Une source nouvelle (un outil de plus) n'a rien à changer ici : son `via` choisit seulement le libellé.
//
// L'IDENTITÉ (CLAUDE.md §5) : `site:id:<identifiant>` ; un compte que l'outil ne montre que par son pseudo : `site:p:<pseudo>`
// (la clé d'une mémoire d'affichage — jamais une règle qui relie deux comptes). Le même identifiant vu par deux sources
// (Kops puis l'extension) est UN compte : il ne s'anime qu'une fois.
//
// « RIEN AU PREMIER CHARGEMENT » : la PREMIÈRE lecture RÉUSSIE d'une source (une liste, même vide) pose ses comptes comme
// déjà connus, sans rien jouer. Ensuite seulement, un compte jamais vu s'anime. Une lecture ratée (`null`, `undefined`)
// ne change rien (« pas su » ne vaut pas « aucun »). Un compte dont la date d'ajout connue a plus de 48 h n'est jamais
// « nouveau » (un appareil resté fermé longtemps ne rejoue pas l'histoire).
// « JAMAIS DEUX FOIS » : une clé apprise ne s'oublie pas (un compte retiré puis revenu ne se rejoue pas) ; 3 000 clés au plus.
// La mémoire est rangée sur l'appareil, PAR compte VRM (`qui`) : un autre compte VRM repart de zéro (premier chargement).
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_MEMO_ANIM = 'vrm_comptes_anim';
export const SOURCES_ANIM = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay', 'tiers', 'main']);
export const SITES_ANIM = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const MAX_CLES_ANIM = 3000;
export const RECENT_MS = 48 * 3600e3;
export const MAX_GROUPE = 6;
// Les outils connus : leur nom affiché. Un `via` inconnu (un outil de demain) garde son nom tel qu'écrit, propre.
export const NOMS_OUTILS = Object.freeze({ kops: 'Kops', vtools: 'V-Tools', souk: 'Souk' });

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const RE_PSEUDO = /^[\p{L}\p{N}._ -]{1,40}$/u;
const RE_VIA = /^[a-z0-9_-]{2,20}$/;
const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : (/^\d{10,}$/.test(String(v)) ? Number(v) : Date.parse(String(v))); return Number.isFinite(n) && n > 0 ? n : null; };

function idPropre(site, id) {
  const x = String(id == null ? '' : id).trim().replace(/^lbc-account:/i, '');
  if (!x) return '';
  if (site === 'vinted') return /^\d{1,20}$/.test(x) ? x : '';
  if (site === 'ebay') return x === 'principal' || /^[0-9a-f]{16}$/.test(x) ? x : '';
  return /^[\w:-]{1,64}$/.test(x) ? x : '';
}
export function cleAnim(site, id, pseudo) {
  if (!SITES_ANIM.includes(site)) return '';
  const i = idPropre(site, id);
  if (i) return `${site}:id:${i}`;
  const p = String(pseudo == null ? '' : pseudo).trim();
  return p && RE_PSEUDO.test(p) ? `${site}:p:${p.toLowerCase()}` : '';
}

// UNE entrée d'une source ⇒ { cle, site, id, nom, via, photo, at } (ou null). `via` : l'outil (source 'tiers').
export function entreeAnim(source, x) {
  const o = objet(x); if (!o) return null;
  const site = source === 'tiers' || source === 'main' ? (SITES_ANIM.includes(o.site) ? o.site : 'vinted') : source;
  if (!SITES_ANIM.includes(site)) return null;
  const id = idPropre(site, site === 'vinted' && o.vinted_user_id != null ? o.vinted_user_id : o.id != null ? o.id : o.vinted_user_id != null ? o.vinted_user_id : o.ref);
  const nomBrut = String(o.nom || o.login || o.pseudo || o.name || '').trim();
  const nom = RE_PSEUDO.test(nomBrut) ? nomBrut : '';
  const cle = cleAnim(site, id, nom);
  if (!cle) return null;
  let via = '';
  if (source === 'tiers') { const v = String(o.via || '').toLowerCase(); via = RE_VIA.test(v) ? v : 'outil'; }
  const photo = typeof o.photo === 'string' && /^https:\/\/[^\s"'<>]{8,600}$/i.test(o.photo) ? o.photo : '';
  return { cle, site, id: id || null, nom, via, photo, at: ms(o.created_at != null ? o.created_at : o.at) };
}

export function normaliserMemo(m, qui) {
  const o = objet(m);
  if (!o || !qui || o.qui !== qui) return { v: 1, qui: qui || '', sources: {}, cles: [] };
  const sources = {};
  for (const s of Object.keys(objet(o.sources) || {})) if (/^[a-z]{2,12}$/.test(s)) sources[s] = true;
  const cles = (Array.isArray(o.cles) ? o.cles : []).map(String).filter((k) => /^(vinted|leboncoin|vestiaire|ebay):(id|p):.{1,64}$/u.test(k));
  return { v: 1, qui, sources, cles: [...new Set(cles)].slice(-MAX_CLES_ANIM) };
}

// LA DÉCISION. `memo` (relu), `source`, `liste` (la lecture : un tableau, sinon rien ne change).
// Rend { memo, change, nouveaux: [entrées] } — `nouveaux` est vide à la première lecture de la source.
export function apprendre(memo, source, liste, { qui = '', maintenant = Date.now() } = {}) {
  const m = normaliserMemo(memo, qui || (memo && memo.qui));
  if (!SOURCES_ANIM.includes(source) || !Array.isArray(liste)) return { memo: m, change: false, nouveaux: [] };
  const premiere = !m.sources[source];
  const connues = new Set(m.cles);
  const nouveaux = [];
  let change = premiere;
  m.sources[source] = true;
  for (const x of liste) {
    const e = entreeAnim(source, x);
    if (!e || connues.has(e.cle)) continue;
    connues.add(e.cle); m.cles.push(e.cle); change = true;
    if (premiere) continue;
    // Le même compte d'un outil, montré d'abord par son pseudo puis avec son identifiant : déjà joué (affichage seulement,
    // rien n'est relié). L'identifiant est appris, rien ne se rejoue.
    if (e.id && e.nom && connues.has(`${e.site}:p:${e.nom.toLowerCase()}`)) continue;
    if (e.at != null && maintenant - e.at > RECENT_MS) continue;     // ajouté il y a longtemps : appris, jamais joué
    nouveaux.push(e);
  }
  if (m.cles.length > MAX_CLES_ANIM) m.cles = m.cles.slice(-MAX_CLES_ANIM);
  return { memo: m, change, nouveaux };
}

// La SOURCE dite à l'écran (une clé de traduction + ses variables) : d'où vient le compte.
export function origineAnim(source, e) {
  if (source === 'tiers') {
    const v = (e && e.via) || 'outil';
    const nom = NOMS_OUTILS[v] || (v === 'outil' ? '' : v.charAt(0).toUpperCase() + v.slice(1));
    return nom ? { cle: 'compteAjoute.src.outil', vars: { outil: nom } } : { cle: 'compteAjoute.src.outilSans', vars: {} };
  }
  if (source === 'main') return { cle: 'compteAjoute.src.main', vars: {} };
  if (source === 'ebay') return { cle: 'compteAjoute.src.ebay', vars: {} };
  return { cle: 'compteAjoute.src.extension', vars: {} };
}

// Plusieurs comptes d'un coup ⇒ UN groupe (le plus ancien d'abord, `MAX_GROUPE` montrés, le reste compté).
export function grouper(attente) {
  const l = (Array.isArray(attente) ? attente : []).filter((x) => x && x.cle);
  const vus = new Set(), out = [];
  for (const x of l) if (!vus.has(x.cle)) { vus.add(x.cle); out.push(x); }
  return { montres: out.slice(0, MAX_GROUPE), total: out.length };
}

// LA PHOTO DE PROFIL, EN GRAND (19 déc., précision de Julien : « la vraie photo de profil, en grand, au centre ; pas d'image
// floue : la plus grande taille connue ; l'initiale seulement sans photo »). Seulement ce que VRM a DÉJÀ lu (aucune requête
// au site) : Vinted — la ligne `harvest_{uid}_profile` projetée (`payload.user.photo` : `full_size_url`, sinon la plus grande
// vignette, sinon `url`) ; Leboncoin et Vestiaire — la ligne `profils_sites` (la photo lue par l'extension, sur l'hôte du site).
const RE_HTTPS = /^https:\/\/[^\s"'<>\\]{8,600}$/i;
const coteVignette = (t) => { const m = /(\d{2,4})(?:x(\d{2,4}))?/.exec(String((t && t.type) || '')); const w = Number(t && t.width) || (m ? Number(m[1]) : 0); return /original|full/i.test(String((t && t.type) || '')) ? 99999 : w; };
export function meilleurePhotoVinted(p) {
  const o = objet(p); if (!o) return '';
  if (typeof o.f === 'string' && RE_HTTPS.test(o.f)) return o.f;
  const th = (Array.isArray(o.th) ? o.th : []).filter((t) => t && typeof t.url === 'string' && RE_HTTPS.test(t.url));
  if (th.length) return th.slice().sort((a, b) => coteVignette(b) - coteVignette(a))[0].url;
  return typeof o.u === 'string' && RE_HTTPS.test(o.u) ? o.u : '';
}
const URL_PHOTO_SITE = {
  leboncoin: /^https:\/\/(?:[a-z0-9-]+\.)*leboncoin\.fr\/[^\s"'<>\\]{1,400}$/i,
  vestiaire: /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i,
};
// Les photos des comptes à montrer : `lignes` = { vinted: [{ id, f, th, u }] | null, sites: { l, v } | null }. Rend { cle: url }.
export function photosDesComptes(entrees, lignes) {
  const out = {};
  const l = objet(lignes) || {};
  const parUid = new Map();
  for (const r of Array.isArray(l.vinted) ? l.vinted : []) { const uid = (/^harvest_(\d+)_profile$/.exec(String((r && r.id) || '')) || [])[1]; if (uid) parUid.set(uid, meilleurePhotoVinted(r)); }
  const sites = objet(l.sites) || {};
  for (const e of Array.isArray(entrees) ? entrees : []) {
    if (!e || !e.cle) continue;
    let url = '';
    if (e.site === 'vinted' && e.id) url = parUid.get(String(e.id)) || '';
    else if ((e.site === 'leboncoin' || e.site === 'vestiaire') && e.id) {
      const carte = objet(e.site === 'leboncoin' ? sites.l : sites.v) || {};
      const id = e.site === 'leboncoin' ? String(e.id).toLowerCase() : String(e.id);
      const x = carte[id] || carte[String(e.id)] || carte['lbc-account:' + id];
      const u = x && x.photo && typeof x.photo.url === 'string' ? x.photo.url : '';
      if (URL_PHOTO_SITE[e.site].test(u)) url = u;
    }
    if (!url && e.photo && RE_HTTPS.test(e.photo)) url = e.photo;
    if (url) out[e.cle] = url;
  }
  return out;
}
