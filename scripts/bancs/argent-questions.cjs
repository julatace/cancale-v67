require('./_porte-banc.cjs');
const { toucherQuestion } = require('./_argent-question.cjs');   // (10 déc.) la feuille « ⋯ » de la vue v4
// ════════════════════════════════════════════════════════════════════════════
//  ARGENT : UN ONGLET = UNE QUESTION (4 déc., chantier F9 argent-visuel)
//      npm run build && BANC_PORT=4795 node scripts/bancs/argent-questions.cjs
//  Consigne : « un onglet = une question (Combien j'ai vendu ? gagné ? je déclare ? j'attends ?), un grand chiffre, un
//  graphique simple, aucune contradiction entre onglets (une source par chiffre), le manque NOMMÉ, jamais 0 pour pas su ».
//  Base INVENTÉE (aucune donnée réelle) : `volume` d'aujourdhui-propre (3 comptes, ventes inventées) + la ligne du CA
//  déclaré à sa forme (comme argent-vintex) ; puis une base où RIEN n'est lu (compte relié, aucune liste de ventes). 390 tactile et 1512, clair et sombre.
//  Mesuré sur l'app RENDUE (data-* et boîtes, jamais un libellé) :
//    Q  quatre onglets (radio) ; chacun, touché, montre SON panneau (`data-arg-panneau`), son titre-question, UN grand
//       chiffre (`data-arg-grand`, un seul visible) et UN graphique (six mois, comparaison, ou cartes « à venir ») ;
//    C  aucune contradiction : le vendu du grand chiffre (Vendu) = la rangée « Vendu » de Gagné = le mois en cours des six
//       mois ; « À déclarer » = la prochaine déclaration, et pour une période d'un mois = ce mois dans les six mois du reçu ;
//    Z  « pas su » n'est jamais 0 : base où RIEN n'est lu ⇒ aucun grand chiffre « 0 », un vide dit « — » et sa phrase ;
//    U  le même nombre ne s'écrit pas deux fois à l'œil dans un panneau (le mois en cours des six mois est pour le lecteur) ;
//    X  page sans débord, cibles ≥ 44 au doigt, aucun montant rogné, aucune erreur JS.
//  `SHOTS=dossier` garde une capture par onglet (regarde-les). Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume, baseVide } = require('./aujourdhui-propre.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-argent-questions');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('TAILLES', '390,1512'), THEMES = liste('THEMES', 'clair,sombre'), BASES = liste('BASES', 'volume,nonlu');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };

// La base en forme (inventée) : micro-entrepreneur mensuel, la ligne du CA déclaré publiée (la forme d'argent-vintex).
const micro = (b) => { const m = b.main[0].data; m.vinted_regime = 'micro'; m.vinted_urssaf_freq = 'mensuel'; m.vrm_urssaf_declare = {};
  m.vinted_buyprice_by_num = { 1: 10, 4: 20 };
  const mois = [], recu = {}; const d = new Date(); d.setDate(1);
  for (let k = 0; k < 7; k++) { const ym = d.toISOString().slice(0, 7); const ca = [1840.5, 2604.2, 1507.84, 1988, 2210.4, 1760, 2390][k]; mois.push({ ym, n: 20 + k * 3, ca, nMasq: 0, caMasq: 0, par: { Vinted: { n: 18 + k * 3, ca: ca - 120 }, Leboncoin: { n: 2, ca: 120 } }, nApres: 0, caApres: 0, nDouble: 0, caDouble: 0, nAilleurs: 0, caAilleurs: 0, declare: null }); recu[ym] = ca; d.setMonth(d.getMonth() - 1); }
  m.vinted_urssaf_mois = { mois, aDater: null, ecartees: 0, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' }, declare: {}, recu, recuJours: {}, nonComptees: { n: 0, par: {}, parC: {} }, at: Date.now() };
  return b; };

// « Rien lu » (§5) : un compte relié, mais AUCUNE liste de ventes ni porte-monnaie lus — tout chiffre est « pas su ».
// (La base vide d'aujourdhui-propre a des listes LUES et vides : là, 0 € est un vrai zéro.)
const baseNonLue = () => { const b = baseVide(); b.rows = b.rows.filter((r) => { const p = r.data && r.data.payload; return !(p && (Array.isArray(p.my_orders) || p.wallet || p.balance)); }); return b; };

async function ouvrir(nav, { taille, sombre, b }) {
  const W = Number(taille);
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: W < 600 ? 390 : 1512, sombre, b, url: '/?tab=ventes' });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  return { ctx, pg, erreurs };
}
async function calme(pg) {
  let avant = '', egaux = 0;
  for (let k = 0; k < 18 && egaux < 2; k++) { await pg.waitForTimeout(1000); const s = await pg.evaluate(() => { const e = document.querySelector('.vrm-main'); return e ? e.innerText : ''; }); if (s && s === avant) egaux++; else egaux = 0; avant = s; }
  await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
  await pg.waitForTimeout(300);
}

// Ce qu'on lit d'un panneau ouvert.
const LIRE = () => {
  const sec = document.querySelector('[data-v2-argent-mois]'); if (!sec) return null;
  const vu = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; } return true; };
  const onglets = [...sec.querySelectorAll('[role="radio"][data-arg-q]')].map((b) => { const r = b.getBoundingClientRect(); return { q: b.getAttribute('data-arg-q'), coche: b.getAttribute('aria-checked') === 'true', w: Math.round(r.width), h: Math.round(r.height), vu: vu(b) }; });
  const panneaux = [...sec.querySelectorAll('[data-arg-panneau]')].filter(vu).map((e) => e.getAttribute('data-arg-panneau'));
  const titres = [...sec.querySelectorAll('[data-arg-question-titre]')].filter(vu).map((e) => e.getAttribute('data-arg-question-titre'));
  const grands = [...sec.querySelectorAll('[data-arg-grand]')].filter(vu).map((e) => ({ v: e.getAttribute('data-arg-grand-v'), vide: e.hasAttribute('data-n-vide'), texte: e.innerText.replace(/\s+/g, ' ').trim() }));
  const notes = [...sec.querySelectorAll('[data-arg-grand-note],[data-arg-recu-note]')].filter(vu).map((e) => e.innerText.trim());
  const six = [...sec.querySelectorAll('ol.n-arg-mois6')].filter(vu).map((ol) => ({ quoi: ol.hasAttribute('data-arg-v6') ? 'vendu' : 'recu', n: ol.children.length,
    courant: (() => { const li = ol.querySelector('[data-courant]'); return li ? (li.getAttribute('data-arg-v6-v') ?? li.getAttribute('data-arg-m6-v')) : null; })() }));
  const compare = [...sec.querySelectorAll('[data-arg-compare]')].filter(vu).length;
  const avenir = [...document.querySelectorAll('.n-agv-avenir, [data-agv-avenir]')].filter((e) => sec.contains(e) && vu(e)).length;
  const venduLigne = (() => { const c = [...sec.querySelectorAll('[data-arg-compare] [data-agv-barre="vendu"]')].find(vu); if (!c) return null; const l = c.closest('.n-arg-l'); const v = l && l.querySelector('.n-arg-l-val'); return v ? v.innerText.trim() : null; })();
  const recuAttr = (() => { const e = [...sec.querySelectorAll('[data-v2-argent-recu]')].find(vu); return e ? e.getAttribute('data-v2-argent-recu') : null; })();
  // Les montants VISIBLES à l'œil (hors lecteur d'écran) du panneau : pour U (un nombre jamais écrit deux fois).
  const lus = [...sec.querySelectorAll('[data-arg-montant]')].filter((e) => vu(e) && !e.closest('.n-lu-seul')).map((e) => { const c = e.cloneNode(true); for (const x of c.querySelectorAll('.n-lu-seul')) x.remove(); return c.textContent.replace(/[\s  ]/g, ' ').trim(); })
    .filter((t) => /\d/.test(t) && /€/.test(t));
  // X : débord, cibles, rognage
  const deborde = document.documentElement.scrollWidth > window.innerWidth + 1;
  const cibles = [...sec.querySelectorAll('button, [role="radio"], a[href]')].filter(vu).filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => (b.innerText || b.getAttribute('aria-label') || b.className).trim().slice(0, 30) + ` ${Math.round(b.getBoundingClientRect().width)}×${Math.round(b.getBoundingClientRect().height)}`);
  const rognes = [...sec.querySelectorAll('[data-arg-montant]')].filter(vu).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.innerText.trim());
  const declare = (() => { const g = [...sec.querySelectorAll('[data-arg-prochaine]')].find(vu); if (!g) return null;
    const mois = (g.getAttribute('data-arg-prochaine-mois') || '').split(',').filter(Boolean);
    const li = mois.length === 1 ? sec.querySelector(`[data-arg-m6="${mois[0]}"]`) : null;
    return { prochaine: g.getAttribute('data-arg-prochaine'), mois, barreDuMois: li ? li.getAttribute('data-arg-m6-v') : null, barreLecteurSeul: li ? !!li.querySelector('[data-arg-m6-affiche] .n-lu-seul') : null }; })();
  const sr = sec.getBoundingClientRect();
  return { declare, onglets, panneaux, titres, grands, notes, six, compare, avenir, venduLigne, recuAttr, lus, deborde, cibles, rognes, sec: { x: Math.round(sr.x), w: Math.round(sr.width) } };
};

async function unEcran(nav, nomBase, b, taille, sombre) {
  const ou = `${nomBase} ${taille} ${sombre ? 'sombre' : 'clair'}`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { taille, sombre, b });
  try {
    await calme(pg);
    await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
    await pg.waitForSelector('[data-v2-argent-mois]', { timeout: 40000 }).catch(() => {});
    await calme(pg);
    const vue = {};
    // (10 déc. après-midi) La vue v4 d'Argent (téléphone ET ordinateur) : les quatre questions vivent dans la feuille du « ⋯ »
    // (toucherQuestion) ; la vue elle-même (bénéfice, graphique, par site…) est jugée par scripts/bancs/argent-graphiques.cjs.
    if (await pg.$('[data-arg-v4-vue]')) {
      for (const q of ['vendu', 'gagne', 'declare', 'attends']) {
        const fait = await toucherQuestion(pg, q);
        const actif = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-arg-panneau-actif]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-arg-panneau-actif') : null; });
        dit(fait && actif === q, `Q ${ou} : la question « ${q} » s'ouvre dans la feuille « ⋯ » (vue v4)`, { fait, actif });
        await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${taille}-${sombre ? 'sombre' : 'clair'}-${q}.png`), fullPage: false });
      }
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      dit(deb <= 1, `X ${ou} : la page ne déborde pas (vue v4)`, deb);
      dit(!erreurs.length, `E ${ou} : aucune erreur d'app (vue v4)`, erreurs.slice(0, 3));
      await ctx.close();
      return;
    }
    for (const q of ['vendu', 'gagne', 'declare', 'attends']) {
      const b2 = await pg.$(`[data-v2-argent-mois] [role="radio"][data-arg-q="${q}"]`);
      if (!dit(!!b2, `Q ${ou} : l'onglet « ${q} » existe`)) continue;
      await b2.click(); await pg.waitForTimeout(500);
      const m = await pg.evaluate(LIRE); vue[q] = m;
      await pg.screenshot({ path: path.join(SHOTS, `${nomBase}-${taille}-${sombre ? 'sombre' : 'clair'}-${q}.png`), fullPage: false });
      if (!m) { dit(false, `Q ${ou} : Argent est rendu`); continue; }
      dit(m.sec.x >= 0 && m.sec.x + m.sec.w <= (Number(taille) < 600 ? 390 : 1512) + 1, `X ${ou} ${q} : la section est dans l'écran`, m.sec);
      dit(m.onglets.length === 4 && m.onglets.filter((o) => o.coche).length === 1 && m.onglets.find((o) => o.coche).q === q, `Q ${ou} ${q} : quatre onglets, celui-ci coché`, m.onglets);
      dit(m.panneaux.length === 1 && m.panneaux[0] === q, `Q ${ou} ${q} : SON panneau seul est montré`, m.panneaux);
      dit(m.titres.length === 1 && m.titres[0] === q, `Q ${ou} ${q} : le titre-question est le sien`, m.titres);
      dit(m.grands.length === 1, `Q ${ou} ${q} : UN grand chiffre`, m.grands);
      // Rien à venir (0 ou pas su) : pas de cartes d'étape ; sinon le graphique est exigé. Rien lu : pas de six mois.
      const sansGraphe = (g) => g.vide || Number(g.v) === 0;
      const graphe = q === 'gagne' ? m.compare : q === 'attends' ? (m.avenir || m.grands.every(sansGraphe)) : m.six.length === 1 || (nomBase === 'nonlu' && m.six.length === 0);
      dit(!!graphe, `Q ${ou} ${q} : un graphique simple (${q === 'gagne' ? 'vendu face au gagné' : q === 'attends' ? 'à venir par étape' : 'six mois'})`, { six: m.six, compare: m.compare, avenir: m.avenir });
      // Z — jamais « 0 » pour pas su : un grand chiffre vide dit « — » et sa phrase.
      for (const g of m.grands) {
        if (g.vide) dit(/—/.test(g.texte) && m.notes.some((t) => t.length > 0), `Z ${ou} ${q} : pas su ⇒ « — » et une phrase`, { g, notes: m.notes });
        if (nomBase === 'nonlu' && q !== 'gagne') dit(!/^(au moins\s*)?0([,.]0+)?\s*€?$/i.test(g.texte), `Z ${ou} ${q} : rien lu, le grand chiffre n'est jamais 0`, g);
      }
      // U — un nombre jamais écrit deux fois à l'œil dans le panneau.
      // Deux ventes au même prix sont deux lignes : seul le GRAND chiffre ne doit pas être redit à l'œil.
      const net = (t) => String(t).replace(/[\s  ]/g, '').replace(/^aumoins/i, '');
      const g0 = m.grands[0] && !m.grands[0].vide ? net(m.grands[0].texte) : null;
      const redits = g0 ? m.lus.filter((t) => net(t) === g0) : [];
      dit(redits.length <= 1, `U ${ou} ${q} : le grand chiffre n'est pas redit dans le panneau`, { grand: g0, lus: m.lus });
      dit(!m.deborde, `X ${ou} ${q} : la page ne déborde pas`);
      if (Number(taille) < 600) dit(!m.cibles.length, `X ${ou} ${q} : cibles ≥ 44 au doigt`, m.cibles);
      dit(!m.rognes.length, `X ${ou} ${q} : aucun montant rogné`, m.rognes);
    }
    // C — aucune contradiction entre onglets (une source par chiffre).
    const V = vue.vendu, G = vue.gagne, D = vue.declare;
    if (V && V.grands[0] && V.six[0]) dit(V.six[0].courant === V.grands[0].v, `C ${ou} : vendu = le mois en cours de ses six mois`, { grand: V.grands[0].v, six: V.six[0].courant });
    if (V && G && V.grands[0] && !V.grands[0].vide) {
      const t = (x) => String(x || '').replace(/[\s  ]/g, ' ').replace(/^au moins /i, '').trim();
      dit(G.venduLigne != null && t(V.grands[0].texte).replace(/\s/g, '') === t(G.venduLigne).replace(/\s/g, ''), `C ${ou} : le vendu de Gagné = le grand chiffre de Vendu`, { vendu: V.grands[0].texte, gagne: G.venduLigne });
    }
    if (D && D.grands[0] && D.declare) {
      const x = D.declare;
      dit(x.prochaine === D.grands[0].v || (x.prochaine === '' && D.grands[0].v === ''), `C ${ou} : le grand chiffre de « À déclarer » = la prochaine déclaration`, { x, grand: D.grands[0].v });
      if (x.mois.length === 1 && x.prochaine) dit(x.barreDuMois === x.prochaine, `C ${ou} : la prochaine déclaration = son mois dans les six mois du reçu`, x);
      if (x.mois.length === 1 && x.prochaine) dit(x.barreLecteurSeul === true, `U ${ou} : la rangée de ce mois ne redit pas le grand chiffre à l'œil`, x);
    }
    dit(!erreurs.length, `${ou} : aucune erreur JS`, erreurs);
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

module.exports = { micro };
if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const nb of BASES) for (const taille of TAILLES) for (const t of THEMES)
      await unEcran(nav, nb, nb === 'nonlu' ? baseNonLue() : micro(baseVolume()), taille, t === 'sombre');
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} argent-questions : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
