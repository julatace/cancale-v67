#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-ext-pays-ebay — eBay.de / .it / .es ET LES VINTED EN EUROS QU'ON NE SAIT PAS LIRE (24 déc., train ext 18, 5.800.0)
// ════════════════════════════════════════════════════════════════════════════
//  Décision de Julien (24 déc.) : « Oui, ajoute-les » — avant l'envoi au Chrome Web Store, l'extension couvre les Vinted
//  européens en euros et eBay.de, eBay.it, eBay.es pour l'étiquette DÉJÀ PAYÉE. Exécute le VRAI background.js
//  (scripts/_fond-vm.cjs) et lit le manifeste, la carte d'autorisation et le script de page de l'étiquette :
//   A. eBay (`ebaypays`) : les trois sites sont des hôtes facultatifs du manifeste (jamais à l'installation), demandés par
//      la même carte ; l'étiquette d'une commande eBay.de passe la porte du site ; une adresse eBay.de se LIT, eBay.co.uk
//      ou un autre hôte jamais ; la garde d'achat (§2.8) reste : une adresse d'achat eBay.de est refusée ;
//   B. l'autorisation : quelqu'un qui avait autorisé eBay.fr/.com avant le 24 déc. garde eBay.fr ; pour eBay.de, sans SON
//      accès à eBay.de, rien ne part (« Autorise eBay ») et aucun onglet ne s'ouvre ; « Autoriser eBay » pour eBay.de
//      ouvre la carte ;
//   C. ce que la page apprend vaut pour SON site : la forme apprise sur eBay.fr ne sert jamais sur eBay.de ;
//   D. (`restrictionlangue`) une page Vinted dans une langue que VRM ne lit pas (néerlandais, portugais, grec…) ne LÈVE
//      jamais une restriction (un bandeau illisible n'est pas « aucun bandeau ») ; en français, comme avant ; sans langue
//      déclarée, vinted.fr comme avant, vinted.be (deux langues) : rien ;
//   E. un onglet vinted.be (euros) déclenche « tout importer » ; un pays dans une autre monnaie, jamais.
//  --mutation : chaque garde affaiblie sur une COPIE de l'extension ⇒ rouge.
//  --ext <dossier> : juge une autre copie de vinted-sync-extension (la preuve sur le code d'avant, §6.1).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const EXT0 = (() => { const i = process.argv.indexOf('--ext'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(R, 'vinted-sync-extension'); })();
const { faireFond } = require('./_fond-vm.cjs');

const O = '12-34567-89012';
const BASE = ['https://*.ebay.fr/*', 'https://*.ebay.com/*', 'https://i.ebayimg.com/*'];
const PAYS = ['https://*.ebay.de/*', 'https://*.ebay.it/*', 'https://*.ebay.es/*'];
const attendre = (ms = 40) => new Promise((r) => setTimeout(r, ms));

async function juger(ext) {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const lire = (f) => fs.readFileSync(path.join(ext, f), 'utf8');
  const src = path.join(ext, 'background.js');
  // ── A. Manifeste, carte, page ──
  let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) { pb.push('manifeste illisible'); }
  const op = man.optional_host_permissions || [], hp = man.host_permissions || [];
  ok(PAYS.every((h) => op.includes(h)), 'A1 manifeste : eBay.de, .it, .es absents des accès facultatifs');
  ok(!hp.some((h) => /ebay/i.test(h)), 'A1 manifeste : un accès eBay demandé à l’installation');
  ok(!(man.content_scripts || []).some((c) => (c.matches || []).some((m) => /ebay/i.test(m))), 'A1 manifeste : un script déclaré sur eBay');
  const carte = lire('autoriser.js');
  ok(PAYS.every((h) => carte.includes(`'${h}'`)) && BASE.every((h) => carte.includes(`'${h}'`)), 'A2 la carte « Autoriser eBay » ne demande pas les trois sites en plus');
  const pageEt = lire('ebay-etiquette.js');
  const mHote = /const HOTE_EBAY = (\/.+\/i);/.exec(pageEt);
  let HOTE = null; try { HOTE = mHote ? eval(mHote[1]) : null; } catch (_) { HOTE = null; }   // eslint-disable-line no-eval
  ok(HOTE && ['www.ebay.de', 'www.ebay.it', 'www.ebay.es', 'www.ebay.fr'].every((h) => HOTE.test(h)) && !HOTE.test('www.ebay.co.uk') && !HOTE.test('ebay.de.evil.com'), 'A3 la page de l’étiquette ne retient pas un lien eBay.de/.it/.es (ou en retient un autre)');

  // ── Le fond ──
  let accorde = new Set(BASE);
  const f = faireFond({ src, connecte: '111', vrm: () => ({ status: 200, body: { ok: true, plan: 'pro' } }), permis: (o) => accorde.has(o), ongletsVrais: true });
  const c = f.ctx;
  if (typeof c.etiqEbayUrlPermise !== 'function' || typeof c.etiquetteEbayCommande !== 'function') { pb.push('fond : fonctions de l’étiquette absentes'); return pb; }
  ok(c.etiqEbayUrlPermise('https://www.ebay.de/ship/label/print?orderId=' + O) === true, 'A4 une adresse eBay.de de lecture refusée');
  ok(c.etiqEbayUrlPermise('https://www.ebay.it/ship/label/print?orderId=' + O) === true && c.etiqEbayUrlPermise('https://www.ebay.es/ship/label/print?orderId=' + O) === true, 'A4 une adresse eBay.it / eBay.es de lecture refusée');
  ok(c.etiqEbayUrlPermise('https://www.ebay.fr/ship/label/print?orderId=' + O) === true, 'A4 eBay.fr perdu');
  ok(c.etiqEbayUrlPermise('https://www.ebay.co.uk/ship/label/print?orderId=' + O) === false && c.etiqEbayUrlPermise('https://ebay.de.exemple.com/x.pdf') === false, 'A4 un autre site (eBay.co.uk, faux hôte) lu');
  ok(c.etiqEbayUrlPermise('https://www.ebay.de/ship/label/purchase?orderId=' + O) === false && c.etiqEbayUrlPermise('https://www.ebay.es/checkout/x') === false, 'A5 garde d’achat : une adresse d’achat eBay.de/.es permise');

  // ── B. L'autorisation ──
  ok(await c.ebayAutorise() === true && await c.ebayAutorise('www.ebay.fr') === true, 'B1 autorisé avant le 24 déc. : eBay.fr perdu');
  ok(await c.ebayAutorise('www.ebay.de') === false, 'B2 eBay.de dit autorisé sans SON accès à eBay.de');
  const n0 = (await c.chrome.tabs.query({})).length;
  const r1 = await c.etiquetteEbayCommande({ cmd: 'etiquetteEbay', orderId: O, domaine: 'www.ebay.de' }); await attendre();
  ok(r1 && r1.accepte === false && r1.code === 'autorisation-ebay' && (await c.chrome.tabs.query({})).length === n0, 'B2 eBay.de sans accès : pas « Autorise eBay », ou un onglet ouvert — ' + JSON.stringify(r1));
  const ou = typeof c.ouvrirAutorisationEbay === 'function' ? await c.ouvrirAutorisationEbay('www.ebay.de') : null;
  ok(ou && ou.accepte === true && ou.etape === 'ouvert', 'B3 « Autoriser eBay » pour eBay.de n’ouvre pas la carte — ' + JSON.stringify(ou));
  accorde = new Set(BASE.concat(PAYS));
  const r2 = await c.etiquetteEbayCommande({ cmd: 'etiquetteEbay', orderId: O, domaine: 'www.ebay.de' }); await attendre(80);
  ok(r2 && r2.accepte === true && r2.code !== 'marche', 'B4 eBay.de autorisé : l’étiquette ne passe pas (« site pas pris en charge ») — ' + JSON.stringify(r2));
  const r3 = await c.etiquetteEbayCommande({ cmd: 'etiquetteEbay', orderId: '12-34567-89013', domaine: 'www.ebay.co.uk' }); await attendre();
  ok(r3 && r3.accepte === false, 'B5 eBay.co.uk (autre monnaie) accepté — ' + JSON.stringify(r3));

  // ── C. Une forme par site ──
  if (typeof c.apprisEtiqEbay !== 'function') pb.push('C fond : apprisEtiqEbay absente');
  else {
    const fr = { forme: { hote: 'www.ebay.fr', chemin: '/ship/label/{commande}', params: [], avecCommande: [] } };
    ok(c.apprisEtiqEbay({ appris: fr }, 'www.ebay.fr') === fr, 'C1 la forme apprise sur eBay.fr (avant le 24 déc.) perdue sur eBay.fr');
    ok(c.apprisEtiqEbay({ appris: fr }, 'www.ebay.de') === null, 'C2 la forme d’eBay.fr sert sur eBay.de');
    const de = { forme: Object.assign({}, fr.forme, { hote: 'www.ebay.de' }) };
    ok(c.apprisEtiqEbay({ appris: fr, apprisPar: { de } }, 'www.ebay.de') === de, 'C3 la forme apprise sur eBay.de pas reprise');
  }

  // ── D. Restriction : une langue qu'on ne lit pas ne lève rien ──
  {
    const H = 3600000, J = 24 * H, iso = (t) => new Date(t).toISOString();
    const avant = Date.now() - 3 * J;
    const d = new Date(avant); const jusqua = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const lignes = () => ({ panel_comptes_etat: { comptes: { 111: { etat: 'actif', restriction: { sorte: 'restreint', jusqua, depuis: iso(avant - 2 * J), vu: iso(avant - J), preuve: 'bandeau de la page Vinted' } } } } });
    const leve = async (url, langue) => {
      const g = faireFond({ src, connecte: '111', lignes: lignes(), vrm: () => ({ status: 200, body: { ok: true } }) });
      const msg = { from: 'vrm-restriction', action: 'vu', texte: '', membre: '111' };
      if (langue !== undefined) msg.langue = langue;
      await g.envoyer(msg, { tab: { id: 7, url } }); await attendre();
      const l = ((g.lignes.panel_comptes_etat || {}).comptes || {})['111'] || {};
      return !!(l.restriction && l.restriction.fin);
    };
    ok(await leve('https://www.vinted.fr/member/111', 'fr') === true, 'D1 vinted.fr en français : la levée prouvée ne passe plus');
    ok(await leve('https://www.vinted.fr/member/111') === true, 'D1 vinted.fr sans langue déclarée : la levée d’avant perdue');
    ok(await leve('https://www.vinted.nl/member/111', 'nl') === false, 'D2 une page en néerlandais LÈVE la restriction (bandeau illisible pris pour « aucun »)');
    ok(await leve('https://www.vinted.gr/member/111', 'el-GR') === false, 'D2 une page en grec LÈVE la restriction');
    ok(await leve('https://www.vinted.be/member/111') === false, 'D3 vinted.be sans langue déclarée (fr ou nl) LÈVE la restriction');
    ok(await leve('https://www.vinted.be/member/111', 'fr-BE') === true, 'D4 vinted.be en français : la levée ne passe pas');
  }

  // ── E. Tout importer depuis un pays en euros ──
  {
    const g = faireFond({ src, connecte: '111', vrm: () => ({ status: 200, body: { ok: true } }) });
    const imp = async (url) => { let r; await new Promise((res) => { g.envoyer({ from: 'vrm-badge', action: 'importTout', uid: '111' }, { tab: { id: 7, url } }).then((x) => { r = x; res(); }); }); return r; };
    const be = await imp('https://www.vinted.be/member/111');
    ok(!(be && be.raison === 'site'), 'E1 tout importer refusé sur vinted.be (euros) — ' + JSON.stringify(be));
    const pl = await imp('https://www.vinted.pl/member/111');
    ok(pl && pl.ok === false && pl.raison === 'site', 'E2 tout importer accepté sur vinted.pl (autre monnaie) — ' + JSON.stringify(pl));
  }
  return pb;
}

function copieExt(nom, fichier, de, vers) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pays-ebay-' + nom.replace(/\W+/g, '-') + '-'));
  for (const x of fs.readdirSync(EXT0)) { const p = path.join(EXT0, x); if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(dir, x)); }
  const t = fs.readFileSync(path.join(dir, fichier), 'utf8');
  if (!t.includes(de)) return null;
  fs.writeFileSync(path.join(dir, fichier), t.replace(de, vers));
  return dir;
}

(async () => {
  let pb = await juger(EXT0);
  if (process.argv.includes('--mutation')) {
    const M = [
      ['manifeste sans eBay.de', 'manifest.json', '    "https://*.ebay.de/*",\n    "https://*.ebay.it/*",', '    "https://*.ebay.it/*",'],
      ['carte sans les trois sites', 'autoriser.js', ", 'https://*.ebay.de/*', 'https://*.ebay.it/*', 'https://*.ebay.es/*'],", '],'],
      ['page : eBay.fr seul', 'ebay-etiquette.js', 'ebay\\.(?:fr|com|de|it|es)$/i;', 'ebay\\.(?:fr|com)$/i;'],
      ['domaines d’avant', 'background.js', "'www.ebay.fr', 'www.ebay.com', 'www.ebay.de', 'www.ebay.it', 'www.ebay.es'];", "'www.ebay.fr', 'www.ebay.com'];"],
      ['autorisation de base seule', 'background.js', 'const origins = ORIGINES_EBAY_PAYS[site] ? ORIGINES_EBAY.concat([ORIGINES_EBAY_PAYS[site]]) : ORIGINES_EBAY;', 'const origins = ORIGINES_EBAY;'],
      ['forme partagée entre sites', 'background.js', "return a && a.forme && siteEbayEtiquette(a.forme.hote) === site ? a : null;", 'return a && a.forme ? a : null;'],
      ['langue pas jugée', 'background.js', "if (!bandeau && !crLangueLue(msg && msg.langue, o.url))", 'if (false)'],
      ['pays sans langue lue', 'background.js', "const CR_LANGUE_DU_PAYS = { fr: 'fr', com: 'en', it: 'it', de: 'de', es: 'es', at: 'de', ie: 'en' };", "const CR_LANGUE_DU_PAYS = { fr: 'fr', com: 'en', it: 'it', de: 'de', es: 'es', at: 'de', ie: 'en', be: 'fr' };"],
      ['importTout vinted.fr seul', 'background.js', "if (!pv || !pv.pris) return { ok: false, raison: 'site' };", "if (!/(^|\\.)vinted\\.fr$/.test(dom)) return { ok: false, raison: 'site' };"],
    ];
    for (const [nom, fic, de, vers] of M) {
      const dir = copieExt(nom, fic, de, vers);
      if (!dir) { pb.push(`mutation « ${nom} » : texte introuvable`); continue; }
      const r = await juger(dir);
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-ext-pays-ebay\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-ext-pays-ebay : eBay.de/.it/.es pour l’étiquette déjà payée (accès facultatif, garde d’achat, forme par site), aucune levée lue dans une langue inconnue, pays en euros');
})().catch((e) => { console.error('✗ audit-ext-pays-ebay : ' + (e && e.stack || e)); process.exit(1); });
