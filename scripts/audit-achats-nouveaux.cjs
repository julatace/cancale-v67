// ════════════════════════════════════════════════════════════════════════════
//  ACHATS : LES NOUVEAUX EN SURBRILLANCE, LA LISTE PAS FINIE DITE, LES SANS DATE EN TÊTE (21 déc.)
//
//  Julien : « je vois pas les nouveaux achats », « j'ai vu 5 achats, puis mes 1 800 sont apparus », « tous les nouveaux
//  achats captés ne sont pas en surbrillance ». (22 déc.) Le registre est le registre PARTAGÉ et synchronisé de
//  tout ce qui est capté (src/vu/nouveaute.js, `vrm_captes_vus`, genre « achats ») ; on l'EXÉCUTE pour les achats :
//   N1. le genre « achats » rencontré la première fois est AMORCÉ : ce qui existe ne s'allume pas (1 800 d'un coup, jamais) ;
//   N2. genre pas amorcé ⇒ rien d'allumé (pas su ≠ rien de neuf) ;
//   N3. un achat fait après l'amorce s'allume ; un vieil achat arrivé tard (compte relu) ne s'allume pas ;
//   N4. un achat SANS date fiable ne s'allume pas (on n'allume pas sur un doute — règle du registre partagé) ;
//   N5. vu ⇒ noté, éteint ; un autre genre n'est pas touché ;
//   N6. registre illisible ⇒ rien d'allumé, aucune erreur.
//  Et le branchement (source, commentaires retirés) :
//   B1. « Récents » met un achat sans date EN TÊTE (avant : au bout de 1 800, derrière « Voir plus ») — exécuté sur la
//       fonction de tri extraite d'AchatsV3.jsx ;
//   B2. la vitrine allume par `useNouveautes('achats', …)` (id = n° de transaction, t = son entrée dans VRM, src/vu/captureAchats.js, jamais updated_at), la rangée
//       porte la marque partagée (`MarqueNouveau genre="achats"`) ; la liste pas finie se dit (`data-av-lecture`) ;
//   B3. la marque : data-av-nouveau + « Nouveau » par tr() + diode, ni orange ni pastille ; clés en fr/en/es/it/de.
//  `--prouve` : chaque mutation doit rendre un rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { pathToFileURL } = require('node:url');
const racine = path.join(__dirname, '..');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');

const stockage = (casse = false) => { const m = new Map(); return { getItem: (k) => { if (casse) throw new Error('refus'); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { if (casse) throw new Error('refus'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k), m }; };
const J = 24 * 3600e3;

async function verifier(dir, src) {
  const rouges = [];
  const ok = (c, m) => { if (!c) rouges.push(m); };
  const M = await import(pathToFileURL(path.join(dir, 'nouveaute.js')).href + '?t=' + Math.random());
  const T0 = Date.parse('2026-12-21T10:00:00Z');
  const G = 'achats';
  const vieux = Array.from({ length: 1800 }, (_, i) => ({ id: String(1000 + i), t: T0 - (i + 3) * J }));
  // N2 — pas amorcé : rien
  ok(M.nouveaux(null, G, vieux).size === 0 && M.nouveaux({ v: 1, depuis: {}, vus: {} }, G, vieux).size === 0, 'N2 : genre pas amorcé ⇒ rien d’allumé');
  // N1 / N3 / N4 / N5
  { let r = M.amorcer(null, G, T0);
    ok(!!r && M.nouveaux(r, G, vieux).size === 0, `N1 : l'amorce n'allume rien de ce qui existe`);
    const neuf = { id: '9001', t: T0 + 3600e3 }, tard = { id: '9002', t: T0 - 40 * J }, sansDate = { id: '9003', t: null };
    const n2 = M.nouveaux(r, G, [neuf, tard, sansDate, ...vieux]);
    ok(n2.has('9001'), 'N3 : un achat fait après l’amorce s’allume');
    ok(!n2.has('9002'), 'N3 : un vieil achat arrivé tard (compte relu) ne s’allume pas');
    ok(!n2.has('9003'), 'N4 : un achat sans date fiable ne s’allume pas');
    ok(n2.size === 1, `N3 : rien d'autre ne s'allume (${n2.size})`);
    const r2 = M.marquerVus(r, G, [neuf], T0 + 3 * 3600e3) || r;
    ok(!M.nouveaux(r2, G, [neuf]).has('9001'), 'N5 : vu ⇒ éteint');
    ok(M.nouveaux(r2, 'ventes', [neuf]).size === 0, 'N5 : un autre genre n’est pas touché'); }
  // N6
  { let n = null; try { n = M.nouveaux('{pas du json', G, vieux); } catch (_) { n = null; }
    ok(n && n.size === 0, 'N6 : registre illisible ⇒ rien d’allumé, aucune erreur'); }

  if (src) {
    // B1 — la fonction de tri d'AchatsV3, exécutée
    const v3 = src.v3;
    // (21 déc., refonte) le bloc va de `tRecent` à la fin de `trier` (date d'achat, anciens, arrivés, finalisés, prix).
    const m = /const tRecent = [\s\S]*?\n\s*const trier = [\s\S]*?parDate\(a, b\)\)\);/.exec(v3);
    ok(!!m, 'B1 : le tri « Récents » d’AchatsV3 est trouvé');
    if (m) {
      // eslint-disable-next-line no-new-func
      const trier = new Function('tri', m[0] + '\n return trier;')('recent');
      const r = trier([{ cle: 'a', t: T0 - J }, { cle: 'b', t: 0 }, { cle: 'c', t: T0 }]).map((x) => x.cle).join('');
      ok(r === 'bca', `B1 : un achat sans date vient en tête, puis du plus récent au plus ancien (${r})`);
      const mk = (cle, t, arr, fin) => ({ cle, t, ligne: { arriveLeMs: arr, finalise: fin } });
      const L = [mk('a', T0 - 3 * J, 0, true), mk('b', T0 - J, T0, false), mk('c', T0, 0, false), mk('d', 0, 0, false), mk('e', T0 - 2 * J, T0 - J, true)];
      const f = (tri) => new Function('tri', m[0] + '\n return trier;')(tri)(L).map((x) => x.cle).join('');
      ok(f('ancien') === 'aebcd', `B1 : « Plus anciens » : par date d'achat lue, sans date au bout (${f('ancien')})`);
      ok(f('arrive') === 'bedca', `B1 : « Arrivés récemment » : la date d'arrivée LUE, puis le reste par date d'achat (${f('arrive')})`);
      ok(f('finalise') === 'eabdc', `B1 : « Finalisés récents » : finalisés d'abord (arrivée lue, puis achat), puis le reste (${f('finalise')})`);
    }
    const vit = sansCommentaires(src.vitrine), compta = sansCommentaires(src.compta), v3s = sansCommentaires(v3);
    ok(/useNouveautes\('achats', itemsNeufs\)/.test(vit) && /id: String\(t\.cle\), compte: [^,]+, date: Number\(t\.t\) > 0 \? Number\(t\.t\) : null/.test(vit) && /itemsNeufs = [^\n]*id: x\.id, t: tempsAchats\.get\(x\.id\) \|\| null/.test(vit) && !/updated_at/.test(vit), 'B2 : la vitrine allume par le registre partagé (n° de transaction, entrée dans VRM)');
    ok(/<MarqueNouveau genre="achats" id=\{String\(t\.cle\)\}/.test(v3s) && /from '\.\.\/\.\.\/vu\/Nouveaute\.jsx'/.test(v3s), 'B2 : la rangée porte la marque partagée (vu noté pour tous les appareils)');
    ok(/lecture=\{lectureV\}/.test(compta) && /complet: luV && !buys\.loading && koV === 0/.test(compta), 'B2 : Comptabilité passe owner et la lecture (complète seulement sans compte en panne)');
    ok(/data-av-lecture=/.test(v3s) && /lecture && !lecture\.complet/.test(v3s), 'B2 : une liste pas finie se dit');
    ok(/'data-av-nouveau': '1'/.test(v3s), 'B3 : la rangée nouvelle est marquée (surbrillance)');
    const css = src.css.slice(src.css.lastIndexOf('/*', src.css.indexOf('UN ACHAT NOUVEAU'))).replace(/\/\*[\s\S]*?\*\//g, '');
    ok(/width: 6px; height: 6px/.test(css) && !/orange|#f[0-9a-f]{2}[0-9]{3}|ambre/i.test(css), 'B3 : diode de 6 px, aucun orange');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const t = src.i18n[l] || '';
      ok(['av3.nouveauxN', 'av3.lecture.enCours', 'av3.lecture.partielle'].every((k) => t.includes(`"${k}"`)), `B3 : les clés en ${l}`);
    }
  }
  return rouges;
}

const lire = (p) => fs.readFileSync(path.join(racine, p), 'utf8');
const sources = () => ({ v3: lire('src/natif/ecrans/AchatsV3.jsx'), vitrine: lire('src/natif/ecrans/AchatsVitrine.jsx'), compta: lire('src/ecrans/Comptabilite.jsx'), css: lire('src/natif/ecrans/achats-v3.css'),
  i18n: Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map((l) => { try { return [l, lire(`src/i18n/langues/${l}/ongletsV3.js`)]; } catch (_) { return [l, '']; } })) });
const arbre = (mut) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'achnouv-'));
  let t = ''; try { t = lire('src/vu/nouveaute.js'); } catch (_) { t = 'export const nouveaux=()=>new Set(); export const amorcer=()=>null; export const marquerVus=()=>null;'; }
  if (mut && mut.f === 'module') { if (!t.includes(mut.de)) throw new Error('mutation introuvable : ' + mut.nom); t = t.replace(mut.de, mut.vers); }
  fs.writeFileSync(path.join(d, 'nouveaute.js'), t); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  return d;
};

(async () => {
  const S = sources();
  const r = await verifier(arbre(), S);
  if (r.length) { console.log('ROUGE — ' + r.length + ' :'); r.forEach((x) => console.log('  ✗ ' + x)); }
  else console.log('VERT — audit-achats-nouveaux : nouveaux allumés jusqu’à être vus, liste pas finie dite, sans date en tête.');
  if (process.argv.includes('--prouve')) {
    const MUT = [
      { nom: 'l’amorce oubliée : tout s’allume', f: 'module', de: 'if (t <= depuis) return false;', vers: '' },
      { nom: 'sans date allumé (daté « maintenant » par la vitrine)', f: 'src', apply: (S) => ({ ...S, vitrine: S.vitrine.replace('Number(t.t) > 0 ? Number(t.t) : null', 'Number(t.t) > 0 ? Number(t.t) : Date.now()') }) },
      { nom: 'vu jamais pris en compte', f: 'module', de: 'return !(Number.isFinite(vu) && t <= vu);', vers: 'return true;' },
      { nom: 'la vitrine lit updated_at', f: 'src', apply: (S) => ({ ...S, vitrine: S.vitrine.replace('date: Number(t.t) > 0 ? Number(t.t) : null', 'date: t.updated_at') }) },
      { nom: 'tri : sans date au bout', f: 'src', apply: (S) => ({ ...S, v3: S.v3.replace('(Number(x.t) > 0 ? Number(x.t) : Infinity)', '(Number(x.t) || 0)') }) },
      { nom: 'lecture complète malgré un compte en panne', f: 'src', apply: (S) => ({ ...S, compta: S.compta.replace('complet: luV && !buys.loading && koV === 0', 'complet: luV') }) },
    ];
    let e = 0;
    for (const m of MUT) {
      const rr = m.f === 'src' ? await verifier(arbre(), m.apply(S)) : await verifier(arbre(m), S);
      console.log((rr.length ? '  ✓ rouge' : '  ✗ RESTE VERT') + ' — « ' + m.nom + ' »' + (rr.length ? ' (' + rr[0] + ')' : ''));
      if (!rr.length) e++;
    }
    if (e) { console.log('PREUVE ÉCHOUÉE'); process.exit(1); }
  }
  process.exit(r.length ? 1 : 0);
})().catch((x) => { console.error(x); process.exit(2); });
