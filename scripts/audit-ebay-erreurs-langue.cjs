// AUDIT (12 déc., lot ebay) — L'ÉCHEC D'eBAY DIT DANS LA LANGUE DU VENDEUR, ET LE QUOTA DIT EN CLAIR.
// Exécute les vrais modules (aucun appel réel, données inventées) :
//   L1 hors français, chaque raison traduite (`RAISONS_TRADUITES`, src/ebay/erreurServeur.js) a SON texte ET son geste dans
//      les 5 langues (src/i18n/langues/<l>/ebaytableau.js, `ebt.panne.{raison}` + `.geste`) ;
//   L2 hors français, `quota` et `reconnecter` rendent le texte de la langue (jamais le français de la route) ; en français,
//      le message de la route (le plus précis) ; une raison inconnue ⇒ le message de la route ; rien ⇒ le repli ;
//   L3 une réponse réussie n'est jamais touchée ; le message de la route reste dans `detail` ;
//   Q1 le tableau eBay (api/_lib/ebay-tableau.js, `lireArgent`) : un 429 d'eBay ⇒ raison `quota`, jamais `pas-su`, aucun solde ;
//   Q2 la carte « Panne » du tableau (src/ebay/EspaceEbay.jsx) connaît `quota` (sinon elle dirait « eBay n'a pas répondu »).
//   Q3 la route (api/ebay.js `corpsAvecQuota`) : un échec vu pendant un quota devient `reason:'quota'`, un succès jamais.
// Mutations (`--prouve`) : chacune doit rougir.
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 240) : '')); };
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

async function lancer(src) {
  ko = 0; ok = 0;
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ebl-'));
  const ecrire = (rel, txt) => { const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); return f; };
  const erreur = ecrire('erreurServeur.mjs', src.erreur);
  const { RAISONS_TRADUITES, messageServeurEbay, reponseTraduiteEbay } = await import('file://' + erreur);
  const dicos = {};
  for (const l of LANGUES) dicos[l] = (await import('file://' + path.join(R, 'src/i18n/langues', l, 'ebaytableau.js'))).default;
  // L1
  const manque = [];
  for (const l of LANGUES) for (const r of RAISONS_TRADUITES) for (const k of ['ebt.panne.' + r, 'ebt.panne.' + r + '.geste']) if (!dicos[l][k]) manque.push(l + ':' + k);
  dit(RAISONS_TRADUITES.includes('quota') && !manque.length, 'L1 chaque raison traduite a son texte et son geste dans les 5 langues (quota compris)', manque.join(' ') || RAISONS_TRADUITES.join(','));
  // L2
  const route = { ok: false, reason: 'quota', error: "eBay limite pour l'instant le nombre d'appels de VRM. Réessaie dans une heure." };
  const en = (j, repli) => messageServeurEbay(j, { langue: 'en', traduire: (k) => dicos.en[k] || null, repli });
  dit(en(route) === dicos.en['ebt.panne.quota'] + ' ' + dicos.en['ebt.panne.quota.geste'], 'L2 anglais : le quota dit en anglais (texte + geste)', en(route));
  dit(en({ ok: false, reason: 'reconnecter', error: 'eBay a refusé la connexion de ce compte…' }).startsWith(dicos.en['ebt.panne.reconnecter']), 'L2 anglais : « reconnecter » en anglais', en({ ok: false, reason: 'reconnecter', error: 'x' }));
  dit(messageServeurEbay(route, { langue: 'fr', traduire: (k) => dicos.fr[k] || null }) === route.error, 'L2 français : le message de la route, tel quel');
  dit(en({ ok: false, reason: 'parametres', error: 'Le prix manque.' }) === 'Le prix manque.', 'L2 raison inconnue : le message de la route');
  dit(en({ ok: false }, 'repli') === 'repli', 'L2 rien de lisible : le repli');
  // L3
  const juste = { ok: true, error: 'x', reason: 'quota' };
  dit(reponseTraduiteEbay(juste, { langue: 'en', traduire: (k) => dicos.en[k] || null }) === juste, 'L3 une réussite n\'est jamais touchée');
  const t = reponseTraduiteEbay(route, { langue: 'de', traduire: (k) => dicos.de[k] || null });
  dit(t.error.startsWith(dicos.de['ebt.panne.quota']) && t.detail === route.error && t.reason === 'quota', 'L3 allemand : texte de la langue, message de la route gardé dans `detail`', JSON.stringify(t));
  // Q1
  const tab = ecrire('api/_lib/ebay-tableau.js', src.tableau);
  for (const f of fs.readdirSync(path.join(R, 'api/_lib'))) if (f !== 'ebay-tableau.js' && /\.js$/.test(f)) fs.symlinkSync(path.join(R, 'api/_lib', f), path.join(tmp, 'api/_lib', f));
  fs.symlinkSync(path.join(R, 'src'), path.join(tmp, 'src'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const { creerTableauEbay } = await import('file://' + tab);
  const t429 = creerTableauEbay({ accessToken: async () => ({ ok: true, token: 't' }), tradingCall: async () => ({ ok: false }), lireXml: () => null, signe: () => null,
    fetcher: async () => new Response(JSON.stringify({ errors: [{ errorId: 2001, message: 'Too many requests.' }] }), { status: 429 }) });
  const a = await t429.lireArgent('t', { leger: true });
  dit(a && a.raison === 'quota' && a.solde == null, 'Q1 tableau : un 429 d\'eBay ⇒ raison « quota », aucun solde', JSON.stringify(a));
  // Q2
  const panne = /function Panne[\s\S]*?\[([^\]]*)\]\.includes\(r\)/.exec(src.espace.replace(/\/\/[^\n]*/g, ''));
  dit(!!panne && /'quota'/.test(panne[1]), 'Q2 la carte « Panne » du tableau connaît « quota »', panne && panne[1]);
  // Q3
  const { corpsAvecQuota } = await import('file://' + path.join(R, 'api', 'ebay.js'));
  const q = corpsAvecQuota({ ok: false, error: "eBay n'a pas rendu tes limites de vente." }, true);
  dit(q.reason === 'quota' && /Réessaie dans une heure/.test(q.error) && corpsAvecQuota({ ok: true }, true).reason == null && corpsAvecQuota({ ok: false, error: 'x', reason: 'scope' }, false).reason === 'scope',
    'Q3 la route : échec pendant un quota ⇒ reason:quota ; succès et autre échec intacts', JSON.stringify(q));
  fs.rmSync(tmp, { recursive: true, force: true });
  return ko;
}

(async () => {
  const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
  const src = { erreur: lire('src/ebay/erreurServeur.js'), tableau: lire('api/_lib/ebay-tableau.js'), espace: lire('src/ebay/EspaceEbay.jsx') };
  if (process.argv.includes('--prouve')) {
    const MUT = [
      ['raison quota retirée', { erreur: src.erreur.replace("['quota', ", "[") }],
      ['traduction coupée', { erreur: src.erreur.replace("if (langue !== 'fr' && ", "if (false && ") }],
      ['429 pas lu par le tableau', { tableau: src.tableau.replace('if (r.status === 429)', 'if (false)') }],
      ['Panne sans quota', { espace: src.espace.replace("['quota', 'scope',", "['scope',") }],
    ];
    let rate = 0;
    for (const [nom, m] of MUT) {
      const s2 = { ...src, ...m };
      if (JSON.stringify(s2) === JSON.stringify(src)) { console.log('KO  mutation sans effet : ' + nom); rate++; continue; }
      const log = console.log; console.log = () => {}; const n = await lancer(s2); console.log = log;
      console.log((n ? 'OK  rouge sous mutation : ' : 'KO  reste vert sous mutation : ') + nom); if (!n) rate++;
    }
    process.exit(rate ? 1 : 0);
  }
  const n = await lancer(src);
  console.log(n ? `\nKO  audit-ebay-erreurs-langue : ${ok} verts, ${n} rouges` : `\nOK  audit-ebay-erreurs-langue : ${ok} verts`);
  process.exit(n ? 1 : 0);
})();
