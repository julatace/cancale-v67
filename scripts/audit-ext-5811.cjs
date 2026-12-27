#!/usr/bin/env node
// audit-ext-5811 — Julien, 27 déc. (dictée, l'extension sous les yeux) : « dans mes achats je veux en livraison, à retirer, tout, annulé, à confirmer » ;
// « quand j'appuie sur mise à jour, ça ne réactualise pas comme sur Vinted » ; « j'ai pas mes achats de retour » ; « favori automatique : dès qu'on a
// un nouveau favori, il envoie un message » ; « on voit pas ce que lui a fait » ; photo d'Achats : « regarde comment c'est moche ».
// Mesuré : 28 achats en livraison, 9 montrés (25 lignes lues). On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), données inventées.
// `AUDIT_BG=`, `AUDIT_UI=` : d'autres fichiers ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), UI = process.env.AUDIT_UI || path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const iso = (ms) => new Date(Date.now() + ms).toISOString(), U = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d', S = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 };
const ST = [['Commande finalisée - l’acheteur a validé la commande', 'completed'], ['Commande expédiée et en cours d’acheminement ! ', 'waiting'], ['Commande livrée ! ', 'needs_action'], ['Retour initié', 'needs_action'], ['Remboursement validé', 'failed']];
function monter({ n = 250, casse = null, prudence = false } = {}) {
  const orders = Array.from({ length: n }, (_, i) => { const s = i < 30 ? 0 : i < 58 ? 1 : i < 66 ? 2 : i === 66 ? 3 : i < 130 ? 4 : 0; return { transaction_id: 700000 + i, item_id: 900000 + i, title: 'Article ' + i, price: { amount: '10.0' }, status: ST[s][0], transaction_user_status: ST[s][1], date: iso(-i * 36e5) }; });
  const lignes = { main: { capturedAt: iso(0) }, [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } }, [`harvest_${UID}_orders_purchased`]: { capturedAt: iso(0), nItems: n, payload: { my_orders: orders } },
    [`harvest_${UID}_inbox`]: { capturedAt: iso(-36e5), payload: { conversations: [] } } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
    vinted: (e) => (/\/messaging\/main\/inbox/.test(e.chemin) ? { status: 200, body: { conversations: [{ id: U, updated_at: iso(-6e4), unread: false, opposite_user: { id: 9, login: 'lea_banc' } }], pagination: { has_next: false } } } : { status: 404, body: {} }) });
  const c = f.ctx; c.document = { cookie: 'anon_id=banc', querySelector: () => null, scripts: [] }; c.wait = async () => {};
  c.runActive = async () => { f.moisson = (f.moisson || 0) + 1; return true; }; c.captureDomain = async () => {}; c.clocheVisite = async () => { f.cloche = (f.cloche || 0) + 1; };
  if (prudence) c.gardeRelectureDressing = async () => ({ ok: false, code: 'vinted-pause' });
  if (casse) { const v = c.sbGet; c.sbGet = async (q) => (casse(String(q)) ? null : v(q)); }
  return f;
}
(async () => {
  const achats = async (f) => { try { const r = await f.ctx.carteAchats({}, S); return (r.groupes[0] || {}).achats || []; } catch (e) { return [{ etat: String(e && e.stack).slice(0, 300) }]; } }, compte = (l, k) => l.filter((x) => x.etat === k).length;
  { const l = await achats(monter());
    dit(l.length === 250, 'A1 les achats du compte ouvert se lisent au-delà des 25 premiers', l.length);
    dit(compte(l, 'expedie') === 28, 'A2 les 28 en livraison sont là', compte(l, 'expedie'));
    dit(compte(l, 'livre') === 8, 'A3 livré, pas encore validé ⇒ « À confirmer » (jamais « Reçu »)', { livre: compte(l, 'livre'), recu: compte(l, 'recu') });
    dit(compte(l, 'retour') === 1 && compte(l, 'annule') === 63, 'A4 retours et annulés ont chacun leur état', { r: compte(l, 'retour'), a: compte(l, 'annule') }); }
  { const l = await achats(monter({ casse: (q) => /my_orders->150\b/.test(q) })); dit(l.length === 100, 'A5 une part qui n’a pas répondu ⇒ ce qui est lu reste, rien d’inventé', l.length); }
  { const f = monter(); if (typeof f.ctx.relireVinted !== 'function') dit(false, 'B1 « Mis à jour » demande une lecture à Vinted'); else {
    const r = await f.ctx.relireVinted({ tout: false }, S), lu = f.j.vinted.filter((v) => /\/messaging\/main\/inbox/.test(v.chemin)).length;
    dit(r && r.ok && r.fait && lu === 1, 'B1 « Mis à jour » relit la boîte CHEZ Vinted', { r, lu });
    const b = f.lignes[`harvest_${UID}_inbox`]; dit(JSON.stringify(b).includes(U), 'B2 le nouveau message est rangé'); dit(f.cloche === 1 && !f.moisson, 'B3 la cloche aussi (favoris) ; la grande lecture part à part');
    const r2 = await f.ctx.relireVinted({ tout: false }, S); dit(r2 && r2.fait === false && r2.code === 'frais', 'B4 deux touchers de suite : une seule lecture', r2);
    const t = await f.ctx.relireVinted({ tout: true }, S), t2 = await f.ctx.relireVinted({ tout: true }, S); dit(t && t.fait && t2 && t2.fait === false && f.moisson === 1, 'B5 puis annonces, ventes et achats, une fois', { t, t2 });
    dit((await f.ctx.relireVinted({}, { tab: { id: 9, url: 'https://exemple.test/' } })).ok === false, 'B6 refusé hors de Vinted'); } }
  { const f = monter({ prudence: true }); const r = typeof f.ctx.relireVinted === 'function' ? await f.ctx.relireVinted({}, S) : null; dit(r && r.ok === false && r.code === 'vinted-pause' && !f.j.vinted.length, 'B7 Vinted demande une pause ⇒ rien ne part, la raison est rendue', r); }
  const ui = fs.readFileSync(UI, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  dit(/\['tous', 'route', 'retirer', 'confirmer', 'retires', 'retours', 'litiges', 'annules', 'termines'\]\.map\(tab\)/.test(ui), 'C1 Achats : Tous, En livraison, À retirer, À confirmer, Retirés, À retourner, Litiges, Annulés, Terminés');
  dit(/cartesAc11\(colis\)/.test(ui) && !/transpHtml6\(\{ transporteur: nomTransp9/.test(ui.slice(ui.indexOf('function cartesAc11'), ui.indexOf('function argentAc11'))) && /U\.logoTransp\(k, t\)/.test(ui), 'C2 « À retirer » en cartes, avec le LOGO du transporteur (son nom débordait sur le titre)');
  dit(/class="cc11-qr"[^`]*<img src=/.test(ui) && /data-ko/.test(ui), 'C3 le QR se voit ; s’il ne charge pas, un lien');
  dit((ui.match(/\$\{tete11\((?:\[\]|tous)\)\}/g) || []).length === 2 && /data-ag-switch/.test(ui.slice(ui.indexOf('function tete11'), ui.indexOf('function favorisGrandHtml'))), 'D1 « Favoris automatiques » et son interrupteur en tête de la page, liste lue ou non');
  dit(/a\.raison === 'reglages' && enPro9\(\)\) return ''/.test(ui), 'D2 avec l’IA, plus jamais « Écrire mon message »');
  dit(/data-ag-journal="\$\{jr\.length\}"/.test(ui) && /fa11_envoye_ia/.test(ui) && /fa11_pas/.test(ui), 'D3 chaque message parti (son texte) ou pas parti (sa raison) se lit là');
  dit(/addEventListener\('click', relire11\)/.test(ui) && /action: 'relireVinted'/.test(ui), 'D4 le bouton « Mis à jour » appelle la relecture');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ extension 5.811 : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'e11-')); let mal = 0;
    for (const [n, a, b] of [['25 achats', 'const ACHATS_CARTE_MAX = 100, ACHATS_ICI_MAX = 300,', 'const ACHATS_CARTE_MAX = 25, ACHATS_ICI_MAX = 25,'], ['livré = reçu', "return 'livre';", "return 'recu';"], ['sans garde', 'if (g) return { ok: false, code: String(g.code || \'garde\') };', ''], ['sans délai', 'if (t - der < RELIRE_CLIC_MS)', 'if (false)']]) {
      if (!s.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BG: p }, encoding: 'utf8' }), rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++;
      console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : 'VERT'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
