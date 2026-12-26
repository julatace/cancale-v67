// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE CODE ENTIER SUR L'ÉTIQUETTE » (21 déc., scanner-colis) — src/etiquettesScan.js `etiquettePorte`.
//  Règle (§5, « jamais un contient ») : un code scanné qui n'est pas un n° de suivi connu est cherché dans le TEXTE des
//  étiquettes de SES ventes ; il doit y être ENTIER (bordé par un signe qui n'est ni lettre ni chiffre, ou le bord), en un
//  morceau ou en morceaux voisins (le texte en clair est souvent imprimé par groupes). Jamais le milieu d'un n° plus long.
//
//  Les étiquettes sont des PDF GÉNÉRÉS (pdf-lib) aux formes d'AUJOURD'HUI des bancs scan-bordereau-vente et scanner-lecture
//  (Mondial Relay : trois fois le grand code « lettre + 19 chiffres » imprimé par groupes, le Code 128 de 26 chiffres en un
//  morceau, « Mondial Relay » ; Chronopost : le S10 ; Vinted Go : « VGS… »), lues par le VRAI lecteur de texte
//  (api/_lib/texte-pdf.js, celui de l'app). Tous les n° sont INVENTÉS (dépôt public).
//  Exige :
//   E1 chaque code de ces formes (grand code groupé, 26 chiffres, S10, VGS) ⇒ trouvé sur SON étiquette ;
//   E2 le même code ⇒ PAS sur l'étiquette d'un sosie (un chiffre de différence) ;
//   E3 un bout d'un n° plus long (les chiffres 3 à 20 du 26 chiffres ; un morceau du grand code amputé) ⇒ PAS trouvé ;
//   E4 un code qui déborde sur le mot suivant (la fin du 26 chiffres + « MONDIAL ») ⇒ PAS trouvé.
//  MUTATION=contient (l'ancien `includes` sur le texte collé) ⇒ E3/E4 rouges.
//  Lancer : node scripts/audit-etiquette-entiere.cjs [MUTATION=contient]
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const imp = (p) => import(pathToFileURL(p).href);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + d : '')); };

const cleS10 = (h) => { const P = [8, 6, 4, 2, 3, 5, 9, 7]; let t = 0; for (let i = 0; i < 8; i++) t += Number(h[i]) * P[i]; const c = 11 - (t % 11); return c === 10 ? 0 : c === 11 ? 5 : c; };
const s10 = (h, pre = 'XW', suf = 'TS') => pre + h + cleS10(h) + suf;
const GRAND = (k) => 'H' + String(100000 + k) + String(20000000 + k * 7) + '02' + String(700 + k);
const groupes = (g) => `${g[0]} ${g.slice(1, 7)} ${g.slice(7, 15)} ${g.slice(15, 17)} ${g.slice(17)}`;
const MR = (k) => String(46000000 + k * 13);
const LONG = (k) => '55' + MR(k) + '0' + String(k).padStart(2, '0') + '9' + '000000123456';

(async () => {
  const PDF = require(path.join(RACINE, 'node_modules', 'pdf-lib'));
  const { texteDuPdf } = await imp(path.join(RACINE, 'api', '_lib', 'texte-pdf.js'));
  const ES = await imp(path.join(RACINE, 'src', 'etiquettesScan.js'));
  const normaliser = ES.normaliserCode;
  const porte = process.env.MUTATION === 'contient'
    ? (t, c) => { const x = normaliser(c); return x.length >= ES.CODE_MIN && normaliser(t).includes(x); }
    : ES.etiquettePorte;
  if (process.env.MUTATION) console.log('MUTATION=' + process.env.MUTATION);

  const etiquette = async (lignes) => {
    const doc = await PDF.PDFDocument.create(); const page = doc.addPage([425, 283]);
    const f = await doc.embedFont(PDF.StandardFonts.Helvetica);
    lignes.forEach((t, i) => page.drawText(t, { x: 20, y: 250 - i * 22, size: 11, font: f }));
    page.drawText('Adresse de livraison inventée, 35990 Cancale', { x: 20, y: 40, size: 9, font: f });
    const t = await texteDuPdf(new Uint8Array(await doc.save()));
    return typeof t === 'string' ? t : (t && t.texte) || '';
  };
  // Aujourd'hui (bancs scan-bordereau-vente, scanner-lecture) : le Mondial Relay de la vente k, Chronopost, Vinted Go.
  const S10_C = s10('30303031'), S10_SOSIE = s10('30303032'), VGS = 'VGS4712345678901';
  const T = {
    mr23: await etiquette([groupes(GRAND(23)), groupes(GRAND(23)), groupes(GRAND(23)), LONG(23), 'Mondial Relay']),
    mr24: await etiquette([groupes(GRAND(24)), groupes(GRAND(24)), groupes(GRAND(24)), LONG(24), 'Mondial Relay']),
    // Le 26 chiffres collé au mot suivant sur la MÊME ligne (« …123456 Mondial ») : l'espace le borde.
    mrLigne: await etiquette([LONG(23) + ' Mondial Relay']),
    chrono: await etiquette(['Chronopost', S10_C]),
    chronoSosie: await etiquette(['Chronopost', S10_SOSIE]),
    vinted: await etiquette(['Vinted Go', VGS]),
  };
  dit(Object.values(T).every((t) => t.length > 20), 'le lecteur de l’app lit le texte des étiquettes inventées', JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.length]))));

  // E1 — chaque forme d'aujourd'hui, trouvée sur SON étiquette.
  dit(porte(T.mr23, GRAND(23)), 'E1 Mondial Relay : le grand code (imprimé par groupes) ⇒ son étiquette');
  dit(porte(T.mr23, LONG(23)), 'E1 Mondial Relay : le Code 128 de 26 chiffres ⇒ son étiquette');
  dit(porte(T.mrLigne, LONG(23)), 'E1 Mondial Relay : le 26 chiffres suivi de « Mondial Relay » sur la même ligne ⇒ son étiquette');
  dit(porte(T.chrono, S10_C), 'E1 Chronopost : le S10 ⇒ son étiquette');
  dit(porte(T.vinted, VGS), 'E1 Vinted Go : « VGS… » ⇒ son étiquette');
  dit(porte('H 100452 2000 0161 02 723', 'H10045220000161027' + '23'), 'E1 un code imprimé en morceaux plus fins ⇒ trouvé');

  // E2 — jamais l'étiquette d'un sosie.
  dit(!porte(T.mr24, GRAND(23)) && !porte(T.mr24, LONG(23)), 'E2 Mondial Relay : le code de la vente 23 ⇒ PAS l’étiquette de la 24');
  dit(!porte(T.chronoSosie, S10_C), 'E2 Chronopost : PAS l’étiquette du sosie (un chiffre de différence)');

  // E3 — un bout d'un n° plus long n'est jamais trouvé.
  dit(!porte(T.mr23, LONG(23).slice(2, 20)), 'E3 les chiffres 3 à 20 du 26 chiffres ⇒ PAS trouvés (milieu d’un n°)', LONG(23).slice(2, 20));
  dit(!porte(T.mr23, LONG(23).slice(0, -1)), 'E3 le 26 chiffres sans son dernier chiffre ⇒ PAS trouvé');
  dit(!porte(T.mr23, GRAND(23).slice(2)), 'E3 le grand code sans sa lettre ni son 1er chiffre ⇒ PAS trouvé (début de morceau manquant)');
  dit(!porte(T.mr23, GRAND(23).slice(0, -1)), 'E3 le grand code sans son dernier chiffre ⇒ PAS trouvé (fin de morceau manquante)');

  // E4 — un code qui déborde sur le mot suivant.
  dit(!porte(T.mrLigne, LONG(23).slice(6) + 'MONDIAL'), 'E4 la fin du 26 chiffres + « MONDIAL » ⇒ PAS trouvé');
  dit(!porte(T.chrono, 'CHRONOPOST' + S10_C.slice(0, 4)), 'E4 « CHRONOPOST » + le début du S10 ⇒ PAS trouvé');

  console.log(`\n${ko ? '❌' : '✅'} audit-etiquette-entiere : ${ok} conformes, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
