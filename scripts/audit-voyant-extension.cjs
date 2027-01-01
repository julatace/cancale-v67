// ════════════════════════════════════════════════════════════════════════════
//  LE VOYANT DE L'EXTENSION NE PROMET JAMAIS CE QUE LE BOUTON REFUSE (19 déc.)
//  Julien : « on ne voit pas quand l'extension est connectée […] on ne peut pas savoir les actions qu'on peut faire ».
//  Le voyant (src/etatExtension/) montre, compte par compte, des tuiles « ce que tu peux faire ». Chaque tuile DOIT être
//  le verdict de la porte (`peutAgir`, src/agir/peutAgir.js) pour CE compte et CE geste — jamais une promesse à part.
//  EXÉCUTÉ : la vraie règle (regle.js) et la vraie porte, servies de faits inventés (50 comptes « boutique » identiques,
//  versions, présences fraîches / vieilles / illisibles, arrêts, « Tout arrêter », restrictions), 600 tirages.
//  Mutation (`--mutation`) : trois affaiblissements de regle.js joués dans une copie, chacun doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const SRC = path.join(__dirname, '..', 'src');
const DIR = path.join(SRC, 'etatExtension');

const MUTATIONS = [
  ['ok: !!v.ok, verdict: v', 'ok: t.id === \'prix\' ? true : !!v.ok, verdict: v'],
  ["geste: '', ok: ouvert === true,", "geste: '', ok: ouvert !== false,"],
  ['const agit = tuiles.some((t) => t.ok && t.geste);', 'const agit = tuiles.some((t) => t.geste);'],
];

if (process.argv.includes('--mutation')) {
  let rouges = 0;
  MUTATIONS.forEach((m, i) => {
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUTATION_VOYANT: String(i) }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation ${i + 1} (${m[1].slice(0, 60)}…) ${rouge ? 'rougit' : 'RESTE VERTE'}`);
    if (rouge) rouges++;
  });
  console.log(rouges === MUTATIONS.length ? '✅ audit-voyant-extension --mutation : chaque affaiblissement rougit' : '❌ une mutation passe');
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (v, quoi, detail) => { if (v) { ok++; console.log('✅ ' + quoi); } else { ko++; console.log('❌ ' + quoi + (detail ? ' — ' + detail : '')); } };

async function charger() {
  const m = process.env.MUTATION_VOYANT;
  if (m === undefined) return import(pathToFileURL(path.join(DIR, 'regle.js')).href);
  const [a, b] = MUTATIONS[Number(m)];
  const code = fs.readFileSync(path.join(DIR, 'regle.js'), 'utf8');
  if (!code.includes(a)) { console.log('❌ mutation introuvable : ' + a); process.exit(1); }
  const f = path.join(DIR, `.regle-mutation-${process.pid}.mjs`);
  fs.writeFileSync(f, code.replace(a, b));
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });
  return import(pathToFileURL(f).href);
}

(async () => {
  let R, P, C;
  try {
    R = await charger();
    P = await import(pathToFileURL(path.join(SRC, 'agir', 'peutAgir.js')).href);
    C = await import(pathToFileURL(path.join(SRC, 'agir', 'court.js')).href);
  } catch (e) { dit(false, 'la règle du voyant existe (src/etatExtension/regle.js)', e && e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  const T = Date.now();
  const CAPS = { messagerie: '5.135.0', favoris: '5.217.0', republierpage: '5.277.0', baisseprix: '5.336.0', masquercarte: '5.409.0', vacances: '5.338.0', creervinted: '5.367.0',
    commande: '5.129.0', panneaucomplet: '5.410.0', lbcrepondre: '5.318.0', lbcprix: '5.368.0', lbcinterface: '5.416.0', lbcsupprime: '5.291.0', publication: '5.160.0',
    lbcecrireinteresses: '5.410.0', vcrepondre: '5.295.0', vcoffrerepondre: '5.319.0', vcprix: '5.368.0', vcpublier: '5.235.0', vcaimes: '5.393.0', adistance: '5.436.0', agirtout: '5.450.0', favorisdistance: '5.453.1', favorispilote: '5.453.1', accepteroffre: '5.453.1', vcaccepteroffre: '5.453.1', lbcaccepteroffre: '5.453.1', contreoffrepage: '5.453.1', lbccontreoffre: '5.453.1', vccontreoffre: '5.453.1', offreacheteur: '5.453.1', supprimervinted: '5.453.1', repubmain: '5.453.1', modifannonce: '5.453.1', repubmodes: '5.453.1' };
  const MOI = '0f0e0d0c-0000-4000-8000-000000000001';
  const UIDS = Array.from({ length: 50 }, (_, i) => String(41000001 + i));
  const A = UIDS[0], B = UIDS[1];
  const noms = { vinted: Object.fromEntries(UIDS.map((u) => [u, 'boutique'])), leboncoin: { lbcA: 'boutique', lbcB: 'boutique' }, vestiaire: { vcA: 'boutique', vcB: 'boutique' } };
  const ICI = 'aaaaaaaaaaaaaaaa', ORDI = 'bbbbbbbbbbbbbbbb';
  const presence = (id, comptes, ver = '5.453.1', age = 30000) => ({ id, atMs: T - age, allume: age < 180000, ver, nav: 'chrome', sys: 'mac', comptes, retenues: [], enCours: '', rt: '' });
  const extIci = (uidOnglet = A, version = '5.453.1') => ({ present: true, appelsFinis: true, installeeIci: true, version, plusieurs: [], perime: false,
    etat: { ok: true, vrm: { connecte: true, user_id: MOI, email: 'x@y.z' }, vinted: uidOnglet ? { uid: uidOnglet, login: 'boutique' } : null, ici: { appareil: ICI } } });
  const extAbsente = { present: false, appelsFinis: true, installeeIci: false, version: '', etat: undefined };
  const faits = (plus = {}) => ({ maintenant: T, attendue: '5.453.1', capacites: CAPS, telephone: false, brancheEnCours: false, moi: { id: MOI, email: 'x@y.z' },
    ext: extIci(), presences: [presence(ICI, [{ site: 'vinted', id: A, nom: 'boutique' }, { site: 'leboncoin', id: 'lbcA', nom: 'boutique' }, { site: 'vestiaire', id: 'vcA', nom: 'boutique' }])],
    appareils: [], toutArrete: null, ebay: { principal: true }, noms, ...plus });
  const comptesDe = (F) => { const out = []; for (const s of ['vinted', 'leboncoin', 'vestiaire']) for (const [id, nom] of Object.entries(F.noms[s] || {})) out.push({ site: s, id, nom }); return out; };

  // ── V1. Chaque tuile = le verdict de la porte, sur 600 tirages ────────────────────────────────────────────────
  let graine = 19122026;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const choisir = (l) => l[Math.floor(hasard() * l.length)];
  const VARIANTES = [
    () => ({}),
    () => ({ ext: extIci(choisir(UIDS)) }),
    () => ({ ext: extIci(A, choisir(['5.300.0', '5.440.0', '5.453.1', '5.700.0', ''])) }),
    () => ({ ext: extAbsente, presences: [presence(ORDI, [{ site: 'vinted', id: choisir(UIDS) }, { site: 'leboncoin', id: 'lbcB' }], choisir(['5.420.0', '5.448.0', '5.453.1']), choisir([20000, 200000, 600000]))] }),
    () => ({ ext: extAbsente, presences: choisir([null, undefined, []]) }),
    () => ({ toutArrete: { on: true, at: T } }),
    () => ({ appareils: [{ id: 'ext_appareil_' + ICI, depassee: choisir(['true', 'false']), arret: hasard() < 0.5 ? { site: 'vinted', code: 'captcha', at: T - 60000 } : undefined }] }),
    () => ({ restrictions: { [A]: { sorte: choisir(['restreint', 'banni']), jusqua: null, date: '' } } }),
    () => ({ ext: { ...extIci(A), etat: { ...extIci(A).etat, vrm: { connecte: true, user_id: 'autre-0000', email: 'z@z.z' } } }, presences: [] }),
    () => ({ telephone: true, ext: extAbsente, presences: [presence(ORDI, [{ site: 'vinted', id: B }, { site: 'vestiaire', id: 'vcB' }], '5.453.1')] }),
  ];
  let essais = 0, ecarts = [], lireFaux = 0, agitFaux = 0, familleFausse = 0, sansTuiles = 0;
  for (let n = 0; n < 600; n++) {
    let plus = {};
    for (let k = 0; k < 1 + Math.floor(hasard() * 3); k++) plus = { ...plus, ...choisir(VARIANTES)() };
    const F = faits(plus);
    const e = R.etatVoyant(F, { comptes: comptesDe(F), captures: { [`vinted:${A}`]: T - 720000, __sites: ['vinted'] }, maintenant: T });
    for (const c of e.comptes) {
      if (!c.tuiles.length) sansTuiles++;
      for (const t of c.tuiles) {
        essais++;
        if (t.geste) {
          const v = P.peutAgir(F, { site: c.site, compte: c.id, geste: t.geste });
          if (!!v.ok !== t.ok) ecarts.push(`${c.site}:${c.id} ${t.id} voyant=${t.ok} porte=${!!v.ok} (${v.raison || ''})`);
          if (C.familleCourte(v) !== t.famille) familleFausse++;
        } else if (t.ok !== (c.ouvert === true)) lireFaux++;
      }
      const agit = c.tuiles.some((t) => t.geste && P.peutAgir(F, { site: c.site, compte: c.id, geste: t.geste }).ok);
      if ((c.etat === 'agit') !== agit) agitFaux++;
    }
  }
  dit(ecarts.length === 0, `V1 chaque tuile à geste = le verdict de peutAgir (${essais} tuiles sur 600 tirages)`, ecarts.slice(0, 3).join(' | '));
  dit(familleFausse === 0, 'V2 la raison d’une tuile éteinte est la famille de SON verdict (familleCourte)', String(familleFausse));
  dit(lireFaux === 0, 'V3 la tuile « Lire » n’est allumée que si le compte est ouvert maintenant (vu, pas supposé)', String(lireFaux));
  dit(agitFaux === 0, 'V4 « tu peux agir » (diode verte) ⇔ au moins un geste accepté par la porte', String(agitFaux));
  dit(sansTuiles === 0, 'V5 chaque compte a ses tuiles');

  // ── V6–V9. Les quatre états, dits ───────────────────────────────────────────────────────────────────────────
  {
    const F = faits();
    const e = R.etatVoyant(F, { comptes: comptesDe(F), captures: { __sites: ['vinted'] }, maintenant: T });
    const a = e.comptes.find((c) => c.id === A), b = e.comptes.find((c) => c.id === B);
    dit(e.niveau === 'connecte' && a.etat === 'agit' && a.ouvert === true, 'V6 extension branchée, onglet sur A : « connectée », A peut agir', `${e.niveau}/${a && a.etat}`);
    dit(b && b.etat !== 'agit' && b.ouvert === false, 'V7 B (même nom « boutique », pas ouvert) : ni diode verte ni tuile promise', b && b.etat);
    dit(Array.isArray(R.TUILES_VOYANT.vinted) && ['republier', 'favoris', 'prix', 'offres', 'bordereaux', 'lire'].every((id) => R.TUILES_VOYANT.vinted.some((t) => t.id === id)), 'V8 Vinted : Republier, Favoris, Prix, Offres, Bordereaux, Lire');
    const Fp = faits({ ext: extAbsente, presences: null });
    const ep = R.etatVoyant(Fp, { comptes: comptesDe(Fp), captures: undefined, maintenant: T });
    dit(ep.niveau === 'passu' && ep.comptes.every((c) => c.etat !== 'agit' && c.lu === undefined), 'V9 présences illisibles : « pas su », aucune promesse, lecture « pas sue » (jamais « jamais lu »)', ep.niveau);
    const Fv = faits({ ext: extIci(A, '5.300.0') });
    const ev = R.etatVoyant(Fv, { comptes: comptesDe(Fv), captures: {}, maintenant: T });
    const av = ev.comptes.find((c) => c.id === A);
    dit(ev.niveau === 'retard' && av.tuiles.some((t) => !t.ok && t.famille === 'maj') && R.gesteDeblocage(av) === 'maj', 'V10 extension trop ancienne : « à mettre à jour », un geste qui l’attend ⇒ LE geste = mettre à jour (même si un autre passe)', `${ev.niveau}`);
    const Fe = faits({ ext: extAbsente, presences: [presence(ORDI, [{ site: 'vinted', id: B }], '5.453.1', 3 * 3600000)] });
    const ee = R.etatVoyant(Fe, { comptes: comptesDe(Fe), captures: {}, maintenant: T });
    dit(ee.niveau === 'eteint' && ee.vuAt === T - 3 * 3600000, 'V11 ordinateur éteint : « éteinte », vue il y a 3 h (l’instant de la présence)', `${ee.niveau}`);
  }

  // ── V12–V14. L'écran rend la règle, rien d'autre ; aucune couleur interdite ─────────────────────────────────
  {
    const jsx = ['VoyantExtension.jsx', 'FeuilleVoyant.jsx', 'RangeeCompte.jsx'].map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
    dit(/data-voyant-ok=\{t\.ok \?/.test(jsx) && !/peutAgir\s*\(/.test(jsx) && !/\bok\s*:(?!\s*tr\()/.test(jsx) /* `ok: tr(…)` : le mot du bouton d'une confirmation, pas un verdict */, 'V12 l’écran affiche `t.ok` de la règle et ne juge rien lui-même (aucun peutAgir, aucun `ok:` à part)');
    const css = ['voyant.css', 'feuille-voyant.css'].map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const couleurs = css.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b(?:red|orange|purple|violet)\b/gi) || [];
    dit(couleurs.length === 0, 'V13 voyant.css et feuille-voyant.css : aucune couleur en dur (jetons --n-* seulement : ni rouge, ni orange, ni violet)', couleurs.join(' '));
    dit(/min-height:\s*44px/.test(css) && !/\[data-voyant-forme="tete"\]\s*\{[^}]*\bwidth:/.test(css) && /\.n-voyant-relus\s*\{[^}]*height:\s*24px/.test(css),
      'V14 tailles FIXES : bouton 44 px de haut, en tête le rond de la tête (aucune largeur à lui : 3 ronds de 38 au plus), ligne d’Annonces 24 px (rien ne bouge)');
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (ko) console.log('❌ audit-voyant-extension : rouge'); else console.log('✅ audit-voyant-extension : le voyant ne promet que ce que la porte accepte');
  process.exit(ko ? 1 : 0);
})();
