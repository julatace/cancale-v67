#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE LIEU EXACT D'UN POINT « À RETIRER » (22 déc. 2026, retrait-lieu-exact)
//  Cas INVENTÉS (le dépôt est public). EXÉCUTE la vraie règle serveur (api/_lib/suivi-colis.js `fusionTransporteur`,
//  `rappelsRetraitDuJour`) et la règle de l'écran (src/colis/lieuExact.js, src/contenuColis.js `limiteDuColis`).
//   L1  le lieu : nom, rue, code postal + ville, horaires LUS ; « pas lu » nommé (`manque`) ; la source
//   L2  « Itinéraire » : Plans sur Apple, Google Maps ailleurs, sans clé ; JAMAIS sur un nom seul (adresse lue exigée)
//   L3  le point du transporteur lu APRÈS l'e-mail gagne (codes postaux différents), l'écart est gardé ; plus ancien ⇒ l'e-mail
//       garde le sien, l'écart est gardé quand même ; même code postal ou pas de code postal ⇒ aucun écart deviné
//   L4  deux dates limites écrites (e-mail, site) : LA PLUS TÔT gagne (27 déc., audit : jamais trop tard) ; source et écart gardés ; « vers le » ne remplace rien
//   L5  le rappel part la veille de la date retenue ; passée alors que le site dit le colis encore là ⇒ la veille de celle du site aussi
//   L6  l'écran : `LieuDuPoint` monté sous l'en-tête de chaque point, les textes « pas lu » passent par tr() (5 langues)
//  `--prouve` : chaque mutation doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'transporteur-jamais': ['api/_lib/suivi-colis.js', 'if (trFraisL) { out.lieu = lieuTransp(t); out.lieuDuTransporteur = true; }', ''],
  'ecart-tu': ['api/_lib/suivi-colis.js', "out.lieuEcart = { email: String(l.lieu).slice(0, 200)", "({ email: String(l.lieu).slice(0, 200)"],
  'itineraire-nom-seul': ['src/colis/lieuExact.js', "const cible = r || (adresseLue ? [propre(p.nom), adresse].filter(Boolean).join(', ') : '');", "const cible = r || [propre(p.nom), adresse].filter(Boolean).join(', ');"],
  'pas-lu-muet': ['src/colis/lieuExact.js', "if (!rueAff && !cpVille) manque.push('adresse');", ''],
  'source-perdue': ['src/colis/lieuExact.js', "if ((x && x.lieuComplete === 'transporteur') || (t && (t.lieuSource === 'transporteur' || t.lieuDuTransporteur))) return 'transporteur';", ''],
  'complete-ignore': ['src/colis/lieuExact.js', "(x && x.lieuComplete === 'transporteur') || ", ''],
  'limite-email-toujours': ['api/_lib/suivi-colis.js', 'if (trFrais) { out.limite = t.limite; out.limiteDuTransporteur = true; out.limiteAt = t.limiteAt || null; }', ''],
  'ecran-sans-lieu': ['src/natif/ecrans/AchatsV3.jsx', '      <LieuDuPoint gp={gp} nomTransp={nomTransp}/>\n', ''],
  // (23 déc., « je sais toujours pas où aller »)
  'nom-ville-reseau': ['src/colis/lieuExact.js', "if (!e.commerce || !e.ville || e.manque) return '';", "if (!e.ville) return '';"],
  'nom-ville-ecart': ['src/colis/lieuExact.js', "if (ecartsDuPoint(g).some((x) => x.sorte === 'lieu')) return '';", ''],
  'ville-adresse': ['src/colis/lieuExact.js', "if (!rueAff && !cp) cpVille = '';", ''],
  'suivi-google': ['src/colis/lieuExact.js', 'if (l && l.site) return', 'if (l) return'],
};
if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-lieu-exact-'));
    for (const x of ['api', 'src', 'scripts', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    const src = fs.readFileSync(path.join(t, f), 'utf8');
    if (!src.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${f}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    const r = spawnSync(process.execPath, [path.join(t, 'scripts', path.basename(__filename))], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
    const rouges = (String(r.stdout).match(/^❌/gm) || []).length;
    const tombe = r.status !== 0 && rouges > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}

let verts = 0, rouges = 0;
const dit = (ok, nom, detail = '') => { if (ok) { verts++; console.log(`✅ ${nom}`); } else { rouges++; console.log(`❌ ${nom}${detail ? `\n     ${detail}` : ''}`); } };
const J = (x) => { try { return JSON.stringify(x).slice(0, 500); } catch (_) { return String(x); } };
const imp = (p) => import('file://' + path.join(R, p));
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  let L, S, C;
  try { L = await imp('src/colis/lieuExact.js'); S = await imp('api/_lib/suivi-colis.js'); C = await imp('src/contenuColis.js'); }
  catch (e) { dit(false, 'les modules se chargent', String(e && e.message)); console.log(`\naudit-retrait-lieu-exact : ${verts} vert(s), ${rouges} rouge(s)`); process.exit(1); }

  console.log('§L1 le lieu, sa source, ce qui manque');
  const gEmail = { p: { nom: 'TABAC EXEMPLE', rue: '5 Rue Exemple', cp: '67000', ville: 'STRASBOURG' }, colis: [{ src: { t: { lieu: 'TABAC EXEMPLE, 5 Rue Exemple, 67000 Strasbourg', lieuSource: 'email' } } }] };
  const a = L.lieuExactDuPoint(gEmail, { horaires: 'ouvert maintenant · ferme à 19 h' });
  dit(a.nom === 'TABAC EXEMPLE' && a.rue === '5 Rue Exemple' && a.cpVille === '67000 Strasbourg' && a.horaires === 'ouvert maintenant · ferme à 19 h' && !a.manque.length, 'L1 nom du commerce, rue, code postal et ville, horaires lus', J(a));
  dit(a.source === 'email', 'L1 la source : l’e-mail', a.source);
  const gTr = { p: { nom: 'CONSIGNE EXEMPLE', rue: '', cp: '13002', ville: 'Marseille' }, colis: [{ src: { t: { lieu: 'x', lieuSource: 'transporteur' } } }] };
  dit(L.lieuExactDuPoint(gTr).source === 'transporteur', 'L1 la source : le site du transporteur');
  dit(L.lieuExactDuPoint({ p: { nom: 'X', cp: '59000' }, colis: [{ lieuComplete: 'transporteur', src: { t: { lieu: 'DPD Pickup' } } }] }).source === 'transporteur', 'L1 un nom complété par le suivi du transporteur (`lieuComplete`) se dit « transporteur », pas « e-mail »');
  dit(L.lieuExactDuPoint({ p: { nom: 'X', cp: '59000', ville: 'Lille' }, colis: [{ src: { o: { transaction_id: 1 } } }] }).source === 'vinted', 'L1 la source : Vinted');
  const b = L.lieuExactDuPoint({ p: { nom: 'Super U' }, colis: [] });
  dit(b.manque.includes('adresse') && b.manque.includes('horaires') && b.source === null, 'L1 rien de lu ⇒ « adresse pas lue », « horaires pas lus » NOMMÉS, source « aucune »', J(b));
  dit(L.lieuExactDuPoint({ inconnu: true, p: null }).manque.length === 2, 'L1 point inconnu ⇒ tout manque, rien inventé');

  console.log('§L2 Itinéraire');
  const gg = L.lienItineraireLieu(gEmail.p), ap = L.lienItineraireLieu(gEmail.p, { apple: true });
  dit(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/.test(gg) && decodeURIComponent(gg).includes('5 Rue Exemple') && /^https:\/\/maps\.apple\.com\/\?daddr=/.test(ap), 'L2 un lien universel : Google Maps, Plans sur Apple ; aucune clé', gg);
  dit(!/key=|api_key|AIza/.test(gg + ap), 'L2 aucune clé dans le lien');
  dit(L.lienItineraireLieu({ nom: 'Super U' }) === '' && L.lienItineraireLieu({ nom: 'Super U', ville: 'Lille' }) === '', 'L2 un nom seul (même avec la ville) ⇒ AUCUN itinéraire : jamais deviné');
  dit(/destination=50\.6%2C3\.06/.test(L.lienItineraireLieu({ nom: 'x', repere: { lat: 50.6, lon: 3.06 } })), 'L2 un repère sûr passe en premier');

  console.log('§L2b (23 déc.) Adresse pas reçue : le suivi du transporteur, Itinéraire sur « Commerce, Ville » sans ambiguïté');
  { const gNV = { p: { nom: 'LIBRAIRIE EXEMPLE', ville: 'GOVILLE' }, colis: [{ suiviColis: 'VGS0000099000208', transporteur: 'vinted', src: { t: { lieu: 'LIBRAIRIE EXEMPLE', carrier: 'vinted' } } }] };
    const nv = L.lieuExactDuPoint(gNV), nvA = L.lieuExactDuPoint(gNV, { apple: true });
    dit(nv.manque.includes('adresse') && !nv.cpVille && nv.itineraireSur === 'nom-ville' && decodeURIComponent(nv.itineraire).endsWith('destination=LIBRAIRIE EXEMPLE, Goville') && /^https:\/\/maps\.apple\.com\/\?daddr=/.test(nvA.itineraire),
      'L2b commerce + ville lus, sans rue ni code postal : « Adresse pas reçue » (la ville seule n’est pas une adresse) et Itinéraire sur « Commerce, Ville »', J(nv));
    dit(nv.suivi && nv.suivi.url === 'https://vintedgo.com/fr/tracking/VGS0000099000208', 'L2b le geste : la page de suivi DU TRANSPORTEUR, sur le n° de CE colis', J(nv.suivi));
    dit(L.lieuExactDuPoint({ p: { nom: 'Point Chronopost', ville: 'GOVILLE' }, colis: [] }).itineraire === '', 'L2b un nom de RÉSEAU (« Point Chronopost ») + ville ⇒ aucun itinéraire');
    dit(L.lieuExactDuPoint({ p: { nom: 'LIBRAIRIE EXEMPLE', ville: 'GOVILLE' }, colis: [{ src: { t: { lieu: 'x', lieuEcart: { email: 'A, 1 rue X', transporteur: 'B, 2 rue Y', gagne: 'transporteur' } } } }] }).itineraire === '',
      'L2b l’e-mail et le transporteur se contredisent sur le lieu ⇒ aucun itinéraire sur le nom');
    dit(L.suiviDuPoint({ colis: [{ suiviColis: 'ABC123456', transporteur: 'autre' }] }) === null && L.suiviDuPoint({ colis: [{ suiviColis: '05212345678901', transporteur: 'dpd' }] }) === null, 'L2b transporteur pas su, ou sans page de suivi connue (DPD) ⇒ aucun lien (jamais une recherche web présentée comme le transporteur)');
    dit(L.lieuExactDuPoint(gEmail).suivi === null, 'L2b adresse lue ⇒ pas de geste de suivi en plus'); }

  console.log('§L3 le point : le plus frais gagne, l’écart est dit');
  const M = Date.parse('2026-12-22T12:00:00Z');
  const ligne = { status: 'available', suivi: '41000082', carrier: 'mondialrelay', lieu: 'TABAC EXEMPLE, 5 Rue Exemple, 67000 Strasbourg', emailAt: '2026-12-20T09:00:00.000Z', receivedAt: '2026-12-20T09:00:00.000Z', arriveLe: '2026-12-20T09:00:00.000Z' };
  const tr = (lu, extra = {}) => ({ carrier: 'mondialrelay', suivi: '41000082', etat: 'disponible', etatAt: lu, lu, lieuNom: 'PRESSE EXEMPLE', lieuRue: '9 Quai Exemple', lieuCp: '13002', lieuVille: 'Marseille', ...extra });
  const f1 = S.fusionTransporteur(ligne, tr('2026-12-21T08:00:00.000Z'), M);
  dit(f1 && /13002/.test(f1.lieu) && f1.lieuSource === 'transporteur' && f1.lieuEcart && f1.lieuEcart.gagne === 'transporteur' && /67000/.test(f1.lieuEcart.email) && /13002/.test(f1.lieuEcart.transporteur), 'L3 transporteur lu APRÈS l’e-mail : son point gagne, l’écart est gardé (les deux)', J(f1 && { l: f1.lieu, s: f1.lieuSource, e: f1.lieuEcart }));
  const f2 = S.fusionTransporteur({ ...ligne, emailAt: '2026-12-21T10:00:00.000Z', receivedAt: '2026-12-21T10:00:00.000Z' }, tr('2026-12-21T08:00:00.000Z'), M);
  dit(f2 && /67000/.test(f2.lieu) && f2.lieuSource === 'email' && f2.lieuEcart && f2.lieuEcart.gagne === 'email', 'L3 e-mail plus récent : il garde son point, l’écart est gardé quand même', J(f2 && { l: f2.lieu, s: f2.lieuSource, e: f2.lieuEcart }));
  const f3 = S.fusionTransporteur(ligne, tr('2026-12-21T08:00:00.000Z', { lieuCp: '67000', lieuVille: 'Strasbourg' }), M);
  const f4 = S.fusionTransporteur(ligne, tr('2026-12-21T08:00:00.000Z', { lieuCp: '' }), M);
  dit(f3 && !f3.lieuEcart && f4 && !f4.lieuEcart && /67000/.test(f4.lieu), 'L3 même code postal, ou pas de code postal chez le transporteur ⇒ aucun écart deviné', J([f3 && f3.lieuEcart, f4 && f4.lieuEcart]));
  const ex = L.ecartsDuPoint({ colis: [{ src: { t: f1 } }] });
  dit(ex.length === 1 && ex[0].sorte === 'lieu' && ex[0].gagne === 'transporteur', 'L3 l’écran reçoit l’écart (sorte, deux valeurs, celle gardée)', J(ex));

  console.log('§L4 la date limite');
  const l4 = { ...ligne, limite: '2026-12-29' };
  const d1 = S.fusionTransporteur(l4, tr('2026-12-21T08:00:00.000Z', { lieuCp: '67000', limite: '2026-12-31', limiteSure: true }), M);
  dit(d1 && d1.limite === '2026-12-29' && d1.limiteSource === 'email' && d1.limiteEcart && d1.limiteEcart.transporteur === '2026-12-31' && d1.limiteEcart.gagne === 'email', 'L4 la date la plus tôt (e-mail) gagne ; écart gardé', J(d1 && { l: d1.limite, s: d1.limiteSource, e: d1.limiteEcart }));
  const d0 = S.fusionTransporteur(l4, tr('2026-12-21T08:00:00.000Z', { lieuCp: '67000', limite: '2026-12-27', limiteSure: true }), M);
  dit(d0 && d0.limite === '2026-12-27' && d0.limiteSource === 'transporteur' && d0.limiteEcart && d0.limiteEcart.gagne === 'transporteur', 'L4 la date la plus tôt (site) gagne ; écart gardé', J(d0 && { l: d0.limite, s: d0.limiteSource, e: d0.limiteEcart }));
  const d2 = S.fusionTransporteur(l4, tr('2026-12-21T08:00:00.000Z', { lieuCp: '67000', limite: '2026-12-31', limiteSure: false }), M);
  dit(d2 && d2.limite === '2026-12-29' && d2.limiteSource === 'email' && !d2.limiteEcart, 'L4 une date « vers le » ne remplace jamais une date écrite', J(d2 && { l: d2.limite, s: d2.limiteSource }));
  const lc = C.limiteDuColis({ limite: d0.limite, origine: d0.limiteSource, ecart: d0.limiteEcart });
  dit(lc.source === 'lue' && lc.origine === 'transporteur' && lc.ecart && lc.ecart.email === '2026-12-29', 'L4 la carte reçoit l’origine et l’écart de la date', J(lc));
  dit(C.limiteDuColis({}).source === 'inconnue', 'L4 pas lue ⇒ « inconnue » (l’écran dit « — »)');

  console.log('§L5 le rappel de la veille suit la vraie date limite');
  const t5 = tr('2026-12-21T08:00:00.000Z', { lieuCp: '67000', limite: '2026-12-31', limiteSure: true });
  const veille = (jour) => { const r = S.rappelsRetraitDuJour({ lignes: [l4], transp: [t5], maintenant: Date.parse(jour + 'T17:00:00Z'), aujourdhui: jour, jourCible: 1 }); return (r || []).filter((x) => x.etat === 'demain').map((x) => x.suivi); };
  const le28 = veille('2026-12-28'), le30 = veille('2026-12-30');
  dit(le28.includes('41000082') && le30.includes('41000082'), 'L5 « demain dernier jour » part la veille de la plus tôt (le 28) ; elle passée et le colis encore là, la veille de celle du site (le 30)', J({ le28, le30 }));

  console.log('§L6 l’écran');
  const av = sansCommentaires(fs.readFileSync(path.join(R, 'src/natif/ecrans/AchatsV3.jsx'), 'utf8'));
  dit(/<LieuDuPoint gp=\{gp\}( ordi=\{ordi\})?( nomTransp=\{nomTransp\})?( entete=[^\n]*)?\/>/.test(av) && /lieuExactDuPoint\(gp/.test(av), 'L6 chaque point « À retirer » monte `LieuDuPoint` sous son en-tête');
  dit(/tr\('(rle\.adressePasLue|r23\.adressePasRecue)'\)/.test(av) && /tr\('rle\.horairesPasLus'\)/.test(av) && /tr\('rle\.src\.'/.test(av) && /tr\('rle\.ecart\.'/.test(av), 'L6 « pas lu », la source et l’écart s’écrivent par tr()');
  const cles = ['rle.adressePasLue', 'rle.horairesPasLus', 'rle.src.transporteur', 'rle.src.email', 'rle.src.vinted', 'rle.ecart.lieu', 'rle.ecart.limite', 'rle.garde.transporteur', 'rle.garde.email', 'rle.itineraire'];
  const manquantes = [];
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) { const t = fs.readFileSync(path.join(R, 'src/i18n/langues', lg, 'retraitLieuExact.js'), 'utf8'); for (const k of cles) if (!t.includes(`"${k}"`)) manquantes.push(lg + ':' + k); }
  dit(!manquantes.length, 'L6 les textes existent dans les 5 langues', manquantes.join(' '));
  dit(/timeZone: 'Europe\/Paris'/.test(av), 'L6 une date d’écart se dit à l’heure de Paris');

  console.log(`\naudit-retrait-lieu-exact : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
