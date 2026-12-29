#!/usr/bin/env node
// audit-ia-journal — « On doit voir tout ce que l'IA fait » (Julien, 27 déc. 2026). EXÉCUTE la route serveur (faux fournisseur, base en
// mémoire), les règles du journal, le témoin du navigateur, et compare la règle recopiée dans le panneau. `--mutation` : chaque règle réaffaiblie ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const R = path.join(__dirname, '..'), lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const OWNER = '11111111-1111-4111-8111-111111111111';
let muet = false;
async function controler(racine) {
  let ko = 0; const dit = (ok, n, d) => { if (!ok) ko++; if (!muet) console.log((ok ? '  OK  ' : '  KO  ') + n + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };
  const imp = (p) => import('file://' + path.join(racine, p) + '?v=' + Math.random());
  const J = await imp('api/_lib/ia-journal.js'), E = await imp('api/_lib/ia-en-ligne.js'), T = await imp('src/ia/temoin.js'), L = await imp('src/ia/journalIa.js');
  const base = {}; const modifierJournal = async (id, o, f) => { const k = o + '|' + id; const n = f(base[k] || null); if (n === undefined) return false; base[k] = n; return true; };
  const lignes = () => (base[OWNER + '|vrm_ia_journal'] || { l: [] }).l;
  let sortie = '{"message":"Bonjour, merci pour votre intérêt !"}', panne = false, t = Date.now();
  const deps = (plus) => ({ cle: 'k', palier: 'payant', modele: 'm', maintenant: () => t, utilisateurDe: async () => ({ id: OWNER }), proprietaire: async () => OWNER, lireAbonnement: async () => ({ plan: 'pro', statut: 'actif', fin_periode: new Date(t + 9e8).toISOString() }),
    lireCompteurs: async () => ({ annonce: 0, reponse: 0 }), articleConnu: async () => true, rpc: async () => ({ ok: true, data: { ok: true, credit: true, utilise: 1 } }), fournisseur: async () => (panne ? { ok: false } : { ok: true, texte: sortie, usage: null }), modifierJournal, ...plus });
  const appeler = async (corps, plus) => { let code = 0, c = null; const res = { setHeader() {}, status(x) { code = x; return this; }, json(x) { c = x; return this; } }; await E.routeIaEnLigne({ headers: {} }, res, corps, deps(plus)); return { code, c }; };
  const gen = (x) => (x + '0123456789abcdef01234567').slice(0, 24);
  // S : le serveur note CHAQUE demande
  let r = await appeler({ action: 'demande', sorte: 'favori', article: 'annonce:7001', generation: gen('a'), texte: 'Titre : Baskets essai 38\nMarque : Essai', schema: null });
  dit(r.code === 200 && lignes().length === 1 && lignes()[0].s === 'favori' && lignes()[0].a === 'annonce:7001' && lignes()[0].t === 'Baskets essai 38' && lignes()[0].e[0][1].startsWith('Bonjour') && /Marque/.test(lignes()[0].lu), 'S1 un message écrit en ligne : l’article, ce qu’elle a lu, ce qu’elle a écrit', [r, lignes()]);
  dit(!lignes()[0].i && L.etatIa(lignes()[0]) === 'prepare', 'S2 préparé ne vaut pas envoyé (rien de prouvé)', lignes()[0]);
  panne = true; r = await appeler({ action: 'demande', sorte: 'favori', article: 'annonce:7002', generation: gen('b'), texte: 'Titre : Autre essai', schema: null }); panne = false;
  dit(r.code === 502 && lignes()[0].r === 'rate' && lignes()[0].a === 'annonce:7002', 'S3 une demande RATÉE est montrée aussi', lignes()[0]);
  r = await appeler({ action: 'demande', sorte: 'favori', article: 'annonce:7001', generation: gen('c'), texte: 'Titre : X essai', schema: null }, { modifierJournal: async () => { throw new Error('base'); } });
  dit(r.code === 200 && r.c.ok === true, 'S4 le journal en panne ne bloque jamais l’IA', r);
  // C : l'IA de Chrome, la suite, l'effacement
  r = await appeler({ action: 'journal', sorte: 'favori', article: 'annonce:7001', sortie: '{"message":"Bonjour Léa"}', issue: 'envoye', qui: 'lea' });
  { const x = lignes().find((y) => y.a === 'annonce:7001'); dit(r.code === 200 && x.i === 'envoye' && x.q === 'lea' && x.p === 'Bonjour Léa' && lignes().filter((y) => y.a === 'annonce:7001').length === 1, 'C1 parti : la MÊME action devient « Envoyé », avec le texte parti', lignes()); }
  r = await appeler({ action: 'journal', sorte: 'favori', article: 'annonce:7001', sortie: '{"message":"Bonjour Max"}', issue: 'envoye', qui: 'max' });
  dit(lignes().filter((y) => y.a === 'annonce:7001' && y.i === 'envoye').length === 2, 'C2 un 2e acheteur du même article a SA ligne', lignes());
  r = await appeler({ action: 'journal', sorte: 'annonce', article: 'num:512', sortie: '{"titre":"Essai 41","marque":"Essai"}', images: 3 });
  dit(r.code === 200 && lignes()[0].m === 'chrome' && lignes()[0].ph === 3 && lignes()[0].e.length === 2, 'C3 l’IA de Chrome est notée aussi', lignes()[0]);
  r = await appeler({ action: 'journal', sorte: 'pirate', sortie: '{"a":"b"}' }); dit(r.code === 400, 'C4 une sorte inconnue est refusée', r);
  sortie = '{"choix":"Baskets"}'; const n0 = lignes().length;
  for (const g of ['d', 'e', 'f']) await appeler({ action: 'demande', sorte: 'categorie', article: 'num:512', generation: gen(g), texte: 'Quelle catégorie ? ' + g, schema: null });
  dit(lignes().length === n0 && lignes()[0].n >= 2, 'C5 les questions d’UNE annonce restent une seule action', lignes().map((x) => [x.s, x.a, x.n]));
  t += 31 * 86400000; await appeler({ action: 'journal', sorte: 'autre', sortie: '{"texte":"ok"}' }); dit(lignes().length === 1, 'C6 30 jours, puis oublié', lignes().length);
  await appeler({ action: 'journal', effacer: true }); dit(lignes().length === 0, 'C7 « Effacer » vide tout', lignes());
  { let l = []; for (let i = 0; i < 400; i++) l = J.ajouterIa(l, J.entreeIa({ sorte: 'reponse', article: 'conv:' + i, cle: 'gen' + i, donnees: 'x'.repeat(9000), sortie: JSON.stringify({ texte: 'y'.repeat(9000) }), maintenant: 1e12 + i }), 1e12 + i); const o = JSON.stringify(l).length; dit(l.length === 150 && o < 260000, 'C8 borné : 150 actions, moins de 260 Ko', [l.length, o]); }
  // N : le témoin du navigateur
  { const envois = []; const tm = T.temoinJournal(() => ({ Authorization: 'x' }), { attente: 5, fetcher: async (u, o) => { envois.push(JSON.parse(o.body)); return { ok: true }; } }); tm({ donnees: 'a', sortie: '{"choix":"Baskets"}', sorte: 'categorie', article: 'num:1' }); tm({ sortie: '{"titre":"T"}', sorte: 'annonce', article: 'num:1' }); tm({ sortie: '{"x":"y"}' }); await new Promise((ok) => setTimeout(ok, 40));
    dit(envois.length === 2 && envois[0].article === 'num:1' && /Baskets/.test(envois[0].sortie) && /"T"/.test(envois[0].sortie) && envois[1].sorte === 'autre' && envois[1].article === '', 'N1 regroupé par annonce ; sans indication ⇒ « autre », jamais deviné', envois); }
  const src = (p) => fs.readFileSync(path.join(racine, p), 'utf8');
  dit(/vrmTemoin: true/.test(src('src/iaEnLigne.js')) && /direTemoin\(entree, s1, temoin\)/.test(src('src/iaNavigateur.js')), 'N2 en ligne : noté par le serveur seul ; Chrome : noté par le navigateur');
  // X : l'extension
  const bg = src('vinted-sync-extension/background.js'), bd = src('vinted-sync-extension/vrm-badge.js');
  const sansC = bg.replace(/\/\/[^\n]*/g, '');
  dit((sansC.match(/iaDeposer\(\{/g) || []).length >= 8, 'X1 chaque endroit où l’IA de Chrome écrit dans l’extension dépose', (sansC.match(/iaDeposer\(\{/g) || []).length);
  dit(/if \(quoi && Number\(quoi\.m\) > 0\) suiteFavoriIa\(nid[,)]/.test(sansC) && /!refuse && e\.etat === 'fait' && note && note\.source === 'ia'/.test(sansC), 'X2 « Envoyé » seulement quand c’est parti, et seulement si l’IA l’a écrit');
  const m = /<ia-journal-regle>[^\n]*\n([\s\S]*?)\n\s*\/\/ <\/ia-journal-regle>/.exec(bd), app = src('src/ia/journalIa.js'), corps = app.slice(app.indexOf('export const FILTRES_IA')).replace(/^export /gm, '').trim();
  dit(!!m && m[1].replace(/^ {2}/gm, '').trim() === corps, 'X3 la règle du panneau est celle de l’app, mot pour mot');
  try { const c = vm.createContext({}); vm.runInContext(corps + ';globalThis.r = texteIa({ s: "prix", e: [["prix","38"],["min","32"],["max","45"]] });', c); dit(c.r === '38 € (32 – 45 €)', 'X4 un prix se lit comme un prix', c.r); } catch (e) { dit(false, 'X4', e.message); }
  dit(/noterJournal/.test(src('api/_lib/email-ia-secours.js')) && /entreeIa\(e\)/.test(src('api/email-inbound.js')), 'X5 un e-mail lu par l’IA y est aussi');
  dit(/tab==='ia'&&/.test(src('src/App.jsx')) && /automatismes, journalIa,/.test(src('src/App.jsx')) && /Journal de l’IA/.test(src('public/legal/confidentialite.html')), 'X6 l’écran est branché, au Menu, et la page de confidentialité le dit');
  return ko;
}
(async () => {
  const rac = process.argv.find((x) => x.startsWith('--racine=')); const n = await controler(rac ? rac.slice(9) : R); console.log(n ? `\n${n} KO` : '\nTout est bon');
  let mal = n;
  if (process.argv.includes('--mutation') && !n) {
    muet = true;
    const M = [['api/_lib/ia-en-ligne.js', '  await noter(sortie.texte, false);\n', ''], ['api/_lib/ia-en-ligne.js', '      await noter(null, true);\n', ''], ['api/_lib/ia-journal.js', '  } catch (_) { return false; }\n}\n// Un dépôt', '  } finally { /* */ }\n}\n// Un dépôt'], ['api/_lib/ia-journal.js', "if (ISSUES_JOURNAL.includes(issue)) {", 'if (true) { issue = issue || "envoye";'],
      ['api/_lib/ia-journal.js', "x.a === e.a && !x.i && x.r", 'x.a === e.a && x.r'], ['api/_lib/ia-journal.js', 'Number(x.at) > maintenant - JOURNAL_IA.jours * 86400000', 'true'], ['src/ia/temoin.js', "sorte || 'autre'", "sorte || 'reponse'"], ['vinted-sync-extension/background.js', "note.source === 'ia' && note.texte", 'note.texte'], ['src/ia/journalIa.js', "x.i === 'envoye' ? 'envoye'", "x.r === 'ok' ? 'envoye'"]];
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'iaj-'));
    for (const q of ['api', 'src', 'public/legal', 'vinted-sync-extension', 'package.json']) fs.cpSync(path.join(R, q), path.join(d, q), { recursive: true });
    for (const [f, a, b] of M) {
      const s = lire(f); if (!s.includes(a)) { console.log('  KO  mutation introuvable : ' + f + ' ' + a.slice(0, 50)); mal++; continue; }
      fs.writeFileSync(path.join(d, f), s.replace(a, () => b));
      // les modules importés par un autre gardent leur cache : chaque mutation se joue dans un processus à elle.
      const x = require('child_process').spawnSync(process.execPath, [__filename, '--racine=' + d], { encoding: 'utf8' }); const rouge = x.status !== 0; if (!rouge) mal++;
      console.log((rouge ? '  OK  ' : '  KO  ') + 'mutation « ' + f.split('/').pop() + ' : ' + a.trim().slice(0, 46) + ' » ' + (rouge ? 'rouge' : 'PASSE'));
      fs.writeFileSync(path.join(d, f), s);
    }
    fs.rmSync(d, { recursive: true, force: true });
  }
  process.exit(mal ? 1 : 0);
})();
