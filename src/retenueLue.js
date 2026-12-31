// ════════════════════════════════════════════════════════════════════════════
//  LA COTISATION RETENUE PAR LA PLATEFORME, LUE — JAMAIS DEVINÉE (31 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Dès le 1er janvier 2027, Vinted retient les cotisations sociales d'un vendeur Pro au moment où il libère le paiement. Son
// aide dit OÙ le montant se voit : la conversation de la commande, l'e-mail de fin de commande, et le total du mois dans le
// solde (vinted.fr/help/4/1682, lue par extrait). Le NOM du champ, lui, n'est pas connu : aucun n'est inventé ici. On cherche ce
// qui PARLE de cotisations sociales, et on ne garde qu'un montant SÛR : un seul montant, en euros, au plus 35 % du prix, et
// d'accord avec le taux quand il est écrit. Le moindre doute ⇒ null (« pas lu », la vente reste estimée).
// Le bloc <retenue-regle> est recopié tel quel dans vinted-sync-extension/background.js (scripts/recopier-retenue-extension.cjs) ;
// api/email-inbound.js importe ce module. Module PUR.
// Rend { c: centimes retenus, taux: % ou null } ou null.
// <retenue-regle>
const RET_DEBUT = '2027-01-01';
const RET_CLE = /social|cotis|urssaf|contribution/i;
const RET_CLE_BIS = /withh|retenu|precompt/i;
const RET_CLE_NON = /income|vat|tva|url|locale|currency|title|text|label|description/i;
const RET_TAUX = /rate|taux|percent/i;
const retNombre = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v == null ? '' : v).trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  return /^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : null;
};
// Le verdict : des montants (centimes) et des taux (%) trouvés, le prix de l'article (centimes) quand il est su.
function retJuger(montants, taux, prixC) {
  const M = [...new Set(montants.map((c) => Math.abs(c)))], T = [...new Set(taux)];
  if (M.length !== 1 || T.length > 1) return null;
  const c = M[0], t = T.length ? T[0] : null;
  if (c === 0 && t !== 0) return null;   // « rien retenu » sans taux écrit = aucun taux ce mois-là, pas « 0 % » : il doit peut-être déclarer lui-même
  if (!Number.isSafeInteger(c) || (t != null && !(t >= 0 && t <= 35))) return null;
  if (prixC != null) {
    if (!(prixC > 0) || c > prixC * 0.35) return null;
    if (t != null && Math.abs(c - (prixC * t) / 100) > 1.5) return null;
  } else if (t === 0 && c !== 0) return null;
  return { c, taux: t };
}
// Dans une réponse de Vinted (transaction, conversation) : les champs dont le NOM parle de cotisations.
function retenueDansJson(racine, prixC = null) {
  const montants = [], taux = []; let autreDevise = false, vus = 0;
  const marche = (v, chemin, prof) => {
    if (prof > 8 || v == null || vus > 6000) return;
    vus += 1;
    const dedans = RET_CLE.test(chemin) || (RET_CLE_BIS.test(chemin) && !/tax/i.test(chemin));
    if (Array.isArray(v)) { for (const x of v.slice(0, 60)) marche(x, chemin, prof + 1); return; }
    if (typeof v === 'object') {
      const d = dedans && v.amount != null && typeof v.amount !== 'object' ? v.currency_code || v.currency : null;
      if (d && String(d).toUpperCase() !== 'EUR') { autreDevise = true; return; }
      for (const k of Object.keys(v).slice(0, 120)) marche(v[k], chemin ? `${chemin}.${k}` : k, prof + 1);
      return;
    }
    if (!dedans || typeof v === 'boolean') return;
    const cle = chemin.split('.').pop();
    if (RET_CLE_NON.test(cle) || /(^|_)id$|_at$|status|state/i.test(cle)) return;
    const n = retNombre(v); if (n == null) return;
    if (RET_TAUX.test(cle)) taux.push(n); else if (/amount|montant|total|withh|retenu/i.test(cle)) montants.push(Math.round(n * 100));
  };
  marche(racine, '', 0);
  return autreDevise ? null : retJuger(montants, taux, prixC);
}
// Dans un texte (message système de la commande, e-mail de fin de commande) : la phrase qui parle de cotisations sociales.
function retenueDansTexte(texte, prixC = null) {
  const t = String(texte == null ? '' : texte).replace(/<[^>]*>/g, ' ').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/&euro;/g, '€').replace(/[ \t]+/g, ' ');
  const montants = [], taux = [], re = /cotisations? sociales?|social (?:security )?contributions?|urssaf/gi;
  let m, fin = -1;
  while ((m = re.exec(t))) {
    if (m.index < fin) continue;
    // De ce mot à la fin de la phrase (120 signes au plus), jamais ce qui est écrit AVANT : le prix de l'article est au-dessus.
    const bout = t.slice(m.index, m.index + 120).split(/\n\s*\n|[.!?](?=\s|$)/)[0];
    fin = m.index + bout.length;
    for (const x of bout.matchAll(/(\d{1,3}(?: \d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:€|EUR\b)|€\s*(\d+)(?:[.,](\d{1,2}))?/gi)) {
      const e = (x[1] || x[3]).replace(/ /g, ''), d = (x[2] || x[4] || '').padEnd(2, '0');
      montants.push(Number(e) * 100 + Number(d));
    }
    for (const x of bout.matchAll(/(\d{1,2}(?:[.,]\d{1,3})?)\s*%/g)) taux.push(Number(x[1].replace(',', '.')));
  }
  return retJuger(montants, taux, prixC);
}
// ── LA PAGE « COTISATIONS SOCIALES (URSSAF) » DU PORTE-MONNAIE (31 déc. 2026, montrée par Julien) : LA SOURCE DE VÉRITÉ ───────────────
// Un bloc par mois : le taux de prélèvement (trois décimales, propre au vendeur), le chiffre d'affaires, les cotisations ; ou « Aucun taux
// de prélèvement ». L'adresse et les noms des champs ne sont pas connus : on reconnaît la FORME. Rend { 'AAAA-MM': { t, ca, c } | { sans: true } }
// (t en %, ca et c en centimes), ou null. Un bloc qui se contredit (cotisations ≠ CA × taux) n'est pas gardé.
const RET_PAGE = /urssaf|cotisations? sociales?|social (?:security )?contributions?|(?:contribuciones|cotizaciones) sociales|contributi (?:sociali|previdenziali)|sozial(?:versicherungs)?beitr/i;
const RET_MOIS = [['janvier', 'january', 'enero', 'gennaio', 'januar'], ['fevrier', 'february', 'febrero', 'febbraio', 'februar'], ['mars', 'march', 'marzo', 'maerz', 'marz'], ['avril', 'april', 'abril', 'aprile'], ['mai', 'may', 'mayo', 'maggio'], ['juin', 'june', 'junio', 'giugno', 'juni'],
  ['juillet', 'july', 'julio', 'luglio', 'juli'], ['aout', 'august', 'agosto'], ['septembre', 'september', 'septiembre', 'settembre'], ['octobre', 'october', 'octubre', 'ottobre', 'oktober'], ['novembre', 'november', 'noviembre'], ['decembre', 'december', 'diciembre', 'dicembre', 'dezember']];
const RET_SANS = /aucun taux|no (?:withholding |deduction |contribution )?rate|sin (?:tipo|tasa|porcentaje)|ning[uú]n (?:tipo|porcentaje)|ningun[ao] tasa|nessun[ao]? (?:aliquota|tasso)|nessun['’]aliquota|kein(?:en?)? (?:\S+ )?(?:satz|\S*satz)/i;
function retBloc(t, ca, c) {
  if (!Number.isSafeInteger(ca) || !Number.isSafeInteger(c) || ca < 0 || c < 0 || !(t >= 0 && t <= 35)) return null;
  // Vinted arrondit vente par vente : un écart d'un centime par vente se voit, jamais un autre taux.
  return Math.abs(c - (ca * t) / 100) <= Math.max(3, ca * 0.002) ? { t, ca, c } : null;
}
function cotisationsDansJson(racine) {
  const out = {}; let vus = 0, doute = false;
  const feuilles = (o, pre, prof, L) => { for (const k of Object.keys(o).slice(0, 60)) { const v = o[k], ch = pre ? `${pre}.${k}` : k; if (v && typeof v === 'object' && !Array.isArray(v)) { if (v.amount != null && typeof v.amount !== 'object') L.push([ch, v.amount, v.currency_code || v.currency || 'EUR']); else if (prof < 3) feuilles(v, ch, prof + 1, L); } else if (!Array.isArray(v)) L.push([ch, v, null]); } return L; };
  const moisDe = (L) => { const y = L.find(([k, v]) => /(?:^|[._])year$|annee/i.test(k) && /^20\d\d$/.test(String(v))), m = L.find(([k, v]) => /(?:^|[._])month$|mois/i.test(k) && /^(?:0?[1-9]|1[0-2])$/.test(String(v))); if (y && m) return `${y[1]}-${String(m[1]).padStart(2, '0')}`;
    const s = L.find(([k, v]) => /month|period|date|mois|start/i.test(k) && /^20\d\d-(?:0[1-9]|1[0-2])(?:-|$)/.test(String(v))); return s ? String(s[1]).slice(0, 7) : ''; };
  const marche = (v, contexte, prof) => {
    if (prof > 8 || v == null || typeof v !== 'object' || vus > 4000) return; vus += 1;
    if (Array.isArray(v)) { for (const x of v.slice(0, 60)) marche(x, contexte, prof + 1); return; }
    const L = feuilles(v, '', 0, []), ym = moisDe(L), ici = contexte || L.some(([k]) => /social|cotis|urssaf|contribution/i.test(k));
    if (ym && ici) {
      const de = (re, non) => L.filter(([k]) => re.test(k) && !(non && non.test(k))), T = de(/rate|taux|percent/i), CA = de(/turnover|revenue|sales|chiffre|earning|income|base/i, /rate|taux|percent|count|number/i), C = de(/social|contribution|cotis|urssaf|withh|deduct/i, /rate|taux|percent|turnover|revenue|sales|chiffre|base|count|number|title|text|label|url|(?:^|_)id$/i);
      if (T.length === 1 && [...CA, ...C].every((x) => !x[2] || String(x[2]).toUpperCase() === 'EUR')) {
        const vide = (X) => X.every((x) => x[1] == null || x[1] === '' || retNombre(x[1]) === 0), t0 = T[0][1] == null || T[0][1] === '' ? null : retNombre(T[0][1]);
        const b = t0 == null && (T[0][1] == null || T[0][1] === '') && vide(CA) && vide(C) ? { sans: true } : t0 != null && CA.length === 1 && C.length === 1 && retNombre(CA[0][1]) != null && retNombre(C[0][1]) != null ? retBloc(t0 > 0 && t0 < 1 ? Math.round(t0 * 1e5) / 1e3 : t0, Math.round(retNombre(CA[0][1]) * 100), Math.round(retNombre(C[0][1]) * 100)) : null;
        if (b) { if (out[ym] && JSON.stringify(out[ym]) !== JSON.stringify(b)) doute = true; out[ym] = b; }
        return;
      }
    }
    for (const k of Object.keys(v).slice(0, 120)) marche(v[k], contexte || RET_CLE.test(k), prof + 1);
  };
  marche(racine, false, 0);
  return doute || !Object.keys(out).length ? null : out;
}
// La page elle-même (repli) : son texte, dans les cinq langues. Le titre doit parler de cotisations sociales.
function cotisationsDansTexte(texte) {
  const t = String(texte == null ? '' : texte).slice(0, 12000).replace(/[\u00a0\u202f\u2009]/g, ' '); if (!RET_PAGE.test(t)) return null;
  const plat = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const noms = RET_MOIS.map((l, i) => l.map((n) => [n, i + 1])).flat().sort((a, b) => b[0].length - a[0].length), re = new RegExp(`(?:^|[^a-z])(${noms.map((x) => x[0]).join('|')})(?: de| del)? (20\\d\\d)(?!\\d)`, 'g'), T = []; let m;
  while ((m = re.exec(plat))) T.push({ ym: `${m[2]}-${String(noms.find((x) => x[0] === m[1])[1]).padStart(2, '0')}`, a: m.index + m[0].length, d: m.index });
  const out = {};
  for (let i = 0; i < T.length; i++) {
    const b = plat.slice(T[i].a, i + 1 < T.length ? T[i + 1].d : T[i].a + 260), tx = [...b.matchAll(/(\d{1,2}(?:[.,]\d{1,3})?) ?%/g)].map((x) => Number(x[1].replace(',', '.'))), eu = [...b.matchAll(/(?:€ ?)?(\d{1,3}(?:[ .,]\d{3})*|\d+)[.,](\d{2})(?!\d)(?! ?%)/g)].map((x) => Number(x[1].replace(/\D/g, '')) * 100 + Number(x[2]));
    const x = tx.length === 1 && eu.length === 2 ? retBloc(tx[0], eu[0], eu[1]) : !tx.length && !eu.length && RET_SANS.test(b.slice(0, 90)) ? { sans: true } : null;
    if (!x) continue; if (out[T[i].ym]) return null; out[T[i].ym] = x;
  }
  return Object.keys(out).length ? out : null;
}
// </retenue-regle>
export { RET_DEBUT, retenueDansJson, retenueDansTexte, cotisationsDansJson, cotisationsDansTexte };
// Ce que l'app publie : { uid: { 'AAAA-MM': { t, ca, c } | { sans: true } } }, depuis `harvest_{uid}_releve_cotisations` (`cm`).
export function cotisationsDesReleves(releves) {
  const out = {};
  for (const R of (Array.isArray(releves) ? releves : [])) {
    const m = /^harvest_(\d+)_releve_cotisations$/.exec(String((R && R.id) || '')), M = R && R.cm && typeof R.cm === 'object' ? R.cm : null; if (!m || !M) continue;
    for (const [ym, x] of Object.entries(M)) { if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(ym) || !x) continue; const b = x.sans === true ? { sans: true } : retBloc(Number(x.t), Number(x.ca), Number(x.c)); if (b) (out[m[1]] || (out[m[1]] = {}))[ym] = b; }
  }
  return out;
}

// ── LES RETENUES LUES, PAR N° DE TRANSACTION ─────────────────────────────────────────────────────────────────────
// `lignes` : [{ tx, r: { c, taux }, src }] (conversation, transaction, e-mail, relevé). La même vente lue deux fois au même
// montant = une retenue ; deux montants différents ⇒ pas su (la vente reste estimée). Rend une Map tx → { c, taux, src }.
export function retenuesParTx(lignes) {
  const out = new Map(), doutes = new Set();
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    const tx = l && l.tx != null ? String(l.tx).trim() : '', r = l && l.r;
    if (!/^\d{1,20}$/.test(tx) || !r || typeof r !== 'object' || !Number.isSafeInteger(r.c) || r.c < 0) continue;
    const t = r.taux == null || r.taux === '' || !Number.isFinite(Number(r.taux)) ? null : Number(r.taux), q = out.get(tx);
    if (q && q.c !== r.c) { doutes.add(tx); continue; }
    if (!q) out.set(tx, { c: r.c, taux: t, src: l.src || '' }); else if (q.taux == null) q.taux = t;
  }
  for (const tx of doutes) out.delete(tx);
  return out;
}
// Le relevé du porte-monnaie : une ligne dont la NATURE parle de cotisations et qui porte le n° de la vente.
export function retenuesDuReleve(releves) {
  const out = [];
  for (const R of (Array.isArray(releves) ? releves : [])) for (const l of (R && Array.isArray(R.l) ? R.l : [])) {
    const r = l && l.tx != null ? retenueDeLigne(l) : null;
    if (r) out.push({ tx: l.tx, src: 'releve', r });
  }
  return out;
}
// Ce qu'une ligne du porte-monnaie dit avoir retenu : la ligne EST la cotisation (sa nature en parle, un débit), ou elle la porte (`ret`,
// lu par l'extension sur une ligne de vente ou de virement). { c, taux } ou null.
function retenueDeLigne(l) {
  if (!l || l.attente || (l.devise && l.devise !== 'EUR')) return null;
  if (RET_CLE.test(`${l.quoi || ''} ${l.type || ''}`)) return Number(l.montant) < 0 ? { c: Math.round(-Number(l.montant) * 100), taux: null } : null;
  const c = l.ret && l.ret.c;
  return Number.isSafeInteger(c) && c >= 0 ? { c, taux: l.ret.taux == null ? null : l.ret.taux } : null;
}
// CE QUE LE PORTE-MONNAIE A CRÉDITÉ, par n° de vente (dès 2027, en euros) : égal au prix entier ⇒ rien n'a été retenu sur cette vente, c'est LU.
export function creditsDuReleve(releves) {
  const out = new Map(), doutes = new Set();
  for (const R of (Array.isArray(releves) ? releves : [])) for (const l of (R && Array.isArray(R.l) ? R.l : [])) {
    if (!l || l.tx == null || l.attente || (l.devise && l.devise !== 'EUR') || !(Number(l.montant) > 0) || moisParis(l.date) < RET_DEBUT.slice(0, 7)) continue;
    const tx = String(l.tx), c = Math.round(Number(l.montant) * 100); if (out.has(tx) && out.get(tx) !== c) doutes.add(tx); out.set(tx, c);
  }
  for (const tx of doutes) out.delete(tx);
  return out;
}
// ── LA RETENUE GLOBALE (31 déc., Julien : « je pense que Vinted prend par virement reçu ») ───────────────────────────────────────
// Une cotisation prise sans nommer de vente (sur un virement, ou le total du mois) : gardée TELLE QUELLE, au mois de Paris où elle est
// PRISE, par compte ; jamais répartie entre des ventes. Le total du mois (`rt`) et la somme de ses lignes sont la même chose : le plus
// grand des deux, jamais les deux. La même ligne relue dans deux relevés ne compte qu'une fois. Rend { uid: { 'AAAA-MM': centimes } }.
const moisParis = (d) => { const s = String(d || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(0, 7); const t = Date.parse(s); return Number.isFinite(t) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)).slice(0, 7) : ''; };
export function retenuesGlobales(releves) {
  const out = {}, vus = new Set(), debut = RET_DEBUT.slice(0, 7);
  const poser = (uid, ym, f) => { if (ym < debut) return; const u = out[uid] || (out[uid] = {}); u[ym] = f(u[ym] || 0); };
  const L = (Array.isArray(releves) ? releves : []).map((R) => ({ R, m: /^harvest_(\d+)_releve_(\d{4}-\d{2})$/.exec(String((R && R.id) || '')) })).filter((x) => x.m);
  for (const { R, m } of L) for (const l of (Array.isArray(R.l) ? R.l : [])) {
    const r = l && l.tx == null ? retenueDeLigne(l) : null, ym = r && r.c > 0 ? moisParis(l.date) : '';
    if (!ym) continue;
    const k = `${m[1]}|${l.id != null ? l.id : `${l.date}|${l.montant}|${l.quoi || ''}|${l.ref || ''}`}`;
    if (vus.has(k)) continue; vus.add(k);
    poser(m[1], ym, (c) => c + r.c);
  }
  for (const { R, m } of L) if (Number.isSafeInteger(R.rt && R.rt.c) && R.rt.c > 0) poser(m[1], m[2], (c) => Math.max(c, R.rt.c));
  return out;
}
