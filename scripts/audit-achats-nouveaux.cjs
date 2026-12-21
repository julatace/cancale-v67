// ════════════════════════════════════════════════════════════════════════════
//  ACHATS : LES NOUVEAUX EN SURBRILLANCE, LA LISTE PAS FINIE DITE, LES SANS DATE EN TÊTE (21 déc.)
//
//  Julien : « je vois pas les nouveaux achats », « j'ai vu 5 achats, puis mes 1 800 sont apparus », « tous les nouveaux
//  achats captés ne sont pas en surbrillance ». On EXÉCUTE src/achats/achatsNouveaux.js :
//   N1. la première liste COMPLÈTE pose le registre : rien ne s'allume (1 800 achats d'un coup, jamais) ;
//   N2. une liste INCOMPLÈTE ne pose rien (pas su ≠ rien de neuf) ;
//   N3. un achat capté ensuite s'allume ; un vieil achat arrivé tard (compte relu) ne s'allume pas ;
//   N4. un achat SANS date lue, absent du registre, s'allume (une date pas lue n'est pas une vieille date) ;
//   N5. vu (sa rangée à l'écran) ⇒ noté, éteint à l'ouverture suivante ; un registre d'un AUTRE compte VRM n'est pas lu ;
//   N6. stockage qui refuse la lecture ⇒ rien d'allumé, rien d'écrit.
//  Et le branchement (source, commentaires retirés) :
//   B1. « Récents » met un achat sans date EN TÊTE (avant : au bout de 1 800, derrière « Voir plus ») — exécuté sur la
//       fonction de tri extraite d'AchatsV3.jsx ;
//   B2. la vitrine reçoit `owner` et `lecture` (complet / en cours / comptes pas lus) et la dit (`data-av-lecture`) ;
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
  const M = await import(pathToFileURL(path.join(dir, 'achatsNouveaux.js')).href + '?t=' + Math.random());
  const T0 = Date.parse('2026-12-21T10:00:00Z');
  const vieux = Array.from({ length: 1800 }, (_, i) => ({ tx: String(1000 + i), t: T0 - (i + 3) * J }));
  // N2 — incomplète : rien posé
  { const st = stockage(); const n = M.nouveauxAchats(st, 'u1', vieux.slice(0, 5), { complet: false, maintenant: T0 });
    ok(n.size === 0 && st.getItem(M.CLE_ACHATS_VUS) == null, 'N2 : une liste incomplète ne pose aucun registre'); }
  // N1 / N3 / N4 / N5
  { const st = stockage();
    const n1 = M.nouveauxAchats(st, 'u1', vieux, { complet: true, maintenant: T0 });
    ok(n1.size === 0, `N1 : la première liste complète n'allume rien (${n1.size})`);
    const neuf = { tx: '9001', t: T0 + 3600e3 }, tard = { tx: '9002', t: T0 - 40 * J }, sansDate = { tx: '9003', t: 0 };
    const n2 = M.nouveauxAchats(st, 'u1', [neuf, tard, sansDate, ...vieux], { complet: true, maintenant: T0 + 2 * 3600e3 });
    ok(n2.has('9001'), 'N3 : un achat capté après s’allume');
    ok(!n2.has('9002'), 'N3 : un vieil achat arrivé tard (compte relu) ne s’allume pas');
    ok(n2.has('9003'), 'N4 : un achat sans date lue, jamais vu, s’allume');
    ok(n2.size === 2, `N3 : rien d'autre ne s'allume (${n2.size})`);
    // incomplète APRÈS le registre : les nouveaux s'allument quand même (le registre existe)
    const n2b = M.nouveauxAchats(st, 'u1', [neuf], { complet: false, maintenant: T0 + 2 * 3600e3 });
    ok(n2b.has('9001'), 'N3 : un nouvel achat s’allume même pendant une relecture');
    M.noterVus(st, 'u1', ['9001'], T0 + 3 * 3600e3);
    const n3 = M.nouveauxAchats(st, 'u1', [neuf, sansDate, ...vieux], { complet: true, maintenant: T0 + 4 * 3600e3 });
    ok(!n3.has('9001') && n3.has('9003'), 'N5 : vu ⇒ éteint à l’ouverture suivante ; pas vu ⇒ reste allumé');
    const autre = M.nouveauxAchats(st, 'u2', [neuf], { complet: false, maintenant: T0 });
    ok(autre.size === 0, 'N5 : le registre d’un autre compte VRM n’est pas lu'); }
  // N6
  { const st = stockage(true); let n = null; try { n = M.nouveauxAchats(st, 'u1', vieux, { complet: true }); } catch (_) { n = null; }
    ok(n && n.size === 0, 'N6 : stockage refusé ⇒ rien d’allumé, aucune erreur'); }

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
    ok(/nouveauxAchats\(/.test(vit) && /noterVus\(/.test(vit) && /IntersectionObserver/.test(vit), 'B2 : la vitrine allume et note « vu » à l’écran');
    ok(/owner=\{String\(\(AUTH\.user && AUTH\.user\.id\)/.test(compta) && /lecture=\{lectureV\}/.test(compta) && /complet: luV && !buys\.loading && koV === 0/.test(compta), 'B2 : Comptabilité passe owner et la lecture (complète seulement sans compte en panne)');
    ok(/data-av-lecture=/.test(v3s) && /lecture && !lecture\.complet/.test(v3s), 'B2 : une liste pas finie se dit');
    ok(/'data-av-nouveau': '1'/.test(v3s) && /tr\('av3\.nouveau'\)/.test(v3s), 'B3 : la marque « Nouveau » (tr) sur la rangée');
    const css = src.css.slice(src.css.lastIndexOf('/*', src.css.indexOf('UN ACHAT NOUVEAU'))).replace(/\/\*[\s\S]*?\*\//g, '');
    ok(/width: 6px; height: 6px/.test(css) && !/orange|#f[0-9a-f]{2}[0-9]{3}|ambre/i.test(css), 'B3 : diode de 6 px, aucun orange');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const t = src.i18n[l] || '';
      ok(['av3.nouveau', 'av3.nouveauxN', 'av3.lecture.enCours', 'av3.lecture.partielle'].every((k) => t.includes(`"${k}"`)), `B3 : les clés en ${l}`);
    }
  }
  return rouges;
}

const lire = (p) => fs.readFileSync(path.join(racine, p), 'utf8');
const sources = () => ({ v3: lire('src/natif/ecrans/AchatsV3.jsx'), vitrine: lire('src/natif/ecrans/AchatsVitrine.jsx'), compta: lire('src/ecrans/Comptabilite.jsx'), css: lire('src/natif/ecrans/achats-v3.css'),
  i18n: Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map((l) => { try { return [l, lire(`src/i18n/langues/${l}/ongletsV3.js`)]; } catch (_) { return [l, '']; } })) });
const arbre = (mut) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'achnouv-'));
  let t = ''; try { t = lire('src/achats/achatsNouveaux.js'); } catch (_) { t = 'export const nouveauxAchats=()=>new Set(); export const noterVus=()=>false; export const CLE_ACHATS_VUS="x";'; }
  if (mut && mut.f === 'module') { if (!t.includes(mut.de)) throw new Error('mutation introuvable : ' + mut.nom); t = t.replace(mut.de, mut.vers); }
  fs.writeFileSync(path.join(d, 'achatsNouveaux.js'), t); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  return d;
};

(async () => {
  const S = sources();
  const r = await verifier(arbre(), S);
  if (r.length) { console.log('ROUGE — ' + r.length + ' :'); r.forEach((x) => console.log('  ✗ ' + x)); }
  else console.log('VERT — audit-achats-nouveaux : nouveaux allumés jusqu’à être vus, liste pas finie dite, sans date en tête.');
  if (process.argv.includes('--prouve')) {
    const MUT = [
      { nom: 'registre posé sur une liste incomplète', f: 'module', de: 'if (!complet || !achats.length) return out;', vers: 'if (!achats.length) return out;' },
      { nom: 'vieux arrivés tard allumés', f: 'module', de: 'if (Number.isFinite(t) && t > 0 && t < seuil) continue;', vers: '' },
      { nom: 'sans date jamais allumé', f: 'module', de: 'if (Number.isFinite(t) && t > 0 && t < seuil) continue;', vers: 'if (!(t >= seuil)) continue;' },
      { nom: 'vu jamais noté', f: 'module', de: 'if (!r.vus[k]) { r.vus[k] = maintenant; n++; }', vers: '' },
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
