// ════════════════════════════════════════════════════════════════════════════
//  LA RÈGLE DES OFFRES (26 déc., Julien : « comment on applique la règle prix plancher, offre acceptée… dans l'extension ») — EXÉCUTÉE
//  Le vrai background.js, la vraie décision du serveur (api/_lib/plan-regle.js). Les blocs <regle-offres> et <regle-offres-reglage> sont LES
//  MÊMES dans src/ et background.js (`--recopie` les refait). `--mutation` réaffaiblit la règle et exige le rouge.
//  La porte : à 9,99 €, ni palier ni IA, même réglage déjà allumé en base, message envoyé sans passer par la page, ou serveur muet.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { pathToFileURL } = require('url');
const { fondOffres, conversation, messageOffre, ecrit, UID } = require('./_page-offres-fond.cjs');
const RACINE = path.join(__dirname, '..'), BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BLOCS = [['regle-offres-reglage', 'src/regleOffresReglage.js'], ['regle-offres-mots', 'src/ia/consignesOffres.js'], ['regle-offres', 'src/regleOffres.js']];
const bloc = (t, n) => { const a = t.indexOf(`// <${n}>\n`), b = t.indexOf(`// </${n}>`, a); return a < 0 || b < 0 ? null : t.slice(a, b); };
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
if (process.argv.includes('--recopie')) {
  let t = fs.readFileSync(BG, 'utf8'); for (const [n, f] of BLOCS) t = t.replace(bloc(t, n), () => bloc(lire(f), n)); fs.writeFileSync(BG, t); console.log('recopié'); process.exit(0);
}
const REGLE = { v: 1, choix: 'regle', pct: 80, at: 5 }, ART = { id: 7001, titre: 'Baskets montantes', prix: 60 }, OFF = { conv: 81, tx: 9001, oid: 701, item: 7001, prix: 40, titre: 'Baskets montantes' };
const PALIERS = { actif: true, paliers: [50, 100], messages: [] };
const IA_OUI = (extra) => ({ comptes: { [UID]: { offresIA: Object.assign({ actif: true, essai: false, tours: 4, allumeAt: 1 }, extra) } } });
const dire = (t) => { const m = /EXACTLY "([^"]+)"/.exec(t); return m ? `Bonjour, merci pour ton offre ! Pour ces baskets, je peux te proposer ${m[1]}.` : /ACCEPTED/.test(t) ? 'Bonjour, je viens d’accepter ton offre pour les baskets. Merci !' : 'Bonjour, merci, mais ce prix est trop bas pour ces baskets.'; };
async function scenarios(src) {
  const out = [], dit = (ok, nom, det) => out.push({ ok: !!ok, nom, det: det === undefined ? '' : JSON.stringify(det) });
  const X = await fondOffres({ src }), c = X.f.ctx;
  // ── A. les bornes exactes
  const S = (o) => c.roSeuils(Object.assign({ prixC: 5000, regle: Object.assign({}, REGLE, { bas: 60, sous: 'refuser' }) }, o)), D = (e, mode, o) => c.roDecision({ offreC: Math.round(e * 100), seuils: S(o), mode }).quoi;
  dit(D(40, 'simple') === 'accept' && D(39.99, 'simple') === 'laisser' && D(30, 'simple') === 'laisser' && D(29.99, 'simple') === 'reject', 'A1 50 €, 80 % / 60 % : 40 acceptée · 39,99 laissée · 30 laissée · 29,99 refusée', ['40', '39.99', '30', '29.99'].map((x) => D(Number(x), 'simple')));
  dit(D(40, 'paliers') === 'accept' && D(39.99, 'paliers') === 'contre' && D(30, 'paliers') === 'contre' && D(29.99, 'paliers') === 'reject', 'A2 par paliers : entre les deux, contre-offre ; sous le bas, refusée');
  const sans = { regle: { v: 1, pct: null, bas: 60, sous: 'refuser' } };
  dit(['simple', 'paliers'].every((m) => [1, 30, 49, 50].every((e) => D(e, m, sans) === 'laisser')), 'A3 sans prix plancher ni règle : jamais un geste, quel que soit le mode');
  dit(S({ miniC: 4500 }).plancherC === 4500 && S({ miniC: 4500 }).de === 'mini' && S({}).de === 'regle', 'A4 le prix plancher posé sur l’article passe avant la règle');
  dit(D(39, 'simple', { regle: { v: 1, pct: 80, sous: 'refuser' } }) === 'reject' && D(39, 'simple', { regle: { v: 1, pct: 80 } }) === 'laisser', 'A5 sous le plancher sans autre seuil : laissée par défaut, refusée s’il l’a choisi');
  // ── B. 9,99 € : accepter au plancher avec SON message ; en dessous laisser ou refuser ; ni palier ni IA, même en contournant l'écran
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [Object.assign({}, OFF, { prix: 48 })], main: { vinted_offres_auto: true }, ligne: { vinted_offres_auto: true, vrm_regle_prix: REGLE, vinted_offre_accepte_msg: { v: 1, texte: 'Merci {pseudo}, accepté à {prix}', siNonEngagee: true }, vinted_bleam: IA_OUI() }, ia: dire });
    await F.tour(); const m = F.partis.messages();
    dit(F.partis.accept() === 1 && m.length === 1 && /^Merci lea_b, accepté à 48/.test(m[0]) && F.demandesIA.length === 0, 'B1 Starter, 48 € pour un plancher de 48 € : acceptée, SON message prédéfini part, aucune IA appelée', { a: F.partis.accept(), m, ia: F.demandesIA.length }); }
  for (const [sous, attendu] of [['laisser', 0], ['refuser', 1]]) {
    const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [OFF], main: { vinted_offres_auto: true }, ligne: { vinted_offres_auto: true, vinted_offres_paliers: PALIERS, vinted_bleam: IA_OUI(), vrm_regle_prix: Object.assign({}, REGLE, { sous }), vinted_offre_refus_msg: 'Désolé, trop bas pour moi' }, ia: dire });
    await F.tour(); const p = await F.page({ quoi: 'lire' });
    dit(F.partis.contre().length === 0 && F.partis.accept() === 0 && F.partis.reject() === attendu && F.partis.messages().every((t) => t === 'Désolé, trop bas pour moi') && F.demandesIA.length === 0, `B2 Starter, paliers ET IA déjà allumés en base, sous le plancher (${sous}) : aucune contre-offre, aucune IA`, { c: F.partis.contre(), r: F.partis.reject(), m: F.partis.messages(), ia: F.demandesIA.length });
    if (sous === 'laisser') dit(p.paliers === true && p.porte.nego === 'non' && p.offres[0].quoi === 'laisser', 'B3 … et la page le sait : réglage gardé, négociation arrêtée, l’offre est à lui', { p: p.paliers, porte: p.porte, q: p.offres[0] }); }
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [OFF], ligne: { vrm_regle_prix: REGLE }, ia: dire }), av = JSON.stringify(F.lignes.vrm_reglages_auto.cles);
    const r = [await F.page({ quoi: 'regler', actif: true, mode: 'paliers', ia: 'non', confirme: true }), await F.page({ quoi: 'regler', actif: true, mode: 'simple', ia: 'oui', confirme: true }), await F.page({ quoi: 'apercu', tx: '9001', oid: '701' }), await F.regler({ cle: 'vinted_offres_paliers', valeur: PALIERS, confirme: true }), await F.regler({ cle: 'vinted_bleam', valeur: { uid: UID, section: 'offresIA', valeur: { actif: true, essai: false } }, confirme: true })];
    dit(r.every((x) => x.ok === false && x.code === 'horsoffre') && JSON.stringify(F.lignes.vrm_reglages_auto.cles) === av, 'B4 Starter qui parle au fond sans la page (allumer paliers, IA, aperçu) : refusé cinq fois, rien d’écrit', r.map((x) => x.code));
    const k = await F.f.ctx.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID }, o: { tx: '9001', oid: '701', item: '7001', conv: '81', acheteur: '500' }, prix: 55, messages: [] }), t = await F.f.ctx.raDemanderIA('x', 'y', null, 'fr', '81');
    dit(k.ok === false && k.code === 'offre-negocier' && F.partis.contre().length === 0 && t === null && F.demandesIA.length === 0, 'B5 Starter, moteur appelé directement : la contre-offre automatique et l’IA sont refusées avant tout envoi', { k, t });
    const e = await F.f.ctx.offreCarte({ quoi: 'contre', tx: '9001', oid: '701', prix: '55', confirme: true }, { tab: { id: 7, url: 'https://www.vinted.fr/x' }, frameId: 0 });
    dit(e.code !== 'offre-negocier' && e.code !== 'horsoffre', 'B6 Starter : la contre-offre À LA MAIN reste ouverte', e); }
  { const F = await fondOffres({ src, plan: 'pro', articles: [ART], offres: [OFF], main: { vinted_offres_auto: true }, ligne: { vinted_offres_auto: true, vinted_offres_paliers: PALIERS, vrm_regle_prix: REGLE }, ia: dire });
    F.f.ctx.permisGeste = async () => ({ ok: false, raison: 'pas-su' }); await F.tour();
    dit(F.partis.contre().length === 0 && F.demandesIA.length === 0, 'B7 serveur muet : « pas su » ne vaut pas oui, aucune contre-offre, aucune IA', F.partis.contre()); }
  // ── C. 19,99 € : son exemple, mot pour mot — article à 60 €, plancher 50 €, offre 40 € ⇒ 55 € proposés ; il revient à 50 € ⇒ accord
  for (const plan of ['pro', 'illimite']) {
    const F = await fondOffres({ src, plan, articles: [ART], offres: [OFF], ligne: { vrm_prix_mini: { v: 1, parNum: {}, parItem: { 7001: { min: 50, at: 9 } } } }, ia: dire });
    const a = await F.page({ quoi: 'regler', actif: true, mode: 'paliers', ia: 'oui' }), b = await F.page({ quoi: 'regler', actif: true, mode: 'paliers', ia: 'oui', confirme: true });
    dit(a.code === 'confirmation' && b.ok === true, `C1 ${plan} : allumer demande SA confirmation`, { a: a.code, b });
    F.lignes.vrm_reglages_auto.cles.vinted_offres_paliers.paliers = [50, 100];
    await F.tour(); const m1 = F.partis.messages();
    dit(F.partis.contre().join() === '55' && F.partis.accept() === 0 && m1.length === 1 && /55\s€/.test(m1[0]) && !/50/.test(m1[0]), `C2 ${plan} : 40 € reçus pour 60 €, plancher 50 € ⇒ 55 € proposés, poliment, le plancher jamais dit`, { c: F.partis.contre(), m1 });
    const conv = F.lignes[`harvest_${UID}_conv_81`].payload.conversation; conv.messages = [messageOffre(OFF, false), ecrit(true, m1[0]), messageOffre({ prix: 50, tx: 9001, oid: 702, at: Date.now() })];
    F.lignes[`harvest_${UID}_conv_81`].capturedAt = new Date().toISOString(); await F.tour(); const m2 = F.partis.messages();
    dit(F.partis.accept() === 1 && F.partis.contre().length === 1 && m2.length === 2 && /accepter ton offre/.test(m2[1]), `C3 ${plan} : il revient à 50 € ⇒ accord, l’offre est acceptée et l’IA l’écrit`, { a: F.partis.accept(), m2 });
    dit(F.demandesIA.length > 0 && F.demandesIA.every((d) => !/\b50\b/.test(d.texte.replace(/OFFER|offer of 50[^.]*/g, '')) || /ACCEPTED/.test(d.texte)), `C4 ${plan} : le plancher n’est jamais donné à l’IA`, F.demandesIA.map((d) => d.texte.slice(-220))); }
  { const F = await fondOffres({ src, plan: 'pro', articles: [ART], offres: [OFF], ligne: { vrm_regle_prix: Object.assign({}, REGLE, { sous: 'refuser' }) }, ia: dire });
    await F.page({ quoi: 'regler', actif: true, mode: 'simple', ia: 'oui', confirme: true }); await F.tour();
    dit(F.partis.contre().length === 0 && F.partis.reject() === 1 && F.partis.messages().length === 1 && /trop bas pour ces baskets/.test(F.partis.messages()[0]), 'C5 Pro, « accepter ou refuser » : aucune contre-offre, un refus écrit pour CETTE personne', { r: F.partis.reject(), m: F.partis.messages() });
    const l = F.lignes.vrm_reglages_auto.cles; dit(l.vinted_offres_auto === true && l.vinted_offres_paliers.actif === false, 'C6 un seul mode à la fois', l.vinted_offres_paliers); }
  { const F = await fondOffres({ src, plan: 'pro', articles: [ART], offres: [OFF], ligne: { vrm_regle_prix: REGLE }, ia: dire });
    await F.page({ quoi: 'regler', actif: true, mode: 'paliers', ia: 'essai', confirme: true }); await F.tour(); const p = await F.page({ quoi: 'lire' });
    dit(F.f.j.vinted.every((v) => v.methode === 'GET') && p.journal.length === 1 && p.journal[0].essai === true && p.journal[0].quoi === 'contre' && !!p.journal[0].texte, 'C7 Essai : rien ne part chez Vinted, ce qui serait parti est au journal', { j: p.journal, v: F.f.j.vinted.map((v) => v.methode) }); }
  // ── D. l'IA ne décide pas du prix et ne dit pas le plancher
  for (const [nom, t] of [['change le prix', 'Bonjour, je te le laisse à 45 € alors !'], ['dit son minimum', 'Bonjour, mon minimum est 48 €, je te propose 54 €.'], ['invente d’autres acheteurs', 'D’autres personnes sont intéressées, je propose 54 €.'], ['presse l’acheteur', 'Dépêche-toi, je propose 54 €.']]) {
    const F = await fondOffres({ src, plan: 'pro', articles: [ART], offres: [OFF], ligne: { vrm_regle_prix: REGLE }, ia: () => t }); const r = await F.page({ quoi: 'apercu', tx: '9001', oid: '701' });
    await F.page({ quoi: 'regler', actif: true, mode: 'paliers', ia: 'oui', confirme: true }); await F.tour(); const m = F.partis.messages();
    dit(F.partis.contre().length === 1 && m.length === 1 && m[0] !== t && new RegExp(F.partis.contre()[0] + '\\s€').test(m[0]), `D ${nom} : bloqué, une phrase sûre avec le bon prix part à la place`, { r, m, c: F.partis.contre() }); }
  // ── E. 200 négociations simulées
  { let sousP = 0, monte = 0, dits = 0, tours = 0; let g = 7; const h = (a, b) => { g = (g * 1103515245 + 12345) % 2147483648; return a + (g % (b - a + 1)); };
    for (let i = 0; i < 200; i++) { const prix = h(12, 300), pct = h(40, 95), P = c.roSeuils({ prixC: prix * 100, regle: { v: 1, pct } }).plancherC; let joues = [], deja = [], offre = Math.max(1, Math.floor(prix * h(20, 60) / 100)), dernier = Infinity;
      for (let t = 0; t < 8; t++) { const dec = c.roDecision({ offreC: offre * 100, seuils: c.roSeuils({ prixC: prix * 100, regle: { v: 1, pct } }), mode: 'paliers' }); if (dec.quoi !== 'contre') { if (dec.quoi === 'accept' && offre * 100 < P) sousP++; break; }
        const p = c.palierContreOffre({ prix, mini: P / 100, regle: null, nArticles: 1, offre, joues, dejaC: deja, reglages: { actif: true, paliers: [30, 60, 100], intelligente: i % 2 === 0 }, ctx: { dernier: Number.isFinite(dernier) ? dernier : null } }); if (!p) break;
        tours++; const pc = Math.round(p.prix * 100); if (pc < P) sousP++; if (!p.accepter && p.prix >= dernier) monte++; if (p.accepter) break;
        if (pc !== P) { const txt = 'Merci ! Je te propose ' + c.raEuros(P) + ' plutôt que ' + c.raEuros(pc) + '.'; if (c.roFiltre(txt, { montantC: pc, plancherC: P, quoi: 'contre', faits: {} }).ok) dits++; }
        dernier = p.prix; joues = joues.concat(p.i); deja = deja.concat(pc); offre = Math.min(prix, offre + h(0, Math.max(1, Math.ceil(prix * 0.15)))); } }
    dit(sousP === 0 && monte === 0 && dits === 0 && tours > 200, 'E 200 négociations : jamais sous le plancher, jamais plus haut que la contre-offre d’avant, un texte qui dit le plancher toujours bloqué', { sousP, monte, dits, tours }); }
  // ── F. la règle change pendant qu'une offre attend ; aucun plancher ; plancher d'une annonce sans fiche
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [Object.assign({}, OFF, { prix: 48 })], ligne: { vinted_offres_auto: true, vrm_regle_prix: REGLE } });
    await F.tour(async () => { F.lignes.vrm_reglages_auto.cles.vrm_regle_prix = { v: 1, choix: 'regle', pct: 95, at: 9 }; for (const k of Object.keys(F.f.store)) if (/Cache/i.test(k)) delete F.f.store[k]; });
    dit(F.partis.accept() === 0, 'F1 48 € attendait d’être acceptée, il passe la règle à 95 % : rien ne part', F.partis.accept()); }
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [Object.assign({}, OFF, { prix: 48 })], ligne: { vinted_offres_auto: true, vrm_regle_prix: REGLE } }), vrai = F.f.ctx.relireOffre;
    F.f.ctx.relireOffre = async (...a) => { const r = await vrai(...a); F.lignes.vrm_reglages_auto.cles.vrm_regle_prix = { v: 1, choix: 'regle', pct: 95, at: 9 }; for (const x of Object.keys(F.f.store)) if (/Cache/i.test(x)) delete F.f.store[x]; return r; };
    await F.tour(); dit(F.partis.accept() === 0, 'F1b … même changée dans la seconde du geste', F.partis.accept()); }
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART, { id: 7002, titre: 'Veste', prix: 30 }], offres: [Object.assign({}, OFF, { prix: 60 })], ligne: { vinted_offres_auto: true } }); await F.tour(); const p = await F.page({ quoi: 'lire' });
    dit(F.partis.accept() === 0 && p.sans === 2 && p.offres[0].raison === 'sans_plancher', 'F2 aucun plancher : même le prix entier n’est pas accepté seul, et la page compte les articles concernés', { a: F.partis.accept(), s: p.sans });
    const m = await F.mini({ quoi: 'poser', articles: [{ item: '7001', min: '45,5', prix: 60 }], confirme: true }), q = await F.page({ quoi: 'lire' }); await F.tour();
    dit(m.ok === true && q.sans === 1 && q.articles.find((x) => x.id === '7001').plC === 4550 && F.partis.accept() === 1, 'F3 à 9,99 €, sans N° ni fiche : le plancher posé dans la page vaut pour le moteur (il était ignoré)', { m, s: q.sans, a: F.partis.accept() });
    dit(!Object.keys((await F.f.ctx.lireMain(['vinted_annonce_numeros'])).vinted_annonce_numeros).includes('7001'), 'F4 … sans créer de fiche : rien de ce qui parcourt les numéros ne le voit'); }
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], offres: [Object.assign({}, OFF, { prix: 48 })], ligne: { vinted_offres_auto: true, vrm_regle_prix: REGLE } }); const l = await F.page({ quoi: 'laisser', tx: '9001', oid: '701' }); await F.tour(); const p = await F.page({ quoi: 'lire' });
    dit(l.ok && F.partis.accept() === 0 && p.offres[0].raison === 'traitee', 'F5 « Laisser » : VRM ne touche plus à cette offre', p.offres[0]); }
  // ── G. une seule règle, partagée avec l'app
  { const F = await fondOffres({ src, plan: 'extension', articles: [ART], ligne: { vrm_regle_prix: { v: 1, choix: 'regle', pct: 80, bas: 60, sous: 'refuser', at: 5, par: 'extension' } } });
    const app = c.roNormalise({ choix: 'regle', pct: 85 }, F.lignes.vrm_reglages_auto.cles.vrm_regle_prix, 50, 'app').valeur; dit(app.pct === 85 && app.bas === 60 && app.sous === 'refuser' && app.par === 'app', 'G1 l’app change le pourcentage : le reste, réglé dans l’extension, est gardé', app);
    F.lignes.vrm_reglages_auto.cles.vrm_regle_prix = app; const r = await F.regler({ cle: 'vrm_regle_prix', valeur: { sous: 'laisser' } }), v = F.lignes.vrm_reglages_auto.cles.vrm_regle_prix;
    dit(r.ok && r.avantAt === 50 && r.avantPar === 'app' && v.pct === 85 && v.sous === 'laisser' && v.par === 'extension' && v.at > 50 && !F.f.j.ecritures?.some((e) => e.id === 'main'), 'G2 l’extension écrit la même clé, garde le pourcentage de l’app, date son choix et dit ce qu’il remplace', { r, v }); }
  return out;
}
async function fixes() {
  const out = [], dit = (ok, nom, det) => out.push({ ok: !!ok, nom, det: det === undefined ? '' : JSON.stringify(det) }), bg = fs.readFileSync(BG, 'utf8');
  for (const [n, f] of BLOCS) dit(bloc(bg, n) && bloc(bg, n) === bloc(lire(f), n), `Z1 <${n}> : le même bloc dans l’app et l’extension (--recopie)`);
  const M = await import(pathToFileURL(path.join(RACINE, 'src', 'reglagesAutoAttente.js')).href), L = (at, pct) => ({ vrm_regle_prix: { v: 1, pct, at } });
  const d = (ligne, att) => M.decisionLigne(L(ligne, 70), { cles: ['vrm_regle_prix'], lireLocal: () => null, enCours: () => false, attente: L(att, 90) });
  dit(d(20, 10).aPoser.length === 1 && d(20, 10).aRenvoyer.length === 0 && d(10, 20).aRenvoyer.length === 1, 'Z2 conflit app / extension : la règle la plus récente gagne, dans les deux sens', [d(20, 10), d(10, 20)]);
  // La page : l'exemple calculé en direct a les arrondis du moteur ; toutes ses clés dans les 5 langues ; plus aucun « achat + 10 % ».
  const g = { console }; g.globalThis = g; g.VRM_UI = { T: (k) => k, esc: String, langue: () => 'fr' }; vm.createContext(g); vm.runInContext(lire('vinted-sync-extension/vrm-offres.js'), g);
  const RO = await import(pathToFileURL(path.join(RACINE, 'src', 'regleOffres.js')).href); let ecart = 0;
  for (let p = 500; p < 30000; p += 137) for (const pct of [30, 55, 80, 95, 100]) for (const bas of [10, 29]) { const s = RO.roSeuils({ prixC: p, regle: { v: 1, pct, bas } }); if (s.plancherC !== g.VRM_OFFRES.plancherDe(p / 100, pct) * 100 || (s.basC || 0) !== g.VRM_OFFRES.basDe(p / 100, bas) * 100) ecart++; }
  dit(ecart === 0, 'Z3 l’exemple de la page a les mêmes arrondis que le moteur', ecart);
  const ui = lire('vinted-sync-extension/vrm-ui.js'), cles = [...ui.matchAll(/^    of9_(\w+): \{ (.*) \},$/gm)];
  dit(cles.length > 90 && cles.every((m) => ['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp(`\\b${l}: "[^"]+`).test(m[2]))), 'Z4 chaque texte de la page dans les 5 langues', cles.length);
  dit(!/\+ ?10 ?%/.test(ui) && !/paire/i.test(cles.map((m) => m[2]).join(' ')), 'Z5 plus aucun « achat + 10 % » dans les textes de l’extension ; « article », jamais « paire »', (ui.match(/.{30}\+ ?10 ?%/g) || []).slice(0, 3));
  return out;
}
const MUTATIONS = [
  ['une offre égale au plancher n’est plus acceptée', 'if (S.plancherC && o >= S.plancherC) return', 'if (S.plancherC && o > S.plancherC) return'],
  ['la porte du serveur ne compte plus', "return !!pm && pm.ok === true && pm.plan !== 'extension' && pm.plan !== 'gratuit';\n}\n// Le geste", 'return true;\n}\n// Le geste'],
  ['l’IA s’ouvre à tout le monde', "  if (plan) return 'non';\n  return 'pas-su';\n}\n// </ia-offre>", "  return 'oui';\n}\n// </ia-offre>"],
  ['les textes de l’IA ne sont plus filtrés', 'if (f.ok) texte = t; else raison =', 'if (f || true) texte = t; else raison ='],
  ['la règle n’est plus relue au geste', "if (!(await regleOffreTient(uid, o, quoi, palier))) {", 'if (false) {'],
  ['le plancher sans fiche est ignoré', 'planchersSansFiche(pmSuperposer(out.vinted_annonce_numeros, pm, cleNum), pm)', 'pmSuperposer(out.vinted_annonce_numeros, pm, cleNum)'],
  ['l’essai envoie pour de vrai', 'if (ia.essai) { await essaiOffreIA(uid, o, ia, quoi, palier, J); continue; }', ''],
];
(async () => {
  if (process.argv.includes('--mutation')) {
    const t = fs.readFileSync(BG, 'utf8'); let ko = 0;
    for (const [nom, de, vers] of MUTATIONS) { if (t.split(de).length !== 2) { ko++; console.log('❌ mutation introuvable : ' + nom); continue; }
      const f = path.join(os.tmpdir(), `ro-mut-${process.pid}.js`); fs.writeFileSync(f, t.replace(de, () => vers)); let r; try { r = await scenarios(f); } finally { fs.unlinkSync(f); }
      const rouges = r.filter((x) => !x.ok); if (!rouges.length) ko++; console.log(`${rouges.length ? '✅' : '❌'} mutation « ${nom} » : ${rouges.length} rouge(s)${rouges[0] ? ' — ' + rouges[0].nom : ''}`); }
    process.exit(ko ? 1 : 0);
  }
  const r = [...await scenarios(), ...await fixes()]; for (const x of r) console.log((x.ok ? '✅ ' : '❌ ') + x.nom + (x.ok ? '' : '  → ' + x.det.slice(0, 900)));
  const ko = r.filter((x) => !x.ok).length; console.log(`\n${ko ? '❌' : '✅'} audit-regle-offres : ${r.length - ko} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
