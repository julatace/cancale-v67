// AUDIT : « Message après la vente » (eBay) et « Bénéfice par source » (Argent) — 9 déc. 2026, lot
// message-vente-source (docs/passation/2026-12-09-message-vente-source.md).
// La VRAIE route `api/ebay.js` (§4.10) est EXÉCUTÉE contre un FAUX eBay et une fausse base (formes de la
// documentation d'eBay, données INVENTÉES — dépôt public, aucun acheteur réel, aucun appel réel) ; la règle pure
// du bénéfice par source (src/rentabiliteSources.js) est exécutée telle quelle.
//   node scripts/audit-message-vente-source.cjs            (le dépôt)
//   node scripts/audit-message-vente-source.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-message-vente-source.cjs --avant    (l'arbre d'avant le lot doit rougir)
// On exige :
//   M  message après la vente : éteint par défaut ; texte VIDE ⇒ rien ne part (même un réglage forcé en base) ;
//      un lien est refusé ; un seul message à l'acheteur de CETTE commande (destinataire et annonce de la commande),
//      deux passages ⇒ un seul message (mémo par commande) ; {prenom} rempli s'il est LU, sinon retiré (jamais le
//      pseudo, jamais un nom en capitales) ; {article} rempli ; acheteur exclu ⇒ rien ; journal « envoyé » ;
//   S  bénéfice par source : regroupé par compte Vinted d'achat (lu), Leboncoin, boutique, autre ; la somme de ce qui
//      est connu, la couverture « sur N, M connus » ; prix d'achat inconnu ⇒ « — » (null), jamais 0 ; source pas sue
//      comptée à part ; une vente une fois ; frais pas confirmés ⇒ « au plus » ;
//   E  les écrans : le bloc est dans eBay › Automatismes, la carte dans Argent ; elle LIT la publication (aucun second
//      calcul du bénéfice) ; Ventes publie le compte d'achat lu sur l'achat relié par SON n° de transaction.
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const AVANT = '5421e9393';   // origin/main au départ du lot
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const JOUR = 86400000;
let MAINTENANT = Date.now();
Date.now = () => MAINTENANT;   // l'horloge du banc (la route lit Date.now)

let ROWS, APPELS;
// Une commande eBay inventée (forme de l'API Fulfillment). `nom` : le nom d'inscription de l'acheteur (ou null).
const cmd = (n, { acheteur, nom = null, jours = 0, paye = 'PAID' } = {}) => ({
  orderId: `27-0000${String(n).padStart(4, '0')}-0000`, creationDate: new Date(MAINTENANT - jours * JOUR).toISOString(),
  buyer: { username: acheteur, ...(nom != null ? { buyerRegistrationAddress: { fullName: nom } } : {}) },
  orderPaymentStatus: paye, orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
  pricingSummary: { total: { value: '50.00', currency: 'EUR' } },
  lineItems: [{ lineItemId: String(9000 + n), legacyItemId: String(110000000000 + n), title: `Paire banc ${n}`, quantity: 1 }],
});
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_orders: { orders: [] },
  };
  APPELS = [];
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const dexml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const tag = (c, t) => { const m = new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(c); return m ? dexml(m[1]) : null; };
const ok = (nom, corps = '') => xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${corps}</${nom}Response>`);
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const ud = decodeURIComponent(u);
    const id = (/id=eq\.([^&]*)/.exec(ud) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      if (lid && ligne && ligne.data) ROWS[lid] = JSON.parse(JSON.stringify(ligne.data));
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(ud)) return json([{ owner: PROPRIO }]);
    if (/id=like\.ebay_orders/.test(ud)) return json(Object.keys(ROWS).filter((k) => /^ebay_orders/.test(k)).map((k) => ({ id: k, orders: ROWS[k].orders })));
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(ud) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = ROWS[id][m[2]] == null ? null : String(ROWS[id][m[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (u.includes('/ws/api.dll')) { const nom = h['X-EBAY-API-CALL-NAME'] || ''; APPELS.push({ nom, corps: String(opts.body || '') }); return ok(nom); }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    const p = new URL(u).pathname;
    if (/\/(return|inquiry|casemanagement)\/search$/.test(p) || p === '/sell/fulfillment/v1/payment_dispute_summary') return json({ total: 0 });
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
const sansCommentaires = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');
const lire = (r, f) => { try { return fs.readFileSync(path.join(r, f), 'utf8'); } catch (_) { return ''; } };

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 300))); if (!c) ko++; };
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  let mod, RS = null;
  try { mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random()); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  try { RS = await import(pathToFileURL(path.join(racine, 'src', 'rentabiliteSources.js')).href + '?t=' + Math.random()); } catch (_) { RS = null; }
  const route = (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
  const aaq = () => APPELS.filter((a) => a.nom === 'AddMemberMessageAAQToPartner');
  const corpsMsg = () => aaq().map((a) => tag(a.corps, 'Body'));
  const passer = () => route({ action: 'crmpasser' });

  out.push('── M. Le message après la vente (la vraie route api/ebay.js)');
  await essai('M', async () => {
    remettre();
    ROWS.ebay_orders.orders = [cmd(1, { acheteur: 'client_banc_1', nom: 'Camille Banc' })];
    let p = await passer();
    dit(aaq().length === 0, 'M1 éteint par défaut : rien ne part', JSON.stringify(p.corps));
    const r0 = await route({ action: 'crmregler', quoi: 'apresVente', textes: [], actif: true, confirme: true });
    dit(r0.corps && r0.corps.ok === false, 'M2 allumer avec un texte VIDE est refusé', JSON.stringify(r0.corps));
    // Même un réglage forcé en base (allumé, sans texte) n'envoie rien : jamais un texte par défaut à sa place.
    ROWS.ebay_crm = { version: 1, auto: { apresVente: { actif: true, depuis: MAINTENANT - JOUR, textes: [], delaiJ: 0 } } };
    p = await passer();
    dit(aaq().length === 0, 'M3 texte vide (réglage forcé) : rien ne part', JSON.stringify([p.corps, corpsMsg()]));
    delete ROWS.ebay_crm;
    const rl = await route({ action: 'crmregler', quoi: 'apresVente', textes: ['Merci ! Mes autres paires : https://exemple.test/boutique'], actif: true, confirme: true });
    dit(rl.corps && rl.corps.ok === false, 'M4 un lien externe est refusé (aucun lien dans un message automatique)', JSON.stringify(rl.corps));
    const ra = await route({ action: 'crmregler', quoi: 'apresVente', textes: ['Bonjour {prenom}, merci pour « {article} » !'], actif: true, confirme: true });
    dit(ra.corps && ra.corps.ok === true, 'M5 son texte avec {prenom} et {article} est accepté', JSON.stringify(ra.corps));
    MAINTENANT += 60000;
    ROWS.ebay_orders.orders = [
      cmd(2, { acheteur: 'client_banc_2', nom: 'Camille Banc' }),
      cmd(3, { acheteur: 'client_banc_3', nom: null }),
      cmd(4, { acheteur: 'client_banc_4', nom: 'BANC Camille' }),
      cmd(5, { acheteur: 'client_banc_5', nom: 'Dominique Banc' }),
      cmd(6, { acheteur: 'client_banc_6', nom: 'Alix Banc', paye: 'PENDING' }),
    ];
    ROWS.vrm_crm_exclus = { version: 1, liste: [{ site: 'ebay', id: 'client_banc_5', note: '', le: MAINTENANT }] };
    await passer();
    const par = Object.fromEntries(aaq().map((a) => [tag(a.corps, 'RecipientID'), { body: tag(a.corps, 'Body'), item: tag(a.corps, 'ItemID') }]));
    dit(Object.keys(par).sort().join() === 'client_banc_2,client_banc_3,client_banc_4', 'M6 un message à l’acheteur de CHAQUE commande payée (ni l’exclu, ni l’impayée)', JSON.stringify(Object.keys(par)));
    dit(par.client_banc_2 && par.client_banc_2.item === '110000000002' && par.client_banc_2.body === 'Bonjour Camille, merci pour « Paire banc 2 » !', 'M7 {prenom} lu et {article} remplis ; l’annonce de CETTE commande', JSON.stringify(par.client_banc_2));
    dit(par.client_banc_3 && par.client_banc_3.body === 'Bonjour, merci pour « Paire banc 3 » !', 'M8 prénom pas lu ⇒ retiré (jamais le pseudo, jamais un trou)', JSON.stringify(par.client_banc_3));
    dit(par.client_banc_4 && !/BANC|Camille|client_banc/.test(par.client_banc_4.body), 'M9 « BANC Camille » : on ne sait pas lequel est le prénom ⇒ rien deviné', JSON.stringify(par.client_banc_4));
    await passer(); await passer();
    dit(aaq().length === 3, 'M10 deux passages de plus ⇒ toujours un seul message par commande', aaq().length);
    const j = ROWS.ebay_crm_journal;
    dit(j && Array.isArray(j.lignes) && j.lignes.filter((x) => x.quoi === 'apresVente' && x.etat === 'envoye').length === 3 && j.faits && j.faits['27-00000002-0000'] && j.faits['27-00000002-0000'].apresVente, 'M11 journal visible (3 « envoyé ») et mémo par n° de commande', JSON.stringify(j && j.lignes));
    dit(!corpsMsg().some((c) => /https?:|www\.|évaluation|evaluation|feedback/i.test(c)), 'M12 aucune demande d’évaluation ni lien ajoutés par VRM', JSON.stringify(corpsMsg()));
  });

  out.push('── S. Le bénéfice par source (src/rentabiliteSources.js)');
  await essai('S', async () => {
    if (!RS || typeof RS.rentabiliteParSource !== 'function') { dit(false, 'S0 la règle existe (src/rentabiliteSources.js)'); return; }
    const L = [
      { id: 'v1', cle: 'vinted', compte: '901', compteNom: 'achat_a', benefice: 2000 },
      { id: 'v2', cle: 'vinted', compte: '901', compteNom: 'achat_a', benefice: 1500 },
      { id: 'v3', cle: 'vinted', compte: '902', compteNom: 'achat_b', benefice: null },
      { id: 'v4', cle: 'vinted', compte: '', benefice: 500 },
      { id: 'l1', cle: 'leboncoin', benefice: 3000, partiel: true },
      { id: 'b1', cle: 'magasin', benefice: -400 },
      { id: 'a1', cle: 'brocante', benefice: 800 },
      { id: 'a2', cle: 'libre:copain', benefice: null },
      { id: 'n1', cle: 'non-saisie', benefice: 999 },
      { id: 'x1', cle: null, benefice: 777 },
      { id: 'v1', cle: 'vinted', compte: '901', compteNom: 'achat_a', benefice: 2000 },   // la même vente lue deux fois
    ];
    const r = RS.rentabiliteParSource(L);
    const g = Object.fromEntries(r.groupes.map((x) => [x.cle, x]));
    dit(g['vinted:901'] && g['vinted:901'].somme === 3500 && g['vinted:901'].n === 2 && g['vinted:901'].nConnu === 2, 'S1 compte Vinted d’achat (lu) : la somme de ses ventes, une vente une fois', JSON.stringify(g['vinted:901']));
    dit(g['vinted:902'] && g['vinted:902'].somme === null && g['vinted:902'].n === 1 && g['vinted:902'].nConnu === 0, 'S2 prix d’achat inconnu ⇒ « — » (null), jamais 0 € ; la couverture dit 0 sur 1', JSON.stringify(g['vinted:902']));
    dit(g.vinted && g.vinted.somme === 500 && !g['vinted:901'].libelle.includes('?'), 'S3 compte d’achat pas lu ⇒ « Vinted » à part, jamais rangé sous un autre compte', JSON.stringify(g.vinted));
    dit(g.leboncoin && g.leboncoin.partiel === true && g.boutique && g.boutique.somme === -400, 'S4 Leboncoin (frais pas confirmés ⇒ « au plus »), boutique (une perte reste une perte)', JSON.stringify([g.leboncoin, g.boutique]));
    dit(g.autre && g.autre.n === 2 && g.autre.nConnu === 1 && g.autre.somme === 800, 'S5 « autre » : ce qui est connu est sommé, la couverture dite (1 sur 2)', JSON.stringify(g.autre));
    dit(r.sansSource === 2 && !r.groupes.some((x) => x.cle === 'non-saisie') && r.n === 10, 'S6 source pas saisie, achat pas relié : comptés à part, dans aucun groupe', JSON.stringify({ s: r.sansSource, n: r.n }));
    dit(r.total === 3500 + 500 + 3000 - 400 + 800 && r.nConnu === 6, 'S7 total = la somme de ce qui est connu (6 ventes)', JSON.stringify({ t: r.total, m: r.nConnu }));
    const r0 = RS.rentabiliteParSource([{ id: 'z', cle: 'vinted', compte: '9', benefice: null }]);
    dit(r0.total === null && r0.groupes[0].somme === null, 'S8 rien de connu ⇒ total « — » (null), jamais « au moins 0 € »', JSON.stringify(r0));
  });

  out.push('── E. Les écrans');
  const auto = sansCommentaires(lire(racine, 'src/ebay/AutomatismesEbay.jsx'));
  const mv = sansCommentaires(lire(racine, 'src/ebay/MessageApresVente.jsx'));
  dit(/<MessageApresVente\b/.test(auto), 'E1 le message après la vente est dans eBay › Automatismes');
  dit(/'crmregler'/.test(mv) && /quoi: QUOI/.test(mv) && /const QUOI = 'apresVente'/.test(mv) && /confirm\(/.test(mv), 'E2 il règle le moteur du CRM (une seule règle), allumer est confirmé');
  dit(!/defaut\.apresVente/.test(sansCommentaires(lire(racine, 'src/crm/ClientsEbay.jsx'))), 'E3 aucun texte proposé par défaut pour « après la vente » (son texte, vide)');
  const rc = sansCommentaires(lire(racine, 'src/RentabiliteSources.jsx')) + sansCommentaires(lire(racine, 'src/rentabiliteSources.js'));
  dit(/useSources\(owner\)/.test(rc) && !/beneficePaire|beneficeLigne|coutVente|prixAchat/.test(rc), 'E4 la carte LIT la publication de Ventes, aucun second calcul du bénéfice');
  dit(/<RentabiliteSources\b/.test(sansCommentaires(lire(racine, 'src/ecrans/Stats.jsx'))) && /lazySur\(\(\) => import\('\.\.\/RentabiliteSources\.jsx'\)\)/.test(lire(racine, 'src/ecrans/Stats.jsx')), 'E5 la carte est dans Argent, chargée à la demande');
  const compta = sansCommentaires(lire(racine, 'src/ecrans/Comptabilite.jsx'));
  dit(/accDeTx\.get\(String\(e\.buyFromId/.test(compta) && /publierSources\(lignes/.test(compta), 'E6 Ventes publie le compte d’achat lu sur l’achat relié par SON n° de transaction');
  dit(!/encaiss/i.test(lire(racine, 'src/i18n/langues/fr/messageVenteSource.js')), 'E7 jamais « encaissé »');
  return { ko, out };
}

// ── Les mutations : chaque garde réaffaiblie doit rougir ─────────────────────
const MUTATIONS = {
  'texte-par-defaut': [
    ['api/_lib/ebay-crm-regle.js', "actif: a.actif === true && textes.length > 0 && depuis != null,", 'actif: a.actif === true && depuis != null,'],
    ['api/_lib/ebay-crm.js', "      if (b.actif === true && !textes.length) return", '      if (false) return'],
    ['api/_lib/ebay-crm.js', 'const choix = choisirTexte(rg.textes, vars, aleatoire());', "const choix = choisirTexte(rg.textes.length ? rg.textes : ['Merci pour votre achat !'], vars, aleatoire());"],
  ],
  'deux-fois': [
    ['api/_lib/ebay-crm-regle.js', "  if (faits && faits[id] && faits[id][quoi]) return { ok: false, raison: 'deja-fait' };", ''],
    ['api/_lib/ebay-crm.js', '          if (f[o.orderId] && f[o.orderId][quoi]) return undefined;\n', ''],
  ],
  'lien-accepte': [
    ['api/_lib/ebay-crm.js', "      if (textes.some((t) => lienExterne(t))) return", '      if (false) return'],
    ['api/_lib/ebay-crm-regle.js', '&& !(sansLien && lienExterne(s));', ';'],
  ],
  'prenom-devine': ['api/_lib/ebay-crm-regle.js', "  if (mots.length < 2) return null;", "  if (mots.length < 2) return String((order.buyer && order.buyer.username) || '') || null;"],
  'nom-en-capitales': ['api/_lib/ebay-crm-regle.js', '  if (p === p.toUpperCase()) return null;\n', ''],
  'sans-exclusion': ['api/_lib/ebay-crm-regle.js', "  if (ex) return { ok: false, raison: 'exclu' };", ''],
  'prix-inconnu-zero': [
    ['src/rentabiliteSources.js', 'if (Number.isSafeInteger(l.benefice)) { g.nConnu++; g.s += l.benefice;', '{ g.nConnu++; g.s += Number(l.benefice) || 0;'],
    ['src/rentabiliteSources.js', 'somme: g.nConnu ? g.s : null', 'somme: g.s'],
  ],
  'couverture-tue': ['src/rentabiliteSources.js', 'if (Number.isSafeInteger(l.benefice)) { g.nConnu++;', 'g.nConnu++; if (Number.isSafeInteger(l.benefice)) {'],
  'compte-ignore': ['src/rentabiliteSources.js', 'const c = str(l.compte);', "const c = '';"],
  'compte-devine': ['src/rentabiliteSources.js', "{ cle: 'vinted', famille: 'vinted', libelle: '' }; }", "{ cle: 'vinted:901', famille: 'vinted', libelle: '' }; }"],
  'source-pas-sue-rangee': ['src/rentabiliteSources.js', "  if (!l || !l.cle || l.cle === 'non-saisie') return null;", "  if (!l) return null; if (!l.cle || l.cle === 'non-saisie') return { cle: 'autre', famille: 'autre', libelle: '' };"],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-vente-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(d, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const m = MUTATIONS[mut];
  for (const [f, a, b] of Array.isArray(m[0]) ? m : [m]) {
    const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
    if (!t.includes(a)) throw new Error(`ancre absente dans ${f} : ${a.slice(0, 60)}`);
    fs.writeFileSync(p, t.replace(a, b));
  }
  return d;
}
function arbreAvant() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-vente-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', AVANT, 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) {
    const d = arbreAvant(); const { ko, out } = await verifier(d); out.forEach((l) => console.log(l));
    fs.rmSync(d, { recursive: true, force: true });
    console.log(`\nArbre d'avant : ${ko} rouge(s) (attendu : plusieurs)`); process.exit(ko ? 0 : 1);
  }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.filter((l) => l.startsWith('OK')).length} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
