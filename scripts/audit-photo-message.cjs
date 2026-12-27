#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  DES PHOTOS DANS UNE CONVERSATION VINTED, DEPUIS VRM (23 déc., ext. 5.784.0 `photomessage`)
//
//  Julien (23 déc.) : « répondre directement aux conversations, avec toutes les fonctionnalités que Vintex propose :
//  accepter, refuser, faire une offre, envoyer un message, envoyer une photo, absolument tout ».
//  Le VRAI background.js (scripts/_fond-vm.cjs), la commande `photo` de la file « À distance » :
//   P1  2 photos (une ligne `cmd_photo_*` + une photo d'annonce vinted.net) ⇒ conversation lue, 2 téléversements puis UNE
//       réponse, tout depuis la PAGE (jeton de la page, aucun `Authorization`), `photo_temp_uuids` = les temp_uuid envoyés,
//       « fait » seulement relu (message NEUF de ce compte avec 2 photos) ;
//   P2  réponse acceptée mais la conversation relue ne la porte pas ⇒ « pas vu » (jamais « fait ») ;
//   P3  une ligne dont l'empreinte ne correspond plus ⇒ rien ne part (aucune écriture), la photo est nommée ;
//   P4  403 sur le téléversement ⇒ pause (code d'attente), aucune réponse envoyée ;
//   P5  400 sur le téléversement ⇒ « photo 1 refusée (téléversement) », aucune réponse envoyée ;
//   P6  liste blanche : une autre conversation, une autre adresse ⇒ refusées, rien ne part ;
//   P7  conversation pas rendue par la session de l'onglet ⇒ autre compte, aucune écriture ;
//   P8  `photo[type]` appris de SA page /inbox (jamais d'une annonce) et repris au prochain envoi ;
//   P9  la règle de la commande (`adistCommande`, recopiée de l'app) : forme permise, 5 photos refusées, adresse hors vinted.net
//       refusée ; `distanceExecuter` route `photo` ; les lignes effacées (DELETE de CES ids, propriétaire posé).
//  Preuves (§6.1) : `--src <background.js>` juge une autre copie (5.779 : rouge) ; `--prouve` joue les mutations.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = cheminSource();
const MUTATIONS = {
  'relue-sans-preuve': ["const par = c2 ? messagePhotoDans(c2, uid, avant, idMsg, lu.photos.length) : '';", "const par = 'neuf';"],
  'sans-empreinte': ["if ((await sha256HexOctets(u8)) !== String(x.h || '')) return dire", "if (false) return dire"],
  'liste-ouverte': ["  if (a === '/api/v2/photos') return true;\n  return !!c &&", "  return true;\n  return !!c &&"],
  'temps-null': ['c.reply.photo_temp_uuids = l;', 'c.reply.photo_temp_uuids = null;'],
  'frein-ignore': ['    if (frein(rp)) return pauseDit(rp, `photo ${i + 1}`);\n', ''],
  'type-item': ["if (!m || m[1] === 'item' || m[1] === 'user') return false;", 'if (!m) return false;'],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1 && /❌ P\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + ((r.stdout || '').match(/❌ P\d+/g) || []).join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-photo-msg-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const JETON_PAGE = 'jeton-de-la-page-0123456789abcdef';
const OCTETS = Buffer.from('FAUXJPEG-banc-photo-message-0123456789');
const B64 = OCTETS.toString('base64'), H = crypto.createHash('sha256').update(OCTETS).digest('hex');
const REF = 'cmd_photo_banc0001aa';
const URL_ANNONCE = 'https://images1.vinted.net/t/banc/f800/photo-annonce.jpeg';
const ARGS = (o = {}) => ({ conv: '302', texte: o.texte == null ? 'Voici la semelle' : o.texte, photos: o.photos || [{ ref: REF, h: o.h || H, n: OCTETS.length }, { url: URL_ANNONCE }] });

function monter(o = {}) {
  const lignes = { [REF]: { v: 1, b64: B64, t: 'image/jpeg' } };
  const etat = { reponse: false, temps: [], lectures: 0 };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store: o.store || {},
    cdn: () => ({ status: 200, body: 'JPEGDATA-annonce' }),
    vinted: (e) => {
      const ch = e.chemin.split('?')[0];
      if (e.methode === 'GET' && ch === '/api/v2/conversations/302') {
        if (o.conv404) return { status: 404, body: { code: 404 } };
        etat.lectures++;
        const msgs = [{ entity_type: 'message', entity: { id: 9001, user_id: 201, body: 'Elle est dispo ?', photos: [] } }];
        if (etat.reponse && !o.jamaisRelue) msgs.push({ entity_type: 'message', entity: { id: 9002, user_id: Number(UID), body: 'Voici la semelle', photos: etat.temps.map((t, i) => ({ id: 70 + i })) } });
        return { status: 200, body: { code: 0, conversation: { id: 302, allow_reply: true, opposite_user: { id: 201 }, messages: msgs } } };
      }
      if (e.methode === 'POST' && ch === '/api/v2/photos') {
        if (o.photoStatut) return { status: o.photoStatut, body: { code: 99, message: 'refusée' } };
        let t = ''; try { t = e.corps && typeof e.corps.get === 'function' ? String(e.corps.get('photo[temp_uuid]') || '') : ''; } catch (_) {}
        if (t) etat.tempEnvoye = true;
        t = t || `0000000${etat.temps.length + 1}-0000-4000-8000-00000000000${etat.temps.length + 1}`;   // 26 déc. (mesuré) : Vinted fabrique et rend le temp_uuid
        etat.temps.push(t);
        return { status: 200, body: { id: 70 + etat.temps.length, temp_uuid: t } };
      }
      if (e.methode === 'POST' && ch === '/api/v2/conversations/302/replies') { etat.reponse = true; return { status: 200, body: { code: 0, reply: { id: 'pas-un-id-connu' } } }; }
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON_PAGE } : null), scripts: [] };
  const fetchFond = f.ctx.fetch;
  f.supprime = [];
  f.ctx.fetch = async (url, op = {}) => {
    if (String(op.method || 'GET').toUpperCase() === 'DELETE' && /\/rest\/v1\/app_data\?/.test(String(url))) {
      const u = decodeURIComponent(String(url)); f.supprime.push(u);
      const m = /id=in\.\(([^)]*)\)/.exec(u); if (m) for (const k of m[1].split(',')) delete lignes[k];
      return { ok: true, status: 204, headers: { get: () => null }, json: async () => null, text: async () => '' };
    }
    return fetchFond(url, op);
  };
  f.etat = etat; f.lignes = lignes;
  return f;
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const court = (f, r) => JSON.stringify({ r, v: f.j.vinted.map((x) => x.methode + ' ' + x.chemin + ' ' + x.origine) }).slice(0, 700);
const corpsJson = (x) => { try { return JSON.parse(typeof x.corps === 'string' ? x.corps : '{}'); } catch (_) { return {}; } };
const formVal = (x, k) => { try { return x.corps && typeof x.corps.get === 'function' ? x.corps.get(k) : null; } catch (_) { return null; } };
const envoyer = (f, a) => (typeof f.ctx.envoyerPhotosConversation === 'function' ? f.ctx.envoyerPhotosConversation(UID, a).catch((e) => ({ erreur: String(e && e.stack || e) })) : Promise.resolve({ erreur: 'envoyerPhotosConversation absente' }));

(async () => {
  console.log('\nP1. Deux photos (galerie + annonce), relues');
  { const f = monter(); const r = await envoyer(f, ARGS());
    const w = ecr(f), v = w.map((x) => x.methode + ' ' + x.chemin);
    const ordre = JSON.stringify(v) === JSON.stringify(['POST /api/v2/photos', 'POST /api/v2/photos', 'POST /api/v2/conversations/302/replies']);
    const page = w.every((x) => x.origine === 'page' && x.credentials === 'include' && x.entetes && x.entetes['x-csrf-token'] === JETON_PAGE && !Object.keys(x.entetes).some((k) => /^authorization$/i.test(k)));
    const rep = w[2] ? corpsJson(w[2]) : {};
    const temps = (rep.reply && rep.reply.photo_temp_uuids) || [];
    const type = w[0] ? formVal(w[0], 'photo[type]') : null;
    dit(r && r.accepte === true && r.etape === 'fait' && r.n === 2, 'P1 « fait » : relu dans la conversation (message neuf de ce compte avec ses 2 photos)', court(f, r));
    dit(ordre, 'P1 2 téléversements puis UNE réponse, dans cet ordre', JSON.stringify(v));
    dit(page, 'P1 tout depuis la page : jeton de la page, cookies, aucun Authorization', JSON.stringify(w.map((x) => ({ o: x.origine, h: Object.keys(x.entetes || {}) }))));
    dit(temps.length === 2 && JSON.stringify(temps) === JSON.stringify(f.etat.temps) && temps.every((t) => /^[0-9a-f-]{36}$/.test(t)) && rep.reply.body === 'Voici la semelle', 'P1 la réponse porte SON texte et photo_temp_uuids = les temp_uuid téléversés', JSON.stringify(rep));
    dit(type === 'message', 'P1 photo[type] « message » par défaut (pas « item »)', String(type));
    dit(f.j.cdn === 1, 'P1 la photo de l’annonce lue sur vinted.net par l’extension', String(f.j.cdn)); }

  console.log('\nP2. Réponse acceptée, jamais relue');
  { const f = monter({ jamaisRelue: true }); const r = await envoyer(f, ARGS());
    dit(r && r.accepte === true && r.pasVu === true && r.etape !== 'fait' && /pas encore relue/.test(String(r.raison || '')), 'P2 « partie, pas encore relue » — jamais « fait » sans preuve', court(f, r));
    const d = f.ctx.distSens(r); dit(d.etat === 'incertain', 'P2 la file dit « pas sûr »', JSON.stringify(d)); }

  console.log('\nP3. Empreinte qui ne correspond plus');
  { const f = monter(); const r = await envoyer(f, ARGS({ h: 'a'.repeat(64) }));
    dit(r && r.accepte === false && r.rienParti === true && r.code === 'photo-illisible' && /Photo 1/.test(String(r.raison || '')) && ecr(f).length === 0, 'P3 rien ne part, la photo 1 est nommée', court(f, r)); }

  console.log('\nP4. 403 sur le téléversement');
  { const f = monter({ photoStatut: 403 }); const r = await envoyer(f, ARGS());
    const d = f.ctx.distSens(r);
    dit(r && r.rienParti === true && r.code === 'vinted-pause' && !ecr(f).some((x) => /replies$/.test(x.chemin)) && d.etat === 'attendre', 'P4 pause (la commande attend), aucune réponse envoyée', court(f, r) + ' ' + JSON.stringify(d)); }

  console.log('\nP5. 400 sur le téléversement');
  { const f = monter({ photoStatut: 400 }); const r = await envoyer(f, ARGS());
    const d = f.ctx.distSens(r);
    dit(r && r.rienParti === true && r.code === 'photo-refusee' && /photo 1/.test(r.raison) && /téléversement/.test(r.raison) && !ecr(f).some((x) => /replies$/.test(x.chemin)) && d.etat === 'refuse', 'P5 « Vinted a refusé la photo 1 (téléversement) : rien n’est parti », aucune réponse', court(f, r) + ' ' + JSON.stringify(d)); }

  console.log('\nP6. Liste blanche');
  { const f = monter(); const p = f.ctx.ecriturePhotoMsgPermise;
    const okP = typeof p === 'function' && p('/api/v2/photos', '302') && p('/api/v2/conversations/302/replies', '302') && !p('/api/v2/conversations/999/replies', '302') && !p('/api/v2/items/1/delete', '302') && !p('/api/v2/transactions/5/offers', '302');
    dit(okP, 'P6 téléversement et réponse dans CETTE conversation seulement');
    const r = typeof f.ctx.vintedPagePhotoMsg === 'function' ? await f.ctx.vintedPagePhotoMsg(ACC, '/api/v2/items/1/delete', {}, { conv: '302' }) : null;
    dit(r && r.rienParti === true && ecr(f).length === 0, 'P6 une autre adresse ⇒ rien ne part', JSON.stringify(r)); }

  console.log('\nP7. Conversation pas rendue par la session de l’onglet');
  { const f = monter({ conv404: true }); const r = await envoyer(f, ARGS());
    dit(r && r.rienParti === true && r.code === 'autre-compte' && ecr(f).length === 0, 'P7 « pas relue sur ce compte », aucune écriture', court(f, r)); }

  console.log('\nP8. photo[type] appris de SA page');
  { const f = monter();
    const app = f.ctx.apprendreTypePhotoMessage;
    const non = typeof app === 'function' && !app('https://www.vinted.fr/api/v2/photos', '[FormData] photo[type]=item & photo[file]=Fichier(image/jpeg,100o) & photo[temp_uuid]=x', 'https://www.vinted.fr/inbox/302');
    const non2 = typeof app === 'function' && !app('https://www.vinted.fr/api/v2/photos', '[FormData] photo[type]=msg_photo & photo[file]=Fichier(image/jpeg,100o)', 'https://www.vinted.fr/items/new');
    const oui = typeof app === 'function' && app('https://www.vinted.fr/api/v2/photos', '[FormData] photo[type]=msg_photo & photo[file]=Fichier(image/jpeg,100o) & photo[temp_uuid]=x', 'https://www.vinted.fr/inbox/302');
    await new Promise((r) => setTimeout(r, 20));
    const r = await envoyer(f, ARGS({ photos: [{ ref: REF, h: H, n: OCTETS.length }] }));
    const w = ecr(f);
    dit(non && non2 && oui, 'P8 appris d’une photo mise dans une conversation (/inbox), jamais d’une annonce ni hors /inbox');
    dit(r && r.etape === 'fait' && w[0] && formVal(w[0], 'photo[type]') === 'msg_photo', 'P8 la valeur apprise est envoyée ensuite', court(f, r)); }

  console.log('\nP9. La commande, le routage, l’effacement');
  { const f = monter(); const C = f.ctx.adistCommande, E = f.ctx.adistEmpreinte;
    const cmd = (args) => { const d = { v: 1, geste: 'photo', site: 'vinted', compte: UID, args, pour: 'aaaaaaaa-0000-4000-8000-0000000000aa', demandeLe: Date.now() }; d.empreinte = E(d); return C(d); };
    const bon = cmd(ARGS());
    const trop = cmd(ARGS({ photos: [1, 2, 3, 4, 5].map((i) => ({ ref: 'cmd_photo_banc000' + i + 'aa', h: H, n: 10 })) }));
    const ailleurs = cmd(ARGS({ photos: [{ url: 'https://exemple.com/x.jpg' }] }));
    const lourde = cmd(ARGS({ photos: [{ ref: REF, h: H, n: 9000000 }] }));
    const lbc = (() => { const d = { v: 1, geste: 'photo', site: 'leboncoin', compte: 'abc', args: ARGS(), pour: 'aaaaaaaa-0000-4000-8000-0000000000aa', demandeLe: Date.now() }; d.empreinte = E(d); return C(d); })();
    dit(bon && !bon.refus && bon.args.photos.length === 2 && trop.refus === 'arguments' && ailleurs.refus === 'arguments' && lourde.refus === 'arguments' && lbc.refus === 'non-autorise', 'P9 forme permise ; 5 photos, adresse hors vinted.net, photo trop lourde, Leboncoin : refusés', JSON.stringify({ bon, trop, ailleurs, lourde, lbc }));
    const i = await f.ctx.distanceExecuter(bon, {});
    dit(i && i.etat === 'fait', 'P9 `distanceExecuter` route `photo` jusqu’à « fait »', JSON.stringify(i));
    const e = await f.ctx.effacerPhotosMessage(bon.args.photos);
    dit(e === true && f.supprime.length === 1 && f.supprime[0].includes('id=in.(' + REF + ')') && /owner=eq\.owner-banc/.test(f.supprime[0]) && f.lignes[REF] === undefined, 'P9 SES lignes effacées (ces ids, son propriétaire), l’adresse d’annonce n’est pas une ligne', JSON.stringify(f.supprime)); }

  console.log(ko ? `❌ photos dans une conversation : ${ko} rouge(s), ${ok} vert(s)` : `✅ photos dans une conversation : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
