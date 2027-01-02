// (29 déc., v18-stats) LES BOUTONS DE « STATISTIQUES » DANS L'APP, AU VRAI APPUI — le pendant de scripts/bancs/stats-boutons.cjs (l'extension).
//  Julien : « J'en ai marre que tous les boutons ne marchent pas », « il faut que tout soit parfait ». La base INVENTÉE de graphes.cjs
//  (rien de réel), le vrai build, à 1512 (souris) et 390 (doigt), sombre :
//   A chaque bouton de l'écran (périodes, ‹ ›, sites, chaque ligne de la liste, chaque cadre de la grille, ⤢, ?, tableau) : UN appui au
//     centre de ce qui est vraiment dessous ⇒ quelque chose de visible change (la vue, un data-*) ;
//   B la carte Marques : toucher une marque ⇒ SES chiffres (ventes, vendu, prix moyen, bénéfice et SA couverture) ;
//   C le montant d'un classement dit sur combien de ventes la marque est connue et le vendu en tout ; chaque carte dit sa période ;
//   D les axes de comptes disent leur unité (« ventes ») ; le délai ne finit jamais par une colonne vide ; la cascade dit chaque montant,
//     « Il reste » compris, jamais « −0 € » ; aucun « 1 jours », « 0 jours », « 1 ventes ».
//  npm run build && node scripts/bancs/stats-boutons-app.cjs   (BANC_DIST, LARGEURS=1512,390, SHOTS=<dossier>)
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const G = fs.readFileSync(path.join(__dirname, 'graphes.cjs'), 'utf8');
const base0 = new Function('fabriquer', G.slice(G.indexOf('function base(neuf)'), G.indexOf('const lire = (pg)')) + '\nreturn base;')(fabriquer);
// La marque d'une vente est celle de SON annonce, reliée par SA transaction (src/marqueLue.js) : un article vendu quitte le dressing, la base
// de graphes.cjs n'en relie donc aucune. Ici, les deux tiers des ventes à transaction gardent leur annonce (marque, taille, date) dans le
// dressing lu ; le dernier tiers reste sans marque (la couverture « marque connue pour K ventes sur N » a ainsi un vrai K < N).
const MQ = ['Nike', 'Adidas', 'Longchamp', 'New Balance', 'Asics'];
function base(neuf) {
  const b = base0(neuf); let i = 0;
  for (const r of b.rows.filter((r) => /_txn_/.test(r.id))) { const t = r.data.payload.transaction; if (!t || !t.item_id || t.status < 300) continue; i++; if (i % 3 === 0) continue;
    const uid = r.id.split('_')[1], L = b.rows.find((x) => x.id === `harvest_${uid}_listings`); if (!L) continue;
    L.data.payload.items.push({ id: t.item_id, title: 'article', brand_title: MQ[i % 5], size_title: String(38 + (i % 6)), status: 'Très bon état', price: { amount: '40.0', currency_code: 'EUR' }, created_at_ts: Math.floor(Date.now() / 1000) - (200 + i) * 86400, photos: [] }); L.data.nItems = L.data.payload.items.length; }
  return b;
}
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const W of (process.env.LARGEURS || '1512,390').split(',').map(Number)) {
      const tel = W < 600; console.log('── ' + W);
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre: true, b: base(false), url: '/?tab=dashboard', ls: { vrm_design_v2: '1', vrm_banc_dom_ancien: '0', vrm_gx_periode: 'tout' } });
      try {
        const RES = []; if (process.env.TRACE) pg.on('response', async (r) => { const u = decodeURIComponent(r.url()); if (!/txn|listings|litige|listing_dates|conv/.test(u)) return; let n = '?'; try { const j = await r.json(); n = Array.isArray(j) ? j.length + ' ' + JSON.stringify(j[0] || null).slice(0, 160) : typeof j; } catch (_) {} RES.push(r.status() + ' ' + u.replace(/^.*app_data\?/, '').slice(0, 170) + ' → ' + n); });
        await P.pret(pg);
        await pg.waitForFunction(() => { const c = document.querySelector('[data-gx-poste] [data-gx]'); return c && c.getAttribute('data-gx-etat') !== 'lecture'; }, null, { timeout: 60000 }).catch(() => {});
        await pg.waitForFunction(() => { const e = document.querySelector('[data-gx-choix="marque"]'); return e && e.getAttribute('data-gx-choix-etat') === 'lu'; }, null, { timeout: 60000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const appui = async (sel, i = 0) => {
          const q = await pg.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return b.width && b.height ? [b.left + b.width / 2, b.top + b.height / 2] : null; }, [sel, i]);
          if (!q) return false; await pg.waitForTimeout(80);
          const r = await pg.evaluate(([s, i]) => { const b = document.querySelectorAll(s)[i].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [sel, i]);
          if (tel) await pg.touchscreen.tap(r[0], r[1]); else { await pg.mouse.move(r[0], r[1], { steps: 3 }); await pg.mouse.click(r[0], r[1]); }
          return true;
        };
        const etat = () => pg.evaluate(() => { const m = document.querySelector('[data-gx-mur]'), s = document.querySelector('.gx-suite'); const f = document.querySelector('[data-gx-dates-feuille]'), t = (m ? m.outerHTML : '') + (s ? s.outerHTML : '') + (f ? f.outerHTML : ''); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h + ':' + scrollY; });
        const texte = () => pg.evaluate(() => [document.querySelector('[data-gx-mur]'), document.querySelector('.gx-suite')].filter(Boolean).map((e) => e.innerText).join(' ').replace(/[\u00a0\u202f\s]+/g, ' '));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `app-${W}-statistiques.png`) });

        // A. LE BALAYAGE
        const liste = await pg.evaluate(() => { const L = [], vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
          for (const racine of [document.querySelector('[data-gx-mur]'), document.querySelector('.gx-suite')].filter(Boolean)) racine.querySelectorAll('button, [data-gx-cadre], [role="tab"], [role="radio"]').forEach((e) => { if (e.disabled || !vis(e)) return; const at = [...e.attributes].filter((a) => /^data-gx|^aria-label$/.test(a.name)).map((a) => `[${a.name}="${a.value.replace(/"/g, '\\"')}"]`).join(''); if (!at) return; const s = `${e.tagName.toLowerCase()}${at}`; L.push([s, Math.max(0, [...document.querySelectorAll(s)].indexOf(e)), (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)]); });
          return L; });
        const morts = [];
        for (const [s, i, nom] of liste) { const av = await etat();
          // un choix DÉJÀ pris (radio coché, bouton enfoncé) ne change rien : c'est voulu, on ne le compte pas mort ; on le juge quand il ne l'est pas
          if (await pg.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; return !!e && (e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-pressed') === 'true'); }, [s, i])) continue;
          if (!(await appui(s, i))) continue; await pg.waitForTimeout(tel ? 450 : 300); let vu = (await etat()) !== av; for (let k = 0; k < 6 && !vu; k++) { await pg.waitForTimeout(250); vu = (await etat()) !== av; }   // une machine chargée redessine plus tard ; rien après 1,8 s = mort
          // un cadre touché remonte l'écran en douceur : l'appui suivant du banc pouvait tomber pendant ce défilement. Page calme, on rejuge UNE fois ; un vrai bouton mort le reste.
          if (!vu) { const av2 = await etat(); await pg.waitForTimeout(700); if (await appui(s, i)) { await pg.waitForTimeout(900); vu = (await etat()) !== av2; } }
          if (!vu) morts.push(nom || s);
          // un geste qui MÈNE ailleurs (« N articles dorment » ouvre Annonces) a marché : on revient à l'écran pour juger la suite
          if (!(await pg.evaluate(() => !!document.querySelector('[data-gx-mur]')))) { await pg.goto(`http://localhost:${P.PORT}/?tab=dashboard`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); await pg.waitForFunction(() => { const e = document.querySelector('[data-gx-choix="marque"]'); return e && e.getAttribute('data-gx-choix-etat') !== 'lecture'; }, null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(800); }
          if (await pg.evaluate(() => !!document.querySelector('[data-gx-dates-feuille]'))) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); } }   // le choix de dates (un portail) est refermé, comme on le fait
        dit(liste.length >= 20 && !morts.length, `A ${W} : ${liste.length} boutons touchés au vrai appui, aucun mort`, morts);

        // B. LA MARQUE CHOISIE
        await pg.evaluate(() => { const e = document.querySelector('[data-gx-site-choix=""]'); if (e) e.click(); });
        await pg.evaluate(() => { const e = document.querySelector('[data-gx-p="tout"]'); if (e) e.click(); });
        await pg.waitForTimeout(400);
        await appui('[data-gx-choix="marque"]'); await pg.waitForTimeout(500);
        const mq = await pg.evaluate(() => [...document.querySelectorAll('.gx-scene [data-gx-marque]')].map((e) => e.getAttribute('data-gx-marque')));
        dit(mq.length >= 2, `B ${W} : la carte Marques propose ses marques`, mq.length ? mq : await pg.evaluate(() => { const e = document.querySelector('[data-gx-choix="marque"]'), c = document.querySelector('.gx-scene [data-gx]'); return [e && e.getAttribute('data-gx-choix-etat'), e && e.getAttribute('data-gx-choix-val'), c && c.getAttribute('data-gx'), c && c.innerText.slice(0, 200)]; }));
        const couvM = await pg.evaluate(() => { const e = document.querySelector('.gx-scene [data-gx="marque"] .gx-couv'); return e ? e.textContent.replace(/[\u00a0\u202f\s]+/g, ' ') : null; });
        dit(/marque connue : [\d ]+ sur [\d ]+ · .* en tout · Depuis le début/.test(couvM || ''), `C ${W} : Marques dit sur combien de ventes la marque est connue, le vendu en tout, et sa période`, couvM);
        if (mq.length) {
          await appui(`.gx-scene [data-gx-marque="${mq[0]}"]`); await pg.waitForTimeout(500);
          const f = await pg.evaluate(() => { const e = document.querySelector('[data-gx-fiche-marque]'); return e ? { m: e.getAttribute('data-gx-fiche-marque'), n: e.getAttribute('data-gx-n'), t: e.innerText.replace(/\s+/g, ' ') } : null; });
          dit(!!f && f.m === mq[0] && Number(f.n) > 0 && /Prix moyen/.test(f.t) && /prix d.achat connu/.test(f.t), `B ${W} : « ${mq[0]} » touchée ⇒ SES chiffres et la couverture de son bénéfice`, f);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `app-${W}-marque-choisie.png`) });
          await appui(`.gx-scene [data-gx-marque="${mq[0]}"]`); await pg.waitForTimeout(400);
          dit(!(await pg.evaluate(() => !!document.querySelector('[data-gx-fiche-marque]'))), `B ${W} : la toucher encore rend toutes les marques`);
        }

        // D. LES AXES, LE DÉLAI, LA CASCADE, LES MOTS
        await appui('[data-gx-choix="prix"]'); await pg.waitForTimeout(450);
        dit(await pg.evaluate(() => { const e = document.querySelector('.gx-scene [data-gx="prix"] [data-gx-unite]'); return !!e && e.textContent === 'ventes'; }), `D ${W} : l'axe des prix de vente dit « ventes »`);
        await appui('[data-gx-choix="delai"]'); await pg.waitForTimeout(450);
        const dl = await pg.evaluate(() => { const e = document.querySelector('.gx-scene [data-gx-delai]'); return e ? e.getAttribute('data-gx-delai') : null; });
        if (dl != null) dit(Number(dl.split(',').pop()) > 0, `D ${W} : le délai ne finit pas par une colonne vide`, dl);
        await appui('[data-gx-choix="cascade"]'); await pg.waitForTimeout(450);
        const cas = await pg.evaluate(() => [...document.querySelectorAll('.gx-scene [data-gx-marche]')].map((e) => [e.getAttribute('data-gx-marche'), e.textContent]));
        if (cas.length) dit(cas.length === 4 && cas.every(([, t]) => t && !/^−?0\s*€$/.test(t.replace(/\u00a0/g, ' '))), `D ${W} : la cascade dit chaque montant, « Il reste » compris, jamais « −0 € »`, cas);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `app-${W}-cascade.png`) });
        for (const p of ['mois', 'annee', 'tout']) { await pg.evaluate((p) => { const e = document.querySelector(`[data-gx-p="${p}"]`); if (e) e.click(); }, p); await pg.waitForTimeout(500); const x = await texte(); const faux = x.match(/(?<![\d,.])(0|1) (jours|ventes|articles|versements)\b/g); dit(!faux, `D ${W} · ${p} : aucun « 1 jours », « 0 jours », « 1 ventes »`, faux); }
        // E. LE CHOIX DE DATES (29 déc.) — les chiffres de la plage, comparés à ceux qu'un AUTRE chemin donne pour les mêmes jours :
        //   « Mois dernier » = la vue Mois du mois d'avant (‹) ; du 1er au 15 = la somme des 15 premières colonnes de ce mois.
        await pg.evaluate(() => { const e = document.querySelector('[data-gx-p="mois"]'); if (e) e.click(); }); await pg.waitForTimeout(400);
        await appui('[data-gx-aller="-1"]'); await pg.waitForTimeout(500);
        await appui('[data-gx-choix="colonnes"]'); await pg.waitForTimeout(500);
        const mur = () => pg.evaluate(() => { const m = document.querySelector('[data-gx-mur]'); return { c: Number(m.getAttribute('data-gx-total')), n: Number(m.getAttribute('data-gx-n')), p: m.getAttribute('data-gx-periode') }; });
        const M = await mur(), cols = await pg.evaluate(() => { const e = document.querySelector('.gx-scene [data-gx-colonnes]'); return e ? e.getAttribute('data-gx-colonnes').split(',').map(Number) : null; });
        const d = new Date(), an = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(), mo = (d.getMonth() + 11) % 12, j = (k) => `${an}-${String(mo + 1).padStart(2, '0')}-${String(k).padStart(2, '0')}`;
        dit(M.p === 'mois' && M.n > 0 && Array.isArray(cols) && cols.reduce((t, x) => t + x, 0) === M.c, `E ${W} : le mois d'avant, lu par la vue Mois (${M.n} ventes, ${M.c} c)`, [M, cols && cols.length]);
        await appui('[data-gx-p="plage"]'); await pg.waitForTimeout(400);
        const F = await pg.evaluate(() => { const f = document.querySelector('[data-gx-dates-feuille]'); return f ? { k: f.getAttribute('data-gx-dates-feuille'), mois: f.querySelectorAll('.gx-dates-mois').length, r: [...f.querySelectorAll('[data-gx-raccourci]')].map((e) => e.getAttribute('data-gx-raccourci')), petits: [...f.querySelectorAll('button')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 40 || b.width < 38); }).length, foc: document.activeElement && document.activeElement.getAttribute('data-gx-raccourci') } : null; });
        dit(!!F && F.k === (tel ? 'feuille' : 'calendrier') && F.mois === (tel ? 1 : 2) && F.r.join() === '7j,30j,ceMois,moisDernier,cetteAnnee,anneeDerniere,tout' && !F.petits && F.foc === '7j', `E ${W} : « Dates » ouvre ${tel ? 'une feuille, un mois' : 'deux mois'}, les 7 raccourcis, rien sous 44 px, le focus dedans`, F);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `app-${W}-dates.png`) });
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
        dit(!(await pg.evaluate(() => !!document.querySelector('[data-gx-dates-feuille]'))), `E ${W} : Échap ferme le choix de dates`);
        await appui('[data-gx-p="plage"]'); await pg.waitForTimeout(400);
        await appui('[data-gx-raccourci="moisDernier"]'); await pg.waitForTimeout(600);
        const R1 = await mur(), nom1 = await pg.evaluate(() => { const e = document.querySelector('[data-gx-plage]'); return e ? e.textContent.replace(/[\u00a0\u202f]/g, ' ') : null; });
        dit(R1.p === 'plage' && R1.c === M.c && R1.n === M.n && /^du 1 .* au 3[01] /.test(nom1 || ''), `E ${W} : « Mois dernier » = ${R1.n} ventes, ${R1.c} c, exactement la vue Mois ; « ${nom1} »`, [R1, M, nom1]);
        const couvP = await pg.evaluate(() => { const e = document.querySelector('.gx-scene .gx-couv'); return e ? e.textContent.replace(/[\u00a0\u202f]/g, ' ') : ''; });
        dit(/du 1 .* au 3[01] /.test(couvP), `E ${W} : la carte dit la plage dans sa ligne`, couvP);
        // une carte ouvre aussi le choix (son bouton calendrier), puis du 1er au 15 au calendrier
        await appui('.gx-scene [data-gx-dates]'); await pg.waitForTimeout(400);
        await appui(`[data-gx-jour="${j(1)}"]`); await pg.waitForTimeout(150);
        const mi = await pg.evaluate(() => { const e = document.querySelector('[data-gx-dates-plage]'); return e ? e.textContent : ''; });
        await appui(`[data-gx-jour="${j(15)}"]`); await pg.waitForTimeout(150);
        await appui('[data-gx-dates-ok]'); await pg.waitForTimeout(600);
        const R2 = await mur(), att = Array.isArray(cols) ? cols.slice(0, 15).reduce((t, x) => t + x, 0) : NaN;
        dit(/^du 1 /.test(mi) && R2.p === 'plage' && R2.c === att, `E ${W} : du 1er au 15 au calendrier = ${R2.c} c, la somme exacte des 15 premières colonnes (${att} c)`, [mi, R2, att]);
        await appui('[data-gx-choix="colonnes"]'); await pg.waitForTimeout(500);
        const c2 = await pg.evaluate(() => { const e = document.querySelector('.gx-scene [data-gx-colonnes]'); return e ? e.getAttribute('data-gx-colonnes').split(',').map(Number) : null; });
        dit(Array.isArray(c2) && c2.length === 15 && c2.join() === cols.slice(0, 15).join(), `E ${W} : la plage a 15 colonnes, un jour chacune, les mêmes`, [c2 && c2.length]);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `app-${W}-plage.png`) });
        const nan = (await texte()).match(/.{0,30}(NaN|undefined|Invalid Date).{0,20}/g);
        dit(!nan, `E ${W} : la plage ne laisse aucun « NaN » ni « undefined » (comparaison d'années, nom des colonnes)`, nan);
        await appui('[data-gx-p="tout"]'); await pg.waitForTimeout(400);
        dit((await mur()).p === 'tout', `E ${W} : « Depuis le début » quitte la plage`);
        dit(!erreurs.length, `${W} : aucune erreur d’app`, erreurs); if (process.env.TRACE) console.log(RES.join('\n')); if (process.env.TRACE) console.log(await pg.evaluate(() => { const e = document.querySelector('[data-gx-mur]'); const k = Object.keys(e).find((x) => x.startsWith('__reactFiber')); let f = e[k]; const out = []; while (f) { const p = f.memoizedProps; if (p && 'extras' in p && 'V' in p) { const V = p.V || [], X = p.extras || {}; out.push(JSON.stringify({ nV: V.length, v0: V[0], nA: (p.A || []).length, a0: (p.A || [])[0], txn: X.txn ? Object.keys(X.txn).length : X.txn, t0: X.txn ? Object.entries(X.txn)[0] : null, items: X.items ? Object.keys(X.items).length : X.items, dates: X.dates ? 'ok' : X.dates }).slice(0, 1500)); break; } f = f.return; } return out.join('\n'); }));
      } finally { await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a fini', String(e && e.stack).slice(0, 400)); }
  await nav.close(); console.log(ko ? `\n❌ stats-boutons-app : ${ok} verts, ${ko} rouges` : `\n✅ stats-boutons-app : ${ok} verts, 0 rouge`); process.exit(ko ? 1 : 0);
})();
