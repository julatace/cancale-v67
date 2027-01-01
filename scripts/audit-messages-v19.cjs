#!/usr/bin/env node
// ══ AUDIT — MESSAGES, 31 DÉCEMBRE (v19) ══
// Julien : « c'est marqué à chaque fois “dernier message pas encore lu”, ça ne me convient pas ; ça doit être comme dans Vinted » ;
// « arrête les offres […] il faut que ce soit très pertinent et très cohérent » ; une notification ouvre la bonne chose.
//   A  la rangée : offre, étape de commande, message, sinon l'article ; jamais une phrase qui dit « pas lu » ; jamais une offre à soi par défaut
//   B  l'extension (le VRAI background.js) range le dernier message que la boîte donne, offre comprise, et le titre de l'article
//   C  les vues : « À répondre » = le dernier message vient de l'autre et attend ; plus de vue « Offres »
//   D  une conversation demandée par une notification est montrée quoi qu'il y ait devant (nombre, uuid ou n°, compte)
//   E  la notification touchée n'est jamais perdue ni jouée deux fois (le VRAI public/sw.js)
// `--prouve` : chaque règle réaffaiblie doit rougir. Données inventées.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = path.join(R, 'src');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const MODULES = ['messagesLisibles.js', 'filUnique.js', 'messages/apercuFil.js', 'messages/aRepondre.js', 'messages/montresParCompte.js', 'messagesSiteLien.js', 'notifEnAttente.js', 'cibleNotif.js'];
const UID = '515151', OPP = 9001, U = (n) => `0b7c1f9e-0000-7a2b-9c3d-00000000000${n}`;
const T0 = Date.now(), iso = (min) => new Date(T0 - min * 60000).toISOString();

async function juger(remplace = {}) {
  const r = [], dit = (c, m, d) => r.push({ c: !!c, m, d });
  const M = {};
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-msg19-'));
  for (const f of MODULES) {   // une copie seulement si elle est mutée ; ses imports relatifs deviennent absolus
    const id = 'src/' + f; let ou = path.join(SRC, f);
    if (remplace[id] != null) { ou = path.join(tmp, f.replace(/\//g, '_').replace(/\.js$/, '.mjs')); fs.writeFileSync(ou, remplace[id].replace(/from '(\.\.?\/[^']+)'/g, (_, p) => `from 'file://${path.resolve(path.dirname(path.join(SRC, f)), p)}'`)); }
    M[f] = await import('file://' + ou);
  }
  const { extraitConversation, dernierDuFil, offreFinie } = M['messagesLisibles.js'], { convVinted } = M['filUnique.js'], { apercuDuFil } = M['messages/apercuFil.js'], { filARepondre, attendVinted } = M['messages/aRepondre.js'];
  const dits = (k, v) => k + (v && v.m != null ? '(' + v.m + ')' : '');
  const acc = { vinted_user_id: UID }, boite = (o = {}) => ({ id: 7001, updated_at: iso(5), unread: false, opposite_user: { id: OPP, login: 'acheteur_banc' }, _acc: acc, ...o });
  const ts = Math.round((T0 - 5 * 60000) / 1000);
  const resume = (o) => ({ opp: String(OPP), derTs: ts, titre: 'Veste banc', ...o });
  const rangee = (c, res, paire = null, offre = null) => { const ex = extraitConversation(c, res, paire && paire.titre); const e = convVinted(c, paire, undefined, dernierDuFil(ex)); return { ex, e, ap: apercuDuFil(e, { offre, titre: e.titre, t: dits, montant: (x) => String(x) }) }; };

  // A · la rangée
  const paire = { titre: 'Veste banc', item: 1, tx: 2 };
  const recue = rangee(boite(), resume({ dt: 'offer_request_message', der: OPP, dp: '45.0', dst: '10', dcur: 'true' }), paire);
  dit(recue.ap.texte === 'msg.offre.recue(45) · msg.offre.attente' && recue.e.deMoi === false, 'A1 une offre reçue, lue dans le fil : dite en mots (avant : « pas encore lu »)', recue.ap);
  const tienne = rangee(boite(), resume({ dt: 'offer_message', der: UID, dp: '50.0' }), paire);
  dit(tienne.ap.texte === 'msg.offre.tienne(50)' && tienne.e.deMoi === true && tienne.e.nonLu === false, 'A2 ton offre en dernier : « ton offre », jamais « non lu »', tienne.ap);
  const etape = rangee(boite(), resume({ dt: 'action_message', dti: 'Commande expédiée' }), paire);
  dit(etape.ap.texte === 'Commande expédiée' && etape.e.deMoi === null, 'A3 une étape de commande : son titre, auteur pas su', etape.ap);
  const rien = rangee(boite(), null, paire);
  dit(rien.ap.etat === 'article' && rien.ap.texte === 'Veste banc', 'A4 aucun message lu : l’article, comme la boîte de Vinted', rien.ap);
  const nue = rangee(boite(), null, null);
  dit(nue.ap.etat === 'rien' && nue.ap.texte === '', 'A5 rien de su : rien d’écrit (la personne, la date, la photo suffisent)', nue.ap);
  const dm = rangee(boite({ dm: { dt: 'offer_request_message', der: OPP, dp: '30', dst: 10, dcur: true }, titre: 'Sac banc' }), null, null);
  dit(dm.ap.texte === 'msg.offre.recue(30) · msg.offre.attente', 'A6 le dernier message de la BOÎTE suffit, sans fil capté', dm.ap);
  const autre = rangee(boite({ dm: { dt: 'offer_message', der: 777, dp: '30' } }), null, null);
  dit(autre.ex.offre && autre.ex.offre.sens === 'inconnu' && autre.e.deMoi === null, 'A7 auteur d’une autre sorte d’identifiant : pas su, jamais « ton offre »', autre.ex);
  const vieux = rangee(boite({ dm: { dt: 'message', der: OPP, db: 'Toujours dispo ?' } }), resume({ dt: 'message', der: UID, db: 'Vieux message', derTs: ts - 9999 }), paire);
  dit(vieux.ap.texte === 'Toujours dispo ?' && vieux.e.deMoi === false, 'A8 un fil capté plus vieux que la boîte ne passe jamais devant elle', vieux.ap);
  dit(rangee(boite(), resume({ dt: 'offer_request_message', der: OPP, dp: '45', dst: '10', dcur: 'true' }), paire, { prix: 45 }).ap.texte === 'Veste banc', 'A9 la même offre est déjà l’étiquette : l’article, pas deux fois le montant');
  const ecran = remplace['src/ecrans/FilsTous.jsx'] || lire('src/ecrans/FilsTous.jsx');
  dit(!/apercuPasLu/.test(ecran) && ['fr', 'en', 'es', 'it', 'de'].every((l) => !/apercuPasLu/.test(lire(`src/i18n/langues/${l}/messages.js`))), 'A10 la phrase « pas encore lu » n’existe plus, dans aucune langue');

  // B · l'extension
  try {
    const src = remplace.fond ? (() => { const f = path.join(tmp, 'background.js'); fs.writeFileSync(f, remplace.fond); return f; })() : cheminSource();
    const conv = (n, lm) => ({ id: U(n), conversation_type: 'inquiry', created_at: iso(5000), is_unread_by_current_user: false, data: { items: [{ title: 'Article banc ' + n, photos: [{ url: 'https://images1.vinted.net/b' + n + '.jpg' }] }] },
      last_message: lm, opposite_users: [{ type: 'user', data: { id: String(9000 + n), login_name: 'acheteur' + n } }] });
    const lm = (type, entity, min) => ({ id: 'm', message_type: 'x', created_at: iso(min), sender_id: 'abc', data: { entity_type: type, entity } });
    const lignes = { [`harvest_${UID}_inbox`]: { type: 'inbox', uid: UID, domain: 'www.vinted.fr', capturedAt: iso(9000), nItems: 1, payload: { conversations: [{ id: 4001, description: 'ancienne', unread: false, updated_at: iso(9000), opposite_user: { id: 1, login: 'vieux' } }] } } };
    const f = faireFond({ src, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr' }], onglets: [], vinted: () => ({ status: 404, body: {} }) });
    await f.ctx.storeHarvest('www.vinted.fr', 'inbox', null, JSON.stringify({ conversations: [conv(1, lm('offer_request_message', { user_id: 9001, status: 10, current: true, price: { amount: '45.0', currency_code: 'EUR' } }, 5)), conv(2, lm('action_message', { title: 'Commande expédiée' }, 6)), conv(3, lm('message', { body: 'Bonjour', user_id: 9003 }, 7))], pagination: {} }), 'https://api.vinted.fr/messaging/main/inbox', 7, 'GET', 200);
    const cs = ((f.lignes[`harvest_${UID}_inbox`] || {}).payload || {}).conversations || [], c = (n) => cs.find((x) => x.id === U(n)) || {};
    dit(c(1).dm && c(1).dm.dt === 'offer_request_message' && Number(c(1).dm.dp) === 45 && c(1).dm.der === 9001, 'B1 la boîte rangée garde l’offre du dernier message (avant : rien)', c(1).dm);
    dit(c(2).dm && c(2).dm.dti === 'Commande expédiée' && !('der' in c(2).dm), 'B2 l’étape de commande ; auteur absent, rien d’inventé', c(2).dm);
    dit(c(1).titre === 'Article banc 1' && c(3).description === 'Bonjour', 'B3 le titre de l’article (un seul) ; le texte écrit reste où il était', [c(1).titre, c(3).description]);
    dit(rangee({ ...c(1), _acc: acc }, null).ap.texte === 'msg.offre.recue(45) · msg.offre.attente', 'B4 de bout en bout : boîte de Vinted ⇒ extension ⇒ rangée de l’app');
    dit(f.ctx.texteDeDernier(c(1).dm) === '45,00 €' && f.ctx.texteDeDernier(c(2).dm) === 'Commande expédiée', 'B5 le panneau dit la même chose, par la même donnée');
  } catch (e) { dit(false, 'B l’extension a levé', String(e && e.stack).slice(0, 300)); }

  // C · les vues
  const fil = (ex, e) => ({ convs: [e], dernier: Object.assign(e, { attend: attendVinted({ cote: 'seller', etat: 'question', offreClose: offreFinie(ex) }) }), nonLu: e.nonLu });
  dit(filARepondre(fil(recue.ex, recue.e)) === true, 'C1 une offre reçue qui attend est « À répondre »');
  const refusee = rangee(boite(), resume({ dt: 'offer_request_message', der: OPP, dp: '45', dst: '30' }), paire);
  dit(filARepondre(fil(refusee.ex, refusee.e)) === false, 'C2 une offre refusée n’attend plus rien');
  dit(filARepondre(fil(tienne.ex, tienne.e)) === false && filARepondre(fil(etape.ex, etape.e)) === false, 'C3 ton offre, une étape de commande : pas « À répondre »');
  const vues = [...ecran.matchAll(/options=\{\[(\[.*)$/gm)].map((m) => [...m[1].matchAll(/\['(\w+)', tr\('verre2\.msg/g)].map((x) => x[1]));
  dit(vues.length === 2 && vues.every((v) => v.slice(0, 3).join() === 'toutes,arepondre,nonlues' && !v.includes('offres')), 'C4 les vues : Toutes · À répondre · Non lues (Litiges seulement s’il y en a) ; plus d’« Offres »', vues);
  dit((ecran.match(/'data-cible': k === 'arepondre' \? 'offres' : undefined/g) || []).length === 2, 'C5 une notification d’offres ouvre « À répondre »');

  // D · la conversation d'une notification
  const { filsMontresParCompte } = M['messages/montresParCompte.js'], { estConversationDemandee, demanderConversation, conversationDemandee } = M['messagesSiteLien.js'];
  const L = Array.from({ length: 90 }, (_, i) => ({ cle: 'f' + i, convs: [{ conv: String(100 + i), uuid: i === 80 ? U(8) : '', compte: UID }] }));
  const g = [{ cle: 'vinted:' + UID, fils: L }];
  dit(filsMontresParCompte(g)[0].vus.length === 60, 'D1 sans demande : 60 conversations par compte');
  dit([{ conv: '180', compte: '' }, { conv: U(8), compte: UID }].every((d) => filsMontresParCompte(g, {}, undefined, (f) => estConversationDemandee(f, d))[0].vus.some((f) => f.cle === 'f80')), 'D2 la 81e est montrée si elle est demandée, par son n° ou par son uuid');
  dit(!estConversationDemandee(L[80], { conv: '180', compte: '999' }) && !estConversationDemandee(L[80], { conv: '', compte: '' }), 'D3 jamais la conversation d’un autre compte, jamais « n’importe laquelle »');
  demanderConversation({ conv: '180' }, T0); dit(!!conversationDemandee(T0 + 1000) && !conversationDemandee(T0 + 61000), 'D4 la demande vit une minute');

  // E · la notification touchée
  try {
    const cache = () => { const boites = new Map(); return { boites, open: async (n) => { if (!boites.has(n)) boites.set(n, new Map()); const b = boites.get(n); return { put: async (k, v) => { b.set(String(k), v); }, match: async (k) => { const v = b.get(String(k)); return v ? v.clone() : undefined; } }; }, delete: async (n) => boites.delete(n), keys: async () => [...boites.keys()], match: async () => undefined }; };
    const toucher = async (caches, fenetres, url) => {
      const ec = {}, ouvertes = [];
      const ctx = { self: { addEventListener: (t, fn) => { (ec[t] = ec[t] || []).push(fn); }, skipWaiting: () => {}, registration: {}, location: { origin: 'https://vrm.center' } }, caches, clients: { matchAll: async () => fenetres, openWindow: async (u) => { ouvertes.push(u); }, claim: async () => {} },
        Response, Request, Headers, URL, URLSearchParams, setTimeout, clearTimeout, console, fetch: async () => new Response(''), location: { origin: 'https://vrm.center', href: 'https://vrm.center/sw.js' }, atob, btoa, crypto: globalThis.crypto, TextEncoder, TextDecoder, AbortController, Blob };
      ctx.globalThis = ctx; vm.runInNewContext(remplace.sw || lire('public/sw.js'), ctx);
      const attentes = []; for (const fn of ec.notificationclick || []) fn({ notification: { close: () => {}, data: { url } }, action: '', waitUntil: (p) => attentes.push(p) });
      await Promise.all(attentes); return ouvertes;
    };
    const N = M['notifEnAttente.js'], O = 'https://vrm.center', url = '/?tab=messages&cible=conv&conv=7001';
    { const c = cache(), recus = []; await toucher(c, [{ url: O + '/', visibilityState: 'hidden', focused: false, focus: async () => {}, postMessage: (m) => recus.push(m) }], url);
      dit(recus.length === 1 && recus[0].url === url && !!recus[0].jeton, 'E1 app ouverte : le message part, avec son jeton', recus);
      dit((await N.prendreNotif(Date.now(), c, O)) === url, 'E2 l’app n’a pas entendu (elle s’ouvrait) : l’adresse l’attend');
      dit((await N.prendreNotif(Date.now(), c, O)) === '', 'E3 … une seule fois'); }
    { const c = cache(), recus = []; await toucher(c, [{ url: O + '/', focus: async () => {}, postMessage: (m) => recus.push(m) }], url);
      dit(N.notifRecue(recus[0].jeton, c) === true && N.notifRecue(recus[0].jeton, c) === false && (await N.prendreNotif(Date.now(), c, O)) === '', 'E4 message entendu : jamais rejoué'); }
    { const c = cache(), o = await toucher(c, [], url); dit(o.length === 1 && o[0] === url, 'E5 app fermée : elle s’ouvre sur l’adresse', o);
      dit((await N.prendreNotif(Date.now() + 3 * 60000, c, O)) === '', 'E6 plus de deux minutes : oubliée'); }
    { const c = cache(); await toucher(c, [], 'https://ailleurs.test/?tab=messages'); dit((await N.prendreNotif(Date.now(), c, O)) === '', 'E7 une adresse d’un autre site n’est jamais suivie'); }
  } catch (e) { dit(false, 'E le service worker a levé', String(e && e.stack).slice(0, 300)); }
  // F · la rangée d'une vente, partout où Ventes la dessine
  const { cibleRangVente, selecteursCible } = M['cibleNotif.js'];
  dit(cibleRangVente({ site: 'vinted', cle: 'v:7001' }) === 'vente:7001 colis:7001' && cibleRangVente({ site: 'vinted', id: '7001' }) === 'vente:7001 colis:7001', 'F1 une rangée de vente porte SON n° de transaction (vente et colis)');
  dit(cibleRangVente({ site: 'vinted', cle: 'v:mail_abc' }) === undefined && cibleRangVente({ site: 'vinted', id: 'mail_abc' }) === undefined && cibleRangVente({ site: 'ebay', id: '12' }) === undefined && cibleRangVente({ site: 'leboncoin', id: 'L1' }) === 'lbcvente:L1', 'F2 sans n° : aucun repère (jamais deviné) ; Leboncoin : le sien');
  const pose = { 'src/natif/ecrans/Ventes.jsx': 4, 'src/natif/ecrans/VentesBureau.jsx': 2, 'src/natif/ecrans/VentesTableau.jsx': 2, 'src/ecrans/VentesToutes.jsx': 1 };
  dit(Object.entries(pose).every(([f, n]) => ((remplace[f] || lire(f)).match(/'data-cible': cibleRangVente\(/g) || []).length === n), 'F3 posé sur chaque rangée : téléphone (à expédier, en route), ordinateur, « Toutes »');
  const v = selecteursCible({ type: 'vente', tx: '7001' }), p = selecteursCible({ type: 'colonne', colonne: 'prets' });
  dit(v.cases.some((x) => /data-vq-toutes/.test(x)) && selecteursCible({ type: 'achat', tx: '9' }).cases.length === 3 && /n-v3-ligne-corps/.test(v.ouvrir) && p.essais.includes('[data-vn-liste="envoyer"]'), 'F4 vente hors de la case montrée ⇒ « Toutes » ; le rappel du matin éclaire « À envoyer »');
  fs.rmSync(tmp, { recursive: true, force: true });
  return r;
}
const MUT = [
  ['A l’offre redevient muette', 'src/messagesLisibles.js', "if (ex.kind === 'offer' && ex.offre) return", "if (ex.kind === 'jamais') return"],
  ['A l’étape de commande redevient muette', 'src/messagesLisibles.js', "if (ex.kind === 'event') return", "if (ex.kind === 'event') return null; if (0) return"],
  ['A « ton offre » par défaut', 'src/messagesLisibles.js', "[opp, uid].some((v) => v != null && String(v) === String(d.der))", 'true'],
  ['A la boîte ignorée', 'src/messagesLisibles.js', "if (!d || typeof d !== 'object' || !d.dt) return null;", 'return null;'],
  ['A le montant écrit deux fois', 'src/messages/apercuFil.js', 'if (o && !(offre && Number(offre.prix) === Number(o.montant)))', 'if (o)'],
  ['B l’extension jette le dernier message', 'fond', "...(c.dm && typeof c.dm === 'object' ? { dm: c.dm } : {}), ", ''],
  ['B l’auteur inventé', 'fond', 'RE_N_BOITE.test(String(v))) };', 'true) };'],
  ['C l’offre refusée attend encore', 'src/messagesLisibles.js', "ex.offre.etat !== 'attente'", 'false'],
  ['C la vue Offres revient', 'src/ecrans/FilsTous.jsx', "['arepondre', tr('verre2.msg.aRepondre')], ", "['arepondre', tr('verre2.msg.aRepondre')], ['offres', tr('verre2.msg.offres')], "],
  ['D la 81e cachée', 'src/messages/montresParCompte.js', ', garder ? fils.findIndex(garder) + 1 : 0', ''],
  ['D l’uuid ignoré', 'src/messagesSiteLien.js', '(c.uuid && String(c.uuid) === d.conv)', 'false'],
  ['D un autre compte', 'src/messagesSiteLien.js', '(!d.compte || !c.compte || String(c.compte) === d.compte)', 'true'],
  ['E l’adresse n’est plus rangée', 'sw', 'const range = rangerNotif(url, jeton);', 'const range = null;'],
  ['E rejouée', 'src/notifEnAttente.js', 'if (jeton && jeton === derniere) return false;', ''],
  ['E sans limite d’âge', 'src/notifEnAttente.js', 'if (!(age >= 0 && age < NOTIF_FRAIS_MS)) return', 'if (false) return'],
  ['F la rangée du téléphone sans repère', 'src/natif/ecrans/Ventes.jsx', "'data-cible': cibleRangVente(r), 'data-vn-route'", "'data-vn-route'"],
  ['F un n° deviné', 'src/cibleNotif.js', "return /^\\d{1,20}$/.test(id) ? attrCible", 'return id || r.cle ? attrCible'],
  ['E un autre site suivi', 'src/notifEnAttente.js', 'u.origin !== origine || ', ''],
];
(async () => {
  let ko = 0; const r = await juger();
  for (const x of r) { if (!x.c) ko++; console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c || x.d === undefined ? '' : ' — ' + JSON.stringify(x.d))); }
  if (process.argv.includes('--prouve')) for (const [nom, ou, a, b] of MUT) {
    const t = ou === 'fond' ? fs.readFileSync(cheminSource(), 'utf8') : ou === 'sw' ? lire('public/sw.js') : lire(ou);
    if (!t.includes(a)) { ko++; console.log('❌ mutation « ' + nom + ' » : texte introuvable'); continue; }
    const rouge = (await juger({ [ou]: t.replace(a, b) })).filter((x) => !x.c);
    if (!rouge.length) ko++; console.log((rouge.length ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge.length ? 'rouge (' + rouge.map((x) => x.m.split(' ')[0]).join(' ') + ')' : 'RESTÉE VERTE'));
  }
  console.log(ko ? `❌ audit-messages-v19 : ${ko} rouge(s)` : '✅ audit-messages-v19 : tout est vert'); process.exit(ko ? 1 : 0);
})();
