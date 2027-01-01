// ════════════════════════════════════════════════════════════════════════════
//  UN CHIFFRE, UN NOM, UNE SOURCE, UN ÉCRAN D'ARRIVÉE (13 déc., chiffres incohérents n° 15 à 22)
//  Des bêta-testeurs ont vu le même mot sur deux montants, une tuile qui ouvre un écran où son chiffre n'est pas, le même
//  bénéfice valoir « — » ici et « 0 € » là, « Vendu, à expédier 0 » à côté de « Ventes 30 », « 214 » écrit sept fois.
//  La VRAIE app (`dist`, BANC_DIST=… pour un autre build), la base de démonstration INVENTÉE (`_base-demo-v4`, rien de réel).
//  Vues : 390 et 1512, sombre et clair (VUES=…). On juge par des data-* et des nombres rendus, jamais un libellé seul :
//    C15 · Aujourd'hui « En attente » (le porte-monnaie) : sa case se touche et ouvre le porte-monnaie d'Argent ; sur Argent, la
//          rangée « À venir » n'a pas le même nom qu'elle si ce n'est pas le même montant ;
//    C16 · la tuile « Ce mois » d'Aujourd'hui ouvre Argent, où le MÊME montant est écrit (data-arg-vendu) ;
//    C17 · la tuile « Bénéfice · semaine » ouvre Ma semaine, où le bénéfice de la même semaine a la même valeur (« — » = « — »),
//          et un « — » n'est jamais comparé à la semaine d'avant ;
//    C18 · Stock (ordinateur) : « Vendu, à expédier » compte les N° à expédier publiés par Ventes (`vrm_colis_aposter`) ;
//    C19 · Factures : « Émises » lues et vides ⇒ une ligne le dit ; les autres factures sous leur titre ;
//    C20 · Statistiques : la marge dit sa base sur le total des ventes de l'écran (« 17 finalisées sur 65 ») ;
//    C22 · Stock : aucun nombre écrit deux fois par les chiffres de tête (puces, sites, cases, titre « À ranger », segment).
//    (C21, plus de « ≥ » sur les tuiles d'Aujourd'hui : scripts/audit-argent-graphiques.cjs, avec sa mutation.)
//  Preuve rouge : BANC_DIST=<dist d'origin/main> ⇒ chaque contrôle C15–C20, C22 est rouge (le code d'avant).
//    node scripts/bancs/chiffres-une-source.cjs   (BANC_DIST=<dist> · VUES=390-sombre,… · BANC_CAPTURES=<dossier>)
//  Captures à REGARDER (§6.2). Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
// Le design servi (natif) : sans ce choix, la garde réseau pose l'échafaudage du DOM d'avant le 17 nov.
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const juges = {};
const juge = (k) => { juges[k] = (juges[k] || 0) + 1; };
const LS = { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) };

async function ouvrir(nav, W, sombre, tab) {
  const b = fabriquerDemo(); b.garderEcritures = true;
  // (1er janv. 2027) Un meuble et huit articles EN LIGNE déjà rangés : sans eux « À ranger » valait « En ligne » par hasard (deux notions, un même nombre), et C22 ne jugeait rien.
  const M = b.main[0].data, enL = new Set(b.rows.filter((l) => /^harvest_.*_listings$/.test(l.id)).flatMap((l) => (((l.data || {}).payload || {}).items || []).map((x) => String(x.id))));
  M.vrm_meubles = [{ id: 'mA', name: 'Étagère', cols: 4, rows: 3, ordre: 0 }];
  M.vrm_slots = Object.fromEntries(Object.entries(M.vinted_annonce_numeros).filter(([k]) => enL.has(k)).slice(0, 8).map(([, f], i) => [String(f.numero), { m: 'mA', i }]));
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=' + tab, dsf: 1, ls: LS });
  await P.pret(o.pg);
  return o;
}
const aller = async (o, tab) => { await o.pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), tab); };
const visible = (pg, sel, ms = 15000) => pg.waitForFunction((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length && !e.closest('[hidden],[data-ecran-cache]')), sel, { timeout: ms }).then(() => true).catch(() => false);
const lireVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.closest('[hidden],[data-ecran-cache]')); if (!e) return null;
  return { tag: e.tagName, texte: (e.innerText || '').replace(/\s+/g, ' ').trim(), attrs: Object.fromEntries([...e.attributes].map((a) => [a.name, a.value])),
    lib: ((e.querySelector('.n-v4-case-l') || {}).innerText || '').trim(), parent: e.parentElement ? Object.fromEntries([...e.parentElement.attributes].map((a) => [a.name, a.value])) : {} }; }, sel);
const toucher = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.closest('[hidden],[data-ecran-cache]')); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); return true; } return false; }, sel);
const capture = (o, nom) => o.pg.screenshot({ path: path.join(CAPT, `chiffres-une-source-${nom}.png`) }).catch(() => {});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      // ── C15 · C16 · C17 : depuis Aujourd'hui (le téléphone : le porte-monnaie et les tuiles du bas sont la maquette v4) ──
      let o = null;
      try {
        o = await ouvrir(nav, W, sombre, 'journee');
        const aPm = await visible(o.pg, '[data-pm-case="attente"]', W < 600 ? 20000 : 6000);
        if (!aPm) console.log(`   (${vue} : pas de porte-monnaie en cases sur Aujourd'hui à cette largeur — C15 à C17 jugés au téléphone)`);
        else {
          await capture(o, `${vue}-journee`);
          // C15
          const pm = await lireVisible(o.pg, '[data-pm-case="attente"]');
          dit(pm.tag === 'BUTTON', `${vue} C15 : la case « ${pm.lib} » (porte-monnaie) se touche`, `balise ${pm.tag}`);
          await toucher(o.pg, '[data-pm-case="attente"]');
          const ouvert = await visible(o.pg, '#compta-porte-monnaie[open]', 15000);
          dit(ouvert, `${vue} C15 : toucher « ${pm.lib} » ouvre le porte-monnaie d'Argent`);
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
          const AV = '[data-arg-avenir="attente"], [data-q4-cle="attente"]';   // (27 déc.) la rangée « À venir » est devenue le carré « En attente »
          await visible(o.pg, AV, 20000);
          const av = await lireVisible(o.pg, AV);
          const libAv = av ? (av.texte.match(/^[^\d—€]+/u) || [''])[0].trim() : '';
          const centsAv = av ? av.attrs['data-v2-argent-valeur'] || '' : '';
          const centsPm = pm.parent['data-pm-attente'] || '';
          dit(!!av && centsAv !== '', `${vue} C15 : Argent montre son argent en attente, avec un montant lu`, JSON.stringify(av && av.attrs));
          if (av) { juge('C15'); dit(libAv !== pm.lib || centsAv === centsPm, `${vue} C15 : « ${pm.lib} » (${centsPm}) et « ${libAv} » (${centsAv}) : un même nom ⇒ un même montant`); }
          await capture(o, `${vue}-argent`);
          // C16
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
          // Les tuiles « Ce mois » et « Bénéfice · semaine » sont devenues les indicateurs Jour · Semaine · Mois : le même chiffre, à la période touchée.
          const indicateur = async (periode, cle) => { await visible(o.pg, `[data-v4-ind-p="${periode}"]`, 20000); await toucher(o.pg, `[data-v4-ind-p="${periode}"]`);
            await visible(o.pg, `[data-v4-ind-periode="${periode}"] [data-v4-ind-cle="${cle}"]`, 15000); const e = await lireVisible(o.pg, `[data-v4-ind-periode="${periode}"] [data-v4-ind-cle="${cle}"]`); const v = e ? e.attrs['data-v4-ind-v'] : null; return v ? String(Math.round(Number(v) * 100)) : v; };   // l'attribut est en euros
          const cM = await indicateur('mois', 'ca');
          if (!cM) dit(false, `${vue} C16 : le CA du mois d'Aujourd'hui porte un montant lu`, String(cM));
          else {
            await aller(o, 'compta');
            await visible(o.pg, '[data-arg-v4-vue]', 20000);
            const trouve = await visible(o.pg, `[data-arg-vendu="${cM}"]`, 15000);
            juge('C16'); dit(trouve, `${vue} C16 : le CA du mois (${cM} c) est écrit au même montant dans Argent`);
            const nEnCours = await o.pg.evaluate(() => { const e = document.querySelector('[data-arg-vendu]'); return e ? e.getAttribute('data-arg-en-cours') : null; });
            if (trouve) dit(nEnCours != null, `${vue} C16 : les ventes pas encore finalisées sont comptées à côté (${nEnCours})`);
          }
          // C17
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
          const cB = await indicateur('semaine', 'benefice');
          await toucher(o.pg, '[data-v4-ind-periode="semaine"] [data-v4-ind-cle="benefice"][data-v4-ind-ouvre="semaine"]');
          const ms = await visible(o.pg, '[data-ma-semaine]', 15000);
          dit(ms, `${vue} C17 : « Bénéfice · semaine » ouvre Ma semaine (la même semaine)`);
          if (!ms) { await o.pg.goto(`http://localhost:${P.PORT}/?tab=semaine`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await visible(o.pg, '[data-ma-semaine]', 15000); }
          await o.pg.waitForTimeout(1500);
          const br = await o.pg.evaluate(() => { const w = document.querySelector('[data-ms-chiffre="brut"]'); if (!w) return null; const v = w.querySelector('[data-ms-valeur]'); const e = w.querySelector('[data-ms-ecart]');
            const n = document.querySelector('[data-ms-chiffre="ventes"] [data-ms-valeur]');
            return { v: v ? v.getAttribute('data-ms-valeur') : null, ecart: e ? e.getAttribute('data-ms-ecart') : null, ventes: n ? n.getAttribute('data-ms-valeur') : null }; });
          await capture(o, `${vue}-semaine`);
          juge('C17');
          dit(br && br.v === cB, `${vue} C17 : le bénéfice de la semaine vaut la même chose sur Aujourd'hui (« ${cB || '—'} ») et Ma semaine (« ${br && br.v ? br.v : '—'} »)`, JSON.stringify(br));
          if (br && !br.v) dit(!br.ecart, `${vue} C17 : un bénéfice « — » n'est comparé à rien (aucun écart)`, JSON.stringify(br));
        }
        dit(!o.erreurs.length, `${vue} : aucune erreur de page (Aujourd'hui, Argent, Ma semaine)`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `${vue} C15–C17 s'exécutent`, String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); o = null; }

      // ── C18 · C22 : Stock, puis C20 : Statistiques, après le passage par Ventes (qui publie les colis à expédier et le relevé) ──
      try {
        o = await ouvrir(nav, W, sombre, 'ventes');
        await o.pg.waitForFunction(() => { try { const p = JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null'); return !!(p && Array.isArray(p.liste)); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
        const attendu = await o.pg.evaluate(() => { try { const p = JSON.parse(localStorage.getItem('vrm_colis_aposter') || 'null');
          return p && Array.isArray(p.liste) ? new Set(p.liste.flatMap((x) => String(x.num || '').split(/[\s,+·&/]+/)).filter(Boolean).map((x) => String(x).toUpperCase())).size : null; } catch (_) { return null; } });
        dit(attendu != null && attendu > 0, `${vue} C18 : Ventes publie ses colis à expédier, par N° (${attendu})`);
        await aller(o, 'garage');
        await visible(o.pg, '.vrm-main [data-stock-actuelles], .vrm-main [data-et-statut-filtre], .vrm-main [data-v4st-duo]', 30000);
        await o.pg.waitForTimeout(3500);
        await capture(o, `${vue}-stock`);
        const st = await o.pg.evaluate(() => {
          const vis = (e) => e && e.getClientRects().length && !e.closest('[hidden],[data-ecran-cache],[inert]');
          const main = document.querySelector('.vrm-main') || document.body;
          const puces = [...main.querySelectorAll('[data-et-statut-filtre]')].filter(vis).map((e) => ({ k: e.getAttribute('data-et-statut-filtre'), n: e.getAttribute('data-et-n') }));
          // Les chiffres de TÊTE de l'écran (jamais les rangées d'articles : un N°, une pointure).
          const textes = [];
          const pousse = (e, quoi) => { if (vis(e)) textes.push({ quoi, t: (e.innerText || '').replace(/\s+/g, ' ').trim() }); };
          main.querySelectorAll('[data-et-statut-filtre]').forEach((e) => pousse(e, 'statut'));
          main.querySelectorAll('[data-fsc="stock"] [data-fsc-choix], [data-fsc="stock"] [data-fsc-site]').forEach((e) => pousse(e, 'site'));
          main.querySelectorAll('[data-v4st-duo] .n-v4-case, [data-v4st-duo] .ro-val, [data-v4st-duo] .ro-leg').forEach((e) => pousse(e, 'case'));
          main.querySelectorAll('[data-sr-groupe="aranger"] .n-groupe-titre-texte').forEach((e) => pousse(e, 'titre'));
          main.querySelectorAll('[data-sr-segment] [role="radio"], [data-sr-segment] button').forEach((e) => pousse(e, 'segment'));
          document.querySelectorAll('[data-sr-lancer]').forEach((e) => pousse(e, 'ranger'));
          const compte = {};
          for (const x of textes) for (const n of (x.t.match(/\d[\d\s  ]*\d|\d/g) || []).map((s) => s.replace(/[\s  ]/g, ''))) { if (Number(n) >= 2) (compte[n] = compte[n] || []).push(x.quoi); }
          return { puces, textes, doubles: Object.entries(compte).filter(([, l]) => l.length > 1) };
        });
        console.log(`   ${vue} stock : ${JSON.stringify(st.puces)} · têtes ${JSON.stringify(st.textes.map((x) => x.quoi + ':' + x.t))}`);
        if (st.puces.length) {
          const v = st.puces.find((p) => p.k === 'vendue');
          juge('C18'); dit(!!v && Number(v.n) === attendu, `${vue} C18 : « Vendu, à expédier » = les ${attendu} N° à expédier de Ventes (case ou pas)`, JSON.stringify(st.puces));
        } else console.log(`   (${vue} : pas de rangée de statuts à cette largeur — C18 jugé à l'ordinateur)`);
        juge('C22'); dit(!st.doubles.length, `${vue} C22 : aucun nombre écrit deux fois en tête du Stock`, JSON.stringify(st.doubles));
        // La marge vient du relevé que Ventes publie : Statistiques s'ouvre DANS la même visite (comme une personne).
        await aller(o, 'stats');
        const s = await visible(o.pg, '[data-sa-tuile="marge"][data-sa-tuile-v]:not([data-sa-tuile-v=""]), [data-ps-marge]:not([data-ps-marge=""])', 25000);
        if (!s) console.log(`   (${vue} : la marge n'est pas montrée à cette largeur)`);
        else {
          const m = await o.pg.evaluate(() => {
            const vis = (e) => e && e.getClientRects().length;
            const t = [...document.querySelectorAll('[data-sa-tuile="ventes"]')].find(vis), mg = [...document.querySelectorAll('[data-sa-tuile="marge"]')].find(vis);
            const t2 = [...document.querySelectorAll('[data-ps-ventes]')].find(vis), mg2 = [...document.querySelectorAll('[data-ps-marge]')].find(vis);
            const T = t ? t.getAttribute('data-sa-tuile-v') : t2 ? t2.getAttribute('data-ps-ventes') : null;
            const M = mg || mg2;
            return { total: T, n: M ? (M.getAttribute('data-sa-marge-n') || M.getAttribute('data-ps-marge-n')) : null, texte: M ? ((M.innerText || '') + ' ' + ((document.querySelector('[data-sa-marge-pourquoi], [data-ps-marge-pourquoi]') || {}).textContent || '')).replace(/\s+/g, ' ') : '' };   // (17 déc.) l'écart des finalisées est sous « Pourquoi ? »
          });
          await capture(o, `${vue}-stats`);
          const nb = (x) => Number(x).toLocaleString('fr-FR').replace(/[\s  ]/g, '');
          const ditTotal = m.total != null && m.texte.replace(/[\s  ]/g, '').includes(nb(m.total));
          juge('C20'); dit(m.total != null && (m.n === m.total || ditTotal), `${vue} C20 : la marge dit sa base sur les ${m.total} ventes de l'écran`, JSON.stringify(m));
        }
        dit(!o.erreurs.length, `${vue} : aucune erreur de page (Ventes, Stock, Statistiques)`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `${vue} C18/C22 s'exécutent`, String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); o = null; }

      // ── C19 : Factures (la liste v4 des factures est celle du téléphone ; à l'ordinateur, Argent → Factures est la banque) ──
      try {
        o = await ouvrir(nav, W, sombre, 'invoices');
        const f = await visible(o.pg, '[data-arg-v4-factures][data-fac-v4-n]:not([data-fac-v4-n=""])', 25000);
        if (!f) console.log(`   (${vue} : les factures v4 ne sont pas lues à cette largeur)`);
        else {
          await o.pg.waitForTimeout(1500);
          const fa = await o.pg.evaluate(() => { const r = [...document.querySelectorAll('[data-arg-v4-factures]')].find((e) => e.getClientRects().length); const n = r.getAttribute('data-fac-v4-n');
            const autres = r.querySelector('[data-fac-v4-autres]'); let p = autres ? autres.previousElementSibling : null;
            return { n, aucune: !!r.querySelector('[data-fac-v4-aucune]'), autres: !!autres, titre: !!(p && p.hasAttribute('data-fac-v4-autres-titre')) }; });
          await capture(o, `${vue}-factures`);
          juge('C19');
          if (fa.n === '0') dit(fa.aucune, `${vue} C19 : aucune facture émise ⇒ une ligne le dit sous « Émises »`, JSON.stringify(fa));
          if (fa.autres) dit(fa.titre, `${vue} C19 : les autres factures sont sous leur titre (hors « Émises »)`, JSON.stringify(fa));
        }
        dit(!o.erreurs.length, `${vue} : aucune erreur de page (Factures)`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `${vue} C19/C20 s'exécutent`, String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); o = null; }
    }
    // Chaque contrôle a été jugé au moins une fois (un banc qui ne juge rien ne prouve rien).
    for (const k of ['C15', 'C16', 'C17', 'C18', 'C19', 'C20', 'C22']) dit(juges[k] > 0, `${k} a été jugé (${juges[k] || 0} vue(s))`);
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
