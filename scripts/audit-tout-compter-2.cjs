// Audit : « TOUT COMPTER » 2 (1er déc. 2026 — Julien : « je veux que tu comptabilises toutes les ventes, les achats etc »).
// docs/passation/2026-12-01-tout-compter-2.md
// EXÉCUTE les vraies règles, copiées dans un dossier temporaire (une mutation peut les toucher) :
//   A. ses ACHATS eBAY rangés (api/_lib/ebay-achats.js, sur le VRAI `achatsEbay` et le VRAI lecteur XML) : identité = la
//      ligne achetée (jamais le titre), fusion qui ne perd rien, aucune donnée du vendeur rangée, lecture ratée ⇒ rien
//      écrit, relue au plus toutes les 3 h ; puis comptés (src/achatsAutresRelier.js → src/registres.js) : euros seulement
//      (une autre devise n'a AUCUN prix, elle est dite), annulés retirés, 50 titres identiques Vinted + eBay ⇒ 100 lignes ;
//   B. le HALO « vendue » du Stock (src/stockVendus.js) sur Leboncoin, eBay, Vestiaire, avec les VRAIES règles d'identité
//      d'App.jsx (`numLigneEbay`/`numEbayLu`/`numeroExterne`, `numeroLbcIdentite`) et de Vestiaire (`ventesVcDe`) : un SKU
//      d'avant la coupure du 11 oct. ⇒ le N° « B », jamais le nouveau ; 50 titres identiques sans identité ⇒ aucun halo ;
//      vente annulée ⇒ aucun ; site pas lu ⇒ nommé, n'éteint rien ; Vinted pas lu ⇒ rien publié ;
//   C. le branchement (sources, commentaires retirés).
// `--prouve` : chaque règle réaffaiblie doit faire passer l'audit au rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
let parser = null;
try { parser = require(path.join(R, 'node_modules', '@babel', 'parser')); } catch (_) {}

const MUTATIONS = {
  identite_par_titre: { f: 'api/_lib/ebay-achats.js', m: (s) => s.replace("  const l = txt(a.ligne, 60);\n  if (ID.test(l)) return l;", "  const l = txt(a.titre, 40).replace(/[^A-Za-z0-9_-]/g, '_');\n  if (ID.test(l)) return l;") },
  fusion_perd: { f: 'api/_lib/ebay-achats.js', m: (s) => s.replace("for (const a of avant) if (a && typeof a === 'object' && ID.test(String(a.id || ''))) par.set(String(a.id), a);", '') },
  vendeur_range: { f: 'api/_lib/ebay-achats.js', m: (s) => s.replace("statut: txt(a.statut, 40), annulation: txt(a.annulation, 40), photo,", "statut: txt(a.statut, 40), annulation: txt(a.annulation, 40), photo, vendeur: txt(a.vendeur, 64),") },
  lecture_ratee_ecrit: { f: 'api/_lib/ebay-achats.js', m: (s) => s.replace("if (!lu.ok) return { ok: false, range: false, reason: lu.reason || 'ebay' };", '') },
  jamais_freine: { f: 'api/_lib/ebay-achats.js', m: (s) => s.replace('if (Number.isFinite(lusA) && lusA > 0 && maintenant - lusA < RELIRE_ACHATS_MS)', 'if (false)') },
  devise_convertie: { f: 'src/achatsAutresRelier.js', m: (s) => s.replace("const prix = Number.isInteger(c) && c > 0 && dev === 'EUR' ? c / 100 : null;", 'const prix = Number.isInteger(c) && c > 0 ? c / 100 : null;') },
  annulee_gardee: { f: 'src/achatsAutresRelier.js', m: (s) => s.replace('    if (EBAY_ANNULE.test(txt(a.annulation))) continue;\n', '') },
  registre_sans_ebay: { f: 'src/registres.js', m: (s) => s.replace("const NOM_SITE = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };", "const NOM_SITE = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };") },
  devise_tue: { f: 'src/registres.js', m: (s) => s.replace("(o._autreDevise ? 'autre devise (' + o._autreDevise + ')' : 'prix pas lu')", "'prix pas lu'") },
  halo_vinted_seul: { f: 'src/stockVendus.js', m: (s) => s.replace('if (sites && sites.cles) for (const k of sites.cles) s.add(k);', '') },
  halo_annulee: { f: 'src/stockVendus.js', m: (s) => s.replace("if (!v || v.isSeller !== true || (typeof lbcAnnulee === 'function' && lbcAnnulee(v))) continue;", 'if (!v || v.isSeller !== true) continue;') },
  halo_vc_annulee: { f: 'src/stockVendus.js', m: (s) => s.replace("if (!v || (typeof vcAnnulee === 'function' && vcAnnulee(v))) continue;", 'if (!v) continue;') },
  halo_par_titre: { f: 'src/stockVendus.js', m: (s) => s.replace("let n = null; try { n = numEbayLigne(o, li); } catch (_) { n = null; } poser('ebay', n);", "let n = null; try { n = numEbayLigne(o, li) || (/\\bn\\s*°?\\s*(\\d{1,5})\\b/i.exec(String(li && li.title || '')) || [])[1]; } catch (_) { n = null; } poser('ebay', n);") },
  halo_fenetre: { f: 'src/stockVendus.js', m: (s) => s.replace('if (!dansFenetre(Date.parse(o.creationDate || \'\'), maintenant, jours)) continue;', '') },
  halo_passu_vinted: { f: 'src/stockVendus.js', m: (s) => s.replace('  if (!vinted) return null;\n  const s = new Set(vinted);', '  const s = new Set(vinted || []);') },
  coupure_oubliee: { f: 'APP', m: (s) => s.replace("const k = numeroExterne(numDeSkuEbay(sku) || skuEcrit(), itemId, 'ebayAnnonces', dateMs);", "const k = numDeSkuEbay(sku) || skuEcrit();") },
};

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

function decls(APP, noms) {
  const ast = parser.parse(APP, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const want = new Set(noms), out = [], trouve = new Set();
  for (const n of ast.program.body) {
    let names = [];
    if (n.type === 'FunctionDeclaration' && n.id) names = [n.id.name];
    else if (n.type === 'VariableDeclaration') names = n.declarations.map((d) => d.id && d.id.name).filter(Boolean);
    if (names.some((x) => want.has(x))) { out.push(APP.slice(n.start, n.end)); names.forEach((x) => trouve.add(x)); }
  }
  return { src: out.join('\n'), manquants: noms.filter((x) => !trouve.has(x)) };
}
const NOMS_APP = ['cleNum', 'NUM_OK', 'refVRMDe', 'numDeSkuEbay', 'traductionAnnonce', 'numeroExterne', 'PANNE_NUMEROS', 'ficheAVerifier', 'normTitle',
  'LIENS_EBAY', '_depuisEbay', '_fichesEbayMemo', 'fichesPourEbay', 'lienEbay', 'noterDepuisEbay', 'numEbayLu', 'numLigneEbay', 'numeroLbcIdentite', 'commandeEbayEngagee'];
// Les règles d'identité d'App.jsx, dans un vm : la coupure du 11 oct. (archive « B ») servie comme la base la sert.
function regleApp(store, mut) {
  let APP = require('./_source-app.cjs').sourceAppDe(path.join(R, 'src', 'App.jsx'));
  if (mut && MUTATIONS[mut].f === 'APP') { const b = MUTATIONS[mut].m(APP); if (b === APP) throw new Error('mutation sans effet : ' + mut); APP = b; }
  const { src, manquants } = decls(APP, NOMS_APP);
  const marq = () => store.vrm_numerotation || null;
  const ctx = { marqueurNumerotation: marq, archiveNumeros: () => { const m = marq(); return m && /^[A-Z]{1,3}$/.test(m.archive || '') ? m.archive : ''; },
    coupureNumerotation: () => { const m = marq(); const t = m ? Date.parse(m.coupure || '') : NaN; return isNaN(t) ? null : t; },
    numeroEcritActif: () => false, numeroEcritLbc: () => '', ouNumeroEcrit: () => null, lireNumeroTexte: () => ({ etat: 'vide' }),
    etatCommandeEbay: () => ({ kind: 'paid' }),
    load: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d), console, Date, Math, JSON, Map, Set, Object, String, Number, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.F = { numLigneEbay, numeroLbcIdentite, commandeEbayEngagee, cleNum, noterDepuisEbay };', ctx);
  // (1er janv. 2027) La date de publication de chaque annonce, gardée par la synchro : sans elle, aucun N°.
  if (ctx.F.noterDepuisEbay) ctx.F.noterDepuisEbay(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [String(1000 + i), Date.parse('2026-10-25T10:00:00.000Z')])));
  return { F: ctx.F, manquants };
}

async function lancer(mut) {
  const rouges = [], verts = [];
  const dit = (ok, quoi, detail) => { (ok ? verts : rouges).push(quoi + (ok || detail === undefined ? '' : ' — ' + JSON.stringify(detail))); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-tout-compter-2-'));
  fs.mkdirSync(path.join(dir, 'src')); fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of fs.readdirSync(path.join(R, 'src'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'src', f), path.join(dir, 'src', f));
  for (const f of fs.readdirSync(path.join(R, 'api', '_lib'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'api', '_lib', f), path.join(dir, 'api', '_lib', f));
  // (24 déc., train 7) api/_lib/ebay-a-expedier.js lit la règle hors UE dans src/ebay/ : le dossier entier, tel quel.
  fs.mkdirSync(path.join(dir, 'src', 'ebay'), { recursive: true }); for (const f of fs.readdirSync(path.join(R, 'src', 'ebay'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'src', 'ebay', f), path.join(dir, 'src', 'ebay', f));
  // Les modules d'api/_lib importent des paquets (fast-xml-parser…) : le node_modules du dépôt.
  try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
  if (mut && MUTATIONS[mut].f !== 'APP') { const M = MUTATIONS[mut]; const p = path.join(dir, M.f); if (!fs.existsSync(p)) throw new Error('fichier absent : ' + M.f); const a = fs.readFileSync(p, 'utf8'); const b = M.m(a); if (a === b) throw new Error('mutation sans effet : ' + mut); fs.writeFileSync(p, b); }
  const imp = async (p) => { try { return await import('file://' + path.join(dir, p)); } catch (e) { dit(false, 'module ' + p + ' se charge', e.message.split('\n')[0]); return null; } };
  const EA = await imp('api/_lib/ebay-achats.js');
  const A = await imp('src/achatsAutresRelier.js');
  const G = await imp('src/registres.js');
  const SV = await imp('src/stockVendus.js');
  const VC = await imp('api/_lib/vestiaire-regle.js');
  const J = 24 * 3600e3, MAINTENANT = Date.parse('2026-12-01T12:00:00Z');
  const jour = (j) => new Date(MAINTENANT - j * J).toISOString();

  // ═══ A. ACHATS eBAY ═══════════════════════════════════════════════════════
  // Une réponse GetMyeBayBuying (WonList) à la forme de la documentation d'eBay, en XML (le VRAI lecteur la lit).
  const tr = ({ item, t, titre = 'Nike Air Max 90 blanche 42', prix = '60.00', devise = 'EUR', q = '1', j = 5, annul = '', order = '' }) =>
    `<OrderTransaction>${order ? `<Order><OrderID>${order}</OrderID><TransactionArray>` : ''}<Transaction><Item><ItemID>${item}</ItemID><Title>${titre}</Title><Seller><UserID>vendeur_tiers_${item}</UserID></Seller></Item>`
    + `<TransactionID>${t}</TransactionID><OrderLineItemID>${item}-${t}</OrderLineItemID><QuantityPurchased>${q}</QuantityPurchased><TransactionPrice currencyID="${devise}">${prix}</TransactionPrice>`
    + `<CreatedDate>${jour(j)}</CreatedDate><Status><CompleteStatus>Complete</CompleteStatus>${annul ? `<CancelStatus>${annul}</CancelStatus>` : ''}</Status></Transaction>${order ? '</TransactionArray></Order>' : ''}</OrderTransaction>`;
  const xml = (lignes, pages = 1) => `<?xml version="1.0" encoding="UTF-8"?><GetMyeBayBuyingResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><WonList><OrderTransactionArray>${lignes.join('')}</OrderTransactionArray><PaginationResult><TotalNumberOfPages>${pages}</TotalNumberOfPages></PaginationResult></WonList></GetMyeBayBuyingResponse>`;
  const appel = (reponses) => { let i = 0; const appels = []; const f = async (tok, nom, inner) => { appels.push(inner); const r = reponses[Math.min(i++, reponses.length - 1)]; return r; }; f.appels = appels; return f; };
  let ebayRange = null;
  if (EA) {
    const lignes = [tr({ item: '111', t: '0' }), tr({ item: '222', t: '9001', prix: '45.50', q: '2', order: '10-11111-22222' }), tr({ item: '333', t: '0', devise: 'USD', prix: '80.00' }), tr({ item: '444', t: '0', annul: 'CancelComplete' })];
    const lu = await EA.lireAchatsEbay('jeton', { appel: appel([{ ok: true, status: 200, xml: xml(lignes) }]) });
    dit(lu.ok && lu.achats.length === 4 && lu.complet === true, 'A1 · WonList lue (vrai lecteur XML, vrai `achatsEbay`) : 4 lignes, complète', { ok: lu.ok, n: lu.achats.length, complet: lu.complet });
    const d = EA.fusionAchatsEbay(null, lu.achats, MAINTENANT, lu.complet);
    const parId = new Map(d.achats.map((a) => [a.id, a]));
    dit(parId.has('111-0') && parId.has('222-9001') && d.achats.length === 4, 'A2 · identité = la ligne achetée (« ItemID-TransactionID »)', d.achats.map((a) => a.id));
    dit(parId.get('222-9001') && parId.get('222-9001').centimes === 9100 && parId.get('222-9001').orderId === '10-11111-22222', 'A3 · prix = article × quantité (45,50 × 2 = 91,00 €), n° de commande gardé À CÔTÉ', parId.get('222-9001'));
    dit(parId.get('333-0') && parId.get('333-0').devise === 'USD' && parId.get('333-0').centimes === 8000, 'A4 · une autre devise est rangée telle quelle (jamais convertie)', parId.get('333-0'));
    dit(!JSON.stringify(d).includes('vendeur_tiers'), 'A5 · aucune donnée du vendeur rangée (rien à effacer à sa suppression de compte eBay)');
    dit(d.capturedAt === MAINTENANT && d.lusA === MAINTENANT, 'A6 · capturedAt / lusA en millisecondes (la convention des lignes eBay)', { c: d.capturedAt });
    // Fusion : une relecture qui ne rend plus un vieil achat (60 jours chez eBay) ne le perd pas ; une ligne relue est mise à jour.
    const lu2 = await EA.lireAchatsEbay('jeton', { appel: appel([{ ok: true, status: 200, xml: xml([tr({ item: '111', t: '0', prix: '61.00' }), tr({ item: '555', t: '0' })]) }]) });
    const d2 = EA.fusionAchatsEbay(d, lu2.achats, MAINTENANT + 1, true);
    const p2 = new Map(d2.achats.map((a) => [a.id, a]));
    dit(d2.achats.length === 5 && p2.has('222-9001') && p2.get('111-0').centimes === 6100, 'A7 · fusion : rien de perdu (5 lignes), la ligne relue mise à jour', { n: d2.achats.length, p111: p2.get('111-0') && p2.get('111-0').centimes });
    // 50 achats au MÊME titre : 50 lignes, jamais fusionnées.
    const cinquante = Array.from({ length: 50 }, (_, i) => tr({ item: String(700000 + i), t: '0' }));
    const lu3 = await EA.lireAchatsEbay('jeton', { appel: appel([{ ok: true, status: 200, xml: xml(cinquante) }]) });
    dit(EA.fusionAchatsEbay(null, lu3.achats, MAINTENANT, true).achats.length === 50, 'A8 · §5 : 50 achats eBay au même titre ⇒ 50 lignes rangées');
    // Pagination : 2 pages ⇒ deux appels, page 2 demandée.
    const ap = appel([{ ok: true, status: 200, xml: xml([tr({ item: '801', t: '0' })], 2) }, { ok: true, status: 200, xml: xml([tr({ item: '802', t: '0' })], 2) }]);
    const lp = await EA.lireAchatsEbay('jeton', { appel: ap });
    dit(lp.achats.length === 2 && /<PageNumber>2<\/PageNumber>/.test(ap.appels[1] || '') && lp.complet === true, 'A9 · les pages suivies (page 2 demandée)', { n: lp.achats.length });
    // Lecture ratée ⇒ RIEN écrit.
    let ecrit = 0;
    const deps = (lusA) => ({ appel: appel([{ ok: false, status: 401, xml: '' }]), lireProjection: async () => (lusA === undefined ? null : { lusA: String(lusA) }), modifierDonnee: async (id, o, f) => { ecrit++; f(null); return true; } });
    const r1 = await EA.relireAchatsCompte({ owner: 'o', suffixe: '', token: 't', maintenant: MAINTENANT }, deps());
    dit(r1.ok === false && ecrit === 0, 'A10 · eBay refuse (401) ⇒ rien n\'est écrit, la dernière capture reste', { r1, ecrit });
    // Freinée : lue il y a 1 h ⇒ pas relue.
    const dep2 = deps(MAINTENANT - 3600e3); let appele = 0; const ap2 = dep2.appel; dep2.appel = async (...a) => { appele++; return ap2(...a); };
    const r2 = await EA.relireAchatsCompte({ owner: 'o', suffixe: '_abc', token: 't', maintenant: MAINTENANT }, dep2);
    dit(r2.reason === 'recent' && appele === 0, 'A11 · lue il y a 1 h ⇒ pas relue (au plus toutes les 3 h)', { r2, appele });
    const dep3 = { appel: appel([{ ok: true, status: 200, xml: xml([tr({ item: '111', t: '0' })]) }]), lireProjection: async () => undefined, modifierDonnee: async () => { ecrit++; return true; } };
    const r3 = await EA.relireAchatsCompte({ owner: 'o', token: 't', maintenant: MAINTENANT }, dep3);
    dit(r3.ok === false && r3.reason === 'base' && ecrit === 0, 'A12 · base illisible (date de lecture pas sue) ⇒ ni lecture ni écriture', r3);
    ebayRange = d2.achats.map((a) => ({ ...a, _compte: 'principal', _pseudo: '' }));
  }
  if (A && G && ebayRange) {
    const autres = A.achatsAutresPourRelier({ ebayAchats: ebayRange });
    const par = new Map(autres.map((o) => [o.transaction_id, o]));
    dit(par.has('ebay:111-0') && par.get('ebay:111-0').price && par.get('ebay:111-0').price.amount === '61' && par.get('ebay:111-0')._site === 'ebay', 'A13 · forme de la feuille « Relier un achat » : `ebay:{ligne}`, prix en euros', par.get('ebay:111-0'));
    dit(par.has('ebay:333-0') && !par.get('ebay:333-0').price && par.get('ebay:333-0')._autreDevise === 'USD', 'A14 · USD : aucun prix (jamais converti), la devise NOMMÉE', par.get('ebay:333-0'));
    dit(!par.has('ebay:444-0'), 'A15 · achat annulé (CancelComplete) : pas compté');
    const reg = G.registreDesAchats({ achats: [], periode: '2026-11', autres });
    const lig = (id) => reg && reg.lignes.find((l) => l.id === id);
    dit(reg && lig('ebay:111-0') && lig('ebay:111-0').montant === 61 && lig('ebay:111-0').plateforme === 'eBay' && lig('ebay:111-0').source === 'article', 'A16 · registre : SA ligne eBay, 61,00 €, « article seul »', lig('ebay:111-0'));
    dit(reg && lig('ebay:333-0') && lig('ebay:333-0').montant == null && /autre devise \(USD\)/.test(lig('ebay:333-0').raison), 'A17 · registre : la ligne USD reste, sans montant, « autre devise (USD) »', lig('ebay:333-0'));
    dit(reg && lig('ebay:222-9001') && lig('ebay:222-9001').commande === '10-11111-22222', 'A18 · registre : la pièce porte SA commande eBay', lig('ebay:222-9001'));
    // §5 : 50 achats Vinted + 50 achats eBay au MÊME titre ⇒ 100 lignes ; le prix saisi d'une fiche reliée par SON clic
    // à UN achat eBay ne va qu'à lui.
    const vinted = Array.from({ length: 50 }, (_, i) => ({ transaction_id: String(9000 + i), title: 'Nike Air Max 90 blanche 42', date: jour(5), status: 'Commande finalisée', price: { amount: '50', currency_code: 'EUR' } }));
    const eb50 = A.achatsAutresPourRelier({ ebayAchats: Array.from({ length: 50 }, (_, i) => ({ id: `${700000 + i}-0`, titre: 'Nike Air Max 90 blanche 42', date: jour(5), centimes: 5000, devise: 'EUR' })) });
    const fiches = { f1: { numero: '12', buyFromId: 'ebay:700007-0', buyPrice: '55' } };
    const r50 = G.registreDesAchats({ achats: vinted, periode: '2026-11', autres: eb50, fiches });
    const avecNum = r50 ? r50.lignes.filter((l) => l.num) : [];
    dit(r50 && r50.lignes.length === 100 && avecNum.length === 1 && avecNum[0].id === 'ebay:700007-0', 'A19 · §5 : 50 Vinted + 50 eBay au même titre ⇒ 100 lignes, le N° 12 sur SON seul achat', { n: r50 && r50.lignes.length, num: avecNum.map((l) => l.id) });
    // Compte eBay écarté par SON choix : pas compté.
    const ex = G.registreDesAchats({ achats: [], periode: '2026-11', autres, excluAutre: (site, o) => site === 'ebay' && o._compte === 'principal' });
    dit(ex && !ex.lignes.some((l) => l.plateforme === 'eBay'), 'A20 · compte eBay écarté : aucune ligne eBay');
    const man = G.registreDesAchats({ achats: [], periode: '2026-11', autres: [], autresManque: ['eBay'] });
    dit(man && JSON.stringify(man).includes('achats eBay'), 'A21 · eBay pas lu ⇒ NOMMÉ (« au moins »)');
  }

  // ═══ B. HALO « VENDUE » DU STOCK ══════════════════════════════════════════
  const COUPURE = '2026-10-11T00:00:00.000Z';
  const store = {
    vrm_numerotation: { archive: 'B', coupure: COUPURE, ebayAnnonces: {}, lbcAnnonces: {} },
    vinted_annonce_numeros: { nouvelle230: { numero: '230', auto: true, numberedAt: '2026-10-20T10:00:00.000Z' }, ancienne: { numero: 'B230', auto: true, numberedAt: '2026-10-11T00:00:01.000Z' }, p31: { numero: '31', auto: true, numberedAt: '2026-10-20T10:00:00.000Z' }, a31: { numero: 'B31', auto: false } },
    vrm_ebay_liens: {}, vrm_lbc_liens: { 'lbc-77': '45' },
  };
  let F = null;
  try { const r = regleApp(store, mut); F = r.F; if (r.manquants.length) dit(false, 'les règles d\'identité se trouvent dans App.jsx', r.manquants); } catch (e) { dit(false, 'les règles d\'identité d\'App.jsx se chargent', e.message); }
  if (SV && F && VC) {
    const cmd = (id, j, sku, itemId, titre = 'Nike Air Max 90 blanche 42', extra = {}) => ({ orderId: id, creationDate: jour(j), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', lineItems: [{ sku, legacyItemId: itemId, title: titre }], ...extra });
    const base = { numEbayLigne: (o, li) => F.numLigneEbay(o, li), ebayEngagee: F.commandeEbayEngagee, lbcAnnulee: (v) => /annul|cancel/i.test(String(v.stepStatus || '')), numLbc: (v) => F.numeroLbcIdentite(v, {}, store.vrm_lbc_liens), vcAnnulee: VC.vcVenteAnnulee, dateVc: (v) => { const t = VC.dateVenteVc(v); return t ? Number(t) : NaN; }, cleNum: F.cleNum, maintenant: MAINTENANT };
    // B1. Une commande eBay d'AVANT la coupure au SKU « VRM-230 » ⇒ B230, jamais la nouvelle 230.
    const avant = SV.numerosVendusSites({ ...base, ebay: [cmd('E-1', 0, 'VRM-230', '1001', 'x', { creationDate: '2026-10-05T10:00:00.000Z' })], lbc: [], vestiaire: [], maintenant: Date.parse('2026-10-20T12:00:00Z') });
    dit(avant.cles.has('B230') && !avant.cles.has('230'), 'B1 · SKU VRM-230 d\'une commande d\'avant la coupure ⇒ halo sur B230, jamais sur la nouvelle 230', [...avant.cles]);
    const apres = SV.numerosVendusSites({ ...base, ebay: [cmd('E-2', 3, 'VRM-230', '1002')], lbc: [], vestiaire: [] });
    dit(apres.cles.has('230') && !apres.cles.has('B230'), 'B2 · le même SKU sur une commande d\'après ⇒ la nouvelle 230', [...apres.cles]);
    // B3. Une annonce eBay qui portait l'ancien N° à la coupure (`ebayAnnonces`) ⇒ son N° traduit.
    store.vrm_numerotation.ebayAnnonces = { 1003: { 31: 'B31' } };
    const trad = SV.numerosVendusSites({ ...base, ebay: [cmd('E-3', 3, 'VRM-31', '1003')], lbc: [], vestiaire: [] });
    dit(trad.cles.has('B31') && !trad.cles.has('31'), 'B3 · annonce eBay marquée à la coupure (numeroExterne / ebayAnnonces) ⇒ B31', [...trad.cles]);
    store.vrm_numerotation.ebayAnnonces = {};
    // B4. §5 : 50 commandes eBay + 50 ventes Leboncoin + 50 ventes Vestiaire au MÊME titre « … n12 », SANS identité ⇒ aucun halo.
    const t50 = 'Nike Air Max 90 blanche 42 n12';
    const r50 = SV.numerosVendusSites({ ...base,
      ebay: Array.from({ length: 50 }, (_, i) => cmd('E5' + i, 3, '', String(5000 + i), t50)),
      lbc: Array.from({ length: 50 }, (_, i) => ({ isSeller: true, itemId: 'lbc-x' + i, txId: 'T' + i, title: t50, dateVente: jour(3), stepStatus: 'validation' })),
      vestiaire: Array.from({ length: 50 }, (_, i) => ({ id: 'V' + i, titre: t50, date: jour(3).slice(0, 19).replace('T', ' '), etat: 'COMPLETED', num: '' })) });
    dit(r50.cles.size === 0, 'B4 · §5 : 150 ventes au même titre sur trois sites, sans identité ⇒ AUCUN halo', [...r50.cles]);
    // B5. Par identité : Leboncoin (lien posé à la main), Vestiaire (lien du produit, `ventesVcDe`), eBay (SKU).
    const vcd = VC.ventesVcDe({ ventes: { V1: { productId: 'P9', date: jour(3).slice(0, 19).replace('T', ' '), etat: 'COMPLETED' }, V2: { productId: 'P10', date: jour(3).slice(0, 19).replace('T', ' '), etat: 'CANCELLED', statutVc: 'cancelled' } }, liens: { P9: '58', P10: '59' } });
    const id3 = SV.numerosVendusSites({ ...base, ebay: [cmd('E-4', 3, 'VRM-31', '1004')], lbc: [{ isSeller: true, itemId: 'lbc-77', txId: 'T77', title: 'x', dateVente: jour(3), stepStatus: 'validation' }], vestiaire: vcd });
    dit(id3.cles.has('31') && id3.cles.has('45') && id3.cles.has('58'), 'B5 · par identité : eBay SKU (31), Leboncoin lien posé (45), Vestiaire lien du produit (58)', [...id3.cles]);
    dit(!id3.cles.has('59'), 'B6 · vente Vestiaire annulée ⇒ aucun halo', [...id3.cles]);
    const ann = SV.numerosVendusSites({ ...base, ebay: [], lbc: [{ isSeller: true, itemId: 'lbc-77', txId: 'T78', title: 'x', dateVente: jour(3), stepStatus: 'cancelled' }], vestiaire: [] });
    dit(ann.cles.size === 0, 'B7 · vente Leboncoin annulée ⇒ aucun halo', [...ann.cles]);
    const vieux = SV.numerosVendusSites({ ...base, ebay: [cmd('E-6', 90, 'VRM-31', '1006')], lbc: [], vestiaire: [] });
    dit(vieux.cles.size === 0, 'B8 · une vente de plus de 60 jours ⇒ aucun halo (la fenêtre de Vinted)', [...vieux.cles]);
    const annE = SV.numerosVendusSites({ ...base, ebay: [cmd('E-7', 3, 'VRM-31', '1007', 'x', { cancelStatus: { cancelState: 'CANCELED' } })], lbc: [], vestiaire: [] });
    dit(annE.cles.size === 0, 'B9 · commande eBay annulée ⇒ aucun halo (`commandeEbayEngagee`)', [...annE.cles]);
    // B10. Sites pas lus : nommés, n'éteignent rien ; Vinted pas lu ⇒ rien publié.
    const pl = SV.numerosVendusSites({ ...base, ebay: null, lbc: undefined, vestiaire: null });
    dit(pl.pasLus.length === 3 && pl.cles.size === 0, 'B10 · sites pas lus ⇒ nommés, aucun halo inventé', pl.pasLus);
    const pub = SV.stockVendusPublie(new Set(['7']), id3);
    dit(Array.isArray(pub) && pub.includes('7') && pub.includes('45') && pub.includes('31'), 'B11 · publié = Vinted ∪ autres sites', pub);
    dit(SV.stockVendusPublie(null, id3) === null, 'B12 · Vinted pas lu ⇒ rien publié (la dernière valeur reste)');
  }

  // ═══ C. LE BRANCHEMENT ════════════════════════════════════════════════════
  const rel = sansCommentaires(lire('api/_lib/ebay-relecture.js')), route = sansCommentaires(lire('api/ebay.js')), apv = sansCommentaires(lire('api/_lib/ebay-apres-vente.js'));
  dit(/relireAchatsCompte\(\{ owner, suffixe, token: jeton \}, depsAchats\(\)\)/.test(rel), 'C1 · la relecture eBay (app, veille, cron) range ses achats');
  dit(/rangerAchats:\(ctx,l\)=>relireAchatsCompte\(/.test(route) && /rangerAchats\(ctx,l\)/.test(apv), 'C2 · la route `achats` range ce qu\'elle lit');
  const compta = sansCommentaires(lire('src/ecrans/Compta.jsx')), cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/lireEbayTous\('ebay_achats', 'achats:data->achats', 'achats'\)/.test(compta) && /ebayAchats \? \[\] : \['eBay'\]/.test(compta), 'C3 · registre / export / livre : `ebay_achats` lu PROJETÉ, illisible ⇒ « eBay » nommé');
  dit(/lireEbayTous\('ebay_achats', 'achats:data->achats', 'achats'\)/.test(cpt) && /ebayAchats: Array\.isArray\(ebayAchats\) \? ebayAchats : null, annulee: lbcAnnulee \}\); \} catch \(_\) \{ return null; \} \}, \[lbcLu, lbcVentes, vcEtat, vcBrut, ebayAchats\]\)/.test(cpt), 'C4 · « Achetés, pas en ligne » juge les achats eBay');
  dit(/achatsAutresPourRelier\(\{ ebayAchats \}\)/.test(cpt) && /if \(!Array\.isArray\(ebayAchats\)\) return;/.test(cpt), 'C5 · achats du jour publiés (`vrm_achats_jours`) avec eBay ; eBay pas su ⇒ rien publié');
  dit(/numerosVendusSites\(\{/.test(cpt) && /numLigneEbay\(o, li\)/.test(cpt) && /numeroLbcIdentite\(v, lbcItemsBenef/.test(cpt) && /save\('vrm_stock_vendus', \{ nums: liste/.test(cpt), 'C6 · `vrm_stock_vendus` publié avec les autres sites, par LES règles d\'identité');
  dit((cpt.match(/save\('vrm_stock_vendus'/g) || []).length === 1, 'C7 · UN seul propriétaire de `vrm_stock_vendus`');
  return { rouges, verts };
}

(async () => {
  if (!parser) { console.log('❌ @babel/parser absent'); process.exit(1); }
  if (process.argv.includes('--prouve')) {
    let ok = 0; const noms = Object.keys(MUTATIONS);
    for (const m of noms) {
      let r; try { r = await lancer(m); } catch (e) { console.log(`❌ mutation ${m} : ${e.message}`); continue; }
      if (r.rouges.length) { ok++; console.log(`✅ mutation ${m} ⇒ rouge (${r.rouges[0].slice(0, 110)})`); } else console.log(`❌ mutation ${m} ⇒ reste VERT`);
    }
    console.log(`\n${ok}/${noms.length} mutations rouges`);
    process.exit(ok === noms.length ? 0 : 1);
  }
  const { rouges, verts } = await lancer(null);
  for (const v of verts) console.log('✅ ' + v);
  for (const r of rouges) console.log('❌ ' + r);
  console.log(`\n${verts.length} verts, ${rouges.length} rouges`);
  process.exit(rouges.length ? 1 : 0);
})();
