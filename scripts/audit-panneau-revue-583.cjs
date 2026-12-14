// ════════════════════════════════════════════════════════════════════════════
//  REVUE DU PANNEAU (8 déc., ext. 5.583) — les 9 défauts confirmés sur main, chacun joué sur le VRAI background.js
//  (scripts/_fond-vm.cjs) ou, pour les règles du panneau (vrm-badge.js), lu dans sa source sans commentaires.
//  Données inventées (n° fictifs), à la forme réelle (my_orders, items, meta).
//   D1 masquer : Vinted relit l'état contraire ⇒ ni « ok », ni noté masquée ;
//   D2 « Retirer » le programme d'un AUTRE compte ⇒ refusé, son programme reste, celui de l'onglet aussi ;
//   D3 suppression du dressing : une vendue et des inconnues ⇒ RIEN ne part (les gardes de supprimerVintedCarte), une seule à la fois ;
//   D4 Accueil : dressing « à confirmer » ⇒ « — », jamais 0 ; l'heure dite = la plus ancienne lecture montrée ;
//   D5 colis déposé : En route, jamais « Bordereau prêt », jamais commandable, refusé par bordereauxCommander ;
//   D6 au-delà de 300 annonces : « N sur M » dit ;
//   D7 état d'une vente : `completed` ⇒ terminée, livrée ⇒ Livrée (RE_LIVREE de l'app, recopiée à l'identique) ;
//   D8 la copie de 2 min oubliée quand une capture plus récente arrive ;
//   D9 la ligne d'état d'impression effacée au changement de page.
//  §6.1 : SRC/BADGE d'avant ⇒ rouge. `--prouve` : chaque mutation ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BADGE0 = process.env.BADGE || path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js');
const MUTATIONS = {
  d1: ["if (relu === !voulu) return { id, ok: false, code: 'pas-applique'", "if (false) return { id, ok: false, code: 'pas-applique'"],
  d2: ["if (msg && msg.uid != null && String(msg.uid) !== String(uid)) return", "if (false) return"],
  d3: ["if (ids.length !== 1) return { ok: false, code: 'une'", "if (false) return { ok: false, code: 'une'"],
  d3b: ["const r = await supprimerVintedCoeur(String(uid), ids[0], { confirme: true });", "const r = { accepte: true };"],
  d5: ["const vx = vues.get(tx);", "const vx = { etat: 'a_expedier' };"],
  d7: ["if (tus === 'completed' || /finalis/i.test(s)) return 'finalisee';", "if (/finalis/i.test(s)) return 'finalisee';"],
  d7b: ["if (RE_LIVREE_APP.test(s)) return 'livree';", ""],
  d8: ["if (c0 !== null && capNeuf === String(_infosPage.cap || '')) return _infosPage;", "return _infosPage;"],
  b4: ["const enVente = l.annonces && l.annonces.aConfirmer ? null :", "const enVente = "],
  b5: ["k === 'bord_pret' ? aEnvoyer9(x) && x.bordereau === true && !x.depose :", "k === 'bord_pret' ? aEnvoyer9(x) && x.bordereau === true :"],
  b9: ["if (!impEnVol) impEtat = null;", ""],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, ['--max-old-space-size=2000', __filename, '--mutation=' + m], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0, BADGE = BADGE0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const cible = mut.startsWith('b') ? BADGE0 : SRC0; const s = fs.readFileSync(cible, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } const t = path.join(os.tmpdir(), `rev583-${mut}-${process.pid}.js`); fs.writeFileSync(t, s.replace(a, b)); if (mut.startsWith('b')) BADGE = t; else SRC = t; process.on('exit', () => { try { fs.unlinkSync(t); } catch (_) {} }); }
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const H = 3600000, J = 86400000, T0 = Date.now(), iso = (ms) => new Date(ms).toISOString();
const COMPTES = [{ vinted_user_id: '111', login: 'shop', domain: 'www.vinted.fr' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr' }];
const monde = (lignes, store) => { const f = faireFond({ src: SRC, connecte: '111', lignes, store: store || {}, comptes: COMPTES }); f.ctx.compteConnecte = async () => '111'; f.ctx.retourSurVinted = async () => ({ ok: true }); return f; };
(async () => {
  console.log('D1. Masquer, Vinted relit l’état contraire');
  { const f = monde({ main: { vinted_annonce_numeros: {} }, vinted_listing_dates: {}, harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 600000), nItems: 1, payload: { items: [{ id: 111000, title: 'A', price: { amount: '50' }, is_closed: false, is_hidden: false, is_draft: false }] } }, harvest_111_wreq_api_v2_items_id_is_hidden: { method: 'PUT', path: '/api/v2/items/111000/is_hidden', body: '{"is_hidden":true}' } });
    f.ctx.gardeStricte = async () => null; f.ctx.wait = async () => {}; f.ctx.avecActionPlein = async (s, m, fn) => fn();
    const vus = []; f.ctx.noterMasqueVu = async (...a) => { vus.push(a); };
    f.ctx.interfaceVinted = async () => ({ ok: true, status: 200, json: { item: { id: 111000, is_hidden: false } } });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'masquerCarte', ids: ['111000'], voulu: true, confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } });
    dit(r && r.ok === false && r.faits && r.faits[0] && r.faits[0].ok === false && vus.length === 0, 'D1 · relu « pas masquée » ⇒ pas ok, rien noté masqué', JSON.stringify({ r, vus })); }
  console.log('D2. Retirer le programme d’un autre compte');
  { const at = T0 + H; const f = monde({ main: {} }, { vrmAtelierProg: { v: 1, progs: { '111': { etat: 'attente', at, ids: ['1110001'] }, '222': { etat: 'attente', at, ids: ['2220001'] } } } });
    const r = await f.envoyer({ from: 'vrm-badge', action: 'fileGeste', quoi: 'retirer', id: 'prog:222' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } });
    const v = await f.ctx.vueFile(); const restent = v.lignes.filter((l) => l.source === 'programme').map((l) => l.id);
    dit(r && r.ok === false && restent.includes('prog:111') && restent.includes('prog:222'), 'D2 · refusé ; le programme de 222 ET celui de l’onglet (111) restent', JSON.stringify({ r: r && { ok: r.ok, raison: r.raison }, restent })); }
  console.log('D3. Supprimer depuis le dressing');
  { const f = monde({ main: { vinted_annonce_numeros: {} }, vinted_listing_dates: {}, harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 600000), nItems: 1, payload: { items: [{ id: 1110000, title: 'Vendue', price: { amount: '50' }, is_closed: true, item_closing_action: 'sold', is_hidden: false, is_draft: false }] } } });
    const appels = []; f.ctx.gardeStricte = async () => null; f.ctx.avecActionPlein = async (s, m, fn) => fn(); f.ctx.interfaceVinted = async (acc, quoi, a) => { appels.push([quoi, a && a.id]); return { ok: true, status: 200 }; };
    const ids = ['1110000', '9990001', '9990002'];
    const r = await f.envoyer({ from: 'vrm-dressing', action: 'dressingAction', quoi: 'supprimer', membre: '111', ids, confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } });
    dit(appels.length === 0 && r && r.ok === false, 'D3 · une vendue + des inconnues : RIEN ne part', JSON.stringify({ r, appels }));
    const r1 = await f.envoyer({ from: 'vrm-dressing', action: 'dressingAction', quoi: 'supprimer', membre: '111', ids: ['1110000'], confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } });
    const f2 = monde({ main: { vinted_annonce_numeros: {} }, vinted_listing_dates: {}, harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 600000), nItems: 2, payload: { items: [1110001, 1110002].map((id) => ({ id, title: 'Ouverte', price: { amount: '50' }, is_closed: false, is_hidden: false, is_draft: false })) } } });
    const ap2 = []; f2.ctx.gardeStricte = async () => null; f2.ctx.avecActionPlein = async (s, m, fn) => fn(); f2.ctx.interfaceVinted = async (acc, quoi, a) => { ap2.push([quoi, a && a.id]); return { ok: true, status: 200 }; };
    const r2 = await f2.envoyer({ from: 'vrm-dressing', action: 'dressingAction', quoi: 'supprimer', membre: '111', ids: ['1110001', '1110002'], confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } });
    dit(ap2.length === 0 && r2 && r2.ok === false && r2.code === 'une', 'D3 · deux annonces ouvertes d’un toucher : rien ne part (jamais une série)', JSON.stringify({ r2, ap2 }));
    dit(appels.length === 0 && r1 && r1.ok === false && r1.faits && r1.faits[0] && r1.faits[0].code === 'fermee', 'D3 · une seule, vendue : refusée par la garde de supprimerVintedCarte', JSON.stringify({ r1, appels })); }
  console.log('D5/D7. Commandes');
  { const ventes = [
      { transaction_id: 900001, conversation_id: 7000001, item_id: 111000, title: 'A', price: { amount: '60.0' }, date: iso(T0 - 2 * J), status: 'Le paiement a été validé. Envoie le colis avant le 20/12/2026', transaction_user_status: 'needs_action' },
      { transaction_id: 900002, conversation_id: 7000002, item_id: 111001, title: 'B', price: { amount: '60.0' }, date: iso(T0 - 1 * J), status: 'Le paiement a été validé. Envoie le colis avant le 20/12/2026', transaction_user_status: 'needs_action' }];
    const f = monde({ main: { vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vinted_listing_dates: {},
      harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 0, payload: { items: [] } },
      harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 60000), nItems: 2, payload: { my_orders: ventes } },
      harvest_111_label_900002: { uid: '111', tx: '900002', pdfB64: 'JVBERi0' + 'x'.repeat(200) },
      email_bord_900001: { transaction: '900001', suivi: 'MR12345678', uid: '111', dateLimite: '20/12/2026' },
      depart_MR12345678: { suivi: 'MR12345678', carrier: 'mondial_relay', priseAt: iso(T0 - 3 * H) } });
    const cmds = []; f.ctx.executerCommande = async (c) => { cmds.push(c); return { accepte: true, etape: 'file' }; };
    const ON = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ON);
    const x1 = ((r && r.ventes && r.ventes.liste) || []).find((x) => x.tx === '900001');
    dit(x1 && x1.depose && x1.etat === 'en_route' && x1.bordereau !== true, 'D5 · le colis déposé est En route, sans « bordereau prêt »', JSON.stringify(x1));
    const rc = await f.envoyer({ from: 'vrm-badge', action: 'bordereauxCommander', txs: ['900001'], confirme: true }, ON);
    dit(cmds.length === 0 && rc && (rc.acceptes || []).length === 0, 'D5 · commander le bordereau d’une vente déposée : refusé, rien lancé', JSON.stringify({ rc, cmds }));
    const E = f.ctx.etatVenteCarte;
    const cas = [['Commande terminée', 'completed', 'finalisee'], ['Vente clôturée', 'completed', 'finalisee'], ['Le colis a été livré. L’acheteur a 2 jours pour vérifier', 'waiting', 'livree'], ['Commande livrée !', '', 'livree'], ['Le colis est en route', 'waiting', 'en_route'], ['Commande annulée', 'completed', 'annulee']];
    const faux = cas.filter(([s, t, e]) => E({ status: s, transaction_user_status: t }) !== e).map(([s, t, e]) => [s, t, e, E({ status: s, transaction_user_status: t })]);
    dit(!faux.length, 'D7 · le champ machine d’abord (completed ⇒ terminée), livrée ⇒ Livrée, annulée reste annulée', JSON.stringify(faux));
    const app = fs.readFileSync(path.join(RACINE, 'src', 'friseProuvee.js'), 'utf8').match(/const RE_LIVREE = (\/.*\/[a-z]*);/);
    const ext = fs.readFileSync(SRC, 'utf8').match(/const RE_LIVREE_APP = (\/.*\/[a-z]*);/);
    dit(app && ext && app[1] === ext[1].replace(/\\\\/g, '\\'), 'D7 · la règle « livrée » de l’extension est celle de l’app, à l’identique', JSON.stringify([app && app[1], ext && ext[1]])); }
  console.log('D8. La copie de 2 min et une capture plus récente');
  { const it = (st) => [{ id: 111000, title: 'A', price: { amount: '50' }, is_closed: st === 'vendu', item_closing_action: st === 'vendu' ? 'sold' : null, is_hidden: false, is_draft: false }];
    const L = { main: { vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vinted_listing_dates: {}, harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 20 * 60000), nItems: 1, payload: { items: it('en') } }, harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 60000), nItems: 0, payload: { my_orders: [] } } };
    const f = monde(L);
    const d0 = await f.ctx.donneesInfosPage('111');
    f.lignes.harvest_111_listings = { type: 'listings', capturedAt: iso(T0 - 1000), nItems: 1, payload: { items: it('vendu') } };
    const d1 = await f.ctx.donneesInfosPage('111');
    dit(d0 && d1 && d1.parId['111000'] && d1.parId['111000'].is_closed === true, 'D8 · une capture plus récente remplace la copie (l’annonce vendue est vue vendue)', JSON.stringify(d1 && d1.parId['111000'])); }
  console.log('D4/D5/D6/D9. Les règles du panneau');
  { const b = sansCom(fs.readFileSync(BADGE, 'utf8'));
    dit(/const enVente = l\.annonces && l\.annonces\.aConfirmer \? null :/.test(b), 'D4 · « En vente » d’un dressing à confirmer : « — » (null), jamais 0');
    dit(/ongletListe === 'accueil'[^\n]*Math\.min\(\.\.\.lus\)/.test(b), 'D4 · l’heure de l’Accueil = la plus ancienne des lectures montrées');
    dit(/k === 'bord_pret' \? aEnvoyer9\(x\) && x\.bordereau === true && !x\.depose/.test(b) && /const commandable = \(x\) => [^\n]*!x\.depose/.test(b), 'D5 · « Bordereau prêt » et « Commander » excluent un colis déposé');
    dit(/data-ann-sur=/.test(b) && /Number\(a\.nTous\) > toutes\.length/.test(b), 'D6 · au-delà de la liste montrée, « N sur M » est dit');
    dit(/ongletListe = b\.getAttribute\('data-onglet-b'\);[^\n]*impEtat = null/.test(b), 'D9 · la ligne d’impression est effacée au changement de page'); }
  console.log(ko ? `\n❌ revue du panneau 5.583 : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ revue du panneau 5.583 : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
