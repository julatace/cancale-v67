// ════════════════════════════════════════════════════════════════════════════
//  LE PASSAGE À 2027 DANS ARGENT (1er janv. 2027) — données INVENTÉES, vrai `dist/`, horloge posée par ce banc.
//  Chaque chiffre est recalculé À PART (ci-dessous, sans une ligne de l'app) et comparé au carré de l'écran, au centime :
//    J1 janvier : vendu (jour de la VENTE), reçu (jour du VERSEMENT), à l'heure de Paris — une vente payée le 31 déc. à 23 h 30 UTC est de janvier ;
//    J2 décembre, choisi dans la liste des mois : ses propres chiffres, jamais ceux de janvier ;
//    J3 l'année 2027 : seulement 2027 ; J4 « Depuis le début » : tout ;
//    J5 le bénéfice du mois = reçu − achats, sur les ventes finalisées au prix connu ;
//    V1 une base vide au 1er janvier : « Aucune vente », jamais « Pas encore calculé » ni « — » pour le reçu ;
//    P1 dès la première ouverture (rien de publié) : à aucun instant l'écran ne dit « Pas encore calculé » avant le vrai chiffre.
//    (règle du 1er janv.) pendant les 2 premières secondes de l'écran, une valeur ou un gabarit, jamais ces mots ; passé 2 s, « — » avec la raison et
//    le geste est PERMIS (machine lente) : V1 et P1 jugent la première seconde et demie (l'écran compte depuis son montage, avant que les carrés se voient), le chiffre final est jugé à part (J1, V1).
//    node scripts/bancs/argent-2027.cjs            (HEURES=…,… · LARGEURS=390,1512 · BANC_DIST=… · SHOTS=…)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const HEURES = (process.env.HEURES || '2026-12-31T23:40:00Z,2027-01-12T10:00:00Z').split(',');
if (!process.env.FAUSSE_HEURE) {   // une horloge par processus : chaque heure se joue dans le sien, en même temps
  const { spawn } = require('child_process');
  const W = (process.env.LARGEURS || '390,1512').split(',');
  Promise.all(HEURES.flatMap((h) => W.map((w) => [h, w])).map(([h, w], i) => new Promise((ok) => { const p = spawn(process.execPath, ['-r', require.resolve('./_horloge-fausse.cjs'), __filename], { env: { ...process.env, FAUSSE_HEURE: h, LARGEUR: w, ...(process.env.BANC_PORT ? { BANC_PORT: String(+process.env.BANC_PORT + i), PORT: String(+process.env.BANC_PORT + i) } : {}) }, stdio: ['ignore', 'pipe', 'inherit'] });
    let t = ''; p.stdout.on('data', (x) => { t += x; }); p.on('close', (c) => { console.log(t.trim()); ok(c); }); }))).then((r) => { console.log(r.every((c) => c === 0) ? '✅ tout vert' : '❌ rouge'); process.exit(r.every((c) => c === 0) ? 0 : 1); });
  return;
}
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs');
const { deVentes } = require('./_monde-argent-v20.cjs');
const W = Number(process.env.LARGEUR || 390), H = process.env.FAUSSE_HEURE;
let ko = 0; const dit = (ok, quoi, d) => { if (!ok) ko++; console.log(`${ok ? '✓' : '✗'} ${H.slice(0, 16)} ${W} · ${quoi}${ok ? '' : ' — ' + JSON.stringify(d)}`); };
const T = (s) => Date.parse(s), now = Date.now();
const VENTES = [
  { prix: 40.10, vendu: T('2026-10-03T10:00:00Z'), verse: T('2026-10-12T10:00:00Z'), achat: 15, frais: 0 },
  { prix: 61.35, vendu: T('2026-12-05T10:00:00Z'), verse: T('2026-12-14T10:00:00Z'), achat: 20.5, frais: 0 },
  { prix: 72.20, vendu: T('2026-12-20T10:00:00Z'), verse: T('2026-12-31T22:30:00Z'), achat: 30, frais: 0 },   // 23 h 30 à Paris : décembre
  { prix: 53.45, vendu: T('2026-12-22T10:00:00Z'), verse: T('2026-12-31T23:30:00Z'), achat: 21, frais: 0 },   // 0 h 30 à Paris : janvier
  { prix: 88.00, vendu: T('2026-12-31T23:10:00Z'), verse: null },                                             // vendue le 1er janvier à Paris
  { prix: 19.99, vendu: T('2026-12-31T22:50:00Z'), verse: null },                                             // vendue le 31 décembre à Paris
  { prix: 35.60, vendu: T('2027-01-03T10:00:00Z'), verse: T('2027-01-10T10:00:00Z'), achat: 12, frais: 0 },
].filter((v) => v.vendu <= now).map((v) => ({ ...v, verse: v.verse != null && v.verse <= now ? v.verse : null }));
// ── Le calcul à part : le mois de Paris, en centimes. ──
const moisParis = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).format(new Date(t)).slice(0, 7);
const c = (x) => Math.round(x * 100);
const vendu = (k) => VENTES.filter((v) => moisParis(v.vendu).startsWith(k)).reduce((t, v) => t + c(v.prix), 0);
const recu = (k) => VENTES.filter((v) => v.verse != null && moisParis(v.verse).startsWith(k)).reduce((t, v) => t + c(v.prix), 0);
const benef = (k) => VENTES.filter((v) => v.verse != null && moisParis(v.verse).startsWith(k)).reduce((t, v) => t + c(v.prix) - c(v.achat), 0);
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  const ouvrir = async (b) => { b.garderEcritures = true; const o = await P.ouvrir(nav, { W, sombre: true, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette });
    // Le mouchard : chaque texte de la case Bénéfice et du carré Reçu depuis la première image.
    await o.pg.addInitScript(() => { window.__dits = []; const f = () => { const t = [...document.querySelectorAll('[data-arg-calculer], [data-arg-raison="publication"]')].filter((x) => x.getClientRects().length).map((x) => x.textContent); const r = document.querySelector('[data-q4-cle="recu"] b'); if (r && r.textContent.trim() === '—') t.push('Reçu —'); if (!window.__t0 && document.querySelector('[data-q4-cle="recu"]')) window.__t0 = performance.now(); if (window.__t0 && performance.now() - window.__t0 > 1500) return; for (const x of t) if (!window.__dits.includes(x)) window.__dits.push(x); }; new MutationObserver(f).observe(document, { subtree: true, childList: true, characterData: true }); });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' }); return o; };
  const lire = (pg) => pg.evaluate(() => { const q = (k) => { const e = document.querySelector(`[data-q4-cle="${k}"]`); return e && e.dataset.q4C !== '' ? Number(e.dataset.q4C) : null; };
    const h = [...document.querySelectorAll('.n-v4-chiffre, [data-arg-benefice], .n-v4a-heros, .n-v4-col')].map((x) => x.innerText).join('\n').match(/Bénéfice en [^\n]*\n+([^\n]*)\n?\s*(€?)/); return { vendu: q('vendu'), recu: q('recu'), benef: h ? h[1] + h[2] : '' }; });
  const enC = (t) => { const x = String(t).replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.'); return x === '' ? null : Math.round(Number(x) * 100); };
  const attendre = async (pg, f) => { let x; for (let i = 0; i < 50; i++) { x = await lire(pg); if (f(x)) return x; await pg.waitForTimeout(400); } return x; };
  const juger = async (pg, nom, k) => { const v = { vendu: vendu(k), recu: recu(k), benef: benef(k) }, ok = (x) => x.vendu === v.vendu && x.recu === v.recu && (v.recu ? enC(x.benef) === v.benef : /Aucune vente/.test(x.benef)), x = await attendre(pg, ok); dit(ok(x), `${nom} : vendu ${v.vendu / 100}, reçu ${v.recu / 100}, bénéfice ${v.benef / 100} — au centime`, { ecran: x, aPart: v }); };
  {
    const { ctx, pg, erreurs } = await ouvrir(deVentes(VENTES));
    await juger(pg, 'J1 · J5 janvier 2027', '2027-01');
    const dits = await pg.evaluate(() => window.__dits); dit(!dits.length, 'P1 première ouverture : jamais « Pas encore calculé » ni « Reçu — » avant le vrai chiffre', dits);
    if (process.env.SHOTS) await pg.screenshot({ path: `${process.env.SHOTS}/j-${H.slice(0, 10)}-${W}.png`, fullPage: true });
    const sel = await pg.evaluate(() => { const s = [...document.querySelectorAll('.vrm-main select')].find((x) => [...x.options].some((o) => o.value === '2026-12')); if (!s) return false; s.setAttribute('data-banc-mois', ''); return true; });
    if (sel) { await pg.selectOption('[data-banc-mois]', '2026-12'); await juger(pg, 'J2 décembre 2026', '2026-12'); } else dit(false, 'J2 le choix du mois propose décembre 2026');
    await pg.locator('button:visible, [role=tab]:visible').filter({ hasText: /^\s*Année\s*$/ }).first().click(); await juger(pg, 'J3 année 2027', '2027');
    await pg.locator('button:visible, [role=tab]:visible').filter({ hasText: /^\s*Depuis le début\s*$/ }).first().click();
    const tot = vendu('20'); let t = null; for (let i = 0; i < 30; i++) { t = await pg.evaluate(() => { const m = ((document.querySelector('[data-arg-v4-vue="tout"]') || {}).innerText || '').match(/([\d\s\u202f\u00a0]+,\d\d)\s*€/); return m ? m[1] : null; }); if (enC(t) === tot) break; await pg.waitForTimeout(400); }
    dit(enC(t) === tot, `J4 depuis le début : ${tot / 100}`, t);
    dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 2)); await ctx.close();
  }
  {
    const { ctx, pg } = await ouvrir(deVentes([]));
    const x = await attendre(pg, (y) => y.recu === 0 && /Aucune vente/.test(y.benef)); const dits = await pg.evaluate(() => window.__dits);
    dit(x.recu === 0 && x.vendu === 0 && /Aucune vente/.test(x.benef), 'V1 base vide : 0 lu, « Aucune vente »', x);
    dit(!dits.length, 'V1 base vide : jamais « Pas encore calculé » en route', dits);
    await ctx.close();
  }
  {   // K1 : la base ne répond pas — Factures ne dit jamais « Rien à facturer » (rien n'a été lu) et propose de réessayer.
    const { ctx, pg } = await ouvrir(deVentes(VENTES)); await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    await pg.goto(`http://localhost:${P.PORT}/?tab=invoices`, { waitUntil: 'domcontentloaded' });
    let t = ''; for (let i = 0; i < 50; i++) { t = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText); if (/factures ne sont pas lues|Rien à facturer|Aucune facture/.test(t)) break; await pg.waitForTimeout(400); }
    dit(/factures ne sont pas lues/.test(t) && !/Rien à facturer|Aucune facture/.test(t), 'K1 base en panne : « Tes factures ne sont pas lues », jamais « Rien à facturer »', t.slice(0, 200)); await ctx.close();
  }
  await nav.close(); P.srv.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('✗ banc tombé — ' + e.message); process.exit(1); });
