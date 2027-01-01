// ══════════════════════════════════════════════════════════════════════════════
//  LA QUALITÉ DE SES ANNONCES (23 déc. 2026, ext. 5.782 — idées 4, 6, 7 validées par Julien : « vas-y fais tout »)
// ══════════════════════════════════════════════════════════════════════════════
// Module PUR (aucun DOM, aucune lecture, aucune écriture) : l'app (Annonces), le fond de l'extension (copie empaquetée
// par scripts/recopier-gardes-extension.cjs dans GARDES_APP, jamais réécrite à la main) et scripts/audit-ext-qualite.cjs
// exécutent les MÊMES fonctions (§5 « une seule règle par notion »).
//
// 4. LES ANNONCES QUI NE PLAISENT PAS — <annonces-froides-regle>
//    Une annonce EN LIGNE (l'appelant l'a jugée par <enligne-regle> ; jamais « à confirmer », jamais masquée) est signalée
//    quand, TOUT CELA LU :
//      · ses VUES lues sont au moins `FROIDE.VUES_MIN` (150) ;
//      · ses FAVORIS lus sont au plus `FROIDE.FAVORIS_MAX` (1) — soit moins d'un favori pour 150 vues ;
//      · elle est en ligne depuis au moins `FROIDE.AGE_MIN_J` (7) jours (date de mise en ligne lue).
//    MESURÉ (vraie base, lecture seule projetée, 23 déc.) : `view_count` et `favourite_count` sont des nombres sur les
//    1 319 annonces rangées ; Vinted renvoie parfois `view_count: 0` sur des annonces aimées (9 nov.) : ce 0 veut dire
//    « Vinted ne le dit plus », il ne compte jamais comme « peu de vues » (il est sous le seuil : rien n'est signalé).
//    Pas su (vues, favoris ou date absents / illisibles) ⇒ RIEN n'est signalé (compté dans `pasSu`, jamais deviné).
//    Le conseil est le même pour toutes : changer la 1re photo ou revoir le prix. AUCUN prix chiffré (le « prix conseillé »
//    refusé le 11 oct. tient) ; aucune carte récurrente (§2.10) : une liste dans Annonces et dans le panneau.
// 6. ARTICLE PUBLIÉ DEUX FOIS — `deuxFoisDuCompte`
//    La règle d'identité existante, telle quelle : `photosEnDouble` (src/photoEnDouble.js — la même PHOTO EXACTE par la
//    clé du fichier `photoKey`, ou la clé `photoK` posée sur SA fiche, §5 `entryKeyByPhoto` / `jumellesParPhoto`), sur les
//    annonces EN LIGNE d'UN compte. Jamais le titre, la marque, la taille, une ressemblance d'image.
//    ⚠️ Le MÊME N° sur deux annonces n'est PAS une preuve de la même paire : c'est « deux paires sous un même N° », le
//    bloc ROUGE qui existe déjà et que les doublons règlent seuls (CLAUDE.md §5, src/enLigneDeuxFois.js `numeroSeul`).
//    Le dire ici comme « publiée deux fois » ferait supprimer l'annonce d'une AUTRE paire : mieux vaut un blanc qu'un faux.
// 7. EXPORTER MES ANNONCES — `lignesExport`, `csvExport`, `zipStocke`
//    Une ligne par annonce (titre, description, prix, marque, taille, état, N°, plateforme, lien, dates, photos), un CSV
//    (séparateur « ; », BOM, pour Excel en français) et un JSON, dans un ZIP sans compression (les photos sont déjà en
//    JPEG). Ce qui manque est COMPTÉ (`photos_manquantes`, description « pas lue ») — jamais un champ inventé.
// ══════════════════════════════════════════════════════════════════════════════
import { jourParis } from '../dateParis.js';
import { sansFormule } from '../celluleCsv.js';
import { photosEnDouble, numerosEnExemplaires } from '../photoEnDouble.js';
import { clePhoto as clePhotoFichier } from '../visionneuse.js';

const arr = (a) => (Array.isArray(a) ? a : []);
const str = (v) => (v == null ? '' : String(v).trim());

// <annonces-froides-regle>
export const FROIDE = Object.freeze({ VUES_MIN: 150, FAVORIS_MAX: 1, AGE_MIN_J: 7 });
const JOUR_MS = 86400000;
// Un compteur lu : un entier ≥ 0, sinon null (« pas su ») — jamais un booléen ni un texte vide pris pour 0.
export const compteurLu = (v) => {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};
const msLu = (v) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };
// annonces : [{ id, vues, favoris, depuis (ms ou s), ...le reste rendu tel quel }] — EN LIGNE seulement (l'appelant l'a jugé).
// Rend { liste: [{ ...annonce, vues, favoris, jours, conseil: 'photo-prix' }] (les plus vues d'abord), jugees, pasSu }.
export function annoncesFroides(annonces, maintenant = Date.now(), seuils = FROIDE) {
  const liste = [];
  let jugees = 0, pasSu = 0;
  const vus = new Set();
  for (const a of arr(annonces)) {
    if (!a || a.id == null || vus.has(String(a.id))) continue;
    vus.add(String(a.id));
    const vues = compteurLu(a.vues), favoris = compteurLu(a.favoris), depuis = msLu(a.depuis);
    if (vues == null || favoris == null || depuis == null || depuis > maintenant) { pasSu++; continue; }
    jugees++;
    const jours = Math.floor((maintenant - depuis) / JOUR_MS);
    if (vues >= seuils.VUES_MIN && favoris <= seuils.FAVORIS_MAX && jours >= seuils.AGE_MIN_J) liste.push({ ...a, id: String(a.id), vues, favoris, jours, conseil: 'photo-prix' });
  }
  liste.sort((x, y) => y.vues - x.vues || x.favoris - y.favoris || x.id.localeCompare(y.id));
  return { liste, jugees, pasSu };
}
// </annonces-froides-regle>

// 6 — les annonces EN LIGNE d'UN compte publiées deux fois (même photo exacte). annonces : [{ id, photo, titre, prix, url,
// numero }] ; fiches : `vinted_annonce_numeros` ; bleam : `vinted_bleam` (stock auto ⇒ exemplaires voulus) ; refus :
// `vrm_photo_double_non` (« ce n'est pas un doublon », SON geste). Rend la sortie de `photosEnDouble` (groupes ≥ 2).
export function deuxFoisDuCompte({ annonces, uid, fiches = null, bleam = null, refus = null, cle } = {}) {
  const u = str(uid);
  const A = arr(annonces).filter((a) => a && a.id != null && (!a.compte || str(a.compte) === u)).map((a) => ({ ...a, compte: u }));
  return photosEnDouble({ annonces: A, fiches, clePhoto: clePhotoFichier, ...(cle ? { cle } : {}), exemplaires: numerosEnExemplaires(bleam, cle), refus });
}

// ── 7. L'EXPORT ─────────────────────────────────────────────────────────────────
export const COLONNES_EXPORT = ['plateforme', 'compte', 'id', 'numero', 'titre', 'description', 'prix', 'devise', 'marque', 'taille', 'etat', 'statut',
  'lien', 'mise_en_ligne', 'lu_le', 'photos', 'photos_fichiers', 'photos_manquantes'];
const prixLu = (p) => { const v = p && typeof p === 'object' ? p.amount : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return v != null && String(v).trim() !== '' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const devise = (p) => (p && typeof p === 'object' && /^[A-Z]{3}$/.test(String(p.currency_code || '')) ? String(p.currency_code) : (prixLu(p) != null ? 'EUR' : ''));
// Le jour à l'heure de Paris (une annonce mise en ligne à 0 h 30 n'est jamais datée la veille).
const iso = (ms) => (Number.isFinite(ms) ? jourParis(ms) : '');
const texte = (v, n = 5000) => (v == null ? '' : String(typeof v === 'object' ? (v.title || v.name || '') : v)).slice(0, n);
// Un nom de fichier sûr : « 0042_Nike_Air_Max_1.jpg » (N° ou identifiant, titre court, rang de la photo).
export const nomSur = (s, n = 40) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, n);
export function dossierAnnonce(a) { return 'photos/' + (nomSur(a.numero, 12) ? 'N' + nomSur(a.numero, 12) + '_' : '') + nomSur(a.id, 16) + (nomSur(a.titre, 30) ? '_' + nomSur(a.titre, 30) : ''); }
// annonces : ce que le fond connaît d'une annonce lue — { id, compte, numero, titre, description (null = pas lue), price,
// marque, taille, etat, statut, url, depuis (ms), lu (ms), photos: [url] }. Rend les lignes (une par annonce, ordre gardé)
// et, pour chacune, ses photos à récupérer [{ url, fichier }].
export function lignesExport(annonces, plateforme = 'vinted') {
  const out = [];
  for (const a of arr(annonces)) {
    if (!a || a.id == null) continue;
    const photos = [...new Set(arr(a.photos).map(str).filter((u) => /^https:\/\//.test(u)))].slice(0, 20);
    const dossier = dossierAnnonce({ id: a.id, numero: a.numero, titre: a.titre });
    // Le nombre de photos que Vinted DIT (`nPhotos` du dressing) : celles dont l'adresse n'est pas connue manquent aussi.
    const attendu = Math.max(photos.length, Math.min(20, compteurLu(a.nPhotos) || 0));
    out.push({
      ligne: { plateforme, compte: str(a.compte), id: str(a.id), numero: str(a.numero), titre: texte(a.titre, 200), description: a.description == null ? null : texte(a.description),
        prix: prixLu(a.price != null ? a.price : a.prix), devise: devise(a.price != null ? a.price : a.prix), marque: texte(a.marque, 80), taille: texte(a.taille, 60), etat: texte(a.etat, 60),
        statut: str(a.statut), lien: /^https:\/\//.test(str(a.url)) ? str(a.url) : '', mise_en_ligne: iso(msLu(a.depuis)), lu_le: iso(msLu(a.lu)), photos: attendu },
      photos: photos.map((url, i) => ({ url, fichier: `${dossier}/${String(i + 1).padStart(2, '0')}.jpg` })),
    });
  }
  return out;
}
// Les lignes FINALES (après la récupération des photos) : `faits` = Set des fichiers récupérés.
export function lignesFinales(prepa, faits) {
  const F = faits && typeof faits.has === 'function' ? faits : new Set();
  return arr(prepa).map((p) => {
    const ok = p.photos.filter((x) => F.has(x.fichier)).map((x) => x.fichier);
    return { ...p.ligne, photos_fichiers: ok.join(' | '), photos_manquantes: Math.max(0, (Number(p.ligne.photos) || 0) - ok.length) };
  });
}
// Ce qui manque, compté (dit à l'écran : « 3 photos pas récupérées · 2 descriptions pas lues »).
export function bilanExport(lignes) {
  const L = arr(lignes);
  return { annonces: L.length, photos: L.reduce((s, l) => s + (Number(l.photos) || 0) - (Number(l.photos_manquantes) || 0), 0),
    photosManquantes: L.reduce((s, l) => s + (Number(l.photos_manquantes) || 0), 0), sansDescription: L.filter((l) => l.description == null).length,
    sansPhoto: L.filter((l) => !(Number(l.photos) > 0)).length };
}
const cellule = (v) => { const s = sansFormule(v == null ? '' : String(v));   // (29 déc.) jamais une formule
  return /[";\n\r]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
// Le CSV : BOM, « ; », une ligne d'en-tête ; un champ pas lu est VIDE (jamais « 0 »).
export function csvExport(lignes) {
  return '\uFEFF' + [COLONNES_EXPORT.join(';'), ...arr(lignes).map((l) => COLONNES_EXPORT.map((c) => cellule(l[c] == null ? '' : typeof l[c] === 'number' ? String(l[c]).replace('.', ',') : l[c])).join(';'))].join('\r\n') + '\r\n';
}
// francais-differe: repli dit
// (23 déc., train ext 17) Le LISEZMOI dans la langue du vendeur : `t(cle, vars)` le traduit (l'extension passe `tFond`) ;
// sans `t`, ou une clé inconnue, le français ci-dessous est le repli.
export const LISEZMOI_EXPORT = (b, date, t) => {
  const dit = (cle, fr, vars) => { const v = typeof t === 'function' ? t(cle, vars) : null; const s = typeof v === 'string' && v && v !== cle ? v : fr; return vars ? s.replace(/\{(\w+)\}/g, (x, k) => (k in vars ? String(vars[k]) : x)) : s; };
  return [
  dit('ex_titre', 'VRM — export de mes annonces ({date})', { date }), '',
  dit('ex_csv', 'annonces.csv  : une ligne par annonce (Excel : séparateur « ; »).'),
  dit('ex_json', 'annonces.json : les mêmes lignes.'),
  dit('ex_photos', 'photos/       : un dossier par annonce.'), '',
  dit('ex_bilan', '{a} annonce(s), {p} photo(s) récupérée(s).', { a: b.annonces, p: b.photos }),
  b.photosManquantes ? dit('ex_manque', '{n} photo(s) pas récupérée(s) : colonne « photos_manquantes ».', { n: b.photosManquantes }) : dit('ex_toutes', 'Toutes les photos connues sont là.'),
  b.sansDescription ? dit('ex_sansdesc', '{n} description(s) pas encore lue(s) par l’extension : colonne « description » vide.', { n: b.sansDescription }) : '',
  ].filter((l, i, x) => l !== '' || (i > 0 && x[i - 1] !== '')).join('\r\n') + '\r\n';
};

// ── LE ZIP (sans compression, « stored ») : CRC-32, en-têtes locaux, répertoire central. UTF-8 (bit 11). ──
let _crc = null;
export function crc32(o) {
  if (!_crc) { _crc = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; _crc[n] = c >>> 0; } }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < o.length; i++) c = _crc[(c ^ o[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const utf8 = (s) => new TextEncoder().encode(String(s));
// fichiers : [{ nom, octets (Uint8Array | string) }]. Rend un Uint8Array.
export function zipStocke(fichiers, date = new Date()) {
  const d = date instanceof Date && !isNaN(date) ? date : new Date();
  const heure = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() >> 1) & 31);
  const jour = (((Math.max(1980, d.getFullYear()) - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  const parts = [], central = [];
  let pos = 0;
  for (const f of arr(fichiers)) {
    const nom = utf8(f.nom), data = typeof f.octets === 'string' ? utf8(f.octets) : (f.octets instanceof Uint8Array ? f.octets : new Uint8Array(f.octets || 0));
    const crc = crc32(data);
    const l = new DataView(new ArrayBuffer(30));
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true); l.setUint16(8, 0, true);
    l.setUint16(10, heure, true); l.setUint16(12, jour, true); l.setUint32(14, crc, true); l.setUint32(18, data.length, true); l.setUint32(22, data.length, true);
    l.setUint16(26, nom.length, true); l.setUint16(28, 0, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, heure, true); c.setUint16(14, jour, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nom.length, true); c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true); c.setUint32(42, pos, true);
    parts.push(new Uint8Array(l.buffer), nom, data); central.push(new Uint8Array(c.buffer), nom);
    pos += 30 + nom.length + data.length;
  }
  const tailleC = central.reduce((s, x) => s + x.length, 0);
  const n = arr(fichiers).length;
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, tailleC, true); e.setUint32(16, pos, true);
  const tout = [...parts, ...central, new Uint8Array(e.buffer)];
  const out = new Uint8Array(tout.reduce((s, x) => s + x.length, 0));
  let k = 0; for (const x of tout) { out.set(x, k); k += x.length; }
  return out;
}
// Les fichiers en PARTIES d'au plus `max` octets (un téléchargement du navigateur par partie) ; les fichiers communs
// (CSV, JSON, LISEZMOI) vont dans CHAQUE partie. Une photo plus grosse que `max` part seule.
export function decouperParties(photos, max = 28 * 1024 * 1024) {
  const out = []; let cur = [], t = 0;
  for (const p of arr(photos)) {
    const n = p && p.octets ? p.octets.length : 0;
    if (cur.length && t + n > max) { out.push(cur); cur = []; t = 0; }
    cur.push(p); t += n;
  }
  if (cur.length || !out.length) out.push(cur);
  return out;
}
