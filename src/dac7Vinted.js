// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « DÉCLARÉ PAR VINTED » — ce que Vinted dit avoir transmis aux impôts (DAC7), lu dans SA page (4 déc., ext. 5.543.0)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « je pense aux montants dac7 pour vinted par exemple qui sont transmis dans les paramètres ».
// Vinted montre dans Paramètres la déclaration DAC7 (nombre de ventes et montant transmis). Quand SA page reçoit la
// réponse de cet écran, l'extension en range une CAPTURE BORNÉE dans `harvest_{compte}_dac7` (`dac7Borne`, background.js) :
// les clés, les nombres et montants, les dates de période — jamais un texte (nom, adresse, n° fiscal, IBAN, e-mail…).
//
// ⚠️ LA FORME DE LA RÉPONSE DE VINTED N'A JAMAIS ÉTÉ MESURÉE (aucune source publique, recherche du 4 déc.). On n'invente
//    rien : ce lecteur ne rend un chiffre que s'il trouve, sans ambiguïté, pour une ANNÉE, UN nombre de ventes ET UN
//    montant en euros. Il est écrit sur la forme PUBLIQUE de la déclaration DAC7 (schéma DPI de l'OCDE repris par la
//    directive (UE) 2021/514 : `ReportingPeriod`, `RelevantActivities.SaleOfGoods.NumberOfActivities.NumbQ1…Q4`,
//    `Consideration.ConsQ1…Q4`), ses variantes en snake_case, et les formes plates usuelles (`year`, `number_of_sales`,
//    `total_amount: { amount, currency_code }`). Toute autre forme ⇒ « pas su » (jamais 0) : la capture brute reste en
//    base, le mode mesure donnera la vraie forme, et ce lecteur s'y alignera.
//
// Trois états, partout : `enCours` (on lit) · `pasSu` (rien de lu, ou forme pas reconnue, ou pas cette année) · `lu`.
// Règle PURE (aucune lecture) : Comptabilite.jsx lit les lignes et rend.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const FILTRE_DAC7 = 'id=like.harvest_*_dac7';
export const SELECT_DAC7 = 'id,d:data';
const LIGNE = /^harvest_(\d{1,20})_dac7$/;

const snake = (k) => String(k == null ? '' : k).replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]+/g, '_').toLowerCase();
const CLE_NOMBRE = /^(?:number_?of_?(?:activities|sales|transactions|items(?:_sold)?|orders|relevant_activities)|(?:activities|sales|transactions|orders|items_sold)_?(?:count|number|total)|total_?(?:sales|transactions|activities)_?count|nb_?ventes|nombre_?(?:de_?)?ventes)$/;
const CLE_MONTANT = /^(?:consideration|total_?consideration|gross_?(?:amount|revenue|sales)|(?:total_)?sales_?amount|total_?amount|total_?revenue|revenue|montant(?:_total)?)$/;
const CLE_ANNEE = /^(?:year|reporting_?year|reporting_?period|period|fiscal_?year|tax_?year|annee)$/;
const CLE_DEVISE = /^(?:currency|currency_?code|curr_?code|devise)$/;
const QUART = /(?:^|_)q([1-4])$/;

const anneeDe = (v) => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 2000 && v <= 2100) return v;
  const m = /^(20\d{2})(?:$|-\d{2})/.exec(String(v == null ? '' : v));
  return m ? Number(m[1]) : null;
};
const nombreDe = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && /^-?\d{1,9}(?:[.,]\d{1,2})?$/.test(v.trim())) return Number(v.trim().replace(',', '.'));
  return null;
};
const quartiers = (o, lire) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const ks = Object.keys(o).filter((k) => QUART.test(snake(k)));
  if (!ks.length) return null;
  let s = 0;
  for (const k of ks) { const x = lire(o[k]); if (x == null) return null; s += x; }
  return s;
};
const entier = (v) => { const n = nombreDe(v); if (n != null) return Number.isInteger(n) && n >= 0 ? n : null; return quartiers(v, (x) => { const m = nombreDe(x); return m != null && Number.isInteger(m) && m >= 0 ? m : null; }); };
const deviseDe = (o) => { if (!o || typeof o !== 'object') return null; for (const k of Object.keys(o)) if (CLE_DEVISE.test(snake(k)) && typeof o[k] === 'string') return o[k].toUpperCase(); return null; };
// Un montant en CENTIMES, ou null. Un montant dans une autre devise que l'euro ⇒ null (jamais converti).
const centimes = (v, deviseParent) => {
  const dev = deviseDe(v) || deviseParent;
  if (dev && dev !== 'EUR') return null;
  let n = nombreDe(v);
  if (n == null && v && typeof v === 'object' && !Array.isArray(v)) {
    if ('amount' in v) n = nombreDe(v.amount);
    else n = quartiers(v, (x) => { const m = nombreDe(x != null && typeof x === 'object' && 'amount' in x ? x.amount : x); return m != null && m >= 0 ? m : null; });
  }
  return n != null && n >= 0 ? Math.round(n * 100) : null;
};

// La capture bornée ⇒ { parAnnee: { [annee]: { n, centimes } }, ambigu: [annees] }, ou null si rien n'est reconnu.
export function lireCaptureDac7(capture) {
  const cands = [];
  const marche = (o, anneeHaut, deviseHaut, prof) => {
    if (prof > 8 || o == null || typeof o !== 'object') return;
    if (Array.isArray(o)) { for (const e of o.slice(0, 40)) marche(e, anneeHaut, deviseHaut, prof + 1); return; }
    let annee = anneeHaut, n = null, c = null, nN = 0, nC = 0;
    const dev = deviseDe(o) || deviseHaut;
    for (const k of Object.keys(o)) if (CLE_ANNEE.test(snake(k))) { const a = anneeDe(o[k]); if (a) annee = a; }
    for (const k of Object.keys(o)) {
      const s = snake(k);
      if (CLE_NOMBRE.test(s)) { const x = entier(o[k]); if (x != null) { n = x; nN++; } }
      else if (CLE_MONTANT.test(s)) { const x = centimes(o[k], dev); if (x != null) { c = x; nC++; } }
    }
    // Une seule paire nombre + montant dans CET objet, et une année connue : un candidat. Deux nombres ou deux montants
    // côte à côte : on ne choisit pas.
    if (nN === 1 && nC === 1 && annee) cands.push({ annee, n, centimes: c });
    for (const k of Object.keys(o)) {
      const a = /^20\d{2}$/.test(k) ? Number(k) : null;   // une clé d'année : { "2025": { … } }
      marche(o[k], a || annee, dev, prof + 1);
    }
  };
  // L'année du DOCUMENT : dans le schéma DPI, `ReportingPeriod` est dans `MessageSpec`, à côté (pas au-dessus) des
  // ventes. Elle ne sert que si le document n'en porte qu'UNE ; plusieurs années différentes ⇒ chaque bloc doit dire la sienne.
  const annees = new Set();
  const voir = (o, prof) => { if (prof > 8 || !o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (CLE_ANNEE.test(snake(k))) { const a = anneeDe(o[k]); if (a) annees.add(a); } voir(o[k], prof + 1); } };
  try { voir(capture, 0); } catch (_) {}
  const anneeDoc = annees.size === 1 ? [...annees][0] : null;
  try { marche(capture, anneeDoc, null, 0); } catch (_) { return null; }
  if (!cands.length) return null;
  const parAnnee = {}, ambigu = new Set();
  for (const x of cands) {
    const y = String(x.annee), avant = parAnnee[y];
    if (avant && (avant.n !== x.n || avant.centimes !== x.centimes)) ambigu.add(y);
    else parAnnee[y] = { n: x.n, centimes: x.centimes };
  }
  for (const y of ambigu) delete parAnnee[y];
  return { parAnnee, ambigu: [...ambigu] };
}

// Les lignes projetées (`SELECT_DAC7`) ⇒ { [uid]: { luLe, parAnnee } }. `null` en entrée (lecture ratée) ⇒ null.
export function declarationsDac7(rows) {
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    const m = LIGNE.exec(String((r && r.id) || ''));
    const d = r && r.d;
    if (!m || !d || typeof d !== 'object' || d.type !== 'dac7') continue;
    const luLe = Date.parse(d.capturedAt || '');
    const caps = d.captures && typeof d.captures === 'object' ? Object.values(d.captures) : [];
    const parAnnee = {};
    const ambigu = new Set();
    for (const c of caps) {
      const L = c && lireCaptureDac7(c.capture);
      if (!L) continue;
      for (const y of L.ambigu) ambigu.add(y);
      for (const [y, v] of Object.entries(L.parAnnee)) {
        if (parAnnee[y] && (parAnnee[y].n !== v.n || parAnnee[y].centimes !== v.centimes)) ambigu.add(y);
        else parAnnee[y] = v;
      }
    }
    for (const y of ambigu) delete parAnnee[y];
    out[m[1]] = { luLe: Number.isFinite(luLe) ? luLe : null, parAnnee };
  }
  return out;
}

// L'état d'UN compte pour UNE année : { etat: 'enCours' } · { etat: 'pasSu' } · { etat: 'lu', n, centimes, luLe }.
export function etatDeclareDac7(decl, uid, annee) {
  if (decl === undefined) return { etat: 'enCours' };
  const c = decl && decl[String(uid)];
  const v = c && c.parAnnee && c.parAnnee[String(annee)];
  if (!v) return { etat: 'pasSu' };
  return { etat: 'lu', n: v.n, centimes: v.centimes, luLe: c.luLe };
}

// L'écart entre ce que Vinted déclare et ce que VRM compte (partie SÛRE du registre). null si l'un des deux n'est pas lu
// ou s'il n'y a pas d'écart.
export function ecartDac7(declare, compte) {
  if (!declare || declare.etat !== 'lu' || !compte || compte.etat !== 'lu') return null;
  const n = declare.n - (Number(compte.n) || 0), c = declare.centimes - Math.round(Number(compte.cts) || 0);
  return n === 0 && c === 0 ? null : { n, centimes: c };
}
