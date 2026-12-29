#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « VENTE ANNULÉE SUR VINTED ? », L'E-MAIL D'ANNULATION NON RELIÉ, « PEUT-ÊTRE FAUX » (17 déc., lot-annule) — EXÉCUTÉ.
//  docs/passation/2026-12-17-lot-annule.md
//  node scripts/audit-lot-annule.cjs [--prouve : chaque mutation doit rougir]
// ════════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : un LOT vendu sur un compte, annulé par l'acheteur ; l'e-mail ne nomme qu'UN article, la liste des ventes
// du compte n'est plus relue ⇒ « ça me propose de faire le colis du coup et ça compte dans le CA ». Sa décision : « si on sait,
// on enlève du chiffre d'affaires, mais sinon on ne touche pas forcément le chiffre d'affaires », avec un avertissement.
// Valeurs INVENTÉES (le dépôt est public).
//   D  SA décision (src/venteAnnuleeLui.js) : toute la transaction du lot sort d'« à envoyer » (bordereaux) et du vendu
//      (`ventesFaites`, la copie serveur de la règle de l'app) ; défaite ⇒ tout revient tel quel ; un autre compte ⇒ rien ;
//      relue « Commande finalisée » APRÈS ⇒ la lecture gagne ; relue « Commande annulée » ⇒ redondante, sans dommage.
//   S  La suggestion (src/annulationNonReliee.js) : le lot (articles pas lus) est SUGGÉRÉ, jamais retiré ; marque différente,
//      aucun mot de modèle commun, autre taille, vente après l'e-mail, autre compte ⇒ pas suggéré.
//   I  50 articles identiques : aucun n'est relié à l'e-mail (tous « plusieurs »), une décision n'en touche qu'UN (identité).
//   V  « Peut-être faux » : présent tant que l'e-mail n'est pas réglé, le CHIFFRE NE CHANGE PAS ; liste relue après l'e-mail
//      (« Commande annulée ») ⇒ réglé ; sa décision ⇒ réglé ; une demande d'annulation compte aussi.
//   P  « Ventes pas relues depuis N j » : plus de 3 jours seulement, lecture inconnue ou compte écarté ⇒ rien.
//   A  Le câblage : l'app (clé synchronisée, commandes, ventes par e-mail, confirmation avant d'écrire, geste dans la feuille
//      « ⋯ », avertissement sous le chiffre), le widget et les rappels serveur lisent la MÊME règle (le même fichier).
'use strict';
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');

const VL = 'src/venteAnnuleeLui.js', AN = 'src/annulationNonReliee.js';
const MUTATIONS = {
  'decision-par-titre': [[VL, '  const d = index.get(str(tx));\n', '  const d = index.get(str(tx)) || [...index.values()][0];\n']],
  'autre-compte-accepte': [[VL, "  if (d.uid && str(uid) && d.uid !== str(uid)) return null;", '']],
  'defaire-sans-retour': [[VL, '      if (d) return o;\n      change = true;', '      return o;\n      change = true;']],
  'liste-fraiche-ignoree': [[VL, '    if (cap != null && cap > d.at && AVANCEE.test(s)) return o;\n', '']],
  'marque-ignoree': [[AN, '  if (ma && mt && !memeMarque(ma, mt)) return false;\n', '']],
  'sans-mot-commun': [[AN, '  return [...motsA].some((w) => motsT.has(w));', '  return true;']],
  'apres-email-accepte': [[AN, '  if (ts == null || ts > email.at || email.at - ts > JOURS_SUGGESTION * 864e5) return { ok: false };', '  if (ts == null) return { ok: false };']],
  'relu-ignore': [[AN, '  if (email.uid) return Number.isFinite(lu(email.uid)) && lu(email.uid) > email.at;', '  if (email.uid) return false;']],
  'vieilles-sans-seuil': [[AN, '    if (maintenant - lu <= jours * 864e5) continue;\n', '']],
  'app-sans-decision': [['src/App.jsx', '  if (uidVentes) l = appliquerDecisions(l, decisionsLui(), uidVentes, cap);', '']],
  'app-sans-confirmation': [['src/App.jsx', "  const ok = await askConfirm({ title: tr('lan.conf.titre'), desc: tr('lan.conf.desc'), ok: tr('lan.conf.ok') });\n  if (ok !== true) return false;\n", "  const ok = true;\n"]],
  'widget-sans-decision': [['api/widget.js', '.map(String).filter((t) => !ventesMasquees.has(t) && pasAnnuleeLui(t));', '.map(String).filter((t) => !ventesMasquees.has(t));']],
  'rappels-sans-decision': [['api/ship-reminders.js', "  for (const t of decisionsLui.keys()) if (annuleeParDecision(decisionsLui, t)) masquees.add(String(t));\n", '']],
  'feuille-sans-geste': [['src/natif/ecrans/Ventes.jsx', "    !route && G.annulee ? { cle: 'annulee', icone: 'close', titre: tr('lan.geste'), onClick: G.annulee } : null,\n", '']],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 400)); } };
const charge = async (p) => { try { return await import('file://' + path.join(R, p)); } catch (e) { dit(false, 'chargement de ' + p, String((e && e.message) || e).slice(0, 200)); return {}; } };
const lire = (p) => { try { return sansCommentaires(fs.readFileSync(path.join(R, p), 'utf8')); } catch (_) { return ''; } };

// ── La forme, valeurs inventées ─────────────────────────────────────────────
const UID = '40000001', UID2 = '40000002';
const J = 864e5, MAINT = Date.parse('2026-12-17T15:00:00Z');
const VENTE_LE = Date.parse('2026-12-14T10:00:00Z'), EMAIL_LE = Date.parse('2026-12-17T10:18:00Z');
const TX_LOT = '9200000001', TX_AUTRE = '9200000002';
const A_ENVOYER = { status: 'Bordereau d’envoi disponible', transaction_user_status: 'needs_action' };
const cmd = (tx, titre, prix, extra = {}) => ({ transaction_id: Number(tx), title: titre, price: { amount: String(prix), currency_code: 'EUR' }, date: new Date(VENTE_LE).toISOString(), ...A_ENVOYER, ...extra });
// Le lot : UNE transaction, trois articles (Vinted vend un lot en une commande).
const LOT = cmd(TX_LOT, '3 Lot 3 articles', 150, { items: [{ title: 'Baskets Banc Waffle blanc taille 42,5' }, { title: 'Baskets Banc Trail gris taille 42' }, { title: 'Sweat Banc bleu M' }] });
const AUTRE = cmd(TX_AUTRE, 'Adidas Samba noir taille 40', 60);
const LIGNE_EMAIL = (o = {}) => ({ id: 'email_inconnu_banc1', raison: 'connu, sans action · annulation : aucune-vente', famille: 'annulation', subject: 'Commande mise à jour pour Baskets Banc Waffle blanc taille 42,5', to: 'banc.vendeur+1@exemple.invalid', at: new Date(EMAIL_LE).toISOString(), ...o });
const ADRESSES = { [UID]: 'banc.vendeur+1@exemple.invalid', [UID2]: 'banc.autre@exemple.invalid' };
const marqueDe = (t) => (/\bnike\b/i.test(t) ? 'Nike' : /\badidas\b/i.test(t) ? 'Adidas' : /\bbanc\b/i.test(t) ? 'Banc' : '');

(async () => {
  const L = await charge(VL);
  const N = await charge(AN);
  const W = await charge('api/widget.js');
  const VR = await charge('api/_lib/ventes-regle.js');
  if (!L.appliquerDecisions || !N.suggestionsAnnulation || !W.aExpedier || !VR.ventesFaites) { dit(false, 'les règles se chargent'); return fin(); }
  const totalVendu = (liste) => { const r = VR.ventesFaites({ vinted: liste }); return (r.lignes || []).reduce((s, l) => s + (Number(l.eur) || 0), 0); };
  const txVendus = (liste) => new Set((VR.ventesFaites({ vinted: liste }).lignes || []).map((l) => String(l.tx)));

  // ── D : SA décision ─────────────────────────────────────────────────────
  await essaie('D', () => {
    const liste = [LOT, AUTRE];
    dit(W.aExpedier(LOT) && W.aExpedier(AUTRE), 'D0 avant : le lot et l’autre vente sont à envoyer');
    const avant = totalVendu(liste);
    dit(avant === 210 && txVendus(liste).has(TX_LOT), 'D0 avant : le vendu compte le lot (210 €)', String(avant));
    const v = L.poserDecision({}, { tx: TX_LOT, uid: UID, titre: LOT.title, maintenant: MAINT });
    const idx = L.indexDecisions(v);
    const apres = L.appliquerDecisions(liste, idx, UID, new Date(VENTE_LE + J).toISOString());
    const lot = apres.find((o) => String(o.transaction_id) === TX_LOT), autre = apres.find((o) => String(o.transaction_id) === TX_AUTRE);
    dit(!W.aExpedier(lot), 'D1 décidée : la transaction du lot n’est plus à envoyer (ni bordereau à imprimer)', JSON.stringify(lot && lot.status));
    dit(W.aExpedier(autre) && autre === AUTRE, 'D2 l’autre vente ne bouge pas (même objet)');
    dit(VR.classifyOrderStatus(lot.status) === 'cancelled' && !txVendus(apres).has(TX_LOT) && totalVendu(apres) === 60, 'D3 le vendu ne compte plus le lot (60 €)', String(totalVendu(apres)));
    dit(Array.isArray(lot.items) && lot.items.length === 3, 'D4 la transaction ENTIÈRE part, ses trois articles avec elle');
    const defait = L.appliquerDecisions(apres, L.indexDecisions(L.retirerDecision(v, TX_LOT)), UID, new Date(VENTE_LE + J).toISOString());
    const lot2 = defait.find((o) => String(o.transaction_id) === TX_LOT);
    dit(W.aExpedier(lot2) && lot2.status === LOT.status && lot2.transaction_user_status === LOT.transaction_user_status && !('annulee_par_toi' in lot2), 'D5 « Elle n’est pas annulée » : la vente revient telle qu’elle était lue', JSON.stringify(lot2));
    dit(totalVendu(defait) === 210, 'D6 défaite : le vendu revient à 210 €', String(totalVendu(defait)));
    const autreCompte = L.appliquerDecisions(liste, idx, UID2, null);
    dit(autreCompte === liste, 'D7 la même transaction lue sur un AUTRE compte : rien (identité douteuse)');
    const reluFinalisee = L.appliquerDecisions([{ ...LOT, status: 'Commande finalisée', transaction_user_status: 'completed' }], idx, UID, new Date(MAINT + J).toISOString());
    dit(reluFinalisee[0].status === 'Commande finalisée', 'D8 relue APRÈS sa décision et finalisée : la lecture la plus fraîche gagne');
    const reluAnnulee = [{ ...LOT, status: 'Commande annulée', transaction_user_status: 'failed' }];
    dit(L.appliquerDecisions(reluAnnulee, idx, UID, new Date(MAINT + J).toISOString()) === reluAnnulee, 'D9 relue « Commande annulée » : sa décision est redondante, rien ne change');
    dit(L.poserDecision({}, { tx: 'Baskets Banc', uid: UID }) && Object.keys(L.poserDecision({}, { tx: 'Baskets Banc', uid: UID })).length === 0, 'D10 un n° illisible (un titre) : rien n’est rangé');
  });

  // ── S : la suggestion ───────────────────────────────────────────────────
  const emails = N.lireAnnulEmails([LIGNE_EMAIL()], { adresses: ADRESSES, maintenant: MAINT });
  await essaie('S', () => {
    dit(Array.isArray(emails) && emails.length === 1 && emails[0].uid === UID && /Waffle/.test(emails[0].article), 'S0 l’e-mail non relié est lu (compte par l’adresse, article du sujet)', JSON.stringify(emails));
    dit(N.lireAnnulEmails(null) === null, 'S0b lecture ratée ⇒ null (pas su), jamais []');
    dit(N.lireAnnulEmails([LIGNE_EMAIL({ raison: 'connu, sans action · annulation : reliee' })], { maintenant: MAINT }).length === 0, 'S0c une autre raison ne fait rien entrer');
    const f = (o) => ({ tx: String(o.transaction_id), uid: o.uid || UID, titre: o.title, ts: o.ts || VENTE_LE });
    const ventes = [
      { ...f(LOT), titre: '3 Lot 3 articles' },                                                   // lot, articles pas lus
      f({ transaction_id: 1, title: 'Adidas Samba blanc taille 42,5' }),                          // autre marque
      f({ transaction_id: 2, title: 'Baskets Banc Trail gris taille 42,5' }),                     // aucun mot de modèle commun
      f({ transaction_id: 3, title: 'Baskets Banc Waffle blanc taille 38' }),                     // autre taille
      f({ transaction_id: 4, title: 'Baskets Banc Waffle blanc taille 42,5', ts: EMAIL_LE + J }), // vendue APRÈS l'e-mail
      f({ transaction_id: 5, title: 'Baskets Banc Waffle blanc taille 42,5', uid: UID2 }),        // autre compte
    ];
    const s = N.suggestionsAnnulation({ emails, ventes, lectures: { [UID]: VENTE_LE - 20 * J }, comptes: [UID], marqueDe });
    dit(s.has(TX_LOT) && s.get(TX_LOT)[0].lotNonLu === true, 'S1 le lot (articles pas lus) est SUGGÉRÉ, et dit « lot pas lu »', JSON.stringify([...s.keys()]));
    for (const [n, quoi] of [['1', 'une marque différente'], ['2', 'aucun mot de modèle commun'], ['3', 'une autre taille'], ['4', 'une vente après l’e-mail'], ['5', 'un autre compte']]) dit(!s.has(n), 'S2 pas suggéré : ' + quoi);
    const lotLu = [{ ...f(LOT), titre: '3 Lot 3 articles', articles: LOT.items.map((x) => x.title) }];
    dit(N.suggestionsAnnulation({ emails, ventes: lotLu, lectures: {}, comptes: [UID], marqueDe }).has(TX_LOT), 'S3 lot aux articles lus : suggéré par SON article nommé');
    const lotSans = [{ ...f(LOT), titre: '2 Lot 2 articles', articles: ['Adidas Samba noir 40', 'Sweat Banc bleu M'] }];
    dit(!N.suggestionsAnnulation({ emails, ventes: lotSans, lectures: {}, comptes: [UID], marqueDe }).has(TX_LOT), 'S4 lot dont aucun article ne va : pas suggéré');
    // JAMAIS retiré : une suggestion seule ne change aucune commande (sans SA décision, rien).
    const liste = [LOT];
    dit(L.appliquerDecisions(liste, L.indexDecisions({}), UID, null) === liste && W.aExpedier(LOT), 'S5 suggéré mais pas décidé : la vente reste à envoyer, rien n’est retiré seul');
  });

  // ── I : 50 articles identiques ──────────────────────────────────────────
  await essaie('I', () => {
    const cinquante = Array.from({ length: 50 }, (_, i) => ({ tx: String(9300000000 + i), uid: UID, titre: 'Baskets Banc Waffle blanc taille 42,5', ts: VENTE_LE }));
    const s = N.suggestionsAnnulation({ emails, ventes: cinquante, lectures: {}, comptes: [UID], marqueDe });
    dit(s.size === 50 && [...s.values()].every((l) => l.every((x) => x.plusieurs === true)), 'I1 50 identiques : aucune n’est « la sienne », toutes marquées « plusieurs » (à vérifier)', String(s.size));
    const cmds = cinquante.map((v) => cmd(v.tx, v.titre, 50));
    const apres = L.appliquerDecisions(cmds, L.indexDecisions(L.poserDecision({}, { tx: cinquante[17].tx, uid: UID, maintenant: MAINT })), UID, null);
    const touchees = apres.filter((o, i) => o !== cmds[i]).map((o) => String(o.transaction_id));
    dit(touchees.length === 1 && touchees[0] === cinquante[17].tx, 'I2 SA décision sur une des 50 n’en touche qu’UNE (par son n° de transaction)', touchees.join(','));
    const av = N.avertissementAnnulation({ emails, ventes: cinquante, lectures: {}, comptes: [UID], marqueDe });
    dit(av.n === 1, 'I3 50 candidates, UN e-mail : « Peut-être faux » dit 1, pas 50', String(av.n));
  });

  // ── V : « Peut-être faux » ──────────────────────────────────────────────
  await essaie('V', () => {
    const liste = [LOT, AUTRE];
    const ventes = liste.map((o) => ({ tx: String(o.transaction_id), uid: UID, titre: o.title, ts: VENTE_LE }));
    const avant = totalVendu(liste);
    const av = N.avertissementAnnulation({ emails, ventes, lectures: { [UID]: VENTE_LE - 20 * J }, comptes: [UID], marqueDe });
    dit(av && av.n === 1 && av.annulees === 1 && av.emails[0].candidats.some((c) => c.tx === TX_LOT), 'V1 un e-mail non relié avec une vente plausible ⇒ « Peut-être faux : 1 vente annulée non reliée »', JSON.stringify(av));
    dit(!!N.avertissementPour(av, { mois: '2026-12' }) && !N.avertissementPour(av, { mois: '2026-11' }), 'V2 la période touchée seulement (le mois de la vente)');
    dit(!!N.avertissementPour(av, { mois: '2026' }), 'V2b la vue Année aussi');
    dit(!!N.avertissementPour(av, { debut: MAINT - 7 * J }), 'V2c le vendu de la semaine aussi');
    dit(totalVendu(liste) === avant && avant === 210, 'V3 le CHIFFRE NE CHANGE PAS (210 €)');
    // La liste relue APRÈS l'e-mail dit « Commande annulée » : la vente sort par les règles d'avant, l'avertissement aussi.
    const relue = [{ ...LOT, status: 'Commande annulée', transaction_user_status: 'failed' }, AUTRE];
    const av2 = N.avertissementAnnulation({ emails, ventes: relue.filter((o) => VR.classifyOrderStatus(o.status) !== 'cancelled').map((o) => ({ tx: String(o.transaction_id), uid: UID, titre: o.title, ts: VENTE_LE })), lectures: { [UID]: EMAIL_LE + 3600e3 }, comptes: [UID], marqueDe });
    dit(av2 && av2.n === 0, 'V4 relue « Commande annulée » après l’e-mail : plus d’avertissement', JSON.stringify(av2));
    dit(!W.aExpedier(relue[0]) && totalVendu(relue) === 60, 'V5 relue : hors « à envoyer » et hors vendu, sans aucun geste');
    const s2 = N.suggestionsAnnulation({ emails, ventes, lectures: { [UID]: EMAIL_LE + 3600e3 }, comptes: [UID], marqueDe });
    dit(s2.size === 0, 'V6 relue après l’e-mail : plus d’indice sur la rangée');
    const dec = L.indexDecisions(L.poserDecision({}, { tx: TX_LOT, uid: UID, maintenant: MAINT }));
    dit(N.avertissementAnnulation({ emails, ventes, lectures: {}, comptes: [UID], decidees: dec, marqueDe }).n === 0, 'V7 SA décision sur la vente plausible : l’avertissement se ferme');
    const dem = N.lireAnnulEmails([{ id: 'email_inconnu_banc2', raison: 'connu, notifié', famille: N.FAMILLE_DEMANDE, subject: 'banc_acheteur souhaite annuler son achat', to: ADRESSES[UID], at: new Date(EMAIL_LE).toISOString() }], { adresses: ADRESSES, maintenant: MAINT });
    const av3 = N.avertissementAnnulation({ emails: dem, ventes, lectures: { [UID]: VENTE_LE }, comptes: [UID], marqueDe });
    dit(av3.n === 1 && av3.demandes === 1, 'V8 une demande d’annulation en attente ⇒ « Peut-être faux : 1 annulation demandée »', JSON.stringify(av3));
    const sansCand = N.avertissementAnnulation({ emails, ventes: [], lectures: {}, comptes: [UID], marqueDe });
    dit(sansCand.n === 0, 'V9 aucune vente comptée qu’il pourrait fausser : rien');
  });

  // ── P : ventes pas relues ───────────────────────────────────────────────
  await essaie('P', () => {
    const comptes = [{ vinted_user_id: UID, login: 'banc_a' }, { vinted_user_id: UID2, login: 'banc_b' }, { vinted_user_id: '40000003', login: 'banc_c' }];
    const l = N.ventesVieilles({ comptes, lectures: { [UID]: MAINT - 26 * J, [UID2]: MAINT - 2 * J }, maintenant: MAINT });
    dit(l.length === 1 && l[0].uid === UID && l[0].jours === 26, 'P1 lu il y a 26 j : dit ; 2 j : rien ; jamais lu : rien (pas su)', JSON.stringify(l));
    dit(N.ventesVieilles({ comptes, lectures: { [UID]: MAINT - 26 * J }, ecarte: (u) => u === UID, maintenant: MAINT }).length === 0, 'P2 un compte écarté par son choix : rien');
  });

  // ── A : le câblage ──────────────────────────────────────────────────────
  await essaie('A', () => {
    const app = lire('src/App.jsx');
    dit(/const SYNC_KEYS\s*=\s*\[[^\]]*CLE_ANNULEES_LUI/.test(app), 'A1 la décision est synchronisée (SYNC_KEYS)');
    dit(app.includes('if (uidVentes) l = appliquerDecisions(l, decisionsLui(), uidVentes, cap);'), 'A2 l’app la pose là où elle bâtit les commandes (payloadStatutFr)');
    dit(/annuleeParDecision\(decisionsLui\(\), m && m\.tx, m && m\.uid\)/.test(app), 'A3 une vente connue PAR E-MAIL seulement sort aussi');
    const f = (app.match(/async function annulerVenteLui[\s\S]*?\n\}/) || [''])[0];
    dit(f.indexOf('askConfirm') > -1 && f.indexOf('askConfirm') < f.indexOf('poserDecision'), 'A4 rien n’est rangé avant SA confirmation');
    dit((app.match(/poserDecision\(/g) || []).length === 1, 'A5 un seul endroit écrit la décision (son geste)');
    dit(/useAnnulationsProprietaire\(\{/.test(app) && /publierAnnulations\(/.test(app), 'A6 un propriétaire publie suggestions, avertissement, comptes pas relus');
    const cpt = lire('src/ecrans/Comptabilite.jsx');
    dit(/annulee: e\.txn \? \(\) => annulerVente\(\{ tx: String\(e\.txn\)/.test(cpt), 'A7 la rangée à envoyer porte le geste, par SON n° de transaction');
    const v = lire('src/natif/ecrans/Ventes.jsx');
    dit(/\{ cle: 'annulee', icone: 'close', titre: tr\('lan\.geste'\), onClick: (?:puis\()?G\.annulee\)? \}/.test(v) && /data-lan-indice=/.test(v), 'A8 « ⋯ » porte « Vente annulée sur Vinted ? », la rangée sa ligne d’indice');
    dit(/<AvertAnnulation /.test(lire('src/natif/ecrans/Aujourdhui.jsx')) && /<AvertAnnulation /.test(lire('src/natif/ecrans/ArgentV4.jsx')), 'A9 « Peut-être faux » sous le vendu d’Aujourd’hui et le chiffre d’Argent');
    dit(/<NoteVentesVieilles /.test(lire('src/aDistance/EcranADistance.jsx')) && /<NoteVentesVieilles /.test(lire('src/natif/ecrans/ArgentV4.jsx')), 'A10 « Ventes … pas relues » dans Mes comptes et Argent');
    const w = lire('api/widget.js');
    dit(/from '\.\.\/src\/venteAnnuleeLui\.js'/.test(w) && /MAIN_WIDGET = \[[^\]]*CLE_ANNULEES_LUI/.test(w) && /const txsVinted = [^\n]*pasAnnuleeLui\(t\)/.test(w) && w.includes('for (const t of venteEmail.txs) if (pasAnnuleeLui(t))'), 'A11 le widget lit la MÊME règle (le même fichier) et sa clé');
    const sr = lire('api/ship-reminders.js');
    dit(/from '\.\.\/src\/venteAnnuleeLui\.js'/.test(sr) && sr.includes('masquees.add(String(t))') && /appliquerDecisions\(c\.orders, idx, u, c\.cap\)/.test(sr), 'A12 les rappels et le bilan serveur aussi');
  });
  fin();
})();
function fin() { console.log(`\n${ko ? '❌' : '✅'} audit-lot-annule : ${ok} verts, ${ko} rouge(s)`); process.exitCode = ko ? 1 : 0; }
