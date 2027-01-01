require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES PREMIUM » — Réglages et Mon compte, RENDUS à 390 et 1512 px.
//
//  Demande de Julien (16 octobre) : « ça fait encore trop vibe-codé ; une
//  meilleure organisation visuelle, surtout sur téléphone ». Paramètres suit le
//  modèle des Réglages d'iOS : des groupes en listes à lignes, et sur téléphone
//  un SOUS-ÉCRAN par panneau long (chevron, puis « ‹ Réglages »).
//
//  Il juge ce qui est RENDU, jamais un libellé exact (§6.5) :
//    1. l'écran s'affiche sans erreur d'app, aux deux tailles, sur les deux
//       onglets — et dans CHAQUE sous-écran du téléphone ;
//    2. aucun débordement horizontal ;
//    3. au téléphone, aucune cible tactile de moins de 44 px (boutons, liens
//       hors d'une phrase, champs, interrupteurs, résumés repliables) ;
//    4. chaque interrupteur visible est cliquable (rien ne le recouvre au point
//       où on tape) et le clic change bien son état — puis le rétablit ;
//    5. téléphone : les panneaux longs ne sont PAS dépliés sur la page racine
//       (un sous-écran les porte), et le retour ramène à la liste ;
//       ordinateur : rien n'est caché (tous les panneaux sont dépliés).
//  Données INVENTÉES (le dépôt est public) — aucune fixture.
//  Captures : SHOTS=<dossier> node scripts/bancs/reglages-premium.cjs
//  Lancer : npm run build && BANC_PORT=52xx node scripts/bancs/reglages-premium.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // (16 nov.) BANC_DIST : un autre build (preuve §6.1)
const PORT = Number(process.env.BANC_PORT) || 5233;
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3,
  user: { id: '11111111-2222-3333-4444-555555555555', email: 'camille.martin@exemple.test' } };
const ABO = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: false, prix: { montant: 12.99, devise: 'eur', intervalle: 'month' }, prixConforme: true, prixStripe: null,
  statut: 'active', finPeriode: '2026-11-04T10:00:00.000Z', annuleFinPeriode: false, peutGerer: true, actif: true, acces: true };
const FACTURES = { ok: true, carte: { marque: 'visa', fin: '4242', mois: 12, annee: 2027 },
  factures: [{ id: 'in_1', numero: 'VRM-0001', date: '2026-10-04T10:00:00.000Z', montant: 12.99, devise: 'eur', statut: 'paid', pdf: 'https://pay.stripe.com/invoice/x/pdf', page: null }] };
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'boutique_camille', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];
const REGLAGES = {
  push_prefs: { vente: true, bordereau: true, argent: true, suivi: true, message: true },
  vrm_email_owners: { adresses: { 'camille.martin@exemple.test': { owner: SESSION.user.id } } },
  vrm_email_config: { startDate: '2026-07-10' },
};

const MAIN = { vrm_configuration: { etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 200)); } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, vp, vue) {
  const mobile = vp.width < 600;
  const ctx = await nav.newContext({ viewport: vp, permissions: ['notifications'], ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const erreurs = [], etatServeur = {}; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(([s, v]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_reglages_vue', v); localStorage.setItem('vrm_widget_token', 'cle-de-banc-123'); localStorage.setItem('vinted_last_backup', String(Date.now() - 3 * 86400000)); } catch (_) {} }, [SESSION, vue]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  // (13 nov., comparer-et-échanger) La vraie base rend la ligne ÉCRITE et la relit ensuite ; « [] » à un PATCH veut dire « quelqu'un
  // d'autre a écrit », et l'app remet alors l'interrupteur en arrière — à raison.
  const ecrit = JSON.parse(JSON.stringify(REGLAGES));
  await pg.route('**/rest/v1/**', (r) => {
    const u = decodeURIComponent(r.request().url());
    const j = (d) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (r.request().method() === 'PATCH') {
      const id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1]; let c = null; try { c = JSON.parse(r.request().postData() || 'null'); } catch (_) {}
      if (id && c && c.data && id in ecrit) { ecrit[id] = c.data; return j([{ id, ...c }]); }
    }
    if (r.request().method() !== 'GET') return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    for (const k of Object.keys(ecrit)) if (u.includes('id=eq.' + k)) return j([{ data: ecrit[k] }]);
    // (9 nov.) Camille est une vendeuse INSTALLÉE : sa configuration de départ est faite
    // (« Ma configuration » plein écran ne s'ouvre qu'au tout premier lancement, 9 nov.).
    if (/id=eq\.main(&|$)/.test(u)) return j([{ id: 'main', updated_at: new Date().toISOString(), data: MAIN }]);
    return j([]);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ABO) });
    if (/mode=factures/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FACTURES) });
    if (/mode=detourage/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ready: true, autorise: true, n: 12, plafond: 100 }) });
    // (9 nov.) Le bilan du mois par e-mail (8 nov.) dans la VRAIE forme de api/compte.js :
    // GET ⇒ `actif` booléen (ou null pas su) ; POST ⇒ le choix écrit renvoyé.
    if (/mode=bilan-mois/.test(u)) {
      if (r.request().method() === 'POST') { let a = null; try { a = JSON.parse(r.request().postData() || '{}').actif; } catch (_) {} return r.fulfill({ status: typeof a === 'boolean' ? 200 : 400, contentType: 'application/json', body: JSON.stringify(typeof a === 'boolean' ? { ok: true, actif: a } : { ok: false, raison: 'corps' }) }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, configure: true, actif: false, envois: {} }) });
    }
    // (1er janv. 2027) Les autres interrupteurs tenus par le serveur, dans la VRAIE forme de api/compte.js : GET ⇒ l'état (jamais un
    // « pas su » inventé), POST ⇒ le choix rendu tel qu'écrit.
    const corps = () => { try { return JSON.parse(r.request().postData() || '{}'); } catch (_) { return {}; } };
    const rend = (o) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    for (const [mode, cle, fixe] of [['statut-abonnement', 'abonne', { configure: true }], ['relances', 'abonne', { configure: true, proprietaire: false }], ['bilan-semaine-mail', 'actif', { configure: true, envois: {} }], ['lettre', 'lettre', { configure: true, attente: false }]]) {
      if (!new RegExp(`mode=${mode}(&|$)`).test(u)) continue;
      if (r.request().method() === 'POST') { const v = corps()[cle]; if (typeof v === 'boolean') etatServeur[mode] = v; }
      return rend({ ok: true, ...fixe, [cle]: etatServeur[mode] === true });
    }
    if (/mode=communaute/.test(u)) return rend(corps().action === 'palmares' ? { ok: true, palmares: { inscrit: false, lignes: [] } } : { ok: true, carte: { moi: null, points: [] } });
    if (/mode=risques/.test(u)) return rend({ ok: true, version: '2026-12-27.1', accepte: true, le: new Date().toISOString() });
    if (/email-rattacher/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, emails: [], installation: null }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"pret":true}' });
  });
  await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('.vrm-set') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  // (15 nov., Paramètres en dix catégories) Au téléphone, une rangée vit dans SA catégorie : on la touche, comme lui.
  if (vp.width < 600 && vue && vue !== 'reglages') { await pg.locator(`[data-categorie-ouvrir="${vue}"]`).first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(700); }
  return { ctx, pg, erreurs };
}

// Ce qui se lit sur la page : débordement, écran tombé, cibles trop petites.
const mesurer = (pg, mobile) => pg.evaluate((mobile) => {
  const visible = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]'); };
  const racine = document.querySelector('.vrm-set');
  const petites = [];
  if (racine && mobile) {
    for (const e of racine.querySelectorAll('button, a[href], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea, summary, [role="switch"]')) {
      if (!visible(e)) continue;
      // Un lien DANS une phrase est exempté (WCAG 2.5.8 : cible en ligne dans un texte).
      if (e.tagName === 'A' && getComputedStyle(e).display === 'inline') continue;
      const r = e.getBoundingClientRect();
      if (r.height < 43.5 || (e.tagName !== 'INPUT' && e.tagName !== 'SUMMARY' && e.tagName !== 'TEXTAREA' && r.width < 43.5)) petites.push(`${e.tagName.toLowerCase()}「${(e.innerText || e.getAttribute('aria-label') || e.value || '').trim().slice(0, 28)}」${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  }
  return {
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tombe: /pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText),
    petites,
    sous: [...document.querySelectorAll('[data-sous-ouvrir][aria-haspopup]')].filter(visible).map((e) => e.getAttribute('data-sous-ouvrir')),   // (5 nov., chantier H) un SOUS-ÉCRAN s'ouvre (aria-haspopup) ; « E-mails » mène à son écran (chantier G)
    // (13 déc., « Notifications ») le panneau du téléphone est POSÉ DANS sa page (`data-pm4-dans-page`, src/ecrans/Reglages.jsx) : lui seul.
    panneauxVisibles: [...document.querySelectorAll('[data-sous-ecran]:not([data-pm4-dans-page])')].filter(visible).length,
    titre: (() => { const e = [...document.querySelectorAll('.vrm-set-sous-h, .n-v3-titre, .n-v3-titre-dessous')].filter(visible)[0]; return e ? e.innerText.trim() : ''; })(),
    disposition: racine ? racine.getAttribute('data-reglages-disposition') : null,
  };
}, mobile);

// Chaque interrupteur visible : rien ne le recouvre là où on tape, et le clic
// change son état ; un second clic le rétablit.
async function interrupteurs(pg, T) {
  const loc = pg.locator('.vrm-set [role="switch"]');
  const n = await loc.count();
  let vus = 0;
  for (let i = 0; i < n; i++) {
    const s = loc.nth(i);
    if (!(await s.isVisible())) continue;
    vus++;
    // (1er janv. 2027) Deux formes d'interrupteur (src/natif) : un bouton (`aria-checked`) ou une case native (`checked`, nommée
    // par son <label>). La même exigence : un état lu, un nom, et le clic le change.
    const nom = (await s.getAttribute('aria-label')) || (await s.evaluate((e) => ((e.labels && e.labels[0]) || e.closest('label') || { innerText: '' }).innerText.trim().split('\n')[0]).catch(() => '')) || `n°${i}`;
    // (16 nov.) Le changement de thème (« Mode sombre ») redessine la liste : l'élément peut être remplacé PENDANT le
    // défilement (« not attached ») — le localisateur le retrouve au second essai.
    for (let k = 0; k < 3; k++) { try { await s.scrollIntoViewIfNeeded({ timeout: 10000 }); break; } catch (e) { if (k === 2) throw e; await pg.waitForTimeout(500); } }
    // (16 nov., bancs-rouges-a) MESURÉ : l'interrupteur d'avant (« Visite des écrans ») redessine son groupe ; mesuré tout
    // de suite, le point tombait parfois sur le bouton VOISIN (span d'un `vrm-ar-switch`) pendant la mise en page. On
    // laisse la mise en page se poser (1,5 s au plus) : un interrupteur vraiment recouvert reste rouge.
    const libreIci = () => s.evaluate((el) => { const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)); });
    let libre = await libreIci();
    for (let k = 0; k < 10 && !libre; k++) { await pg.waitForTimeout(150); await s.scrollIntoViewIfNeeded().catch(() => {}); libre = await libreIci(); }
    // (15 nov., rouges-connus) Ce qui recouvre, NOMMÉ (le rapport dit quoi corriger) : classe et position.
    const dessus = libre ? '' : await s.evaluate((el) => { const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h ? `${h.tagName.toLowerCase()}.${String(h.className || '').split(' ').slice(0, 2).join('.')} « ${String(h.textContent || '').trim().slice(0, 40)} » dans ${[h.parentElement, h.parentElement && h.parentElement.parentElement].filter(Boolean).map((p) => p.tagName.toLowerCase() + '.' + String(p.className || '').split(' ')[0] + [...p.attributes].filter((a) => a.name.startsWith('data-')).map((a) => '[' + a.name + ']').join('')).join(' < ')} à y=${Math.round(r.top)}/${innerHeight}` : 'rien'; });
    if (await s.isDisabled()) { dit(libre, `${T} interrupteur « ${nom} » (désactivé : réglage pas lu) rien ne le recouvre`); continue; }
    const lireEtat = (l) => l.evaluate((e) => (e.tagName === 'INPUT' ? String(e.checked) : e.getAttribute('aria-checked')));
    const avant = await lireEtat(s);
    // (16 nov.) 15 s : après « Mode sombre », toute la page change de thème (transitions) — sous charge, l'interrupteur
    // suivant n'était pas « stable » en 4 s. La règle jugée reste : cliquable, rien dessus, et son état change.
    await s.click({ timeout: 15000 });
    // Un automatisme qui agit sans lui (« Offres acceptées seules ») demande SON accord : c'est l'accord qui change l'état.
    const accord = async () => { const c = pg.locator('.vrm-confirmation :is(.vrm-b-primaire, [data-v4d-principal]):visible').first(); await pg.waitForTimeout(350); if (await c.count() && await c.isVisible().catch(() => false)) { await c.click({ timeout: 5000 }).catch(() => {}); await pg.locator('.vrm-confirmation').first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {}); } };
    await accord();
    // (9 nov.) Pas un délai fixe (§6.5) : on attend que l'état change, 3 s au plus (sous charge,
    // 450 ms ne suffisaient pas toujours à un réglage synchronisé, « Ce que le stream cache »).
    const s2 = pg.locator('.vrm-set [role="switch"]').nth(i);
    let apres = await lireEtat(s2);
    for (let k = 0; k < 30 && apres === avant; k++) { await pg.waitForTimeout(100); apres = await lireEtat(s2); }
    dit(libre && avant != null && avant !== apres, `${T} interrupteur « ${nom} » : cliquable, et le clic change son état`, `${avant} → ${apres}${libre ? '' : ' · RECOUVERT par ' + dessus}`);
    await s2.click({ timeout: 4000 }).catch(() => {}); await accord();
    await pg.waitForTimeout(350);
  }
  return vus;
}

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const mobile = vp.width < 600;
      // (15 nov.) Téléphone : chaque catégorie (src/parametres/categories.js) ; ordinateur : la page entière, deux fois.
      // (13 déc.) onze catégories (src/parametres/categoriesV4.js) : « E-mails » et « Rangement » ont la leur ; « donnees » (ex securite-donnees).
      // (6 déc., Julien : « réorganise ») huit catégories par geste + Mon compte ; la réception des e-mails est dans « Comptes et plateformes ».
      const VUES = (mobile ? ['plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'donnees', 'aide', 'compte'] : ['reglages', 'compte'])
        .filter((v) => !process.env.RP_VUES || process.env.RP_VUES.split(',').includes(v));   // (16 nov.) RP_VUES=aide : une vue seulement
      for (const vue of VUES) {
        const T = `${vp.width} px · ${vue === 'compte' ? 'Mon compte' : vue === 'reglages' ? 'Réglages' : vue}`;
        console.log(`\n── ${T}`);
        await essaie(T, async () => {
          const { ctx, pg, erreurs } = await ouvrir(nav, vp, vue);
          const m = await mesurer(pg, mobile);
          if (SHOTS) {
            await pg.screenshot({ path: path.join(SHOTS, `reglages-${vue}-${vp.width}-ecran.png`), timeout: 120000 });
            const haut = await pg.evaluate(() => Math.ceil((document.querySelector('.vrm-set') || document.body).getBoundingClientRect().height + 300));
            await pg.setViewportSize({ width: vp.width, height: Math.min(Math.max(haut, vp.height), 9000) }); await pg.waitForTimeout(400);
            await pg.screenshot({ path: path.join(SHOTS, `reglages-${vue}-${vp.width}.png`), timeout: 120000 });
            await pg.setViewportSize(vp); await pg.waitForTimeout(300);
          }
          dit(!m.tombe && erreurs.length === 0, `${T} : l’écran s’affiche, sans erreur d’app`, erreurs.join(' | ').slice(0, 160));
          dit(m.deb <= 1, `${T} : aucun débordement horizontal`, `${m.deb} px`);
          dit(m.disposition === (mobile ? 'telephone' : 'ordinateur'), `${T} : disposition ${mobile ? 'téléphone (sous-écrans)' : 'ordinateur (tout déplié)'}`, String(m.disposition));
          if (mobile) {
            dit(m.petites.length === 0, `${T} : aucune cible tactile de moins de 44 px`, m.petites.slice(0, 6).join(' · '));
          }
          // Depuis le 28 oct. (77633d9, « Clarifier les paramètres ») les panneaux longs
          // s'ouvrent dans un écran dédié AUSSI sur ordinateur : la liste reste courte.
          dit(m.sous.length >= (mobile ? 1 : 3) && m.panneauxVisibles === 0,   /* (4 déc., A4) « E-mails » : ses rangées ouvrent une feuille ou l'écran E-mails, aucun panneau long */ `${T} : les panneaux longs sont derrière un chevron (rien de déplié sur la liste)`, `${m.sous.length} sous-écrans · ${m.panneauxVisibles} panneau(x) visible(s)`);
          const n = await interrupteurs(pg, T);
          if (vue === 'reglages') dit(n >= 3, `${T} : les interrupteurs de la page sont là (sombre, stream, alertes)`, `${n} vu(s)`);
          if (vue === 'apparence') {
            // (11 déc., v4) « sombre » est un choix (pilules, un seul coché) ; les interrupteurs du stream sont dans « Quand tu filmes ».
            const pil = pg.locator('.vrm-set [data-apparence-choix] [role="radio"]:visible'), np = await pil.count(), etats = async () => JSON.stringify(await pil.evaluateAll((l) => l.map((e) => e.getAttribute('aria-checked'))));
            const p0 = np ? await etats() : ''; let p1 = p0;
            if (np >= 2) { const k = await pil.evaluateAll((l) => l.findIndex((e) => e.getAttribute('aria-checked') !== 'true')); await pil.nth(k).click({ timeout: 8000 }); await pg.waitForTimeout(900); p1 = await etats(); }
            dit(np >= 2 && p1 !== p0 && (p1.match(/"true"/g) || []).length === 1, `${T} : le choix clair / sombre est là, un toucher le change`, `${p0} → ${p1}`);
            dit(m.sous.includes('quand-filmes'), `${T} : « Quand tu filmes » (les interrupteurs du stream) est là`, m.sous.join(','));
          }
          // (1er nov.) Revue « logique et simple » : chaque ligne dit ce qu'elle porte.
          if (vue === 'reglages' || vue === 'argent' || vue === 'emails') {   // (13 déc.) la réception des e-mails a sa catégorie ;   // (6 déc.) la réception des e-mails est dans « Comptes et plateformes »
            const r = await pg.evaluate(() => {
              const m = document.querySelector('[data-reglage-masques]');
              const g = document.querySelector('[data-reglage-regime]');
              return {
                masques: m ? m.innerText : null,
                regime: g ? g.getAttribute('data-reglage-regime') : null,
                regimeVal: g ? ((g.querySelector('.vrm-set-val') || {}).innerText || '').trim() : null,
                // (1er nov.) « Import des emails » n'agit que pour la boîte du PROPRIÉTAIRE de
                // l'installation : chez un vendeur (ABO.proprietaire false) il n'est pas
                // proposé ; s'il l'est, il vit à côté de la réception des emails.
                // (9 nov.) Depuis le 6 nov. « E-mails » a son groupe (« Mes e-mails ») : on juge
                // que l'import est dans le MÊME groupe que la réception, quel que soit son nom.
                importAvecEmails: (() => { const a = document.querySelector('[data-sous-ouvrir="adresses"]'); const g = a && a.closest('[data-groupe-reglages]'); const i = document.querySelector('[data-sous-ouvrir="import"]'); return !!g && (!i || g.contains(i)); })(),
                importVendeur: !!document.querySelector('[data-sous-ouvrir="import"]'),
              };
            });
            // Une vente ne se masque plus (29 oct.) : la ligne ne parle que des achats.
            if (vue !== 'emails') dit(r.masques != null && /achat/i.test(r.masques) && !/vente/i.test(r.masques), `${T} : la ligne des masqués ne promet plus de « ventes » masquées`, String(r.masques).replace(/\s+/g, ' '));
            // Le régime n'est jamais deviné : pas choisi ⇒ la ligne le DIT à droite.
            if (vue !== 'emails') dit(r.regime === 'aucun' && !!r.regimeVal, `${T} : le régime fiscal pas choisi se voit sur sa ligne`, `${r.regime} · « ${r.regimeVal} »`);
            if (vue !== 'argent') dit(r.importAvecEmails, `${T} : l’import des emails est rangé avec la réception des emails`);
            if (vue !== 'argent') dit(!r.importVendeur, `${T} : l’import des emails (boîte du propriétaire seulement) n’est pas proposé à un vendeur`);
          } else if (vue === 'compte') dit(m.sous.includes('mon-profil'), `${T} : « Photo et prénom » est là`, m.sous.join(','));
          // Chaque sous-écran : rendu, sans débordement (ni petite cible au doigt), puis retour.
          {
            for (const id of m.sous) {
              await pg.locator(`[data-sous-ouvrir="${id}"]`).first().click();
              await pg.waitForTimeout(700);
              const s = await mesurer(pg, true);
              // (11 déc., v4) Au téléphone le titre d'un sous-écran est celui de la barre (`.n-v3-titre`) ; à l'ordinateur, `.vrm-set-sous-h`.
              const titre = s.titre;
              if (SHOTS) {
                const haut = await pg.evaluate(() => Math.ceil((document.querySelector('.vrm-set') || document.body).getBoundingClientRect().height + 300));
                await pg.setViewportSize({ width: vp.width, height: Math.min(Math.max(haut, vp.height), 6000) }); await pg.waitForTimeout(300);
                await pg.screenshot({ path: path.join(SHOTS, `reglages-${vue}-${vp.width}-sous-${id}.png`), timeout: 120000 });
                await pg.setViewportSize(vp); await pg.waitForTimeout(200);
              }
              dit(!s.tombe && s.deb <= 1 && s.panneauxVisibles === 1 && !!titre, `${T} › « ${titre} » : un seul panneau, sans débordement`, `déb ${s.deb} · ${s.panneauxVisibles} panneau(x)`);
              if (mobile) dit(s.petites.length === 0, `${T} › « ${titre} » : aucune cible de moins de 44 px`, s.petites.slice(0, 6).join(' · '));
              // §7 : le titre du sous-écran ne se redit pas juste dessous (« Sécurité des
              // données » ×2, revue du 17 oct.). On compte les TITRES RENDUS égaux au titre :
              // éléments visibles (un titre caché par CSS ne compte pas), le plus profond qui
              // porte le texte, hors bouton ou lien — un bouton qui porte le même mot est un
              // GESTE (« Fermer mon compte » s'ouvre en deux temps, exprès), pas un titre.
              const nTitre = await pg.evaluate((t) => {
                const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const st = getComputedStyle(e); return st.visibility !== 'hidden' && st.display !== 'none' && !e.closest('[hidden]'); };
                const egal = (e) => (e.innerText || '').trim() === t.trim();
                // (le titre de la barre du téléphone est hors de `.vrm-set` : on compte dans tout l'écran, sans le sommaire ni les barres de navigation)
                const lu = (e) => { const q = e.getBoundingClientRect(); return !(q.width <= 2 && q.height <= 2) && !e.closest('.vrm-sr, .vrm-sr-seul'); };
                return [...document.querySelectorAll('.vrm-set *, .n-v3-titre, .n-v3-titre *, .n-v3-titre-dessous, .n-v3-titre-dessous *')].filter((e) => egal(e) && vis(e) && lu(e) && ![...e.children].some(egal) && !e.closest('button, a, summary, nav, .vrm-pm-sommaire')).length;
              }, titre);
              dit(nTitre === 1, `${T} › « ${titre} » : le titre n’est écrit qu’une fois`, `${nTitre} fois`);
              // (1er nov.) Le serveur n'a pas dit combien d'appareils sont abonnés : la ligne
              // ne doit pas laisser croire que CET appareil l'est (au-dessus de « Activer »).
              if (id === 'push') {
                const t = await pg.evaluate(() => (document.querySelector('[data-sous-ecran="push"]') || {}).innerText || '');
                const ligneSrv = (t.match(/Serveur prêt à envoyer[^\n]*/) || [''])[0];
                dit(!!ligneSrv && (!/·/.test(ligneSrv) || /·\s*\d+ appareils? abonnés? en tout/.test(ligneSrv)), `${T} › « ${titre} » : aucun « appareil abonné » sans un nombre LU`, ligneSrv);
              }
              // (11 déc., v4) La photo de profil vit dans « Photo et prénom » : jugée là.
              if (id === 'mon-profil') {
                const p = await pg.evaluate(() => {
                  const c = document.querySelector('[data-photo-profil]');
                  const ent = document.querySelector('[data-profil-compte] .vrm-set-avatar');
                  const lettre = (e) => (e ? e.innerText : '').trim().slice(0, 1);
                  // (5 nov., chantier H) La photo se change DANS la carte du profil (`data-photo-profil="nu"`) :
                  // un seul avatar, celui de l'en-tête — la règle « même lettre » devient « une seule lettre ».
                  const nu = c && c.getAttribute('data-photo-profil') === 'nu';
                  return c ? { double: !!c.closest('.vrm-set-liste'), nu, dansProfil: !!c.closest('[data-profil-compte]'), lettre: nu ? lettre(ent) : lettre(c.querySelector('span')), tete: lettre(ent) } : null;
                });
                dit(!!p && !p.double, `${T} : la photo de profil n’est pas enfermée dans une seconde carte`, JSON.stringify(p));
                dit(!!p && !!p.tete && p.lettre === p.tete && (!p.nu || p.dansProfil), `${T} : la photo de profil a la même lettre de repli que l’en-tête (une seule, dans la carte du profil)`, JSON.stringify(p));
              }
              const nI = await interrupteurs(pg, `${T} › ${titre}`);
              if (id === 'quand-filmes') dit(nI >= 2, `${T} › « ${titre} » : ses interrupteurs sont là (fête, présentation, stream)`, `${nI} vu(s)`);
              await pg.locator('[data-sous-retour]').click();
              await pg.waitForTimeout(500);
              const r = await mesurer(pg, true);
              dit(r.sous.includes(id) && r.panneauxVisibles === 0, `${T} › « ${titre} » : le retour ramène à la liste`);
            }
          }
          dit(erreurs.length === 0, `${T} : toujours aucune erreur d’app après les gestes`, erreurs.join(' | ').slice(0, 160));
          await ctx.close();
        });
      }
    }
  } catch (e) { dit(false, 'banc', String(e && e.message || e).slice(0, 200)); }
  finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
