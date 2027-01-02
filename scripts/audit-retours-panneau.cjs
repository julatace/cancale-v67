#!/usr/bin/env node
// audit-retours-panneau — Julien, 27 déc. : « on doit voir les bordereaux de retour, sur les achats à retourner ». L'onglet Retours de l'extension montre, pour
// chaque achat EN RETOUR, SA date limite et SON bordereau. On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), données inventées. `AUDIT_BG=` ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), UI = path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }, S = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 }, PDF = 'JVBERi0' + 'A'.repeat(200);
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const CONV2 = '1b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d'; const iso = (ms) => new Date(Date.now() + ms).toISOString(), CONV = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d';
const O = (tx, status, tus, conv) => ({ transaction_id: tx, conversation_id: conv || tx + 1, item_id: tx + 2, title: 'Basket banc 42', price: { amount: '20.0' }, status, transaction_user_status: tus, date: iso(-5 * 864e5) });
function monter({ casse = null } = {}) {
  const orders = [O(700001, 'Retour initié', 'needs_action', CONV), O(700002, 'Commande livrée ! ', 'needs_action'), O(700003, 'Commande finalisée', 'completed'), O(700004, 'Commande livrée ! ', 'needs_action'), O(700005, 'Remboursement effectué', 'failed'), O(700006, 'Retour initié', 'needs_action'), O(700007, 'Commande livrée ! ', 'needs_action', CONV2)];
  const lignes = { main: { capturedAt: iso(0) }, [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } },
    [`harvest_${UID}_orders_purchased`]: { capturedAt: iso(0), nItems: orders.length, payload: { my_orders: orders } },
    email_retourdemande_a: { conv: CONV, sens: 'achat', limiteIso: '2027-01-04T22:59:59.000Z', article: 'Basket banc 42' },
    email_retourdemande_b: { conv: CONV2, sens: 'achat', limiteIso: '2027-01-05T22:59:59.000Z' },
    email_bordretour_700002: { transaction: '700002', dateLimiteIso: '2027-01-06T09:00:00.000Z', pdfB64: PDF, suivi: 'XX1' }, email_bordretour_700003: { transaction: '700003', pdfB64: PDF },
    [`harvest_${UID}_label_700006`]: { uid: UID, tx: '700006', pdfB64: PDF } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
  // La colonne `meta` (migration 004) : les scalaires, et `_pdf` = la ligne porte un PDF. Le banc la refait depuis `data`.
  const c = f.ctx, v = c.sbGet; c.lus = [];
  c.sbGet = async (q) => { c.lus.push(String(q)); if (casse && casse(String(q))) return null;
    if (/meta->>/.test(q) && /bordretour|_label_/.test(q)) { const ids = ((/id=in\.\(([^)]*)\)/.exec(q) || [])[1] || '').split(','); return ids.filter((i) => f.lignes[i]).map((i) => { const d = f.lignes[i]; return { id: i, tx: d.transaction || d.tx, lim: d.dateLimiteIso, pdf: d.pdfB64 ? 'true' : null, suivi: d.suivi, tr: null }; }); }
    return v(q); };
  return f;
}
(async () => {
  const achats = async (f) => { const r = await f.ctx.carteAchats({}, S).catch((e) => ({ err: String(e && e.stack) })); return new Map((((r.groupes || [])[0] || {}).achats || []).map((a) => [a.tx, a])); };
  { const f = monter(), l = await achats(f), r1 = l.get('700001') || {}, r2 = l.get('700002') || {};
    dit(r1.etat === 'retour' && r1.retour && r1.retour.limite === '2027-01-04' && r1.retour.pdf === false && !r1.retour.pasLu, 'A1 l’avis « Retourne ta commande » relié par SA conversation : date limite lue, bordereau pas encore créé', r1);
    dit(r2.etat === 'retour' && r2.retour && r2.retour.pdf === true && r2.retour.limite === '2027-01-06', 'A2 un bordereau reçu pour CET achat (son n°) : l’achat est « Retour », prêt à imprimer', r2);
    dit((l.get('700007') || {}).etat === 'retour' && l.get('700007').retour.limite === '2027-01-05', 'A2b l’avis suffit : l’achat passe dans Retours même si la liste de Vinted n’a pas encore changé', l.get('700007'));
    dit((l.get('700006') || {}).retour && l.get('700006').retour.pdf === true, 'A3 le PDF déjà ouvert sur Vinted compte aussi', l.get('700006'));
    dit((l.get('700004') || {}).etat === 'livre' && !(l.get('700004') || {}).retour, 'A4 le même titre, sans retour : rien (jamais par ressemblance)', l.get('700004'));
    dit((l.get('700003') || {}).etat === 'recu' && (l.get('700005') || {}).etat === 'annule', 'A5 fini ou remboursé : plus un retour à faire');
    dit(!f.ctx.lus.some((q) => /select=data(&|$)/.test(q) && /bordretour|label/.test(q)) && !f.ctx.lus.some((q) => /pdfB64/.test(q)), 'A6 la liste ne lit jamais les PDF'); }
  { const l = await achats(monter({ casse: (q) => /bordretour|retourdemande/.test(q) })), r = (l.get('700001') || {}).retour; dit(r && r.pasLu === true && r.pdf === false, 'A7 lecture ratée ⇒ « pas pu lire », jamais « pas de bordereau »', r); }
  { const f = monter(), B = f.ctx.bordereauRetour; if (typeof B !== 'function') dit(false, 'B1 imprimer le bordereau de retour'); else {
      const r = await B({ tx: '700002', compte: UID }, S); // (28 déc., lot tampon — Julien : « même pour les retours, il n'y a pas de tamponnage ») SON PDF, et le cartouche RETOUR de l'app
      //    par-dessus (audit-tampon-extension) ; aucun article relié à CET achat ⇒ aucun N° (jamais deviné).
      const et = r && r.pdfs && r.pdfs[0] && r.pdfs[0].etiquette, lg = (et && et.lignes || []).map((x) => x.t);
      dit(r && r.ok && r.pdfs.length === 1 && r.pdfs[0].b64 === PDF && lg[0] === 'RETOUR' && !lg.some((t) => /N°/.test(t)), 'B1 SON PDF, le cartouche RETOUR, aucun N° inventé', JSON.stringify(et || (r && r.code)));
      dit((await B({ tx: '700001', compte: UID }, S)).code === 'manque', 'B2 pas encore créé ⇒ « manque »'); dit((await B({ tx: 'abc', compte: UID }, S)).code === 'invalide' && (await B({ tx: '700002', compte: UID }, { tab: { id: 9, url: 'https://exemple.test/' } })).ok === false, 'B3 refusé hors du panneau ou sans n°');
      const g = monter({ casse: (q) => /pdfB64/.test(q) }); dit((await g.ctx.bordereauRetour({ tx: '700002', compte: UID }, S)).code === 'pas-su', 'B4 lecture ratée ⇒ « pas su »'); dit(!f.j.vinted.some((v) => v.methode !== 'GET'), 'B5 rien n’est envoyé à Vinted'); } }
  const ui = fs.readFileSync(UI, 'utf8'); dit(/on === 'retours' \? \(L\.retours\.length \? cartesRetour11\(L\.retours\)/.test(ui) && /data-retour-bord=/.test(ui) && /imprimerTout9\(\[tx\], \{ tx, compte:/.test(ui) && /action: 'imprimerOuvrir'[^\n]*\{ retour \}/.test(ui) && /data-retour-obtenir/.test(ui), 'C1 l’onglet Retours : une carte par retour, « Imprimer » ou « Obtenir le bordereau »');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ retours et bordereaux du panneau : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'rt-')); let mal = 0;
    for (const [n, a, b] of [['avis ignoré', '(a.conv && A.has(a.conv))', 'false'], ['pas su tu', 'pasLu: rate || !Array.isArray(vus)', 'pasLu: false'], ['bordereau ignoré', 'pdf: (b && oui(b.pdf)) ||', 'pdf:'], ['fini compté', "new Set(['annule', 'recu'])", 'new Set([])'], ['faux PDF', "code: rate ? 'pas-su' : 'manque'", "code: 'manque'"]]) {
      if (!s.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BG: p }, encoding: 'utf8' }), rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : 'VERT'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
