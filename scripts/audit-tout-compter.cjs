// Audit : « TOUT COMPTER » (1er déc. 2026 — Julien : « je veux que tu comptabilises toutes les ventes, les achats etc »).
// docs/passation/2026-12-01-tout-compter.md
// EXÉCUTE les vraies règles, copiées dans un dossier temporaire (une mutation peut les toucher) :
//   · src/pasEnLigne.js `ventesLibresDe` + `ventesAutresLibres` sur la sortie de `ventesFaites` (api/_lib/ventes-regle.js,
//     le miroir EXACT de src/App.jsx exigé par audit-bilan-semaine) : une vente Leboncoin, eBay, Vestiaire, « vendu
//     ailleurs » ou importée faite après un achat sans N° le rend « peut-être vendu » ; un site pas lu ⇒ pas su ;
//   · src/registres.js `registreDesAchats` : les achats Leboncoin et Vestiaire (forme `achatsAutresPourRelier`) ont
//     chacun SA ligne, au total payé LU, annulés retirés, compte écarté retiré, site pas lu NOMMÉ (« au moins ») ;
//   · `ventesFaites` : une vente importée ou « vendu ailleurs » sans date est NOMMÉE à son site, plus « Leboncoin sans date » ;
//   · §5 identité : 50 achats et 50 ventes au MÊME titre sur deux sites — aucune ligne fusionnée, aucun article à N°
//     jugé « vendu » ou « en ligne » par le titre d'une vente d'un autre site ;
//   · le branchement (sources) : Comptabilité passe `vendus` à « Achetés, pas en ligne », le registre lit `lbc_ventes`
//     et `vc_achats` PROJETÉS, la publication `vrm_achats_jours` compte Leboncoin et hors plateforme.
// `--prouve` : chaque règle réaffaiblie doit faire passer l'audit au rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

const MUTATIONS = {
  autres_ignorees: { f: 'src/pasEnLigne.js', m: (s) => s.replace("const out = Array.isArray(autres) ? autres.filter((t) => typeof t === 'number' && !Number.isNaN(t)) : [];", 'const out = [];') },
  autres_passu_oui: { f: 'src/pasEnLigne.js', m: (s) => s.replace("if (!Array.isArray(ventes) || autres === null) return null;", 'if (!Array.isArray(ventes)) return null;') },
  vinted_seul: { f: 'src/pasEnLigne.js', m: (s) => s.replace("for (const l of vendus.lignes) if (l && (l.plateforme !== 'Vinted' || l.importee)) out.push(tsOk(l.ts));", "for (const l of vendus.lignes) if (l && l.plateforme === 'Leboncoin') out.push(tsOk(l.ts));") },
  sans_date_oubliees: { f: 'src/pasEnLigne.js', m: (s) => s.replace('for (let i = 0; i < Math.max(0, Number(vendus.sansDate) || 0); i++) out.push(Infinity);', '') },
  non_comptees_oubliees: { f: 'src/pasEnLigne.js', m: (s) => s.replace("for (const l of arr(vendus.nonComptees)) if (l && (l.plateforme !== 'Vinted' || l.importee)) out.push(tsOk(l.ts));", '') },
  registre_sans_autres: { f: 'src/registres.js', m: (s) => s.replace('for (const o of (Array.isArray(autres) ? autres : [])) {', 'for (const o of []) {') },
  registre_par_titre: { f: 'src/registres.js', m: (s) => s.replace("const ident = o && o.transaction_id != null ? String(o.transaction_id) : '';", "const ident = o && o.title ? 'lbc:' + String(o.title) : '';") },
  registre_manque_tu: { f: 'src/registres.js', m: (s) => s.replace("...(Array.isArray(autresManque) ? autresManque : []).map((x) => 'achats ' + x), ", '') },
  registre_exclus_comptes: { f: 'src/registres.js', m: (s) => s.replace("if (typeof excluAutre === 'function' && excluAutre(o._site, o._brut || o)) { exclues += 1; continue; }", '') },
  registre_prix_zero: { f: 'src/registres.js', m: (s) => s.replace('const montant = lu != null ? lu / 100 : saisi;', 'const montant = lu != null ? lu / 100 : (saisi != null ? saisi : 0);') },
  sans_date_infinie_ignoree: { f: 'src/pasEnLigne.js', m: (s) => s.replace("(typeof t === 'number' && !Number.isNaN(t) && t > m ? t : m)", '(Number.isFinite(t) && t > m ? t : m)') },
  import_sans_date_lbc: { f: 'api/_lib/ventes-regle.js', m: (s) => s.replace("if (!t) { nonComptees.push({ plateforme: pl, raison: 'vente pas datée', ts: null, importee: true }); continue; }", 'if (!t) { sansDate += 1; continue; }') },
};

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function lancer(mut) {
  const rouges = [], verts = [];
  const dit = (ok, quoi, detail) => { (ok ? verts : rouges).push(quoi + (ok || detail === undefined ? '' : ' — ' + JSON.stringify(detail))); };
  // ── Les modules, copiés (src/*.js à plat, api/_lib) ──
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-tout-compter-'));
  fs.mkdirSync(path.join(dir, 'src')); fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of fs.readdirSync(path.join(R, 'src'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'src', f), path.join(dir, 'src', f));
  for (const f of fs.readdirSync(path.join(R, 'api', '_lib'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'api', '_lib', f), path.join(dir, 'api', '_lib', f));
  // (24 déc., train 7) api/_lib/ebay-a-expedier.js lit la règle hors UE dans src/ebay/ : le dossier entier, tel quel.
  fs.mkdirSync(path.join(dir, 'src', 'ebay'), { recursive: true }); for (const f of fs.readdirSync(path.join(R, 'src', 'ebay'))) if (f.endsWith('.js')) fs.copyFileSync(path.join(R, 'src', 'ebay', f), path.join(dir, 'src', 'ebay', f));
  if (mut) { const M = MUTATIONS[mut]; const p = path.join(dir, M.f); const a = fs.readFileSync(p, 'utf8'); const b = M.m(a); if (a === b) throw new Error('mutation sans effet : ' + mut); fs.writeFileSync(p, b); }
  let P, G, V, A;
  try {
    P = await import('file://' + path.join(dir, 'src', 'pasEnLigne.js'));
    G = await import('file://' + path.join(dir, 'src', 'registres.js'));
    V = await import('file://' + path.join(dir, 'api', '_lib', 'ventes-regle.js'));
    A = await import('file://' + path.join(dir, 'src', 'achatsAutresRelier.js'));
  } catch (e) { dit(false, 'les modules se chargent', e.message); return { rouges, verts }; }
  dit(typeof P.ventesAutresLibres === 'function', 'src/pasEnLigne.js exporte ventesAutresLibres');
  // Sur le code d'avant (la fonction absente), on juge quand même le COMPORTEMENT : l'écran ne passait que Vinted.
  if (typeof P.ventesAutresLibres !== 'function') P = { ...P, ventesAutresLibres: () => undefined };

  const J = 24 * 3600e3, MAINTENANT = Date.parse('2026-12-01T12:00:00');
  const jour = (j) => new Date(MAINTENANT - j * J).toISOString();
  // Un achat Vinted SANS N°, il y a 40 jours ; aucune annonce actuelle ; toutes les lectures fraîches et complètes.
  const achat = (tx, j, titre = 'Nike Air Max 90 blanche 42') => ({ transaction_id: tx, title: titre, date: jour(j), status: 'Commande finalisée' });
  const sources = [{ plateforme: 'vinted', nom: 'compte', ok: true, lu: MAINTENANT - 3600e3, complet: true }];
  const juger = (achats, ventesVinted, vendus) => {
    const cand = P.candidatsPasEnLigne({ achats, liens: new Map() });
    const ventesLibres = P.ventesLibresDe({ ventes: ventesVinted, saleOv: {}, autres: vendus === undefined ? undefined : P.ventesAutresLibres(vendus) });
    return P.jugerPasEnLigne({ candidats: cand.candidats, presents: [], sources, ventesLibres, seuilJours: 14, maintenant: MAINTENANT });
  };
  const vf = (x) => V.ventesFaites({ vinted: [], lbc: [], ebay: [], vestiaire: [], importees: [], main: [], ...x });
  const lbcVente = (tx, j, titre = 'Nike Air Max 90 blanche 42') => ({ isSeller: true, txId: tx, price: 9000, dateVente: jour(j), title: titre, stepStatus: 'validation', account: 'moi' });
  const ebayCmd = (id, j) => ({ orderId: id, orderPaymentStatus: 'PAID', creationDate: jour(j), paymentSummary: { totalDueSeller: { value: '90.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' }, lineItems: [{ title: 'Nike Air Max 90 blanche 42' }] });
  const vcVente = (id, j) => ({ id, date: jour(j), dateDe: 'ventes', etat: 'COMPLETED', statutVc: 'paymentComplete', montant: { valeur: 80, cle: 'sellerEarning', devise: 'EUR' }, titre: 'Nike Air Max 90 blanche 42' });

  // A. Avant : seul Vinted. Aucune vente ⇒ l'achat est PROUVÉ pas en ligne (la base de comparaison).
  const r0 = juger([achat('t1', 40)], [], vf({}));
  dit(r0.liste.length === 1 && r0.peutEtreVendus === 0, 'A0 · aucune vente nulle part : l\'achat sans N° est prouvé pas en ligne', { liste: r0.liste.length, p: r0.peutEtreVendus });
  // A1–A5. Une vente sur UN autre site, APRÈS l'achat ⇒ « peut-être vendu », jamais compté.
  const cas = {
    'A1 · Leboncoin': vf({ lbc: [lbcVente('L1', 10)] }),
    'A2 · eBay': vf({ ebay: [ebayCmd('E1', 10)] }),
    'A3 · Vestiaire': vf({ vestiaire: [vcVente('C1', 10)] }),
    'A4 · vendu ailleurs': vf({ main: [{ id: 'a1', eur: 70, ts: MAINTENANT - 10 * J, titre: 'x' }] }),
    'A5 · vente importée (Vinted d\'un autre outil)': vf({ importees: [{ id: 'i1', plateforme: 'Vinted', prix: '70', date: jour(10).slice(0, 10), versement: '' }] }),
  };
  for (const [nom, v] of Object.entries(cas)) {
    const r = juger([achat('t1', 40)], [], v);
    dit(r.liste.length === 0 && r.peutEtreVendus === 1, nom + ' après l\'achat ⇒ « peut-être vendu », hors du nombre', { lignes: v.lignes.length, liste: r.liste.length, p: r.peutEtreVendus });
  }
  // A6. Une vente Leboncoin SANS date (et une importée sans date) : elle peut être n'importe quel achat.
  const r6 = juger([achat('t1', 40)], [], vf({ lbc: [{ ...lbcVente('L2', 10), dateVente: '' }] }));
  dit(r6.peutEtreVendus === 1, 'A6 · vente Leboncoin sans date ⇒ « peut-être vendu »', { p: r6.peutEtreVendus });
  const r6b = juger([achat('t1', 40)], [], vf({ importees: [{ id: 'i2', plateforme: 'Vinted', prix: '70', date: '' }] }));
  dit(r6b.peutEtreVendus === 1, 'A6b · vente importée sans date ⇒ « peut-être vendu »', { p: r6b.peutEtreVendus });
  const r6c = juger([achat('t1', 40)], [], vf({ ebay: [{ ...ebayCmd('E2', 10), totalMarketplaceFee: null }] }));
  dit(r6c.peutEtreVendus === 1, 'A6c · commande eBay au montant pas lu ⇒ quand même une vente (« peut-être vendu »)', { p: r6c.peutEtreVendus });
  // A7. La vente AVANT l'achat ne peut pas être lui.
  const r7 = juger([achat('t1', 40)], [], vf({ lbc: [lbcVente('L3', 60)] }));
  dit(r7.liste.length === 1 && r7.peutEtreVendus === 0, 'A7 · vente Leboncoin AVANT l\'achat ⇒ l\'achat reste prouvé', { liste: r7.liste.length, p: r7.peutEtreVendus });
  // A8. Une vente annulée n'a rien vendu.
  const r8 = juger([achat('t1', 40)], [], vf({ lbc: [{ ...lbcVente('L4', 10), stepStatus: 'cancelled' }] }));
  dit(r8.liste.length === 1, 'A8 · vente Leboncoin annulée ⇒ rien de vendu', { liste: r8.liste.length });
  // A9. Un site pas lu (`null`) : pas su ⇒ aucun achat sans N° n'est jugé (« ventes pas lues »).
  const cand9 = P.candidatsPasEnLigne({ achats: [achat('t1', 40)], liens: new Map() });
  const l9 = P.ventesLibresDe({ ventes: [], saleOv: {}, autres: P.ventesAutresLibres(null) });
  const r9 = P.jugerPasEnLigne({ candidats: cand9.candidats, presents: [], sources, ventesLibres: l9, seuilJours: 14, maintenant: MAINTENANT });
  dit(l9 === null && r9.liste.length === 0 && r9.peutEtreVendus === 1 && r9.manques.ventesSu === false, 'A9 · un site pas lu ⇒ pas su, rien compté', { l9, liste: r9.liste.length, su: r9.manques.ventesSu });
  // A10. L'ancien appel (Vinted seul, `autres` absent) garde son sens.
  const r10 = P.ventesLibresDe({ ventes: [{ transaction_id: 'v1', date: jour(5), status: 'Commande finalisée' }], saleOv: {} });
  dit(Array.isArray(r10) && r10.length === 1, 'A10 · sans `autres`, les ventes Vinted seules (inchangé)', r10);
  // A11. Le comptes écartés ne sont jamais comptés : la règle de « vendu » les retire déjà.
  const r11 = juger([achat('t1', 40)], [], vf({ lbc: [lbcVente('L5', 10)], excluAutre: (p, v) => p === 'leboncoin' && v.account === 'moi' }));
  dit(r11.liste.length === 1, 'A11 · vente d\'un compte Leboncoin écarté ⇒ ni comptée ni « peut-être vendu »', { liste: r11.liste.length });

  // A12. Un achat LEBONCOIN (forme `achatsAutresPourRelier`) est jugé comme un achat Vinted ; relié par SON clic
  // (`buyFromId` = « lbc:{n°} ») il a déjà été mis en ligne une fois : il n'est pas ici.
  const lbcA = A.achatsAutresPourRelier({ lbcAchats: [{ isSeller: false, txId: '41', title: 'Paire LBC', dateVente: jour(40), prixListe: 5000, stepStatus: 'validation', stepLabel: 'Terminé' }, { isSeller: false, txId: '42', title: 'Paire LBC', dateVente: jour(40), prixListe: 5000, stepStatus: 'validation', stepLabel: 'Terminé' }], annulee: V.lbcAnnulee })
    .map((o) => ({ transaction_id: o.transaction_id, title: o.title, date: o.date, status: o.status, prix: o.price ? o.price.amount : null }));
  const c12 = P.candidatsPasEnLigne({ achats: lbcA, liens: new Map([['lbc:42', 1]]) });
  const r12 = P.jugerPasEnLigne({ candidats: c12.candidats, presents: [], sources, ventesLibres: [], seuilJours: 14, maintenant: MAINTENANT });
  dit(r12.liste.length === 1 && r12.liste[0].tx === 'lbc:41' && r12.liste[0].prix === 50, 'A12 · achat Leboncoin pas relié : jugé (50 €) ; relié par SON clic : pas ici', r12.liste.map((c) => c.tx));
  // B. §5 — 50 IDENTIQUES : 50 articles à N° au même titre, 50 ventes Leboncoin au MÊME titre : aucun n'est sorti par le titre.
  const hors50 = Array.from({ length: 50 }, (_, i) => ({ id: 'h' + i, title: 'Nike Air Max 90 blanche 42', price: '30', date: jour(40).slice(0, 10), numero: String(100 + i) }));
  const lbc50 = Array.from({ length: 50 }, (_, i) => lbcVente('M' + i, 10));
  const cand50 = P.candidatsPasEnLigne({ hors: hors50, liens: new Map() });
  const vendus50 = vf({ lbc: lbc50 });
  const r50 = P.jugerPasEnLigne({ candidats: cand50.candidats, presents: [], sources, ventesLibres: P.ventesLibresDe({ ventes: [], saleOv: {}, autres: P.ventesAutresLibres(vendus50) }), seuilJours: 14, maintenant: MAINTENANT });
  dit(r50.liste.length === 50 && r50.peutEtreVendus === 0, 'B1 · 50 articles à N° + 50 ventes Leboncoin au même titre : les 50 restent jugés par leur N°, aucun « vendu » par le titre', { liste: r50.liste.length, p: r50.peutEtreVendus });

  // C. Le registre des achats : Leboncoin et Vestiaire.
  const brutLbc = (tx, titre, extra = {}) => ({ isSeller: false, txId: tx, title: titre, dateVente: '2026-11-10T10:00:00Z', price: 5000, prixListe: 5690, stepStatus: 'validation', stepLabel: 'Terminé', account: 'moi', ...extra });
  const autresDe = (lbc, vc = null) => A.achatsAutresPourRelier({ lbcAchats: lbc, vcAchats: vc, annulee: V.lbcAnnulee }).map((o) => ({ ...o, _brut: (lbc || []).find((x) => 'lbc:' + x.txId === o.transaction_id) || null }));
  const reg = (x) => G.registreDesAchats({ achats: [], hors: [], fiches: {}, periode: '2026-11', ...x });
  const c1 = reg({ autres: autresDe([brutLbc('1', 'Paire A')]) });
  const l1 = c1 && c1.lignes.find((l) => l.id === 'lbc:1');
  dit(!!l1 && l1.montant === 56.9 && l1.source === 'site' && l1.plateforme === 'Leboncoin' && c1.total === 56.9 && c1.complet, 'C1 · un achat Leboncoin : SA ligne, au total payé LU (56,90 €), registre complet', l1 && { m: l1.montant, s: l1.source, t: c1.total, c: c1.complet });
  const c2 = reg({ autres: autresDe([brutLbc('2', 'Paire B', { stepStatus: 'cancelled' })]) });
  dit(c2 && c2.n === 0, 'C2 · un achat Leboncoin annulé n\'entre pas', c2 && c2.n);
  const c3 = reg({ autres: autresDe([brutLbc('3', 'Paire C', { prixListe: null })]) });
  dit(c3 && c3.n === 1 && c3.lignes[0].montant === null && c3.sansMontant === 1 && !c3.complet, 'C3 · total pas lu : la ligne reste, « — », le registre dit « au moins »', c3 && { n: c3.n, m: c3.lignes[0] && c3.lignes[0].montant });
  const c3b = reg({ autres: autresDe([brutLbc('3', 'Paire C', { prixListe: null })]), fiches: { a: { numero: '12', buyFromId: 'lbc:3', buyPrice: '44' } } });
  dit(c3b && c3b.lignes[0] && c3b.lignes[0].montant === 44 && c3b.lignes[0].source === 'saisi' && c3b.lignes[0].num === '12', 'C3b · total pas lu mais SA saisie sur la fiche reliée (par SON clic) : 44 €, N° 12', c3b && c3b.lignes[0]);
  const c4 = reg({ autres: [], autresManque: ['Leboncoin'] });
  dit(c4 && c4.manque.includes('achats Leboncoin') && !c4.complet, 'C4 · Leboncoin pas lu : NOMMÉ, le total dit « au moins »', c4 && c4.manque);
  const c5 = reg({ autres: autresDe([brutLbc('5', 'Paire E')]), excluAutre: (p, v) => p === 'leboncoin' && v && v.account === 'moi' });
  dit(c5 && c5.n === 0 && c5.exclues === 1, 'C5 · compte Leboncoin écarté par SON choix : pas compté', c5 && { n: c5.n, ex: c5.exclues });
  const c6 = reg({ autres: autresDe(null, { V1: { nom: 'Paire F', date: '2026-11-12', etat: 'Livré' } }) });
  dit(c6 && c6.n === 1 && c6.lignes[0].plateforme === 'Vestiaire' && c6.lignes[0].montant === null && !c6.complet, 'C6 · un achat Vestiaire : SA ligne, prix jamais deviné (« — »)', c6 && c6.lignes[0]);
  // C7. §5 — 50 achats Vinted et 50 achats Leboncoin au MÊME titre : 100 lignes, chacune SON identité ; la fiche reliée à
  // « lbc:7 » ne prête son prix qu'à lbc:7.
  const vinted50 = Array.from({ length: 50 }, (_, i) => ({ transaction_id: 'v' + i, title: 'Nike Air Max 90 blanche 42', date: '2026-11-08T10:00:00Z', status: 'Commande finalisée', price: { amount: '40.00', currency_code: 'EUR' } }));
  const lbcA50 = Array.from({ length: 50 }, (_, i) => brutLbc(String(i), 'Nike Air Max 90 blanche 42', { prixListe: null }));
  const c7 = reg({ achats: vinted50, autres: autresDe(lbcA50), fiches: { f: { numero: '7', buyFromId: 'lbc:7', buyPrice: '33' } } });
  const avecPrix = c7 ? c7.lignes.filter((l) => l.plateforme === 'Leboncoin' && l.montant != null) : [];
  dit(c7 && c7.n === 100 && avecPrix.length === 1 && avecPrix[0].id === 'lbc:7', 'C7 · 50 + 50 au même titre : 100 lignes, le prix saisi ne va qu\'à SON achat', c7 && { n: c7.n, prix: avecPrix.map((l) => l.id) });

  // D. ventesFaites : sans date, nommée à SON site.
  const d1 = vf({ importees: [{ id: 'i3', plateforme: 'eBay', prix: '50', date: '' }], main: [{ id: 'm2', eur: 40, ts: 0 }] });
  dit(d1.sansDate === 0 && d1.nonComptees.some((x) => x.plateforme === 'eBay' && x.raison === 'vente pas datée') && d1.nonComptees.some((x) => x.plateforme === 'Ailleurs'), 'D1 · vente importée / vendue ailleurs sans date : nommée à son site, plus « Leboncoin sans date »', d1);
  const d2 = vf({ lbc: [{ ...lbcVente('L9', 1), dateVente: '' }] });
  dit(d2.sansDate === 1, 'D2 · une vente Leboncoin sans date reste comptée en « Leboncoin sans date »', d2.sansDate);

  // E. Le branchement (sources, commentaires retirés).
  const comp = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/ventesLibresDe\(\{ ventes, saleOv: [^\n]{0,80}, autres: ventesAutresLibres\(autresVentes\) \}\)/.test(comp), 'E1 · « Achetés, pas en ligne » reçoit les ventes des autres sites');
  dit(/autresVentes: \(lbcLu === undefined \|\| ebayCmd === undefined \|\| ventesVc === undefined\) \? undefined : \(lbcLu === null \|\| ebayCmd === null \|\| ventesVc === null\) \? null : vendus/.test(comp), 'E2 · …par LA règle de « vendu » (`vendus`), pas su si un site n\'est pas lu');
  dit(/lbcVentes && lbcVentes\.achats[\s\S]{0,200}isSeller !== false[\s\S]{0,4000}save\('vrm_achats_jours'/.test(comp) && /if \(lbcLu !== true\) return;/.test(comp), 'E3 · `vrm_achats_jours` compte les achats Leboncoin (et attend leur lecture)');
  const compta = sansCommentaires(lire('src/ecrans/Compta.jsx'));
  dit(/id=eq\.lbc_ventes&select=ventes:data->ventes/.test(compta) && /id=eq\.vc_achats&select=achats:data->achats/.test(compta) && !/vc_achats&select=data[&`]/.test(compta), 'E4 · le registre lit `lbc_ventes` et `vc_achats` PROJETÉS (jamais `select=data`)');
  dit(/autresAchats: pelAutresAchats,/.test(comp) && /const pelAutresAchats = useMemo\(\(\) => \{ if \(lbcLu !== true\) return null; try \{ return achatsAutresPourRelier\(/.test(comp), 'E6 · « Achetés, pas en ligne » juge aussi ses achats Leboncoin et Vestiaire LUS');
  dit(/autres: \(achats && achats\._autres && achats\._autres\.achats\) \|\| \[\], autresManque:/.test(compta), 'E5 · `registreAchatsDe` passe les achats des autres sites et leur manque');
  return { rouges, verts };
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const base = await lancer(null);
    if (base.rouges.length) { console.log('❌ base rouge :\n  ' + base.rouges.join('\n  ')); process.exit(1); }
    let pris = 0;
    for (const m of Object.keys(MUTATIONS)) {
      let r; try { r = await lancer(m); } catch (e) { console.log(`❌ mutation ${m} : ${e.message}`); continue; }
      const ok = r.rouges.length > 0; if (ok) pris++;
      console.log(`${ok ? '✅' : '❌'} mutation « ${m} » : ${r.rouges.length} rouge(s)${ok ? ' — ' + r.rouges[0].slice(0, 90) : ''}`);
    }
    console.log(`\n${pris}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
    process.exit(pris === Object.keys(MUTATIONS).length ? 0 : 1);
  }
  const r = await lancer(null);
  for (const v of r.verts) console.log('✅ ' + v);
  for (const x of r.rouges) console.log('❌ ' + x);
  console.log(`\n${r.rouges.length ? '❌' : '✅'} audit-tout-compter : ${r.verts.length} vert(s), ${r.rouges.length} rouge(s)`);
  process.exit(r.rouges.length ? 1 : 0);
})();
