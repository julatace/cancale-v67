#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : AUCUNE OFFRE NE PROMET PLUS QUE LE SERVEUR NE DONNE (26 déc. 2026)
//   node scripts/audit-promesses-offres.cjs            node scripts/audit-promesses-offres.cjs --prouve
// ════════════════════════════════════════════════════════════════════════════
//   P1 chaque ligne des cartes (droit, quota, plateforme) = la règle du serveur, IA en ligne ouverte ET fermée ;
//   P2 l'IA en ligne pas ouverte ⇒ aucun nombre d'IA à 19,99 € et 24,99 €, « par paliers » ; ouverte ⇒ les quantités d'IA_EN_LIGNE ;
//   P3 l'état public (`iaOuverteAuxClients`) : fermé sans la clé, sans le palier payant, sans verdict, sur erreur ;
//   P4 le panneau de l'extension montre les MÊMES lignes, mot pour mot, dans les 5 langues, offre par offre, état par état ;
//   P5 le comparatif : « Bientôt » sur l'IA en ligne tant qu'elle ne répond pas ; codes de retrait à 9,99 € = « dans l'extension » ;
//   P6 les CGV (5 langues) et la notice disent les nombres du serveur (comptes, quotas, annonces, réponses) et l'envoi à l'IA en ligne ;
//   P7 les limites écrites sous les cartes sont celles du moteur (30 republications par jour, 15 messages par heure) ;
//   P8 mots interdits dans ce qui vend une offre : « illimité » sur une republication ou un favori, Leboncoin ou Vestiaire comme argument,
//      « toutes tes plateformes », suppression « jamais » sans règle, l'essai qui démarre un abonnement ;
//   P9 deux sites : une proposition « plusieurs sites » vise Elite, un abonné Pro n'est jamais renvoyé vers Pro (app et extension).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'); const { execFileSync } = require('child_process'), { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'); const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8'), imp = (p) => import(pathToFileURL(path.join(R, p)).href);
const LG = ['fr', 'en', 'es', 'it', 'de'], PLANS = ['gratuit', 'extension', 'pro', 'illimite'];
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 600) : '')); };

if (process.argv.includes('--prouve')) {
  const M = [
    ['l’IA en ligne promise quand elle est fermée', 'src/abonnement/lignesCartes.js', ": enLigne ? L('ia.n'", ": true ? L('ia.n'"],
    ['la négociation « par l’IA » sans IA', 'src/abonnement/lignesCartes.js', "etat.iaEnLigne === true) && typeof", "true) || typeof"],
    ['« plusieurs sites » vend Pro dans l’extension', 'vinted-sync-extension/vrm-badge.js', "site: { cible: 'illimite'", "site: { cible: 'pro'"],
    ['le panneau promet le stock à Starter', 'vinted-sync-extension/vrm-badge.js', "l('compta', L.compta === true && L.numerosVrm === true", "l('compta', true"],
    ['un texte du panneau s’écarte de l’app', 'vinted-sync-extension/vrm-ui.js', 'of8_l_repub: { fr: "Republications Vinted **sans quota**"', 'of8_l_repub: { fr: "Republications Vinted **illimitées**"'],
    ['l’état public ouvert sans verdict', 'api/_lib/ia-ouverture.js', 'return iaOuverteDe(await lire({ env }), modeleIaEnLigne(env)) === true;', 'return true;'],
    ['les CGV disent 20 annonces', 'public/legal/cgv.html', '<b>10 annonces par mois civil', '<b>20 annonces par mois civil'],
    ['une limite écrite fausse', 'src/i18n/langues/fr/cartesOffres.js', '30 republications par jour', '90 republications par jour'],
    ['l’abonnement « démarre » après l’essai', 'src/i18n/langues/fr/tarifs.js', '"tarifs.essai.fin.titre": "Tu choisis"', '"tarifs.essai.fin.titre": "L’abonnement démarre"'],
    ['codes de retrait : coche fausse à 9,99 €', 'src/abonnement/catalogueOffres.js', "Object.freeze({ dansExtension: true })", 'true'],
  ];
  let n = 0;
  const lier = (d, rel) => { const b = rel.split('/'); for (let i = 1; i <= b.length; i++) { const p = b.slice(0, i).join('/'), ici = path.join(d, p); fs.rmSync(ici, { force: true }); if (i === b.length) return; fs.mkdirSync(ici); for (const x of fs.readdirSync(path.join(R, p))) fs.symlinkSync(fs.realpathSync(path.join(R, p, x)), path.join(ici, x)); } };
  for (const [nom, f, a, b] of M) {
    // Une copie de LIENS : le vrai fichier n'est jamais touché. Les modules se chargent par leur chemin DANS la copie (--preserve-symlinks).
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'promesses-')); for (const x of ['api', 'src', 'public', 'vinted-sync-extension', 'package.json', 'node_modules']) if (fs.existsSync(path.join(R, x))) fs.symlinkSync(fs.realpathSync(path.join(R, x)), path.join(t, x));
    const s = lire(f); if (!s.includes(a)) { console.log(`❌ « ${nom} » : texte visé absent`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    lier(t, f); fs.writeFileSync(path.join(t, f), s.replace(a, () => b));
    let rouge = false; try { execFileSync(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', __filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'vert'}`); if (rouge) n++; fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${n}/${M.length} mutations attrapées`); process.exit(n === M.length ? 0 : 1);
}

(async () => {
  const O = await imp('api/_lib/plan-offres.js'), P = await imp('api/_lib/plan-regle.js'), LC = await imp('src/abonnement/lignesCartes.js'), C = await imp('src/abonnement/catalogueOffres.js'), IO = await imp('api/_lib/ia-ouverture.js');
  const D = {}; for (const l of LG) D[l] = (await imp(`src/i18n/langues/${l}/cartesOffres.js`)).default;
  const porte = typeof P.droitsDuPlan('pro').negociation === 'boolean', ETATS = [{ iaEnLigne: false }, { iaEnLigne: true }];
  // P1, P2
  const f1 = [];
  for (const e of ETATS) for (const p of PLANS) {
    const L = O.LIMITES_OFFRES[p], d = P.droitsDuPlan(p), ia = P.iaEnLigneDuPlan(p), lg = Object.fromEntries(LC.lignesCarte(p, e).map((x) => [x.id, x])), pb = (m) => f1.push(`${p}${e.iaEnLigne ? '+ia' : ''} ${m}`);
    const q = (x, n, nom) => { if (n == null ? !/illimites$/.test(x.cle) : x.vars.n !== n) pb(nom); };
    q(lg.comptes, L.comptesVinted, 'comptes'); q(lg.republier, L.republications, 'republier'); q(lg.favoris, L.favoris, 'favoris');
    if (lg.autos.ok !== (d.automatismes === true) || (lg.autos.cle === 'co.l.autos.toutes' && P.porteeApp(p, 'ebay') !== 'complete')) pb('automatisations');
    if (lg.nego.ok !== (porte ? d.negociation : P.iaPermise(p))) pb('négociation');
    if (lg.compta.ok !== (d.compta === true && d.stock === true)) pb('compta'); if (lg.partout.ok !== P.offreOuvre(p, 'plusieursPlateformes')) pb('deux sites');
    if (lg.ia.ok !== !!ia) pb('ia'); const nombres = P.iaPermise(p) && !e.iaEnLigne ? null : ia; if (nombres ? lg.ia.vars.a !== nombres.annonces || (nombres.reponses ? lg.ia.vars.r !== nombres.reponses : lg.ia.vars.r != null) : lg.ia.vars.a != null) pb('ia nombres');
    if ((lg.nego.cle === 'co.l.nego') !== (e.iaEnLigne && porte)) pb('« par l’IA »');
  }
  dit(!f1.length, 'P1/P2 cartes = règle du serveur, IA en ligne ouverte et fermée', f1.join(' | '));
  // P3
  const env = { IA_EN_LIGNE_CLE: 'x'.repeat(40), IA_EN_LIGNE_PALIER: 'payant' }, A = await imp('api/_lib/ia-en-ligne.js'), pret = { [A.MODELE_DEFAUT]: { pret: true, reel: true, complet: true, consignes: A.EMPREINTE_CONSIGNES } };
  const o = (env2, v) => IO.iaOuverteAuxClients({ env: env2, lire: async () => { if (v === 'panne') throw new Error('x'); return v; } });
  const E3 = [await o(env, pret), await o({ ...env, IA_EN_LIGNE_CLE: '' }, pret), await o({ ...env, IA_EN_LIGNE_PALIER: '' }, pret), await o(env, null), await o(env, undefined), await o(env, 'panne')];
  dit(JSON.stringify(E3) === '[true,false,false,false,false,false]', 'P3 IA en ligne « ouverte » : clé, palier payant et banc PRÊT, sinon non', JSON.stringify(E3));
  // P4 : le vrai code du panneau
  const b = lire('vinted-sync-extension/vrm-badge.js'), i = b.indexOf('  function lignes8('), j = b.indexOf('  const GRAS8 =', i), ui = lire('vinted-sync-extension/vrm-ui.js'), T = {};
  for (const m of ui.matchAll(/^ {4}(of8_[a-z0-9_]+): (\{ fr: .*\}),\r?$/gm)) { try { T[m[1]] = new Function('return ' + m[2])(); } catch (_) {} }
  const rend = (s, v) => String(s).replace(/\{(\w+)\}/g, (x, k) => (v && v[k] != null ? v[k] : x)), f4 = [], ia = Object.fromEntries(PLANS.map((p) => { const x = P.iaEnLigneDuPlan(p); return [p, x ? { annonces: x.annonces, reponses: x.reponses } : null]; }));
  for (const l of LG) { const lignes8 = new Function('TU', b.slice(i, j) + '\nreturn lignes8;')((k, v) => (T[k] ? rend(T[k][l], v) : k));
    for (const e of ETATS) for (const p of PLANS) { const app = LC.lignesCarte(p, e).map((x) => x.id + (x.ok ? '+' : '-') + rend(D[l][x.cle], x.vars)), ext = lignes8(p, O.LIMITES_OFFRES[p], { ...e, negociation: porte, ia }).map((x) => x.k + (x.ok ? '+' : '-') + x.t); app.forEach((x, n) => { if (x !== ext[n]) f4.push(`${l} ${p} : app « ${x} » ext « ${ext[n]} »`); }); } }
  dit(i > 0 && !f4.length, 'P4 le panneau de l’extension : les mêmes lignes que l’app, 5 langues × 4 offres × 2 états', f4.slice(0, 5).join(' | '));
  const f4b = [['of8_n_ordi', 'co.note.ordi'], ['of8_n_limites', 'co.note.limites'], ['of8_n_ia', 'co.note.ia'], ['of8_t1', 'co.titre1'], ['of8_sujet_stock', 'co.sujet.stock']].flatMap(([k, c]) => LG.filter((l) => !T[k] || !D[l][c] || T[k][l] !== D[l][c]).map((l) => l + ' ' + k));
  dit(!f4b.length, 'P4 titre, sujet et notes : les mêmes mots', f4b.join(', '));
  // P5
  const L5 = (id) => C.LIGNES_OFFRES.find((x) => x.id === id), v = (id, p, e) => C.formeValeur(C.valeurOffre(L5(id), p, e));
  dit(['extension', 'pro', 'illimite'].every((p) => v('iaEnLigne', p, { iaEnLigne: false }) === 'bientot' && v('iaEnLigne', p, { iaEnLigne: true }) === `ia:${ia[p].annonces}/${ia[p].reponses}`) && v('iaEnLigne', 'gratuit', { iaEnLigne: true }) === 'non', 'P5 comparatif : l’IA en ligne « Bientôt » tant qu’elle ne répond pas');
  dit(v('colisRetirer', 'extension') === 'extension' && v('colisRetirer', 'pro') === 'oui' && v('colisRetirer', 'gratuit') === 'non' && v('stock', 'extension') === 'non', 'P5 à 9,99 € : colis à retirer « Vinted, dans l’extension » ; plusieurs exemplaires : dès 19,99 € (il faut un N°)');
  // P6
  const Q = O.LIMITES_OFFRES, X = O.IA_EN_LIGNE, f6 = [];
  for (const l of LG) { const t = lire(`public/legal/${l === 'fr' ? '' : l + '/'}cgv.html`), n = (x, sens) => { if (!new RegExp(`(^|[^\\d.,])${String(x).replace(/(\d)(?=(\d{3})$)/, '$1[\\s,.\u00a0\u202f]?')}(?![\\d])`).test(t)) f6.push(`${l} ${sens} ${x}`); };
    n(Q.gratuit.republications, 'republications'); n(Q.gratuit.favoris, 'favoris'); n(Q.extension.comptesVinted, 'comptes'); n(X.pro.annonces, 'annonces'); n(X.pro.reponses, 'réponses'); n(X.illimite.annonces, 'annonces'); n(X.illimite.reponses, 'réponses'); n(X.extension.annonces, 'annonces de test');
    if (/\b20 (annonces|listings|anuncios|annunci|von der|Anzeigen)/.test(t)) f6.push(l + ' « 20 annonces »'); if (!/30/.test(t.slice(t.indexOf('id="essentiel"')))) f6.push(l + ' limites');
    const c = lire(`public/legal/${l === 'fr' ? '' : l + '/'}confidentialite.html`); if (!/9[.,]99/.test(c.slice(c.indexOf('Gemini') - 1500))) f6.push(l + ' notice : l’envoi à l’IA à 9,99 € n’est pas dit'); }
  const ess = lire('public/legal/cgv.html').split('\n').find((x) => x.includes('id="essentiel"')) || '';
  dit(!f6.length && /par l’IA en ligne de VRM, qui reçoit alors les photos/.test(ess) && new RegExp(`<b>${X.extension.annonces} annonces par mois civil`).test(ess), 'P6 CGV et notice : les nombres du serveur, l’envoi à l’IA en ligne dit à 9,99 €', f6.join(', '));
  // P7
  const bg = lire('vinted-sync-extension/background.js'), rj = (/const REPUB_PAR_JOUR = (\d+);/.exec(bg) || [])[1], fh = (/const FAVORIS_HEURE_MAX = (\d+);/.exec(bg) || [])[1];
  dit(LG.every((l) => { const n = (D[l]['co.note.limites'].match(/\d+/g) || []); return n[0] === rj && n[1] === fh; }), `P7 les limites écrites = le moteur (${rj} par jour, ${fh} par heure)`);
  // P8
  const f8 = [], voir = (nom, t, re) => { const m = re.exec(t); if (m) f8.push(`${nom} : ${m[0].slice(0, 70)}`); };
  for (const l of LG) { const acc = (await imp(`src/i18n/langues/${l}-accueil.js`)).default, of = (await imp(`src/i18n/langues/${l}/offres2025.js`)).default, od = (await imp(`src/i18n/langues/${l}/offresDetail.js`)).default, ta = (await imp(`src/i18n/langues/${l}/tarifs.js`)).default;
    const ventes = [...Object.entries(D[l]), ...Object.entries(od), ...Object.entries(of).filter(([k]) => /^(po\.|forfait\.gain)/.test(k)), ...Object.entries(acc).filter(([k]) => /^offres\.inclus\.|^accueil\.offre\./.test(k) && !/toutesPlateformes/.test(k)), ...Object.entries(T).filter(([k]) => /^of8_l_/.test(k)).map(([k, x]) => [k, x[l]])];
    for (const [k, t0] of ventes) { const t = typeof t0 === 'string' ? t0 : JSON.stringify(t0); voir(l + ' ' + k, t, /(republi|repost|relist|neu einstellen|ripubblic|favori|likes?\b|preferit)[^.;:]{0,30}(illimit|unlimit|ilimit|unbegrenzt|sans limite|senza limit|sin l[ií]mite)/i); voir(l + ' ' + k, t, /Leboncoin|Vestiaire/); }
    voir(l + ' essai', ta['tarifs.essai.fin.titre'] + ' ' + ta['tarifs.essai.fin.texte'], /démarre|starts|empieza|parte|beginnt/i); }
  voir('extension', ui, /Toutes tes plateformes|(?:avec|with|con|mit) Tout VRM|Passer à (?:Essentiel|Tout VRM)/);
  dit(!f8.length, 'P8 aucun mot qui promet plus que la règle', f8.slice(0, 8).join(' | '));
  // P9
  const po = lire('src/abonnement/ProposerOffre.jsx');
  dit(/site: \{ cible: 'illimite'/.test(b) && /sites: \{ cible: OFFRE_MINIMALE\.plusieursPlateformes/.test(po) && /plusieursPlateformes: PLAN_ILLIMITE/.test(lire('api/_lib/plan-regle.js')) && /monPlan === 'pro' && \(choix === 'pro' \|\| choix === 'extension'\)\) choix = 'illimite'/.test(b) && /plan === 'pro' && r\.cible === 'pro' \? 'illimite'/.test(po) && /data-offres-ouvrir="suivante"/.test(lire('vinted-sync-extension/vrm-publier.js')) && /choix === 'suivante'/.test(b) && /if \(plan === 'pro'\) return illimiteOuvertAuxClients\(\) \? 'illimite' : null/.test(lire('src/abonnement/IaHorsOffre.jsx')), 'P9 plusieurs sites, limite d’IA du mois ⇒ Elite ; un abonné Pro va vers Elite, dans l’app et dans l’extension');
  console.log(ko ? `\n❌ ${ko} en échec` : '\n✅ audit-promesses-offres : vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ cassé —', e && e.stack || e); process.exit(1); });
