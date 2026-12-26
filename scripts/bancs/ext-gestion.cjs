// (26 déc., ro-gestion) LES PAGES « GESTION » DU PANNEAU : Comptabilité, Statistiques, Stock (Julien : « Compta c'est que ça »).
//  Le vrai panneau (harnais de grand-panneau.cjs), une base INVENTÉE, à 1440, 1280 et 390, en Pro, puis Starter :
//   · chaque montant montré = celui des règles de l'app (vrm-gestion-regles.js sur la même base), la cascade tombe juste ;
//   · choisir son statut, « J'ai déclaré », annuler, ouvrir un mois, changer d'année et de période, chercher un N° ;
//   · compte neuf : « — » et le geste, jamais « 0,00 € » ; lecture ratée : « — » ; Starter : les offres, aucune lecture ;
//   · rien ne déborde, 44 px au doigt, jamais « encaissé ».
//  node scripts/bancs/ext-gestion.cjs   VUES=1440,1280,390,neuf,starter   SHOTS=<dossier>   --prouve : chaque mutation ⇒ rouge
'use strict';
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const MUTATIONS = {
  minimum: ['vrm-gestion.js', "(p && t !== '—' ? T('ge_au_moins', { v: t }) : t)", 't'], cascade: ['vrm-gestion.js', "['achats', T('ge_c_achats'), k.achats == null ? null : -k.achats]", "['achats', T('ge_c_achats'), 0]"],
  neuf: ['vrm-gestion.js', "(c.lu ? '' : calculer())", "''"], declare: ['vrm-gestion.js', "geste({ action: 'gestionPoser', declare: n.declare }, 'declare')", "O.rendre()"],
  verrou: ['vrm-badge.js', "if (verrou9(k)) { vxPlus = false; ouvrirOffres8('pro', { sujet: k }); rendre(); return; }", ''],
};
if (process.argv.includes('--prouve')) {
  let ko = 0; const V = { neuf: 'neuf', verrou: 'starter' };
  for (const m of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUTATION: m, VUES: V[m] || '1440' }, encoding: 'utf8' }), rouge = r.status === 1 && /❌/.test(r.stdout); if (!rouge) ko++; console.log(`${rouge ? '✅' : '❌'} mutation « ${m} »${rouge ? ' : rouge' : ' : PASSÉE — ' + r.stdout.slice(-300) + r.stderr.slice(-300)}`); }
  process.exit(ko ? 1 : 0);
}
const { chromium } = require('playwright'), { base } = require('./_gestion-donnees.cjs');
const src = (f) => { let t = lire(f); const M = process.env.MUTATION && MUTATIONS[process.env.MUTATION]; if (M && M[0] === f) { if (t.split(M[1]).length !== 2) { console.log('mutation introuvable'); process.exit(2); } t = t.replace(M[1], () => M[2]); } return t; };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(__dirname, 'x.cjs')), src('vrm-badge.js'), "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-mails.js', 'vrm-accueil.js'].filter((f) => fs.existsSync(path.join(EXT, f))).map(src).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const G = new Function(lire('vrm-gestion-regles.js') + ';return __vrmGestionRegles;')(), D = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '..', '..', 'src/gestionExt/deltas.js')], bundle: true, write: false, format: 'iife', globalName: 'GD' }).outputFiles[0].text;
let rouges = 0; const ok = (c, m, d) => { if (!c) rouges++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const cts = (x) => (x == null ? '' : String(Math.round(x * 100)));
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const vue of (process.env.VUES || '1440,1280,390,neuf,starter').split(',')) {
    const L = Number(vue) || 1440, tel = L < 600, plan = vue === 'starter' ? 'extension' : 'pro', B = base(vue === 'neuf' ? 'neuf' : 'moyen', vue === 'neuf' ? { regime: null, rythme: null } : {});
    const LI = JSON.parse(JSON.stringify(LISTES)), an = LI.annonces.toutes, modele = an[0]; LI.annonces.toutes = vue === 'neuf' ? [] : Array.from({ length: 84 }, (_, i) => ({ ...modele, id: String(7100 + i), titre: B.lib.T[i % 10], num: i % 11 === 0 ? '' : String(120 + i), jours: (i * 7) % 130, prix: 20 + i % 60, achat: i % 4 ? 8 + i % 20 : null, statut: 'en_vente', photos: Array(1 + i % 5).fill('x') }));
    const t = await ouvrir(nav, { scheme: 'dark', largeur: L, hauteur: tel ? 844 : 900, mobile: tel, L: LI }), R = (f, x) => t.pg.evaluate(f, x), w = (n) => t.pg.waitForTimeout(n), err = []; t.pg.on('pageerror', (e) => err.push(e.message));
    await t.pg.route(/vinted\.net\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="#445"/></svg>' }));
    await R(([b, plan, D]) => {
      window.__env = []; window.__b = b; const GD = new Function(D + ';return GD')(), a = window.chrome.runtime.sendMessage, pro = plan === 'pro', offre = { etat: 'lu', plan, comptes: null, quotas: null, droits: { plateformes: ['vinted'], stock: pro, compta: pro, numerosVrm: pro, kops: pro }, prix: {}, at: Date.now() };
      window.chrome.runtime.sendMessage = (m, cb) => { window.__env.push(m); return a(m, cb ? (r) => {
        if (m.action === 'etat') r.offre = offre;
        if (m.action === 'offresCompte') r = { ok: true, connecte: true, plan, actif: true, statut: 'active', droits: offre.droits, grille: { extension: { ouvert: true, texte: '9,99 € par mois', limites: {} }, pro: { ouvert: true, texte: '19,99 € par mois', limites: {} } } };
        if (m.action === 'gestionLire') { if (window.__rate) r = { ok: false, code: 'lecture' }; else r = m.quoi === 'mois' ? { ok: true, m: b.pub ? b.pub.m : {} } : m.quoi === 'stats' ? { ok: true, s: b.s } : { ok: true, main: b.main, pub: b.pub ? { ...b.pub, m: undefined } : null, ext: b.ext }; }
        if (m.action === 'gestionPoser') { b.ext = GD.ligneAvecGeste(b.ext, { declare: m.declare || null, annuler: m.annuler || null, reglage: m.reglage || null }); r = { ok: true, ext: b.ext }; }
        cb(r); } : undefined); };
    }, [JSON.parse(JSON.stringify(B)), plan, D]);
    const clic = (s) => R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, s), lis = (s, a) => R(([s, a]) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); return e ? (a ? e.getAttribute(a) : e.innerText) : null; }, [s, a]);
    const onglet = async (k) => { if (tel) { await clic('[data-vx-plus]'); await w(250); } await clic(`.side6 .nav6:not(.tel7)[data-onglet-b="${k}"]`); await w(450); }, texte = () => R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('.corps6').innerText.replace(/[\u00a0\u202f\s]+/g, ' '));
    const forme = async (nom) => { const x = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, g = r.querySelector('.ge9'), c = g.getBoundingClientRect(); return { large: [...g.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > c.right + 1 || b.left < c.left - 1) && !e.closest('.ge-tip') && e.tagName !== 'P'; }).slice(0, 3).map((e) => e.className + ' ' + e.textContent.slice(0, 30)), doigt: [...g.querySelectorAll('button, a, summary, input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height < 43.5; }).slice(0, 3).map((e) => e.className + ' ' + e.textContent.slice(0, 30)) }; }), tx = await texte();
      ok(!x.large.length && (!tel || !x.doigt.length) && !/encaiss|undefined|NaN|\bge_\w|orange/i.test(tx), `${vue} · ${nom} : rien ne déborde${tel ? ', 44 px au doigt' : ''}, aucun mot interdit`, x);
      if (process.env.SHOTS) { const h = await R(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('.corps6'); return c.scrollHeight - c.clientHeight; }), H = tel ? 844 : 900; fs.mkdirSync(process.env.SHOTS, { recursive: true }); await t.pg.setViewportSize({ width: L, height: Math.min(6000, H + Math.max(0, h)) }); await w(350); await t.pg.screenshot({ path: path.join(process.env.SHOTS, `${vue}-${nom}.png`) }); await t.pg.setViewportSize({ width: L, height: H }); await w(150); } };
    const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
    await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await w(700); await clic('[data-vx-maj]'); await w(400);
    if (vue === 'starter') {
      for (const k of ['comptabilite', 'statistiques', 'stock']) { await onglet('ventes'); await R(() => { window.__env = []; }); await onglet(k); const v = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { offres: !!r.querySelector('[data-of8]'), page: !!r.querySelector('.ge9'), lu: window.__env.filter((m) => /^gestion/.test(m.action)).length }; }); ok(v.offres && !v.page && !v.lu, `Starter · ${k} : les offres, ni page, ni chiffre, ni lecture`, v); await clic('[data-of8-fermer]'); await w(200); }
      ok((await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 .nav6:not(.tel7) .cad9').length)) === 3, 'Starter : un cadenas sur les trois onglets'); ok(!err.length, 'aucune erreur', err); await t.pg.close(); continue;
    }
    // COMPTABILITÉ
    await onglet('comptabilite');
    if (vue === 'neuf') {
      const x = await texte(); ok(await lis('[data-ge-bloc="calculer"]', 'class') && !/0,00 €|au moins —/.test(x) && /—/.test(x), 'compte neuf : « Calculer », des « — », jamais 0,00 €', x.slice(0, 500));
      ok(await lis('[data-ge-choix="regime"]', 'role') && !(await lis('[data-ge-regime][aria-pressed="true"]')), 'compte neuf : le statut se choisit, aucun coché d’avance'); await forme('comptabilite');
      await clic('[data-ge-regime="micro"]'); await w(300); ok(!!(await lis('[data-ge-choix="rythme"]', 'role')), 'puis le rythme'); await clic('[data-ge-rythme="mensuel"]'); await w(300); ok((await lis('[data-ge-bloc="declarer"]', 'data-ge-etat')) === 'passu', 'puis l’échéance, montant « — »', await lis('[data-ge-bloc="declarer"]'));
      await onglet('statistiques'); ok(/Calculer/.test(await texte()), 'compte neuf · statistiques : « Calculer »'); await forme('statistiques'); await onglet('stock'); await forme('stock'); ok(!err.length, 'aucune erreur', err); await t.pg.close(); continue;
    }
    const c = G.modeleCompta({ main: B.main, pub: B.pub, ext: null }), Kc = c.cascade;
    ok(Number(await lis('[data-ge-ca]', 'data-ge-ca')) === c.prevision.ca && c.prevision.ca > 0, `${vue} : à déclarer ${c.prevision.ca} €`); ok((await lis('[data-ge-bloc="declarer"]')).replace(/[\u00a0\u202f]/g, ' ').includes(c.prevision.partiel ? 'au moins' : '€'), '  un minimum se dit « au moins »');
    ok(Number(await lis('[data-ge-total]', 'data-ge-total')) === c.total.ca && (await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ge-bloc="annee"] [data-ge-mois]').length)) === 12, `  l’année : ${c.total.ca} €, douze colonnes`);
    const cas = await R(() => Object.fromEntries([...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.ge-ca li')].map((l) => [l.getAttribute('data-r'), l.getAttribute('data-ge-cts')])));
    ok(cas.reste === cts(Kc.reste) && Object.entries(cas).filter(([k]) => k !== 'reste').reduce((s, [, v]) => s + Number(v), 0) === Number(cas.reste), `  du reçu au reste : ${Kc.reste} €, la somme tombe juste`, cas);
    ok((await lis('[data-ge-seuil="tva"]', 'data-ge-pct')) === String(c.seuils.tva.pct), `  seuils : TVA ${c.seuils.tva.pct} %`);
    if (c.aDater) ok((await lis('[data-ge-a-dater]', 'data-ge-a-dater')) === String(c.aDater.n), `  ${c.aDater.n} ventes sans date, dites`);
    await forme('comptabilite');
    const cible = c.prevision.mois[0]; await clic(`[data-ge-mois="${cible}"]`); await w(350); const m = G.modeleMois({ main: B.main, pub: B.pub, ym: cible });
    ok(Number(await lis('[data-ge-ventes]', 'data-ge-ventes')) === m.ventes.length && m.ventes.length > 0 && (await lis('[data-ge-v="mois-ca"] b')).replace(/\D/g, '') === cts(m.ca), `  ${cible} ouvert : ${m.ventes.length} ventes, ${m.ca} €`); await forme('mois');
    await R(() => { window.__env = []; window.__csv = null; const o = URL.createObjectURL; URL.createObjectURL = (x) => { x.text().then((y) => { window.__csv = y; }); return o.call(URL, x); }; }); await clic(`[data-ge-detail] [data-ge-csv]`); await w(400); const csv = await R(() => window.__csv); ok(csv && csv.trim().split('\r\n').length === m.ventes.length + 1, '  CSV du mois : une ligne par vente', csv && csv.slice(0, 200));
    await clic('[data-ge-declarer]'); await w(500); const env = await R(() => window.__env.filter((x) => x.action === 'gestionPoser')); ok(env.length === 1 && env[0].declare[cible].ids.length === m.ventes.length && (await lis('[data-ge-ca]', 'data-ge-ca')) !== String(c.prevision.ca), `  « J’ai déclaré » : ${m.ventes.length} ventes notées, l’écran passe au suivant`, env.length);
    await clic(`[data-ge-annuler="${cible}"]`); await w(400); ok(Number(await lis('[data-ge-ca]', 'data-ge-ca')) === c.prevision.ca, '  « Annuler » revient en arrière');
    await clic(`[data-ge-an="${c.annee - 1}"]`); await w(350); const c0 = G.modeleCompta({ main: B.main, pub: B.pub, annee: c.annee - 1 }); ok(Number(await lis('[data-ge-total]', 'data-ge-total')) === c0.total.ca, `  ${c.annee - 1} : ${c0.total.ca} €`);
    // STATISTIQUES
    await onglet('statistiques'); const s = G.modeleStats({ s: B.s, P: { type: 'annee', annee: c.annee } }), n = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ge-graphe]')].map((x) => x.getAttribute('data-ge-graphe')));
    ok(new Set(n).size >= 10 && (await lis('[data-ge-v="vendu"] b')).replace(/\D/g, '') === String(s.c) && (await lis('[data-ge-v="ventes"] b')).replace(/\D/g, '') === String(s.n), `${vue} : ${n.length} graphiques, ${s.c / 100} € vendus, ${s.n} ventes`, n); await forme('statistiques');
    await clic('[data-ge-p="mois"]'); await w(300); await clic('[data-ge-va="-1"]'); await w(300); const d = new Date(), sm = G.modeleStats({ s: B.s, P: { type: 'mois', annee: new Date(d.getFullYear(), d.getMonth() - 1, 1).getFullYear(), mois: new Date(d.getFullYear(), d.getMonth() - 1, 1).getMonth() } }); ok((await lis('[data-ge-v="vendu"] b')).replace(/\D/g, '') === String(sm.c), '  le mois d’avant : son total');
    await clic('[data-ge-p="tout"]'); await w(300); const st = G.modeleStats({ s: B.s, P: { type: 'tout' } }); ok((await lis('[data-ge-v="ventes"] b')).replace(/\D/g, '') === String(st.n) && st.n === B.ventes.length, `  depuis le début : ${st.n} ventes`);
    // STOCK
    await onglet('stock'); ok((await lis('[data-ge-v="en-vente"] b')) === '84' && (await lis('[data-ge-v="numerotes"] b')) === '76', `${vue} : 84 en vente, 76 numérotés`, await lis('.ge-k')); await forme('stock');
    await clic('[data-ge-filtre="sans"]'); await w(250); ok((await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ge-num]')].every((x) => x.getAttribute('data-ge-num') === ''))) === true, '  « Sans numéro » : eux seuls');
    await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ge-cherche]'); e.focus(); e.value = '0135'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await w(300); ok((await lis('[data-ge-num]', 'data-ge-num')) === '135', '  le N° « 0135 » trouve le 135 en premier', await lis('.ge-st'));
    if (vue === '1440') { await R(() => { window.__rate = true; }); await onglet('comptabilite'); await R(() => { globalThis.VRM_GESTION.oublier(); }); await onglet('stock'); await onglet('comptabilite'); await w(200); const x = await texte(); ok((await lis('[data-ge-pas-lu]')) === '—' && !/\d,\d\d €/.test(x), '  lecture ratée : « — » et « Relire », aucun montant', x.slice(0, 200)); }
    ok(!err.length, `${vue} : aucune erreur`, err); await t.pg.close();
  }
  await nav.close(); console.log(rouges ? `\n❌ ${rouges} rouge(s)` : '\n✅ pages Gestion : tout vert'); process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
