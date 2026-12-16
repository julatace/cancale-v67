// ════════════════════════════════════════════════════════════════════════════
//  (14 déc.) LES ÉCRITURES DE CAPTURE DE L'EXTENSION — quatre défauts confirmés
//  par l'audit des automatismes (docs/passation/2026-12-14-ext-automatismes-capture.md).
//  Exécute le VRAI background.js (`_fond-vm.cjs`) sur une fausse base À ÉTAT.
//
//   A. Leboncoin : un détail reçu SANS identité privée (aucun `account`) d'une vente
//      déjà rangée avec son compte ne fait plus refuser tout le lot : le bordereau
//      est écrit, le compte rangé ne bouge pas ; une vente d'un AUTRE compte connu
//      est seule sautée ; un lot entièrement à un autre compte rend
//      'compte-different' (pas « écriture refusée ») et n'écrit rien.
//   B. File des captures : une copie en file dont la ligne a BOUGÉ en base (un
//      autre `rev`, posé par un écrivain comparer-et-échanger qui ne rajeunit pas
//      les dates) n'est pas rejouée ; même `rev` (ou aucun des deux côtés) ⇒ la
//      règle des dates, comme avant.
//   C. Codes de retrait : deux `noterRetrait` en même temps (deux achats) dans un
//      worker, puis dans DEUX navigateurs qui partagent la base : les deux codes
//      restent.
//   D. `dressingPlusRiche` (code mort, « lecture ratée ⇒ on écrit ») est retiré.
//
//  `--src chemin` : une autre copie de background.js (preuve sur le code d'avant, §6.1).
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { faireFond, cheminSource } = require(path.join(__dirname, '_fond-vm.cjs'));

const SRC = cheminSource();
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, fn) => { try { await fn(); } catch (e) { ko++; console.log('❌ ' + nom + ' — a levé : ' + (e && e.message)); } };
const ecritsDe = (f, id) => f.j.posts.filter((l) => l.includes(id)).length + ((f.j.patchs || []).filter((x) => x === id).length);

// Formes Leboncoin réelles (anonymisées, celles d'audit-lbc-ventes).
const TX = '362201423';
const URL_DETAIL = 'https://api.leboncoin.fr/api/consumergoods/proxy/v2/pages/transactions/' + TX;
const DETAIL = JSON.stringify({
  parcel_id: '91fa0a83', is_seller: true, delivery_method: 'mondial_relay', delivery_method_label: 'Mondial Relay',
  mondial_relay: { label_information: { reference: '71977917', voucher_url: 'https://cdn.banc.test/label/71977917.pdf', qrcode_url: 'https://cdn.banc.test/qr/71977917.png', tracking_url: 'https://banc.test/suivi/71977917' } },
  item: { id: 3271360255, title: 'Baskets banc 43', prices: { final: 7500, total: 7500 }, type: 'ad' },
  step: { status: 'action', label: 'Colis à envoyer' },
});

(async () => {
  console.log('Source : ' + path.relative(process.cwd(), SRC) + '\n');

  await essaie('A. Leboncoin', async () => {
    // A1 — le cas du constat : une vente rangée avec son compte, un détail sans identité privée.
    {
      const f = faireFond({ src: SRC, lignes: { lbc_ventes: { ventes: { [TX]: { txId: TX, account: 'lbc-account:42', accountName: 'compte banc', title: 'Baskets banc 43', at: '2026-12-01T10:00:00Z' } }, updatedAt: '2026-12-01T10:00:00Z' } } });
      const ventes = f.ctx.extraireVentesLbc(URL_DETAIL, DETAIL);
      dit(ventes.length === 1 && !ventes[0].account, 'A1 le détail lu sans identité privée ne porte aucun compte (la forme du constat)');
      const r = await f.ctx.rangerLbcVentes(ventes, 'owner-banc');
      const v = ((f.lignes.lbc_ventes || {}).ventes || {})[TX] || {};
      dit(r === true, 'A1 le lot est rangé (avant : « écriture refusée », tout le lot abandonné)', 'rendu : ' + JSON.stringify(r));
      dit(!!(v.label && /71977917\.pdf/.test(v.label.voucherUrl || '')), 'A1 le BORDEREAU du détail est écrit', JSON.stringify(v.label || null));
      dit(v.account === 'lbc-account:42', 'A1 le compte rangé ne bouge pas (un vide n\'écrase rien)', String(v.account));
    }
    // A2 — un lot mêlé : une vente d'un AUTRE compte connu est sautée seule, l'autre est écrite.
    {
      const f = faireFond({ src: SRC, lignes: { lbc_ventes: { ventes: { [TX]: { txId: TX, account: 'lbc-account:42', at: '2026-12-01T10:00:00Z' } } } } });
      const lot = [
        { txId: TX, account: 'lbc-account:77', title: 'conflit', label: { voucherUrl: 'https://cdn.banc.test/label/AUTRE.pdf' } },
        { txId: '361842001', account: 'lbc-account:77', title: 'neuve', stepStatus: 'ongoing' },
      ];
      const r = await f.ctx.rangerLbcVentes(lot, 'owner-banc');
      const vs = (f.lignes.lbc_ventes || {}).ventes || {};
      dit(r === true && !!vs['361842001'], 'A2 la vente sans conflit est écrite', 'rendu : ' + JSON.stringify(r));
      dit((vs[TX] || {}).account === 'lbc-account:42' && !((vs[TX] || {}).label), 'A2 la vente d\'un autre compte connu n\'est PAS déplacée ni enrichie', JSON.stringify(vs[TX] || null));
      dit(f.j.diags.includes('lbc_vente_autre_compte'), 'A2 le saut est noté (lbc_vente_autre_compte)');
    }
    // A3 — tout le lot à un autre compte : rien n'est écrit, et ce n'est pas un refus de la base.
    {
      const f = faireFond({ src: SRC, lignes: { lbc_ventes: { ventes: { [TX]: { txId: TX, account: 'lbc-account:42', at: '2026-12-01T10:00:00Z' } } } } });
      const r = await f.ctx.rangerLbcVentes([{ txId: TX, account: 'lbc-account:77', title: 'x' }], 'owner-banc');
      dit(r === 'compte-different', 'A3 tout le lot à un autre compte ⇒ « compte-different » (jamais « écriture refusée »)', 'rendu : ' + JSON.stringify(r));
      dit(ecritsDe(f, 'lbc_ventes') === 0, 'A3 …et rien ne part vers la base');
    }
  });

  await essaie('B. File des captures', async () => {
    const T0 = '2026-12-14T08:00:00.000Z', T1 = '2026-12-14T09:00:00.000Z';
    const fileDe = (data) => [{ id: 'cbanc', owner: 'owner-banc', at: Date.now(), exp: Date.now() + 3600e3, essais: 0, rows: [{ id: 'vc_ventes', data }] }];
    // B1 — le cas du constat : un écrivain serveur a posé rev 1 (vente annoncée par e-mail) sans rajeunir la date.
    {
      const base = { capturedAt: T0, rev: 1, ventes: { X: { id: 'X', aExpedier: true, source: 'email' } } };
      const f = faireFond({ src: SRC, lignes: { vc_ventes: JSON.parse(JSON.stringify(base)) }, store: { vrmFileCaptures: fileDe({ capturedAt: T1, ventes: { Y: { id: 'Y' } } }) } });
      const r = await f.ctx.viderFileCaptures();
      dit(ecritsDe(f, 'vc_ventes') === 0, 'B1 la copie périmée (sans rev) n\'est pas rejouée sur une ligne qui porte un rev', 'rendu : ' + JSON.stringify(r));
      dit(!!(((f.lignes.vc_ventes || {}).ventes || {}).X), 'B1 la vente rangée par l\'écrivain serveur reste');
      dit(f.j.diags.includes('file_captures_ligne_bougee'), 'B1 le rejet est noté (file_captures_ligne_bougee)');
      dit(!(f.store.vrmFileCaptures || []).length, 'B1 la copie sort de la file (la prochaine lecture refera la fusion)');
    }
    // B2 — rev différent des deux côtés (la ligne a été retouchée après la copie) : pas rejouée.
    {
      const f = faireFond({ src: SRC, lignes: { vc_ventes: { capturedAt: T0, rev: 2, ventes: { X: {} } } }, store: { vrmFileCaptures: fileDe({ capturedAt: T1, rev: 1, ventes: { Y: {} } }) } });
      await f.ctx.viderFileCaptures();
      dit(ecritsDe(f, 'vc_ventes') === 0, 'B2 copie rev 1 contre base rev 2 : pas rejouée');
    }
    // B3 — témoin : même rev, copie plus fraîche ⇒ rejouée (la file sert toujours).
    {
      const f = faireFond({ src: SRC, lignes: { vc_ventes: { capturedAt: T0, rev: 1, ventes: { X: {} } } }, store: { vrmFileCaptures: fileDe({ capturedAt: T1, rev: 1, ventes: { X: {}, Y: {} } }) } });
      await f.ctx.viderFileCaptures();
      dit(ecritsDe(f, 'vc_ventes') === 1 && !!(((f.lignes.vc_ventes || {}).ventes || {}).Y), 'B3 témoin : même rev et copie plus fraîche ⇒ rejouée');
    }
    // B4 — témoin : aucun rev des deux côtés ⇒ la règle des dates, comme avant.
    {
      const f = faireFond({ src: SRC, lignes: { vc_ventes: { capturedAt: T0, ventes: { X: {} } } }, store: { vrmFileCaptures: fileDe({ capturedAt: T1, ventes: { X: {}, Y: {} } }) } });
      await f.ctx.viderFileCaptures();
      dit(ecritsDe(f, 'vc_ventes') === 1, 'B4 témoin : aucun rev, copie plus fraîche ⇒ rejouée');
      const g = faireFond({ src: SRC, lignes: { vc_ventes: { capturedAt: T1, ventes: { X: {} } } }, store: { vrmFileCaptures: fileDe({ capturedAt: T0, ventes: { Y: {} } }) } });
      await g.ctx.viderFileCaptures();
      dit(ecritsDe(g, 'vc_ventes') === 0, 'B4 témoin : base plus fraîche ⇒ pas rejouée (inchangé)');
    }
  });

  await essaie('C. Codes de retrait', async () => {
    const at = new Date().toISOString();
    const A = { tx: '800000101', code: 'C10101', qr: '', lieu: 'Relais Banc A, 1 Rue Test, 35000 Rennes', transporteur: 'vinted', at };
    const B = { tx: '800000202', code: 'C20202', qr: '', lieu: 'Relais Banc B, 2 Rue Test, 35000 Rennes', transporteur: 'vinted', at };
    const D = { tx: '800000303', code: 'C30303', qr: '', lieu: 'Relais Banc D, 3 Rue Test, 35000 Rennes', transporteur: 'vinted', at };
    // C1 — un worker, deux achats en même temps.
    {
      const f = faireFond({ src: SRC, lignes: { panel_colis_relais: { [D.tx]: D } }, retardLecture: (u) => (/panel_colis_relais/.test(u) ? 20 : 0) });
      const rs = await Promise.all([f.ctx.noterRetrait({ ...A }, '111'), f.ctx.noterRetrait({ ...B }, '111')]);
      const l = f.lignes.panel_colis_relais || {};
      dit(!!(l[A.tx] && l[A.tx].code === A.code) && !!(l[B.tx] && l[B.tx].code === B.code), 'C1 un worker : les DEUX codes lancés en même temps restent', `rendus ${JSON.stringify(rs)} · clés ${Object.keys(l).join(',')}`);
      dit(!!(l[D.tx] && l[D.tx].code === D.code), 'C1 …et le code déjà rangé aussi');
      dit(!f.j.diags.some((d) => /^cas_devance_panel_colis_relais/.test(d)), 'C1 …sans essai devancé dans un même worker (les écritures se suivent)', f.j.diags.filter((d) => /cas_devance/.test(d)).join(',') || 'aucun');
    }
    // C2 — deux navigateurs (deux workers) sur la MÊME base.
    {
      const lignes = { panel_colis_relais: { [D.tx]: D } };
      const lent = (u) => (/panel_colis_relais/.test(u) ? 20 : 0);
      const f1 = faireFond({ src: SRC, lignes, retardLecture: lent });
      const f2 = faireFond({ src: SRC, lignes, retardLecture: lent });
      await Promise.all([f1.ctx.noterRetrait({ ...A }, '111'), f2.ctx.noterRetrait({ ...B }, '111')]);
      const l = lignes.panel_colis_relais || {};
      dit(!!(l[A.tx] && l[B.tx] && l[D.tx]), 'C2 deux navigateurs : aucun code effacé par l\'autre', 'clés ' + Object.keys(l).join(','));
    }
    // C3 — témoins : lecture ratée ⇒ rien n'est écrit ; rien de neuf ⇒ aucune écriture.
    {
      const f = faireFond({ src: SRC, lignes: { panel_colis_relais: { [D.tx]: D } }, lectureKO: (u) => /panel_colis_relais/.test(u) });
      const r = await f.ctx.noterRetrait({ ...A }, '111');
      dit(r === null && ecritsDe(f, 'panel_colis_relais') === 0, 'C3 témoin : lecture ratée ⇒ null, rien écrit', JSON.stringify(r));
      const g = faireFond({ src: SRC, lignes: { panel_colis_relais: { [D.tx]: D } } });
      const r2 = await g.ctx.noterRetrait({ ...D }, '111');
      dit(r2 === false && ecritsDe(g, 'panel_colis_relais') === 0, 'C3 témoin : rien de neuf ⇒ false, aucune écriture', JSON.stringify(r2));
    }
  });

  await essaie('D. dressingPlusRiche', async () => {
    const f = faireFond({ src: SRC, lignes: {} });
    dit(typeof f.ctx.dressingPlusRiche === 'undefined', 'D la fonction morte « lecture ratée ⇒ on écrit » n\'existe plus');
    // Le code seul, ligne par ligne (le commentaire de fin de ligne ôté) : un commentaire qui CITE le motif ne compte pas.
    const lignesCode = fs.readFileSync(SRC, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/\s.*$/, ''));
    dit(!lignesCode.some((l) => /if\s*\(\s*!r\.ok\s*\)\s*return\s+true\b/.test(l)), 'D aucune lecture ratée ne conclut « on écrit » (`if (!r.ok) return true`)');
  });

  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ les écritures de capture tiennent');
  process.exit(ko ? 1 : 0);
})();
