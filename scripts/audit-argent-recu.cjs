// AUDIT : « l'argent reçu », pas le « versement » (15 déc., lot dates-argent).
// Julien, 15 déc. : « Les dates de versement, ça ne veut absolument rien dire. Tu as la vente, donc la date
// à laquelle la vente a eu lieu : c'est la date de vente. La date de réception d'argent, c'est quand la vente
// est finalisée et que l'argent rentre dans le porte-monnaie. À partir de ça, tu ne fais plus rien : tu ne
// calcules pas l'argent transféré du porte-monnaie vers un compte bancaire […]. Tu prends en compte les
// ventes finalisées durant le mois en cours. »
//
// On exige :
//   T. aucun texte visible ne dit « versement » / « versé(e)(s) » (français) ni son mot dans les quatre
//      traductions (payout · versamento · Auszahlung · fecha de pago) — dictionnaires (src/i18n/langues) et
//      textes en dur des écrans d'argent, exports et e-mails (FICHIERS ci-dessous). Seule exception : le
//      terme fiscal « versement libératoire » (et ses traductions), qui est le nom d'une option de l'URSSAF ;
//   R. la règle de la recette (`ventesDeclarables`, App.jsx et sa recopie api/_lib/ventes-regle.js) ne lit
//      AUCUN champ de virement vers la banque (`_versementEbay`, `payout`, `virement`) ; EXÉCUTÉE : une
//      commande eBay virée vers la banque le mois d'après compte au mois de la COMMANDE ; une ligne `payout`
//      du relevé du porte-monnaie ne date aucune vente (src/versementReleve.js) ;
//   P. la phrase « Pourquoi ? » de Combien je déclare existe dans les 5 langues et est rendue.
//
// Usage :
//   node scripts/audit-argent-recu.cjs                       (le dépôt)
//   node scripts/audit-argent-recu.cjs --racine=<dossier>    (un autre arbre, p. ex. origin/main : doit rougir)
//   node scripts/audit-argent-recu.cjs --mutation=texte|regle|releve|pourquoi   (chacune doit rougir)
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=').slice(1).join('=') : ''; };
const RACINE = path.resolve(arg('racine') || path.join(__dirname, '..'));
const MUT = arg('mutation');

const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// Le mot interdit, par langue (lettres seulement autour : « téléverse » n'est pas « versé »).
const INTERDIT = {
  fr: /(?<!\p{L})vers(?:é|ée|ées|és|ement|ements)(?!\p{L})/iu,
  en: /(?<!\p{L})(?:payouts?|paid out)(?!\p{L})/iu,
  es: /fecha de pago|d[ií]a del pago/iu,
  it: /(?<!\p{L})(?:versament\w*|versat[aeio])(?!\p{L})/iu,
  de: /auszahl|ausgezahlt/iu,
};
// Le terme fiscal, retiré avant de chercher (il nomme une option de l'URSSAF, pas une date).
const LIBERATOIRE = /versements?\s+lib[ée]ratoires?|versamento\s+liberatorio|(?:Pauschal|Abgeltungs)\w*|pago\s+liberatorio|payment\s+in\s+full\s+discharge|flat[- ]rate\s+(?:tax\s+)?payment\w*/giu;
// Le panneau « Sécurité des données » garde son vocabulaire technique (CLAUDE.md §5).
// (24 déc., train 7) Et le parrainage (`affa.`) : les commissions VERSÉES par VRM aux créateurs — un vrai versement de VRM,
// pas la date où l'argent d'une vente est reçu.
const CLE_EXEMPTE = /^(securite|secu\.|sdd\.|affa\.)/;
// Les textes en dur (hors dictionnaires) des écrans d'argent, des exports et des e-mails.
const FICHIERS = [
  'src/accueil/simulationsTextes.js', 'src/accueil/tempsGagne.js', 'src/bilanMois.js', 'src/rapportMois.js', 'src/exportUrssaf.js',
  'src/exportComptable.js', 'src/exportComptableZip.js', 'src/exportDonnees.js', 'src/registresConformes.js', 'src/fichePaire.js',
  'src/aideEcrans.js', 'src/aideEtapes.js', 'src/aideFiches.js', 'src/aideVideos.js', 'src/design/carteChiffres.js', 'src/design/CarteStats.jsx',
  'src/MaSemaine.jsx', 'src/recapImprimable.js', 'src/recapVente.js', 'src/histoireArticle.js', 'src/microEntreprise.js', 'src/dac7Comptes.js',
  'src/facturationElectronique.js', 'src/SeuilTvaFactures.jsx', 'src/MoisBoucle.jsx', 'src/tvaMarge.js', 'src/journalEmail.js', 'src/receptionEmail.js',
  'src/emailsApercu.js', 'api/_lib/mail-textes.js', 'api/_lib/notif-redaction.js', 'api/_lib/rappels-perso.js', 'api/_lib/bilan-semaine.js',
];

const out = []; let ko = 0;
const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d == null ? '' : '  → ' + String(d).slice(0, 300))); if (!c) ko++; };
const valeurs = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).filter((x) => typeof x === 'string') : []);
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/(?![^'"`]*['"`][,;)\]}]).*$/, '$1'))).join('\n');
const importer = async (f) => (await import(pathToFileURL(f).href + '?t=' + Math.random())).default;

(async () => {
  // ── T. les dictionnaires
  const dicts = {};
  for (const l of LANGUES) {
    try {
      const a = await importer(path.join(RACINE, 'src/i18n/langues', l + '.js'));
      const b = await importer(path.join(RACINE, 'src/i18n/langues', l + '-accueil.js'));
      dicts[l] = { ...b, ...a };
    } catch (e) { dit(false, `T0. le dictionnaire ${l} se charge`, e.message); dicts[l] = {}; }
  }
  if (MUT === 'texte') dicts.fr['v2.ar.auVersement'] = 'Daté au jour du versement';
  for (const l of LANGUES) {
    const fautes = [];
    for (const [k, v] of Object.entries(dicts[l])) {
      if (CLE_EXEMPTE.test(k)) continue;
      for (const s of valeurs(v)) if (INTERDIT[l].test(s.replace(/\{\w+\}/g, '').replace(LIBERATOIRE, ''))) fautes.push(k);
    }
    dit(!fautes.length, `T1-${l}. aucun texte du dictionnaire ${l} ne dit « ${INTERDIT[l].source.slice(0, 40)}… » (hors terme fiscal)`, fautes.length + ' : ' + fautes.slice(0, 60).join(' | '));
  }
  // ── T2. les textes en dur
  const fautesDur = [];
  for (const f of FICHIERS) {
    const p = path.join(RACINE, f);
    if (!fs.existsSync(p)) continue;
    const lignes = sansCommentaires(fs.readFileSync(p, 'utf8')).split('\n');
    lignes.forEach((ln, i) => {
      // Seulement le contenu des chaînes (une clé ou un nom de variable n'est pas un texte visible).
      const chaines = ln.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) || [];
      for (const c of chaines) {
        if (!/\s/.test(c)) continue;                                  // un mot seul est un identifiant (« versement: »)
        const t = c.replace(LIBERATOIRE, '');
        if (/^['"`]\^|\\b|\(\?:|\|/.test(t) && /[|\\]/.test(t)) continue;   // une expression régulière de lecture, pas un texte
        for (const l of LANGUES) if (INTERDIT[l].test(t)) { fautesDur.push(`${f}:${i + 1} ${c.slice(0, 70)}`); break; }
      }
    });
  }
  dit(!fautesDur.length, 'T2. aucun texte en dur des écrans d’argent, exports et e-mails ne dit « versement » (ni payout, versamento, Auszahlung)', fautesDur.length + ' : ' + fautesDur.slice(0, 6).join(' | '));

  // ── R. la règle de la recette
  const srcApp = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  let srcVR = fs.readFileSync(path.join(RACINE, 'api/_lib/ventes-regle.js'), 'utf8');
  const corps = (src, nom) => { const i = src.indexOf(nom); if (i < 0) return ''; const j = src.indexOf('\n  // (11 nov.) LES VENTES IMPORTÉES', i); return src.slice(i, j > i ? j : i + 20000); };
  if (MUT === 'regle') srcVR = srcVR.replace("const t = Date.parse(e.creationDate || '');", "const tVers = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(e._versementEbay || '')) ? Date.parse(e._versementEbay + 'T12:00:00Z') : NaN;\n    const t = Number.isFinite(tVers) ? tVers : Date.parse(e.creationDate || '');");
  const BANQUE = /_versementEbay|payout|\bvirement|entity_type|payoutDate/;
  for (const [nom, src] of [['App.jsx', srcApp], ['api/_lib/ventes-regle.js', srcVR]]) {
    const c = sansCommentaires(corps(src, 'const ventesDeclarables = ('));
    dit(c.length > 500 && !BANQUE.test(c), `R1. ${nom} : \`ventesDeclarables\` ne lit aucun champ de virement vers la banque`, c.length > 500 ? (c.match(BANQUE) || [''])[0] : 'règle introuvable');
  }
  // Nulle part un « ts » de recette tiré du virement eBay (Argent, bénéfice, relevé eBay).
  const tirees = [];
  for (const d of ['src', 'api']) {
    const pile = [path.join(RACINE, d)];
    while (pile.length) {
      const p = pile.pop();
      for (const e of fs.readdirSync(p, { withFileTypes: true })) {
        const q = path.join(p, e.name);
        if (e.isDirectory()) { if (!/node_modules|i18n/.test(e.name)) pile.push(q); continue; }
        if (!/\.(jsx?|cjs|mjs)$/.test(e.name)) continue;
        const s = sansCommentaires(fs.readFileSync(q, 'utf8'));
        if (/Date\.parse\([^)]*_versementEbay/.test(s) || /ts\w*\s*:\s*[^,]*_versementEbay/.test(s)) tirees.push(path.relative(RACINE, q));
      }
    }
  }
  dit(!tirees.length, 'R2. aucune date de recette n’est tirée du virement eBay (`_versementEbay`)', tirees.join(', '));
  // EXÉCUTÉ : la vraie règle (la recopie serveur, la même qu'App.jsx par --recopie).
  let VR = null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'argent-recu-'));
  try {
    const f = path.join(RACINE, 'api/_lib', '.audit-argent-recu-' + process.pid + '.mjs');
    fs.writeFileSync(f, srcVR);
    try { VR = await import(pathToFileURL(f).href + '?t=' + Math.random()); } finally { fs.rmSync(f, { force: true }); }
  } catch (e) { dit(false, 'R3. api/_lib/ventes-regle.js se charge', e.message); }
  if (VR) {
    const eur = (v) => ({ value: String(v), currency: 'EUR' });
    const cmd = { orderId: 'E-INV-1', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', creationDate: '2026-11-28T10:00:00Z', _versementEbay: '2026-12-03',
      paymentSummary: { totalDueSeller: eur(98) }, totalMarketplaceFee: eur(12.6), pricingSummary: { total: eur(105) }, lineItems: [{ title: 'Article inventé' }] };
    const r = VR.ventesDeclarables({ ebay: [cmd] });
    const l = (r.lignes || []).find((x) => x.id === 'ebay:E-INV-1');
    dit(!!l && l.ym === '2026-11', 'R3. une commande eBay payée en novembre, virée vers la banque en décembre ⇒ comptée en NOVEMBRE', l && l.ym);
    const v = VR.ventesDeclarables({ vinted: [{ transaction_id: 7001, status: 'Commande finalisée', price: { amount: '40' }, date: '2026-11-20T10:00:00Z', title: 'Article inventé' }], versements: { 7001: '2026-12-02T09:00:00Z' } });
    const lv = (v.lignes || []).find((x) => x.id === 'vinted:7001');
    dit(!!lv && lv.ym === '2026-12', 'R4. Vinted : vendue le 20 nov., finalisée (argent reçu) le 2 déc. ⇒ comptée en DÉCEMBRE', lv && lv.ym);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  try {
    const R = await import(pathToFileURL(path.join(RACINE, 'src/versementReleve.js')).href + '?t=' + Math.random());
    const ligne = (quoi) => ({ tx: '7002', montant: 40, date: '2026-12-05T10:00:00Z', ...(quoi ? { quoi } : {}) });
    const viree = R.versementsDuReleve([{ id: 'r', l: [ligne(MUT === 'releve' ? 'vente' : 'payout')] }]);
    const creditee = R.versementsDuReleve([{ id: 'r', l: [ligne('')] }]);
    dit(viree && !viree['7002'] && creditee && creditee['7002'], 'R5. relevé du porte-monnaie : un virement vers la banque (`payout`) ne date aucune vente ; un crédit la date', JSON.stringify({ viree, creditee }));
  } catch (e) { dit(false, 'R5. src/versementReleve.js se charge', e.message); }

  // ── P. la phrase « Pourquoi ? » de Combien je déclare
  const manquantes = LANGUES.filter((l) => { const s = dicts[l]['arq.declare.pourquoi']; return MUT === 'pourquoi' || typeof s !== 'string' || s.length < 40; });
  dit(!manquantes.length, 'P1. « Le mois compte les ventes finalisées ce mois-ci… » existe dans les 5 langues', manquantes.join(', '));
  const fr = dicts.fr['arq.declare.pourquoi'] || '';
  dit(/finalis/.test(fr) && /virement/.test(fr) && !INTERDIT.fr.test(fr), 'P2. la phrase dit « finalisées » et que les virements ne comptent pas', fr);
  const ecran = fs.readFileSync(path.join(RACINE, 'src/natif/ecrans/ArgentMois.jsx'), 'utf8');
  dit(/tr\('arq\.declare\.pourquoi'\)/.test(sansCommentaires(ecran)), 'P3. elle est rendue dans l’aide de « Combien je déclare ? » (ArgentMois.jsx)');

  console.log(out.join('\n'));
  console.log(ko ? `\n❌ audit-argent-recu : ${ko} rouge(s)` : `\n✅ audit-argent-recu : ${out.length} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
