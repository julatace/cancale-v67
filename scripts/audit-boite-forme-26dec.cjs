// ══ AUDIT — LA BOÎTE DE LA NOUVELLE MESSAGERIE (26 déc., ext. 5.805 `boiteforme`) ══
// Mesuré chez Julien : (1) la personne d'en face est dans `opposite_users[].data` ⇒ toute la boîte était rejetée « forme inconnue » ;
// (2) `api.vinted.com/messaging/main/inbox` ⇒ 403 à chaque visite ⇒ pause + prudence ⇒ favoris, colis, versements bloqués ;
// (3) les conversations n'ont plus qu'un uuid ⇒ « les ventes par la boîte » les sautaient toutes.
// Exécute le VRAI background.js (`--src <copie>` : le code d'avant doit être ROUGE). Données inventées.
'use strict';
const fs = require('fs'), path = require('path');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const essaie = async (q, fn) => { try { await fn(); } catch (e) { dit(false, q + ' a levé', String(e && e.stack).split('\n').slice(0, 3)); } };
const UID = '515151', PID = 880001, AVANT = '2026-12-13T09:00:00.000Z';
const U = (n) => `0b7c1f9e-0000-7a2b-9c3d-00000000000${n}`;
const iso = (min) => new Date(Date.now() - min * 60000).toISOString();
// La forme MESURÉE (clés relevées sur la page le 13 et le 25 déc.), valeurs inventées.
const conv = (n, o = {}) => ({ id: U(n), conversation_type: 'inquiry', created_at: iso(5000), is_deletable: true, is_unread_by_current_user: n === 1, labels: [], nudges: [], statuses: [],
  data: { id: 'x' + n, transaction_id: o.tx || undefined, items: [{ title: 'Article banc ' + n, photos: [{ url: 'https://images1.vinted.net/banc' + n + '.jpg' }] }] },
  last_message: { id: 'm' + n, message_type: 'message', created_at: iso(n * 60), sender_id: '7', data: { entity_type: 'message', entity: { body: 'Texte banc ' + n } } },
  opposite_users: [{ type: 'user', data: { id: String(9000 + n), login_name: 'acheteur' + n, photo: { url: 'https://images1.vinted.net/p' + n + '.jpg' } } }] });
const reponse = (l) => ({ conversations: l, available_filters: [], current_filters: [], current_sort: 'x', is_served_from_search: false, pagination: { has_next: false, has_prev: false, next_cursor: '' } });
function monter(dom, boite, extra = {}) {
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_inbox`]: { type: 'inbox', uid: UID, domain: dom, capturedAt: AVANT, nItems: 1, payload: { conversations: [{ id: 4001, description: 'ancienne', unread: false, updated_at: AVANT, opposite_user: { id: 1, login: 'vieux' }, item_photos: [] }] } } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, store: extra.store || {}, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: dom, access_token: 'jeton' }],
    onglets: [{ id: 7, url: `https://${dom}/member/${PID}`, status: 'complete' }],
    vinted: (r) => { const ch = r.chemin;
      if (extra.faux && extra.faux.test(r.hote || '')) return { status: 403, body: { code: 'FORBIDDEN', message: 'Access denied.' } };
      if (/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      if (/wardrobe/.test(ch)) return { status: 200, body: { items: [], pagination: { total_entries: 0, total_pages: 1 } } };
      if (/messaging\/main\/inbox/.test(ch)) return boite();
      if (/api\/v2\/transactions\//.test(ch) && extra.txn) return extra.txn(ch);
      return { status: 404, body: {} }; } });
  f.ctx.domaineVintedOuvert = async () => dom;
  const convs = () => (((f.lignes[`harvest_${UID}_inbox`] || {}).payload || {}).conversations || []);
  return { f, convs, n: (re) => f.j.vinted.filter((x) => re.test(x.chemin)).length };
}
const BOITE = /messaging\/main\/inbox/;
(async () => {
  console.log('\n── A. La moisson comprend la nouvelle boîte (vinted.fr répond)');
  await essaie('A', async () => {
    const m = monter('www.vinted.fr', () => ({ status: 200, body: reponse([conv(1), conv(2)]) }));
    await m.f.ctx.runActiveUnPassage();
    const c = m.convs().find((x) => x.id === U(1)) || {};
    dit(m.convs().length === 3, 'A1. les 2 conversations rejoignent la boîte rangée, l’ancienne reste', m.convs().map((x) => x.id));
    dit(!!c.opposite_user && String(c.opposite_user.id) === '9001' && c.opposite_user.login === 'acheteur1', 'A2. la personne d’en face est lue (data.id, data.login_name)', c.opposite_user);
    dit(c.unread === true && c.description === 'Texte banc 1' && Date.now() - Date.parse(c.updated_at) < 2 * 3600000, 'A3. non lu, texte et heure du DERNIER message', c);
    dit(!!(c.item_photos && c.item_photos[0] && /banc1/.test(c.item_photos[0].url)), 'A4. la photo de l’article', c.item_photos);
    dit(String((m.convs()[0] || {}).id) === U(1), 'A5. la plus récente en tête');
  });
  console.log('\n── B. Il ouvre SES messages : la page suffit, sans requête de VRM');
  await essaie('B', async () => {
    const m = monter('www.vinted.com', () => ({ status: 403, body: { code: 'FORBIDDEN', message: 'Access denied.' } }));
    const av = m.f.j.vinted.length;
    await m.f.ctx.storeHarvest('www.vinted.com', 'inbox', null, JSON.stringify(reponse([conv(1), conv(2)])), 'https://api.vinted.com/messaging/main/inbox', 7, 'GET', 200);
    dit(m.convs().length === 3 && m.f.j.vinted.length === av, 'B1. la boîte reçue par SA page est rangée, aucune requête', { n: m.convs().length });
    const inj = fs.readFileSync(path.join(path.dirname(SRC), 'inject.js'), 'utf8');
    const l = (k) => (inj.match(new RegExp(`^  const ${k} = .*$`, 'm')) || [''])[0];
    const f = new Function(`${l('RE_UUID_BOITE')}\n${l('idBoite')}\n${l('persBoite')}\n${l('convBoite')}\nreturn convBoite;`)();
    dit(f(conv(1)) === true, 'B2. inject.js (la page) reconnaît la même forme');
    dit(f({ id: 7, last_message: {} }) === false && f({ id: U(1), opposite_users: [{ type: 'user', data: {} }], last_message: {} }) === false, 'B3. sans personne identifiée : toujours refusée');
  });
  console.log('\n── C. vinted.com : lue sur l’hôte de la page ; ailleurs refusée : une fois, pas à chaque visite');
  await essaie('C', async () => {
    // 5.806 (26 déc., Observateur) : sur vinted.com c'est l'HÔTE qui était faux — `api.vinted.com` 403, `api.www.vinted.com` 200.
    { const c = monter('www.vinted.com', () => ({ status: 200, body: reponse([conv(1), conv(2)]) }), { faux: /^api\.vinted\.com$/ });
      await c.f.ctx.runActiveUnPassage();
      const h = c.f.j.vinted.filter((x) => BOITE.test(x.chemin)).map((x) => x.hote);
      dit(h.length === 1 && h[0] === 'api.www.vinted.com' && c.convs().length === 3 && !(await c.f.ctx.pauseVinted()), 'C0. vinted.com : la boîte est lue sur l’hôte de la page (api.www.vinted.com), rangée, aucune pause', { h, n: c.convs().length }); }
    const m = monter('www.vinted.fr', () => ({ status: 403, body: { code: 'FORBIDDEN', message: 'Access denied.' } }));
    await m.f.ctx.runActiveUnPassage();
    const n1 = m.n(BOITE);
    dit(n1 === 1 && !!(await m.f.ctx.pauseVinted()), 'C1. demandée une fois ; la pause de CE 403 est posée comme avant', n1);
    for (const k of Object.keys(m.f.store)) if (/pause|prudence|frein|arret/i.test(k)) delete m.f.store[k];   // la pause est finie
    const av = m.f.j.vinted.length;
    await m.f.ctx.runActiveUnPassage();
    dit(m.n(BOITE) === n1 && m.f.j.vinted.length > av, 'C2. visite suivante : le reste est lu, la boîte refusée n’est PAS redemandée', { boite: m.n(BOITE), lus: m.f.j.vinted.length - av });
    dit(!(await m.f.ctx.pauseVinted()), 'C3. aucune nouvelle pause : favoris, colis, versements ne sont plus bloqués par elle');
    const a = await m.f.ctx.adresseBoite('www.vinted.be', 1, 30);
    dit(!!(a && a.chemin), 'C4. la même boîte sur un autre domaine reste demandable', a);
  });
  console.log('\n── D. Les ventes par la boîte, conversations en uuid');
  await essaie('D', async () => {
    const tx = '7700001';
    const m = monter('www.vinted.fr', () => ({ status: 200, body: reponse([conv(1, { tx }), conv(2)]) }), { store: { vrmCommandesAbsentes: { sold: { at: Date.now() }, purchased: { at: Date.now() } } },
      txn: () => ({ status: 200, body: { transaction: { id: Number(tx), user_side: 'seller', status: 230, status_title: 'Commande payée', item_title: 'Article banc 1', debit_processed_at: iso(30), shipment: { status: 1, status_title: '' }, order: { user_msg_thread_id: 5501, items: [] }, offer: { user_msg_thread_id: 5501, price: { amount: '32.0', currency_code: 'EUR' } } } } }) });
    const cle = m.f.ctx.eval ? null : null; void cle;
    const nomStore = (/const CMD_ABSENTE_STORE = '([^']+)'/.exec(fs.readFileSync(SRC, 'utf8')) || [])[1];
    m.f.store[nomStore] = { sold: { at: Date.now() }, purchased: { at: Date.now() } };
    await m.f.ctx.commandesBoiteTick('banc');
    const v = (((m.f.lignes[`harvest_${UID}_orders_sold`] || {}).payload || {}).my_orders || []);
    dit(v.length === 1 && String(v[0].transaction_id) === tx && v[0].conversation_id === 5501, 'D1. la vente est lue par SON n° de commande et rangée', { v, diags: m.f.j.diags.slice(-6) });
    dit(m.n(/transactions\//) === 1, 'D2. la conversation sans commande ne déclenche aucune lecture', m.n(/transactions\//));
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-boite-forme-26dec : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
