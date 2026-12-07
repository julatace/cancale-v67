// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : LE BORDEREAU eBAY DANS L'APP (4 déc., chantier F3 `bordereau-ebay`, ext. 5.538 `etiquetteebay`)
//         node scripts/audit-etiquette-ebay-app.cjs
//  EXÉCUTE src/etiquetteEbay.js et src/lotSelection.js (rien n'est lu à la lettre) :
//    E1  les deux sources par le SEUL n° de commande ; l'e-mail gagne, DANS LES DEUX ORDRES de lecture ;
//    E2  une ligne sans PDF, un n° mal formé côté extension, une autre famille : écartés ; lecture ratée ⇒ null ;
//    E3  la ligne du lot porte `etiquetteId` (l'impression « Imprimer N » lit LA ligne qui porte le PDF) ;
//    E4  le bouton : extension « ok » seulement, jamais si l'étiquette est déjà là, jamais pour un n° mal formé ;
//    E5  le geste : `etiquetteEbay` pour CE n° (et son domaine), « deja » ⇒ relu sans attendre, « fait » ⇒ relu,
//        « echec » ⇒ la raison de l'extension dite (code ⇒ texte traduit), muette ⇒ rien relu, n° mal formé ⇒ rien envoyé ;
//    E6  §2.8 : la requête ne vise que la lecture d'étiquettes existantes (projection sans PDF, aucun achat).
//  (Hors de l'app, `tr()` rend la CLÉ : le texte se juge par sa clé, jamais par un libellé.)
//  Les mutations (`--mutations`) réaffaiblissent chaque règle dans une copie : chacune doit rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('OK  ' + m); } else { ko++; console.log('KO  ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return c; };

async function juger(racine) {
  const E = await import('file://' + path.join(racine, 'src/etiquetteEbay.js') + '?t=' + Math.random());
  const L = await import('file://' + path.join(racine, 'src/lotSelection.js') + '?t=' + Math.random());
  const A = '12-34567-89001', C = '12-34567-89003';
  const lignes = [
    { id: 'ebay_label_' + A, pdf: 'true' },
    { id: 'email_bordebay_' + C, pdf: 'true', suivi: 'XY123', transporteur: 'MONDIAL_RELAY' },
    { id: 'ebay_label_' + C, pdf: 'true' },
    { id: 'ebay_label_12-34567-89009', pdf: null },
    { id: 'ebay_label_Nike-Air', pdf: 'true' },
    { id: 'email_bordretour_123', pdf: 'true' },
  ];
  const r1 = E.etiquettesEbayDesLignes(lignes), r2 = E.etiquettesEbayDesLignes([...lignes].reverse());
  for (const [r, sens] of [[r1, 'à l’endroit'], [r2, 'à l’envers']]) {
    dit(r && r[A] && r[A].id === 'ebay_label_' + A && r[A].source === 'extension', `E1 (${sens}) A : la ligne de l’extension`, r);
    dit(r && r[C] && r[C].id === 'email_bordebay_' + C && r[C].suivi === 'XY123', `E1 (${sens}) C : l’e-mail gagne sur l’extension`, r && r[C]);
    dit(r && Object.keys(r).sort().join() === [A, C].sort().join(), `E2 (${sens}) sans PDF, n° mal formé, autre famille : écartés`, r && Object.keys(r));
  }
  dit(E.etiquettesEbayDesLignes(null) === null && E.etiquettesEbayDesLignes(undefined) === null, 'E2 lecture ratée ⇒ null (« pas su »), jamais {}');
  const ll = L.ligneLotAutre({ __autre: 'eb', key: 'e:p:' + A, x: { orderId: A }, etiquette: true, etiquetteId: 'ebay_label_' + A }, 0);
  dit(ll && ll.etiquetteId === 'ebay_label_' + A && ll.pdf === true && ll.cochable === true, 'E3 la ligne du lot porte etiquetteId (cochable, avec PDF)', ll);
  const P = E.peutRecupererEtiquetteEbay;
  dit(P({ sait: 'ok', orderId: A, aDeja: false }) === true, 'E4 extension à jour, pas d’étiquette ⇒ bouton');
  dit(P({ sait: 'ok', orderId: A, aDeja: true }) === false, 'E4 étiquette déjà là ⇒ pas de bouton');
  dit(P({ sait: 'retard', orderId: A, aDeja: false }) === false && P({ sait: 'absente', orderId: A, aDeja: false }) === false, 'E4 extension absente ou en retard ⇒ pas de bouton');
  dit(P({ sait: 'ok', orderId: 'E-1', aDeja: false }) === false, 'E4 n° de commande mal formé ⇒ pas de bouton');
  // E5 le geste
  const jouer = async (reponse, fin, orderId = A) => {
    const env = [], dits = []; let relu = 0, attendu = null;
    const r = await E.recupererEtiquetteEbay({ orderId, domaine: 'www.ebay.co.uk',
      envoyer: async (m) => { env.push(m); return typeof reponse === 'function' ? reponse(m) : reponse; },
      attendreFin: async (j) => { attendu = j; return fin; }, relire: () => { relu++; }, dire: (t) => dits.push(t) });
    return { r, env, dits, relu, attendu };
  };
  let j = await jouer({ accepte: true, jobId: 'etiqebay:' + A, etape: 'file' }, { etape: 'fait' });
  dit(j.env.length === 1 && j.env[0].cmd === 'etiquetteEbay' && j.env[0].orderId === A && j.env[0].domaine === 'www.ebay.co.uk', 'E5 la commande part pour CE n° et SON domaine, une fois', j.env);
  dit(j.r.etat === 'fait' && j.relu === 1 && j.attendu === 'etiqebay:' + A, 'E5 « fait » ⇒ relu une fois (le travail de CE n° attendu)', j);
  j = await jouer({ accepte: true, jobId: 'x', etape: 'deja' }, null);
  dit(j.r.etat === 'deja' && j.relu === 1 && j.attendu === null, 'E5 « déjà rangée » ⇒ relu sans attendre', j);
  j = await jouer({ accepte: true, jobId: 'x', etape: 'file' }, { etape: 'echec', code: 'achat', raison: 'brut' });
  dit(j.r.etat === 'echec' && j.relu === 0 && /eb9\.r\.achat|achète jamais/.test(j.dits[j.dits.length - 1]), 'E5 échec « achat » ⇒ la garde d’achat dite (§2.8), rien relu', j.dits);
  j = await jouer({ accepte: false, code: 'plafond', raison: 'brut' }, null);
  dit(j.r.etat === 'refus' && j.relu === 0 && j.attendu === null && /eb9\.r\.plafond|6 bordereaux/.test(j.dits[0]), 'E5 refus ⇒ sa raison, rien attendu ni relu', j.dits);
  j = await jouer(null, null);
  dit(j.r.etat === 'muette' && j.relu === 0, 'E5 extension muette ⇒ dit, rien relu', j);
  j = await jouer({ accepte: true, jobId: 'x', etape: 'file' }, null);
  dit(j.r.etat === 'delai' && j.relu === 0, 'E5 pas de fin à temps ⇒ « réessaie », rien relu', j);
  j = await jouer({ accepte: true }, null, 'E-1');
  dit(j.env.length === 0 && j.r.etat === 'refus', 'E5 n° mal formé ⇒ rien n’est envoyé', j);
  // E6
  const q = E.REQUETE_ETIQUETTES_EBAY;
  dit(/email_bordebay_/.test(q) && /ebay_label_/.test(q) && /pdf:meta->>_pdf/.test(q) && !/pdfB64|select=data\b|[,=]data(?:[,&]|$)/.test(q), 'E6 la liste se lit projetée : deux familles, `meta->>_pdf`, jamais le PDF (§4.4)', q);
}

const MUTATIONS = [
  ['src/etiquetteEbay.js', "if (out[k] && out[k].source === 'email') continue;", ''],
  ['src/etiquetteEbay.js', "if (!ORDRE_EBAY.test(k)) continue;", ''],
  ['src/etiquetteEbay.js', "if (!Array.isArray(lignes)) return null;", 'if (!Array.isArray(lignes)) return {};'],
  ['src/etiquetteEbay.js', "return sait === 'ok' && !aDeja &&", "return sait !== 'absente' &&"],
  ['src/etiquetteEbay.js', "if (r.etape === 'deja') { try { await relire(); } catch (_) {}", "if (r.etape === 'deja') {"],
  ['src/etiquetteEbay.js', "orderId: String(orderId), domaine", "orderId: String(orderId).slice(0, 5), domaine"],
  ['src/lotSelection.js', "etiquetteId: String(x.etiquetteId || ''),", ''],
];

(async () => {
  await juger(RACINE);
  if (process.argv.includes('--mutations')) {
    for (const [f, a, b] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-etq-'));
      fs.mkdirSync(path.join(d, 'src'), { recursive: true }); fs.mkdirSync(path.join(d, 'api'), { recursive: true });
      fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true }); fs.cpSync(path.join(RACINE, 'api'), path.join(d, 'api'), { recursive: true });
      fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
      const p = path.join(d, f), s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { dit(false, `M mutation introuvable : ${a}`); continue; }
      fs.writeFileSync(p, s.replace(a, b));
      const avant = ko, okAvant = ok;
      const log = console.log; console.log = () => {};
      try { await juger(d); } catch (_) { ko++; }
      console.log = log;
      const rouges = ko - avant; ok = okAvant; ko = avant;
      dit(rouges > 0, `M mutation « ${a.slice(0, 50)} » ⇒ ROUGE — ${rouges} contrôle(s) rouge(s)`);
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-etiquette-ebay-app : ${ok}/${ok + ko} verts`);
  process.exit(ko ? 1 : 0);
})();
