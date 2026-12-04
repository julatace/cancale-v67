#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE STATUT D'UNE COMMANDE VESTIAIRE / LEBONCOIN (4 déc., ext. 5.545.0)
//  Capture de Julien (panneau sur vestiairecollective.com → « Commandes ») : une vente prise en charge par
//  Chronopost le 7 nov. et LIVRÉE le 18 nov. s'affichait « À expédier », sans prix ni photo.
//  On EXÉCUTE :
//    R  la règle pure api/_lib/statut-commande.js (`statutVenteVc`, `statutVenteLbc`) ;
//    C  le bloc <statut-commande-regle> de background.js est sa COPIE exacte (`--recopie` le réécrit) ;
//    P  le VRAI background.js (scripts/_fond-vm.cjs) : `carteListes` depuis un onglet Vestiaire puis Leboncoin,
//       la fausse base servant la VRAIE forme (vc_ventes : `montant: {valeur}`, photo https d'images.vestiairecollective.com ;
//       lignes `depart_*` lues en scalaires `meta->>`, filtre `in.(…)` appliqué) ;
//    B  le panneau (vrm-badge.js) : la vignette accepte les images Vestiaire / Leboncoin, les deux nouveaux statuts ont
//       leur libellé dans les 5 langues (vrm-ui.js) ;
//    A  l'app : `departProuve` dit « livré », `etatVenteVc` rend `livreeTransporteur` (5 langues).
//  `--racine dir` : un autre arbre (le code d'AVANT, §6.1) ; `--prouve` : chaque mutation doit rougir.
//  Aucune donnée réelle : identifiants, n° et titres inventés (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : null; };
const RACINE = arg('--racine') || path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');

if (process.argv.includes('--recopie')) {
  const { bloc, RE_BLOC } = require(path.join(RACINE, 'scripts', '_statut-commande-bloc.cjs'));
  let s = fs.readFileSync(BG, 'utf8');
  const b = bloc(RACINE);
  if (RE_BLOC.test(s)) s = s.replace(RE_BLOC, () => b);
  else { const k = s.indexOf('async function carteListesSite('); if (k < 0) throw new Error('carteListesSite introuvable'); s = s.slice(0, k) + b + '\n' + s.slice(k); }
  fs.writeFileSync(BG, s);
  console.log('bloc <statut-commande-regle> recopié dans background.js');
  process.exit(0);
}

if (process.argv.includes('--prouve')) {
  // Chaque mutation réaffaiblit UN correctif dans une copie de l'arbre ; l'audit doit y rougir.
  const MUT = [
    ['la preuve du transporteur ignorée (règle)', 'api/_lib/statut-commande.js', "if ((d && d.livre) || f.livreeLue) return 'livree';", "if (f.livreeLue) return 'livree';", true],
    ['« à expédier » avant la preuve (règle)', 'api/_lib/statut-commande.js', "  if (f.finalisee) return 'finalisee';", "  if (f.finalisee) return 'finalisee';\n  if (f.aExpedier) return 'a_expedier';", true],
    ['date limite passée dite « à expédier »', 'api/_lib/statut-commande.js', "return limiteDepasseeSc(f.limite, maintenant) ? 'a_verifier' : 'a_expedier';", "return 'a_expedier';", true],
    ['n° ambigu accepté', 'api/_lib/statut-commande.js', "if (miennes.length !== 1) return null;", "if (!miennes.length) return null;", true],
    ['panneau : l’ancien drapeau', 'vinted-sync-extension/background.js', "const etat = (x) => STATUT_COMMANDE.statutVenteVc(x, { departs: dVc.lignes, ambigus: dVc.ambigus, lectures: lectVc });", "const etat = (x) => (x.aExpedier === true || x.etat === 'ACTION_NEEDED' ? 'a_expedier' : x.etat === 'IN_PROGRESS' ? 'en_route' : x.etat === 'CANCELLED' ? 'annulee' : 'pas_su');", false],
    ['panneau : Leboncoin par l’étape seule', 'vinted-sync-extension/background.js', "const etat = (x) => STATUT_COMMANDE.statutVenteLbc(x, { departs: dLbc.lignes, ambigus: dLbc.ambigus });", "const etat = (x) => (x.stepStatus === 'cancelled' ? 'annulee' : x.stepStatus === 'done' ? 'finalisee' : x.stepStatus === 'validation' ? 'a_expedier' : 'pas_su');", false],
    ['panneau : prix {valeur} oublié', 'vinted-sync-extension/background.js', ': v.value != null ? v.value : v.valeur)', ': v.value)', false],
    ['panneau : vignette Vinted seule', 'vinted-sync-extension/vrm-badge.js', '(vinted\\.net|vestiairecollective\\.com|leboncoin\\.fr)', '(vinted\\.net)', false],
    ['panneau : « À vérifier » seul (deux mots)', 'vinted-sync-extension/vrm-ui.js', 'v_a_verifier: { fr: "À vérifier · date limite passée"', 'v_a_verifier: { fr: "À vérifier"', false],
    ['app : un autre mot pour « en route »', 'src/i18n/langues/fr/vcventes.js', '"commande.statut.en_route": "En route"', '"commande.statut.en_route": "En transit"', false],
    ['app : statut sans la preuve du transporteur', 'src/etatVenteVc.js', "preuve: d && d.at != null ? { at: d.at, livre: d.livre === true } : null", 'preuve: null', false],
    ['app : « À envoyer · date limite passée » gardé', 'src/etatVenteVc.js', "const cle = limiteDepasseeSc(v.limite, maintenant) ? 'aVerifierPassee' :", "const cle = limiteDepasseeSc(v.limite, maintenant) ? 'aExpedierPassee' :", false],
    ['liste native : « À expédier » gardé', 'src/natif/ecrans/Ventes.jsx', "envoyer: 'commande.statut.a_expedier'", "envoyer: 'vt.expedier'", false],
    ['liste native : pas de « à vérifier »', 'src/ventes/modeleVentes.js', "return r.aVerifier === true ? 'verifier' : 'envoyer';", "return 'envoyer';", false],
    ['app : « livré » pas exposé', 'api/_lib/depart-colis.js', "const livre = t.etat === 'livre' || t.etat === 'retire';\n  const livreAt", "const livre = false;\n  const livreAt", false],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres, recopier] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'statut-cmd-'));
    for (const d of ['api', 'src', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
    fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
    const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log('  ❌ mutation impossible (texte absent) : ' + nom); rouges++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    if (recopier) cp.spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-statut-commandes.cjs'), '--recopie', '--racine', tmp]);
    const r = cp.spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-statut-commandes.cjs'), '--racine', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    if (!rouge) rouges++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rouges ? `❌ ${rouges} mutation(s) qui ne rougissent pas` : `✅ ${MUT.length} mutations, toutes rouges`);
  process.exit(rouges ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — a levé', e && (e.stack || e.message)); } };
const J = 864e5, H = 3600000, T0 = Date.now();
const iso = (t) => new Date(t).toISOString();
const jour = (t) => iso(t).slice(0, 10);

// ── La forme RÉELLE d'une vente de `vc_ventes.ventes` (mesurée en lecture, valeurs inventées). ──
const MOI_VC = 'vcboutique7';
const venteVc = (id, o = {}) => Object.assign({
  productId: String(id), titre: 'Sac porté épaule toile monogramme', date: iso(T0 - 32 * J), premiereVue: iso(T0 - 32 * J), etat: 'IN_PROGRESS',
  sources: ['ventes', 'a-expedier'], aExpedier: true, aExpedierAt: iso(T0 - 32 * J), suivi: 'XW123456785TS', transporteur: 'Chronopost',
  limite: jour(T0 - 25 * J), etapesAt: iso(T0 - 11 * J), etapesVc: { sellerSale: 'done', sellerShipment: 'pending' }, statutVc: '',
  montant: { valeur: 203.23, devise: 'EUR' }, prixVente: { valeur: 239, devise: 'EUR' }, photo: `https://images.vestiairecollective.com/produit/${id}-1_2.jpg`, compte: MOI_VC,
}, o);
const departLigne = (suivi, o = {}) => Object.assign({ v: 1, sens: 'sortant', suivi, carrier: 'chronopost', etat: 'livre', etatAt: iso(T0 - 16 * J), priseAt: iso(T0 - 27 * J), arriveeAt: iso(T0 - 16 * J), fini: true, clos: true }, o);

(async () => {
  const R = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'statut-commande.js')).href);
  const DC = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'depart-colis.js')).href);
  console.log('R · la règle (api/_lib/statut-commande.js)');
  await essai('R', async () => {
    const dep = [departLigne('XW123456785TS')];
    dit(R.statutVenteVc(venteVc(71000001), { departs: dep }) === 'livree', 'R1 « à expédier » chez Vestiaire mais LIVRÉE d’après Chronopost (son n° exact) ⇒ « livree »');
    dit(R.statutVenteVc(venteVc(71000001), { departs: [departLigne('XW123456785TS', { etat: 'en_route', arriveeAt: null, clos: false })] }) === 'en_route', 'R2 prise en charge seulement ⇒ « en_route », jamais « à expédier »');
    dit(R.statutVenteVc(venteVc(71000002, { etat: 'CANCELLED', aExpedier: false, sources: ['ventes'], suivi: '' }), { departs: dep }) === 'annulee', 'R3 une AUTRE vente (autre id) annulée reste annulée — rien n’est fusionné par le titre');
    dit(R.statutVenteVc(venteVc(71000003, { suivi: '' }), { departs: dep }) === 'a_verifier', 'R4 date limite passée, aucune preuve ⇒ « a_verifier »');
    dit(R.statutVenteVc(venteVc(71000004, { suivi: '', limite: jour(T0 + 3 * J) }), { departs: dep }) === 'a_expedier', 'R5 date limite à venir, aucune preuve ⇒ « a_expedier »');
    dit(R.statutVenteVc(venteVc(71000005), { departs: dep, ambigus: new Set(['XW123456785TS']) }) === 'a_verifier', 'R6 n° porté par deux ventes ⇒ aucune preuve');
    dit(R.statutVenteVc(venteVc(71000006), { departs: [departLigne('XW123456785TS'), departLigne('XW123456785TS', { carrier: 'vinted' })] }) === 'a_verifier', 'R7 deux lignes pour le même n° ⇒ ambigu, aucune preuve');
    dit(R.statutVenteVc(venteVc(71000007), { departs: null }) === 'a_verifier', 'R8 lignes de départ pas lues (pas su) ⇒ jamais « livrée »');
    dit(R.statutVenteVc(venteVc(71000008), { departs: [departLigne('XW123456785TS', { priseAt: iso(T0 - 40 * J) })] }) === 'a_verifier', 'R9 prise en charge AVANT la vente ⇒ l’identité est contredite, aucune preuve');
    dit(R.statutVenteVc(venteVc(71000009, { aExpedier: false, sources: ['ventes'], etapesVc: { sellerShipment: 'done' } }), {}) === 'en_route', 'R10 plus « à expédier », frise lue « expédiée » ⇒ « en_route »');
    dit(R.statutVenteVc(venteVc(71000010, { aExpedier: false, etat: 'COMPLETED', sources: ['ventes'] }), {}) === 'finalisee', 'R11 « COMPLETED » ⇒ « finalisee »');
    const lbc = (o) => Object.assign({ txId: '88001', title: 'Baskets cuir', stepStatus: 'validation', account: 'lbc-account:lbc77', isSeller: true }, o);
    dit(R.statutVenteLbc(lbc({}), {}) === 'a_expedier', 'R12 Leboncoin « validation », rien d’autre ⇒ « a_expedier »');
    dit(R.statutVenteLbc(lbc({ parcelStatus: 'in_transit' }), {}) === 'en_route', 'R13 Leboncoin « validation » mais colis en transit ⇒ « en_route »');
    dit(R.statutVenteLbc(lbc({ parcelStatus: 'delivered' }), {}) === 'finalisee', 'R14 Leboncoin colis livré ⇒ terminée, jamais « à expédier »');
    dit(R.statutVenteLbc(lbc({ stepStatus: 'cancelled' }), {}) === 'annulee', 'R15 Leboncoin annulée ⇒ « annulee »');
  });

  console.log('C · la copie dans l’extension');
  await essai('C', async () => {
    const { bloc, RE_BLOC } = require(path.join(RACINE, 'scripts', '_statut-commande-bloc.cjs'));
    const s = fs.readFileSync(BG, 'utf8'), m = RE_BLOC.exec(s);
    dit(!!m && m[0] === bloc(RACINE), 'C1 le bloc <statut-commande-regle> de background.js est la copie exacte de la règle', !m ? 'absent' : 'différent : lancer --recopie');
  });

  console.log('P · le panneau (vrai background.js)');
  await essai('P', async () => {
    const { faireFond, projette } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
    const lignes = {
      vc_ventes: { ventes: {
        71000001: venteVc(71000001),
        71000002: venteVc(71000002, { titre: 'Cabas cuir grainé', etat: 'CANCELLED', aExpedier: false, sources: ['ventes'], suivi: '', date: iso(T0 - 16 * J), montant: { valeur: 190.48, devise: 'EUR' } }),
        71000003: venteVc(71000003, { suivi: 'XW987654321TS', titre: 'Pochette', limite: jour(T0 + 2 * J), date: iso(T0 - 2 * J), aExpedierAt: iso(T0 - 2 * J) }),
        71000004: venteVc(71000004, { suivi: '', titre: 'Ceinture', date: iso(T0 - 20 * J) }),
        71000099: venteVc(71000099, { compte: 'autrecompte', titre: 'Autre compte' }),
        71000010: venteVc(71000010, { titre: 'Mocassins', aExpedier: false, sources: ['ventes'], suivi: '', etapesVc: { sellerSale: 'done', sellerShipment: 'done' }, statutVc: 'deliveryInProgress' }),
        71000011: venteVc(71000011, { titre: 'Foulard', aExpedier: false, sources: ['ventes'], suivi: '', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' } }),
        71000012: venteVc(71000012, { titre: 'Lunettes', aExpedier: false, sources: ['ventes'], suivi: '', etapesVc: null }),
      }, lectures: { 'a-expedier': { at: iso(T0 - 32 * J) } } },
      'depart_chronopost_XW123456785TS': departLigne('XW123456785TS'),
      lbc_ventes: { ventes: {
        a: { txId: '88001', title: 'Baskets cuir', stepStatus: 'validation', parcelStatus: 'delivered', account: 'lbc-account:lbc77', isSeller: true, price: 80, dateVente: iso(T0 - 9 * J) },
        b: { txId: '88002', title: 'Veste', stepStatus: 'validation', account: 'lbc-account:lbc77', isSeller: true, price: 40, dateVente: iso(T0 - 1 * J) },
      } },
    };
    const f = faireFond({ src: BG, lignes, onglets: [{ id: 9, url: 'https://fr.vestiairecollective.com/', status: 'complete' }] });
    // Les lignes `depart_*` : la VRAIE forme de la lecture (filtre `meta->>suivi=in.(…)`, projection `meta->>`).
    const orig = f.ctx.fetch; f.departsLus = [];
    f.ctx.fetch = async (url, opts = {}) => {
      const u = decodeURIComponent(String(url));
      if ((opts.method || 'GET').toUpperCase() === 'GET' && /\/rest\/v1\/app_data\?id=like\.depart_\*/.test(u)) {
        f.departsLus.push(u);
        const ins = /[?&]meta->>suivi=in\.\(([^)]*)\)/.exec(u);
        if (!ins) throw new Error('lecture des départs sans filtre in.() : ' + u);
        const voulus = ins[1].split(',');
        const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1] || '';
        if (/(^|,)data(,|$)/.test(sel)) throw new Error('select=data sur les départs (§4.4)');
        const rows = Object.entries(f.lignes).filter(([k, d]) => /^depart_/.test(k) && voulus.includes(String(d.suivi))).map(([id, data]) => projette({ id, data }, sel.replace(/meta->>/g, 'data->>')));
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => rows, text: async () => JSON.stringify(rows), clone() { return this; } };
      }
      return orig(url, opts);
    };
    f.ctx.compteOngletCapte = async () => ({ id: MOI_VC });
    f.ctx.nomCompteCapte = async () => 'boutique';
    const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, { tab: { id: 9, url: 'https://fr.vestiairecollective.com/' } });
    if (arg('--listes')) { fs.writeFileSync(arg('--listes'), JSON.stringify(r)); console.log('listes écrites'); process.exit(0); }   // pour le banc de captures
    const l = r && r.ventes && Array.isArray(r.ventes.liste) ? r.ventes.liste : null;
    dit(!!l, 'P0 le panneau Vestiaire rend ses commandes', JSON.stringify(r).slice(0, 300));
    if (!l) return;
    const de = (id) => l.find((x) => x.tx === String(id)) || {};
    dit(de(71000001).etat === 'livree', 'P1 la commande LIVRÉE d’après Chronopost s’affiche « livree », plus « à expédier »', de(71000001).etat);
    dit(de(71000002).etat === 'annulee', 'P2 l’autre commande (autre id) reste « annulee » — jamais confondue', de(71000002).etat);
    dit(de(71000003).etat === 'a_expedier', 'P3 une commande à expédier, date à venir, n° sans ligne de départ ⇒ « a_expedier »', de(71000003).etat);
    dit(de(71000004).etat === 'a_verifier', 'P4 date limite passée sans preuve ⇒ « a_verifier », pas « à expédier »', de(71000004).etat);
    dit(!l.some((x) => x.tx === '71000099'), 'P5 la vente d’un autre compte n’est pas montrée');
    dit(de(71000001).prix === 239, 'P6 le prix vient de la ligne (`prixVente.valeur`), plus « — »', de(71000001).prix);
    dit(de(71000002).prix === 239, 'P7 l’annulée a aussi son prix lu', de(71000002).prix);
    dit(/^https:\/\/images\.vestiairecollective\.com\//.test(de(71000001).photo || ''), 'P8 la photo de la ligne est rendue', de(71000001).photo);
    // X · LE MÊME MOT dans l'app et dans le panneau, pour CHAQUE sortie de la règle (demandé le 4 déc. : « À envoyer ·
    //     date limite passée » dans l'app et « À vérifier » dans le panneau, c'est l'erreur que Julien reproche).
    {
      const VC = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'vestiaire-regle.js')).href);
      const EV = await import(pathToFileURL(path.join(RACINE, 'src', 'etatVenteVc.js')).href);
      const I18N = await import(pathToFileURL(path.join(RACINE, 'src', 'i18n', 'index.js')).href);
      const FR = await import(pathToFileURL(path.join(RACINE, 'src', 'i18n', 'langues', 'fr.js')).href);
      I18N.ajouterSourceApp(FR.default);
      const TX = await import(pathToFileURL(path.join(RACINE, 'src', 'etatVenteVcTexte.js')).href);
      const ui = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
      const badge = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
      const v6 = /const ETAT_V6 = (\{[^\n]*\});/.exec(badge);
      const ETAT_V6 = v6 ? new Function('return ' + v6[1])() : {};
      const motPanneau = (st, g) => { const k = ETAT_V6[st] && ETAT_V6[st][0]; const m = k && new RegExp('\\b' + k + ': \\{[^}]*\\b' + g + ': "([^"]*)"').exec(ui); return m ? m[1] : null; };
      const motApp = (st, g) => { try { const t = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', g, 'vcventes.js'), 'utf8'); const m = new RegExp('"commande\\.statut\\.' + st + '": "([^"]*)"').exec(t); return m ? m[1] : null; } catch (_) { return null; } };
      const diff = [];
      for (const st of R.STATUTS_COMMANDE) for (const g of ['fr', 'en', 'es', 'it', 'de']) { const a = motApp(st, g), p = motPanneau(st, g); if (!a || a !== p) diff.push(`${st}/${g} app=${a} panneau=${p}`); }
      dit(!diff.length, 'X1 chaque statut de la règle a LE MÊME mot dans l’app et dans le panneau, dans les 5 langues', diff.slice(0, 6).join(' | '));
      const deps = DC.departsParSuivi(Object.entries(lignes).filter(([k]) => /^depart_/.test(k)).map(([id, d]) => ({ id, suivi: d.suivi, carrier: d.carrier, etat: d.etat, priseAt: d.priseAt, arriveeAt: d.arriveeAt, etatAt: d.etatAt })));
      const ventesMoi = Object.fromEntries(Object.entries(lignes.vc_ventes.ventes).filter(([, v]) => v.compte === MOI_VC));
      const preuves = VC.departsVc({ ventes: ventesMoi, departs: deps, lectures: lignes.vc_ventes.lectures }, null, { toutes: true });
      const vus = new Set(), ecarts = [];
      for (const [id, v] of Object.entries(ventesMoi)) {
        const ev = EV.etatVenteVc(VC.venteVcFraiche(v, lignes.vc_ventes.lectures), { lectures: lignes.vc_ventes.lectures, depart: preuves.get(id) || null });
        const panneau = de(id).etat, motP = motPanneau(panneau, 'fr'), texte = TX.texteEtatVc(ev);
        vus.add(panneau);
        const autre = R.STATUTS_COMMANDE.filter((x) => x !== panneau).map((x) => motPanneau(x, 'fr')).find((m) => m && texte.includes(m));
        if (ev.statut !== panneau || !motP || !texte.startsWith(motP) || autre) ecarts.push((autre ? `(mot d’un autre statut : « ${autre} ») ` : '') + `${id}: app=${ev.statut} « ${texte} » panneau=${panneau} « ${motP} »`);
      }
      dit(!ecarts.length, 'X2 pour chaque commande, l’app et le panneau rendent le même statut et la ligne de l’app commence par le mot du panneau', ecarts.join(' | '));
      // X4 · la liste Ventes NATIVE (src/natif/ecrans/Ventes.jsx, l'écran que Julien voit) écrit les MÊMES mots (`commande.statut.*`).
      const vj = fs.readFileSync(path.join(RACINE, 'src', 'natif', 'ecrans', 'Ventes.jsx'), 'utf8');
      const ms = /const MOT_STATUT = (\{[^\n]*\});/.exec(vj);
      const MOT = ms ? new Function('return ' + ms[1])() : {};
      const NATIF = { envoyer: 'a_expedier', verifier: 'a_verifier', route: 'en_route', livree: 'livree', terminee: 'finalisee' };
      const fauxN = Object.entries(NATIF).filter(([n, st]) => MOT[n] !== 'commande.statut.' + st).map(([n, st]) => `${n}=${MOT[n]} (attendu commande.statut.${st})`);
      dit(!fauxN.length, 'X4 la liste Ventes native dit les mots de la règle (« À envoyer », « À vérifier · date limite passée », « En route », « Livrée », « Terminée »)', fauxN.join(' | '));
      // X5 · une rangée « à envoyer » Vestiaire dont la date limite est passée sans preuve dit « à vérifier » (modèle exécuté),
      //      et l'écran pose ce fait par LA règle du panneau (`limiteDepasseeSc`).
      const MV = await import(pathToFileURL(path.join(RACINE, 'src', 'ventes', 'modeleVentes.js')).href);
      const rv = MV.rangeeEnvoyer({ cle: 'vc:1', site: 'vestiaire', autreSite: true, aVerifier: true, titre: 'x' });
      const re = MV.rangeeEnvoyer({ cle: 'vc:2', site: 'vestiaire', autreSite: true, titre: 'x' });
      const compta = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
      dit(MV.statutRangee(rv) === 'verifier' && MV.statutRangee(re) === 'envoyer' && /aVerifier: e\.__autre === 'vc' && limiteDepasseeSc\(v\.limite/.test(compta), 'X5 rangée Vestiaire, date passée sans preuve ⇒ « verifier » ; sinon « envoyer » ; le fait vient de `limiteDepasseeSc`', MV.statutRangee(rv) + '/' + MV.statutRangee(re));
      const manque = R.STATUTS_COMMANDE.filter((st) => !vus.has(st));
      dit(!manque.length, 'X3 les commandes du banc couvrent TOUTES les sorties de la règle', manque.join(','));
    }
    dit(f.departsLus.length >= 1 && f.departsLus.every((u) => /select=suivi:meta->>suivi,priseAt:meta->>priseAt,etat:meta->>etat/.test(u)), 'P9 les départs sont lus en scalaires (`meta->>`), jamais `select=data`');
    // Leboncoin
    f.ctx.compteOngletCapte = async () => ({ id: 'lbc-account:lbc77' });
    const r2 = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, { tab: { id: 9, url: 'https://www.leboncoin.fr/compte/part/mes-transactions' } });
    const l2 = r2 && r2.ventes && Array.isArray(r2.ventes.liste) ? r2.ventes.liste : [];
    const de2 = (tx) => l2.find((x) => x.tx === tx) || {};
    dit(de2('88001').etat === 'finalisee', 'P10 Leboncoin : « validation » mais colis livré ⇒ « finalisee », plus « à expédier »', de2('88001').etat);
    dit(de2('88002').etat === 'a_expedier', 'P11 Leboncoin : « validation » seule ⇒ « a_expedier »', de2('88002').etat);
  });

  console.log('B · l’affichage du panneau (vrm-badge.js, vrm-ui.js)');
  await essai('B', async () => {
    const badge = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
    const m = /const vignette = (\(u\) => [^\n]*);/.exec(badge);
    const esc = (s) => String(s);
    const vignette = m ? new Function('esc', 'return ' + m[1])(esc) : null;
    dit(!!vignette && /<img/.test(vignette('https://images.vestiairecollective.com/produit/71000001-1_2.jpg')), 'B1 la vignette montre une image Vestiaire');
    dit(!!vignette && /<img/.test(vignette('https://img.leboncoin.fr/api/v1/lbcpb1/images/aa/bb/cc.jpg?rule=ad-image')), 'B2 la vignette montre une image Leboncoin');
    dit(!!vignette && !/<img/.test(vignette('https://exemple.test/a.jpg')) && !/<img/.test(vignette('http://images.vestiairecollective.com/a.jpg')), 'B3 une autre adresse (ou http) n’est jamais chargée');
    const ui = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
    for (const k of ['v_livree', 'v_a_verifier']) {
      const l = new RegExp('\\b' + k + ': \\{([^}]*)\\}').exec(ui);
      dit(!!l && ['fr', 'en', 'es', 'it', 'de'].every((g) => new RegExp('\\b' + g + ': "[^"]+"').test(l[1])), `B4 « ${k} » est traduit en 5 langues`);
    }
    dit(/livree: \['v_livree'/.test(badge) && /a_verifier: \['v_a_verifier', 'ambre'\]/.test(badge), 'B5 les deux statuts ont leur étiquette dans la liste des commandes');
  });

  console.log('A · l’app');
  await essai('A', async () => {
    const departs = DC.departsParSuivi([{ id: 'depart_chronopost_XW123456785TS', suivi: 'XW123456785TS', carrier: 'chronopost', etat: 'livre', priseAt: iso(T0 - 27 * J), arriveeAt: iso(T0 - 16 * J), etatAt: iso(T0 - 16 * J) }]);
    const p = DC.departProuve('XW123456785TS', departs, {});
    dit(!!p && p.livre === true && /livré/.test(p.phraseLivre || ''), 'A1 `departProuve` dit « livré » (même ligne)', JSON.stringify(p));
    const EV = await import(pathToFileURL(path.join(RACINE, 'src', 'etatVenteVc.js')).href);
    const ev = EV.etatVenteVc(venteVc(71000001), { depart: p });
    dit(ev.cle === 'livreeTransporteur' && EV.RANG_ETAT_VC[ev.cle] === 2, 'A2 `etatVenteVc` rend « livreeTransporteur » (rang « Livrée ») quand le transporteur l’a livrée', JSON.stringify(ev));
    for (const g of ['fr', 'en', 'es', 'it', 'de']) {
      const t = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', g, 'vcventes.js'), 'utf8');
      dit(/"vcventes\.etat\.livreeTransporteur": "[^"]*\{phrase\}/.test(t) && /"vcventes\.etat\.livreeTransporteurSans": "[^"]+"/.test(t), `A3 libellé « livrée » en ${g}`);
    }
  });

  console.log(ko ? `❌ ${ko} contrôle(s) rouge(s), ${ok} verts` : `✅ statut des commandes : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ l’audit a levé : ' + (e && (e.stack || e.message))); process.exit(1); });
