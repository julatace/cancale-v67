require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CE QUE VOIT CHAQUE CLIENT SELON SON ÉTAT » (1er janv. 2027, vérification avant les premiers paiements)
//  Gratuit · essai (J-3, J-1, dernier jour) · essai fini · Starter (Vinted, eBay) · Pro · expiré · impayé · résilié · en pause ·
//  réponse du serveur en panne — et l'écran des offres, paiements FERMÉS et ouverts. 390 px au doigt et 1512 px, clair et sombre.
//
//  Le contrôle de fond (Julien, 23 déc., gratuit ET 9,99 € : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça,
//  parce que ça relève de la comptabilité » ; « ni les analyses ») : les SOMMES réelles sont apprises d'un compte Pro sur les MÊMES
//  données (tout montant rendu qui n'est pas le prix d'un article), puis cherchées dans TOUT le document d'un Gratuit et d'un
//  Starter — texte, attributs, étiquettes de lecteur d'écran. Une seule trouvée ⇒ rouge (un flou ne cache rien à l'inspecteur).
//  Données inventées (src/exempleDonnees.js) ; aucun hôte réel. ETATS=gratuit,expire TAILLES=390s,1512c pour une partie.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const PX = require('./_prix-offres.cjs');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist'), PORT = Number(process.env.BANC_PORT) || 4977;
const CAPTURES = process.env.SHOTS || '/tmp/banc-etats-client';
fs.mkdirSync(CAPTURES, { recursive: true });
let ok = 0, ko = 0;
const dit = (v, t, d = '') => { if (v) ok++; else ko++; console.log(`  ${v ? '✅' : '❌'} ${t}${v ? '' : ' — ' + String(d).slice(0, 700)}`); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404, { 'content-type': 'text/plain' }); return r.end('absent'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});
const J = 864e5, dans = (j) => new Date(Date.now() + j * J).toISOString();
// Le dernier jour : ce soir à Paris au plus tard (jamais demain) — une heure d'ici, borné à la minute avant minuit.
const cesoir = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number); const reste = (24 * 60 - (p[0] % 24) * 60 - p[1] - 1) * 60e3; return new Date(Date.now() + Math.max(30e3, Math.min(reste, 3600e3))).toISOString(); };

(async () => {
  const imp = (f) => import('file://' + path.join(RACINE, f));
  const { droitsDuPlan, QUOTAS_GRATUIT, ACTIONS_QUOTA } = await imp('api/_lib/plan-regle.js');
  const { LIMITES_OFFRES } = await imp('api/_lib/plan-offres.js');
  const EXD = await imp('src/exempleDonnees.js'), EXB = await imp('src/exempleBase.js');
  // Deux ventes AUJOURD'HUI (60 € et 73 €) et une hier (57 €) : chaque somme (133 €, 190 €…) est distincte de tout prix d'article.
  const jeu = EXD.jeuExemple(Date.now());
  const v1 = jeu.lignes.find((l) => l.id === 'harvest_111_orders_sold'), v2 = jeu.lignes.find((l) => l.id === 'harvest_222_orders_sold');
  const modele = v1.data.payload.my_orders[0];
  const minuit = new Date(); minuit.setHours(0, 0, 0, 0);
  const auj = new Date(Math.max(minuit.getTime() + 60e3, Date.now() - 1800e3)).toISOString(), hier = new Date(minuit.getTime() - 5 * 3600e3).toISOString();
  modele.date = auj;
  v2.data.payload.my_orders.unshift({ ...modele, transaction_id: 62009, title: 'Asics Gel-Lyte III taille 43', price: { amount: '73', currency_code: 'EUR' }, date: auj }, { ...modele, transaction_id: 62010, title: 'Puma Suede verte taille 40', price: { amount: '57', currency_code: 'EUR' }, date: hier });
  const PRIX = new Set(); const marche = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object') { if (v.amount != null) PRIX.add(Math.round(Number(v.amount) * 100)); marche(v); } else if (/^(price|buyPrice|min|montant)$/.test(k) && Number.isFinite(Number(v))) { PRIX.add(Math.round(Number(v) * 100)); PRIX.add(Number(v)); } } };
  for (const l of jeu.lignes) if (!/_billing$/.test(l.id)) marche(l.data);
  for (const c of [0, 999, 1999, 2499, 9999, 19999, 24999, 833, 1667, 2083]) PRIX.add(c);   // les prix des offres

  const quotas = Object.fromEntries(ACTIONS_QUOTA.map((a, i) => [a, { utilise: i ? 1 : 3, plafond: QUOTAS_GRATUIT[a].plafond, periode: QUOTAS_GRATUIT[a].periode }]));
  const an = (px) => ({ ouvert: true, texte: px.texte, moisOfferts: PX.MOIS_OFFERTS });
  const OUVERTES = { extension: { ouvert: true, texte: PX.EXTENSION.texte, annuel: an(PX.EXTENSION_AN) }, pro: { ouvert: true, texte: PX.PRO.texte, annuel: an(PX.PRO_AN) }, illimite: { ouvert: true, texte: PX.ILLIMITE.texte, annuel: an(PX.ILLIMITE_AN) } };
  const FERMEES = { extension: { ouvert: false }, pro: { ouvert: false }, illimite: { ouvert: false } };
  const plan = (p, site) => ({ plan: p, droits: droitsDuPlan(p, site), plateformeSolo: p === 'extension' || p === 'pro' ? { id: site || 'vinted', le: null, prochainChangement: null } : null });
  const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: { montant: PX.PRO.montant, devise: 'eur', intervalle: 'month' }, prixConforme: true, prixStripe: null, prixAbonnement: null, statut: null, finPeriode: null, annuleFinPeriode: false, peutGerer: false, actif: false, acces: true, lecture: true, lectureSeule: false,
    mentionsCompletes: true, essaiDispo: false, essaiJours: PX.ESSAI_JOURS, mentionTva: 'franchise', ouvertes: ['vinted', 'ebay'], limites: LIMITES_OFFRES, quotas: null, comptesVinted: null, essaiServeur: null, finAncien: null, planAncien: null, pause: null, pausePossible: null, effacement: null, lancement: null, offres: OUVERTES };
  const ABO = (px) => ({ montant: px.montant, devise: 'eur', intervalle: 'month', texte: px.texte });
  const vivant = { statut: 'active', actif: true, peutGerer: true, finPeriode: dans(20) };
  const essai = (fin) => ({ ...base, ...plan('pro', 'vinted'), essaiServeur: { plan: 'pro', plateforme: 'vinted', debut: new Date(Date.parse(fin) - 3 * J).toISOString(), fin } });
  const pz = { debut: dans(-2), reprise: dans(28), prelevement: dans(28), mois: 1, enCours: true, montant: { centimes: 1999, devise: 'eur', remise: null } };
  const E = {
    pro: { ...base, ...plan('pro', 'vinted'), ...vivant, prixAbonnement: ABO(PX.PRO) },   // EN PREMIER : il apprend les sommes
    gratuit: { ...base, ...plan('gratuit'), quotas, essaiDispo: true, comptesVinted: { plafond: 1, utilises: 1 } },
    ferme: { ...base, ...plan('gratuit'), quotas, essaiDispo: true, comptesVinted: { plafond: 1, utilises: 1 }, offres: FERMEES, prix: null },   // paiements FERMÉS : l'état du jour
    essaij3: essai(dans(3)), essaij1: essai(dans(1)), essaidernier: essai(cesoir()),
    essaifini: { ...base, ...plan('gratuit'), quotas, finAncien: dans(-1), planAncien: 'pro', essaiServeur: { plan: 'pro', plateforme: 'vinted', debut: dans(-4), fin: dans(-1) } },
    starter: { ...base, ...plan('extension', 'vinted'), ...vivant, prixAbonnement: ABO(PX.EXTENSION), comptesVinted: { plafond: 5, utilises: 2 } },
    starterebay: { ...base, ...plan('extension', 'ebay'), ...vivant, prixAbonnement: ABO(PX.EXTENSION), comptesVinted: { plafond: 5, utilises: 2 } },
    expire: { ...base, ...plan('gratuit'), quotas, statut: 'canceled', peutGerer: true, acces: false, lectureSeule: true, finAncien: dans(-3), planAncien: 'pro' },
    impaye: { ...base, ...plan('pro', 'vinted'), statut: 'past_due', actif: true, peutGerer: true, finPeriode: dans(-2), prixAbonnement: ABO(PX.PRO) },
    impayecoupe: { ...base, ...plan('gratuit'), quotas, plan: 'gratuit', statut: 'unpaid', peutGerer: true, acces: false, lectureSeule: true, finAncien: dans(-15), planAncien: 'pro' },
    resilie: { ...base, ...plan('pro', 'vinted'), ...vivant, annuleFinPeriode: true, prixAbonnement: ABO(PX.PRO) },
    pause: { ...base, ...plan('gratuit'), quotas, statut: 'en_pause', peutGerer: true, acces: false, lectureSeule: true, finAncien: dans(-2), planAncien: 'pro', finPeriode: dans(28), pause: pz, prixAbonnement: ABO(PX.PRO) },
    panne: null,
  };
  const SANS_SOMME = ['gratuit', 'ferme', 'starter', 'starterebay'];
  const FLOU = ['essaifini', 'expire', 'impayecoupe', 'pause'];
  const ECRANS = (process.env.ECRANS || 'journee,ventes,dashboard,settings').split(',');
  const choisis = process.env.ETATS ? process.env.ETATS.split(',') : Object.keys(E);
  const etats = Object.keys(E).filter((k) => choisis.includes(k) || (k === 'pro' && !process.env.SANS_PRO));
  const TAILLES = (process.env.TAILLES || '390c,390s,1512c,1512s').split(',');

  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log(`❌ port ${PORT} pris (${e.code})`); process.exit(1); });
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { id: EXD.UID_EXEMPLE, email: 'vendeuse@exemple.test' } };
  const ouvrir = async (cle, W, sombre) => {
    const mobile = W < 600;
    const ctx = await nav.newContext({ viewport: { width: W, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    const pg = await ctx.newPage(); const erreurs = [], gestes = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    await pg.addInitScript(({ s, sombre }) => { try {
      localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', String(sombre));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 }));
      const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t }));
    } catch (_) {} }, { s: SESSION, sombre });
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
    await pg.route('**/rest/v1/**', (r) => {
      const u = new URL(r.request().url()), table = u.pathname.slice('/rest/v1/'.length).split('/')[0];
      if (table === 'rpc') return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      const t = table === 'app_data' ? { lignes: jeu.lignes } : table === 'vinted_accounts' ? { lignes: jeu.comptes } : { lignes: [] };
      const x = EXB.servirTable(t, { methode: r.request().method(), url: u.pathname + u.search, entetes: r.request().headers(), corps: r.request().postData(), owner: EXD.UID_EXEMPLE });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
    });
    await pg.route('**/api/**', (r) => {
      const u = r.request().url(); const js = (o, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(o) });
      if (/mode=abonnement/.test(u)) return E[cle] ? js(E[cle]) : js({ erreur: 'base-injoignable', message: 'Je n’ai pas pu lire ton abonnement. Réessaie dans un instant.' }, 503);
      if (/mode=factures/.test(u)) return js({ ok: true, factures: [], carte: { marque: 'visa', fin: '4242', expMois: 12, expAn: 2027 } });
      if (/mode=(checkout|portail|essai)/.test(u)) { gestes.push(u); return js({ ok: false, message: 'Le paiement n’est pas encore ouvert.' }, 409); }
      return js({ ok: true });
    });
    return { ctx, pg, erreurs, gestes };
  };
  const aller = async (pg, tab) => {
    await pg.goto(`http://localhost:${PORT}/?tab=${tab}${tab === 'settings' ? '&vue=abonnement' : ''}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('.vrm-app-shell, [data-abonnement-requis]', { timeout: 40000 }).catch(() => {});
    if (tab === 'settings') await pg.waitForFunction(() => { const w = document.querySelector('[data-abonnement]'); return w && w.getAttribute('data-abonnement') !== 'chargement' && (w.innerText || '').trim().length > 20; }, null, { timeout: 20000 }).catch(() => {});
    else await pg.waitForFunction((t) => { const r = document.querySelector('[data-attente-ecran="' + t + '"]'); return !r || (r.getAttribute('data-attente') === 'pret' && !r.querySelector('[aria-busy="true"]')); }, tab, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(tab === 'journee' ? 3000 : 1500);
  };
  // Tous les montants du document, en centimes : le texte ET les attributs (« 133,00 € », `data-jv2-vendu="13300"`).
  const montants = (pg) => pg.evaluate(() => {
    const out = new Map(); const pose = (c, ou) => { if (Number.isFinite(c)) out.set(c, ou); };   // le plus PROFOND l'emporte : l'endroit exact
    const lire = (t, ou) => { for (const m of String(t).matchAll(/(\d{1,3}(?:[\s\u00a0\u202f]\d{3})+|\d+)(?:[.,](\d{2}))?[\s\u00a0\u202f]*€/g)) pose(Math.round(Number(m[1].replace(/[\s\u00a0\u202f]/g, '') + '.' + (m[2] || '00')) * 100), ou); };
    for (const e of document.body.querySelectorAll('*')) {
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName)) continue;
      const ou = e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ')[0];
      lire(e.textContent, ou + ' : ' + (e.textContent || '').trim().slice(0, 50));
      for (const a of e.attributes) { if (/^(class|style|d|id|href|src|viewBox)$/.test(a.name) || /(^|-)(tx|id|cle|ts|k|ligne|carte|compte)(-|$)/.test(a.name)) continue; lire(a.value, `${ou}[${a.name}] ${a.value.slice(0, 50)}`); if (/^data-/.test(a.name) && /^\d{3,7}$/.test(a.value)) pose(Number(a.value), `${ou}[${a.name}=${a.value}]`); }
    }
    return [...out];
  });
  const photo = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, nom + '.png') }).catch(() => {});
  const SOMMES = new Set();
  try {
    for (const cle of etats) {
      const tailles = cle === 'pro' && !choisis.includes('pro') ? TAILLES.slice(0, 1).concat(TAILLES.filter((t) => t.startsWith('1512')).slice(0, 1)) : TAILLES;
      console.log(`\n── ${cle}`);
      for (const taille of [...new Set(tailles)]) {
        const W = parseInt(taille, 10), sombre = /s$/.test(taille); const T = `${cle} ${W} ${sombre ? 'sombre' : 'clair'}`;
        const { ctx, pg, erreurs, gestes } = await ouvrir(cle, W, sombre);
        try {
          for (const tab of ECRANS) {
            await aller(pg, tab);
            const s = await pg.evaluate(() => ({
              coque: !!document.querySelector('.vrm-app-shell'), garde: /Une erreur|Something went wrong/i.test(document.body.innerText), texte: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500),
              deborde: document.documentElement.scrollWidth - window.innerWidth, apercu: !!document.querySelector('[data-apercu]'), carte: (document.querySelector('[data-carte-apercu]') || {}).innerText || '',
              ferme: !!document.querySelector('[data-calculs-ferme]'), portee: !!document.querySelector('[data-app-fermee], [data-porte-app], [data-ile-offre]') }));
            await photo(pg, `${cle}-${taille}-${tab}`);
            dit(s.coque && !s.garde && erreurs.length === 0 && s.texte.length > 40, `${T} · ${tab} : l’écran s’ouvre, sans erreur`, JSON.stringify({ ...s, erreurs }));
            dit(s.deborde <= 0, `${T} · ${tab} : rien ne déborde`, s.deborde);
            const m = await montants(pg);
            if (cle === 'pro' && tab !== 'settings') for (const [c] of m) if (!PRIX.has(c)) SOMMES.add(c);
            if (SANS_SOMME.includes(cle) && tab !== 'settings') {
              const f = m.filter(([c]) => SOMMES.has(c));
              dit(SOMMES.size > 3 && f.length === 0, `${T} · ${tab} : aucune somme réelle nulle part (texte, attribut, lecteur d’écran)`, SOMMES.size <= 3 ? 'sommes pas apprises : ' + [...SOMMES] : f.map(([c, o]) => `${c / 100} € ⇐ ${o}`).join(' | '));
            }
            if (FLOU.includes(cle) && tab !== 'settings') {
              // Une fin d'abonnement : l'écran est en aperçu, et la carte dit quoi faire (jamais une impasse).
              dit(s.apercu && s.carte.length > 20, `${T} · ${tab} : aperçu flouté et UNE carte qui dit quoi faire`, JSON.stringify(s));
              const lisible = await pg.evaluate(() => { const out = []; const w = document.createTreeWalker(document.querySelector('[data-apercu]') || document.body, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement, t = n.nodeValue.trim(); if (!/\d.*€/.test(t) || !e || !e.getClientRects().length || e.closest('[data-apercu-floute], [data-apercu-garde], [data-carte-apercu], [data-vrm-ts], style, script')) continue; out.push(t); } return out; });
              dit(lisible.length === 0, `${T} · ${tab} : aucun total lisible (seules ses lignes d’avant la fin le sont)`, JSON.stringify(lisible));
            }
            if (tab === 'settings') {
              const a = await pg.evaluate(() => { const w = document.querySelector('[data-abonnement]'); return w ? { etat: w.getAttribute('data-abonnement'), fin: w.getAttribute('data-abonnement-etat'), t: w.innerText.replace(/\s+/g, ' ') } : null; });
              dit(a && a.t.length > 20, `${T} · Abonnement : dit son état`, JSON.stringify(a));
              await pg.evaluate(() => { const o = document.querySelector('[data-abonnement] [data-cartes-offres]'); if (o) o.scrollIntoView({ block: 'start' }); });
              await pg.waitForTimeout(500);
              if (await pg.locator('[data-abonnement] [data-cartes-offres]').count()) await photo(pg, `${cle}-${taille}-offres`);
              if (cle === 'ferme') {
                // PAIEMENTS FERMÉS : toucher une offre dit clairement que le paiement n'est pas ouvert ; aucun paiement ne part, aucune case à cocher pour rien.
                for (const o of ['extension', 'pro', 'illimite']) {
                  await pg.locator(`[data-abonnement] .co-carte[data-offre="${o}"] .co-nom`).first().click().catch(() => {}); await pg.waitForTimeout(500);
                  const c = await pg.evaluate((o) => { const k = document.querySelector(`[data-abonnement] .co-carte[data-offre="${o}"]`); return k ? { t: k.innerText.replace(/\s+/g, ' '), cases: k.querySelectorAll('input[type="checkbox"]').length, morts: [...k.querySelectorAll('button:disabled')].map((b) => b.innerText.trim()) } : null; }, o);
                  dit(c && /pas encore ouvert|bientôt|3 jours/i.test(c.t) && c.cases === 0, `${T} · « ${o} » fermé : une phrase claire, rien à cocher`, JSON.stringify(c));
                  await photo(pg, `${cle}-${taille}-choisi-${o}`);
                }
                dit(gestes.length === 0, `${T} · aucun paiement ne part`, gestes.join());
              }
            }
          }
        } catch (e) { dit(false, T, e.message.slice(0, 200)); }
        await ctx.close();
      }
      if (cle === 'pro') console.log(`  (sommes apprises : ${[...SOMMES].map((c) => c / 100).join(' · ')})`);
    }
  } finally {
    await nav.close(); srv.close();
    console.log(`\n  captures : ${CAPTURES}\n${ko ? '❌' : '✅'} etats-client : ${ok} verts, ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
