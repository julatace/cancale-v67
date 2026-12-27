// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  VENIR DE VINTEX OU BLEAM EN 2 MINUTES (23 déc., idée 7 de « Les 8 » — validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Recherche faite le 23 déc. : ni Vintex ni Bleam ne publient de format d'export (aucune page publique, aucun schéma) —
// donc RIEN n'est supposé de leur format. On lit ce que le vendeur a lui-même :
//   · un TEXTE collé (ses messages types, séparés par une ligne vide ou « --- ») ;
//   · un fichier CSV aux colonnes NOMMÉES (séparateur ; , ou tabulation, guillemets), en français ou en anglais ;
//   · un fichier JSON (un tableau de lignes, ou { messages, prix, reglages }).
// Trois choses en sortent, et rien d'autre :
//   · ses MESSAGES TYPES (deviennent ses modèles de messages aux favoris, `vinted_bleam.comptes[uid].favMessages`) — leurs
//     variables connues sont traduites ({username} ⇒ {pseudo}…), une variable inconnue écarte le message (dit) ;
//   · des PRIX MINIMUM PAR ANNONCE — appliqués SEULEMENT à une annonce désignée par SON IDENTIFIANT VINTED présent dans le
//     fichier (une colonne d'identifiant, ou un lien vinted.fr/items/<id>-…). JAMAIS par le titre (§5 identité : 22 % des
//     ventes portent un titre en double) : une ligne sans identifiant est LISTÉE « pas reliée », jamais rapprochée ;
//   · des RÉGLAGES DE RYTHME (favoris/h, actions/h, par jour, pause min/max) — hors des bornes de VRM ⇒ refusés et dits
//     (jamais rabotés en silence) ; plus vite que les défauts ⇒ SA confirmation.
// Le PLAN (`planImport`) compare avec ce qui est déjà posé : rien de posé n'est écrasé sans SON choix (`remplacer`), une
// annonce inconnue de ses annonces lues n'est pas écrite, des annonces pas lues ⇒ aucun prix écrit (pas su ≠ rien).
// Module PUR, exécuté par scripts/audit-ext-conseils.cjs. L'écriture : ./ecrire.js ; l'écran : ./VenirDe.jsx.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const TAILLE_MAX = 2 * 1024 * 1024;   // 2 Mo de texte au plus
export const LIGNES_MAX = 20000;
export const MESSAGE_MAX = 2000;              // FP_TEXTE_MAX (src/reglagesAutoLigne.js)
export const MESSAGES_MAX = 8;                // FP_VERSIONS_MAX
const EUROS_MAX = 100000;

// Minuscules, sans accents, sans ponctuation : « Prix minimum (€) » ⇒ « prix_minimum ».
export const normCle = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

// Les colonnes reconnues (noms normalisés). Le TITRE est lu pour l'AFFICHAGE seulement.
export const COLONNES = Object.freeze({
  id: ['item_id', 'itemid', 'id_annonce', 'annonce_id', 'identifiant', 'identifiant_annonce', 'id_vinted', 'vinted_id', 'listing_id', 'id_article', 'article_id', 'id'],
  lien: ['url', 'lien', 'link', 'url_annonce', 'lien_annonce', 'listing_url'],
  min: ['prix_minimum', 'prix_min', 'prix_mini', 'min_price', 'minimum_price', 'price_min', 'minimum', 'plancher', 'floor', 'floor_price', 'prix_plancher'],
  message: ['message', 'messages', 'texte', 'text', 'modele', 'template', 'message_type', 'message_favori', 'contenu', 'content'],
  titre: ['titre', 'title', 'nom', 'name', 'article', 'item'],
  reglage: ['reglage', 'parametre', 'setting', 'cle', 'key', 'option'],
  valeur: ['valeur', 'value', 'val'],
});
// Les réglages de rythme reconnus (clé normalisée ⇒ champ de la cadence VRM, `vinted_cadence`).
export const RYTHME = Object.freeze({
  favorisHeure: ['favoris_par_heure', 'favoris_heure', 'messages_par_heure', 'messages_heure', 'favorites_per_hour', 'messages_per_hour', 'max_messages_heure'],
  actionsHeure: ['actions_par_heure', 'actions_heure', 'actions_per_hour', 'max_actions_heure'],
  parJour: ['par_jour', 'actions_par_jour', 'max_par_jour', 'per_day', 'actions_per_day', 'limite_jour', 'daily_limit'],
  pauseMin: ['pause_min', 'delai_min', 'pause_minimum', 'delay_min', 'min_delay', 'attente_min'],
  pauseMax: ['pause_max', 'delai_max', 'pause_maximum', 'delay_max', 'max_delay', 'attente_max'],
});
// Les bornes et défauts de VRM (copie de RA_CADENCE_BORNES / RA_CADENCE_DEFAUT, src/reglagesAutoLigne.js — l'audit compare).
// (train ext 16) + repubJour (ext-pays-repub : 30 par jour par défaut, 50 au plus ; plus de 30 ⇒ confirmation, comme le panneau).
export const BORNES = Object.freeze({ favorisHeure: [1, 15], actionsHeure: [10, 100], parJour: [20, 1000], pauseMin: [20, 240], pauseMax: [20, 240], repubJour: [1, 50], pauseAuto: [0, 1] });
export const DEFAUTS = Object.freeze({ favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60, repubJour: 30 });
// Les variables des autres outils ⇒ celles de VRM (src/favorisModeles.js VARIABLES_MODELE).
export const VARIABLES = Object.freeze({
  pseudo: 'pseudo', username: 'pseudo', user: 'pseudo', prenom: 'pseudo', name: 'pseudo', nom: 'pseudo', buyer: 'pseudo', acheteur: 'pseudo', member: 'pseudo',
  article: 'article', item: 'article', titre: 'article', title: 'article', produit: 'article', product: 'article',
  prix: 'prix', price: 'prix', marque: 'marque', brand: 'marque', taille: 'taille', size: 'taille',
  remise: 'remise', discount: 'remise', prix_offre: 'prix_offre', offer_price: 'prix_offre', offre: 'prix_offre', offer: 'prix_offre',
});

// Un montant (« 45 », « 45,50 € », 45.5) ⇒ euros à 2 décimales ; vide ⇒ null ; illisible ⇒ NaN.
export function montant(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 && v <= EUROS_MAX ? Math.round(v * 100) / 100 : NaN;
  const t = String(v).replace(/\s|€|eur/gi, '').replace(',', '.');
  if (!t) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return NaN;
  const n = Number(t);
  return n > 0 && n <= EUROS_MAX ? Math.round(n * 100) / 100 : NaN;
}
// L'identifiant Vinted d'une ligne : la colonne d'identifiant (que des chiffres), sinon un lien vinted.*/items/<id>.
export function identifiant(id, lien) {
  const s = String(id == null ? '' : id).trim();
  if (/^\d{1,20}$/.test(s)) return s;
  const m = /^https?:\/\/(?:www\.)?vinted\.[a-z.]{2,6}\/items\/(\d{1,20})(?:[-/?#]|$)/i.exec(String(lien == null ? '' : lien).trim()) || /^https?:\/\/(?:www\.)?vinted\.[a-z.]{2,6}\/items\/(\d{1,20})(?:[-/?#]|$)/i.exec(s);
  return m ? m[1] : '';
}

// ── LE CSV ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function separateur(premiere) {
  const c = { ';': 0, ',': 0, '\t': 0 };
  let dans = false;
  for (const ch of premiere) { if (ch === '"') dans = !dans; else if (!dans && ch in c) c[ch] += 1; }
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
}
export function lireCsv(texte) {
  const t = String(texte || '').replace(/^\uFEFF/, '');
  const fin = t.search(/\r?\n/);
  const sep = separateur(fin < 0 ? t : t.slice(0, fin));
  const lignes = []; let champ = '', ligne = [], dans = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (dans) { if (ch === '"') { if (t[i + 1] === '"') { champ += '"'; i++; } else dans = false; } else champ += ch; continue; }
    if (ch === '"') { dans = true; continue; }
    if (ch === sep) { ligne.push(champ); champ = ''; continue; }
    if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; ligne.push(champ); champ = ''; if (ligne.some((x) => x.trim())) lignes.push(ligne); ligne = []; if (lignes.length > LIGNES_MAX) break; continue; }
    champ += ch;
  }
  ligne.push(champ); if (ligne.some((x) => x.trim())) lignes.push(ligne);
  if (!lignes.length) return { entetes: [], lignes: [] };
  const entetes = lignes[0].map(normCle);
  return { entetes, lignes: lignes.slice(1, LIGNES_MAX + 1).map((l) => Object.fromEntries(entetes.map((h, k) => [h, l[k] == null ? '' : String(l[k]).trim()]))) };
}
const colonne = (entetes, sorte) => COLONNES[sorte].find((c) => entetes.includes(c)) || '';

// ── LA LECTURE (texte collé, CSV, JSON) ⇒ { forme, messages, prix, pasRelies, rythme, refus } ────────────────────────────
// `messages` : [texte] ; `prix` : [{ ligne, item, min, titre }] ; `pasRelies` : [{ ligne, raison, titre }] ;
// `rythme` : { champ: valeur brute } ; `refus` : [{ quoi, raison }] (ce qui n'a pas pu être lu, dit).
export function lireImport(texte, { nom = '' } = {}) {
  const out = { forme: 'vide', messages: [], prix: [], pasRelies: [], rythme: {}, refus: [] };
  const t = String(texte == null ? '' : texte);
  if (!t.trim()) return out;
  if (t.length > TAILLE_MAX) { out.forme = 'trop'; out.refus.push({ quoi: 'fichier', raison: 'trop-grand' }); return out; }
  const tt = t.trim();
  if (/\.json$/i.test(nom) || /^[[{]/.test(tt)) {
    let j; try { j = JSON.parse(tt); } catch (_) { j = undefined; }
    if (j !== undefined) { out.forme = 'json'; lireJson(j, out); return fin(out); }
    if (/\.json$/i.test(nom)) { out.forme = 'json'; out.refus.push({ quoi: 'fichier', raison: 'json-illisible' }); return out; }
  }
  const premiere = normCle(tt.split(/\r?\n/)[0]);
  const csv = /\.(csv|tsv|txt)$/i.test(nom) || /[;,\t]/.test(tt.split(/\r?\n/)[0]);
  if (csv) {
    const c = lireCsv(tt);
    const connues = Object.values(COLONNES).flat();
    if (c.entetes.some((h) => connues.includes(h))) { out.forme = 'csv'; lireLignes(c.lignes, c.entetes, out, 2); return fin(out); }
    if (/\.csv$/i.test(nom)) { out.forme = 'csv'; out.refus.push({ quoi: 'fichier', raison: 'colonnes-inconnues', detail: c.entetes.slice(0, 8).join(', ') }); return out; }
  }
  void premiere;
  // Un texte collé : ses messages types, séparés par une ligne vide ou « --- ».
  out.forme = 'texte';
  for (const m of tt.split(/\r?\n\s*(?:-{3,}|={3,}|\*{3,})?\s*\r?\n/)) { const x = m.trim(); if (x) out.messages.push(x); }
  return fin(out);
}
function lireLignes(lignes, entetes, out, debut) {
  const cId = colonne(entetes, 'id'), cLien = colonne(entetes, 'lien'), cMin = colonne(entetes, 'min'), cMsg = colonne(entetes, 'message'),
    cTitre = colonne(entetes, 'titre'), cReg = colonne(entetes, 'reglage'), cVal = colonne(entetes, 'valeur');
  lignes.forEach((l, k) => {
    const ligne = k + debut;
    const titre = cTitre ? String(l[cTitre] || '').slice(0, 120) : '';
    if (cMsg && String(l[cMsg] || '').trim()) out.messages.push(String(l[cMsg]).trim());
    if (cReg && cVal && String(l[cReg] || '').trim()) poserRythme(out, l[cReg], l[cVal]);
    for (const [champ, noms] of Object.entries(RYTHME)) { const c = noms.find((n) => entetes.includes(n)); if (c && String(l[c] || '').trim() !== '') poserRythme(out, champ, l[c], true); }
    if (!cMin) return;
    const brut = l[cMin];
    if (brut == null || String(brut).trim() === '') return;
    const min = montant(brut);
    const item = identifiant(cId ? l[cId] : '', cLien ? l[cLien] : '');
    if (!item) { out.pasRelies.push({ ligne, raison: 'sans-identifiant', titre }); return; }
    if (!(Number.isFinite(min) && min > 0)) { out.pasRelies.push({ ligne, raison: 'montant', titre, item }); return; }
    out.prix.push({ ligne, item, min, titre });
  });
}
function poserRythme(out, cle, valeur, dejaChamp = false) {
  const k = dejaChamp ? cle : Object.keys(RYTHME).find((c) => RYTHME[c].includes(normCle(cle)) || normCle(c) === normCle(cle));
  if (!k) { out.refus.push({ quoi: 'reglage', raison: 'inconnu', detail: String(cle).slice(0, 40) }); return; }
  out.rythme[k] = valeur;
}
function lireJson(j, out) {
  const tab = (x) => (Array.isArray(x) ? x : []);
  const objets = (l) => tab(l).filter((x) => x && typeof x === 'object' && !Array.isArray(x));
  const enLignes = (l) => { const o = objets(l); if (!o.length) return; const ent = [...new Set(o.flatMap((x) => Object.keys(x).map(normCle)))]; lireLignes(o.map((x) => Object.fromEntries(Object.entries(x).map(([a, b]) => [normCle(a), b == null ? '' : typeof b === 'object' ? '' : String(b)]))), ent, out, 1); };
  if (Array.isArray(j)) { if (j.every((x) => typeof x === 'string')) j.forEach((x) => x.trim() && out.messages.push(x.trim())); else enLignes(j); return; }
  if (!j || typeof j !== 'object') { out.refus.push({ quoi: 'fichier', raison: 'json-forme' }); return; }
  const prend = (noms) => { for (const [a, b] of Object.entries(j)) if (noms.includes(normCle(a))) return b; return undefined; };
  const msgs = prend(['messages', 'templates', 'modeles', 'messages_types', 'message_templates']);
  for (const m of tab(msgs)) { const x = typeof m === 'string' ? m : m && typeof m === 'object' ? (m.texte || m.text || m.message || m.content || '') : ''; if (String(x).trim()) out.messages.push(String(x).trim()); }
  const prix = prend(['prix', 'prices', 'prix_minimum', 'min_prices', 'annonces', 'items', 'listings', 'lignes', 'rows']);
  if (Array.isArray(prix)) enLignes(prix);
  else if (prix && typeof prix === 'object') enLignes(Object.entries(prix).map(([id, v]) => (v && typeof v === 'object' ? { item_id: id, ...v } : { item_id: id, prix_minimum: v })));
  const reg = prend(['reglages', 'settings', 'rythme', 'cadence', 'options', 'parametres']);
  if (reg && typeof reg === 'object' && !Array.isArray(reg)) for (const [a, b] of Object.entries(reg)) { if (b == null || typeof b === 'object') continue; const k = Object.keys(RYTHME).find((c) => RYTHME[c].includes(normCle(a)) || normCle(c) === normCle(a)); if (k) out.rythme[k] = b; else out.refus.push({ quoi: 'reglage', raison: 'inconnu', detail: String(a).slice(0, 40) }); }
  if (msgs === undefined && prix === undefined && reg === undefined) out.refus.push({ quoi: 'fichier', raison: 'json-forme' });
}
function fin(out) {
  // Les messages : sans doublon (espaces compris), dans l'ordre du fichier.
  const vus = new Set();
  out.messages = out.messages.filter((m) => { const k = m.replace(/\s+/g, ' ').trim(); if (!k || vus.has(k)) return false; vus.add(k); return true; });
  // Un identifiant présent deux fois : la DERNIÈRE ligne fait foi, l'autre est dite (jamais deux prix pour une annonce).
  const par = new Map();
  for (const p of out.prix) { if (par.has(p.item)) out.pasRelies.push({ ligne: par.get(p.item).ligne, raison: 'doublon', titre: par.get(p.item).titre, item: p.item }); par.set(p.item, p); }
  out.prix = [...par.values()];
  return out;
}

// ── UN MESSAGE : les variables traduites ; une variable inconnue ⇒ refusé (dit), jamais un trou envoyé ─────────────────
export function traduireMessage(texte) {
  const t = String(texte == null ? '' : texte).trim();
  if (!t) return { ok: false, raison: 'vide' };
  if (t.length > MESSAGE_MAX) return { ok: false, raison: 'long' };
  const inconnues = [];
  const out = t.replace(/\{\{?\s*([^{}]{1,30}?)\s*\}?\}|\[\s*([a-zA-Z_ éè]{2,20})\s*\]|%([a-zA-Z_]{2,20})%/g, (m, a, b, c) => {
    const k = normCle(a || b || c);
    if (VARIABLES[k]) return '{' + VARIABLES[k] + '}';
    if (b) return m;   // des crochets ordinaires restent du texte
    inconnues.push(a || c); return m;
  });
  if (inconnues.length) return { ok: false, raison: 'variable', inconnues };
  return { ok: true, texte: out };
}

// ── LE PLAN : ce qui sera écrit, ce qui ne l'est pas et pourquoi ────────────────────────────────────────────────────────
// ctx : {
//   annonces: Map(id ⇒ { prix, titre }) des annonces LUES de CE compte · null (pas lues : aucun prix écrit) ;
//   miniDe(id) ⇒ prix mini déjà posé (euros) | null ;
//   modeles: [texte] ses modèles actuels · null (pas lus : aucun message écrit) ;
//   cadence: { champ: valeur } sa cadence actuelle (`cadenceDe`) · null (pas lue : aucun rythme écrit) ;
//   choix: { prix: 'garder'|'remplacer', messages: 'ajouter'|'remplacer', rythme: 'garder'|'remplacer' } — défaut : rien n'écrase.
// }
// Rend { prix: { ecrire: [{ item, min, avant }], garder: [...], refus: [{ item, raison, ... }], passu },
//        messages: { ecrire: [texte] (la liste FINALE de ses modèles), ajoutes, refus: [{ texte, raison }], garder, passu },
//        rythme: { ecrire: { champ: valeur } | null, refus: [{ champ, raison, bornes }], plusVite, garder, passu },
//        pasRelies: [...], rien (true si rien à écrire) }.
export function planImport(lu, ctx = {}) {
  const choix = Object.assign({ prix: 'garder', messages: 'ajouter', rythme: 'garder' }, ctx.choix || {});
  const L = lu && typeof lu === 'object' ? lu : { messages: [], prix: [], pasRelies: [], rythme: {}, refus: [] };
  // Les prix : par IDENTIFIANT seulement.
  const prix = { ecrire: [], garder: [], refus: [], passu: false };
  if (L.prix.length && !(ctx.annonces instanceof Map)) prix.passu = true;
  else for (const p of L.prix) {
    const a = ctx.annonces.get(String(p.item));
    if (!a) { prix.refus.push({ item: p.item, min: p.min, titre: p.titre, ligne: p.ligne, raison: 'inconnue' }); continue; }
    if (Number(a.prix) > 0 && p.min > Number(a.prix)) { prix.refus.push({ item: p.item, min: p.min, titre: a.titre || p.titre, ligne: p.ligne, raison: 'au-dessus', prix: Number(a.prix) }); continue; }
    const avant = typeof ctx.miniDe === 'function' ? ctx.miniDe(String(p.item)) : null;
    const x = { item: p.item, min: p.min, avant: avant == null ? null : Number(avant), titre: a.titre || p.titre, ligne: p.ligne };
    if (x.avant != null && Math.round(x.avant * 100) === Math.round(p.min * 100)) continue;   // déjà ce prix : rien à faire
    if (x.avant != null && choix.prix !== 'remplacer') { prix.garder.push(x); continue; }
    prix.ecrire.push(x);
  }
  // Les messages : traduits, ajoutés à la suite (8 au plus) ; « remplacer » seulement sur SON choix.
  const messages = { ecrire: null, ajoutes: [], refus: [], garder: [], passu: false };
  if (L.messages.length && !Array.isArray(ctx.modeles)) messages.passu = true;
  else if (L.messages.length) {
    const avant = ctx.modeles.map((m) => String(m || '').trim()).filter(Boolean);
    const cle = (m) => m.replace(/\s+/g, ' ').trim();
    const deja = new Set(avant.map(cle));
    const base = choix.messages === 'remplacer' ? [] : avant.slice();
    if (choix.messages !== 'remplacer') messages.garder = avant.slice();
    for (const m of L.messages) {
      const tr = traduireMessage(m);
      if (!tr.ok) { messages.refus.push({ texte: m.slice(0, 200), raison: tr.raison, inconnues: tr.inconnues || [] }); continue; }
      if (choix.messages !== 'remplacer' && deja.has(cle(tr.texte))) continue;
      if (base.length >= MESSAGES_MAX) { messages.refus.push({ texte: tr.texte.slice(0, 200), raison: 'plein' }); continue; }
      base.push(tr.texte); messages.ajoutes.push(tr.texte); deja.add(cle(tr.texte));
    }
    messages.ecrire = messages.ajoutes.length ? base : null;
  }
  // Le rythme : dans les bornes, sinon refusé et dit ; ce qui diffère de SA cadence n'est posé que sur « remplacer ».
  const rythme = { ecrire: null, refus: [], plusVite: false, garder: [], passu: false };
  const champs = Object.keys(L.rythme || {});
  if (champs.length && !(ctx.cadence && typeof ctx.cadence === 'object')) rythme.passu = true;
  else if (champs.length) {
    const neuf = {};
    for (const k of champs) {
      const brut = String(L.rythme[k]).replace(',', '.').trim();
      const v = /^\d{1,5}$/.test(brut) ? Number(brut) : NaN;
      const b = BORNES[k];
      if (!b || !Number.isInteger(v)) { rythme.refus.push({ champ: k, raison: 'illisible', valeur: String(L.rythme[k]).slice(0, 20) }); continue; }
      if (v < b[0] || v > b[1]) { rythme.refus.push({ champ: k, raison: 'bornes', valeur: v, bornes: b }); continue; }
      if (ctx.cadence[k] === v) continue;
      neuf[k] = v;
    }
    const pm = neuf.pauseMin != null ? neuf.pauseMin : ctx.cadence.pauseMin, px = neuf.pauseMax != null ? neuf.pauseMax : ctx.cadence.pauseMax;
    if ((neuf.pauseMin != null || neuf.pauseMax != null) && !(px > pm)) { rythme.refus.push({ champ: 'pause', raison: 'plage' }); delete neuf.pauseMin; delete neuf.pauseMax; }
    if (Object.keys(neuf).length) {
      if (choix.rythme === 'remplacer') {
        rythme.ecrire = neuf;
        rythme.plusVite = (neuf.favorisHeure || 0) > DEFAUTS.favorisHeure || (neuf.actionsHeure || 0) > DEFAUTS.actionsHeure || (neuf.pauseMin != null && neuf.pauseMin < DEFAUTS.pauseMin) || (neuf.parJour != null && neuf.parJour > 200) || (neuf.repubJour != null && neuf.repubJour > DEFAUTS.repubJour);
      } else rythme.garder = Object.keys(neuf);
    }
  }
  const pasRelies = (L.pasRelies || []).slice();
  const rien = !prix.ecrire.length && !messages.ecrire && !rythme.ecrire;
  return { prix, messages, rythme, pasRelies, refusLecture: (L.refus || []).slice(), rien, choix };
}
