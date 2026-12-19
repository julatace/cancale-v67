require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ═══════════════════════════════════════════════════════════════════════════
// BANC : « NOTIFICATIONS AU CHOIX » (17 déc.) — un interrupteur par événement et par site
//        node scripts/bancs/notif-sites-push.cjs [--mutation=porte|capte|retirer]
// ═══════════════════════════════════════════════════════════════════════════
// §4.10 : on EXÉCUTE les vraies routes (api/push.js, api/email-inbound.js) et `sendPushToAll`
// contre une fausse base à état, cloisonnée, et un faux Web Push. Données inventées.
//   A. rien posé ⇒ tout sonne comme avant (le défaut = aujourd'hui) ;
//   B. « Colis à retirer · Vinted » coupé ⇒ le code lu par l'extension ne sonne plus ;
//   C. un e-mail de transporteur (site inconnu) : coupé seulement si TOUS les sites le sont ;
//   D. « Vente · eBay » coupé ⇒ eBay se tait, Vinted sonne ; une notification sans `evt` n'est jamais touchée ;
//   E. l'extension (action « capte ») : une offre Leboncoin coupée ne sonne pas, n'est pas réservée ;
//   F. la famille décide d'abord (« Ventes » coupée ⇒ rien, même site allumé) ; règle pure.
// §6.1 : copié dans origin/main, il est rouge (le module `notif-sites.js` et la porte n'existent pas).
const path = require('path');
const fs = require('fs');
const os = require('os');
let RACINE = path.join(__dirname, '..', '..');
// --mutation=porte : la porte « par site » de sendPushToAll est retirée ⇒ ce banc DOIT sortir rouge.
// --mutation=capte : l'extension (push-capte) ne regarde plus le site ⇒ rouge.
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const MUTS = {
    porte: ['api/_lib/push.js', "if (!decisionSite(prefs, evtNotif, siteNotif)) return", "if (false) return"],
    capte: ['api/_lib/push-capte.js', " && (!EVT_DE[e.s] || decisionSite(prefs, EVT_DE[e.s], e.p))", ""],
    retirer: ['api/email-inbound.js', "pushOnce({ ...n.payload, evt: 'retirer', site: 'vinted' }", "pushOnce({ ...n.payload }"],
  };
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ns-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(dest, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(dest, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(m[1])) { console.log('mutation « ' + MUT + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, s.replace(m[1], m[2]));
  RACINE = dest;
  console.log('⚠️  MUTATION « ' + MUT + ' » — ce banc DOIT sortir rouge.');
}
const OWNER = '11111111-2222-3333-4444-555555555555';
process.env.VRM_OWNER_UID = OWNER;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.EMAIL_INBOUND_SECRET='cle-banc-notifications'; // obligatoire depuis dc4799f

const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${m} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); } };

// ── Fausse base à état ─────────────────────────────────────────────────────
const HTML522 = '<!DOCTYPE html><title>522</title>';
const base = new Map();
let pannes = new Set(), acces = true;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const champ = (data, k) => { const v = data && data[k.replace(/^data->>/, '')]; return v == null ? null : String(v); };
const filtrer = (u) => {
  const f = [];
  for (const [k, v] of u.searchParams) { if (['select', 'on_conflict', 'limit', 'order'].includes(k)) continue; f.push([decodeURIComponent(k), v]); }
  return [...base.entries()].filter(([cle, data]) => {
    const [own, id] = cle.split('|');
    return f.every(([k, v]) => {
      const valeur = k === 'id' ? id : k === 'owner' ? own : k.startsWith('data->>') ? champ(data, k) : undefined;
      if (v === 'is.null') return valeur == null;
      if (v.startsWith('eq.')) return valeur === decodeURIComponent(v.slice(3));
      return true;
    });
  });
};
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  if (u.pathname === '/auth/v1/user') { const a = String((opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || ''); return /aaa\.bbb\.ccc/.test(a) ? rep({ id: OWNER, email: 'banc@banc.test' }) : rep({ msg: 'non' }, 401); }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(acces);
  if (u.pathname === '/rest/v1/vinted_accounts') return rep([{ vinted_user_id: '900', login: 'compte_banc' }]);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST') {
    const rows = JSON.parse(opts.body || '[]');
    const sansEcraser = /ignore-duplicates/.test(prefer); const rendus = [];
    for (const r of rows) { const cle = `${r.owner || OWNER}|${r.id}`; if (sansEcraser && base.has(cle)) continue; base.set(cle, r.data); rendus.push(r); }
    return /return=representation/.test(prefer) ? rep(rendus, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const touchees = filtrer(u);
    for (const [cle] of touchees) base.set(cle, corps.data);
    return /return=representation/.test(prefer) ? rep(touchees.map(([cle]) => ({ id: cle.split('|')[1], data: base.get(cle) }))) : new Response('', { status: 204 });
  }
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);   // base cloisonnée
  const id = decodeURIComponent((u.searchParams.get('id') || '').replace(/^eq\./, ''));
  if (pannes.has(id)) return new Response(HTML522, { status: 522, headers: { 'content-type': 'text/html' } });
  if (id === 'vrm_email_owners') return rep([{ owner: OWNER, data: { adresses: { 'boite@banc.test': { owner: OWNER } } } }]); // boîte DÉCLARÉE (repli installation retiré, deba4c7)
  const lignes = filtrer(u);
  if (sel.startsWith('data->')) { const k = sel.slice(6); return rep(lignes.map(([, d]) => ({ [k]: d && d[k] }))); }
  return rep(lignes.map(([cle, d]) => ({ owner: cle.split('|')[0], id: cle.split('|')[1], data: d })));
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };


// ── Les emails (forme Mondial Relay, données inventées) ───────────────────
const SUIVI = '87654321';
const mr = (sujet, corps) => ({ from: 'noreply@mondialrelay.fr', to: 'boite@banc.test', subject: sujet, text: corps, html: '', attachments: [], messageId: `<mr-${Math.random()}@banc>` });
const dispo = (code) => mr(`Votre colis ${SUIVI} est disponible 📦`,
  `Bonjour,\nVotre colis est disponible.\n${code ? `Votre code de retrait est ${code}\n` : ''}Point Relais\nPhone Cash Banc\n17 Rue Inventée\n56000 Vannes\nHoraires`);
// La ligne que l'EXTENSION range (panel_colis_relais, par transaction).
const TX = '30000000001';
const entreeConv = (code, at = new Date().toISOString()) => ({ tx: TX, item: '1', titre: 'Baskets banc', lieu: 'Consigne Banc, 1 rue Inventée', code, qr: '', transporteur: 'vinted', conv: '9', url: 'https://www.vinted.fr/inbox/9', arriveLe: at, at });
const JETON = 'aaa.bbb.ccc';


const ADH = (o) => JSON.parse(JSON.stringify(o));
(async () => {
  let inbound, push, libPush, libAbo = {}, regle = {};
  try { inbound = await import('file://' + path.join(RACINE, 'api', 'email-inbound.js')); } catch (e) { dit(false, 'api/email-inbound.js se charge', e.message); }
  try { push = await import('file://' + path.join(RACINE, 'api', 'push.js')); } catch (e) { dit(false, 'api/push.js se charge', e.message); }
  try { libPush = await import('file://' + path.join(RACINE, 'api', '_lib', 'push.js')); } catch (_) { libPush = {}; }
  try { libAbo = await import('file://' + path.join(RACINE, 'api', '_lib', 'abonnement.js')); } catch (_) {}
  try { regle = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-sites.js')); } catch (e) { dit(false, 'api/_lib/notif-sites.js se charge', e.message); }
  const { contexteVendeur } = await import('file://' + path.join(RACINE, 'api', '_lib', 'owner.js'));
  const recoit = async (mail) => { const res = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: {'x-vrm-email-key':'cle-banc-notifications'}, body: ADH(mail) }, res); return res; };
  const appel = async (corps) => { const res = faireRes(); await push.default({ method: 'POST', query: {}, headers: { authorization: `Bearer ${JETON}` }, body: corps }, res); return res; };
  const envoyer = (p) => contexteVendeur.run({ owner: OWNER }, () => libPush.sendPushToAll(p));
  const reset = (prefs) => {
    base.clear(); pannes = new Set(); acces = true; pushes.length = 0;
    if (typeof libPush.oublierPrefsVues === 'function') libPush.oublierPrefsVues();
    if (typeof libAbo.oublierAcces === 'function') libAbo.oublierAcces();
    if (inbound && typeof inbound.oublierMemoEnAttente === 'function') inbound.oublierMemoEnAttente();
    base.set(`${OWNER}|push_subs`, { subs: [{ endpoint: 'https://web.push.apple.com/iphone' }] });
    if (prefs) base.set(`${OWNER}|push_prefs`, prefs);
  };
  const relais = () => pushes.filter((p) => /point de retrait|à retirer|t'attend/i.test(`${p.title} ${p.body}`));

  console.log('── A. Rien posé : tout sonne comme avant');
  await essaie('A', async () => {
    reset();
    base.set(`${OWNER}|panel_colis_relais`, { [TX]: entreeConv('C65735') });
    await appel({ action: 'retrait', tx: TX });
    dit(relais().length === 1, 'le code lu par l’extension sonne (défaut inchangé)', `${relais().length}`);
    pushes.length = 0;
    const r = await envoyer({ cat: 'vente', evt: 'vente', site: 'ebay', title: 'Vendu sur eBay', body: 'Air Max · 80 €', tag: 'banc-ebay-1', cle: 'banc-ebay-1', url: '/' });
    dit(r && r.sent === 1 && pushes.length === 1, 'une vente eBay sonne', JSON.stringify(r));
    dit(!('evt' in (pushes[0] || {})) && !('site' in (pushes[0] || {})), '`evt` et `site` ne partent jamais au téléphone', Object.keys(pushes[0] || {}).join(','));
  });

  console.log('\n── B. « Colis à retirer · Vinted » coupé');
  await essaie('B', async () => {
    reset({ sites: { retirer: { vinted: false } } });
    base.set(`${OWNER}|panel_colis_relais`, { [TX]: entreeConv('C65735') });
    const r = await appel({ action: 'retrait', tx: TX });
    dit(r.code === 200 && relais().length === 0, 'le code lu dans la conversation Vinted ne sonne pas', `HTTP ${r.code} · ${relais().length}`);
  });

  console.log('\n── C. E-mail du transporteur (le site de l’achat n’est pas dit)');
  await essaie('C', async () => {
    reset({ sites: { vente: { ebay: false } } });
    await recoit(dispo('482913'));
    dit(relais().length === 1, 'un autre événement coupé ⇒ l’arrivée sonne', `${relais().length}`);
    reset({ sites: { retirer: { vinted: false } } });
    await recoit(dispo('482913'));
    dit(relais().length === 0, 'tous les sites de « Colis à retirer » coupés ⇒ rien', `${relais().length}`);
  });

  console.log('\n── D. « Vente · eBay » coupé');
  await essaie('D', async () => {
    reset({ sites: { vente: { ebay: false } } });
    const e = await envoyer({ cat: 'vente', evt: 'vente', site: 'ebay', title: 'Vendu sur eBay', body: 'Air Max · 80 €', tag: 'banc-ebay-2', cle: 'banc-ebay-2', url: '/' });
    dit(e && e.sent === 0 && e.coupe === 'site' && pushes.length === 0, 'la vente eBay se tait (coupe = site)', JSON.stringify(e));
    const v = await envoyer({ cat: 'vente', evt: 'vente', site: 'vinted', title: 'Vendu sur Vinted', body: 'Samba · 60 €', tag: 'banc-vinted-2', cle: 'banc-vinted-2', url: '/' });
    dit(v && v.sent === 1, 'la vente Vinted sonne', JSON.stringify(v));
    const s = await envoyer({ cat: 'vente', title: 'Vendu', body: 'sans site', tag: 'banc-sans-2', cle: 'banc-sans-2', url: '/' });
    dit(s && s.sent === 1, 'une notification sans `evt` n’est jamais touchée', JSON.stringify(s));
  });

  console.log('\n── E. L’extension (action « capte ») : offre Leboncoin coupée');
  await essaie('E', async () => {
    reset({ sites: { offre: { leboncoin: false } } });
    const r = await appel({ action: 'capte', evenements: [{ s: 'offre', p: 'leboncoin', c: 'compte1', id: 'conv123:m9' }] });
    const ded = base.get(`${OWNER}|push_dedup`);
    dit(r.code === 200 && pushes.length === 0, 'rien ne sonne', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    dit(r.corps && r.corps.coupe === 1, 'comptée « coupée » (ni relue, ni réservée)', JSON.stringify(r.corps));
    dit(!ded || !(ded.keys || []).some((k) => /leboncoin/.test(k)), 'rien n’est réservé dans push_dedup (rallumé, elle pourra sonner)', JSON.stringify(ded));
  });

  console.log('\n── F. La famille d’abord ; la règle pure');
  await essaie('F', async () => {
    reset({ familles: { ventes: false } });
    const r = await envoyer({ cat: 'vente', evt: 'vente', site: 'vinted', title: 'Vendu', body: 'x', tag: 'banc-f', cle: 'banc-f', url: '/' });
    dit(r && r.sent === 0 && r.coupe === 'preference', '« Ventes » coupée ⇒ rien, même site allumé', JSON.stringify(r));
    const { siteNotifActif, decisionSite, basculerSite, EVENEMENTS_SITES } = regle;
    dit(EVENEMENTS_SITES.map((e) => e.id).join(',') === 'vente,offre,retirer,bordereau,argent', 'cinq événements', (EVENEMENTS_SITES || []).map((e) => e.id).join(','));
    dit(siteNotifActif({}, 'bordereau', 'ebay') === null, 'bordereau eBay : pas de source ⇒ null (« pas encore possible »)');
    dit(siteNotifActif({}, 'vente', 'vestiaire') === true, 'rien posé ⇒ allumé');
    const p1 = basculerSite({ familles: { ventes: true } }, 'vente', 'ebay');
    dit(p1.sites.vente.ebay === false && p1.familles.ventes === true, 'basculer pose `false` sans toucher au reste', JSON.stringify(p1));
    const p2 = basculerSite(p1, 'vente', 'ebay');
    dit(!('sites' in p2), 'rebasculer retire le réglage (la ligne revient au défaut)', JSON.stringify(p2));
    dit(decisionSite({ sites: { offre: { vinted: false, ebay: false, leboncoin: false } } }, 'offre', null) === true, 'site inconnu, un site encore allumé ⇒ sonne');
    dit(decisionSite({}, 'inconnu', 'vinted') === true, 'événement inconnu ⇒ jamais coupé ici');
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
