// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'APP ET L'EXTENSION OUVERTES ENSEMBLE NE GASPILLENT PAS LES DONNÉES (31 déc.)
//  Julien : « il faut bien faire attention que ça ne gaspille pas trop de données, le fait d'avoir à la fois l'extension
//  et l'application qui affichent les données ». Récit et chiffres : docs/passation/2026-12-31-donnees-app-extension.md.
//      node scripts/audit-donnees-ensemble.cjs [--mutations] [--app bilan.json]
//
//  Le VRAI background.js (scripts/_fond-vm.cjs, via scripts/mesure-charge-extension.cjs), un vendeur au volume réel
//  (`main` ≈ 200 Ko, dont ~130 Ko de fiches), un onglet vinted.fr ouvert, 30 minutes d'alarmes jouées ; l'app vrm.center
//  ouverte à côté = son battement de 20 s (`favorisEtat`, onMessageExternal). Ce qui est COMPTÉ : chaque requête vers
//  Supabase (nombre, octets reçus), vers Vinted et vers vrm.center/api. Données inventées, aucun réseau.
//   A · extension seule : budget de requêtes et d'octets reçus par 30 min ;
//   B · app ouverte, posée (aucun geste) : budget — son battement ne tient plus l'extension au rythme rapide ;
//   C · app ouverte, touchée sans arrêt : budget (le rythme d'avant reste, c'est le pire cas permis) ;
//   D · une app d'AVANT (battement sans `geste`) réveille toujours l'extension (rien n'a changé pour elle) ;
//   E · aucune requête Vinted de plus quand l'app est ouverte (le budget de lecture de Vinted n'est pas touché) ;
//   F · une ligne de capture identique n'est pas réécrite (5.634, <ecriture-si-change>), une ligne changée l'est ;
//   G · le moteur des offres ALLUMÉ lit toujours ses fiches (l'interrupteur ne coupe rien d'autre).
//  `--app bilan.json` : le bilan de scripts/bancs/charge-navigateur.cjs (BANC_SORTIE, BANC_VOLUME=reel) — ajoute l'app
//  (ouverture + 30 min visibles) et le total « les deux ouverts ».
//  `--mutations` : chaque économie réaffaiblie (interrupteur des offres ôté, battement qui réveille toujours, écriture
//  identique qui repart) ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { mesurer } = require('./mesure-charge-extension.cjs');
const { faireFond } = require('./_fond-vm.cjs');
const argv = process.argv;
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');   // AUDIT_RACINE=<arbre> : la preuve sur le code d'AVANT (§6.1)
const SRC = path.join(RACINE, 'vinted-sync-extension', 'background.js');

// Les budgets : les chiffres MESURÉS le 31 déc. après le lot (30 min jouées, trois passages : A 153 · 18,2 Ko ;
// B 199–201 · 27,0–27,3 Ko ; C 286–287 · 37,5–38,0 Ko), + ~5 % pour le jeu des minuteries.
// Avant le lot (même scénario) : A 153 req · 515 Ko ; B et C 287 req · 534 Ko (l'app tenait l'extension au rythme rapide).
const BUDGET = {
  seule: { req: 161, ko: 20 },
  posee: { req: 211, ko: 29 },
  active: { req: 302, ko: 40 },
};
const MI = 0.5;   // heures jouées

let ko = 0;
const dit = (bon, quoi, detail) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const kiB = (n) => n / 1024;

async function scenarios(src) {
  const seule = await mesurer(src, { app: false, heures: MI });
  const posee = await mesurer(src, { app: true, heures: MI });
  const active = await mesurer(src, { app: true, heures: MI, gesteMin: 0 });
  const ancienne = await mesurer(src, { app: true, heures: MI, ancienne: true });
  return { seule, posee, active, ancienne };
}
const resume = (r) => `${r.supabase} req · ${kiB(r.supabaseOctetsRecus).toFixed(1)} Ko reçus · ${kiB(r.supabaseOctetsEnvoyes).toFixed(1)} Ko envoyés · Vinted ${r.vinted} · vrm.center ${r.vrmApi}`;

// F — l'écriture identique (le vrai `supabaseUpsert`).
async function ecritureIdentique(src) {
  const F = faireFond({ src, connecte: '424242', lignes: {} });
  const data = (n) => ({ type: 'listings', uid: '424242', domain: 'www.vinted.fr', capturedAt: new Date().toISOString(), payload: { items: Array.from({ length: n }, (_, i) => ({ id: 1000 + i, title: 'Article inventé ' + i })) }, nItems: n });
  const posts = () => (F.j.posts || []).filter((l) => String(l).includes('harvest_424242_listings')).length;
  const r1 = await F.ctx.supabaseUpsert('app_data', [{ id: 'harvest_424242_listings', data: data(3) }], 'id', null, { identique: true });
  const p1 = posts();
  await new Promise((r) => setTimeout(r, 30));
  const r2 = await F.ctx.supabaseUpsert('app_data', [{ id: 'harvest_424242_listings', data: data(3) }], 'id', null, { identique: true });
  const p2 = posts();
  const r3 = await F.ctx.supabaseUpsert('app_data', [{ id: 'harvest_424242_listings', data: data(4) }], 'id', null, { identique: true });
  const p3 = posts();
  return { r1, r2, r3, p1, p2, p3 };
}

// G — le moteur des offres allumé : ses fiches sont toujours lues.
async function moteurAllume(src) {
  const F = faireFond({ src, connecte: '424242', lignes: { main: { rev: 4, vinted_offres_auto: true, vinted_annonce_numeros: { 9100000001: { n: '1', min: '40' } } }, vrm_reglages_auto: { rev: 1, cles: {} } } });
  const lus = [];
  const avant = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => { const s = decodeURIComponent(String(u)); if (/supabase\.co\/rest\/v1\/app_data\?id=eq\.main/.test(s)) lus.push(s); return avant(u, o); };
  let fait = null; try { fait = await F.ctx.autoAccepterOffresUnPassage('424242', null); } catch (e) { fait = 'leve:' + (e && e.message); }
  return { fiches: lus.some((s) => /vinted_annonce_numeros/.test(s)), fait };
}

function juger(m, etiquette) {
  console.log(`\n${etiquette}`);
  console.log(`  A extension seule (30 min) : ${resume(m.seule)}`);
  console.log(`  B app posée à côté          : ${resume(m.posee)}`);
  console.log(`  C app touchée sans arrêt    : ${resume(m.active)}`);
  console.log(`  D app d'avant (sans geste)  : ${resume(m.ancienne)}`);
  for (const [k, nom] of [['seule', 'A extension seule'], ['posee', 'B app posée'], ['active', 'C app touchée']]) {
    const r = m[k], b = BUDGET[k];
    dit(r.supabase <= b.req, `${nom} : au plus ${b.req} requêtes Supabase par 30 min`, String(r.supabase));
    dit(kiB(r.supabaseOctetsRecus) <= b.ko, `${nom} : au plus ${b.ko} Ko reçus de Supabase par 30 min`, kiB(r.supabaseOctetsRecus).toFixed(1) + ' Ko');
  }
  dit(m.posee.supabase < m.active.supabase, 'B < C : une app posée coûte moins qu’une app touchée', `${m.posee.supabase} < ${m.active.supabase}`);
  dit(m.ancienne.supabase >= m.active.supabase - 10, 'D une app d’avant (battement sans `geste`) réveille comme avant', `${m.ancienne.supabase} ≈ ${m.active.supabase}`);
  dit(m.posee.vinted <= m.seule.vinted && m.active.vinted <= m.seule.vinted, 'E l’app ouverte n’ajoute aucune requête Vinted', `seule ${m.seule.vinted} · posée ${m.posee.vinted} · touchée ${m.active.vinted}`);
}

async function mutant(nom, remplacer) {
  const src0 = fs.readFileSync(SRC, 'utf8');
  const src1 = remplacer(src0);
  if (src1 === src0) { dit(false, `mutation « ${nom} » : le motif à réaffaiblir est introuvable`); return null; }
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || require('os').tmpdir(), 'donnees-mut-'));
  const p = path.join(dir, 'background.js'); fs.writeFileSync(p, src1);
  return p;
}

(async () => {
  console.log('Source : ' + path.relative(process.cwd(), SRC));
  const m = await scenarios(SRC);
  juger(m, '── Extension (le vrai background.js, 30 min jouées)');

  console.log('\n── F · écriture identique (5.634)');
  const f = await ecritureIdentique(SRC);
  dit(f.p1 === 1, 'F la première écriture part', `${f.p1} POST`);
  dit(f.r2 === 'identique' && f.p2 === f.p1, 'F la même ligne réécrite à l’identique ne repart pas', `rendu ${JSON.stringify(f.r2)}, ${f.p2 - f.p1} POST de plus`);
  dit(f.p3 === f.p2 + 1, 'F une ligne CHANGÉE repart', `${f.p3 - f.p2} POST`);

  console.log('\n── G · moteur des offres allumé');
  const g = await moteurAllume(SRC);
  dit(g.fiches, 'G allumé : ses fiches (prix mini) sont lues comme avant', `rendu ${JSON.stringify(g.fait)}`);

  // L'app (le banc du navigateur), si son bilan est donné.
  const ia = argv.indexOf('--app');
  if (ia > 0 && argv[ia + 1] && fs.existsSync(argv[ia + 1])) {
    const b = JSON.parse(fs.readFileSync(argv[ia + 1], 'utf8'));
    console.log('\n── App (scripts/bancs/charge-navigateur.cjs, bilan donné) + extension, 30 min');
    for (const [k, e] of Object.entries(b.ecrans || {})) {
      const req = e.ouverture + Math.round(e.visibleParMinute * 30), oct = (e.octets ? e.octets.ouverture + 3 * e.octets.visible : 0);
      const ext = /:prouve$/.test(k) ? m.posee : m.posee;
      console.log(`  ${k} : app ${req} req · ${kiB(oct).toFixed(1)} Ko ; + extension (app posée) ${ext.supabase} req · ${kiB(ext.supabaseOctetsRecus).toFixed(1)} Ko ⇒ ${req + ext.supabase} req · ${kiB(oct + ext.supabaseOctetsRecus).toFixed(1)} Ko`);
    }
  }

  if (argv.includes('--mutations')) {
    console.log('\n── Mutations (chaque économie réaffaiblie doit rougir)');
    const avant = ko;
    const essais = [
      ['interrupteur des offres ôté', (s) => s.replace('if (opts && opts.siAllume) {', 'if (false) {'), (r) => kiB(r.seule.supabaseOctetsRecus) > BUDGET.seule.ko],
      ['le battement sans geste réveille quand même', (s) => s.replace('function battementSansGeste(msg) {', 'function battementSansGeste(msg) { return false;'), (r) => r.posee.supabase > BUDGET.posee.req],
    ];
    for (const [nom, rempl, rouge] of essais) {
      const p = await mutant(nom, rempl); if (!p) continue;
      const r = await scenarios(p);
      const ok = rouge(r);
      console.log(`  ${ok ? '✅' : '❌'} « ${nom} » ⇒ hors budget (${resume(nom.startsWith('interrupteur') ? r.seule : r.posee)})`);
      if (!ok) ko++;
    }
    {
      const p = await mutant('écriture identique qui repart', (s) => s.replace('async function lignesIdentiques(list, owner) {', 'async function lignesIdentiques(list, owner) { return null;'));
      if (p) { const f2 = await ecritureIdentique(p); const ok = f2.p2 > f2.p1; console.log(`  ${ok ? '✅' : '❌'} « écriture identique qui repart » ⇒ F rougit (${f2.p2 - f2.p1} POST de plus)`); if (!ok) ko++; }
    }
    if (ko === avant) console.log('  (les mutations rougissent toutes)');
  }

  console.log(ko ? `\n❌ audit-donnees-ensemble : ${ko} contrôle(s) en échec` : '\n✅ audit-donnees-ensemble : app et extension ouvertes ensemble restent dans leur budget de données');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
