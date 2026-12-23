// ════════════════════════════════════════════════════════════════════════════
//  LE RELEVÉ BANCAIRE DÉPOSÉ PAR LE VENDEUR (28 nov., lot banque-factures)
// ════════════════════════════════════════════════════════════════════════════
// Julien (28 nov.) : « fais le reste » — l'import du relevé de sa banque, SANS
// aucun service payant ni connexion bancaire (§2.9) : il exporte un fichier depuis
// le site de sa banque (CSV, OFX, QIF, CAMT.053) et le dépose dans Argent →
// Factures. Le fichier est lu ICI, dans le navigateur ; rien ne part ailleurs que
// dans SA ligne `vrm_banque_releve` (lignes normalisées, sans le fichier).
//
// Module PUR (aucun DOM, aucun réseau) : `scripts/audit-banque-releve.cjs`
// l'exécute sur des relevés INVENTÉS (cinq banques, deux encodages, quatre
// séparateurs, doublons).
//
// ── LES RÈGLES ──────────────────────────────────────────────────────────────
// · « Rien lu » ne vaut pas « rien » : un fichier dont aucune colonne n'est
//   reconnue rend `ok:false` et la RAISON, jamais une liste vide qui dirait
//   « aucun mouvement ».
// · Une ligne qu'on ne sait pas lire (date ou montant illisible) est ÉCARTÉE et
//   comptée (`ignorees`), jamais devinée. Une ligne dans une autre devise est
//   écartée et dite, jamais convertie (§3 International).
// · Les montants sont des CENTIMES entiers signés (crédit > 0, débit < 0).
// · Doublons : un mouvement a pour identité date + montant + libellé normalisé
//   (+ le FITID de l'OFX ou la référence du CAMT quand la banque en donne une).
//   Deux mouvements IDENTIQUES dans le même fichier (deux cafés au même prix le
//   même jour) sont deux mouvements : la clé porte leur rang (#1, #2). Fusionner
//   deux relevés qui se chevauchent garde, pour chaque clé, le PLUS GRAND nombre
//   vu dans un fichier — jamais la somme (le chevauchement compterait double).
// · Le même fichier déposé deux fois est refusé par son empreinte.

export const CLE_BANQUE = 'vrm_banque_releve';
export const MAX_OCTETS_RELEVE = 5 * 1024 * 1024;
export const MAX_LIGNES = 20000;

// ── L'ENCODAGE ───────────────────────────────────────────────────────────────
// BOM d'abord ; sinon UTF-8 strict ; s'il échoue, Windows-1252 (l'export
// « Excel » des banques françaises : Crédit Agricole, La Banque Postale…).
export function decoderOctets(octets) {
  const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets || []);
  if (u[0] === 0xEF && u[1] === 0xBB && u[2] === 0xBF) return { texte: new TextDecoder('utf-8').decode(u.subarray(3)), encodage: 'utf-8' };
  if (u[0] === 0xFF && u[1] === 0xFE) return { texte: new TextDecoder('utf-16le').decode(u.subarray(2)), encodage: 'utf-16le' };
  if (u[0] === 0xFE && u[1] === 0xFF) return { texte: new TextDecoder('utf-16be').decode(u.subarray(2)), encodage: 'utf-16be' };
  try { return { texte: new TextDecoder('utf-8', { fatal: true }).decode(u), encodage: 'utf-8' }; } catch (_) { /* pas de l'UTF-8 */ }
  try { return { texte: new TextDecoder('windows-1252').decode(u), encodage: 'windows-1252' }; } catch (_) { /* décodeur absent */ }
  let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return { texte: s, encodage: 'latin1' };
}

// ── LES PETITES LECTURES ─────────────────────────────────────────────────────
const sansAccents = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export const normLibelle = (s) => sansAccents(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const pad = (n) => String(n).padStart(2, '0');
const jourValide = (a, m, j) => { const d = new Date(Date.UTC(a, m - 1, j)); return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j; };

// Une date de relevé ⇒ 'AAAA-MM-JJ', ou null. `ordre` : 'jm' (jour/mois, la France)
// ou 'mj' (QIF américain, décidé sur tout le fichier).
export function lireDate(brut, ordre = 'jm') {
  const s = String(brut == null ? '' : brut).trim().replace(/^"|"$/g, '');
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(s) || /^(\d{4})(\d{2})(\d{2})(?:\d{0,6}(?:\.\d+)?(?:\[.*\])?)?$/.exec(s);
  if (m) { const a = +m[1], mo = +m[2], j = +m[3]; return jourValide(a, mo, j) ? `${a}-${pad(mo)}-${pad(j)}` : null; }
  m = /^(\d{1,2})[/.\-' ](\d{1,2})[/.\-' ](\d{2}|\d{4})$/.exec(s.replace(/\s+/g, ' '));
  if (m) {
    let a = +m[3]; if (m[3].length === 2) a += 2000;
    const x = +m[1], y = +m[2];
    const [j, mo] = ordre === 'mj' ? [y, x] : [x, y];
    return jourValide(a, mo, j) ? `${a}-${pad(mo)}-${pad(j)}` : null;
  }
  return null;
}

// Un montant ⇒ centimes entiers signés, ou null. « 1 234,56 », « -12,30 € »,
// « 1.234,56 », « 12.30 », « +5 », « (12,30) », « 12,30- » (débit à droite).
export function lireMontant(brut) {
  let s = String(brut == null ? '' : brut).trim().replace(/^"|"$/g, '');
  if (!s) return null;
  s = s.replace(/[  \s]/g, '').replace(/(EUR|€)$/i, '').replace(/^(EUR|€)/i, '');
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (/^[+-]/.test(s)) { neg = s[0] === '-'; s = s.slice(1); }
  if (/-$/.test(s)) { neg = true; s = s.slice(0, -1); }
  if (/^[+-]/.test(s)) { neg = neg !== (s[0] === '-'); s = s.slice(1); }
  if (!/^[\d.,']+$/.test(s) || !/\d/.test(s)) return null;
  s = s.replace(/'/g, '');
  const iv = s.lastIndexOf(','), ip = s.lastIndexOf('.');
  let ent, dec = '';
  if (iv >= 0 && ip >= 0) {
    const sep = iv > ip ? ',' : '.'; const mil = sep === ',' ? '.' : ',';
    const [e, d] = s.split(sep); if (s.split(sep).length !== 2) return null;
    ent = e.split(mil).join(''); dec = d;
  } else if (iv >= 0 || ip >= 0) {
    const sep = iv >= 0 ? ',' : '.'; const parts = s.split(sep);
    if (parts.length === 2 && parts[1].length !== 3) { ent = parts[0]; dec = parts[1]; }
    else if (parts.length === 2 && sep === ',') { ent = parts[0]; dec = parts[1]; }   // « 12,345 » : jamais un millier en virgule seule
    else if (parts.every((p, i) => i === 0 ? p.length >= 1 && p.length <= 3 : p.length === 3)) ent = parts.join('');
    else return null;
  } else ent = s;
  if (!/^\d+$/.test(ent || '0') || !/^\d*$/.test(dec) || dec.length > 3) return null;
  if (dec.length === 3 && !/0$/.test(dec)) return null;            // trois décimales non nulles : pas un montant en euros
  const c = Number(ent || '0') * 100 + Number((dec + '00').slice(0, 2));
  if (!Number.isSafeInteger(c)) return null;
  return neg ? -c : c;
}

// ── LE CSV ───────────────────────────────────────────────────────────────────
const SEPARATEURS = [';', ',', '\t', '|'];
// Découpe un texte CSV en lignes de cases, guillemets compris (un libellé du
// Crédit Agricole court sur plusieurs lignes ENTRE guillemets).
export function decouperCsv(texte, sep) {
  const out = []; let ligne = []; let c = ''; let q = false;
  const t = String(texte || '');
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; }
      else c += ch;
    } else if (ch === '"' && c.trim() === '') { q = true; c = ''; }
    else if (ch === sep) { ligne.push(c); c = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; ligne.push(c); out.push(ligne); ligne = []; c = ''; }
    else c += ch;
  }
  if (c !== '' || ligne.length) { ligne.push(c); out.push(ligne); }
  return out.map((l) => l.map((x) => x.replace(/\s+/g, ' ').trim())).filter((l) => l.some((x) => x !== ''));
}
const compterHorsGuillemets = (ligne, sep) => { let n = 0, q = false; for (const ch of ligne) { if (ch === '"') q = !q; else if (!q && ch === sep) n++; } return n; };
export function detecterSeparateur(texte) {
  const lignes = String(texte || '').split(/\r?\n/).filter((l) => l.trim()).slice(0, 40);
  let best = ';', score = -1;
  for (const sep of SEPARATEURS) {
    const n = lignes.map((l) => compterHorsGuillemets(l, sep));
    const pos = n.filter((x) => x > 0);
    if (!pos.length) continue;
    // Le séparateur d'un tableau revient le MÊME nombre de fois sur ses lignes.
    const freq = new Map(); for (const x of pos) freq.set(x, (freq.get(x) || 0) + 1);
    const [mode, nb] = [...freq].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    const s = nb * 10 + mode;
    if (mode >= 1 && s > score) { score = s; best = sep; }
  }
  return best;
}

// Les noms de colonnes reconnus (sans accents, majuscules). L'ordre compte : le
// premier qui correspond gagne (date d'OPÉRATION avant date de valeur).
const COL = {
  date: [/^DATE (DE L )?OPERATION$/, /^DATE OP(E)?$/, /^DATEOP$/, /^DATE (DE )?COMPTABILISATION$/, /^DATE$/, /^COMPLETED DATE$/, /^BOOKING DATE$/, /^DATE OPERATION$/, /^DATE DE L ECRITURE$/, /^DATE TRANSACTION$/, /^TRANSACTION DATE$/, /^DATE VALEUR$/, /^DATE DE VALEUR$/, /^DATEVAL$/, /^VALUE DATE$/, /^STARTED DATE$/],
  libelle: [/^LIBELLE (DE L )?OPERATION$/, /^LIBELLE$/, /^LIBELLE SIMPLIFIE$/, /^LABEL$/, /^DESCRIPTION$/, /^DETAIL( DE L ECRITURE)?$/, /^INTITULE$/, /^NATURE DE L OPERATION$/, /^LIBELLE COURT$/, /^COUNTERPARTY NAME$/, /^MOTIF$/, /^REFERENCE$/],
  montant: [/^MONTANT( DE L OPERATION| OPERATION)?( EN)?( EURO?S?)?$/, /^MONTANT EUROS?$/, /^AMOUNT( EUR)?$/, /^MONTANT \( ?EUROS? ?\)$/, /^MONTANT EUR$/, /^MONTANT OPERATION EN EURO$/, /^VALEUR$/, /^SOMME$/],
  debit: [/^DEBIT( EUROS?)?$/, /^DEBIT EN EUROS?$/, /^MONTANT DEBIT$/, /^DEBITS?$/, /^SORTIE$/],
  credit: [/^CREDIT( EUROS?)?$/, /^CREDIT EN EUROS?$/, /^MONTANT CREDIT$/, /^CREDITS?$/, /^ENTREE$/],
  devise: [/^DEVISE$/, /^CURRENCY$/, /^MONNAIE$/],
  reference: [/^REFERENCE (DE L )?OPERATION$/, /^ID$/, /^TRANSACTION ID$/, /^NUMERO D OPERATION$/],
};
const normEntete = (s) => normLibelle(s).replace(/ EN$/, '');
function colonnesDe(entete) {
  const n = entete.map(normEntete);
  const out = {};
  for (const [cle, motifs] of Object.entries(COL)) {
    for (const m of motifs) { const i = n.findIndex((x, k) => m.test(x) && !Object.values(out).includes(k)); if (i >= 0) { out[cle] = i; break; } }
  }
  // Un second libellé (« Détail de l'écriture » de la Société Générale, « Libellé
  // opération » de BNP) complète le premier : on garde les deux.
  if (out.libelle != null) {
    const autres = n.map((x, k) => k).filter((k) => k !== out.libelle && k !== out.reference && COL.libelle.some((m) => m.test(n[k])));
    if (autres.length) out.libelle2 = autres[0];
  }
  return out;
}
const ENTETE_OK = (c) => c.date != null && (c.montant != null || c.debit != null || c.credit != null);

// Sans ligne d'en-tête (LCL exporte « date;montant;type;…;libellé ») : on
// reconnaît les colonnes par leur CONTENU — une colonne de dates, une colonne de
// montants, la colonne de texte la plus longue. Ambigu (deux colonnes de
// montants) ⇒ on ne devine pas.
function colonnesParContenu(rangs) {
  const n = Math.max(...rangs.map((r) => r.length));
  const echant = rangs.slice(0, 50);
  const part = (i, f) => echant.filter((r) => r[i] != null && r[i] !== '' && f(r[i])).length / echant.length;
  const dates = [], montants = [], textes = [];
  for (let i = 0; i < n; i++) {
    if (part(i, (x) => lireDate(x) != null) > 0.8) dates.push(i);
    else if (part(i, (x) => lireMontant(x) != null && /[.,]\d{2}$/.test(x.replace(/[\s€]/g, '').replace(/-$/, ''))) > 0.8) montants.push(i);
    else if (part(i, (x) => /[A-Za-z]{3}/.test(x)) > 0.5) textes.push(i);
  }
  if (!dates.length || montants.length !== 1 || !textes.length) return null;
  const long = (i) => echant.reduce((s, r) => s + String(r[i] || '').length, 0);
  textes.sort((a, b) => long(b) - long(a));
  return { date: dates[0], montant: montants[0], libelle: textes[0], sansEntete: true };
}

// La banque, d'après l'en-tête ou le préambule (pour le dire, jamais pour décider).
export function banqueProbable(texte) {
  const t = normLibelle(String(texte || '').slice(0, 3000));
  const B = [['BOURSORAMA', /\bDATEOP\b.*\bCATEGORYPARENT\b|\bBOURSORAMA\b|\bBOURSOBANK\b/], ['Crédit Agricole', /CREDIT AGRICOLE|\bDEBIT EUROS\b.*\bCREDIT EUROS\b/], ['BNP Paribas', /BNP|MONTANT OPERATION EN EURO/], ['Société Générale', /SOCIETE GENERALE|DETAIL DE L ECRITURE/], ['La Banque Postale', /BANQUE POSTALE|MONTANT EUROS\b/], ['LCL', /\bLCL\b|CREDIT LYONNAIS/], ['Caisse d’Épargne', /CAISSE D EPARGNE/], ['Crédit Mutuel / CIC', /CREDIT MUTUEL|\bCIC\b/], ['Revolut', /REVOLUT|COMPLETED DATE.*STARTED DATE|STARTED DATE.*COMPLETED DATE/], ['Qonto', /QONTO|COUNTERPARTY NAME/], ['Shine', /\bSHINE\b/], ['N26', /\bN26\b/]];
  for (const [nom, re] of B) if (re.test(t)) return nom;
  return '';
}

function lireCsv(texte) {
  const sep = detecterSeparateur(texte);
  const rangs = decouperCsv(texte, sep);
  if (!rangs.length) return { ok: false, raison: 'Le fichier est vide.' };
  let iEntete = -1, col = null;
  for (let i = 0; i < Math.min(rangs.length, 40); i++) { const c = colonnesDe(rangs[i]); if (ENTETE_OK(c)) { iEntete = i; col = c; break; } }
  let corps;
  if (col) corps = rangs.slice(iEntete + 1);
  else { col = colonnesParContenu(rangs); corps = rangs; }
  if (!col) return { ok: false, raison: "Je ne reconnais pas les colonnes de ce fichier (il me faut une date et un montant, ou un débit et un crédit).", separateur: sep };
  const lignes = [], ignorees = [];
  // Les dates d'abord : jour/mois sauf si tout le fichier dit mois/jour.
  corps.forEach((r, k) => {
    const n = (col.sansEntete ? 0 : iEntete + 1) + k + 1;
    const d = lireDate(r[col.date]);
    let c = null;
    if (col.montant != null && r[col.montant] != null && r[col.montant] !== '') c = lireMontant(r[col.montant]);
    else {
      const de = col.debit != null ? lireMontant(r[col.debit]) : null;
      const cr = col.credit != null ? lireMontant(r[col.credit]) : null;
      if (de != null && de !== 0 && cr != null && cr !== 0) c = null;          // les deux remplis : on ne choisit pas
      else if (de != null && de !== 0) c = -Math.abs(de);
      else if (cr != null && cr !== 0) c = Math.abs(cr);
      else if (de === 0 || cr === 0) c = 0;
    }
    const lib = [r[col.libelle], col.libelle2 != null ? r[col.libelle2] : ''].filter((x) => x && String(x).trim()).join(' · ');
    const dev = col.devise != null ? String(r[col.devise] || '').trim().toUpperCase() : '';
    if (!d && c == null) { if (r.filter((x) => x).length > 1) ignorees.push({ n, raison: 'ligne sans date ni montant (solde, total, titre)' }); return; }
    if (!d) { ignorees.push({ n, raison: 'date illisible' }); return; }
    if (c == null) { ignorees.push({ n, raison: 'montant illisible' }); return; }
    if (c === 0) { ignorees.push({ n, raison: 'montant nul' }); return; }
    if (dev && dev !== 'EUR' && dev !== '€' && dev !== 'EURO' && dev !== 'EUROS') { ignorees.push({ n, raison: `autre devise (${dev}) — jamais convertie` }); return; }
    lignes.push({ date: d, centimes: c, libelle: lib || '(sans libellé)', ref: col.reference != null ? String(r[col.reference] || '').trim() : '' });
  });
  return { ok: true, format: 'csv', separateur: sep, sansEntete: !!col.sansEntete, lignes, ignorees };
}

// ── OFX (SGML 1.x ou XML 2.x) ────────────────────────────────────────────────
const balise = (bloc, nom) => { const m = new RegExp(`<${nom}>([^<\\r\\n]*)`, 'i').exec(bloc); return m ? m[1].trim() : ''; };
const entites = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
function lireOfx(texte) {
  const devise = (balise(texte, 'CURDEF') || 'EUR').toUpperCase();
  const blocs = String(texte).split(/<STMTTRN>/i).slice(1).map((b) => b.split(/<\/STMTTRN>/i)[0]);
  if (!blocs.length) return { ok: false, raison: "Ce fichier OFX ne contient aucun mouvement (aucune balise STMTTRN)." };
  const lignes = [], ignorees = [];
  blocs.forEach((b, k) => {
    const d = lireDate(balise(b, 'DTPOSTED') || balise(b, 'DTUSER'));
    const c = lireMontant(balise(b, 'TRNAMT'));
    const dev = (balise(b, 'CURRENCY') ? balise(b.split(/<CURRENCY>/i)[1] || '', 'CURSYM') : '') || devise;
    const lib = [entites(balise(b, 'NAME')), entites(balise(b, 'MEMO'))].filter(Boolean).join(' · ');
    if (!d) { ignorees.push({ n: k + 1, raison: 'date illisible' }); return; }
    if (c == null) { ignorees.push({ n: k + 1, raison: 'montant illisible' }); return; }
    if (c === 0) { ignorees.push({ n: k + 1, raison: 'montant nul' }); return; }
    if (dev && dev !== 'EUR') { ignorees.push({ n: k + 1, raison: `autre devise (${dev}) — jamais convertie` }); return; }
    lignes.push({ date: d, centimes: c, libelle: lib || '(sans libellé)', ref: balise(b, 'FITID') });
  });
  return { ok: true, format: 'ofx', lignes, ignorees };
}

// ── QIF ──────────────────────────────────────────────────────────────────────
function lireQif(texte) {
  const blocs = String(texte).split(/\r?\n\^\s*(?:\r?\n|$)/).map((b) => b.split(/\r?\n/).filter((l) => l.trim()));
  // L'ordre jour/mois se décide sur TOUT le fichier : un « 13/02 » prouve jour/mois,
  // un « 02/13 » prouve mois/jour ; aucun des deux ⇒ jour/mois (la France), dit.
  let jm = false, mj = false;
  for (const b of blocs) for (const l of b) if (l[0] === 'D') { const m = /^D\s*(\d{1,2})[/.\-'](\d{1,2})/.exec(l); if (m) { if (+m[1] > 12) jm = true; if (+m[2] > 12) mj = true; } }
  if (jm && mj) return { ok: false, raison: 'Les dates de ce fichier QIF mélangent jour/mois et mois/jour : je ne devine pas.' };
  const ordre = mj ? 'mj' : 'jm';
  const lignes = [], ignorees = [];
  let k = 0;
  for (const b of blocs) {
    const champs = {}; for (const l of b) { if (/^!/.test(l)) continue; const c = l[0]; if (!(c in champs)) champs[c] = l.slice(1).trim(); }
    if (!Object.keys(champs).length) continue;
    k++;
    const d = lireDate(String(champs.D || '').replace(/'/g, '/'), ordre);
    const c = lireMontant(champs.T != null ? champs.T : champs.U);
    if (!d) { ignorees.push({ n: k, raison: 'date illisible' }); continue; }
    if (c == null) { ignorees.push({ n: k, raison: 'montant illisible' }); continue; }
    if (c === 0) { ignorees.push({ n: k, raison: 'montant nul' }); continue; }
    lignes.push({ date: d, centimes: c, libelle: [champs.P, champs.M].filter(Boolean).join(' · ') || '(sans libellé)', ref: champs.N || '' });
  }
  if (!k) return { ok: false, raison: 'Ce fichier QIF ne contient aucun mouvement.' };
  return { ok: true, format: 'qif', ordreDates: ordre, ordreDatesSuppose: !jm && !mj, lignes, ignorees };
}

// ── CAMT.053 (ISO 20022, relevé de fin de journée) ──────────────────────────
// Lecture simple : chaque <Ntry> — montant (<Amt Ccy>), sens (<CdtDbtInd>),
// date de comptabilisation (<BookgDt>), libellé (<Ustrd>, <AddtlNtryInf>, nom de
// la contrepartie). Une écriture « en attente » (<Sts>PDNG) est écartée.
const premier = (bloc, re) => { const m = re.exec(bloc); return m ? entites(m[1].trim()) : ''; };
function lireCamt(texte) {
  const t = String(texte);
  const blocs = t.split(/<(?:\w+:)?Ntry>/).slice(1).map((b) => b.split(/<\/(?:\w+:)?Ntry>/)[0]);
  if (!blocs.length) return { ok: false, raison: 'Ce relevé CAMT.053 ne contient aucune écriture (Ntry).' };
  const lignes = [], ignorees = [];
  blocs.forEach((b, k) => {
    const n = k + 1;
    const amt = /<(?:\w+:)?Amt\s+Ccy="([A-Z]{3})"\s*>([^<]+)</.exec(b);
    const sens = premier(b, /<(?:\w+:)?CdtDbtInd>([^<]+)</);
    const sts = premier(b, /<(?:\w+:)?Sts>(?:\s*<(?:\w+:)?Cd>)?([^<]+)</);
    const bk = /<(?:\w+:)?BookgDt>\s*<(?:\w+:)?(?:Dt|DtTm)>([^<]+)</.exec(b) || /<(?:\w+:)?ValDt>\s*<(?:\w+:)?(?:Dt|DtTm)>([^<]+)</.exec(b);
    const d = bk ? lireDate(bk[1].trim().slice(0, 10)) : null;
    if (sts && /PDNG/i.test(sts)) { ignorees.push({ n, raison: 'écriture en attente' }); return; }
    if (!amt) { ignorees.push({ n, raison: 'montant illisible' }); return; }
    if (amt[1] !== 'EUR') { ignorees.push({ n, raison: `autre devise (${amt[1]}) — jamais convertie` }); return; }
    const c0 = lireMontant(amt[2]);
    if (c0 == null || !/^(CRDT|DBIT)$/.test(sens)) { ignorees.push({ n, raison: 'montant ou sens illisible' }); return; }
    if (!d) { ignorees.push({ n, raison: 'date illisible' }); return; }
    if (c0 === 0) { ignorees.push({ n, raison: 'montant nul' }); return; }
    const c = sens === 'DBIT' ? -Math.abs(c0) : Math.abs(c0);
    const lib = [premier(b, sens === 'CRDT' ? /<(?:\w+:)?Dbtr>[\s\S]*?<(?:\w+:)?Nm>([^<]+)</ : /<(?:\w+:)?Cdtr>[\s\S]*?<(?:\w+:)?Nm>([^<]+)</), premier(b, /<(?:\w+:)?Ustrd>([^<]+)</), premier(b, /<(?:\w+:)?AddtlNtryInf>([^<]+)</)].filter(Boolean);
    const ref = premier(b, /<(?:\w+:)?AcctSvcrRef>([^<]+)</) || premier(b, /<(?:\w+:)?EndToEndId>([^<]+)</);
    lignes.push({ date: d, centimes: c, libelle: [...new Set(lib)].join(' · ') || '(sans libellé)', ref: ref === 'NOTPROVIDED' ? '' : ref });
  });
  return { ok: true, format: 'camt053', lignes, ignorees };
}

export function formatDe(texte, nom = '') {
  const t = String(texte || '').slice(0, 4000);
  if (/OFXHEADER|<OFX>/i.test(t) || /\.ofx$/i.test(nom)) return 'ofx';
  if (/^\s*!(Type|Account|Option)/im.test(t) || /\.qif$/i.test(nom)) return 'qif';
  if (/camt\.05[23]|<BkToCstmrStmt>/i.test(t)) return 'camt053';
  if (/^\s*<\?xml/.test(t)) return 'xml-inconnu';
  return 'csv';
}

// ── EMPREINTE ────────────────────────────────────────────────────────────────
// FNV-1a 64 bits (pur, synchrone) : suffit à reconnaître le MÊME fichier.
export function empreinte(octets) {
  const u = octets instanceof Uint8Array ? octets : new TextEncoder().encode(String(octets || ''));
  let h = 0xcbf29ce484222325n; const P = 0x100000001b3n; const M = 0xffffffffffffffffn;
  for (let i = 0; i < u.length; i++) { h ^= BigInt(u[i]); h = (h * P) & M; }
  return h.toString(16).padStart(16, '0');
}
const h32 = (s) => { let h = 0x811c9dc5; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };

// L'identité d'un mouvement : la clé (date|montant|libellé normalisé|réf) et son rang.
export const cleMouvement = (l) => `${l.date}|${l.centimes}|${normLibelle(l.libelle)}${l.ref ? '|' + normLibelle(l.ref) : ''}`;
export function avecIdentites(lignes) {
  const rangs = new Map();
  return lignes.map((l) => { const k = cleMouvement(l); const r = (rangs.get(k) || 0) + 1; rangs.set(k, r); return { ...l, id: `b${h32(k)}${r > 1 ? '_' + r : ''}`, cle: k, rang: r }; });
}

// ── LIRE UN FICHIER (l'aperçu) ──────────────────────────────────────────────
export function lireReleve(octets, nom = '') {
  const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets || []);
  if (!u.length) return { ok: false, raison: 'Le fichier est vide.' };
  if (u.length > MAX_OCTETS_RELEVE) return { ok: false, raison: 'Le fichier dépasse 5 Mo : exporte une période plus courte.' };
  if (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) return { ok: false, raison: "C'est un PDF : je ne lis pas les relevés en PDF. Sur le site de ta banque, choisis « Exporter » ou « Télécharger les opérations » au format CSV, OFX, QIF ou CAMT.053." };
  if (u[0] === 0x50 && u[1] === 0x4B) return { ok: false, raison: "C'est un fichier Excel (.xlsx) : exporte plutôt en CSV depuis ta banque (ou « Enregistrer sous… CSV »)." };
  const { texte, encodage } = decoderOctets(u);
  const format = formatDe(texte, nom);
  if (format === 'xml-inconnu') return { ok: false, raison: "Ce fichier XML n'est pas un relevé CAMT.053.", encodage };
  const r = format === 'ofx' ? lireOfx(texte) : format === 'qif' ? lireQif(texte) : format === 'camt053' ? lireCamt(texte) : lireCsv(texte);
  if (!r.ok) return { ...r, encodage, format };
  if (r.lignes.length > MAX_LIGNES) return { ok: false, raison: `Plus de ${MAX_LIGNES} mouvements : exporte une période plus courte.`, encodage, format };
  if (!r.lignes.length) return { ok: false, raison: r.ignorees.length ? `Aucun mouvement lisible (${r.ignorees.length} ligne${r.ignorees.length > 1 ? 's' : ''} écartée${r.ignorees.length > 1 ? 's' : ''}).` : 'Aucun mouvement dans ce fichier.', encodage, format, ignorees: r.ignorees };
  const lignes = avecIdentites(r.lignes).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const dates = lignes.map((l) => l.date);
  const credits = lignes.filter((l) => l.centimes > 0), debits = lignes.filter((l) => l.centimes < 0);
  return {
    ok: true, format: r.format, encodage, separateur: r.separateur || null, sansEntete: !!r.sansEntete,
    ordreDates: r.ordreDates || 'jm', ordreDatesSuppose: !!r.ordreDatesSuppose,
    banque: banqueProbable(texte), empreinte: empreinte(u), nom: String(nom || '').slice(0, 120),
    du: dates[0], au: dates[dates.length - 1],
    lignes, ignorees: r.ignorees || [],
    nCredits: credits.length, nDebits: debits.length,
    totalCredits: credits.reduce((s, l) => s + l.centimes, 0), totalDebits: debits.reduce((s, l) => s + l.centimes, 0),
  };
}

// ── RANGER (fusion pure, appliquée sur la ligne RELUE) ──────────────────────
// `actuel` = la donnée `vrm_banque_releve` relue à l'instant (null = pas de ligne) ;
// `lu` = la sortie de `lireReleve`. Rend { data, ajoutees, dejaLa } ou { refus }.
// Pour chaque clé : on garde le plus grand nombre de mouvements vus DANS UN
// fichier (`rang`), jamais la somme.
export function fusionnerReleve(actuel, lu, { maintenant = Date.now() } = {}) {
  if (!lu || !lu.ok) return { refus: 'illisible' };
  const base = actuel && typeof actuel === 'object' ? actuel : {};
  const releves = Array.isArray(base.releves) ? base.releves : [];
  const deja = releves.find((r) => r && r.empreinte === lu.empreinte);
  if (deja) return { refus: 'deja', le: deja.at, nom: deja.nom };
  const lignes = Array.isArray(base.lignes) ? base.lignes.slice() : [];
  const parId = new Map(lignes.map((l, i) => [l && l.id, i]));
  let ajoutees = 0, dejaLa = 0;
  for (const l of lu.lignes) {
    if (parId.has(l.id)) {
      dejaLa++;
      const i = parId.get(l.id); const x = lignes[i];
      lignes[i] = { ...x, rel: [...new Set([...(Array.isArray(x.rel) ? x.rel : []), lu.empreinte])] };
      continue;
    }
    parId.set(l.id, lignes.length); ajoutees++;
    lignes.push({ id: l.id, date: l.date, centimes: l.centimes, libelle: String(l.libelle).slice(0, 240), ...(l.ref ? { ref: String(l.ref).slice(0, 80) } : {}), rel: [lu.empreinte] });
  }
  lignes.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  const releve = { empreinte: lu.empreinte, nom: lu.nom, banque: lu.banque || '', format: lu.format, du: lu.du, au: lu.au, n: lu.lignes.length, ajoutees, at: new Date(maintenant).toISOString() };
  return { data: { v: 1, ...base, lignes, releves: [...releves, releve], liens: base.liens && typeof base.liens === 'object' ? base.liens : {} }, ajoutees, dejaLa };
}

// Retirer un relevé (son clic) : ses mouvements qu'AUCUN autre relevé n'a apportés
// partent, et leurs liens avec eux. Pur.
export function retirerReleve(actuel, emp) {
  const base = actuel && typeof actuel === 'object' ? actuel : null;
  if (!base || !Array.isArray(base.releves) || !base.releves.some((r) => r && r.empreinte === emp)) return undefined;
  const lignes = (base.lignes || []).filter(Boolean)
    .map((l) => ({ ...l, rel: (Array.isArray(l.rel) ? l.rel : []).filter((e) => e !== emp) }))
    .filter((l) => l.rel.length > 0);
  const gardes = new Set(lignes.map((l) => l.id));
  const liens = Object.fromEntries(Object.entries(base.liens || {}).filter(([id]) => gardes.has(id)));
  return { ...base, lignes, releves: base.releves.filter((r) => r && r.empreinte !== emp), liens };
}
