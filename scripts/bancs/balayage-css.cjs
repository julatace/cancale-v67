// ════════════════════════════════════════════════════════════════════════════
//  BALAYAGE « TOUT CE QUI S'AFFICHE » (10 déc. 2026, lot chargement-rapide — retrait du CSS mort)
//
//  Un robot RAPIDE (il ne juge rien) dont le seul but est de faire RENDRE le plus d'états possible de l'app, pour que
//  `_css-collecte.cjs` (préchargé par `-r`) voie quels sélecteurs servent : chaque onglet connu (`?tab=`), défilé jusqu'en bas,
//  puis chaque élément touchable de l'écran (bouton, lien, rangée, segment, interrupteur…) touché UNE fois ; ce qu'il ouvre
//  (feuille, sous-page, menu) est exploré à son tour jusqu'à PROFONDEUR ; on revient (Échap, puis l'onglet).
//  Modes à part : sans session (vitrine, connexion), sans abonnement (aperçu flouté), base injoignable, hors ligne.
//  Vendeur INVENTÉ (_base-volume, pire réaliste), écritures interceptées, rien ne sort (garde réseau).
//    CSS_SELS=… CSS_VUS=… node -r ./scripts/bancs/_css-collecte.cjs scripts/bancs/balayage-css.cjs
//    VUE=tel-sombre|tel|ordi|ordi-sombre|tab|tab-sombre · RACINES=a,b · PROFONDEUR=2 · PAR_ETAT=40 · DUREE_MAX=s · MODES=1
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
B.VUES.tab = { W: 1024, H: 768, t: true, s: false }; B.VUES['tab-sombre'] = { W: 1024, H: 768, t: true, s: true };
const VUE = process.env.VUE || 'tel-sombre';
const PROF = Number(process.env.PROFONDEUR || 2);
const PAR_ETAT = Number(process.env.PAR_ETAT || 40);
const FIN = Date.now() + Number(process.env.DUREE_MAX || 3 * 3600) * 1000;
const TOUTES = ['journee', 'ventes', 'achats', 'annonces', 'compta', 'argent', 'argent_declarer', 'invoices', 'stats', 'messages', 'garage', 'menu', 'settings',
  'plat_ebay', 'plat_leboncoin', 'plat_vestiaire', 'plat_vinted', 'ebay_annonces', 'vinted_annonces', 'leboncoin', 'emails', 'colis', 'retraits', 'cat_bord', 'cat_ventes',
  'cat_msg', 'cat_annonces', 'cat_achats', 'catalog', 'stockvinted', 'inventory', 'litiges', 'semaine', 'trancher', 'masques', 'favoris', 'republier', 'extension',
  'dashboard', 'vintedaccounts', 'connexions', 'automatisations', 'communaute', 'collectif', 'parrainage', 'organisation', 'prixmarche', 'notifications', 'feedback',
  'comptabilite', 'sales', 'serveur', 'adistance'];
const RACINES = process.env.RACINES === '-' ? [] : process.env.RACINES ?process.env.RACINES.split(',') : TOUTES;

const DANS = () => {
  if (window.__bz) return;
  const Q = 'button,a[href],[role=button],[role=tab],[role=switch],[role=menuitem],[role=option],[role=checkbox],[role=radio],summary,select,input[type=checkbox],input[type=radio],[onclick]';
  const COUCHES = '.n-feuille,[role=dialog],[role=alertdialog],[aria-modal=true],[role=menu],[role=listbox]';
  const vis = (e) => { if (!e || !e.isConnected) return false; const b = e.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden],[inert],[aria-hidden=true]'); };
  const dessus = () => { const l = [...document.querySelectorAll(COUCHES)].filter((e) => { const b = e.getBoundingClientRect(); return vis(e) && b.width > 40 && b.height > 30; }); return l.length ? l[l.length - 1] : null; };
  const texte = (e) => String(e.getAttribute('aria-label') || e.innerText || e.textContent || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const fam = (e) => e.tagName + '|' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className || '').split(/\s+/).filter((c) => c && !/^(is-|est-|actif|active|on$|sel)/.test(c)).slice(0, 2).join('.');
  window.__bz = {
    couches: () => [...document.querySelectorAll(COUCHES)].filter(vis).length,
    ecran: () => (document.querySelector('#vrm-contenu') || {}).dataset?.ecran || location.search,
    recenser: (max) => {
      const top = dessus(); const racine = top || document.body;
      const l = [...racine.querySelectorAll(Q)].filter(vis);
      const zone = top || document.querySelector('#vrm-contenu') || document.body;
      for (const e of zone.querySelectorAll('div,li,span,tr,article,section,p,img')) { if (l.length > 400) break; if (!vis(e) || e.closest(Q)) continue; if (getComputedStyle(e).cursor !== 'pointer') continue; if (e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer') continue; l.push(e); }
      const parF = new Map(), out = [];
      document.querySelectorAll('[data-bz]').forEach((e) => e.removeAttribute('data-bz'));
      const tot = new Map(); for (const e of l) tot.set(fam(e), (tot.get(fam(e)) || 0) + 1);
      for (const e of l) { const f = fam(e); const n = parF.get(f) || 0; parF.set(f, n + 1); if (tot.get(f) > 12 && n >= 3) continue; /* une liste de données : les 3 premières */ if (/déconnex|se déconnecter|supprimer mon compte|tout supprimer/i.test(texte(e))) continue; out.push({ sig: f + '|' + texte(e) + '|' + n }); e.setAttribute('data-bz', String(out.length - 1)); if (out.length >= max) break; }
      return out;
    },
    toucher: (i) => { const e = document.querySelector(`[data-bz="${i}"]`); if (!e || !vis(e)) return false; try { e.scrollIntoView({ block: 'center' }); } catch (_) {} return true; },
    defiler: async () => { const ms = (t) => new Promise((r) => setTimeout(r, t)); const cs = [document.scrollingElement, ...document.querySelectorAll('#vrm-contenu, .vrm-main, .n-feuille, [data-defile]')].filter(Boolean); for (let k = 0; k < 8; k++) { for (const c of cs) c.scrollTop += 900; window.scrollBy(0, 900); await ms(120); } for (const c of cs) c.scrollTop = 0; window.scrollTo(0, 0); },
  };
};

(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  const base = B.pire(B.fabriquer({ volumeReel: true, qr: true, ventes: 260, achats: 160, annonces: 200 }));
  await B.bordereauxLisibles(base).catch(() => 0);
  let n = 0, finRacine = Infinity;
  // Un toucher a pu quitter l'app (un lien vers /aide, une page légale) ou la laisser sans écran : on la rouvre sur l'onglet.
  const ICI_ = ICI;
  const allerSur = async (pg, r, ms) => {
    const ok = await essai(() => pg.evaluate(() => location.pathname === '/' && !!document.querySelector('#vrm-contenu')));
    if (!ok) { await essai(() => pg.goto(`${ICI_}/?tab=${r}`, { waitUntil: 'domcontentloaded' })); await pg.waitForTimeout(5000); return; }
    await B.aller(pg, r, ms);
  };
  const PAR_RACINE = Number(process.env.PAR_RACINE || 300) * 1000;
  const essai = async (fn) => { try { return await fn(); } catch (e) { return null; } };
  async function session(mode) {
    const o = await B.ouvrir(nav, VUE, base, { erreursIgnorees: /./ });
    const { pg } = o;
    await pg.addInitScript(DANS);
    await pg.addInitScript(() => { try { window.open = () => null; window.print = () => {}; } catch (_) {} });
    if (mode === 'sans-session') await pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_sans_session', '1'); localStorage.removeItem('vrm_acces_direct'); localStorage.removeItem('vrm_session'); } catch (_) {} });
    if (mode === 'sans-abonnement') await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? '{"ok":true,"acces":false,"statut":"canceled","configure":true}' : '{"pret":true}' }));
    if (mode === 'api-muette') await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
    if (mode === 'api-en-panne') await pg.route('**/api/**', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    if (mode === 'injoignable')await pg.route('**/rest/v1/**', (r) => r.abort());
    return o;
  }
  async function explorer(pg, racine, chemin, prof) {
    if (Date.now() > FIN || Date.now() > finRacine) return;
    const els = (await essai(() => pg.evaluate((m) => window.__bz.recenser(m), PAR_ETAT))) || [];
    const ecran0 = await essai(() => pg.evaluate(() => window.__bz.ecran()));
    const c0 = await essai(() => pg.evaluate(() => window.__bz.couches()));
    for (let i = 0; i < els.length; i++) {
      if (Date.now() > FIN || Date.now() > finRacine) return;
      // l'état de départ (racine + chemin) : retrouvé avant chaque toucher
      let j = -1;
      for (let essaiN = 0; essaiN < 2 && j < 0; essaiN++) {
        const els2 = (await essai(() => pg.evaluate((m) => window.__bz.recenser(m), PAR_ETAT))) || [];
        j = els2.findIndex((x) => x.sig === els[i].sig);
        if (j < 0 && essaiN === 0) await revenir(pg, racine, chemin);
      }
      if (j < 0 || !(await essai(() => pg.evaluate((j) => window.__bz.toucher(j), j)))) continue;
      await essai(() => pg.locator(`[data-bz="${j}"]`).first().click({ timeout: 2500, force: true }));
      n++;
      await pg.waitForTimeout(550);
      const ecran1 = await essai(() => pg.evaluate(() => window.__bz.ecran()));
      const c1 = await essai(() => pg.evaluate(() => window.__bz.couches()));
      const neuf = ecran1 !== ecran0 || c1 > c0;
      if (neuf) {
        await essai(() => pg.evaluate(() => window.__bz.defiler()));
        if (prof < PROF) await explorer(pg, racine, [...chemin, els[i].sig], prof + 1);
      }
      await revenir(pg, racine, chemin, ecran0, c0);
    }
  }
  async function revenir(pg, racine, chemin, ecran0, c0) {
    for (let k = 0; k < 3; k++) { const c = await essai(() => pg.evaluate(() => window.__bz.couches())); const e = await essai(() => pg.evaluate(() => window.__bz.ecran())); if (e === ecran0 && c === c0) return; if (c > (c0 || 0)) { await essai(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(250); } else break; }
    const e = await essai(() => pg.evaluate(() => window.__bz.ecran())); const c = await essai(() => pg.evaluate(() => window.__bz.couches()));
    if (e === ecran0 && c === c0 && ecran0 !== undefined) return;
    await allerSur(pg, racine, 900);
    for (const sig of chemin) {
      const els = (await essai(() => pg.evaluate((m) => window.__bz.recenser(m), PAR_ETAT))) || [];
      const j = els.findIndex((x) => x.sig === sig); if (j < 0) return;
      await essai(() => pg.evaluate((j) => window.__bz.toucher(j), j));
      await essai(() => pg.locator(`[data-bz="${j}"]`).first().click({ timeout: 2500, force: true }));
      await pg.waitForTimeout(450);
    }
  }
  // 1. l'app connectée, chaque onglet
  {
    const { pg, ctx } = await session('normal');
    await B.demarrer(pg, ICI, 'journee');
    for (const r of RACINES) {
      if (Date.now() > FIN) break;
      const t0 = Date.now(); finRacine = t0 + PAR_RACINE;
      await allerSur(pg, r, 1400);
      await essai(() => pg.evaluate(() => window.__bz.defiler()));
      await explorer(pg, r, [], 1);
      console.log(`[${VUE}] ${r} : ${Math.round((Date.now() - t0) / 1000)} s, ${n} touchers`);
    }
    await ctx.close();
  }
  // 2. les modes à part (vitrine/connexion, sans abonnement, base injoignable, hors ligne)
  // (api-muette : la route du compte ne dit rien d'utile — abonnement « pas su », l'état que servent beaucoup de bancs ;
  //  api-en-panne : 500 partout.)
  if (process.env.MODES !== '0') for (const mode of String(process.env.MODES_LISTE || 'api-muette,sans-abonnement,sans-session,api-en-panne,injoignable,hors-ligne').split(',')) {
    if (Date.now() > FIN) break;
    const { pg, ctx } = await session(mode);
    await essai(() => pg.goto(`${ICI}/?tab=journee`, { waitUntil: 'domcontentloaded' }));
    await pg.waitForTimeout(6000);
    if (mode === 'hors-ligne') { await essai(() => ctx.setOffline(true)); await essai(() => pg.evaluate(() => window.dispatchEvent(new Event('offline')))); await pg.waitForTimeout(2500); }
    for (const r of mode === 'sans-session' ? [null] : ['journee', 'ventes', 'achats', 'annonces', 'compta', 'garage', 'messages', 'settings']) {
      finRacine = Date.now() + PAR_RACINE / 2; if (r) await B.aller(pg, r, 1400);
      await essai(() => pg.evaluate(() => window.__bz.defiler()));
      await explorer(pg, r || 'journee', [], mode === 'sans-session' ? 0 : PROF);
    }
    console.log(`[${VUE}] mode ${mode} : ${n} touchers`);
    await ctx.close();
  }
  console.log(`balayage ${VUE} : ${n} touchers`);
  await nav.close(); srv.close(); process.exit(0);
})();
