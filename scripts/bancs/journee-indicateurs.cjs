// ════════════════════════════════════════════════════════════════════════════
//  BANC « INDICATEURS DE MA JOURNÉE » (13 déc.) — Julien : « une ligne journée, semaine, mois … le chiffre d'affaires, le
//  panier moyen … les délais de vente, le top marque … sans texte, juste des informations claires, nettes et précises ».
//
//    node scripts/bancs/journee-indicateurs.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · VUES=390-sombre,390-clair,1512-sombre,1512-clair)
//
//  Vrai `dist/`, base de démonstration INVENTÉE (`_base-demo-v4`, rien de réel). On juge la RÈGLE par les attributs (jamais un
//  libellé) :
//  (14 déc., « fais plutôt graphique en bâton », « une barre pour le CA et le bénéfice … superposé ») : au téléphone un sélecteur
//  Jour · Semaine · Mois, CA · panier · bénéfice, et les bâtons CA + bénéfice ; à l'ordinateur les trois périodes côte à côte.
//    I1 · le sélecteur et les trois cases (téléphone) ; trois périodes, panier · bénéfice (ordinateur) ;
//    I2 · le CA de la semaine = le vendu du grand chiffre (`data-v4-vendu`, la même source) ; aucune case « lue » ne dit « — » ;
//    I3 · le panier moyen = CA ÷ ventes quand les deux sont lus en entier (la règle de statsPeriodes), sinon pas de panier ;
//    I5 · « pas su » s'écrit « — », jamais 0 ; une case partielle porte sa couverture k/n ou son manque nommé (jamais « ≥ », fix-chiffres n° 21) ;
//    I6 · cases de même hauteur, rien qui déborde de la gouttière ;
//    I10 · 7 / 8 / 6 bâtons ; le dernier = le CA de la case, sa part bénéfice = le bénéfice de la case (pas su ⇒ rien, jamais 0) ;
//          un bâton pas su n'a pas de bénéfice ; la part bénéfice n'est jamais plus haute que la barre ;
//    I11 · changer de période ne change aucune hauteur ;
//    I12 · la pastille choisie reste DANS le rail, retraits égaux haut / bas / bord (±0,5 px), pour Jour, Semaine et Mois ;
//    I7 · rien ne bouge : chaque case est posée pendant la lecture (squelette) et garde son rectangle une fois lue.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const ORDRE = 'ca,panier,benefice';
const BATONS = { jour: 7, semaine: 8, mois: 6 };

const relever = () => {
  const tout = document.querySelector('[data-v4-ind]');
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + window.scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
  const blocs = [...document.querySelectorAll('[data-v4-ind-periode]')].map((b) => {
    const g = b.querySelector('[data-v4-ind-batons]');
    return {
      p: b.getAttribute('data-v4-ind-periode'),
      cases: [...b.querySelectorAll('[data-v4-ind-cle]')].map((c) => { const v = c.querySelector('.n-v4-ind-v'), s = c.querySelector('.n-v4-ind-s');
        return { cle: c.getAttribute('data-v4-ind-cle'), v: c.getAttribute('data-v4-ind-v'), etat: c.getAttribute('data-v4-ind-etat'), texte: (v && v.textContent || '').trim(), sous: (s && s.textContent || '').trim(), partiel: c.getAttribute('data-v4-partiel') || '', ...rect(c) }; }),
      batons: g ? g.getAttribute('data-v4-ind-batons') : null,
      benefs: g ? g.getAttribute('data-v4-ind-benefs') : null,
      cols: g ? g.querySelectorAll('[data-v4-ind-col]').length : 0,
      // la part bénéfice ne dépasse jamais la barre du CA, et n'existe pas sans CA (mesuré au rendu)
      // (14 déc.) un vrai 0 € : aucune barre ; pas su : aucune barre et le « — » ; un bâton lu > 0 : sa barre
      colsEtat: g ? [...g.querySelectorAll('[data-v4-ind-col]')].map((c) => ({ e: c.getAttribute('data-v4-ind-etat-col'), i: !!c.querySelector('.n-v4-ind-col-zone > i'), em: !!c.querySelector('.n-v4-ind-col-zone > em'), neg: c.getAttribute('data-v4-ind-neg') === '1', s: !!c.querySelector('.n-v4-ind-neg') })) : [],
      deborde: g ? [...g.querySelectorAll('[data-v4-ind-col]')].filter((c) => { const i = c.querySelector('i'), bb = c.querySelector('i > b'); return bb && (!i || bb.getBoundingClientRect().height > i.getBoundingClientRect().height + 0.5); }).length : 0,
      graphe: rect(g), bloc: rect(b),
    };
  });
  const g = document.querySelector('[data-v4-vendu]');
  return { blocs, choix: tout ? tout.getAttribute('data-v4-ind-choix') : null, seg: [...document.querySelectorAll('[data-v4-ind-p]')].map((x) => x.getAttribute('data-v4-ind-p')).join(','),
    valeurs: tout ? JSON.parse(tout.getAttribute('data-v4-ind-valeurs') || '{}') : {}, venduSemaine: g ? g.getAttribute('data-v4-vendu') : null, W: document.documentElement.clientWidth };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0, refSemaine = null;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  const base = `${process.env.BANC_URL || `http://localhost:${P.PORT}`}`;
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      const contexte = W < 600 ? { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 } : null;
      const o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte,
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      // L'app a déjà tourné : Ventes publie le bénéfice par jour et le relevé que Ma journée lit (comme chez un vendeur).
      await o.pg.goto(`${base}/?tab=ventes`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await o.pg.waitForFunction(() => { try { return Object.keys(localStorage).some((k) => /vrm_benefice_jours/.test(k)); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      // I7 · la lecture TENUE : les cases sont relevées pendant l'attente, puis lues.
      let lacher; const feu = new Promise((r) => { lacher = r; });
      await o.pg.route('**/rest/v1/app_data**', async (route) => { await feu; return route.fallback(); });
      await o.pg.goto(`${base}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-v4-ind-periode]', { timeout: 25000 }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const avant = await o.pg.evaluate(relever);
      lacher();
      await P.pret(o.pg); await o.pg.waitForTimeout(2500);
      // (1er janv., §6.5) l'état LU se juge, pas un délai : sur une machine chargée, le CA de la semaine n'était pas encore posé
      // (« … €  · 76700 c »). 20 s au plus ; jamais là ⇒ I2 rougit comme avant.
      await o.pg.waitForFunction(() => { const t = document.querySelector('[data-v4-ind-valeurs]'); if (!t) return true; try { const v = JSON.parse(t.getAttribute('data-v4-ind-valeurs') || '{}'); return !!(v.semaine && v.semaine.ca && v.semaine.ca.v != null && v.semaine.ca.v !== ''); } catch (_) { return false; } }, null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(400);
      const R = await o.pg.evaluate(relever);
      const tag = vue;
      // (14 déc., ordi-sobre — Julien : « pareil que l'iPhone ») à l'ordinateur, Aujourd'hui prend la composition du téléphone
      // (deux colonnes) : sans le bloc « Chiffres » de l'ancienne page, les indicateurs ont la forme du téléphone et la même règle.
      const tel = W < 760 || !!(await o.pg.$('.n-v4-journee'));
      // I1
      dire(tel ? (R.seg === 'jour,semaine,mois' && R.blocs.length === 1 && R.blocs[0].cases.map((c) => c.cle).join(',') === ORDRE)
        : (R.blocs.map((b) => b.p).join(',') === 'jour,semaine,mois' && R.blocs.every((b) => b.cases.map((c) => c.cle).join(',') === 'panier,benefice')),
        `${tag} · I1 ${tel ? 'sélecteur Jour · Semaine · Mois, CA · panier · bénéfice' : 'trois périodes côte à côte, panier · bénéfice (le CA est dans « Chiffres »)'} (${R.blocs.map((b) => b.p + ':' + b.cases.map((c) => c.cle).join('+')).join(' ')})`);
      const V = R.valeurs;
      if (W >= 760 && !tel) {
        const dbl = await o.pg.evaluate(() => { const ch = document.querySelector('[data-v2-bloc="chiffres"]'); return { ch: !!ch, vendu: !!(ch && ch.querySelector('[data-v2-stat="vendu"]')) }; });
        dire(dbl.ch && dbl.vendu, `${tag} · I8 ordinateur : le CA en chiffre une seule fois (dans « Chiffres »)`);
      }
      // I2
      const caS = V.semaine && V.semaine.ca;
      const refC = R.venduSemaine != null && R.venduSemaine !== '' ? Number(R.venduSemaine) : refSemaine;
      if (R.venduSemaine) refSemaine = Number(R.venduSemaine);
      dire(!!caS && caS.etat !== 'lecture' && refC != null && Math.round(Number(caS.v) * 100) === refC,
        `${tag} · I2 CA de la semaine = le grand chiffre du téléphone (${caS && caS.v} € · ${refC} c)`);
      // Toutes les périodes, toutes les cases : au téléphone, chaque période choisie à son tour (un toucher).
      const vues = []; const pastilles = [];
      for (const p of (tel ? ['jour', 'semaine', 'mois'] : [null])) {
        if (p) { await o.pg.click(`[data-v4-ind-p="${p}"]`); await o.pg.waitForTimeout(250); }
        vues.push(...(await o.pg.evaluate(relever)).blocs);
        // I12 · la pastille choisie DANS le rail, retraits égaux sur les quatre côtés (±0,5 px) — Julien : « ça dépasse »
        // (1er janv.) À l'ordinateur, le choix court est celui du panneau de l'extension (Julien, 31 déc., 2026-12-31-onglets-ordinateur.md) :
        // un cadre d'un filet, la case choisie teintée le remplit — 1 px de chaque côté, toujours égal. Au téléphone, 2 px au moins.
        if (p) pastilles.push(await o.pg.evaluate(({ q, mini }) => {
          const rail = document.querySelector('.n-v4-ind-seg'), b = document.querySelector(`[data-v4-ind-p="${q}"]`);
          if (!rail || !b) return { q, ok: false, d: 'absent' };
          const r = rail.getBoundingClientRect(), c = b.getBoundingClientRect();
          const cs = getComputedStyle(b);
          // la peinture : la boîte de bordure moins une bordure transparente (background-clip: padding-box)
          const bt = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderTopWidth) : 0, bb = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderBottomWidth) : 0;
          const bl = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderLeftWidth) : 0, br = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderRightWidth) : 0;
          const haut = c.top + bt - r.top, bas = r.bottom - (c.bottom - bb);
          const g = c.left + bl - r.left, d = r.right - (c.right - br);
          const L = [...rail.querySelectorAll('[data-v4-ind-p]')];
          const k = L.indexOf(b);
          const marges = [haut, bas, ...(k === 0 ? [g] : []), ...(k === L.length - 1 ? [d] : [])];
          const ok = b.getAttribute('aria-checked') === 'true' && marges.every((m) => m >= 0) && Math.max(...marges) - Math.min(...marges) <= 0.5 && haut >= mini;
          return { q, ok, d: `h ${haut.toFixed(1)} b ${bas.toFixed(1)} g ${g.toFixed(1)} d ${d.toFixed(1)} rail ${r.height.toFixed(0)}` };
        }, { q: p, mini: W < 760 ? 2 : 1 }));
      }
      if (tel) dire(pastilles.length === 3 && pastilles.every((x) => x.ok), `${tag} · I12 pastille dans le rail, retraits égaux (${pastilles.map((x) => x.q + ': ' + x.d).join(' ; ')})`);
      const toutes = vues.flatMap((b) => b.cases);
      dire(toutes.every((c) => c.etat !== 'lecture') && toutes.every((c) => (c.etat === 'passu') === (c.texte === '—')),
        `${tag} · I2 lues partout ; « — » si et seulement si pas su (${toutes.filter((c) => c.etat === 'passu').map((c) => c.cle).join(',') || 'aucune'})`);
      // I3
      let i3 = true;
      for (const p of ['jour', 'semaine', 'mois']) {
        const ca = V[p].ca, n = V[p].ventes, pa = V[p].panier;
        if (ca.etat === 'lu' && n.etat === 'lu' && Number(n.v) > 0) i3 = i3 && pa.etat === 'lu' && Math.abs(Number(pa.v) - Math.round((Number(ca.v) / Number(n.v)) * 100) / 100) < 0.006;
        else i3 = i3 && pa.etat === 'passu';
      }
      dire(i3, `${tag} · I3 panier moyen = CA ÷ ventes, en entier seulement`);
      // I5
      dire(toutes.every((c) => c.etat !== 'passu' || c.texte !== '0') && toutes.every((c) => !/≥/.test(c.texte + c.sous)) && toutes.filter((c) => c.etat === 'partiel').every((c) => c.partiel === '1' && c.sous.length > 1),
        `${tag} · I5 jamais 0 pour pas su ; un partiel dit son manque dessous, jamais « ≥ »`);
      // I6
      const hs = new Set(toutes.map((c) => c.h));
      const dehors = vues.filter((b) => b.bloc && (b.bloc.x < 16 || b.bloc.x + b.bloc.w > R.W - 16)).length;
      dire(hs.size === 1 && !dehors, `${tag} · I6 cases de même hauteur (${[...hs].join('/')}), rien hors gouttière (${dehors})`);
      // I10 · les bâtons : 7 / 8 / 6, le dernier = le CA de la case ; la part bénéfice = le bénéfice de la case (pas su ⇒ rien), jamais plus haute que la barre
      let i10 = true; const det = [];
      for (const b of vues) {
        const L = String(b.batons || '').split(','), Bn = String(b.benefs || '').split(',');
        const ca = V[b.p].ca, be = V[b.p].benefice;
        const ok = b.cols === BATONS[b.p] && L.length === BATONS[b.p] && (ca.etat === 'passu' ? L[L.length - 1] === '' : Number(L[L.length - 1]) === Math.round(Number(ca.v) * 100))
          && (be.etat === 'passu' || ca.etat === 'passu' ? Bn[Bn.length - 1] === '' : Number(Bn[Bn.length - 1]) === Math.round(Number(be.v) * 100))
          && L.every((v, k) => v !== '' || Bn[k] === '') && !b.deborde;
        det.push(`${b.p}:${b.batons}|${b.benefs}`); i10 = i10 && ok;
      }
      dire(i10, `${tag} · I10 bâtons CA + bénéfice (${det.join(' ; ')})`);
      const cols = vues.flatMap((b) => b.colsEtat);
      dire(cols.length && cols.every((c) => (c.e === 'zero' ? !c.i && !c.em : c.e === 'passu' ? !c.i && c.em : c.e === 'lu' ? c.i && !c.em : false) && c.neg === c.s),
        `${tag} · I13 0 € sans barre, pas su « — » sans barre, bénéfice négatif = son trait (${['zero', 'passu', 'lu'].map((e) => e + ':' + cols.filter((c) => c.e === e).length).join(' ')}, négatifs ${cols.filter((c) => c.neg).length})`);
      const bAvant = avant.blocs.map((b) => b.batons);
      dire(avant.blocs.every((b) => { const f = R.blocs.find((x) => x.p === b.p); return b.batons === 'lecture' || (f && f.batons === b.batons); }),
        `${tag} · I14 pendant la lecture, les bâtons en squelette ou déjà justes, jamais « pas su » trop tôt (${bAvant.map((x) => String(x).slice(0, 20)).join(' | ')})`);
      // I11 · changer de période ne déplace rien (hauteurs fixes)
      const tailles = new Set(vues.map((b) => b.bloc && b.bloc.h + ':' + (b.graphe && b.graphe.h)));
      dire(tailles.size === 1, `${tag} · I11 même rectangle pour chaque période (${[...tailles].join(' / ')})`);
      // I7
      const cleDe = (b, c) => b.p + ':' + c.cle;
      const avantPar = new Map(avant.blocs.flatMap((b) => b.cases.map((c) => [cleDe(b, c), c])));
      const bouge = R.blocs.flatMap((b) => b.cases.map((c) => ({ k: cleDe(b, c), c, a: avantPar.get(cleDe(b, c)) })))
        .filter(({ c, a }) => !a || c.y - a.y > 0.5 || a.x !== c.x || a.w !== c.w || a.h !== c.h).map((x) => x.k + (x.a ? ' dy ' + (x.c.y - x.a.y) : ''));
      const gBouge = R.blocs.filter((b) => { const a = avant.blocs.find((x) => x.p === b.p); return !a || !a.graphe || !b.graphe || a.graphe.h !== b.graphe.h || b.graphe.y - a.graphe.y > 0.5; }).map((b) => b.p);
      dire(avant.blocs.length === R.blocs.length && !bouge.length && !gBouge.length, `${tag} · I7 posé pendant la lecture, rien ne bouge (${avant.blocs.flatMap((b) => b.cases).length} cases${bouge.length ? ' · bougé : ' + bouge.slice(0, 4).join(',') : ''}${gBouge.length ? ' · graphe : ' + gBouge.join(',') : ''})`);
      if (tel) { await o.pg.click('[data-v4-ind-p="jour"]'); await o.pg.waitForTimeout(250); }
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        const el = o.pg.locator('[data-v4-ind]').first();
        await el.evaluate((e) => e.scrollIntoView({ block: 'start' })).catch(() => {}); await o.pg.evaluate(() => { const s = document.scrollingElement; if (s) s.scrollBy(0, -140); document.querySelectorAll('.vrm-main, .n-page').forEach((x) => { x.scrollTop -= 140; }); }).catch(() => {});
        await o.pg.waitForTimeout(500);
        await o.pg.screenshot({ path: path.join(SHOTS, `indicateurs-${vue}.png`) }).catch(() => {});
        if (W < 760) for (const p of ['semaine', 'mois']) { await o.pg.click(`[data-v4-ind-p="${p}"]`).catch(() => {}); await o.pg.waitForTimeout(300); await o.pg.screenshot({ path: path.join(SHOTS, `indicateurs-${vue}-${p}.png`) }).catch(() => {}); }
        await o.pg.screenshot({ path: path.join(SHOTS, `indicateurs-${vue}-page.png`), fullPage: true }).catch(() => {});
      }
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dire(false, 'le banc a rencontré : ' + (e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} journee-indicateurs : ${defauts} défaut(s)`);
  process.exit(defauts ? 1 : 0);
})();
