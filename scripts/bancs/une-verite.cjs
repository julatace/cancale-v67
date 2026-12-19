'use strict';
// ═══════════════════════════════════════════════════════════════════════════
// BANC « UNE VÉRITÉ » (12 déc., lot une-verite) — un nom par écran, un verbe, un nombre partout
// ═══════════════════════════════════════════════════════════════════════════
// Le regard extérieur du 12 déc. : trois « Mes comptes », un « Prêt » vert à côté de « mets à jour », trois nombres « à régler »,
// « Rien pour l'instant » sous une alerte, Automatismes = une feuille sur une page vide, la loupe qui propose « Baisser » sur un
// article vendu, la fiche ouverte DERRIÈRE la loupe, l'île « Mis à jour » sur le titre, les vues
// d'un site sans le site. Chaque contrôle lit des data-* et des nombres, jamais un libellé (§6.4). Il ÉCHOUE sur le code d'avant
// (BANC_DIST=<dist d'avant>), et par mutation (docs/passation/2026-12-12-une-verite.md).
//   node scripts/bancs/une-verite.cjs                    (dist/ ; LARGEURS=390,1512 ; SHOTS=<dossier des captures>)
// Base : la démo v4 (_base-demo-v4.cjs), sombre ; une seule Chromium à la fois.
const path = require('path');
const fs = require('fs');
process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-une-verite');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const SEULS = (process.env.SEULS || '').split(',').filter(Boolean);
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };
const EXT_ATTENDUE = (() => { const m = /(?:export )?const EXT_ATTENDUE\s*=\s*['"]([\d.]+)['"]/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')); return m ? m[1] : '0.0.0'; })();
const cmpV = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };

function demo() { const b = fabriquerDemo(); b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' }; return b; }
// Les versions d'extension que la démo déclare (lignes `ext_appareil_*`) : la règle « toutes en retard ⇒ jamais Prêt » se juge dessus.
function versionsDemo(b) { const out = []; for (const [k, v] of Object.entries(b)) { if (!Array.isArray(v)) continue; for (const r of v) { if (r && /^ext_appareil_/.test(String(r.id || '')) && r.data) out.push(String(r.data.ver || r.data.version || '')); } } return out.filter(Boolean); }

// `reglages` : les clés de la ligne `vrm_reglages_auto` (celle que le panneau de l'extension écrit et que l'app relit).
async function ouvrir(nav, W, q, attente = 2500, reglages = null, sombre = true) {
  const b0 = demo(); if (reglages) b0.rows.push({ id: 'vrm_reglages_auto', data: { rev: 1, cles: reglages } });
  const o = await P.ouvrir(nav, { W, sombre, b: b0, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  await o.pg.goto(`http://localhost:${P.PORT}/${q}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg); await o.pg.waitForTimeout(attente);
  return o;
}
const vis = `(e)=>!!e&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'`;
const capt = async (o, nom) => { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }).catch(() => {}); };
const veut = (k) => !SEULS.length || SEULS.includes(k);

const CAS = {
  // 1. UN « Mes comptes » : vintedaccounts = la liste (et son « Ajouter ») ; adistance = un autre écran qui y renvoie.
  async comptes(nav, W) {
    const a = await ouvrir(nav, W, '?tab=vintedaccounts'); await capt(a, `comptes-${W}`);
    const ra = await a.pg.evaluate(() => ({ e: (document.querySelector('[data-ecran-comptes]') || {}).getAttribute?.('data-ecran-comptes') || null, ajout: document.querySelectorAll('[data-aj-ajouter]').length }));
    await a.ctx.close();
    const d = await ouvrir(nav, W, '?tab=adistance'); await capt(d, `adistance-${W}`);
    const rd = await d.pg.evaluate(() => ({ e: (document.querySelector('[data-ecran-comptes]') || {}).getAttribute?.('data-ecran-comptes') || null, vers: document.querySelectorAll('[data-adist-vers-comptes]').length, ajout: document.querySelectorAll('[data-aj-ajouter]').length }));
    await d.ctx.close();
    dit(ra.e === 'liste' && ra.ajout === 1, `[${W}] 1 « Mes comptes » (vintedaccounts) porte LA liste et UN « Ajouter »`, ra);
    dit(rd.e === 'distance' && rd.vers === 1 && rd.ajout === 0, `[${W}] 1 « À distance » n'est pas une 2e liste : une rangée vers Mes comptes, aucun « Ajouter »`, rd);
  },
  // 1 bis. (12 déc., décision de Julien) « Mes comptes » : un toucher de la RANGÉE ouvre le compte et ne change pas « dans mes
  // chiffres » ; un toucher de l'INTERRUPTEUR le change et n'ouvre rien ; l'interrupteur a son nom et une cible de 44 px. Clair et sombre.
  async compteRangee(nav, W) {
    for (const sombre of [false, true]) {
      const th = sombre ? 'sombre' : 'clair';
      const o = await ouvrir(nav, W, '?tab=vintedaccounts', 4000, null, sombre);
      const sel = '[data-v4-compte-rangee]:has(input[data-compte-totaux])';
      await o.pg.waitForSelector(sel, { timeout: 30000 }).catch(() => {});
      const etat = () => o.pg.evaluate((s) => { const r = document.querySelector(s); if (!r) return null; const i = r.querySelector('input[data-compte-totaux]');
        const p = [...document.querySelectorAll('[data-adist-page-compte]')].find((x) => x.getAttribute('data-adist-page-compte') && x.getClientRects().length);
        const lab = i.closest('label'); const b = (lab || i).getBoundingClientRect();
        return { cle: i.getAttribute('data-compte-totaux'), coche: i.checked, page: p ? p.getAttribute('data-adist-page-compte') : '', nom: i.getAttribute('aria-label') || '', h: Math.round(b.height), w: Math.round(b.width) }; }, sel);
      const e0 = await etat();
      if (!e0) { dit(false, `[${W}·${th}] 1b « Mes comptes » : une rangée connectée avec son interrupteur`, null); await o.ctx.close(); continue; }
      await capt(o, `comptes-rangee-${th}-${W}`);
      // Le toucher de la rangée : sur son titre (loin de l'interrupteur).
      const titre = o.pg.locator(`${sel} .n-rangee-titre`).first();
      if (W <= 743) await titre.tap().catch(() => titre.click().catch(() => {})); else await titre.click().catch(() => {});
      await o.pg.waitForTimeout(900);
      const e1 = await etat();
      dit(!!e1 && e1.coche === e0.coche && e1.page === e0.cle, `[${W}·${th}] 1b toucher la rangée OUVRE le compte et ne change pas « dans mes chiffres »`, { avant: e0, apres: e1 });
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(400);
      const retour = o.pg.locator('[data-adist-page-compte] button').first();
      if (e1 && e1.page) { const e = await etat(); if (e && e.page) await retour.click().catch(() => {}); await o.pg.waitForTimeout(600); }
      // Le toucher de l'interrupteur seul.
      const e2a = await etat();
      const sw = o.pg.locator(`${sel} input[data-compte-totaux]`).first();
      if (W <= 743) await sw.tap({ force: true }).catch(() => sw.click({ force: true }).catch(() => {})); else await sw.click({ force: true }).catch(() => {});
      await o.pg.waitForTimeout(700);
      const e2 = await etat();
      await capt(o, `comptes-interrupteur-${th}-${W}`);
      dit(!!e2 && !!e2a && e2.coche !== e2a.coche && !e2.page, `[${W}·${th}] 1b toucher l'interrupteur change « dans mes chiffres » et n'ouvre rien`, { avant: e2a, apres: e2 });
      dit(!!e2 && /chiffres/.test(e2.nom) && e2.h >= 44 && e2.w >= 44, `[${W}·${th}] 1b l'interrupteur a un nom et une cible ≥ 44 px`, e2 && { nom: e2.nom, h: e2.h, w: e2.w });
      // Retiré de ses chiffres, le compte reste dans la liste : un 2e toucher le remet.
      if (W <= 743) await sw.tap({ force: true }).catch(() => sw.click({ force: true }).catch(() => {})); else await sw.click({ force: true }).catch(() => {});
      await o.pg.waitForTimeout(700);
      const e3 = await etat();
      dit(!!e3 && !!e2a && e3.coche === e2a.coche && !e3.page, `[${W}·${th}] 1b retiré de ses chiffres, le compte reste listé et se remet d'un toucher`, e3);
      await o.ctx.close();
    }
  },
  // 2. Brancher VRM : jamais « prêt » avec une extension seulement trop ancienne ; une étape requise jamais « fait » après une « à faire ».
  async brancher(nav, W) {
    const o = await ouvrir(nav, W, '?tab=extension', 4000); await capt(o, `brancher-${W}`);
    const r = await o.pg.evaluate(() => ({ g: (document.querySelector('[data-br-global]') || {}).getAttribute?.('data-br-global') || null,
      e: [...document.querySelectorAll('[data-br-etape]')].map((x) => [x.getAttribute('data-br-etape'), x.getAttribute('data-br-etat'), x.getAttribute('data-br-raison')]) }));
    await o.ctx.close();
    const req = ['installer', 'connecter', 'comptes'].map((k) => (r.e.find((x) => x[0] === k) || [k, null, null]));
    let ordre = true; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (req[i][1] !== 'fait' && req[j][1] === 'fait') ordre = false;
    dit(!!r.g && req.every((x) => x[1]) && ordre, `[${W}] 2 une étape requise n'est jamais « Fait » après une étape « À faire »`, r.e);
    const vers = versionsDemo(demo()); const toutesVieilles = vers.length > 0 && vers.every((v) => cmpV(v, EXT_ATTENDUE) < 0);
    const ici = req[0][2] === 'ici' || req[0][2] === 'maj';
    dit(!toutesVieilles || ici || (r.g !== 'pret' && req[0][1] !== 'fait'), `[${W}] 2 extension(s) d'ailleurs toutes trop anciennes (${vers.join(',')} < ${EXT_ATTENDUE}) ⇒ ni « Prêt » ni « Extension · Fait »`, { global: r.g, installer: req[0] });
  },
  // 3. « N choses à régler » : le nombre d'Aide = celui de « Tout va bien ? » (un propriétaire).
  async aregler(nav, W) {
    const o = await ouvrir(nav, W, '?tab=settings&reglage=toutvabien', 3000);
    await o.pg.waitForSelector('[data-tvb-a-faire]', { timeout: 45000 }).catch(() => {});
    await o.pg.waitForTimeout(6000);   // les sondes répondent
    const nTvb = await o.pg.evaluate(() => { const e = document.querySelector('[data-tvb-a-faire]'); return e ? Number(e.getAttribute('data-tvb-a-faire')) : null; });
    await capt(o, `toutvabien-${W}`);
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
    await o.pg.waitForSelector('[data-categorie-ouvrir]', { timeout: 60000 }).catch(() => {}); await o.pg.waitForTimeout(1200);
    await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-categorie-ouvrir="aide"]')].find(v);e&&e.click()})()`);
    await o.pg.waitForTimeout(2500); await capt(o, `aide-${W}`);
    const aide = await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-reglages-alerte]')].find(v);return e?{n:e.getAttribute('data-a-regler')}:null})()`);
    await o.ctx.close();
    const nAide = aide ? aide.n : null;
    dit(nTvb !== null && (nTvb === 0 ? !aide : !!aide && nAide === String(nTvb)), `[${W}] 3 Aide dit le MÊME nombre « à régler » que « Tout va bien ? »`, { toutVaBien: nTvb, aide: nAide });
  },
  // 4. La cloche : sous une alerte réelle (l'en-tête), jamais « Rien pour l'instant ».
  async cloche(nav, W) {
    const o = await ouvrir(nav, W, '?tab=journee', 4000);
    await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-tete-cloche]')].find(v);e&&e.click()})()`);
    await o.pg.waitForSelector('[data-centre-notifs]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(4000); await capt(o, `cloche-${W}`);
    const r = await o.pg.evaluate(`(()=>{const v=${vis};const t=[...document.querySelectorAll('[data-centre-fraicheur]')].find(v);return {tete:!!(t&&t.innerText.trim()),vide:[...document.querySelectorAll('[data-centre-vide]')].filter(v).length,etat:(document.querySelector('[data-centre-notifs]')||{getAttribute:()=>null}).getAttribute('data-centre-etat')}})()`);
    await o.ctx.close();
    dit(!(r.tete && r.vide), `[${W}] 4 pas de « vide » sous une alerte réelle de la cloche${r.tete ? '' : ' (pas d’alerte dans cette base : rien à juger)'}`, r);
  },
  // 5. Automatismes — (17 déc., fusion #2066 + #2157) L'écran gardé est celui de #2157 (un interrupteur par automatisme, les
  // groupes du panneau + « Vendu ailleurs ») ; chaque contrôle de #2066 est gardé, sur sa forme : chaque automatisme dans SON
  // ordre (src/automatisations/regle.js), son état LU (jamais deviné), un geste « Régler » ; le dernier geste et l'arrêt venus du
  // journal (servi par la VRAIE route `lireJournal`, exécutée ici sur des lignes à la forme de la base), par SA clé de la liste
  // fermée (`data-auto-trace`) ; « Aujourd'hui » (le résumé du jour) ; toucher ⇒ LE journal filtré. Les messages aux favoris
  // (mode auto, côté serveur) : jamais « éteints » sans lecture.
  async automatismes(nav, W) {
    const RG = await import('file://' + path.join(__dirname, '..', '..', 'src', 'automatisations', 'regle.js'));
    const o = await ouvrir(nav, W, '?tab=automatisations', 3000); await capt(o, `automatismes-${W}`);
    const lireTypes = (pg) => pg.evaluate(`(()=>{const v=${vis};return {ecran:[...document.querySelectorAll('[data-ecran-automatismes]')].filter(v).length,types:[...document.querySelectorAll('[data-auto-cle]')].filter(v).map(e=>e.getAttribute('data-auto-cle')+':'+e.getAttribute('data-auto-etat-a')+':'+(e.getAttribute('data-auto-dernier')||'')+':'+(e.getAttribute('data-auto-trace')||'')),groupes:[...document.querySelectorAll('[data-auto-groupe]')].filter(v).map(e=>e.getAttribute('data-auto-groupe')),geste:[...document.querySelectorAll('[data-auto-regler]')].filter(v).length,anim:[...document.querySelectorAll('[data-ecran-automatismes] *')].filter(e=>{const c=getComputedStyle(e);return (c.animationName&&c.animationName!=='none')}).length}})()`);
    const r = await lireTypes(o.pg);
    await o.ctx.close();
    const ORDRE = RG.GROUPES.flatMap((g) => RG.AUTOMATISMES.filter((a) => a.groupe === g).map((a) => a.cle));
    const noms = r.types.map((t) => t.split(':')[0]);
    const ok = r.ecran === 1 && noms.length === ORDRE.length && noms.every((k, i) => k === ORDRE[i]) && r.types.every((t) => /^(on|off|passu)$/.test(t.split(':')[1]))
      && !/^favorisAuto:off:/.test(r.types.find((t) => t.startsWith('favorisAuto:')) || '') && JSON.stringify(r.groupes) === JSON.stringify(RG.GROUPES) && r.geste >= 1 && r.anim === 0;
    dit(ok, `[${W}] 5 Automatismes : chaque automatisme dans son ordre, son état lu, un « Régler », aucune animation`, r);
    // Des réglages POSÉS (les clés du panneau) + un JOURNAL servi par la vraie route : état et dernier geste de chacun.
    const S = await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'securite-compte.js'));
    const t = Date.now(), NAVX = 'abcdef0123456789', UIDV = '3150000000';   // le compte de la démo v4 (_base-demo-v4.cjs)
    const jr = await S.lireJournal({ userId: 'u', neutre: 'n',
      lireVendeur: async (c) => (/journal_vrm_/.test(c) ? [{ id: `journal_vrm_${UIDV}_${NAVX}`, e: [
        { t: t - 12 * 60000, s: 'message_acheteur', x: '900001', auto: 'av_msg_vente' },
        { t: t - 3 * 3600000, s: 'auto_arret', auto: 'offres_paliers', raison: 'captcha' }] }] : []),
      lireService: async (c) => (/ebay_tokens_automatismes/.test(c) ? [{ journal: [
        { at: t - 40 * 60000, moteur: 'baisse', itemId: '120000000001', num: '45', avantC: 6000, apresC: 5400, plancherC: 5000, etat: 'fait', raison: '', compte: 'principal' },
        { at: t - 30 * 60000, moteur: 'offres', itemId: '120000000002', num: '46', etat: 'saute', raison: 'sans-plancher', compte: 'principal' }],
        comptes: { principal: { reglages: { baisse: { actif: true }, offres: { actif: true } } } } }] : []) });
    const reg = { vinted_bleam: { comptes: { [UIDV]: { msgVente: { actif: true }, agent: { actif: false } } } }, vinted_offres_auto: false,
      vinted_offres_paliers: { actif: false }, vinted_baisse_regle: { comptes: { [UIDV]: { actif: false } } } };
    const b0 = demo(); b0.rows.push({ id: 'vrm_reglages_auto', data: { rev: 1, cles: reg } });
    const o2 = await P.ouvrir(nav, { W, sombre: true, b: b0, url: '/manifest.webmanifest', dsf: 1, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) },
      api: (u, q) => (/\/api\/compte\?mode=journal/.test(u) ? { ok: true, ...jr } : B.apiVolume(u, q)) });
    await o2.pg.goto(`http://localhost:${P.PORT}/?tab=automatisations`, { waitUntil: 'domcontentloaded' });
    await P.pret(o2.pg); await o2.pg.waitForTimeout(3000); await capt(o2, `automatismes-regles-${W}`);
    const t2 = await lireTypes(o2.pg);
    const de = (k) => t2.types.find((x) => x.startsWith(k + ':')) || '';
    const arret = await o2.pg.evaluate(() => (document.querySelector('[data-auto-trace="offres_paliers"]') || { getAttribute: () => null }).getAttribute('data-auto-arret'));
    dit(/^offres:off:/.test(de('offres')) && /^baisse:off:/.test(de('baisse')) && /^msgVente:on:\d+:av_msg_vente$/.test(de('msgVente'))
      && /^eval5:off:rien:av_eval5$/.test(de('eval5')) && /^favorisAuto:(off|passu):/.test(de('favorisAuto')) && arret === 'captcha',
      `[${W}] 5 réglages + journal : éteints / allumés lus, dernier geste daté par SA clé (après-vente), « rien fait encore », arrêt « vérification » dit`, { t: t2.types, arret });
    // Le résumé du jour : les gestes FAITS aujourd'hui (Paris), par automatisme — calculé ici par la même règle (un sauté n'en est pas un).
    const TB = await import('file://' + path.join(__dirname, '..', '..', 'src', 'automatisations', 'tableau.js'));
    const attendu = TB.resumeDuJour(jr).map((x) => x.cle + ':' + x.n);
    const vuJour = await o2.pg.evaluate(() => ({ etat: (document.querySelector('[data-auto-jour]') || { getAttribute: () => null }).getAttribute('data-auto-jour'),
      l: [...document.querySelectorAll('[data-auto-jour-cle]')].map((e) => e.getAttribute('data-auto-jour-cle') + ':' + e.getAttribute('data-auto-jour-n')) }));
    dit(vuJour.etat === (attendu.length ? 'lu' : 'rien') && JSON.stringify(vuJour.l) === JSON.stringify(attendu) && !vuJour.l.some((x) => x.startsWith('ebay_offres:')), `[${W}] 5 résumé du jour : chaque automatisme et son nombre de gestes faits aujourd’hui (un sauté n’en est pas un)`, { vuJour, attendu });
    // Toucher « Baisse de prix eBay » dans « Aujourd'hui » ⇒ LE journal (JournalVrm) filtré sur elle.
    await o2.pg.click('[data-auto-jour-cle="ebay_baisse"]').catch(() => {});
    await o2.pg.waitForSelector('[data-journal-auto="ebay_baisse"]', { timeout: 15000 }).catch(() => {});
    await o2.pg.waitForTimeout(1200); await capt(o2, `automatismes-journal-${W}`);
    const jf = await o2.pg.evaluate(() => ({ auto: (document.querySelector('[data-journal-auto]') || { getAttribute: () => null }).getAttribute('data-journal-auto'),
      lignes: [...document.querySelectorAll('[data-journal-auto] [data-journal-ligne]')].map((e) => e.getAttribute('data-journal-ligne') + ':' + e.getAttribute('data-journal-resultat')) }));
    dit(jf.auto === 'ebay_baisse' && jf.lignes.length === 1 && jf.lignes[0] === 'ebay_auto:ok', `[${W}] 5 toucher « Baisse de prix eBay » ⇒ LE journal filtré : ses seuls gestes`, jf);
    // La feuille d'un automatisme porte SA trace : « Messages après la vente » ⇒ « Dernier geste · … » ; la toucher ⇒ son journal filtré.
    await o2.pg.keyboard.press('Escape').catch(() => {}); await o2.pg.waitForTimeout(600);
    await o2.pg.click('[data-auto-cle="msgVente"] .n-rangee-corps, [data-auto-cle="msgVente"]').catch(() => {});
    await o2.pg.waitForSelector('[data-auto-trace-ligne="av_msg_vente"]', { timeout: 15000 }).catch(() => {});
    await o2.pg.waitForTimeout(800); await capt(o2, `automatismes-trace-${W}`);
    const tl = await o2.pg.evaluate(() => { const e = document.querySelector('[data-auto-trace-ligne="av_msg_vente"]'); return e ? e.innerText : null; });
    await o2.ctx.close();
    dit(tl && /12/.test(tl), `[${W}] 5 la feuille d’un automatisme dit SON dernier geste (il y a 12 min), par sa clé`, tl);
  },
  // 6. La loupe sur un article VENDU : ni Baisser, ni Republier, ni Publier partout, ni Au Stock ; Entrée ⇒ la fiche SEULE.
  async loupe(nav, W) {
    const o = await ouvrir(nav, W, '?tab=journee', 3000);
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: '12' })));
    await o.pg.waitForSelector('[data-recherche-panneau][data-recherche-pret="1"]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(3000); await capt(o, `loupe-${W}`);
    const r = await o.pg.evaluate(() => ({ ventes: [...document.querySelectorAll('[data-tout-vente]')].map((e) => e.getAttribute('data-tout-vente')),
      vendu: (document.querySelector('[data-recherche-vendu]') || { getAttribute: () => null }).getAttribute('data-recherche-vendu'),
      actions: [...document.querySelectorAll('[data-recherche-groupe="action"] [data-recherche-action]')].map((e) => e.getAttribute('data-recherche-action')) }));
    const VENTE = ['baisser-prix', 'republier-num', 'partout-num', 'stock-num'];
    dit(r.ventes.includes('vinted') && !!r.vendu && !r.actions.some((a) => VENTE.includes(a)) && r.actions.includes('vente-num'), `[${W}] 6 N°12 vendu : « Voir la vente » (et « Imprimer » s'il a un bordereau), aucune action d'article en vente`, r);
    // Entrée ⇒ la première ligne (la fiche) : la loupe se ferme, la fiche est seule.
    await o.pg.evaluate(() => { const l = document.querySelector('[data-tout-parcours], [data-tout-annonce], [data-tout-vente]'); if (l) l.click(); });
    await o.pg.waitForSelector('[data-fiche-paire]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(1500); await capt(o, `loupe-fiche-${W}`);
    const f = await o.pg.evaluate(`(()=>{const v=${vis};return {fiche:[...document.querySelectorAll('[data-fiche-paire]')].filter(v).length,loupe:[...document.querySelectorAll('[data-recherche-panneau]')].filter(v).length}})()`);
    await o.ctx.close();
    dit(f.fiche >= 1 && f.loupe === 0, `[${W}] 6 la fiche ouverte depuis la loupe est SEULE (la liste fermée, son Retour visible)`, f);
  },
  // 7. Le studio : retiré de ce lot (refait par #2024 sur la référence de Julien ; son banc le juge).
  // 8. L'île « Mis à jour » : jamais sur le titre ; jamais une capsule vide qui reste en se refermant.
  async ile(nav, W) {
    const o = await ouvrir(nav, W, '?tab=ventes', 500);
    const r = await o.pg.evaluate(async () => {
      const out = { vue: 0, surTitre: 0, capsuleVide: 0, prendToucher: 0 }; const t0 = performance.now(); let depuisFerme = null;
      while (performance.now() - t0 < 30000) {
        const ile = document.querySelector('.n-ile[data-temps-reel-neuf]');
        if (ile) { out.vue++;
          const ri = ile.getBoundingClientRect(); const cs = getComputedStyle(ile);
          if (cs.pointerEvents !== 'none' && Number(cs.opacity) > 0.05) out.prendToucher++;
          for (const h of document.querySelectorAll('h1')) { if (!h.getClientRects().length) continue; const rh = h.getBoundingClientRect();
            if (Math.min(ri.right, rh.right) - Math.max(ri.left, rh.left) > 4 && Math.min(ri.bottom, rh.bottom) - Math.max(ri.top, rh.top) > 4 && Number(cs.opacity) > 0.2) out.surTitre++; }
          if (ile.getAttribute('data-n-ile-phase') === 'ferme') { if (depuisFerme === null) depuisFerme = performance.now(); if (performance.now() - depuisFerme > 250 && Number(cs.opacity) > 0.3) out.capsuleVide++; } else depuisFerme = null;
        }
        await new Promise((x) => setTimeout(x, 40));
      }
      return out;
    });
    await capt(o, `ile-${W}`); await o.ctx.close();
    dit(r.surTitre === 0, `[${W}] 8 l'île « Mis à jour » ne couvre jamais le titre${r.vue ? '' : ' (pas apparue)'}`, r);
    dit(r.prendToucher === 0, `[${W}] 8 l'île « Mis à jour » ne prend aucun toucher (les boutons du haut restent touchables)`, r);
    dit(r.capsuleVide === 0, `[${W}] 8 en se refermant, l'île ne laisse pas de capsule grise vide`, r);
  },
  // 11. Le robot ne dit « Tout est à jour » que sur Aujourd'hui : ailleurs, la liste dit l'état de SA lecture. (Depuis #2006 le
  // repère du robot est invisible, sans hauteur : on juge ce qui est MONTRÉ — un repère qui prend de la place et n'est pas caché.)
  async robot(nav, W) {
    for (const t of ['ventes', 'achats', 'messages']) {
      const o = await ouvrir(nav, W, `?tab=${t}`, 9000); await capt(o, `robot-${t}-${W}`);
      const r = await o.pg.evaluate(`(()=>{const v=${vis};return [...document.querySelectorAll('[data-robot-ligne]')].filter(v).filter(e=>e.getAttribute('aria-hidden')!=='true'&&e.getBoundingClientRect().height>0).map(e=>e.getAttribute('data-robot-etat'))})()`);
      await o.ctx.close();
      dit(!r.includes('ajour'), `[${W}] 11 ${t} : le robot ne dit pas « Tout est à jour » au-dessus de la liste`, r);
    }
  },
  // 9. Les vues d'un site : l'écran demandé (plat_*) dit SON site et le filtre ; eBay sans compte : quoi + un geste.
  async sites(nav, W) {
    for (const s of ['leboncoin', 'vestiaire', 'ebay']) {
      const o = await ouvrir(nav, W, `?tab=plat_${s}`, 6000); await capt(o, `plat_${s}-${W}`);
      const r = await o.pg.evaluate(`(()=>{const v=${vis};return {tache:[...document.querySelectorAll('[data-tache-site]')].filter(v).map(e=>e.getAttribute('data-tache-site')),vue:[...document.querySelectorAll('[data-tache-vue-site]')].filter(v).map(e=>e.getAttribute('data-tache-vue-site'))}})()`);
      await o.ctx.close();
      dit(r.tache.length > 0 && r.tache.every((x) => x === s) && r.vue.includes(s), `[${W}] 9 ?tab=plat_${s} montre ${s} (et le dit)`, r);
    }
    const o = await ouvrir(nav, W, '?tab=ebay', 5000); await capt(o, `ebay-${W}`);
    const r = await o.pg.evaluate(`(()=>{const v=${vis};const z=document.querySelector('[data-ebe-relie]');return {relie:z?z.getAttribute('data-ebe-relie'):null,vide:[...document.querySelectorAll('[data-ebe-pas-relie-tete]')].filter(v).length,geste:[...document.querySelectorAll('[data-ebe-relier]')].filter(v).length}})()`);
    await o.ctx.close();
    dit(r.relie !== '0' || (r.vide === 1 && r.geste === 1), `[${W}] 9 eBay sans compte : une tête claire (#2022) et UN geste`, r);
  },
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const [k, f] of Object.entries(CAS)) {
    if (!veut(k)) continue;
    if (!nav.isConnected()) nav = await lancer();   // une machine chargée peut tuer le navigateur : le cas suivant repart
    try { await f(nav, W); } catch (e) { dit(false, `[${W}] ${k} : le banc a planté`, String(e && e.message || e).slice(0, 200)); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges. Captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
