if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';   // l'écran que voient les vendeurs, jamais l'ancien rendu
require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  VOIR COMME — le propriétaire regarde VRM comme un client (23 déc. 2026). Julien : « mettre un mode gratuit, 9,99,
//  19,99 et 24,99, comme ça je vois comment le site est en fonction de toutes les offres, pour voir s'il y a pas de bug ».
//  Base INVENTÉE (design-passe). Le faux serveur de `mode=abonnement` applique la VRAIE règle (api/_lib/voir-comme.js +
//  droitsDuPlan) à l'en-tête que l'app envoie : sans en-tête ⇒ propriétaire ; avec ⇒ le client de la vue.
//    R  référence : propriétaire, ses sommes d'Aujourd'hui (vendu, porte-monnaie, indicateurs) ;
//    V  (31 déc.) vues Gratuit et Starter, sur le MÊME navigateur (qui garde la copie de ses écrans), écran par écran : aucune de ces
//       sommes nulle part, dès la première image peinte ; la bande dit la vue ; au Gratuit, le cadenas tient leur place ;
//    Q  « Quitter » : la bande disparaît, ses vraies sommes reviennent ;
//    X  la vue expire (2 h) : plus d'en-tête, plus de bande ;
//    C  une capture d'Aujourd'hui pour chaque vue (gratuit, 9,99, 19,99, 24,99, créateur, ancien abonné).
//  `BANC_DIST=…` juge un autre build (mutation : l'en-tête jamais posé ⇒ rouge attendu). `SHOTS=dossier`.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
// Vu au passage du 1er janvier : plus aucune vente « du mois », donc plus de somme à chercher. Le jeu se pose au 15 décembre (14 h UTC),
// node et navigateur ensemble ; FAUSSE_HEURE rejoue une autre date.
process.env.FAUSSE_HEURE = process.env.FAUSSE_HEURE || '2026-12-15T14:00:00Z';
require('./_horloge-fausse.cjs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, chromium, UID, PORT } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-voir-comme');
fs.mkdirSync(SHOTS, { recursive: true });
const W = Number(process.env.BANC_LARGEUR || 390);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const attendre = async (pg, f, ms = 25000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const pageAplatie = () => { const out = [document.body.innerText]; for (const el of document.querySelectorAll('*')) for (const a of el.attributes) out.push(a.value); return out.join('|').replace(/[\s\u00a0\u202f]/g, ''); };
const formes = (c) => { const n = Number(c); if (!Number.isFinite(n) || n <= 0) return []; const e = Math.floor(n / 100), ct = String(n % 100).padStart(2, '0'); const mil = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ''); return [`${mil(e)},${ct}€`, `${mil(e)}€`, `${e}.${ct}`]; };

(async () => {
  const vc = await import(path.join(__dirname, '../../api/_lib/voir-comme.js'));
  const pr = await import(path.join(__dirname, '../../api/_lib/plan-regle.js'));
  const entetes = [];
  const leServeur = (h) => {
    const v = h['x-vrm-voir-comme'];
    entetes.push(v || null);
    const r = vc.appliquerVoirComme({ headers: h }, { proprietaire: true, obligatoire: true, acces: true });
    if (r.refus) return { __status: r.status, ok: false, raison: r.raison };
    if (!r.vue) return { ok: true, proprietaire: true, acces: true, plan: 'illimite', voirComme: null };
    const plan = vc.planDeVue(r.vue);
    const ligne = vc.ligneSimulee(r.vue);
    return { ok: true, proprietaire: false, acces: true, lecture: true, configure: true, obligatoire: false, plan, statut: ligne ? ligne.statut : null, finPeriode: ligne ? ligne.fin_periode : null, droits: pr.droitsDuPlan(plan), voirComme: r.vue };
  };
  const laBase = () => { const b = base({ comptes: 3, formeReelle: true, ventesNumerotees: true }); b.abonnement = leServeur; return b; };
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const ouvrirEcran = async (tab, { vue = null, expire = false } = {}) => {
    const o = await ouvrir(nav, { W, sombre: true, b: laBase(), url: '/?tab=journee', dsf: process.env.SHOTS ? 2 : 1 });
    const reseau = [];
    o.pg.on('response', async (r) => { try { if (/\/(rest|api)\//.test(r.url())) reseau.push(await r.text()); } catch (_) {} });
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    if (vue) {
      await o.pg.evaluate(({ vue, expire, uid }) => { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); localStorage.setItem('vrm_voir_comme', JSON.stringify({ vue, uid: (s && s.user && s.user.id) || uid, jusqua: Date.now() + (expire ? -1000 : 3600e3) })); }, { vue, expire, uid: UID });
    }
    entetes.length = 0;
    await o.pg.goto(o.pg.url().replace(/\?.*$/, '') + `?tab=${tab}`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
    await o.pg.waitForTimeout(5000);
    return { ...o, reseau };
  };
  // (31 déc., Julien : « je vois mon chiffre d'affaires, mes bénéfices, absolument tout ») LES SOMMES du propriétaire, lues là où l'écran les
  // écrit, puis cherchées PARTOUT dans la vue (texte et attributs), dès la première image (la copie de l'écran) et sur chaque écran.
  const SOMMES_J = () => { const c = []; const h = document.querySelector('[data-v4-vendu]'); if (h) c.push(h.getAttribute('data-v4-vendu'));
    const pm = document.querySelector('[data-pm-attente]'); if (pm) c.push(pm.getAttribute('data-pm-attente'), pm.getAttribute('data-pm-dispo'));
    const env = document.querySelector('[data-v4-montant]'); if (env) c.push(env.getAttribute('data-v4-montant'));
    const ind = document.querySelector('[data-v4-ind-valeurs]'); if (ind) { try { const o = JSON.parse(ind.getAttribute('data-v4-ind-valeurs')); for (const p of Object.values(o)) for (const k of ['ca', 'panier', 'benefice']) if (p[k] && p[k].v) c.push(String(Math.round(Number(p[k].v) * 100))); } catch (_) {} }
    return c.filter((x) => Number(x) > 0); };
  // Ce qui a été PEINT depuis la première image, avant même l'app.
  const temoin = () => { window.__peint = new Set(); const lire = () => { try { const t = document.body ? document.body.innerText : ''; for (const m of t.match(/[\d\s\u00a0\u202f]*\d(?:,\d\d)?[\s\u00a0\u202f]*€/g) || []) window.__peint.add(m.replace(/[\s\u00a0\u202f]/g, '')); } catch (_) {} };
    setInterval(lire, 60); };
  const allerA = async (o, tab) => { await o.pg.goto(o.pg.url().replace(/\?.*$/, '') + '?tab=' + tab, { waitUntil: "domcontentloaded", timeout: 90000 }).catch(() => o.pg.goto(o.pg.url().replace(/\?.*$/, '') + '?tab=' + tab, { waitUntil: "domcontentloaded", timeout: 90000 })); await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await o.pg.waitForTimeout(Number(process.env.ATTENTE_MS) || 6000); };
  try {
    // R
    let o = await ouvrirEcran('journee');
    await attendre(o.pg, () => { const e = document.querySelector('[data-v4-vendu]'); return e && Number(e.getAttribute('data-v4-vendu')) > 0 && document.querySelector('[data-v4-ind-valeurs]'); });
    // Une somme qui vaut AUSSI le prix d'une seule vente de la base inventée est du détail (permis) : elle ne prouverait rien.
    const seuls = new Set((JSON.stringify(laBase()).match(/"amount":"?[\d.]+/g) || []).map((x) => String(Math.round(Number(x.replace(/[^\d.]/g, '')) * 100))));
    // Le bénéfice arrive après le vendu : on attend la VALEUR (45 s au plus), jamais un délai fixe.
    let sommes = [];
    for (let i = 0; i < 45; i++) { await o.pg.waitForTimeout(1000); sommes = [...new Set(await o.pg.evaluate(SOMMES_J))]; if (i >= 2 && sommes.filter((x) => !seuls.has(x)).length >= 2) break; }
    const ref = await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-vendu]'); return e ? e.getAttribute('data-v4-vendu') : null; });
    // (1er janv. 2027) Les totaux d'ACHATS (« Dépensé » aujourd'hui, cette semaine, ce mois) : lisibles au Gratuit, et jamais cherchés ici.
    await allerA(o, 'achats'); await attendre(o.pg, () => [...document.querySelectorAll('[data-dpb-total]')].some((e) => Number(e.getAttribute('data-dpb-total')) > 0), 20000);
    const achats = await o.pg.evaluate(() => [...document.querySelectorAll('[data-dpb-total]')].map((e) => e.getAttribute('data-dpb-total')).filter((x) => Number(x) > 0));
    dit(achats.length > 0, 'R propriétaire : ses totaux d’Achats sont lus', achats); sommes = [...new Set([...sommes, ...achats])];
    await allerA(o, 'journee');
    const retenues = sommes.filter((x) => !seuls.has(x));
    dit(retenues.length >= 2, 'R au moins deux sommes qui ne sont le prix d’aucune vente', { sommes, retenues });
    const interdits = [...new Set(retenues.flatMap(formes))].filter((x) => x.replace(/\D/g, '').length >= 3);   // « 46 € » seul ne prouverait rien
    dit(sommes.length >= 2 && Number(ref) > 0, 'R propriétaire : ses sommes d’Aujourd’hui sont lues', sommes);
    await o.pg.screenshot({ path: path.join(SHOTS, `proprietaire-journee-${W}.png`) });
    await attendre(o.pg, () => Object.keys(localStorage).some((k) => /^vrm_copie_index:|_instantane:/.test(k)), 30000);   // la copie est prise au calme
    const copie = await o.pg.evaluate(() => Object.keys(localStorage).filter((k) => /^vrm_copie_index:|_instantane:/.test(k)));
    // V : le MÊME navigateur, qui garde la copie des écrans du propriétaire.
    await o.ctx.addInitScript(temoin);
    for (const vue of (process.env.VUES || 'gratuit,extension').split(',')) {
      await o.pg.evaluate(({ vue, uid }) => { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); localStorage.setItem('vrm_voir_comme', JSON.stringify({ vue, uid: (s && s.user && s.user.id) || uid, jusqua: Date.now() + 3600e3 })); }, { vue, uid: UID });
      for (const tab of (process.env.ECRANS || 'journee,ventes,achats,annonces,compta,dashboard,semaine,garage,messages,emails,ebay,menu').split(',')) {
        entetes.length = 0; o.reseau.length = 0;
        await allerA(o, tab);
        const r = await o.pg.evaluate(() => ({ peint: [...(window.__peint || [])], bande: (document.querySelector('[data-voir-comme-bande]') || { innerText: '' }).innerText, ferme: !!document.querySelector('[data-calculs-ferme],[data-journee-fermee],[data-porte-compta="ferme"]'), floute: document.querySelectorAll('[data-apercu-floute]').length,
          carteStarter: !!document.querySelector('[data-offre-extension-seule],[data-ecran-offre-extension]') }));
        const plat = await o.pg.evaluate(pageAplatie);
        const fuites = interdits.filter((x) => r.peint.includes(x) || plat.includes(x));
        await o.pg.screenshot({ path: path.join(SHOTS, `vue-${vue}-${tab}-${W}.png`), fullPage: false });
        const s = `V « ${vue} » · ${tab}`;
        // Pro et Elite VOIENT leurs sommes : jugées « cachées » seulement au Gratuit et au Starter.
        if (['gratuit', 'extension'].includes(vue)) dit(fuites.length === 0, s + ' : aucune somme du propriétaire, dès la première image', { fuites, peint: r.peint.slice(0, 12) });
        dit(r.bande.length > 3 && !/vc\./.test(r.bande) && entetes.includes(vue), s + ' : la bande dit la vue, l’en-tête part', { b: r.bande, entetes: entetes.slice(0, 4) });
        const barre = await o.pg.evaluate(() => { const n = [...document.querySelectorAll('[data-n-onglets]')].find((e) => e.getBoundingClientRect().height > 0); return n ? { bas: Math.round(n.getBoundingClientRect().bottom), ecran: innerHeight } : null; });
        if (W < 760) dit(!barre || barre.bas <= barre.ecran + 1, s + ' : la barre d’onglets tient dans l’écran, sous la bande', barre);
        if (process.env.VOIR) console.log('     ', JSON.stringify(r).slice(0, 700));
        if (vue === 'gratuit' && tab === 'journee') {
          const j = await o.pg.evaluate(() => ({ verrou: !!document.querySelector('[data-v2-chiffres] [data-calcul-ferme], [data-v2-bloc="chiffres"] [data-calcul-ferme]'), carte: !!document.querySelector('[data-journee-fermee]'), vendu: (document.querySelector('[data-v4-vendu]') || { getAttribute: () => null }).getAttribute('data-v4-vendu'), courbe: !!document.querySelector('[data-v4-courbe]'), ind: !!document.querySelector('[data-v4-ind-valeurs]'), ventes: document.querySelectorAll('[data-v2-vente]').length }));
          dit(j.verrou && j.carte && !j.vendu && !j.courbe && !j.ind && j.ventes > 0, 'V Aujourd’hui au Gratuit : cadenas à la place des sommes, ses ventes une par une restent', j);
        }
        if (vue === 'gratuit' && ['compta', 'dashboard', 'semaine'].includes(tab)) dit(r.ferme, s + ' : remplacé par la carte de l’offre', r);
      }
    }
    // H (1er janv. 2027) HORS LIGNE, puis D un VRAI changement d'offre (le serveur répond « client Gratuit » / « Starter », sans « Voir comme »), toujours sur
    //   l'appareil qui a les copies du propriétaire : rien de ses sommes, dès la première image.
    const poserVue = (vue) => o.pg.evaluate(({ vue, uid }) => { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); if (!vue) localStorage.removeItem('vrm_voir_comme'); else localStorage.setItem('vrm_voir_comme', JSON.stringify({ vue, uid: (s && s.user && s.user.id) || uid, jusqua: Date.now() + 3600e3 })); }, { vue, uid: UID });
    const juger = async (nom, tabs) => { for (const tab of tabs) { await allerA(o, tab); const peint = await o.pg.evaluate(() => [...(window.__peint || [])]); const plat = await o.pg.evaluate(pageAplatie);
      const f = interdits.filter((x) => peint.includes(x) || plat.includes(x)); await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${tab}-${W}.png`) });
      dit(f.length === 0, `${nom} · ${tab} : aucune somme du propriétaire, dès la première image`, { f, peint: peint.slice(0, 12) }); } };
    if (!process.env.SANS_HD) {
      await o.ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'onLine', { get: () => localStorage.getItem('banc_hl') !== '1' }); });
      const couper = (r) => r.abort('internetdisconnected');
      for (const vue of ['gratuit', 'extension']) {
        await poserVue(vue); await o.pg.evaluate(() => localStorage.setItem('banc_hl', '1')); await o.pg.route(/\/(rest|auth|api)\//, couper);
        await juger(`H hors ligne « ${vue} »`, ['journee', 'ventes', 'achats', 'compta', 'dashboard']);
        await o.pg.unroute(/\/(rest|auth|api)\//, couper); await o.pg.evaluate(() => localStorage.removeItem('banc_hl'));
      }
      for (const plan of ['gratuit', 'extension']) {
        await poserVue(null);
        const rep = (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, acces: true, configure: true, obligatoire: true, plan, statut: plan === 'gratuit' ? null : 'active', droits: pr.droitsDuPlan(plan), voirComme: null }) });
        // d'abord ses copies d'Elite, prises au calme, puis l'offre baisse.
        await allerA(o, 'journee'); await attendre(o.pg, (r) => { const e = document.querySelector('[data-v4-vendu]'); return e && e.getAttribute('data-v4-vendu') === r; }, 20000, ref); await o.pg.waitForTimeout(6000);
        await o.pg.route(/mode=abonnement/, rep);
        await juger(`D offre baissée à « ${plan} »`, ['journee', 'ventes', 'achats', 'compta', 'dashboard']);
        await o.pg.unroute(/mode=abonnement/, rep);
      }
      await poserVue('gratuit'); await allerA(o, 'journee');
    }
    dit(copie.length > 0, 'V la preuve porte bien sur un appareil qui a la copie du propriétaire', copie);
    // Q
    await o.pg.locator('[data-voir-comme-quitter]').click({ timeout: 5000 }).catch(() => {});
    await o.pg.waitForTimeout(1500);
    await allerA(o, 'journee');
    await attendre(o.pg, (r) => { const e = document.querySelector('[data-v4-vendu]'); return e && e.getAttribute('data-v4-vendu') === r; }, 20000, ref);
    const apres = await o.pg.evaluate(() => ({ bande: !!document.querySelector('[data-voir-comme-bande]'), cle: localStorage.getItem('vrm_voir_comme'), v: (document.querySelector('[data-v4-vendu]') || { getAttribute: () => null }).getAttribute('data-v4-vendu') }));
    dit(!apres.bande && apres.cle === null && apres.v === ref, 'Q quitter : la bande part, ses vraies sommes reviennent', apres);
    await o.ctx.close();
    // X
    o = await ouvrirEcran('journee', { vue: 'pro', expire: true });
    const x = await o.pg.evaluate(() => ({ bande: !!document.querySelector('[data-voir-comme-bande]'), cle: localStorage.getItem('vrm_voir_comme') }));
    dit(!x.bande && x.cle === null && !entetes.some(Boolean), 'X après 2 h, la vue s’arrête seule', { x, entetes });
    await o.ctx.close();
    // C
    for (const v of process.env.SANS_VUES ? [] : vc.IDS_VOIR_COMME) {
      o = await ouvrirEcran('journee', { vue: v });
      const b = await o.pg.evaluate(() => (document.querySelector('[data-voir-comme-bande]') || {}).innerText || '');
      await o.pg.screenshot({ path: path.join(SHOTS, `vue-${v}-${W}.png`) });
      dit(b.length > 0 && entetes.includes(v), `C vue « ${v} » : bande et en-tête`, { b, entetes });
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); try { srv.close(); } catch (_) {} }
  console.log(`${ko ? '❌' : '✅'} voir-comme : ${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
