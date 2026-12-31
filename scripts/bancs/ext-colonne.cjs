// (26 déc.) LA COLONNE COMPLÈTE DU PANNEAU, LES ONGLETS HORS OFFRE ET LA CASE « N° VRM » (Julien : « fais beaucoup plus d'onglets… mon
//  compte » ; « sur les articles, il faut attribuer une case avec un numéro VRM »). Le vrai panneau (harnais de grand-panneau.cjs), un faux
//  fond aux données INVENTÉES, en Starter, en Pro, offre pas lue, au téléphone :
//   · chaque onglet ouvre un écran non vide, à SON titre ; tous les réglages d'avant restent atteignables ;
//   · Starter : les trois onglets de Gestion ⇒ les offres, Pro choisi, le sujet dit ; aucun paiement ; « Fermer » ramène où l'on était ;
//   · la case de chaque article (liste, grille, fiche) : un cadenas, touchable, en Starter, le numéro ou le geste de l'app en Pro.
//  node scripts/bancs/ext-colonne.cjs    PLANS=extension,pro,passu,tel    --prouve : chaque mutation ⇒ rouge
'use strict';
require('./_garde-reseau.cjs');   // (27 déc.) la garde réseau posée par le banc LUI-MÊME : rien ne joint la vraie base ni le vrai site
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8'), existe = (f) => fs.existsSync(path.join(EXT, f));
const MUTATIONS = {
  verrou: ["o.proprietaire === true || toutPlan(o.plan)) return false;\n    const d", "o.proprietaire === true || o.plan) return false;\n    const d"],
  choix: ["ouvrirOffres8('pro', { sujet: k }); rendre(); return;", "ouvrirOffres8('extension', { sujet: k }); rendre(); return;"],
  caseN: ["if (sansNum && !x.num && !LISTES) return caseVide9(x.id);", ''],
  raccourci: ["NAV9[ici9] ? nomPage6(ici9)", "NAV9[ici9] ? nomPage6(ongletListe)"],
  acheteurs: ["GESTION9 = PAGES9.slice(0, 3)", "GESTION9 = PAGES9.slice(0, 3).concat('acheteurs')"],
  annonces: ["Math.max(a.toutes.length, Number(a.nTous) || 0)", "a.toutes.filter((x) => x.statut === 'en_vente').length"],
  reponse: [".msg8-m { flex: 1 1 0; min-height: 0; overflow-y: auto;", ".msg8-m { flex: none; min-height: 1200px;"],
  sortir: ["s('[data-pg9-sortir]', () => { sortir9 = true; rendre(); });", "s('[data-pg9-sortir]', () => { chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'seDeconnecter', confirme: true }); });"],
};
if (process.argv.includes('--prouve')) {
  let ko = 0;
  for (const m of Object.keys(MUTATIONS).filter((k) => !process.env.MUTATIONS_SEULES || process.env.MUTATIONS_SEULES.split(',').includes(k))) { const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MUTATION: m, PLANS: process.env.PLANS || 'extension' }), encoding: 'utf8' }), rouge = r.status === 1 && /❌/.test(r.stdout); if (!rouge) ko++; console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? '⇒ rouge' : 'PAS VUE'}`); }
  process.exit(ko ? 1 : 0);
}
const { chromium } = require('playwright');
let BADGE = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')); if (process.env.MUTATION) { const [a, b] = MUTATIONS[process.env.MUTATION]; if (BADGE.split(a).length !== 2) { console.log('mutation introuvable'); process.exit(2); } BADGE = BADGE.replace(a, () => b); }
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
// 31 déc. (Julien : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté. Pas les
//   autres. ») <un-compte-regle> : la bande de Ventes dit le vendu de CE compte (SES ventes, la règle `vf` que le fond pose), plus le
//   1 684,50 € que l'app publie pour tous les comptes. Le fond pose `vf` sur chaque vente Vinted : on le pose ici comme lui.
const avecVf = (L0) => { const L = JSON.parse(JSON.stringify(L0)); ((L.ventes && L.ventes.liste) || []).forEach((x) => { x.vf = x.vendue !== false && x.etat !== 'annulee'; x.vfEur = x.vf ? x.prix : null; }); return L; };
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), BADGE, `try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n` + ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-offres.js', 'vrm-tuto.js', 'vrm-accueil.js'].filter(existe).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
const GESTION = ['statistiques', 'comptabilite', 'stock'], RACCOURCIS = new Set(['retirer', 'aide']);
// (31 déc.) « E-mails » n'est plus un onglet : une rangée de la colonne qui ouvre l'écran E-mails de l'app (jugée à part, `mailsApp`).
const ORDRE = ['accueil', 'activite', 'annonces', 'ventes', 'achats', 'retirer', 'messages', 'automatisations', ...GESTION, 'moncompte', 'abonnement', 'parrainage', 'parametres', 'aide'];
const REGLAGES = ['pausetout', 'vacances', 'cadence', 'exclus', 'precieux', 'aide', 'methode', 'appris', 'sauvegarde', 'affichage', 'details', 'premierspas'];
function fauxFond(plan) {
  const a = window.chrome.runtime.sendMessage, T = Date.now(), pro = plan === 'pro'; window.__env = [];
  const offre = plan === 'passu' ? { etat: 'pas-su', plan: null } : { etat: 'lu', plan, comptes: pro ? null : { plafond: 5, utilises: 2 }, quotas: null, droits: { plateformes: ['vinted'], kops: pro, numerosVrm: pro, stock: pro, compta: pro }, prix: { extension: '9,99 €', pro: '19,99 €' }, at: T };
  const G = (texte, l) => ({ ouvert: true, texte, limites: Object.assign({ comptesVinted: 5, republications: null, favoris: null }, l) });
  window.chrome.runtime.sendMessage = (m, cb) => {
    window.__env.push({ action: m && m.action, quoi: m && m.quoi, confirme: m && m.confirme });
    return a(m, cb ? (r) => {
      if (m.action === 'etat') r.offre = offre;
      if (m.action === 'carteListes' && r.annonces) (r.annonces.toutes || []).forEach((x, i) => { x.num = pro ? (i === 3 ? '' : String(120 + i)) : i === 1 ? '77' : ''; });
      if (m.action === 'accueilChiffres') r = pro ? { ok: true, ia: { reste: 20, total: 25 }, benefice: { n: 26, ca: 1684.5, avant: { n: 20, ca: 1500 }, nCout: 21, net: 612.4, jours: [{ j: '25/12', ca: 40, net: 10 }, { j: '26/12', ca: 70, net: 22 }] } } : { ok: true, ia: { reste: 7, total: 10 } };
      if (m.action === 'offresPage') r = { ok: false };
      if (m.action === 'comptaChiffres') r = { ok: true, compta: { at: T, aDater: 2, mois: [{ ym: '2026-12', ca: 1284.5, partiel: true }, { ym: '2026-11', ca: null, partiel: true }] } };
      if (/^gestion/.test(m.action)) r = { ok: false, code: 'lecture' };   // les chiffres de ces pages : ext-gestion.cjs
      if (m.action === 'parrainageEtat') r = { ok: false };
      if (m.action === 'acheteursVue') r = { ok: true, sansPersonne: 0, parTx: {}, parConv: new Proxy({}, { get: () => '700' }), gens: { 700: { n: 3, c: 14200, partiel: false, dernier: T, litiges: 0, note: null } } };
      if (m.action === 'cloudVue') r = { ok: true, uid: '111', n: { total: 3, 'en-ligne': 1, vendue: 1, absente: 1, revenue: 0, republiee: 0 }, lignes: [['5001', 'en-ligne', null], ['5002', 'vendue', 'auto'], ['5003', 'absente', 'main']].map(([id, etat, voie]) => ({ id, etat, voie, titre: 'Article ' + id, prix: 30, marque: '', taille: '', etatArticle: '', photo: '', nPhotos: 2, majLe: T, num: '' })) };
      if (m.action === 'cloudRemettre') r = m.confirme === true ? { ok: true, etape: 'fait' } : { ok: false, code: 'confirmation' };
      if (m.action === 'offresCompte' && (!m.quoi || m.quoi === 'lire')) r = { ok: true, connecte: true, plan, actif: true, peutGerer: true, statut: 'active', finPeriode: '2027-01-14', paiementOuvert: true, droits: offre.droits, grille: { gratuit: { limites: {} }, extension: G('9,99 € par mois'), pro: G('19,99 € par mois', { compta: true, numerosVrm: true, ia: true }), illimite: G('24,99 € par mois') } };
      cb(r);
    } : undefined);
  };
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const quoi of (process.env.PLANS || 'extension,pro,passu,tel').split(',')) {
    const tel = quoi === 'tel', plan = tel ? 'extension' : quoi, t = await ouvrir(nav, { scheme: 'dark', largeur: tel ? 390 : 1440, hauteur: tel ? 844 : 900, mobile: tel, L: avecVf(LISTES) });
    const R = (f, x) => t.pg.evaluate(f, x), err = []; t.pg.on('pageerror', (e) => err.push(e.message)); await R(fauxFond, plan);
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
    const w = (n) => t.pg.waitForTimeout(n), clic = (s) => R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, s);
    const onglet = (k) => clic(`.side6 .nav6:not(.tel7)[data-${RACCOURCIS.has(k) ? 'nav9' : 'onglet-b'}="${k}"]`);
    const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await w(700); await clic('[data-vx-maj]'); await w(500);
    const vue = () => R(() => {
      const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s), f = q('[data-of8]'), p = q('.corps6'), s = f && f.querySelector('[data-of8-sujet]');
      return { badge: (q('.plan9') || {}).textContent || '', titre: (q('[data-vx-titre]') || {}).textContent, page: q('[data-vx]') && q('[data-vx]').getAttribute('data-page'), actif: [...r.querySelectorAll('.side6 .nav6[aria-current="page"]:not(.tel7, .plusb6)')].map((x) => x.getAttribute('data-nav9') || x.getAttribute('data-onglet-b')), texte: p ? p.innerText.replace(/\s+/g, ' ').trim() : '',
        feuille: f ? { sujet: s && s.getAttribute('data-of8-sujet'), dit: s && s.textContent, choisie: [...f.querySelectorAll('.of8-choisie')].map((x) => x.getAttribute('data-of8-offre')).join(), premiere: f.querySelector('[data-of8-offre]') && f.querySelector('[data-of8-offre]').getAttribute('data-of8-offre') } : null };
    });
    const N = await R((tel) => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 .nav6:not(.plusb6):not([data-mails-app])')].filter((x) => !x.classList.contains(tel ? 'ordi7' : 'tel7')).map((x) => ({ k: x.getAttribute('data-nav9') || x.getAttribute('data-onglet-b'), t: x.querySelector('span').textContent, cadenas: !!x.querySelector('.cad9') })), tel);
    console.log('── ' + quoi);
    // (31 déc.) LES E-MAILS SONT DANS L'APP : la rangée « E-mails » (après Activité) est un lien vers vrm.center/?tab=emails, dans un onglet ;
    //    aucune page « E-mails » dans le panneau, aucun bouton qui l'ouvrirait.
    { const m = await R((tel) => { const r = document.getElementById('vrm-badge').shadowRoot, l = [...r.querySelectorAll('.side6 [data-mails-app="colonne"]')].filter((x) => x.classList.contains(tel ? 'tel7' : 'ordi7')), a = l[0], avant = a && a.previousElementSibling;
        return { n: l.length, tag: a && a.tagName, href: a && a.getAttribute('href'), cible: a && a.getAttribute('target'), rel: a && a.getAttribute('rel'), mot: a && a.querySelector('span') && a.querySelector('span').textContent, avant: avant && (avant.getAttribute('data-onglet-b') || avant.getAttribute('data-nav9')), page: !!r.querySelector('[data-onglet-b="emails"], [data-nav9="emails"], [data-exm-de], [data-emails9]') }; }, tel);
      ok(m.n === 1 && m.tag === 'A' && m.href === 'https://vrm.center/?tab=emails' && m.cible === '_blank' && /noopener/.test(m.rel || '') && m.mot === 'E-mails' && (tel || m.avant === 'activite') && !m.page, `${tel ? 'téléphone' : 'la colonne'} : « E-mails » ouvre l’écran E-mails de l’app dans un onglet, aucune page dans le panneau`, m); }
    if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); if (tel) { await clic('[data-vx-plus]'); await w(300); } await t.pg.screenshot({ path: path.join(process.env.SHOTS, `colonne-${quoi}.png`) }); if (tel) { await clic('[data-vx-plus]'); await w(300); } }
    if (tel) {
      const k = N.map((x) => x.k), manque = ORDRE.filter((x) => x !== 'automatisations' && !k.includes(x));   // Automatisations : dans Paramètres, au téléphone
      ok(!manque.length, 'téléphone : tous les onglets sont dans la barre ou dans « Plus »', manque);
      await clic('[data-vx-plus]'); await w(300);
      const f = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.plus6g'), x = e.getBoundingClientRect(), n = [...e.querySelectorAll('.nav6')].filter((y) => y.getBoundingClientRect().height); e.scrollTop = 9999; return { haut: x.top, bas: x.bottom, dernier: n[n.length - 1].getBoundingClientRect().bottom, large: document.documentElement.scrollWidth, min: Math.min(...n.map((y) => y.getBoundingClientRect().height)) }; });
      ok(f.haut >= 0 && f.dernier <= f.bas + 1 && f.large <= 391 && f.min >= 44, 'téléphone : la feuille « Plus » tient, défile jusqu’au dernier onglet, 44 px au doigt', f);
    } else {
      const cad = N.filter((x) => x.cadenas).map((x) => x.k).join();
      const OR = ORDRE.filter((x) => x !== 'retirer');   // 5.811 : « À retirer » est un onglet d'Achats ; au téléphone il reste dans « Plus »
      ok(N.map((x) => x.k).join() === OR.join(), `la colonne : les ${OR.length} onglets, dans l’ordre`, N.map((x) => x.k));
      ok(cad === (plan === 'extension' ? GESTION.join() : ''), plan === 'extension' ? 'un cadenas sur les trois onglets de Gestion, et eux seuls' : 'aucun cadenas', cad);
      const g = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('.side6'); s.scrollTop = 9999; const d = [...s.querySelectorAll('.nav6:not(.tel7)')].pop().getBoundingClientRect(), x = s.getBoundingClientRect(); s.scrollTop = 0; return { d: d.bottom, x: x.bottom, larg: s.scrollWidth - s.clientWidth }; });
      ok(g.d <= g.x + 1 && g.larg <= 0, 'la colonne défile jusqu’à « Aide », rien ne déborde', g);
      ok(await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return !r.querySelector('[data-onglet-b="acheteurs"]'); }), '« Acheteurs » n’est plus un onglet');
      const sansBadge = [];
      for (const o of N.filter((x) => !x.cadenas)) {
        await onglet(o.k); await w(260); const v = await vue(); if (plan !== 'passu' && !v.badge) sansBadge.push(o.k);
        if (process.env.SHOTS && o.k === 'moncompte') await t.pg.screenshot({ path: path.join(process.env.SHOTS, `moncompte-${quoi}.png`) });
        ok(v.actif.join() === o.k && (v.titre === o.t || ['automatisations', 'aide'].includes(o.k)) && v.texte.length > 12 && !v.feuille, `« ${o.t} » ouvre son écran, à son titre`, { titre: v.titre, actif: v.actif, n: v.texte.length });
        if (plan === 'passu' && GESTION.includes(o.k)) ok(!/\d+,\d\d\s*€/.test(v.texte), `  offre pas lue : aucun montant`, v.texte);
        if (plan === 'pro' && GESTION.includes(o.k)) ok(/—|\d/.test(v.texte), '  sa page (les chiffres : ext-gestion.cjs)', v.texte);
      }
      ok(!sansBadge.length, 'le badge de l’offre sur tous les onglets', sansBadge);
      if (plan === 'extension') for (const k of GESTION) {
        await onglet('ventes'); await w(200); await R(() => { window.__env = []; }); await onglet(k); await w(350); const v = await vue(), env = await R(() => window.__env);
        ok(v.feuille && v.feuille.sujet === k && v.feuille.dit && v.feuille.choisie === 'pro' && v.page === 'ventes', `« ${k} » hors offre ⇒ les offres, Pro choisi, dit en une ligne`, v.feuille);
        ok(!env.some((x) => ['payer', 'gerer', 'essai'].includes(x.quoi) || /^gestion/.test(x.action)), '  aucun paiement, aucune lecture de chiffres', env);
        await clic('[data-of8-fermer]'); await w(200); const r = await vue(); ok(!r.feuille && r.page === 'ventes', '  « Fermer » ramène où l’on était', r.page);
      }
      if (plan !== 'passu') {
        await onglet('annonces'); await w(300);
        for (const vu of ['liste', 'grille']) {
          await clic(`[data-ann-vue="${vu}"]`); await w(300);
          const C = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-annonces] li')].map((l) => { const c = l.querySelector('.num5'), x = c && c.getBoundingClientRect(); return c ? { tag: c.tagName, verrou: c.hasAttribute('data-num-verrou'), t: c.textContent.trim(), nom: c.getAttribute('aria-label') || '', svg: !!c.querySelector('svg'), w: Math.round(x.width), h: Math.round(x.height), n: l.querySelectorAll('.num5').length } : null; }));
          ok(C.length > 3 && C.every((c) => c && c.n === 1 && c.w >= 56 && c.h >= 34), `${vu} : une case « N° VRM » par article`, C);
          if (plan === 'extension') ok(C.filter((c) => c && c.verrou).length === C.length - 1 && C.every((c) => c && (c.verrou ? c.t === '' && c.svg && c.tag === 'BUTTON' && /Pro/.test(c.nom) : /77/.test(c.t))), `${vu}, Starter : un cadenas, aucun numéro ; un N° déjà là reste montré`, C.slice(0, 4));
          else ok(C.every((c) => c && !c.verrou && c.tag === 'A') && C.filter((c) => /—/.test(c.t)).length === 1, `${vu}, Pro : le numéro, ou « — » et le geste de VRM pour en donner un`, C.slice(0, 5));
        }
        await clic('[data-ann-vue="liste"]'); await w(200); await clic('[data-annonces] li [data-fiche-b]'); await w(300);
        ok(await R((p) => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('.fiche5 .num5'); return !!c && c.hasAttribute('data-num-verrou') === (p === 'extension'); }, plan), 'la fiche de l’article porte la même case');
        if (plan === 'extension') { await clic('[data-annonces] li [data-num-verrou]'); await w(350); const v = await vue(); ok(v.feuille && v.feuille.sujet === 'stock' && v.feuille.choisie === 'pro' && /automatiquement par VRM/.test(v.feuille.dit), 'toucher la case ⇒ ce qu’on débloque, Pro choisi', v.feuille); await clic('[data-of8-fermer]'); await w(200); }
      }
      // LES CADENAS (Starter) ET LE BADGE DE L'OFFRE
      const badge = await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('.plan9'); return b ? b.textContent : ''; });
      ok(badge === { extension: 'STARTER', pro: 'PRO', passu: '' }[plan], plan === 'passu' ? 'offre pas lue : pas de badge' : 'le badge de l’offre lue au serveur, à côté du logo', badge);
      // 31 déc. (Julien : « Bordereau, enlève ça, tu mets ça dans Ventes ») : plus d'onglet Bordereaux ; son nombre est sur Ventes, son ancien lien
      //    (Ctrl K, aller9) ouvre Ventes filtré « À expédier », où la bande garde la case « N° VRM automatique » de l'ancien écran.
      ok(await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return !r.querySelector('.side6 [data-nav9="bordereaux"], .side6 [data-onglet-b="bordereaux"]') && (r.querySelector('.side6 .nav6:not(.tel7)[data-onglet-b="ventes"] [data-n9]') || {}).textContent === '1'; }), 'Bordereaux n’est plus un onglet ; son nombre (1 prêt) est sur Ventes');
      await onglet('accueil'); await w(200); await clic('[data-ch12-ouvrir]'); await w(200); await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, i = r.querySelector('[data-ch12-q]'); i.value = 'bordereaux'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await w(250); await clic('[data-ch12-va="page:bordereaux"]'); await w(350);
      { const v = await vue(), f = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return [(r.querySelector('[data-ven-filtre][aria-pressed="true"]') || {}).getAttribute && r.querySelector('[data-ven-filtre][aria-pressed="true"]').getAttribute('data-ven-filtre'), !!r.querySelector('.bv31 [data-ven-sous="sans_bord"]'), !r.querySelector('[data-bt31]'), !!r.querySelector('.impn6-pt [data-etq-ouvrir]')]; });
        ok(v.page === 'ventes' && v.actif.join() === 'ventes' && v.titre === 'Ventes' && f.join() === 'a_expedier,true,true,true', '« Bordereaux » (Ctrl K) ouvre Ventes, « À expédier » : les puces (l’état des bordereaux n’est plus répété à côté, audit #7), le réglage du bordereau', { v: [v.page, v.actif, v.titre], f }); }
      for (const [k, n, filtre] of [['ventes', 2], ['ventes', 3, 'a_expedier'], ['achats', 2], ['messages', 1]]) {
        await onglet(k); await w(300); if (filtre) { await clic(`[data-ven-filtre="${filtre}"]`); await w(300); } const v = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return [...r.querySelectorAll('.corps6 [data-bande9]')].map((x) => ({ s: x.getAttribute('data-bande9'), t: x.textContent, n: x.querySelectorAll('[data-verrou-case]').length })); });
        if (plan === 'extension') ok(v.length === 1 && v[0].s === 'verrou' && v[0].n === n && !/€|\d{3}/.test(v[0].t), `« ${k}${filtre ? ' · ' + filtre : ''} », Starter : une bande de ${n} cadenas, aucun chiffre`, v);
        else ok(!v.some((x) => x.s === 'verrou') && (plan !== 'pro' || k !== 'ventes' || (!/1\s?684,50/.test(v.map((x) => x.t).join()) && /Vendu\d/.test(v.map((x) => x.t).join()))), `« ${k} », ${plan} : aucun cadenas${k === 'ventes' && plan === 'pro' ? ', le chiffre à la même place' : ''}`, v);
      }
      if (plan !== 'passu') { await onglet('messages'); await w(250); await clic('[data-conv-b]'); await w(350); const h = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.volet5 [data-acheteur9]'); return e ? e.textContent : null; }); ok(plan === 'pro' ? /3/.test(h || '') && /142,00/.test(h || '') : h === null, plan === 'pro' ? 'la conversation dit ce que l’acheteur a déjà pris' : 'Starter : aucun nombre d’acheteur dans la conversation', h); }
      if (plan !== 'passu') {
        const c = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, v = r.querySelector('.volet5'), b = v.querySelector('[data-rep-envoyer]').getBoundingClientRect(), p = r.querySelector('.corps6').getBoundingClientRect(), t = v.querySelector('[data-rep-texte]').getBoundingClientRect(), m = v.querySelector('.rep5 [data-rr-modeles]'); return { vu: b.height > 0 && b.bottom <= Math.min(p.bottom, innerHeight) && t.top >= p.top, modeles: !!m && getComputedStyle(m).borderTopWidth !== '0px', notes: v.querySelectorAll('[data-note-acheteur]').length, rien: /Aucune question/.test(v.textContent) }; });
        ok(c.vu && c.modeles && c.notes <= 1 && !c.rien, 'la réponse et « Envoyer » visibles sans défiler, « Mes modèles » encadré, la note une fois', c);
        await onglet('annonces'); await w(250); const n = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector('.oa9 [data-onglet-b="annonces"] b'), l = r.querySelector('[data-ann-n]'); return [b && b.textContent, l && l.getAttribute('data-ann-n')]; }); ok(n[0] && n[0] === n[1], '« Mes annonces » : le même nombre que la liste', n);
      }
      // LES ACTIONS D'ANNONCES ET LE CLOUD
      if (plan === 'extension') {
        await onglet('annonces'); await w(200); await clic('[data-act9] summary'); await w(200);
        const K = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-act9-k]')].map((x) => x.getAttribute('data-act9-k')));
        ok(['republier', 'modifier', 'publier_brouillons', 'cloud', 'baisser', 'aussi', 'masquer', 'afficher', 'favoris', 'supprimer', 'ouvrir'].every((k) => K.includes(k)), 'Annonces : « Choisir une action » porte toutes les actions', K);
        await R(() => { window.__env = []; }); await clic('[data-act9-k="supprimer"]'); await w(200);
        ok(await R(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-act9-dit]'); return !!d && /coche/.test(d.textContent); }) && !(await R(() => window.__env)).some((x) => /upprimer|epub|asquer/.test(x.action || '')), '  rien de coché : elle demande de cocher, rien ne part');
        await clic('[data-annonces] li [data-ann-sel]'); await w(250); ok(await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ann-bas]')), '  un article coché : la barre du bas est là');
        await clic('.cre9'); await w(300); const p = await vue(); ok(p.page === 'publier' && p.actif.join() === 'annonces' && /Créer/.test(p.titre), '« Créer une annonce » ouvre les photos en vrac, dans Annonces', p);
        await onglet('annonces'); await w(200); await clic('.oa9 [data-onglet-b="cloud"]'); await w(300); const vc = await vue(); ok(vc.actif.join() === 'annonces' && vc.titre === 'Annonces', 'Cloud est un onglet d’Annonces', vc); const C = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return [...r.querySelectorAll('[data-cl9]')].map((x) => x.getAttribute('data-etat') + ':' + !!x.querySelector('[data-cl9-remettre]')); });
        ok(C.join() === 'en-ligne:false,vendue:true,absente:false', 'Cloud : « Remettre en vente » pour la vendue seulement', C);
        await R(() => { window.__env = []; }); await clic('[data-cl9-remettre]'); await w(150); const avant = (await R(() => window.__env)).filter((x) => x.action === 'cloudRemettre').length; await clic('[data-cl9-oui]'); await w(200);
        ok(avant === 0 && (await R(() => window.__env)).filter((x) => x.action === 'cloudRemettre' && x.confirme === true).length === 1, '  sur SA confirmation, une fois');
      }
      if (plan === 'extension') {
        await onglet('parametres'); await w(250); const P = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-par-sous-b], [data-auto-groupe]')].map((x) => x.getAttribute('data-par-sous-b') || 'auto:' + x.getAttribute('data-auto-groupe')));
        // 30 déc. (maquette approuvée) : les cinq groupes d'automatisations deviennent UNE tuile qui mène aux tuiles par but ; chaque
        //    automatisation d'avant doit y être (le compte des groupes est remplacé par le compte des automatisations, plus exigeant).
        ok(REGLAGES.every((k) => P.includes(k)) && P.includes('auto:tout'), 'tous les réglages d’avant sont encore dans Paramètres', P);
        await clic('[data-auto-groupe="tout"]'); await w(300);
        const A = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-tu17]')].map((x) => x.getAttribute('data-tu17')));
        ok(['favoris', 'lot', 'favfiltres', 'offres', 'paliers', 'relance', 'agent', 'reponses', 'baisse', 'cycle', 'brouillons', 'sauvegarde', 'dressing', 'retirer', 'stockauto'].every((k) => A.includes(k)) && A.filter((x) => x.startsWith('av-')).length >= 5, '  la tuile Automatisations mène à chacune', A);
        await onglet('moncompte'); await w(250); await R(() => { window.__env = []; }); await clic('[data-pg9-sortir]'); await w(150);
        ok(!(await R(() => window.__env)).some((x) => x.action === 'seDeconnecter') && await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-pg9-sortir-q]')), 'se déconnecter demande d’abord');
        await clic('[data-pg9-sortir-oui]'); await w(150); ok((await R(() => window.__env)).some((x) => x.action === 'seDeconnecter' && x.confirme === true), '  puis part sur SA confirmation');
      }
    }
    ok(!err.length, 'aucune erreur dans la page', err); await t.pg.context().close();
  }
  await nav.close(); console.log(rouges ? `\n${rouges} rouge(s)` : '\ntout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
