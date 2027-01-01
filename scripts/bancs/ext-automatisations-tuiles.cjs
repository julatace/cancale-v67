// ════════════════════════════════════════════════════════════════════════
//  BANC « AUTOMATISATIONS EN TUILES » (30 déc.)
//
//  Julien, sur l'écran Automatisations de l'extension : « Pas visuel, pas pratique, c'est atroce » ; maquette approuvée
//  (« ok applique tout »). Le VRAI vrm-badge.js + vrm-ui.js (harnais de grand-panneau.cjs), 1440 sombre, 1440 clair et
//  390 au doigt. On juge, sur l'état SERVI (inventé, dépôt public) :
//   · chaque automatisation d'avant a SA tuile (les ids d'AUTO_GROUPES6, lus dans le code, + « L'IA répond ») ;
//   · chaque interrupteur porte SA clé d'avant (`data-rf-auto`, `data-ra-bascule`, `data-bm-bascule`) et SON état servi ;
//   · allumer passe par SA confirmation (rien n'est écrit avant « Oui ») puis écrit SA clé ; éteindre écrit tout de suite ;
//   · l'état vivant d'une tuile = l'état servi : « fait aujourd'hui » lu (favoris : le bilan du pilote ; baisse : le bilan
//     du jour), « — » quand rien ne le compte, jamais un chiffre inventé ; le total n'est donné que si tout est connu ;
//   · toucher une tuile ouvre SA feuille (ses réglages d'avant + les garde-fous), Échap / × la ferme ;
//   · Paramètres : la pause et les vacances en tête, UNE tuile Automatisations, chaque rangée d'avant joignable ;
//   · cibles ≥ 44 px, aucune erreur de page. Captures : BANC_CAPTURES ou captures/ext-automatisations-tuiles.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : l'écran d'avant (rouge attendu).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const B = __dirname, EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const SORTIE = path.join(process.env.BANC_CAPTURES || path.join(B, 'captures'), 'ext-automatisations-tuiles');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const UIS = ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-offres.js', 'vrm-tuto.js', 'vrm-accueil.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(
  require('module').createRequire(path.join(B, 'x.cjs')), require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), UIS.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
const SRC = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js'));
const bloc = (a, b) => { const i = SRC.indexOf(a); return i < 0 ? '' : SRC.slice(i, SRC.indexOf(b, i)); };
const IDS = [...new Set([...bloc('const AUTO_GROUPES6 = {', '};').matchAll(/'([\w-]+)'/g)].map((x) => x[1]))];
const BMS = Object.fromEntries([...bloc('const BM_SECTIONS_DE = {', '};').matchAll(/(\w+): \['(\w+)'/g)].map((x) => [x[1], x[2]]));

let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d ? ' — ' + d : ''}`); } };
const parisJour = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const copie = (x) => JSON.parse(JSON.stringify(x));

// Les états servis (inventés). « vif » : favoris auto, offres, baisse allumés ; favoris = 7 envoyés aujourd'hui, baisse = 3.
function etatServi(vif) {
  const L = copie(LISTES), a = L.automatisations;
  a.favoris.auto.actif = vif; a.offres = { actif: vif, minis: 12, refus: true }; a.paliers.actif = false;
  a.baisse = vif ? { actif: true, pct: 10, jours: 14, bilan: { at: Date.now() - 12 * 60000, dues: 5, sansPlancher: 0, jour: 3 }, parJour: 40 } : { actif: false, pct: 5, jours: 14 };
  a.gardePrix = { seuil: 30, bloquees: [] }; a.reponsesRapides = { modeles: {} };
  for (const s of Object.keys(a.bleam)) a.bleam[s] = Object.assign({}, a.bleam[s], { actif: false });
  Object.assign(a.bleam, { agent: { actif: false }, relanceOffres: { actif: false }, lotFavoris: { actif: false }, brouillonsAuto: { actif: false }, precieux: { actif: false } });
  return L;
}

async function scenario(nav, { nom, scheme, largeur, vif }) {
  console.log(`\n— ${nom}`);
  const mobile = largeur < 600, L = etatServi(vif), prochain = Date.now() + 4 * 60000;
  const t = await ouvrir(nav, { scheme, largeur, hauteur: 900, mobile, L, apparence: scheme === 'light' ? 'clair' : 'sombre' });   // l'apparence du panneau est SON réglage
  const pg = t.pg, R = (f, a) => Promise.race([pg.evaluate(f, a), new Promise((_, non) => setTimeout(() => non(new Error('la page ne répond plus (60 s) — boucle ?')), 60000))]);   // un banc ne meurt pas : il rapporte
  await R(([j, vif, prochain]) => {
    const a = window.chrome.runtime.sendMessage;
    window.chrome.runtime.sendMessage = (m, cb) => a(m, cb && ((r) => { if (m && m.action === 'etat' && r && vif) { r.site = Object.assign({}, r.site, { favoris: Object.assign({}, (r.site || {}).favoris, { agent: { actif: true, prochain } }) }); } cb(r); }));
    const g = window.chrome.storage.local.get; window.chrome.storage.local.get = (k, cb) => { const v = k === 'vrmPiloteFavoris' ? (vif ? { vrmPiloteFavoris: { bilan: { 111: { j, envoyes: 7 } } } } : { vrmPiloteFavoris: { bilan: {} } }) : null; if (v) { if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); } return g(k, cb); };
  }, [parisJour(), vif, prochain]);
  const Q = (f, a) => R(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot; return (${f})(r, a);`), a);
  const clic = async (sel, att = 500) => { const fait = await Q((r, s) => { const e = r.querySelector(s); if (e) e.click(); return !!e; }, sel); await pg.waitForTimeout(att); return fait; };
  const attendre = async (f, a, ms = 6000) => { const fin = Date.now() + ms; let v; do { v = await Q(f, a); if (v) return v; await pg.waitForTimeout(200); } while (Date.now() < fin); return v; };   // la machine lente : on attend l'état, jamais un délai fixe
  const b = await Q((r) => { const x = r.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  await pg.mouse.click(...b); await pg.waitForTimeout(900);
  await clic('[data-vx-maj]', 600);
  const aller = async (page) => { if (mobile) await clic('[data-vx-plus]', 300); await Q((r, s) => { const e = r.querySelector(`.side6 .nav6:not(.tel7)[data-onglet-b="${s}"], .side6 [data-nav9="${s}"], .oa9 [data-onglet-b="${s}"], [data-onglet-b="${s}"]`); if (e) e.click(); }, page); await pg.waitForTimeout(800); };
  await aller('automatisations');

  // 1. chaque automatisation a SA tuile.
  const tuiles = await Q((r) => [...r.querySelectorAll('[data-tu17]')].map((e) => e.getAttribute('data-tu17')));
  const attendus = [...IDS, 'ia-messages'];
  dit(attendus.every((id) => tuiles.includes(id)), `${tuiles.length} tuiles : chaque automatisation d'avant (${attendus.length}) a la sienne`, attendus.filter((id) => !tuiles.includes(id)).join(', '));
  dit(await Q((r) => r.querySelectorAll('[data-tu17-groupe]').length >= 3 && !r.querySelector('[data-auto-groupes]')), 'rangées par but, plus d\'onglets de groupes');

  // 2. chaque interrupteur porte SA clé et SON état servi.
  const a = L.automatisations, servi = (id) => id === 'favoris' ? a.favoris.auto.actif : ['offres', 'paliers', 'baisse'].includes(id) ? a[id].actif : BMS[id] ? !!(a.bleam[BMS[id]] || {}).actif : id.startsWith('av-') ? !!(a.bleam[id.slice(3)] || {}).actif : null;
  const sws = await Q((r) => [...r.querySelectorAll('.tu17 [data-tu17] [data-auto-sw]')].map((e) => ({ id: e.getAttribute('data-auto-sw'), on: e.getAttribute('aria-checked'), rf: e.hasAttribute('data-rf-auto'), ra: e.getAttribute('data-ra-bascule'), bm: e.getAttribute('data-bm-bascule') })));
  const malCle = sws.filter((s) => !(s.id === 'favoris' ? s.rf : ['offres', 'paliers', 'baisse'].includes(s.id) ? s.ra === s.id : s.bm === (BMS[s.id] || (s.id.startsWith('av-') ? s.id.slice(3) : '?'))));
  dit(sws.length >= IDS.length - 2 && !malCle.length, `${sws.length} interrupteurs, chacun sur SA clé d'avant`, malCle.map((s) => s.id).join(', '));
  const malEtat = sws.filter((s) => servi(s.id) != null && String(servi(s.id)) !== s.on);
  dit(sws.length > 0 && !malEtat.length, 'chaque interrupteur montre l\'état SERVI', malEtat.map((s) => `${s.id}=${s.on}`).join(', '));

  // 3. l'état vivant = l'état servi ; « — » quand rien ne le compte.
  const vie = await Q((r) => Object.fromEntries([...r.querySelectorAll('[data-tu17]')].map((e) => { const p = e.querySelector('[data-tu17-auj]'); return [e.getAttribute('data-tu17'), p ? { n: p.getAttribute('data-tu17-auj'), t: p.querySelector('b').textContent, puce: (e.querySelector('[data-tu17-puce]') || {}).textContent || '' } : null]; })));
  const res = await Q((r) => { const x = r.querySelector('[data-tu17-resume]'); const g = (s) => { const e = x && x.querySelector(s); return e ? e.getAttribute(s.slice(1, -1)) : null; }; return { n: g('[data-tu17-allumees]'), total: g('[data-tu17-total]'), heure: g('[data-tu17-heure]'), proch: g('[data-tu17-proch]') }; });
  dit(res.heure === String(a.cadence.actionsHeure), `plafond lu : ${res.heure} gestes / h`);
  if (vif) {
    dit(vie.favoris && vie.favoris.n === '7' && vie.favoris.t === '7', 'favoris : 7 envoyés aujourd\'hui, lus dans le bilan du pilote', JSON.stringify(vie.favoris));
    dit(vie.baisse && vie.baisse.n === '3' && /10/.test(vie.baisse.puce) && /14/.test(vie.baisse.puce), 'baisse : 3 aujourd\'hui (bilan du jour), « −10 % après 14 j » (sa règle)', JSON.stringify(vie.baisse));
    // 31 déc. (audit #5, ext-audit-31dec) : plus de « — pas compté par jour » — la carte dit SA dernière action, lue au journal du fond
    // (`automatisations.derniers`) ; l'état servi ici n'a pas de journal ⇒ « — » + « journal pas lu », jamais un chiffre inventé.
    const derO = await Q((r) => { const e = r.querySelector('[data-tu17="offres"]'), d = e && e.querySelector('[data-tu17-der]'); return e ? { auj: !!e.querySelector('[data-tu17-auj]'), der: d ? d.getAttribute('data-tu17-der') : null, t: d ? d.querySelector('b').textContent : null, puce: (e.querySelector('[data-tu17-puce]') || {}).textContent || '' } : null; });
    dit(derO && !derO.auj && derO.der === '' && derO.t === '—' && /12/.test(derO.puce), 'offres : rien ne compte le jour, journal pas servi ⇒ « — » (dernière action pas sue), puce « 12 prix mini » (servi)', JSON.stringify(derO));
    const nOn = sws.filter((s) => s.on === 'true').length + (tuiles.includes('ia-messages') && await Q((r) => { const e = r.querySelector('[data-tu17="ia-messages"] [data-ir9]'); return !!(e && e.getAttribute('aria-checked') === 'true'); }) ? 0 : 0);
    dit(Number(res.n) >= 3 && Number(res.n) >= nOn, `résumé : ${res.n} allumées`);
    dit(res.total === '', 'total du jour : « — » tant qu\'une allumée n\'est pas comptée (jamais un total partiel)');
    dit(Math.abs(Number(res.proch) - prochain) < 1000, 'prochaine : l\'heure lue de l\'agent des favoris');
  } else {
    dit(!Object.values(vie).some(Boolean), 'tout éteint : aucun état vivant inventé');
    // 31 déc. (audit #5) « Retirer partout » tourne toujours (pas d'interrupteur) : le titre le compte.
    const toujours = await Q((r) => r.querySelectorAll('.ux-toujours[data-tu17]').length);
    dit(res.n === String(sws.filter((s) => s.on === 'true').length + toujours), `résumé : ${res.n} allumée(s) (dont ${toujours} toujours en marche)`);
  }

  // 3 bis (v2). « Ce qui tourne » = exactement les allumées servies ; le reste en lignes calmes, chacune ouvre SA feuille.
  const onServi = attendus.filter((id) => id !== 'retirer' && id !== 'reponses' && servi(id) === true).sort().join();
  const onVu = await Q((r) => [...r.querySelectorAll('.ux-vives [data-tu17][data-on]')].map((e) => e.getAttribute('data-tu17')).sort().join());
  dit(onVu === onServi, `« Ce qui tourne » : exactement les allumées servies (${onVu || 'aucune'})`, `${onVu} ≠ ${onServi}`);
  const horsListe = await Q((r) => [...r.querySelectorAll('.ux-liste [data-tu17]')].filter((e) => !e.querySelector(':scope > .tu17-b')).map((e) => e.getAttribute('data-tu17')));
  dit(!horsListe.length, 'chaque ligne du reste se touche en entier (son bouton couvre la ligne)', horsListe.join());
  // Au doigt (le point réellement touché, pas un .click()) : le centre de l'interrupteur atteint l'interrupteur, le reste de la ligne atteint SON bouton.
  const cibles = await Q((r) => [...r.querySelectorAll('.tu17 [data-tu17]')].map((e) => {
    const sw = e.querySelector('[data-auto-sw]'), b = e.querySelector(':scope > .tu17-b'); if (!b) return e.getAttribute('data-tu17') + ':sans bouton';
    e.scrollIntoView({ block: 'center' }); const rb = e.getBoundingClientRect(); if (!rb.width) return null;   // au milieu de l'écran : hors de la vue, rien ne se touche
    const ici = (x, y) => r.elementFromPoint(x, y);
    if (sw) { const q = sw.getBoundingClientRect(), h = ici(q.left + q.width / 2, q.top + q.height / 2); if (!h || !(h === sw || sw.contains(h))) return e.getAttribute('data-tu17') + ':interrupteur couvert'; }
    const h2 = ici(rb.left + 60, rb.top + rb.height / 2); if (h2 !== b) return e.getAttribute('data-tu17') + ':ligne pas touchable (' + (h2 && h2.className) + ')';
    return null;
  }).filter(Boolean));
  dit(!cibles.length, 'au doigt : l\'interrupteur est une cible à part, le reste de la ligne ouvre la feuille', cibles.join(' · '));
  if (vif) {
    await clic('[data-tu17-ouvrir="baisse"]', 250);
    const ap = await attendre((r) => { const a = r.querySelector('[data-tu17-feuille="baisse"] [data-tu17-apercu]'); return a ? a.getAttribute('data-tu17-apercu') : null; });
    dit(ap === '5', 'aperçu de la baisse : 5, le compte servi du dernier passage (jamais inventé)', String(ap));
    await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(SORTIE, `${nom}-feuille-apercu.png`) });
    await clic('.tu17-x[data-tu17-fermer]', 150); await attendre((r) => !r.querySelector('[data-tu17-feuille]'));
  }
  // 4. allumer ⇒ SA confirmation d'abord, puis SA clé ; éteindre ⇒ tout de suite.
  const envois = () => R(() => window.__envoyes.length);
  const depuis = (n) => R((n) => window.__envoyes.slice(n).filter((m) => !/^(etat|carteListes|comptesPanneau|capteLot|commeBleamLire|pauseToutVue|iaVue|membresExclus|presence)/.test(m.action || '')), n);
  for (const [id, oui] of [['paliers', '[data-ra-oui]'], ['lot', '[data-bm-oui]'], ['sauvegarde', '[data-bm-oui]']]) {
    const n0 = await envois();
    if (process.env.BANC_TRACE) console.log('    · allumer', id);
    await clic(`.tu17 [data-tu17="${id}"] [data-auto-sw]`, 200);
    const conf = await attendre((r) => !!r.querySelector('.conf5[data-ra-confirme], .conf5[data-bm-confirme]'));
    if (await Q((r) => !!r.querySelector('[data-tu17-feuille]'))) { ko++; console.log(`  ❌ ${id} : toucher l'interrupteur a ouvert la feuille (cible à part attendue)`); }
    const avant = (await depuis(n0)).filter((m) => /reglageAuto|bleam|Poser|regler/i.test(m.action || ''));
    await clic(oui, 300);
    let apres = []; for (let k = 0; k < 30 && !apres.length; k++) { apres = (await depuis(n0)).filter((m) => /reglageAuto|bleam|Poser|regler/i.test(m.action || '')); if (!apres.length) await pg.waitForTimeout(200); }
    const cle = id === 'paliers' ? /paliers|offre/i : new RegExp(BMS[id] || id, 'i');
    dit(conf && !avant.length && apres.length && apres.some((m) => cle.test(JSON.stringify(m))), `${id} : « Oui, allumer » d'abord, puis l'écriture de SA clé`, JSON.stringify({ conf, avant: avant.length, apres: apres.map((m) => m.action + ':' + (m.cle || m.section || '')) }).slice(0, 200));
  }
  if (vif) {
    const n0 = await envois(); await clic('.tu17 [data-tu17="baisse"] [data-auto-sw]', 300);
    let e = []; for (let k = 0; k < 30 && !e.length; k++) { e = (await depuis(n0)).filter((m) => m.action === 'reglageAuto'); if (!e.length) await pg.waitForTimeout(200); }
    dit(e.length && JSON.stringify(e).includes('baisse') || e.some((m) => /baisse/i.test(m.cle || '')), 'éteindre la baisse : écrit tout de suite, sans question', JSON.stringify(e).slice(0, 160));
  }

  // 5. une feuille par tuile (ses réglages d'avant + les garde-fous), fermée par × et Échap.
  const ouvrables = await Q((r) => [...r.querySelectorAll('[data-tu17-ouvrir]')].map((e) => e.getAttribute('data-tu17-ouvrir')));
  const pages = await Q((r) => [...r.querySelectorAll('[data-tu17] > [data-ar17-page]')].map((e) => e.closest('[data-tu17]').getAttribute('data-tu17')));
  dit(tuiles.length > 0 && ouvrables.length + pages.length === tuiles.length, `chaque tuile s'ouvre : ${ouvrables.length} feuilles, ${pages.length} pages (${pages.join(', ')})`);
  const malF = [];
  for (const id of ouvrables) {
    await clic(`[data-tu17-ouvrir="${id}"]`, 250);
    const f = await attendre((r, id) => { const x = r.querySelector(`[data-tu17-feuille="${id}"]`); if (!x) return null; const d = x.querySelector('.au6-d'); return { reglages: d ? d.textContent.trim().length : 0, gardes: x.querySelectorAll('[data-tu17-gardes] li').length, dans: x.getBoundingClientRect().right <= innerWidth + 1 }; }, id);
    if (!f || f.reglages < 10 || f.gardes < 3 || !f.dans) malF.push(id + ':' + JSON.stringify(f));
    if (id !== 'baisse' && await Q((r) => !!r.querySelector('[data-tu17-feuille] [data-tu17-apercu]'))) malF.push(id + ': un aperçu sans compte réel');
    if (id === ouvrables[0]) { await pg.keyboard.press('Escape'); if (!(await attendre((r) => !r.querySelector('[data-tu17-feuille]')))) malF.push('Échap'); }
    else { await clic('.tu17-x[data-tu17-fermer]', 150); if (!(await attendre((r) => !r.querySelector('[data-tu17-feuille]')))) malF.push('× ' + id); }
  }
  dit(ouvrables.length >= IDS.length - 2 && !malF.length, `${ouvrables.length} feuilles : réglages d'avant + ≥ 3 garde-fous, dans l'écran ; × et Échap ferment`, malF.join(' · '));
  if (vif) { await clic('[data-tu17-ouvrir="baisse"]', 500); dit(await Q((r) => /prix mini|lowest price/i.test((r.querySelector('[data-tu17-feuille="baisse"] [data-tu17-gardes]') || {}).textContent || '')), 'feuille de la baisse : le plancher (prix mini) toujours montré');
    dit(await Q((r) => { const a = r.querySelector('[data-tu17-feuille="baisse"] [data-tu17-apercu]'); return !!a && a.getAttribute('data-tu17-apercu') === '' && a.querySelector('b').textContent === '—'; }), 'réglage de la baisse changé ⇒ aperçu « — » jusqu\'au passage suivant');
    await clic('.tu17-x[data-tu17-fermer]', 300); }

  // 6. cibles ≥ 44 px.
  const petites = await Q((r) => [...r.querySelectorAll('.tu17 [data-auto-sw], .tu17-b, .tu17-rb .vu-btn')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.width < 44 || b.height < 44); }).length);
  dit(sws.length > 0 && !petites, 'cibles ≥ 44 px (interrupteurs, tuiles, « Tout mettre en pause »)', String(petites));
  fs.mkdirSync(SORTIE, { recursive: true });
  const H = await Q((r) => { const c = r.querySelector('.corps6'); return c ? c.scrollHeight - c.clientHeight : 0; });
  if (H > 40) { await pg.setViewportSize({ width: largeur, height: Math.min(3000, 900 + H) }); await pg.waitForTimeout(300); }
  await pg.screenshot({ path: path.join(SORTIE, `${nom}-automatisations.png`) });
  await pg.setViewportSize({ width: largeur, height: 900 });
  if (vif) { await clic('[data-tu17-ouvrir="baisse"]', 500); await pg.screenshot({ path: path.join(SORTIE, `${nom}-feuille.png`) }); await clic('.tu17-x[data-tu17-fermer]', 300); }

  // 7. Paramètres : pause et vacances en tête, UNE tuile Automatisations, chaque rangée joignable.
  await aller('parametres');
  const par = await Q((r) => ({ tete: [...r.querySelectorAll('[data-par-groupe="tete"] [data-par-sous-b]')].map((e) => e.getAttribute('data-par-sous-b')), auto: r.querySelectorAll('[data-par-menu] [data-auto-groupe]').length,
    cles: [...r.querySelectorAll('[data-par-menu] [data-par-sous-b]')].map((e) => e.getAttribute('data-par-sous-b')), v: Object.fromEntries([...r.querySelectorAll('[data-pm17-v]')].map((e) => [e.getAttribute('data-par-sous-b'), e.getAttribute('data-pm17-v')])) }));
  dit(par.tete.join() === 'pausetout,vacances', 'Paramètres : « Tout mettre en pause » et « Mode vacances » en tête', par.tete.join());
  dit(par.auto === 1, 'une seule tuile vers les automatisations (plus le bloc en double)', String(par.auto));
  dit(par.v.cadence === String(a.cadence.actionsHeure) && par.v.gardeprix === a.gardePrix.seuil + ' %', `valeurs lues : ${a.cadence.actionsHeure} gestes / h, garde ${a.gardePrix.seuil} %`, JSON.stringify(par.v));
  const KEYS = ['pausetout', 'vacances', 'cadence', 'exclus', 'precieux', 'gardeprix', 'aide', 'methode', 'appris', 'sauvegarde', 'serveur', 'tiers', 'affichage', 'details'];
  dit(KEYS.every((k) => par.cles.includes(k)), `${par.cles.length} réglages joignables`, KEYS.filter((k) => !par.cles.includes(k)).join(', '));
  const malP = [];
  for (const k of par.cles) { await aller('parametres'); await clic(`[data-par-menu] [data-par-sous-b="${k}"]`, 250); if (!(await attendre((r, k) => !!r.querySelector(`[data-par-sous="${k}"]`), k))) malP.push(k); }
  dit(!malP.length, 'chaque tuile ouvre SA page de réglage d\'avant', malP.join(', '));
  await aller('parametres'); await clic('[data-par-menu] [data-auto-groupe="tout"]', 700);
  dit(await Q((r) => !!r.querySelector('.tu17[data-automatisations]')), 'la tuile Automatisations ouvre les tuiles');
  await aller('parametres'); await pg.screenshot({ path: path.join(SORTIE, `${nom}-parametres.png`) });
  dit(!t.erreurs.length, 'aucune erreur de page', t.erreurs.join(' | '));
  await t.ctx.close();
}

// (1er janv. 2027) CHAQUE OFFRE voit ce qu'elle fait tourner : la réponse du serveur est celle de la règle (plan-regle.js), jamais recopiée ici.
//   Fermée ⇒ le nom de l'offre qui l'ouvre, à la place de l'interrupteur, et le toucher ouvre les offres ; déjà allumée ⇒ l'interrupteur reste
//   (pour l'éteindre) et elle n'est pas comptée comme tournant. Ancien 15 €, Pro, offre pas lue : aucun cadenas.
async function scenarioOffre(nav, { nom, plan, scheme, largeur, vif, fermees }) {
  console.log(`\n— ${nom}`);
  const P = await import('file://' + path.join(B, '..', '..', 'api', '_lib', 'plan-regle.js')), mobile = largeur < 600, L = etatServi(vif);
  if (vif) { L.automatisations.paliers.actif = true; }
  const offre = plan ? { etat: 'lu', plan, proprietaire: false, droits: P.droitsDuPlan(plan), quotas: null, comptes: null, prix: {}, at: Date.now() } : { etat: 'pas-su', plan: null };
  const t = await ouvrir(nav, { scheme, largeur, hauteur: 900, mobile, L, apparence: scheme === 'light' ? 'clair' : 'sombre' }), pg = t.pg;
  await pg.evaluate((o) => { const a = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (m, cb) => a(m, cb && ((r) => { if (m && m.action === 'etat' && r) r.offre = o; cb(r); })); }, offre);
  const Q = (f, a) => pg.evaluate(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot; return (${f})(r, a);`), a);
  const clic = async (sel, att = 500) => { await Q((r, s) => { const e = r.querySelector(s); if (e) e.click(); }, sel); await pg.waitForTimeout(att); };
  const b = await Q((r) => { const x = r.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  await pg.mouse.click(...b); await pg.waitForTimeout(900); await clic('[data-vx-maj]', 600);
  if (mobile) await clic('[data-vx-plus]', 300);
  await Q((r) => { const e = r.querySelector('.side6 .nav6:not(.tel7)[data-onglet-b="automatisations"], .side6 [data-nav9="automatisations"], [data-onglet-b="automatisations"]'); if (e) e.click(); }); await pg.waitForTimeout(900);
  const vu = await Q((r) => ({ n: r.querySelectorAll('[data-tu17]').length, allumees: Number((r.querySelector('[data-tu17-allumees]') || { getAttribute: () => -1 }).getAttribute('data-tu17-allumees')),
    l: Object.fromEntries([...r.querySelectorAll('[data-tu17]')].map((e) => { const o = e.querySelector('[data-auto-offre]'), b = o && o.getBoundingClientRect(); return [e.getAttribute('data-tu17'), { etat: e.getAttribute('data-auto-etat'), offre: o ? o.getAttribute('data-auto-offre') : '', t: o ? o.textContent.trim() : '', h: b ? b.height : 0, sw: !!e.querySelector('[data-auto-sw]'), dit: !!e.querySelector('[data-auto-offre-dit]') }]; })) }));
  const dites = Object.fromEntries(Object.entries(vu.l).filter(([, x]) => x.offre).map(([k, x]) => [k, x.offre]));
  const on = vif ? Object.keys(fermees).filter((k) => ['paliers', 'baisse'].includes(k)) : [];
  const attendu = Object.fromEntries(Object.entries(fermees).filter(([k]) => !on.includes(k)));
  const tri = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  dit(vu.n >= IDS.length && tri(dites) === tri(attendu), `${Object.keys(attendu).length} automatisations fermées, chacune dit l'offre qui l'ouvre`, JSON.stringify({ n: vu.n, dites }));
  dit(Object.values(vu.l).filter((x) => x.offre).every((x) => x.h >= 44 && (x.offre === 'pro' ? /Pro/ : /Starter/).test(x.t)), 'le nom de l\'offre est lisible, cible ≥ 44 px');
  if (on.length) dit(on.every((k) => vu.l[k] && vu.l[k].sw && vu.l[k].dit && vu.l[k].etat === 'offre'), `déjà allumée hors offre (${on.join(', ')}) : l'interrupteur reste, l'offre est dite, elle n'est plus comptée`, JSON.stringify(on.map((k) => vu.l[k])));
  const H = await Q((r) => { const c = r.querySelector('.corps6'); return c ? c.scrollHeight - c.clientHeight : 0; });
  fs.mkdirSync(SORTIE, { recursive: true }); if (H > 40) { await pg.setViewportSize({ width: largeur, height: Math.min(3000, 900 + H) }); await pg.waitForTimeout(300); }
  await pg.screenshot({ path: path.join(SORTIE, `${nom}.png`) }); await pg.setViewportSize({ width: largeur, height: 900 });
  const k = Object.keys(attendu)[0];
  if (k) { await clic(`[data-tu17="${k}"] [data-auto-offre]`, 700); dit(await Q((r) => !!r.querySelector('.of8-voile, [data-of8-feuille], [data-offres8], .of8')), `${k} : toucher ouvre les offres`); }
  dit(!t.erreurs.length, 'aucune erreur de page', t.erreurs.join(' | '));
  await t.ctx.close();
}
const PRO_SEULES = { paliers: 'pro', relance: 'pro', agent: 'pro' }, GRATUIT_FERMEES = Object.assign({ baisse: 'extension', cycle: 'extension', brouillons: 'extension', sauvegarde: 'extension', stockauto: 'extension', 'av-msgVente': 'extension', 'av-msgFinalise': 'extension', 'av-msgRelais': 'extension', 'av-msgEvaluation': 'extension', 'av-eval5': 'extension' }, PRO_SEULES);
const OFFRES_B = { 'offre-gratuit': { plan: 'gratuit', scheme: 'light', largeur: 1440, vif: false, fermees: GRATUIT_FERMEES }, 'offre-gratuit-tel': { plan: 'gratuit', scheme: 'dark', largeur: 390, vif: true, fermees: GRATUIT_FERMEES }, 'offre-starter': { plan: 'extension', scheme: 'dark', largeur: 1440, vif: true, fermees: PRO_SEULES },
  'offre-pro': { plan: 'pro', scheme: 'light', largeur: 1440, vif: false, fermees: {} }, 'offre-ancien': { plan: 'solo', scheme: 'light', largeur: 1440, vif: false, fermees: {} }, 'offre-pas-su': { plan: null, scheme: 'light', largeur: 1440, vif: false, fermees: {} } };

(async () => {
  console.log(`ext-automatisations-tuiles — ${EXT}`);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const S = (process.env.SCENARIOS || 'sombre-vif,clair-vif,sombre-eteint,tel-vif,' + Object.keys(OFFRES_B).join(',')).split(',');
  const DEF = { 'sombre-vif': { scheme: 'dark', largeur: 1440, vif: true }, 'clair-vif': { scheme: 'light', largeur: 1440, vif: true }, 'sombre-eteint': { scheme: 'dark', largeur: 1440, vif: false }, 'clair-eteint': { scheme: 'light', largeur: 1440, vif: false }, 'tel-vif': { scheme: 'dark', largeur: 390, vif: true } };
  for (const s of S) { try { if (OFFRES_B[s]) await scenarioOffre(nav, Object.assign({ nom: s }, OFFRES_B[s])); else await scenario(nav, Object.assign({ nom: s }, DEF[s])); } catch (e) { ko++; console.log(`  ❌ ${s} — a levé : ${String(e && e.stack).slice(0, 300)}`); } }
  await nav.close();
  console.log(`\next-automatisations-tuiles : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
