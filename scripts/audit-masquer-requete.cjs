#!/usr/bin/env node
// ══ « VENDUE AILLEURS ⇒ MASQUÉE » SANS GESTE APPRIS (26 déc., promesses) — le VRAI background.js dans un vm ══
//  La requête prouvée (`PUT /api/v2/items/{id}/is_hidden {"is_hidden":bool}`, docs/passation/2026-11-19-prix-sans-manuel.md §3) part de
//  la page vinted.fr du compte, sur une vente PROUVÉE seulement, dans les gardes de toujours ; relue ; jamais une suppression.
//    node scripts/audit-masquer-requete.cjs [--mutation]
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const CHEMIN = path.join(RACINE, 'vinted-sync-extension/background.js');
const SRC = fs.readFileSync(CHEMIN, 'utf8');
const UID = '700001', UID2 = '700002', A1 = '9000000001', A2 = '9000000002', H = 3600000, J = 24 * H, MOI = '11111111-1111-4111-8111-111111111111';
const iso = (t) => new Date(t).toISOString();
const it = (id, o = {}) => ({ id: Number(id), title: 'x', price: { amount: '60', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: iso(Date.now() - 20 * J), ...o });
const liste = (items, o = {}) => ({ v: 1, at: Date.now() - 60000, complet: true, items, ...o });
function monter(src, { items = [it(A1), it(A2)], vendues = [{ id: A1, uid: UID, num: '12', site: 'eBay' }], l = {}, store = {}, connecte = UID, age = 10 * 60000, rep = {}, registre = null, ve = null, sansListe = false, jeton = true } = {}) {
  const st = { __modifRequetes: true, vrmSession: { access_token: 'j.v.b', refresh_token: 'r', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.test' }, vrmCloisonne: true, ...store };
  const lignes = { main: { vrm_securite_comptes: { plateformes: { vinted: { repos: { actif: false } } } }, vinted_masquer_ailleurs: liste(vendues, l) }, [`harvest_${UID}_listings`]: { capturedAt: iso(Date.now() - age), payload: { items } } };
  if (registre) lignes.vinted_masquees_vrm = { items: registre };
  if (ve) lignes.vrm_vendu_ebay = { v: 1, masquer: ve };
  if (sansListe) delete lignes.main.vinted_masquer_ailleurs;
  const etat = Object.fromEntries(items.map((x) => [String(x.id), { ...x }]));
  const f = faireFond({ src, lignes, store: st, connecte, comptes: [UID, UID2].map((u) => ({ vinted_user_id: u, login: 'c' + u, domain: 'www.vinted.fr', access_token: 'j' })), vinted: (e) => {
    const g = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(e.chemin); if (g && e.methode === 'GET') return etat[g[1]] ? { status: 200, body: { item: { ...etat[g[1]], ...(rep.sansEtat ? { is_hidden: undefined } : {}) } } } : { status: 404, body: {} };
    const h = /^\/api\/v2\/items\/(\d+)\/is_hidden$/.exec(e.chemin);
    if (h && e.methode === 'PUT') { if (rep.put) return { status: rep.put, body: {} }; if (!rep.ignore) etat[h[1]].is_hidden = JSON.parse(e.corps).is_hidden; return { status: 200, body: { code: 0 } }; }
    return { status: 404, body: {} };
  } });
  f.ctx.activeAccountId = async () => connecte; f.ctx.activeUidForDomain = async () => connecte;
  f.ctx.document = { cookie: '', querySelector: (q) => (jeton && q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  return Object.assign(f, { etat, lignes, st });
}
const ecr = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const tick = (f) => f.ctx.masquerAilleursTick('banc').catch((e) => ({ erreur: String(e && e.stack || e) }));
const reg = (f, id = A1) => ((f.lignes.vinted_masquees_vrm || {}).items || {})[id];
async function jouer(src) {
  const L = [], dit = (ok, nom, d) => L.push({ ok: !!ok, nom, d });
  { const f = monter(src); const r = await tick(f); const w = ecr(f)[0] || {};
    dit(ecr(f).length === 1 && w.methode === 'PUT' && w.chemin === `/api/v2/items/${A1}/is_hidden` && w.corps === '{"is_hidden":true}', 'Q1 aucun geste appris, vente prouvée ⇒ UN PUT is_hidden, corps d’une seule clé', { r, v: f.j.vinted });
    dit(w.origine === 'page' && w.credentials === 'include' && !Object.keys(w.entetes || {}).some((k) => /^authorization$/i.test(k)), 'Q2 la requête part de la PAGE, cookies, aucun Authorization', w);
    dit(f.etat[A1].is_hidden === true && reg(f) && reg(f).etat === 'masquee' && reg(f).relu === true && f.etat[A2].is_hidden === false, 'Q3 RELUE masquée ⇒ « masquée » ; l’autre article intact', reg(f)); }
  { const f = monter(src, { vendues: [], registre: { [A2]: { uid: UID, etat: 'masquee' } }, items: [it(A1), it(A2, { is_hidden: true })] }); await tick(f);
    dit(ecr(f).length === 1 && ecr(f)[0].corps === '{"is_hidden":false}' && f.etat[A2].is_hidden === false, 'Q4 vente annulée ⇒ remise en vue (réversible)', ecr(f)); }
  { const cas = [['aucune vente prouvée', { vendues: [] }], ['annonce d’un autre compte', { vendues: [{ id: A1, uid: UID2 }] }], ['autre compte dans l’onglet', { connecte: UID2 }], ['captcha', { store: { vrmCaptcha: { [UID]: { depuis: Date.now() - 60000 } } } }],
      ['pause 429/403', { store: { vrmPauseVinted: { jusqua: Date.now() + H, depuis: Date.now() } } }], ['plafond 45/h', { store: { vrmActions: { [UID]: Array.from({ length: 45 }, (_, i) => Date.now() - 60000 + i) } } }],
      ['liste périmée', { l: { at: Date.now() - 50 * H } }], ['dressing de plus de 24 h', { age: 30 * H }]];
    const rates = []; for (const [n, o] of cas) { const f = monter(src, o); await tick(f); if (ecr(f).length) rates.push(n); }
    dit(!rates.length, `Q5 rien n’est écrit (${cas.length} cas)`, rates); }
  // (2 janv., cause vraie) sans jeton, la requête de VRM ne part pas : le bouton de la page, une fois.
  { const f = monter(src, { jeton: false }); await tick(f); dit(ecr(f).length === 1 && !(ecr(f)[0].entetes && ecr(f)[0].entetes['x-csrf-token']) && f.etat[A1].is_hidden === true && f.etat[A2].is_hidden === false, 'Q5b sans jeton de la page ⇒ le bouton de la page, une fois, cet article seul', ecr(f)); }
  { const f = monter(src, {}); f.etat[A1].is_closed = true; await tick(f); const g = monter(src, {}); g.etat[A1].is_hidden = true; await tick(g);
    dit(!ecr(f).length && !ecr(g).length && reg(g) && reg(g).etat === 'masquee', 'Q6 lue fermée chez Vinted ⇒ rien ; déjà masquée ⇒ rien d’écrit, noté', { f: reg(f), g: reg(g) }); }
  { const f = monter(src, { rep: { ignore: true, sansEtat: true } }); await tick(f); dit(ecr(f).length === 1 && reg(f) && reg(f).etat === 'envoye', 'Q7 acceptée sans état lisible ⇒ « envoyé », jamais « masquée »', reg(f)); }
  { const f = monter(src, { rep: { put: 403 } }); await tick(f); dit(ecr(f).length === 1 && !(reg(f) && reg(f).etat === 'masquee'), 'Q8 403 ⇒ un seul essai, jamais « masquée »', reg(f)); }
  // 31 déc. (v19-ebay) VRM FERMÉ : la vente eBay relue par le serveur (`vrm_vendu_ebay`) suffit.
  const V = (o = {}) => [{ id: A1, uid: UID, num: '12', site: 'eBay', o: '12-34567-89012', at: Date.now() - 20 * 60000, ...o }];
  { const f = monter(src, { ve: V(), sansListe: true }); await tick(f); const g = monter(src, { ve: V(), vendues: [], l: { at: Date.now() - 3 * H } }); await tick(g);
    dit(f.etat[A1].is_hidden === true && reg(f) && reg(f).site === 'eBay' && f.etat[A2].is_hidden === false && g.etat[A1].is_hidden === true, 'Q10 vendu sur eBay, VRM fermé (liste absente, ou publiée AVANT la vente) ⇒ masquée sur Vinted, elle seule', { f: ecr(f), g: ecr(g) }); }
  { const f = monter(src, { ve: V({ at: Date.now() - 50 * H }), sansListe: true }); await tick(f); const g = monter(src, { ve: V({ at: Date.now() - 2 * H }), vendues: [], l: { at: Date.now() - 60000 } }); await tick(g);
    const h = monter(src, { ve: V({ uid: UID2 }), sansListe: true }); await tick(h); const k = monter(src, { ve: [{ id: 'x/../1', uid: UID, at: Date.now() }], sansListe: true }); await tick(k);
    dit(![f, g, h, k].some((x) => ecr(x).length), 'Q11 entrée de plus de 48 h, liste COMPLÈTE de l’app plus récente (vente annulée depuis), autre compte, forme inattendue ⇒ rien', [f, g, h, k].map((x) => ecr(x).length)); }
  { const f = monter(src, { ve: V(), sansListe: true, registre: { [A2]: { uid: UID, etat: 'masquee' } }, items: [it(A1, { is_hidden: true }), it(A2, { is_hidden: true })] }); await tick(f);
    dit(f.etat[A2].is_hidden === true, 'Q12 la ligne du serveur seule ne DÉMASQUE jamais rien'); }
  { const f = monter(src); let ok = !!f.ctx.vintedPageMasquer; if (ok) for (const [i, v] of [['1/delete', true], ['../x', true], [A1, 'true'], ['', true]]) await f.ctx.vintedPageMasquer({ vinted_user_id: UID, domain: 'www.vinted.fr' }, i, v);
    dit(ok && !ecr(f).length, 'Q9 la liste blanche : une seule adresse, un booléen ; tout le reste refusé'); }
  return L;
}
const MUT = {
  'la vente eBay relue par le serveur n’est plus lue': ['const liste = listeAvecVenduEbay(m[MASQ_LISTE_CLE], ve, t);', 'const liste = m[MASQ_LISTE_CLE];'],
  'une vieille vente eBay masque encore': ['if (!(at > 0) || t - at > 48 * 3600000 || at > t + 120000) continue;', ''],
  'la liste de l’app plus récente ignorée': ['if (bonne && liste.complet === true && Number(liste.at) > at + 10 * 60000) continue;', ''],
  'démasque sur la seule ligne du serveur': ['{ v: MASQ_V, at: t, complet: false, items: neufs }', '{ v: MASQ_V, at: t, complet: true, items: neufs }'],
  'geste appris encore exigé': ["  if ((await cheminModif()) === 'interface' && !masquerAppris(wr))", '  if (!masquerAppris(wr))'],
  'supprimer au lieu de masquer': ['  const adresse = `/api/v2/items/${id}/is_hidden`;', '  const adresse = `/api/v2/items/${id}/delete`;'],
  'dite masquée sans relecture': ["json: relu === null ? {} :", 'json: relu === null ? { item: { is_hidden: voulu } } :'],
  'fermée quand même': ["if (a.it.is_closed === true || a.it.is_draft === true", 'if (false && a.it.is_draft === true'],
};
(async () => {
  const L = await jouer(CHEMIN); for (const x of L) console.log((x.ok ? '✓ ' : '✗ ') + x.nom + (x.ok ? '' : '  ' + JSON.stringify(x.d || '').slice(0, 700)));
  let ko = L.filter((x) => !x.ok).length;
  if (process.argv.includes('--mutation')) for (const [n, [a, b]] of Object.entries(MUT)) { if (SRC.split(a).length !== 2) { console.log('✗ mutation introuvable : ' + n); ko++; continue; } const tmp = path.join(require('os').tmpdir(), `masq-${process.pid}.js`); fs.writeFileSync(tmp, SRC.replace(a, () => b)); const R = await jouer(tmp); fs.unlinkSync(tmp); const rouge = R.some((x) => !x.ok); console.log((rouge ? '✓ rouge : ' : '✗ RESTE VERT : ') + n); if (!rouge) ko++; }
  console.log(ko ? `❌ audit-masquer-requete : ${ko} rouge(s)` : `✅ audit-masquer-requete : ${L.length} contrôles`); process.exit(ko ? 1 : 0);
})();
