require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ARGENT LISIBLE (5 déc.) — Julien : « dans Factures, Argent en règle générale, toujours des statistiques de merde et
//  incompréhensibles visuellement… je veux que tu améliores ça ».
//      npm run build && BANC_PORT=4797 node scripts/bancs/argent-lisible.cjs
//  Base INVENTÉE (celle d'argent-questions : `volume` + la ligne du CA déclaré) ; puis une base où RIEN n'est lu.
//  390 tactile et 1512, clair et sombre. Mesuré (data-* et nombres rendus, jamais un libellé) :
//    A  Statistiques s'ouvre sur « Aperçu » (`data-ps-seg="apercu"`) : trois graphiques — six barres de mois rendues, la
//       répartition par site (parts qui ferment à 100 %), une barre par compte ;
//    C  aucune contradiction : les six mois de l'Aperçu = ceux d'Argent · Mois · Vendu ; les sites de l'Aperçu = ceux de
//       « Finances » (le même modèle) ; l'écart au mois d'avant d'Argent · Mois = celui de la vitrine (« par rapport à ») ;
//    T  plus de mur de « — » : aucune carte de Pilotage, de Finances ni de Leboncoin/Vestiaire avec 2 valeurs « — » ou plus ;
//       le journal pas lu se dit en UNE carte (`data-ps-bloc="journal-vide"`) ;
//    Z  rien lu : l'Aperçu est UNE phrase et UN geste (`data-sa-vide`), aucun « 0 € » dans ses graphiques ;
//    X  page sans débord, cibles ≥ 44 au doigt dans l'Aperçu, aucune erreur JS.
//  Factures (rangées par état, un geste par groupe, sans nom d'acheteur) : banc facture-acheteur-pro-bouton (C1–C5).
//  `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume, baseVide } = require('./aujourdhui-propre.cjs');
const { micro } = require('./argent-questions.cjs');
const { toucherQuestion } = require('./_argent-question.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-argent-lisible');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('TAILLES', '390,1512'), THEMES = liste('THEMES', 'clair,sombre'), BASES = liste('BASES', 'volume,nonlu');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const baseNonLue = () => { const b = baseVide(); b.rows = b.rows.filter((r) => { const p = r.data && r.data.payload; return !(p && (Array.isArray(p.my_orders) || p.wallet || p.balance)); }); return b; };
const attendre = async (pg, ms = 6000) => { let avant = '', egaux = 0; for (let k = 0; k < 14 && egaux < 2; k++) { await pg.waitForTimeout(ms / 6); const s = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText); if (s === avant) egaux++; else egaux = 0; avant = s; } };

const LIRE_STATS = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; if (x !== e && x.tagName === 'DETAILS' && !x.open && !e.closest('summary')) return false; } return true; };
  const ps = document.querySelector('[data-ps]');
  const at = (s, a) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; };
  const blocs = [...document.querySelectorAll('[data-sa-bloc]')].filter(vu).map((e) => e.getAttribute('data-sa-bloc'));
  const cols = [...document.querySelectorAll('[data-sa-bloc="mois"] [data-sa-m6]')].filter(vu);
  const barres = cols.length;
  const m6 = cols.map((c) => { const p = c.querySelector('.n-sa-m6-piste'); const v = c.querySelector('.n-sa-m6-v'); return { h: p ? Math.round(p.getBoundingClientRect().height) : 0, t: v ? v.textContent.trim() : '', courant: c.hasAttribute('data-courant'), vv: c.getAttribute('data-sa-m6-v') }; });
  const sites = [...document.querySelectorAll('[data-sa-site]')].filter(vu).map((e) => ({ cle: e.getAttribute('data-sa-site'), v: e.getAttribute('data-sa-v'), pct: Number(e.getAttribute('data-sa-pct')) }));
  const comptes = [...document.querySelectorAll('[data-sa-compte]')].filter(vu).length;
  const vide = [...document.querySelectorAll('[data-sa-vide]')].filter(vu).length;
  const zeros = [...document.querySelectorAll('[data-sa-bloc], [data-sa-vide]')].filter(vu).flatMap((c) => [...c.querySelectorAll('*')].filter((e) => vu(e) && e.children.length === 0)).map((e) => e.textContent.replace(/[\s  ]/g, ' ').trim()).filter((t) => /^(au moins )?0([,.]0+)? ?€$/.test(t));
  const cibles = [...document.querySelectorAll('[data-ps] button, [data-ps] [role="radio"], [data-ps] select')].filter(vu).filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5; }).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 24) + ' ' + Math.round(b.getBoundingClientRect().height));
  const tuiles = Object.fromEntries([...document.querySelectorAll('[data-sa-tuile]')].filter(vu).map((e) => [e.getAttribute('data-sa-tuile'), { v: e.getAttribute('data-sa-tuile-v'), f: e.getAttribute('data-sa-fenetre') }]));
  const selMois = [...document.querySelectorAll('select[data-v2-stats-periode], [data-sv-sous-titre], [data-objectif-argent], [data-sp-en-bref]')].filter(vu).map((e) => e.getAttribute('data-v2-stats-periode') != null ? 'select' : e.hasAttribute('data-sv-sous-titre') ? 'sous-titre' : e.hasAttribute('data-objectif-argent') ? 'objectif' : 'en-bref');
  const fenetre = (document.querySelector('[data-ps]') || { getAttribute: () => null }).getAttribute('data-ps-fenetre');
  const svPer = [...document.querySelectorAll('[data-sv-periode]')].map((e) => e.getAttribute('data-sv-periode')).join(',');
  return { svPer, tuiles, selMois, fenetre, m6, seg: ps ? ps.getAttribute('data-ps-seg') : null, mois6: at('[data-sa-bloc="mois"]', 'data-sa-mois6'), blocs, barres, sites, comptes, vide, zeros, cibles,
    pano: at('[data-pano-ecart]', 'data-pano-ecart'), hero: at('[data-ps-mois]', 'data-ps-mois'), nSitesModele: Number(at('[data-sa-bloc="mois"]', 'data-sa-n-sites') || 0), deborde: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
// Les cartes à 2 valeurs « — » ou plus (Pilotage : `.n-carte` du bloc ; Leboncoin/Vestiaire : `[data-pa-site]`).
const MURS = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; if (x !== e && x.tagName === 'DETAILS' && !x.open && !e.closest('summary')) return false; } return true; };
  const tirets = (c) => [...c.querySelectorAll('.n-rangee-valeur, .vrm-pa-val, [data-pa-chiffre] .vrm-display')].filter((e) => vu(e) && e.textContent.trim() === '—').length;
  const out = [];
  for (const c of document.querySelectorAll('[data-ps] [data-ps-bloc], [data-pa-site]')) if (vu(c)) { const n = tirets(c); if (n >= 2) out.push((c.getAttribute('data-ps-bloc') || c.getAttribute('data-pa-site')) + ':' + n); }
  return { murs: out, journalVide: [...document.querySelectorAll('[data-ps-bloc="journal-vide"]')].filter(vu).length };
};

// Un segment de Statistiques, par son nom (`data-ps-seg-choix`) ; un build d'avant sans ce nom : par son rang.
const seg = async (pg, cle, rang) => { const b = pg.locator(`[data-ps-seg-choix="${cle}"]`); if (await b.count()) await b.first().click(); else await pg.locator('[data-ps] [role="radio"]').nth(rang).click(); await pg.waitForTimeout(700); };

async function unEcran(nav, nomBase, b, taille, sombre) {
  const ou = `${nomBase} ${taille} ${sombre ? 'sombre' : 'clair'}`;
  const W = Number(taille) < 600 ? 390 : 1512;
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=ventes' });
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await attendre(pg, 9000);
    // Argent · Mois · Vendu : les six mois et l'écart.
    await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 }).catch(() => {}); await attendre(pg);
    await toucherQuestion(pg, 'vendu');
    const mois = await pg.evaluate(() => ({ v6: (document.querySelector('[data-arg-v6]') || { getAttribute: () => null }).getAttribute('data-arg-v6'),
      cmp: (document.querySelector('[data-arg-comparaison]') || { getAttribute: () => null }).getAttribute('data-arg-comparaison'),
      objectif: !!document.querySelector('[data-arg-objectif-reglage] [data-objectif-bloc]') }));
    dit(mois.objectif, `O ${ou} : l'objectif du mois se règle dans Mois · Vendu`, mois);
    // Statistiques : l'Aperçu s'ouvre seul.
    await pg.evaluate(() => { try { localStorage.removeItem('vrm_stats_seg'); } catch (_) {} });
    await pg.goto(`http://localhost:${P.PORT}/?tab=stats`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-ps]', { timeout: 40000 }).catch(() => {}); await attendre(pg);
    const s = await pg.evaluate(LIRE_STATS);
    await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${W}-${sombre ? 'sombre' : 'clair'}-apercu.png`) });
    dit(s.seg === 'apercu', `A ${ou} : Statistiques s'ouvre sur « Aperçu »`, s.seg);
    dit(!s.selMois.length, `P ${ou} : aucun sélecteur de mois dans Statistiques (ni sous-titre du mois, ni objectif, ni « En bref » du mois)`, s.selMois);
    if (nomBase === 'nonlu') {
      dit(s.vide === 1 && !s.blocs.length, `Z ${ou} : rien lu ⇒ UNE phrase et UN geste, aucun graphique vide`, s);
      dit(!s.zeros.length, `Z ${ou} : aucun « 0 € » dans l'Aperçu`, s.zeros);
    } else {
      dit(s.barres === 6 && s.blocs.includes('mois'), `A ${ou} : le vendu mois par mois en six barres`, { barres: s.barres, blocs: s.blocs });
      const hMin = W < 600 ? 96 : 120;
      dit(s.m6.length === 6 && s.m6.every((x) => x.h >= hMin && (x.vv === '' ? /^—$/.test(x.t) : /\d/.test(x.t) && /€/.test(x.t))) && s.m6.filter((x) => x.courant).length === 1 && s.m6[5].courant,
        `A ${ou} : barres hautes (≥ ${hMin} px), chaque montant écrit au-dessus (« — » si pas su), le mois en cours marqué`, s.m6);
      // Un seul site : pas de carte (elle redirait le héros) ; deux sites ou plus : l'anneau, qui ferme à 100 %.
      dit(s.nSitesModele <= 1 ? !s.blocs.includes('sites') : (s.sites.length === s.nSitesModele && s.sites.reduce((t, x) => t + x.pct, 0) === 100), `A ${ou} : la répartition par site (dès deux sites) ferme à 100 %`, { sites: s.sites, n: s.nSitesModele });
      dit(s.comptes >= 1 && s.blocs.includes('comptes'), `A ${ou} : une barre par compte`, { comptes: s.comptes });
      dit(s.mois6 != null && s.mois6 === mois.v6, `C ${ou} : les six mois de l'Aperçu = ceux d'Argent · Mois · Vendu`, { stats: s.mois6, mois: mois.v6 });
      if (s.pano != null && mois.cmp != null) dit(String(s.pano).replace(/^\+/, '') === String(mois.cmp), `C ${ou} : l'écart au mois d'avant d'Argent · Mois = celui de la vitrine`, { pano: s.pano, mois: mois.cmp });
      else dit(mois.cmp != null, `C ${ou} : l'écart au mois d'avant est dit sur Argent · Mois`, mois);
      dit(!s.zeros.length, `Z ${ou} : aucun « 0 € » posé dans l'Aperçu`, s.zeros);
      // Les sites de l'Aperçu = ceux de « Finances » (le même modèle `statsFenetre`).
      await seg(pg, 'finances', 2);
      const fin = await pg.evaluate(() => (document.querySelector('[data-ps-bloc="sites"]') || { getAttribute: () => '' }).getAttribute('data-ps-sites'));
      const caFin = await pg.evaluate(() => { const e = document.querySelector('[data-ps-vendu]'); return e ? e.getAttribute('data-ps-vendu') : null; });
      const fz = await pg.evaluate(() => { const a = (k) => { const e = document.querySelector(`[data-ps-${k}]`); return e ? e.getAttribute(`data-ps-${k}`) : null; }; return { ventes: a('ventes'), panier: a('panier'), marge: a('marge') }; });
      const T = s.tuiles;
      dit(T.ventes && T.panier && T.marge && [T.ventes, T.panier, T.marge].every((x) => x.f === s.fenetre) && T.ventes.v === (fz.ventes || '') && T.panier.v === (fz.panier || '') && (T.marge.v === (fz.marge || '')),
        `P ${ou} : ventes, panier, marge de l'Aperçu sur la fenêtre choisie (${s.fenetre} j) = ceux de « Finances »`, { apercu: T, finances: fz });
      // La fenêtre change ⇒ les tuiles et le héros la suivent.
      await pg.selectOption('[data-ps-fenetre-choix]', '7'); await pg.waitForTimeout(800); await seg(pg, 'apercu', 0);
      const s7 = await pg.evaluate(LIRE_STATS);
      dit(s7.fenetre === '7' && Object.values(s7.tuiles).length === 3 && Object.values(s7.tuiles).every((x) => x.f === '7'), `P ${ou} : à 7 j, les trois tuiles suivent la fenêtre`, { f: s7.fenetre, t: s7.tuiles });
      dit(s.svPer === 'j' + s.fenetre && s7.svPer === 'j7', `P ${ou} : les cartes sous les rubriques suivent la MÊME fenêtre (plus de mois civil)`, { a30: s.svPer, a7: s7.svPer });
      await pg.selectOption('[data-ps-fenetre-choix]', '30'); await pg.waitForTimeout(600); await seg(pg, 'finances', 2);
      dit(s.hero != null && s.hero !== '' && s.hero === caFin, `A ${ou} : UN héros, celui de la période choisie (= le vendu de « Finances », même fenêtre)`, { hero: s.hero, finances: caFin });
      const deFin = String(fin || '').split(',').filter(Boolean).map((x) => x.split(':')).filter((x) => x[1] && Number(x[1]) > 0).map((x) => x[0] + ':' + x[1]).sort().join(',');
      const deAp = s.sites.map((x) => x.cle + ':' + x.v).sort().join(',');
      if (s.nSitesModele > 1) dit(deAp === deFin, `C ${ou} : les sites de l'Aperçu = ceux de « Finances »`, { apercu: deAp, finances: deFin });
    }
    dit(!s.deborde, `X ${ou} : la page ne déborde pas`);
    if (W < 600) dit(!s.cibles.length, `X ${ou} : cibles ≥ 44 au doigt`, s.cibles);
    // Pilotage, Finances et le reste de l'écran : plus de mur de « — ».
    for (const [cle, rang] of [['pilotage', 1], ['finances', 2]]) {
      await seg(pg, cle, rang);
      const m = await pg.evaluate(MURS);
      await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${W}-${sombre ? 'sombre' : 'clair'}-${cle}.png`) });
      dit(!m.murs.length, `T ${ou} ${cle} : aucune carte avec un mur de « — » (et Leboncoin, Vestiaire)`, m.murs);
      if (cle === 'pilotage') dit(m.journalVide === 1, `T ${ou} : le journal pas lu se dit en UNE carte`, m);
    }
    dit(!erreurs.length, `${ou} : aucune erreur JS`, erreurs);
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const nb of BASES) for (const t of TAILLES) for (const th of THEMES) await unEcran(nav, nb, nb === 'nonlu' ? baseNonLue() : micro(baseVolume()), t, th === 'sombre'); }
  catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} argent-lisible : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
