// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « RÉGLAGES PRÉSENTS ⇒ APERÇU PRÊT » (11 déc. 2026, ext. 5.602.0)
//
//  Julien, 11 déc. : « j'ai plus du tout les messages aux favoris », « je ne peux plus sélectionner les favoris ». Rejoué sur
//  la vraie base (copie anonymisée, jamais versionnée) : chaque compte qui a un message et des favoris sur des articles EN VENTE
//  sort « pret » avec des cases. Ce contrôle fige cette chaîne sur la FORME MESURÉE, données inventées :
//   P1  la ligne d'avant compacte (`{version:1, pourcentage, envoisActifs:false, intervalleMinutes, message:''}`, la forme de
//       deux de ses comptes) donne un message (le message par défaut) : `validerReglagesFavoris` puis `preparerMessageFavori` ;
//   P2  la VRAIE règle `apercuCarte` sur la forme mesurée — chaque notification porte `user_id` = l'id du COMPTE (le même
//       pour toutes) et la personne dans `offering_id` ; 3 articles en vente, 1 vendu — rend « pret », 3 rangées cochables,
//       le favori de l'article vendu caché (`retires` 1) ;
//   P3  réglages présents mais l'aperçu bloqué (« reglages ») ⇒ ROUGE (mutation `bloque-malgre-reglages`) ;
//   P4  « rien » quand TOUT est vendu : `tous` vide, `retires` et `totalLus` disent pourquoi (les chiffres du bloc d'en haut).
//  `--prouve` : chaque mutation ⇒ rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const RACINE = path.join(__dirname, '..');
const CARTE0 = path.join(RACINE, 'api', '_lib', 'favoris-carte.js');
const MUTATIONS = {
  'bloque-malgre-reglages': ["  if (!prefs) return { etat: 'bloque', raison: 'reglages', lus, totalLus: lignes.length, file };", "  if (prefs || !prefs) return { etat: 'bloque', raison: 'reglages', lus, totalLus: lignes.length, file };"],
  'vendu-propose': ["    if (annonce) { retires++; if (e.code === 'a_envoyer') ecartes++; continue; }", '    if (false) { }'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let CARTE = CARTE0;
if (arg('--mutation')) {
  const M = MUTATIONS[arg('--mutation')]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(CARTE0, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable'); process.exit(2); }
  // Copie mutée À CÔTÉ de l'original (mêmes chemins d'import relatifs), effacée à la sortie.
  CARTE = path.join(RACINE, 'api', '_lib', `.mut-${process.pid}-favoris-carte.js`);
  process.on('exit', () => { try { fs.rmSync(CARTE, { force: true }); } catch (_) {} });
  fs.writeFileSync(CARTE, s.split(M[0]).join(M[1]));
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };

(async () => {
  const { validerReglagesFavoris } = await import(pathToFileURL(path.join(RACINE, 'src', 'reglagesFavoris.js')).href);
  const { preparerMessageFavori } = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisVinted.js')).href);
  const { apercuCarte } = await import(pathToFileURL(CARTE).href);
  // P1
  let prefs = null;
  try { prefs = validerReglagesFavoris({ version: 1, pourcentage: 5, envoisActifs: false, intervalleMinutes: 1, message: '' }); } catch (e) { prefs = null; }
  const msg = prefs ? preparerMessageFavori(prefs.message, prefs.pourcentage).message : '';
  dit(!!(prefs && msg), 'P1 : la ligne compacte au message vide donne un message (le message par défaut)', JSON.stringify(prefs && prefs.message));
  // P2
  const T0 = Date.parse('2026-12-11T12:00:00Z'), iso = (t) => new Date(t).toISOString(), COMPTE = 4242;
  const notifs = [0, 1, 2, 3].map((i) => ({ id: 'n' + i, user_id: COMPTE, body: `acheteuse_${i} a ajouté ton article à ses favoris.`, link: `/items/${8000 + i}/want_it/new?offering_id=${700 + i}`, updated_at: iso(T0 - (i + 1) * 3600000) }));
  const items = [0, 1, 2].map((i) => ({ id: 8000 + i, title: 'Baskets inventées ' + i, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, is_reserved: false }))
    .concat([{ id: 8003, title: 'Baskets vendues', price: { amount: '60.0', currency_code: 'EUR' }, is_closed: true, item_closing_action: 'sold' }]);
  const capture = { type: 'notifications', uid: '777', domain: 'www.vinted.fr', payload: { notifications: notifs } };
  const dressing = { cap: iso(T0 - 600000), pg: { total_entries: items.length }, items };
  const prouve = () => true;
  try {
    const a = apercuCarte({ prefs: prefs || null, capture, vue: { jobs: [] }, dressing, prouve, maintenant: T0 });
    const c = (a.tous || []).filter((x) => x.cochable);
    dit(a.etat === 'pret' && c.length === 3 && a.retires === 1, 'P2/P3 : réglages présents + favoris sur des articles en vente ⇒ « pret », 3 cochables, le vendu caché', JSON.stringify({ etat: a.etat, raison: a.raison, c: c.length, r: a.retires }));
    dit(c.every((x) => /^70[0-2]$/.test(String(x.acheteurId))), 'P2 : chaque rangée porte la personne de la notification (jamais l’id du compte)', JSON.stringify(c.map((x) => x.acheteurId)));
  } catch (e) { dit(false, 'P2 — a levé', e && e.message); }
  // P4
  try {
    const tousVendus = Object.assign({}, dressing, { items: items.map((x) => Object.assign({}, x, { is_closed: true, item_closing_action: 'sold' })) });
    const a = apercuCarte({ prefs, capture, vue: { jobs: [] }, dressing: tousVendus, prouve, maintenant: T0 });
    dit(a.etat === 'rien' && Array.isArray(a.tous) && !a.tous.length && a.retires === 4 && a.totalLus === 4 && Array.isArray(a.lus), 'P4 : tout vendu ⇒ « rien », `tous` vide, `retires` et `totalLus` disent pourquoi', JSON.stringify({ e: a.etat, t: (a.tous || []).length, r: a.retires, l: a.totalLus }));
  } catch (e) { dit(false, 'P4 — a levé', e && e.message); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
