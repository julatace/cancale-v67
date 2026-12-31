#!/usr/bin/env node
// EXTENSION 5.807 (27 déc. 2026) — quatre défauts VUS par Julien, rejoués sur le VRAI background.js (données INVENTÉES, à la forme réelle) :
//  M  Messages : une conversation nommée par un UUID (Vinted depuis mi-décembre) est dans la liste, la plus récente d'abord, son texte
//     repris du fil rangé (avant : tout UUID était jeté, la liste s'arrêtait au 14 déc.) ;
//  C  Chiffres : « 30 jours » = ventes finalisées ET en cours (avant : 424 € affichés pour 2 940 € vendus) ;
//  R  À retirer : la liste publiée par l'app, avec code, point et date limite lus dans l'e-mail de CE n° ; retiré depuis ⇒ sort ;
//     arrivé après ⇒ entre ; lecture ratée ⇒ null (jamais « rien ») ; reçu d'achat par SON n° de transaction ;
//  A  L'interrupteur des favoris se relit par la route du serveur (la file est au propriétaire neutre) ; pas lu ⇒ null ;
//  I  L'IA écrit sans message préalable à 19,99 € et plus ; à 9,99 € un message reste demandé ; aucune remise décidée à sa place.
// --mutation : chaque règle réaffaiblie doit rougir. Autre source : SRC=<background.js>.
'use strict';
const vm = require('vm');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), BG = process.env.SRC || path.join(R, 'vinted-sync-extension', 'background.js');
const { faireFond } = require('./_fond-vm.cjs');
const H = 3600000, J = 86400000, U1 = '01a2b6bc-f3f5-7e50-a387-72f464e2241d', U2 = '01a2b686-6580-7b03-8e55-5661e7c733ec', OWNER = '11111111-2222-4333-8444-555555555555';
let ko = 0, muet = false; const dit = (ok, t, x) => { if (!ok) ko++; if (!muet) console.log((ok ? '  OK  ' : '  KO  ') + t + (ok || x === undefined ? '' : ' ← ' + JSON.stringify(x).slice(0, 300))); };
const iso = (ms) => new Date(ms).toISOString();
const dansJours = (n) => iso(Date.now() + n * J).slice(0, 10);
function base() {
  const T = Date.now(), jour = (n) => new Date(T - n * J).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const conv = (id, at, extra) => Object.assign({ id, updated_at: iso(at), unread: false, opposite_user: { id: 900, login: 'qui_' + String(id).slice(-3), photo: null }, item_photos: null }, extra);
  return {
    main: { vrm_benefice_jours: { v: 4, at: T, jours: { [jour(3)]: [9, 42430, 0, 3, 5000, 13398, 0, 0] }, encours: { [jour(1)]: [30, 200000, 0, 0, 0, 0, 0, 0], [jour(3)]: [10, 50000, 0, 0, 0, 0, 0, 0] } },
      vrm_colis_retirer: { at: T - 2 * H, total: 3, vus: ['XW1TS'], finis: [], colis: [
        [dansJours(3), T - 5 * H, 'chronopost', 'e:XW1TS', 1, '', '', 'Blazer inventé', 0, ['111', '5001001', 34.99, 'https://images1.vinted.net/a.jpg']],
        [dansJours(2), T - 9 * H, 'mondialrelay', 'e:MR2', 1, '', '', '', 0, 0],
        [dansJours(1), T - 9 * H, 'vinted', 'e:VG3', 1, '', '', 'Déjà retiré', 0, 0]] } },
    'email_track_chronopost_XW1TS': { suivi: 'XW1TS', status: 'available', code: '8911', code2: '8108', extraitLieu: 'Consigne du Port | 1 quai Est | 35400 SAINT-MALO | Prière de ne pas répondre', limite: dansJours(3), carrier: 'chronopost', receivedAt: iso(T - 5 * H) },
    'email_track_mondialrelay_MR2': { suivi: 'MR2', status: 'available', code: '605121', lieu: 'MAISON DE LA PRESSE, 40 RUE DU PORT, 35260 CANCALE', limite: dansJours(2), carrier: 'mondialrelay', receivedAt: iso(T - 9 * H) },
    'email_track_vinted_VG3': { suivi: 'VG3', status: 'delivered', code: 'L1', carrier: 'vinted', receivedAt: iso(T - H) },
    'email_track_vinted_VG4': { suivi: 'VG4', status: 'available', code: 'L24165', lieu: 'Consigne Go, 3 rue Neuve, 35400 SAINT-MALO', carrier: 'vinted', receivedAt: iso(T - H / 2) },
    'email_achat_x1': { type: 'achat', transaction: '5001001', article: 'Blazer inventé', texte: 'Montant payé : 34,99 €\nN° de transaction : 5001001', account: 'shop' },
    harvest_111_orders_purchased: { capturedAt: iso(T - H), nItems: 2, payload: { my_orders: [
      { transaction_id: 5001001, title: 'Blazer inventé', price: { amount: '34.99', currency_code: 'EUR' }, status: 'Colis au point relais', date: iso(T - 4 * J) },
      { transaction_id: 5001009, title: 'Vieil envoi', price: { amount: '10.00', currency_code: 'EUR' }, status: 'Commande expédiée', date: iso(T - 90 * J) }] } },
    harvest_111_inbox: { capturedAt: iso(T), nItems: 3, payload: { conversations: [conv(502224163039, T - 13 * J, { description: 'ancien' }), conv(U2, T - H, { uuid: U2 }), conv(U1, T - 60000, { uuid: U1, unread: true })] } },
    harvest_111_conv_601: { capturedAt: iso(T), payload: { conversation: { id: 601, uuid: U1, opposite_user: { id: 900, login: 'qui' }, item_photos: [{ url: 'https://images1.vinted.net/p.jpg' }], messages: [{ entity_type: 'message', created_at_ts: 10, entity: { body: 'premier', user_id: 900 } }, { entity_type: 'message', created_at_ts: 20, entity: { body: 'dernier mot', user_id: 900 } }] } } },
  };
}
const ONG = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 };
async function jouer(src) {
  const lignes = base();
  const f = faireFond({ src, lignes, store: {}, connecte: '111', comptes: [{ vinted_user_id: '111', login: 'shop' }], permis: true, vrm: (q) => (q.mode === 'permis' ? { status: 200, body: { ok: true, plan: 'pro', quota: null } } : null) });
  // La fausse base : les filtres que ces lectures emploient (id=eq, id=like, id=in, data->…=eq/in/gte), la projection `select`.
  const lireChamp = (d, ch) => { const p = ch.replace(/^data->>?/, '').split(/->>?/); let v = d; for (const k of p) v = v == null ? undefined : v[/^\d+$/.test(k) ? Number(k) : k.replace(/"/g, '')]; return /->>[^>]*$/.test(ch) && v != null && typeof v !== 'object' ? String(v) : v === undefined ? null : v; };
  f.ctx.sbGet = async (u) => {
    if (f.__ko && f.__ko.test(u)) return null;
    const [, q] = String(u).split('?'); let l = Object.entries(lignes).map(([id, data]) => ({ id, data })), sel = '';
    for (const part of q.split('&')) { const i = part.indexOf('='); const k = part.slice(0, i), v = decodeURIComponent(part.slice(i + 1));
      if (k === 'select') { sel = v; continue; } if (['order', 'limit', 'updated_at', 'owner'].includes(k)) continue;
      const val = (x) => (k === 'id' ? x.id : k.startsWith('meta') ? undefined : lireChamp(x.data, k)), op = v.slice(0, v.indexOf('.')), arg = v.slice(v.indexOf('.') + 1);
      l = l.filter((x) => { const y = val(x); return op === 'eq' ? String(y) === arg : op === 'like' ? new RegExp('^' + arg.replace(/[*%]/g, '.*') + '$').test(String(y)) : op === 'in' ? arg.slice(1, -1).split(',').includes(String(y)) : true; }); }
    return l.map((x) => Object.fromEntries(sel.split(',').map((c) => { const m = /^([A-Za-z0-9_]+):(.*)$/.exec(c), nom = m ? m[1] : c, ch = m ? m[2] : c; return [nom, ch === 'id' ? x.id : ch === 'data' ? x.data : ch.startsWith('data') ? lireChamp(x.data, ch) : null]; })));
  };
  f.ctx.lireMain = async (k) => Object.fromEntries(k.map((c) => [c, lignes.main[c]]));
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.offrePanneau = async () => ({ etat: 'libre' });
  f.ctx.iaOffertesReste = async () => null;
  f.ctx.apiFavorisCarte = async () => (f.__muet ? { ok: false } : { ok: true, json: { ok: true, vue: { auto: { reglages: { actif: true, parHeure: 12, parJour: 30, heureDebut: 0, heureFin: 24, lot: true } } } } });
  return { f, lignes, clair: (x) => JSON.parse(JSON.stringify(x === undefined ? null : x)) };
}
async function controler(src, IA) {
  ko = 0;
  const { f, clair } = await jouer(src);
  // M
  const l = clair(await f.ctx.carteListes({ from: 'vrm-badge', action: 'carteListes' }, ONG).catch((e) => ({ err: String(e && e.message) }))), ms = (l && l.messages && l.messages.liste) || [];
  dit(ms.length === 3, 'M1 les trois conversations sont là (deux UUID, une ancienne)', l && l.err ? l : ms.map((x) => x.conv));
  dit(ms[0] && ms[0].conv === U1 && ms[1] && ms[1].conv === U2, 'M2 la plus récente d’abord', ms.map((x) => x.conv));
  dit(ms[0] && ms[0].texte === 'dernier mot', 'M3 le texte manquant vient du fil rangé de CETTE conversation (son dernier message)', ms[0] && ms[0].texte);
  dit(ms[1] && !ms[1].texte, 'M4 fil pas rangé ⇒ aucun texte inventé', ms[1]);
  // N : la même conversation sous ses deux noms n'en fait qu'une, sous son n° d'avant, photo gardée
  const bo = clair(await f.ctx.inboxFusionnee('harvest_111_inbox', { __tete: true, pagination: null, conversations: [{ id: U1, uuid: U1, unread: true, updated_at: iso(Date.now()), opposite_user: { id: 900 }, item_photos: null }] })), bc = (bo && bo.conversations) || [];
  dit(bc.filter((x) => String(x.uuid || x.id) === U1).length === 1 && bc[0] && bc[0].id === 601 && bc[0].uuid === U1, 'N1 un fil rangé qui porte les deux noms ⇒ le n° d’avant, une seule ligne', bc.map((x) => x.id));
  dit(bc.some((x) => x.id === U2), 'N2 n° pas encore su ⇒ l’uuid reste (rien n’est jeté)', bc.map((x) => x.id));
  // C
  // 31 déc. (Julien : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté. Pas les
  //   autres. ») <un-compte-regle> : le bénéfice de l'app (`vrm_benefice_jours`, TOUS les comptes) n'est plus ni lu ni rendu au panneau ;
  //   le panneau calcule celui de CE compte sur SES ventes. Remplace l'attente « 2 924,30 €, 49 ventes ».
  const lus0 = []; const sb0 = f.ctx.sbGet, lm0 = f.ctx.lireMain; f.ctx.sbGet = async (u) => { lus0.push(String(u)); return sb0(u); }; f.ctx.lireMain = async (k) => { lus0.push('main:' + k.join()); return lm0(k); };
  const c = clair(await f.ctx.accueilChiffres()); f.ctx.sbGet = sb0; f.ctx.lireMain = lm0;
  dit(c && c.ok && !c.benefice && !lus0.some((u) => /benefice/.test(u)), 'C1 le bénéfice de tous les comptes n’est ni lu ni rendu au panneau', { c, lus0 });
  // R
  const a = clair(await f.ctx.carteAchats({ from: 'vrm-badge' }, ONG)), r = (a.retraits && a.retraits.liste) || [];
  const de = (id) => r.find((x) => x.id === id);
  dit(r.length === 3 && !de('e:VG3'), 'R1 la liste de l’app, sans le colis retiré depuis', r.map((x) => x.id));
  dit(de('e:XW1TS') && de('e:XW1TS').code === '8911 + 8108' && /Consigne du Port, 1 quai Est, 35400 SAINT-MALO/.test(de('e:XW1TS').point), 'R2 les deux codes et le point relais de CE n°', de('e:XW1TS'));
  dit(de('e:XW1TS') && de('e:XW1TS').tx === '5001001' && de('e:XW1TS').prix === 34.99, 'R3 relié à son achat par identité (photo, prix)', de('e:XW1TS'));
  dit(de('e:MR2') && de('e:MR2').code === '605121' && !de('e:MR2').titre && de('e:MR2').limite === dansJours(2), 'R4 colis pas relié : son code et sa limite, aucun article deviné', de('e:MR2'));
  dit(de('e:VG4') && de('e:VG4').code === 'L24165', 'R5 arrivé après la dernière publication ⇒ ajouté', r.map((x) => x.id));
  const g = a.groupes[0].achats; dit(g.find((x) => x.tx === '5001001').recu === 1 && !g.find((x) => x.tx === '5001009').recu, 'R6 le reçu : seulement l’achat dont le n° est dans l’e-mail', g);
  dit(g.find((x) => x.tx === '5001009').etat === 'pas_su', 'R7 « en livraison » depuis 90 jours ⇒ pas su', g.find((x) => x.tx === '5001009'));
  f.__ko = /email_track/; const a2 = clair(await f.ctx.carteAchats({ from: 'vrm-badge' }, ONG)); dit(a2.retraits === null, 'R8 lecture ratée ⇒ null, jamais « rien à retirer »', a2.retraits); f.__ko = null;
  // A
  const au = clair(await f.ctx.automatisationsCarte('111', OWNER).catch((e) => ({ err: String(e) }))); dit(au && au.favoris && au.favoris.auto && au.favoris.auto.actif === true && au.favoris.auto.parHeure === 12, 'A1 allumé au serveur ⇒ montré allumé', au && au.favoris);
  const f2 = await jouer(src); f2.f.__muet = true; const au2 = clair(await f2.f.ctx.automatisationsCarte('111', OWNER).catch(() => null)); dit(au2 && au2.favoris && au2.favoris.auto === null, 'A2 serveur muet ⇒ pas su (null), jamais « éteint »', au2 && au2.favoris);
  // T : un n° sans e-mail de suivi ⇒ le transporteur de SA forme propre, sinon rien (n° inventés).
  const mT = /const transpParForme = (\(n\) => \{.*?\});\n/.exec(fs.readFileSync(src, 'utf8')), T = mT ? vm.runInNewContext('(' + mT[1] + ')') : () => 'absent';
  dit(T('ZW000000000TS') === 'chronopost' && T('VGS0000000000000') === 'vinted' && T('00000000') === 'mondialrelay' && T('000000000000') === '' && T('AB000000000FR') === '' && /const c = transpParForme\(x\.suivi\)/.test(fs.readFileSync(src, 'utf8')), 'T1 transporteur par forme propre, sinon « — »', [T('ZW000000000TS'), T('000000000000')]);
  // I
  const p = IA.prefsIaParDefaut(OWNER, 'pro'), q = IA.prefsIaParDefaut(OWNER, 'extension');
  dit(p && p.message && !p.offreMode && p.pourcentage == null, 'I1 19,99 € : rien à écrire, un secours unique, aucune remise', p); dit(q === null, 'I2 9,99 € : un message reste demandé', q);
  return ko;
}
(async () => {
  const src = fs.readFileSync(BG, 'utf8'), IA = await import(path.join(R, 'api', '_lib', 'favoris.js')).then((m) => ({ prefsIaParDefaut: m.prefsIaParDefaut || (() => undefined) }));
  const n = await controler(BG, IA); console.log(n ? `\n${n} KO` : '\nTout est bon');
  if (process.argv.includes('--mutation') && !n) {
    const M = [['M uuid jeté', "filter((x) => x && typeof x === 'object' && estIdConv(x.id)).sort(", "filter((x) => x && typeof x === 'object' && RE_N_BOITE.test(String(x.id))).sort("],
      ['N identité', 'm.set(String(x.uu).toLowerCase(), String(x.cid))', '0'], ['M texte', 'await completerConvs(u, cs);', ''], ['C en cours oubliées', 'for (const src of [finB, pubB.encours', 'for (const src of [finB, 0 && pubB.encours'], ['R retiré gardé', "(r && r.st === 'delivered')", 'false'], ['R lecture ratée', "if (!Array.isArray(rows)) return null;\n  const nu =", "if (!Array.isArray(rows)) return { at: 0, liste: [] };\n  const nu ="],
      ['A muet = éteint', 'return m ? m.v : null;', 'return autoFavNet(null);'], ['T forme douteuse', "'mondialrelay' : ''; };", "'mondialrelay' : 'chronopost'; };"], ['R vieux envois', 'maintenant - a.date > 45 * 864e5', 'false']];
    const os = require('os'), tmp = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ext5807-')), 'background.js'), ecrire = (t) => { fs.writeFileSync(tmp, t); return tmp; };
    let mal = 0; muet = true;
    for (const [nom, a, b] of M) { if (!src.includes(a)) { console.log('  KO  mutation introuvable : ' + nom); mal++; continue; } const k = await controler(ecrire(src.replace(a, b)), IA).catch(() => 1); console.log((k ? '  OK  ' : '  KO  ') + 'mutation « ' + nom + ' » ' + (k ? 'rouge' : 'PAS VUE')); if (!k) mal++; }
    process.exit(mal ? 1 : 0);
  }
  process.exit(n ? 1 : 0);
})();
