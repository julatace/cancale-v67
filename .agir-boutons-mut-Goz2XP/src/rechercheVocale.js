// ═══════════════════════════════════════════════════════════════════════════
// LA RECHERCHE PAR LA VOIX (3 novembre) — ce que le navigateur a reconnu → la
// requête de la barre de recherche.
// ═══════════════════════════════════════════════════════════════════════════
// La reconnaissance est celle du NAVIGATEUR (Web Speech API, `fr-FR`), gratuite,
// sans clé ni serveur à nous (§2.9) : le bouton (`MicDictee`) n'apparaît que si
// l'API existe. Ce module PUR ne fait que lire le texte reconnu :
//   « numéro 124 », « N 124 », « n° 124 », « le 124 », « cent vingt-quatre »
//     ⇒ « 124 » (la recherche par numéro, `lireNumeroCherche`, prend le relais) ;
//   « B 125 », « b cent vingt-cinq », « bé 125 » ⇒ « B125 » (l'archive, §5) ;
//   tout le reste ⇒ le texte tel quel (sans la ponctuation de fin), qui cherche
//   un modèle ou une marque.
// On ne DEVINE rien : un mot qui n'est pas un nombre laisse le texte libre.
// Exécuté par scripts/audit-recherche-vocale.cjs.
// (1er déc., recherche vocale parfaite) Les CINQ langues de VRM : la reconnaissance
// écoute dans la langue de l'app (Paramètres → Langue) ; « number one hundred
// twenty-four », « número ciento veinticuatro », « numero centoventiquattro »,
// « Nummer hundertvierundzwanzig » ⇒ « 124 » (`requeteDeLaVoix(texte, { langue })`,
// le lexique de CETTE langue seulement : « tres » n'est un nombre qu'en espagnol).
// Les mots de politesse et d'appel ne gênent plus : « Hey, cherche le numéro 124
// s'il te plaît » ⇒ « 124 ». Exécuté aussi par scripts/audit-voix-parfaite.cjs.

const sansAccents = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '');

const UNITES = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
  vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, septante: 70, huitante: 80, octante: 80, nonante: 90 };

// (1er déc.) Un N° dit CHIFFRE PAR CHIFFRE (« un deux quatre », « one two five ») : deux mots ou plus,
// chacun un chiffre de 0 à 9 ⇒ les chiffres mis bout à bout (124), jamais additionnés (7).
const chiffreParChiffre = (mots, valeur) => mots.length >= 2 && mots.every((m) => { const v = valeur(m); return Number.isInteger(v) && v >= 0 && v <= 9; });

// Des mots → un nombre entier, ou null si un mot n'en est pas un.
export const nombreEnMots = (mots) => {
  if (!Array.isArray(mots) || !mots.length) return null;
  if (chiffreParChiffre(mots, (m) => UNITES[m])) return Number(mots.map((m) => UNITES[m]).join(''));
  let total = 0, courant = 0, vu = false;
  for (let i = 0; i < mots.length; i++) {
    const m = mots[i];
    if (m === 'et') { if (!vu) return null; continue; }
    if ((m === 'vingt' || m === 'vingts') && i > 0 && mots[i - 1] === 'quatre') { courant += 80 - 4; vu = true; continue; }
    if (m in UNITES) { courant += UNITES[m]; vu = true; continue; }
    if (m === 'cent' || m === 'cents') { courant = (courant || 1) * 100; vu = true; continue; }
    if (m === 'mille') { total += (courant || 1) * 1000; courant = 0; vu = true; continue; }
    return null;
  }
  return vu ? total + courant : null;
};

// Le texte reconnu → { requete, numero } (`numero` : la requête est un N°).
// La langue de l'app (posée par App.jsx à chaque changement : Paramètres → Langue) — le défaut de `requeteDeLaVoix`.
export const VOIX_LANGUE = { l: 'fr' };
export const requeteDeLaVoix = (texte, { langue = VOIX_LANGUE.l } = {}) => {
  LANGUE = LEXIQUES[langue] ? langue : 'fr';
  const brut = sansPolitesse(String(texte == null ? '' : texte).trim().replace(/[.!?…,;:]+$/u, '').trim());
  if (!brut) return { requete: '', numero: false };
  let t = sansAccents(brut).toLowerCase().replace(/ß/g, 'ss').replace(/[°º#]/g, ' ').replace(/[.,]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  // Les mots d'appel : « numéro », « num », « n », « no », « le », « la », « paire », « article » (et leurs pareils des 4 autres langues).
  const APPEL = /^(?:le|la|l'|numero|num|n|no|nr|paire|article|carton|fiche|number|the|item|pair|box|el|articulo|ficha|par|caja|il|lo|articolo|scheda|paio|scatola|nummer|der|die|das|artikel|paar|karton)\s+/;
  let avant;
  do { avant = t; t = t.replace(APPEL, ''); } while (t !== avant);
  // « n124 » collé (le N° dit d'un souffle).
  t = t.replace(/^n(?=\d)/, '');
  // Une lettre de série devant : « b 125 », « b125 », « bé 125 ».
  let lettre = '';
  const mL = /^(?:([a-z])\s*(?=\d)|([a-z]|be|bee|bi)\s+(?=\S))/.exec(t);
  if (mL) {
    const l = mL[1] || (mL[2] && mL[2].length > 1 ? 'b' : mL[2]);
    const reste = t.slice(mL[0].length).trim();
    if (lireNombre(reste) != null) { lettre = l.toUpperCase(); t = reste; }
  }
  const n = lireNombre(t);
  if (n == null) return { requete: taillesEnChiffres(brut), numero: false };
  return { requete: lettre + String(n), numero: true };
};

// (11 nov., parler à la loupe) Une TAILLE dite en lettres dans un texte libre :
// « nike taille quarante-deux » ⇒ « nike taille 42 » ; « Nike rouge quarante-deux »
// ⇒ « Nike rouge 42 » (un nombre de 16 à 50 qui FINIT la phrase). Ailleurs, rien
// ne change (« deux nike », « douze paires noires » restent des mots) : on ne
// devine pas, on transcrit seulement ce qui est une taille.
// (1er déc.) Les mots de la taille et les nombres des 4 autres langues : « Samba size forty two »,
// « Samba Größe zweiundvierzig » ⇒ « … 42 » (le lexique de la langue de l'app, `LANGUE`).
const MOT_TAILLE = /^(?:taille|pointure|t|size|talla|taglia|misura|grosse|groesse|gr)$/;
const estMotNombre = (m) => m in UNITES || m === 'cent' || m === 'cents' || m === 'mille' || m === 'et';
const motLu = (m) => { const b = sansAccents(m).toLowerCase().replace(/ß/g, 'ss'); const parts = b.split('-').filter(Boolean); if (!parts.length) return null;
  if (LANGUE === 'fr') return parts.every(estMotNombre) ? parts : null;
  const out = []; for (const p of parts) { const x = morceauxNombre(p, LANGUE); if (!x) return null; out.push(...x); } return out; };
const estLiaison = (m) => m === 'et' || (LANGUE !== 'fr' && LEXIQUES[LANGUE].et.includes(m));
export const taillesEnChiffres = (texte) => {
  const mots = String(texte == null ? '' : texte).split(/\s+/).filter(Boolean);
  // Chaque mot : sa forme lue (sans accents, minuscules) ; « quarante-deux » ⇒ deux mots lus.
  const lus = mots.map(motLu);
  const sortie = [];
  for (let i = 0; i < mots.length;) {
    if (!lus[i] || estLiaison(lus[i][0])) { sortie.push(mots[i]); i++; continue; }
    let j = i, run = [];
    while (j < mots.length && lus[j]) { run = run.concat(lus[j]); j++; }
    while (run.length && estLiaison(run[run.length - 1])) { run.pop(); j--; }   // « … et » en fin : pas un nombre
    const n = nombreDit(run, LANGUE);
    const apresTaille = i > 0 && MOT_TAILLE.test(sansAccents(mots[i - 1]).toLowerCase().replace(/ß/g, 'ss'));
    const finit = j === mots.length && i > 0 && n != null && n >= 16 && n <= 50;
    if (n != null && (apresTaille || finit)) { sortie.push(String(n)); i = j; continue; }
    sortie.push(mots[i]); i++;
  }
  return sortie.join(' ');
};

// (11 nov., parler à la loupe) Un N° DIT ouvre directement SA fiche — seulement si
// l'identité est UNIQUE (`cleNum` : « 007 » = « 7 », « B125 » ≠ « 125 ») parmi TOUTES
// les fiches, et que cette fiche est d'un compte affiché (`okUid`, null = tous).
// Deux fiches au même N°, aucune, ou une d'un compte écarté ⇒ null : la loupe montre
// la liste des résultats. Mieux vaut un blanc qu'un faux (§5).
export const ficheDeLaVoix = (requete, fiches, cleNum, okUid = null) => {
  const k = requete ? cleNum(String(requete)) : '';
  if (!k) return null;
  const fs = Object.values(fiches || {}).filter((f) => f && f.numero != null && String(f.numero).trim() !== '' && cleNum(String(f.numero)) === k);
  if (fs.length !== 1) return null;
  const f = fs[0];
  if (okUid && f.accountId && !okUid.has(String(f.accountId))) return null;
  return String(f.numero);
};

// « 124 », « 1 24 » (chiffres séparés par la dictée), ou des mots.
function lireNombre(t) {
  const s = String(t || '').trim();
  if (!s) return null;
  if (/^\d+(?: \d+)*$/.test(s)) { const n = parseInt(s.replace(/ /g, ''), 10); return Number.isFinite(n) && n < 100000 ? n : null; }
  if (LANGUE !== 'fr') { const n = nombreDit(s.split(' '), LANGUE); return n != null && n < 100000 ? n : null; }
  return nombreEnMots(s.split(' '));
}

// ── (1er déc.) LES QUATRE AUTRES LANGUES ────────────────────────────────────
// Un lexique par langue (sans accents, « ß » ⇒ « ss ») : des UNITÉS qui s'ajoutent
// (« ciento » 100, « venti » 20, « vier » 4), un mot qui MULTIPLIE par cent
// (« hundred », « cientos », « cento », « hundert ») et par mille, et le mot de
// liaison (« and », « y », « e », « und »). L'italien, l'allemand et l'espagnol
// collent leurs nombres en un mot (« centoventiquattro », « hundertvierundzwanzig »,
// « veinticuatro ») : le mot est découpé en morceaux du lexique, TOUT le mot ou rien.
let LANGUE = 'fr';
const LEXIQUES = {
  fr: null,
  en: { u: { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
    sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }, cent: ['hundred'], mille: ['thousand'], et: ['and'], colle: false },
  es: { u: { cero: 0, uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
    dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veinti: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
    cien: 100, ciento: 100, quinientos: 500, setecientos: 700, novecientos: 900 }, cent: ['cientos'], mille: ['mil'], et: ['y'], colle: true },
  it: { u: { zero: 0, uno: 1, un: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14,
    quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19, venti: 20, vent: 20, trenta: 30, trent: 30, quaranta: 40, quarant: 40, cinquanta: 50, cinquant: 50,
    sessanta: 60, sessant: 60, settanta: 70, settant: 70, ottanta: 80, ottant: 80, novanta: 90, novant: 90 }, cent: ['cento'], mille: ['mille', 'mila'], et: ['e'], colle: true },
  de: { u: { null: 0, ein: 1, eins: 1, eine: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, dreizehn: 13, vierzehn: 14,
    funfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, dreissig: 30, vierzig: 40, funfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 },
    cent: ['hundert'], mille: ['tausend'], et: ['und'], colle: true },
};
export const LANGUES_VOIX = Object.keys(LEXIQUES);
const estMorceau = (L, m) => m in L.u || L.cent.includes(m) || L.mille.includes(m) || L.et.includes(m);
// Un mot ⇒ ses morceaux du lexique (« centoventiquattro » ⇒ cento·venti·quattro), ou null.
export const morceauxNombre = (mot, langue) => {
  const L = LEXIQUES[langue]; const m = String(mot || '');
  if (!L || !m) return null;
  if (estMorceau(L, m)) return [m];
  if (!L.colle || m.length > 40) return null;
  const memo = new Map();
  const de = (i) => {
    if (i === m.length) return [];
    if (memo.has(i)) return memo.get(i);
    let r = null;
    for (let j = m.length; j > i && !r; j--) { const p = m.slice(i, j); if (estMorceau(L, p)) { const suite = de(j); if (suite) r = [p, ...suite]; } }
    memo.set(i, r); return r;
  };
  return de(0);
};
// Des mots d'une langue ⇒ un nombre entier, ou null si un mot n'en est pas un.
export const nombreDit = (mots, langue = 'fr') => {
  if (langue === 'fr' || !LEXIQUES[langue]) return nombreEnMots(mots);
  const L = LEXIQUES[langue];
  const morceaux = [];
  for (const mot of mots || []) { const p = morceauxNombre(mot, langue); if (!p) return null; morceaux.push(...p); }
  if (!morceaux.length) return null;
  if (chiffreParChiffre(morceaux, (m) => L.u[m])) return Number(morceaux.map((m) => L.u[m]).join(''));
  let total = 0, courant = 0, vu = false;
  for (const m of morceaux) {
    if (L.et.includes(m)) { if (!vu) return null; continue; }
    if (m in L.u) { courant += L.u[m]; vu = true; continue; }
    if (L.cent.includes(m)) { courant = (courant || 1) * 100; vu = true; continue; }
    if (L.mille.includes(m)) { total += (courant || 1) * 1000; courant = 0; vu = true; continue; }
    return null;
  }
  if (L.et.includes(morceaux[morceaux.length - 1])) return null;
  return vu ? total + courant : null;
};

// (1er déc.) Ce qu'on dit AUTOUR de la recherche : « hey », « cherche », « montre-moi »
// au début ; « s'il te plaît », « merci », « please », « bitte » à la fin. Retiré
// seulement s'il reste quelque chose (dire « merci » seul cherche « merci »).
const DEBUT_POLI = /^(?:(?:hey|he|eh|ok|okay|euh|bon|alors|dis|salut|hola|ciao|hallo|hi|hello|vrm)[\s,]+)*(?:(?:cherche|recherche|trouve|montre|affiche|ouvre|search(?: for)?|find|show|look up|open|busca|buscar|muestra|muestrame|abre|cerca|trova|mostra|mostrami|apri|suche|such|zeig|zeige|finde|offne)(?:[\s-]+(?:moi|me|mir))?[\s,]+)?/;
const FIN_POLI = /(?:[\s,]+(?:s'il te plait|s'il vous plait|stp|svp|merci|please|thanks|thank you|por favor|gracias|per favore|grazie|bitte|danke))+$/;
export const sansPolitesse = (brut) => {
  const b = String(brut == null ? '' : brut).normalize('NFC');
  const n = sansAccents(b).toLowerCase().replace(/[’`´]/g, "'");
  if (n.length !== b.length) return b.trim();
  let de = 0, a = n.length;
  const d = DEBUT_POLI.exec(n); if (d && d[0].length < n.length) de = d[0].length;
  const f = FIN_POLI.exec(n.slice(de)); if (f && f.index > 0) a = de + f.index;
  const r = b.slice(de, a).replace(/^[\s,]+|[\s,.!?]+$/g, '').trim();
  return r || b.trim();
};

// (11 nov., saisie rapide) « VENDUES EN OCTOBRE », « mes ventes de septembre 2025 »,
// « ventes du mois de mars » ⇒ le MOIS (le plus récent passé ou en cours, sauf année
// dite) : l'écran Ventes s'ouvre sur cette période — la recherche universelle, elle,
// ne change pas. Rien d'autre n'est reconnu ici (un mois sans « vendu/ventes » reste
// du texte libre : « air max octobre » cherche un titre).
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const MOIS_AFFICHE = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const ventesDuMois = (texte, maintenant = Date.now()) => {
  const t = sansAccents(String(texte == null ? '' : texte)).toLowerCase().replace(/[’']/g, ' ').replace(/[.!?…,;:]+$/u, '').replace(/\s+/g, ' ').trim();
  const m = /^(?:(?:mes|les|toutes mes|toutes les)\s+)?(?:ventes|vente|vendues|vendue|vendus|vendu|ce que j ai vendu)\s+(?:(?:en|d|de|du|au|pour|du mois d|du mois de|au mois d|au mois de)\s+)?([a-z]+)(?:\s+(\d{4}))?$/.exec(t);
  if (!m) return null;
  const i = MOIS.indexOf(m[1]);
  if (i < 0) return null;
  const now = new Date(maintenant);
  let an = m[2] ? Number(m[2]) : now.getFullYear();
  if (!m[2] && i > now.getMonth()) an -= 1;            // « octobre » dit en mars : l'octobre passé
  if (an < 2000 || an > now.getFullYear() + 1) return null;
  const from = new Date(an, i, 1), to = new Date(an, i + 1, 0);
  return { ym: `${an}-${String(i + 1).padStart(2, '0')}`, from, to, label: `${MOIS_AFFICHE[i].charAt(0).toUpperCase()}${MOIS_AFFICHE[i].slice(1)} ${an}` };
};
