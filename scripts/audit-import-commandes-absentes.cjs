// ════════════════════════════════════════════════════════════════════════
//  L'IMPORT DU PASSÉ NE REDEMANDE PAS UNE LISTE DE COMMANDES EN 404 (28 déc.)
//
//  Mesuré (rapport de l'observateur du 28 déc., formes seules) : 4 × 404 sur
//  `GET /api/v2/my_orders?type&page&per_page` en 6 h, en XHR de la page avec
//  accept + x-csrf-token + x-anon-id + locale — la forme de `vintedPage`, donc
//  de `vintedGet`. La moisson et les listes lisent la pause de 24 h posée sur
//  un 404 (`commandesEnPause`, 5.485) ; l'import du passé (`tickImport`) était
//  le seul appelant qui ne la lisait pas : il redemandait l'adresse retirée à
//  chaque passage.
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) :
//   A. ventes en pause (404 il y a 1 h) ⇒ AUCUNE requête `type=sold`, et les
//      achats sont lus jusqu'au bout ;
//   B. pas de pause, ventes en 404 ⇒ UNE requête `type=sold` sur plusieurs
//      passages (la pause est posée, puis tenue) ; les achats sont lus ;
//   C. pause de plus de 24 h ⇒ l'essai du jour part (une requête).
//  §6.1 : rouge sur le code d'avant (`--src <copie>`) et par MUTATION (`--mutations`).
//  Données inventées. Usage : node scripts/audit-import-commandes-absentes.cjs [--src f] [--mutations]
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const UID = '111';
const JOUR = 86400000;
const FINALISEE = "Commande finalisée - l'acheteur a validé la commande";
const T0 = Date.now() - 2 * 3600000;
const ACHATS = Array.from({ length: 150 }, (_, i) => ({ transaction_id: 900000 - i, title: 'Achat ' + i, status: FINALISEE, date: new Date(T0 - i * JOUR).toISOString() }));
const annonces = (n) => Array.from({ length: n }, (_, i) => ({ id: 7000 + i, title: 'Annonce ' + i, price: { amount: '50.0', currency_code: 'EUR' } }));
const LISTINGS_COMPLET = { nItems: 49, payload: { pagination: { total_entries: 49 }, items: annonces(49) } };
const PROFIL = { [`harvest_${UID}_profile`]: { payload: { user: { id: Number(UID) } } }, [`harvest_${UID}_listings`]: LISTINGS_COMPLET };
const autresRien = () => { const at = Date.now(); return { vrmLecturesDues: { [UID]: { versement: { reste: 0, at }, preuve: { reste: 0, at }, retrait: { reste: 0, at }, releve: { reste: 0, at } } } }; };
const uneHeurePlusTard = (f) => { delete f.store.vrmLectures; delete f.store.vrmImportLus; Object.assign(f.store, autresRien()); };
// Vinted : `type=sold` répond 404 (adresse retirée) ; `type=purchased` répond ses pages.
const vinted = (r) => {
  const u = new URL('https://x' + r.chemin);
  if (u.pathname !== '/api/v2/my_orders') return { status: 404, body: {} };
  if (u.searchParams.get('type') === 'sold') return { status: 404, body: {} };
  const p = Math.max(1, Number(u.searchParams.get('page')) || 1), pp = Math.min(100, Number(u.searchParams.get('per_page')) || 20);
  return { status: 200, body: { my_orders: ACHATS.slice((p - 1) * pp, p * pp), pagination: { current_page: p, per_page: pp, total_entries: ACHATS.length, total_pages: Math.ceil(ACHATS.length / pp) } } };
};
const demandes = (f, type) => f.j.vinted.filter((x) => { const u = new URL('https://x' + x.chemin); return u.pathname === '/api/v2/my_orders' && u.searchParams.get('type') === type; }).length;
const achatsRanges = (f) => { const d = f.lignes[`harvest_${UID}_orders_purchased`]; return d && d.payload && Array.isArray(d.payload.my_orders) ? d.payload.my_orders.length : 0; };

async function controles(SRC, dit) {
  const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — a levé : ' + (e && e.message)); } };
  const fond = (store) => faireFond({ src: SRC, vinted, store: Object.assign(autresRien(), store || {}), lignes: JSON.parse(JSON.stringify(PROFIL)) });
  const passages = async (f, heures) => { for (let h = 0; h < heures; h++) { uneHeurePlusTard(f); for (let i = 0; i < 3; i++) await f.ctx.tickImport(); } };

  await essaie('A', async () => {
    const f = fond({ vrmCmdAbsente: { sold: { at: Date.now() - 3600000, st: 404 } } });
    await passages(f, 4);
    dit(demandes(f, 'sold') === 0, 'A. ventes en pause (404 il y a 1 h) : aucune requête « type=sold » sur 4 h de passages', String(demandes(f, 'sold')));
    dit(demandes(f, 'purchased') >= 2 && achatsRanges(f) === 150, 'A. les achats sont lus jusqu’au bout (150)', `${demandes(f, 'purchased')} requête(s), ${achatsRanges(f)} rangé(s)`);
  });

  await essaie('B', async () => {
    const f = fond({});
    await passages(f, 4);
    dit(demandes(f, 'sold') === 1, 'B. ventes en 404 sans pause : UNE requête « type=sold » en 4 h (la pause est posée puis tenue)', String(demandes(f, 'sold')));
    const s = (f.store.vrmCmdAbsente || {}).sold;
    dit(!!s && Number(s.at) > 0, 'B. la pause de 24 h est notée');
    dit(achatsRanges(f) === 150, 'B. les achats sont lus quand même (150)', String(achatsRanges(f)));
  });

  await essaie('C', async () => {
    const f = fond({ vrmCmdAbsente: { sold: { at: Date.now() - 25 * 3600000, st: 404 } } });
    uneHeurePlusTard(f); await f.ctx.tickImport();
    dit(demandes(f, 'sold') === 1, 'C. pause de plus de 24 h : l’essai du jour part (une requête)', String(demandes(f, 'sold')));
  });
}

async function lancer(SRC) {
  let ko = 0, ok = 0;
  await controles(SRC, (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } });
  return { ko, ok };
}

const MUTATIONS = [
  ['import sans la pause (comme avant)', "    const ent = IMPORT_TYPES.find(([k]) => !typeImportFini(st[k]) && !enPause[k]);", "    const ent = IMPORT_TYPES.find(([k]) => !typeImportFini(st[k]));"],
  ['pause jamais lue', "  for (const [k] of IMPORT_TYPES) enPause[k] = await commandesEnPause(k);", ''],
  ['404 de l’import jamais noté', "      if (p === 1 && rep && Number(rep.status) === 404) await noterCommandesAbsentes(k, 404);   // 5.485", ''],
];

(async () => {
  const SRC = cheminSource();
  const r = await lancer(SRC);
  console.log(r.ko ? `\n❌ import et liste en 404 : ${r.ok} vert(s), ${r.ko} rouge(s)` : `\n✅ import et liste en 404 : ${r.ok} vert(s), 0 rouge(s)`);
  let koMut = 0;
  if (process.argv.includes('--mutations')) {
    const texte = fs.readFileSync(SRC, 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-cmdabs-'));
    for (const [nom, de, vers] of MUTATIONS) {
      if (!texte.includes(de)) { koMut++; console.log(`❌ mutation « ${nom} » : la ligne est introuvable — le contrôle ne prouve rien`); continue; }
      const f = path.join(dir, 'background.js');
      fs.writeFileSync(f, texte.replace(de, vers));
      const log = console.log; console.log = () => {};
      let m; try { m = await lancer(f); } finally { console.log = log; }
      if (m.ko > 0) console.log(`✅ mutation « ${nom} » : ${m.ko} rouge(s) — le contrôle mord`);
      else { koMut++; console.log(`❌ mutation « ${nom} » : tout reste vert`); }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(r.ko || koMut ? 1 : 0);
})();
