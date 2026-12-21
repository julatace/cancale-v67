// AUDIT — ce qui est NOUVEAU reste en surbrillance jusqu'à ce qu'il ait été vu (21 déc. 2026, src/vu/nouveaute.js).
// EXÉCUTE le module : première liste complète ⇒ rien d'allumé ; liste incomplète ⇒ rien posé ; nouveau ⇒ allumé ; vu ⇒ éteint
// à l'ouverture suivante ; stockage bloqué ⇒ rien ; autre compte VRM ⇒ registre ignoré ; câblage des bordereaux (Colis).
// `--prouve` : chaque règle affaiblie doit rendre l'audit rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return null; } };
const stock = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const bloque = { getItem: () => { throw new Error('bloqué'); }, setItem: () => { throw new Error('bloqué'); } };
async function controles(src) {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  if (!src.mod) return ['src/vu/nouveaute.js absent'];
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-nv-')), 'm.mjs'); fs.writeFileSync(f, src.mod);
  const M = await import(pathToFileURL(f).href);
  const T = Date.UTC(2026, 11, 21);
  { const s = stock(); ok(M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'a' }], { complet: false, maintenant: T }).size === 0 && s.getItem('vrm_vu_bordereaux') == null, 'liste incomplète : rien posé');
    ok(M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'a' }, { id: 'b' }], { complet: true, maintenant: T }).size === 0, 'première liste complète : rien allumé');
    const n = M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'a' }, { id: 'b' }, { id: 'c' }], { complet: true, maintenant: T + 1000 });
    ok(n.size === 1 && n.has('c'), 'un bordereau arrivé ensuite est NOUVEAU');
    ok(M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'c' }], { maintenant: T + 2000 }).has('c'), 'pas vu ⇒ reste allumé');
    M.noterVus(s, 'bordereaux', 'u1', ['c'], T + 3000);
    ok(M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'c' }], { maintenant: T + 3500 }).has('c'), 'vu pendant cette visite ⇒ reste allumé jusqu\'à la prochaine ouverture');
    ok(!M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'c' }], { maintenant: T + 4000, visite: new Set() }).has('c'), 'vu ⇒ éteint à l\'ouverture suivante');
    ok(!M.nouveaux(s, 'bordereaux', 'u1', [{ id: 'vieux', t: T - 10 * 864e5 }], { maintenant: T + 5000 }).has('vieux'), 'daté d\'avant le registre : jamais allumé');
    ok(M.nouveaux(s, 'bordereaux', 'u2', [{ id: 'z' }], { maintenant: T }).size === 0, 'un autre compte VRM n\'hérite pas du registre');
    ok(M.nouveaux(s, 'achats', 'u1', [{ id: 'c' }], { complet: false }).size === 0, 'un espace = un registre'); }
  ok(M.nouveaux(bloque, 'bordereaux', 'u1', [{ id: 'a' }], { complet: true }).size === 0, 'stockage bloqué : rien allumé');
  const c = String(src.ventes || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  ok(/nouveautesVu\(stockAppareil\(\), 'bordereaux'/.test(c) && /complet: !!E\.lu && E\.bordsLus === true/.test(c), 'À envoyer : les bordereaux passent par le registre, liste complète seulement');
  ok(/neuf=\{bordsNeufs\.has\(idBordereau\(r\)\)\}/.test(c) && /'data-colis-nouveau': neuf/.test(c) && /tr\('nv\.nouveau'\)/.test(c), 'À envoyer : la rangée nouvelle est marquée, « Nouveau » traduit');
  ok(/noterVus\(stockAppareil\(\), 'bordereaux'/.test(c) && /annoncerArrivees\('bordereaux'/.test(c), 'Colis : vu noté, arrivée annoncée');
  ok(/prefers-reduced-motion: no-preference/.test(src.css || ''), 'le mouvement ne joue que sans « mouvement réduit »');
  return ko;
}
const MUT = [
  ['liste incomplète initialise', 'mod', 'if (!complet || !elements.length) return out;', 'if (!elements.length) return out;'],
  ['vu ignoré', 'mod', 'if (r.vus[id]) continue;', ''],
  ['tout est vieux', 'mod', 'if (Number.isFinite(t) && t > 0 && t < seuil) continue;', 'continue;'],
  ['allumé jamais retenu pour la visite', 'mod', 'if (visite) visite.add(id);', ''],
  ['autre compte accepté', 'mod', 'if (owner && o.owner && o.owner !== owner) return null;', ''],
];
(async () => {
  const s = { mod: lire('src/vu/nouveaute.js'), ventes: lire('src/natif/ecrans/Ventes.jsx'), css: lire('src/vu/nouveaute.css') };
  const ko = await controles(s);
  if (process.argv.includes('--prouve')) { let bad = 0;
    for (const [n, k, de, vers] of MUT) { const m = { ...s, [k]: s[k].replace(de, vers) }; if (m[k] === s[k]) { console.log('✗ motif introuvable : ' + n); bad++; continue; }
      const r = await controles(m); if (r.length) console.log(`✓ mutation « ${n} » ⇒ rouge (${r[0]})`); else { console.log(`✗ mutation « ${n} » reste verte`); bad++; } }
    if (bad) process.exit(1); }
  if (ko.length) { console.log('✗ audit-nouveaute-vu :'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-nouveaute-vu : nouveau allumé jusqu\'à vu, première liste éteinte, pas su ⇒ rien');
})();
