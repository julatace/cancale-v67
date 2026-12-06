// ════════════════════════════════════════════════════════════════════════════
//  eBAY E4 : LA REMISE EN VENTE AUTOMATIQUE NE DOUBLE JAMAIS UNE PAIRE (4 déc.)
//        node scripts/audit-ebay-relance-presence.cjs [--src dossier] [--mutation=nom]
//
//  Le VRAI passage d'un compte (`passerUnCompte`, api/_lib/ebay-automatismes.js) devant un faux eBay qui rend
//  GetMyeBaySelling au vrai format Trading (ActiveList / ScheduledList / UnsoldList, `PaginationResult`, une
//  page de 200 au plus, la page demandée par `PageNumber`), un jeton PAR compte eBay. Données INVENTÉES.
//  Ce qui doit rester vrai (CLAUDE.md §3 : remise en vente des invendus d'une paire prouvée chez lui ; §5 :
//  « pas su » ne vaut pas « oui ») — l'ancienne annonce invendue « VRM-52 » ne repart PAS quand :
//   · le N°52 est en ligne en PAGE 2 des annonces actives (250 annonces sur le compte) ;
//   · le N°52 est en ligne sur un AUTRE compte eBay du vendeur ;
//   · le N°52 est PROGRAMMÉ (ScheduledList) ;
//   · un autre compte ne peut pas être relu (jeton refusé), ou le registre des comptes est illisible ;
//   · eBay annonce plus de pages que lues.
//  Et elle repart quand rien de tout cela n'est vrai (témoin).
//  (4 déc., R7 bug 3) Et elle ne repart pas non plus quand le serveur a appris (e-mail) une vente du N°52 DEPUIS
//  la liste « en vente ailleurs » de l'app, une vente au N° pas sûr, ou quand ce registre est illisible.
//  Mutations : `page1` (le contrôle ne lit plus que les actives de la page 1 de CE compte, comme avant) ·
//  `ventes` (le registre des ventes du serveur n'est plus relu).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const iSrc = process.argv.indexOf('--src');
let RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'presence-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'page1') remplace('api/_lib/ebay-automatismes.js', "if (presEbay === null) presEbay = typeof k.presenceEbay === 'function' ? await k.presenceEbay() : undefined;", 'if (presEbay === null) presEbay = new Set();');
  if (MUT === 'ventes') remplace('api/_lib/ebay-automatismes.js', "if (vd !== false) {", 'if (false) {');
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 300)); } };

process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-de-banc';
const J = '11111111-1111-1111-1111-111111111111';
const T0 = Date.parse('2026-12-04T10:00:00Z');
const JOUR = 864e5;
const CLE_B = 'bbbbbbbbbbbbbbbb';

// ── le faux eBay : un jeu d'annonces PAR jeton (= par compte eBay) ──
let comptesEbay = {}, journal = [], prochain = 900;
const ITEM = (a) => `<Item><ItemID>${a.itemId}</ItemID><Title>Paire inventée</Title>${a.sku ? `<SKU>${a.sku}</SKU>` : ''}<Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix || '70.00'}</StartPrice>`
  + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix || '70.00'}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>${a.statut || 'Active'}</ListingStatus></SellingStatus>`
  + `<ListingDetails><StartTime>${a.debut || new Date(T0 - 30 * JOUR).toISOString()}</StartTime></ListingDetails><WatchCount>0</WatchCount></Item>`;
const OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner || ''}</${appel}Response>`;
const balise = (s, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(s || '') || [])[1] || '';
const conteneur = (nom, liste, corps, pagesDites) => {
  const bloc = balise(corps, nom); if (!bloc && !new RegExp('<' + nom + '>').test(corps)) return '';
  const p = Number(balise(bloc, 'PageNumber')) || 1;
  const total = pagesDites || Math.max(1, Math.ceil(liste.length / 200));
  return `<${nom}><ItemArray>${liste.slice((p - 1) * 200, p * 200).map(ITEM).join('')}</ItemArray><PaginationResult><TotalNumberOfPages>${total}</TotalNumberOfPages><TotalNumberOfEntries>${liste.length}</TotalNumberOfEntries></PaginationResult></${nom}>`;
};
const fetcher = async (url, opts = {}) => {
  const h = opts.headers || {}, corps = String(opts.body || '');
  const appel = h['X-EBAY-API-CALL-NAME'] || '', token = h['X-EBAY-API-IAF-TOKEN'] || '';
  journal.push({ appel, token, corps });
  const c = comptesEbay[token];
  if (!c) return new Response(OK(appel, ''), { status: 200 });
  const xml = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
  if (appel === 'GetMyeBaySelling') return xml(OK(appel, conteneur('ActiveList', c.actives, corps, c.pagesDites) + conteneur('ScheduledList', c.programmees, corps) + conteneur('UnsoldList', c.invendues, corps)));
  if (appel === 'GetItem') { const id = balise(corps, 'ItemID'); const a = [...c.actives, ...c.invendues, ...c.programmees].find((x) => x.itemId === id); return xml(OK(appel, a ? ITEM(a) : '')); }
  if (appel === 'VerifyRelistFixedPriceItem') return xml(OK(appel, '<Fees><Fee><Name>ListingFee</Name><Fee currencyID="EUR">0.0</Fee></Fee></Fees>'));
  if (appel === 'RelistFixedPriceItem') { const id = balise(corps, 'ItemID'); const a = c.invendues.find((x) => x.itemId === id); const neuf = '1300000000' + (prochain++); c.actives.push({ ...a, itemId: neuf, statut: 'Active', debut: new Date(T0).toISOString() }); return xml(OK(appel, `<ItemID>${neuf}</ItemID><Fees></Fees>`)); }
  return xml(OK(appel, ''));
};

// ── la fausse base (en mémoire) ──
let store = {}, main = {}, reg = null, jetons = {};
let illisibles = new Set();
const lireDonnee = async (id) => (illisibles.has(id) ? undefined : id in store ? JSON.parse(JSON.stringify(store[id])) : null);
const modifierDonnee = async (id, owner, f) => { const x = f(id in store ? JSON.parse(JSON.stringify(store[id])) : null); if (x !== undefined) store[id] = x; return true; };
const lireReglageVendeur = async (cle) => (main[cle] == null ? '' : JSON.stringify(main[cle]));
const accessToken = async (owner, suffixe) => (jetons[suffixe || ''] ? { ok: true, token: jetons[suffixe || ''] } : { ok: false, reason: 'refresh-failed' });
const lireComptes = async () => reg;

const annonces = (n, depuis, sku) => Array.from({ length: n }, (_, i) => ({ itemId: String(120000001000 + depuis + i), sku: sku ? sku(i) : `VRM-${1000 + depuis + i}` }));
const INVENDUE = { itemId: '120000000005', sku: 'VRM-52', prix: '70.00', statut: 'Completed', debut: new Date(T0 - 70 * JOUR).toISOString() };

(async () => {
  let mod, lib;
  await essaie('chargement', async () => {
    mod = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay-automatismes.js'));
    lib = await import('file://' + path.join(RACINE, 'api', '_lib', 'ebay.js'));
  });
  if (!mod || !lib) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }

  const remettre = () => {
    journal = []; prochain = 900; illisibles = new Set();
    store = { [mod.ID_AUTO]: { actif: true, comptes: { principal: { reglages: { relance: { actif: true, parJour: 3, gratuitSeul: true } } } } } };
    main = { vrm_planchers_ebay: { v: 1, at: T0 - 3600000, parNum: { 52: [6000, null] }, presents: ['52'], presentsAt: T0 - 3600000 } };
    reg = { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'compte_a' }, { cle: CLE_B, pseudo: 'compte_b' }] };
    jetons = { '': 'jeton-A', ['_' + CLE_B]: 'jeton-B' };
    comptesEbay = { 'jeton-A': { actives: [], programmees: [], invendues: [{ ...INVENDUE }] }, 'jeton-B': { actives: [], programmees: [], invendues: [] } };
  };
  const passer = async () => {
    const compte = lib.comptesActifs(reg)[0];
    const r = await mod.passerUnCompte({ owner: J, compte, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, lireComptes, comptesActifs: lib.comptesActifs, fetcher, maintenant: T0, horloge: () => T0, finA: T0 + 60000 });
    const relist = journal.filter((x) => x.appel === 'RelistFixedPriceItem');
    const etat = mod.etatNormal(store[mod.ID_AUTO]);
    const sautes = etat.journal.filter((e) => e.moteur === 'relance' && e.etat === 'saute').map((e) => e.raison);
    return { r, relist, sautes };
  };

  await essaie('A. témoin', async () => {
    remettre();
    const p = await passer();
    dit(p.relist.length === 1, 'témoin : N°52 en vente ailleurs, nulle part sur eBay ⇒ remise en vente', JSON.stringify({ bilan: p.r, sautes: p.sautes }));
  });
  await essaie('B. page 2', async () => {
    remettre();
    comptesEbay['jeton-A'].actives = [...annonces(249, 0), { itemId: '120000009999', sku: 'VRM-52' }];
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('deja-en-ligne'), '250 annonces : le N°52 en ligne en PAGE 2 ⇒ rien ne repart (« déjà en ligne »)', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('C. autre compte', async () => {
    remettre();
    comptesEbay['jeton-B'].actives = [{ itemId: '120000008888', sku: 'VRM-52' }];
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('deja-en-ligne'), 'le N°52 en ligne sur son AUTRE compte eBay ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('D. programmée', async () => {
    remettre();
    comptesEbay['jeton-A'].programmees = [{ itemId: '120000007777', sku: 'VRM-52', statut: 'Active' }];
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('deja-en-ligne'), 'le N°52 PROGRAMMÉ sur eBay ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('E. jeton refusé', async () => {
    remettre();
    delete jetons['_' + CLE_B];
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('presence-ebay-pas-sue'), 'l’autre compte ne peut pas être relu (jeton refusé) ⇒ pas su ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('F. registre illisible', async () => {
    remettre();
    reg = undefined;
    const compte = { principal: true, cle: '', suffixe: '' };
    const r = await mod.passerUnCompte({ owner: J, compte, lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, lireComptes, comptesActifs: lib.comptesActifs, fetcher, maintenant: T0, horloge: () => T0, finA: T0 + 60000 });
    const relist = journal.filter((x) => x.appel === 'RelistFixedPriceItem');
    dit(relist.length === 0, 'registre des comptes eBay illisible ⇒ rien ne repart', JSON.stringify(r));
  });
  await essaie('G. trop de pages', async () => {
    remettre();
    comptesEbay['jeton-A'].actives = annonces(10, 0);
    comptesEbay['jeton-A'].pagesDites = 40;
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('presence-ebay-pas-sue'), 'eBay annonce 40 pages d’annonces : pas toutes lues ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });

  // ── (4 déc., R7 bug 3) les ventes apprises par le serveur depuis la liste de l'app ──
  const VS = 'ebay_tokens_ventes_serveur';
  await essaie('H. vendue depuis', async () => {
    remettre();
    store[VS] = { v: 1, items: [{ n: '52', v: T0 - 3600000 + 600000, at: T0 - 3600000 + 660000 }] };
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('vendue-depuis'), 'le N°52 vendu sur Vinted (e-mail) APRÈS la liste de l’app ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('I. vente sans N° sûr', async () => {
    remettre();
    store[VS] = { v: 1, items: [{ n: '', v: T0 - 1800000, at: T0 - 1800000 }] };
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('vendue-depuis'), 'une vente au N° pas prouvé depuis la liste de l’app ⇒ rien ne repart (pas su)', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('J. registre illisible', async () => {
    remettre();
    illisibles.add(VS);
    const p = await passer();
    dit(p.relist.length === 0 && p.sautes.includes('ventes-pas-sues'), 'registre des ventes du serveur illisible ⇒ pas su ⇒ rien ne repart', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('K. autre N° vendu', async () => {
    remettre();
    store[VS] = { v: 1, items: [{ n: '13', v: T0 - 1800000, at: T0 - 1800000 }] };
    const p = await passer();
    dit(p.relist.length === 1, 'témoin : une AUTRE paire (N°13) vendue ne bloque pas la N°52', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });
  await essaie('L. vente ancienne', async () => {
    remettre();
    store[VS] = { v: 1, items: [{ n: '52', v: T0 - 3 * JOUR, at: T0 - 3 * JOUR }] };
    const p = await passer();
    dit(p.relist.length === 1, 'témoin : le N°52 vendu il y a 3 jours, AVANT la liste de l’app (qui le redit en vente : retour) ⇒ remis en vente', JSON.stringify({ relist: p.relist.length, sautes: p.sautes }));
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
