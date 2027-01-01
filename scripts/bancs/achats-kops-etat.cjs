require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  ACHATS KOPS : L'ÉTAT SUIT LE COLIS, ET LES FILTRES (29 déc. 2026, lot kops-achats)
//  Un testeur (via Julien) : « des articles marqués en cours de livraison alors qu'ils sont censés être retirés… suis le statut
//  avec le numéro de suivi… que tout soit bien filtrable ». Base INVENTÉE (dépôt public) aux FORMES de la vraie base (lecture
//  seule, 29 déc.) : la ligne `harvest_{uid}_achats_tiers_t3` (groupe « in_progress » + phrase de Vinted) et `transp_{c}_{n°}`.
//  Sur l'app RENDUE (le vrai `dist/`), 390 et 1512, sombre :
//    E1 l'achat Kops « in_progress · Paiement validé » dont le transporteur (SON n°) dit RETIRÉ est sous « À confirmer », jamais
//       sous « En route » ni « En cours » ;
//    E2 l'achat Kops « in_progress · Paiement validé » sans aucune lecture de son colis n'est PAS « Arrivé » (rien deviné) ;
//    E3 « in_progress · Retour initié » ⇒ sous « Retours » (jamais « En cours ») ;
//    E4 chaque onglet : le nombre annoncé = les achats montrés ;
//    F1 la source « Kops » ne montre que les achats lus sur Kops (ses 4), chacun marqué « via Kops » ;
//    F2 rien ne déborde ; aucune erreur de page.
//  `VUES=390,1512` ; `SHOTS=` les captures ; `BANC_DIST=<dist d'avant>` : le code d'avant (E1, E3 rougissent).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(__dirname, 'captures', 'achats-kops-etat');
fs.mkdirSync(SHOTS, { recursive: true });
const LARG = String(process.env.VUES || '390,1512').split(',').map(Number).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, J = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
const KC = [{ pseudo: 'achat_lea', id: '900000101' }, { pseudo: 'achat_tom', id: '900000102' }];
const RETIRE = { tx: '7400000001', items: ['74000011'], titre: 'Kops retiré Dunk 42', compte: 'achat_lea', prixC: 6500, totalC: 7020, groupe: 'in_progress', formulation: 'Paiement validé', suivi: '74000001', transporteur: 'Mondial Relay', j: 9 };
const SANSLU = { tx: '7400000002', items: ['74000012'], titre: 'Kops sans lecture Samba 41', compte: 'achat_lea', prixC: 5200, totalC: 5690, groupe: 'in_progress', formulation: 'Paiement validé', suivi: '74000002', transporteur: 'Mondial Relay', j: 3 };
const RETOUR = { tx: '7400000003', items: ['74000013'], titre: 'Kops retour 550 43', compte: 'achat_tom', prixC: 4800, totalC: 5300, groupe: 'in_progress', formulation: 'Retour initié', j: 6 };
const FINI = { tx: '7400000004', items: ['74000014'], titre: 'Kops finalisé Gel 44', compte: 'achat_tom', prixC: 7000, totalC: 7600, groupe: 'completed', formulation: 'Transaction finalisée', j: 20 };
// (29 déc., photo de Julien : « Maison de la Presse · 38 », tous « En route ») 38 achats Kops du même jour, chacun SON n° de suivi et SON
// point lu sur Kops : 30 au même point, 8 à un autre ; 6 lus RETIRÉS chez le transporteur, 4 lus AU POINT (code), le reste sans lecture.
const POINTS = [{ nom: 'Relais Exemple Port', adresse: '1 rue Inventée, 35000 Ville' }, { nom: 'Tabac Exemple Gare', adresse: '2 avenue Inventée, 35000 Ville' }];
const LOT = Array.from({ length: 38 }, (_, i) => ({ tx: String(7500000100 + i), items: [String(75000100 + i)], titre: `Kops lot ${String(i + 1).padStart(2, '0')}`, compte: i % 2 ? 'achat_lea' : 'achat_tom',
  prixC: 1300 + i * 10, totalC: 1500 + i * 10, groupe: 'in_progress', formulation: 'Paiement validé', suivi: String(75001000 + i), transporteur: 'Mondial Relay', j: 1.2, point: POINTS[i < 30 ? 0 : 1].nom, adressePoint: POINTS[i < 30 ? 0 : 1].adresse }));
const LOT_RETIRES = LOT.slice(0, 6), LOT_AU_POINT = LOT.slice(6, 10);
const AK = [RETIRE, SANSLU, RETOUR, FINI, ...LOT];
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  b.rows.push({ id: `harvest_${UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: AK.length, nComptes: KC.length,
    achats: Object.fromEntries(AK.map((a) => ['tx:' + a.tx, { ...a, cle: 'tx:' + a.tx, via: 'kops', commandee: iso(-a.j * J), photo: photo(a.tx), devise: 'EUR', nb: 1 }])),
    comptes: Object.fromEntries(KC.map((c) => ['id:' + c.id, { pseudo: c.pseudo, id: c.id, etat: '' }])), ecartes: {} } });
  // Le transporteur a lu le colis de RETIRE (SON n°) : retiré il y a 4 jours. Aucun autre colis n'est lu.
  b.rows.push({ id: `transp_mondialrelay_${RETIRE.suivi}`, data: { v: 1, lu: iso(-2 * H), etat: 'retire', fini: true, suivi: RETIRE.suivi, etatAt: iso(-4 * J), source: 'serveur', carrier: 'mondialrelay', libelle: 'Colis retiré', evenements: [{ at: iso(-4 * J), code: 'retire', libelle: 'Colis retiré par le destinataire', lieu: 'Relais inventé' }], limiteSure: false } });
  for (const a of LOT_RETIRES) b.rows.push({ id: `transp_mondialrelay_${a.suivi}`, data: { v: 1, lu: iso(-H), etat: 'retire', fini: true, suivi: a.suivi, etatAt: iso(-5 * H), source: 'serveur', carrier: 'mondialrelay', libelle: 'Colis retiré', evenements: [], limiteSure: false } });
  for (const a of LOT_AU_POINT) b.rows.push({ id: `transp_mondialrelay_${a.suivi}`, data: { v: 1, lu: iso(-H), etat: 'disponible', fini: false, suivi: a.suivi, etatAt: iso(-3 * H), source: 'serveur', carrier: 'mondialrelay', libelle: 'Disponible au point relais', evenements: [], limiteSure: false } });
  return b;
}
// (29 déc., banc sur le vrai dist) Une liste montre 30 achats puis « Voir plus » (PAR_PAGE) : on déplie TOUT avant de lire, sinon un
// achat rangé plus bas paraît « dans aucun onglet ».
// (29 déc., kops3c) + chaque pile de point repliée (« 4 colis · Dérouler », src/natif/ecrans/PilePoint.jsx) : ses colis se lisent dépliés.
const toutDeplier = async (pg) => { for (let i = 0; i < 40; i++) { const b = pg.locator('[data-av-plus] button:visible, button[data-av-plus]:visible, [data-av-plus]:visible').first(); if (!(await b.count())) break; await b.click().catch(() => {}); await pg.waitForTimeout(400); }
  for (let i = 0; i < 20; i++) { const d = pg.locator('[data-av-derouler="derouler"]:visible').first(); if (!(await d.count())) break; await d.click().catch(() => {}); await pg.waitForTimeout(400); } };
// L'écran écrit la taille à part (« Kops retiré Dunk · 42 ») : le séparateur ne compte pas dans la comparaison.
const titresBruts = (pg) => pg.evaluate((t) => { const n = (x) => String(x).replace(/\s+·\s+/g, ' ').replace(/\s+/g, ' '); const s = n((document.querySelector('.vrm-main') || document.body).innerText); return t.filter((x) => s.includes(n(x))); }, AK.map((a) => a.titre));
// « Tous » (300 achats et plus) n'est jamais déplié : aucun contrôle ne le lit (E1-E4, L38 l'écartent ; F1 se fait sur l'union des autres
// onglets), et le déplier en entier fait tomber la page du navigateur du banc.
const ongletActif = (pg) => pg.evaluate(() => { const e = [...document.querySelectorAll('[data-av3-tuile][aria-checked="true"]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-av3-tuile') : ''; });
const titres = async (pg) => { if ((await ongletActif(pg)) !== 'tous') await toutDeplier(pg); return titresBruts(pg); };
const vis = '(e) => e && e.getClientRects().length';

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      console.log(`\n── Achats Kops · état et filtres · ${W}`);
      const o = await ouvrir(nav, { W, sombre: true, b: baseApp(), url: '/?tab=achats', dsf: W < 600 ? 2 : 1, ls: { vrm_design_v2: '1' } });
      const { ctx, pg, erreurs } = o;
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet'); } catch (_) {} });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      const vu = await attendre(pg, () => !!document.querySelector('[data-av3-tuile]'), 45000);
      if (!vu) { dit(false, `${W} la liste arrive`); await pg.screenshot({ path: path.join(SHOTS, `rate-${W}.png`) }); await ctx.close(); continue; }
      await pg.waitForTimeout(1500);
      const onglets = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-av3-tuile]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-av3-tuile')))]);
      const parOnglet = {}, nombres = {};
      for (const c of onglets) {
        await pg.locator(`[data-av3-tuile="${c}"]:visible`).first().click().catch(() => {});
        await pg.waitForTimeout(700);
        parOnglet[c] = await titres(pg);
        nombres[c] = await pg.evaluate((cle) => { const e = [...document.querySelectorAll(`[data-av3-tuile="${cle}"]`)].find((x) => x.getClientRects().length); const n = e && e.getAttribute('data-av-n'); return n === '' || n == null ? null : Number(n); }, c);
        if (['confirmer', 'route', 'retours', 'retirer'].includes(c)) await pg.screenshot({ path: path.join(SHOTS, `onglet-${c}-${W}.png`) });
      }
      const ou = (t) => Object.keys(parOnglet).filter((c) => c !== 'tous' && parOnglet[c].includes(t));
      dit(ou(RETIRE.titre).includes('confirmer') && !ou(RETIRE.titre).includes('route'), `E1 ${W} l’achat Kops retiré (d’après SON n°) est sous « À confirmer », pas « En route »`, { ou: ou(RETIRE.titre), onglets });
      dit(!ou(SANSLU.titre).includes('confirmer') && !ou(SANSLU.titre).includes('termines') && ou(SANSLU.titre).length >= 1, `E2 ${W} sans lecture de son colis : jamais « Arrivé » (rien deviné)`, ou(SANSLU.titre));
      dit(ou(RETOUR.titre).includes('retours') && !ou(RETOUR.titre).includes('route'), `E3 ${W} « Retour initié » ⇒ « Retours »`, ou(RETOUR.titre));
      const ecarts = Object.keys(nombres).filter((c) => nombres[c] != null && c !== 'tous' && nombres[c] < parOnglet[c].length);
      dit(!ecarts.length, `E4 ${W} chaque onglet annonce au moins les achats qu’il montre`, { nombres, parOnglet });
      // L38 les 38 du même jour : jamais tous « en chemin » au même point ; les retirés (SON n°) à « À confirmer », les autres en rangées-frises.
      const ou2 = (t) => Object.keys(parOnglet).filter((c) => c !== 'tous' && parOnglet[c].includes(t));
      const retOk = LOT_RETIRES.every((a) => ou2(a.titre).includes('confirmer') && !ou2(a.titre).includes('route'));
      const restent = LOT.slice(10).every((a) => ou2(a.titre).includes('route'));
      dit(retOk && restent, `L38 ${W} 38 achats Kops : les 6 retirés (SON n°) sous « À confirmer », les 28 sans lecture « En chemin »`, LOT.slice(0, 12).map((a) => [a.titre, ou2(a.titre)]));
      // (29 déc., relier2) P1 le transporteur dit, pour SON n°, « Disponible au point relais » (preuve d'arrivée, aucune fin prouvée) ⇒
      // « À retirer » par la règle des retraits (src/retraitPreuves.js), jamais « En chemin » — jamais par le titre.
      // (29 déc., kops3c) COMPTÉ : la ligne synthétique du transporteur (`ligneDuTransporteur`) se relie à SON achat Kops par SON n°
      // (`avecSuivisTiers`, src/liensColis.js) ; le code d'avant (n° Kops absent de l'index) la laisse « En chemin » : rouge.
      // Une carte, pas deux : l'achat n'est ni sous « À retirer » deux fois, ni aussi « En chemin ».
      dit(LOT_AU_POINT.every((a) => ou2(a.titre).includes('retirer') && !ou2(a.titre).includes('route')), `P1 ${W} les 4 « Disponible au point relais » (SON n°) sous « À retirer », pas « En chemin »`, { ou: LOT_AU_POINT.map((a) => [a.titre, ou2(a.titre)]), onglets, nombres });
      // P2 UNE carte par colis : sous « À retirer », chacun des 4 titres est écrit une fois (jamais la ligne du transporteur ET l'achat).
      await pg.locator('[data-av3-tuile="retirer"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(700); await toutDeplier(pg);
      const fois = await pg.evaluate((t) => { const s = (document.querySelector('.vrm-main') || document.body).innerText; return t.map((x) => [x, s.split(x).length - 1]); }, LOT_AU_POINT.map((a) => a.titre));
      dit(fois.every(([, n]) => n === 1), `P2 ${W} une carte par colis « au point » sous « À retirer »`, fois);
      await pg.locator('[data-av3-tuile="route"]:visible').first().click().catch(() => {}); await pg.waitForTimeout(900); await toutDeplier(pg);
      // (1er janv. 2027, v25) C1-C4 RÉÉCRITS : depuis le 30 déc. (Julien : « un design pour tout », « toutes les informations sur cette ligne »)
      // « En livraison » est faite de LA rangée (src/natif/ecrans/RangeeAchat.jsx, `data-ra`), plus de rangées-frises (`data-av-ch-rangee`) ; les
      // mêmes questions : des rangées (jamais de grande carte par point), SON point et SON état sur chacune, lus en entier, aucune taille inventée.
      const ch = await pg.evaluate(() => { const v = (e) => e.getClientRects().length; const r = [...document.querySelectorAll('[data-ra][data-ra-mode="route"]')].filter(v);
        const grand = [...document.querySelectorAll('[data-av3-grille-points], .av3-groupe-point, [data-av-arrivee]')].filter(v).length;
        const de = (x, s) => x.querySelector(s); const et = r.map((x) => de(x, '[data-ra-etat]')), pt = r.map((x) => de(x, '[data-ra-point]'));
        const coupe = (e) => e && v(e) && e.scrollWidth > e.clientWidth + 1;
        return { n: r.length, grand, sansEtat: et.filter((e) => !e || !e.textContent.trim()).length, etats: [...new Set(et.filter(Boolean).map((e) => e.textContent.trim()))],
          vers: [...new Set(pt.filter(Boolean).map((e) => e.textContent.trim()))], coupes: et.filter(coupe).map((e) => e.textContent).slice(0, 4), points: pt.filter(coupe).map((e) => e.textContent).slice(0, 4),
          tailles: r.map((x) => x.textContent).filter((x) => /Kops lot\s*·\s*\d/.test(x)).slice(0, 3) }; });
      dit(ch.n >= 20 && ch.grand === 0 && !ch.sansEtat, `C1 ${W} « En livraison » : des rangées (${ch.n}), aucune grande carte par point, SON état sur chacune`, ch);
      dit(ch.vers.some((x) => /Relais Exemple Port/.test(x)) && ch.vers.some((x) => /Tabac Exemple Gare/.test(x)), `C2 ${W} chaque colis dit SON point (deux points lus, jamais un seul par défaut)`, ch.vers);
      dit(ch.n > 0 && !ch.coupes.length, `C3 ${W} l’état se lit en entier sur chaque rangée`, ch.coupes);
      dit(ch.n > 0 && !ch.tailles.length, `C4 ${W} un nombre du titre n'est pas posé comme taille (« Kops lot · 34 »)`, ch.tailles);
      await pg.screenshot({ path: path.join(SHOTS, `en-chemin-${W}.png`) });
      // R1 (29 déc., « ça appuie sur rien ») un achat « à relier à une vente » touché ⇒ LA feuille Relier de CET achat (un vrai clic).
      let rel = null;
      for (const c of onglets) { await pg.locator(`[data-av3-tuile="${c}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(500);
        const tx = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-av-cat="relier"]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-av-tuile') : null; });
        if (!tx) continue;
        await pg.locator(`[data-av-cat="relier"][data-av-tuile="${tx}"]:visible`).first().click();
        const ouverte = await attendre(pg, (t) => !!document.querySelector(`[data-relier-depuis="${t}"]`), 8000, tx);
        // (29 déc., relier2) UNE feuille, pas deux l'une sur l'autre (Échap : 2, puis 1, puis 0 — chaque instance de Comptabilite ouvrait la sienne).
        await pg.waitForTimeout(1200);
        const nFeuilles = await pg.evaluate(() => document.querySelectorAll('[data-relier-depuis]').length);
        rel = { tx, ouverte, nFeuilles }; await pg.screenshot({ path: path.join(SHOTS, `relier-${W}.png`) }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
        rel.apresEchap = await pg.evaluate(() => document.querySelectorAll('[data-relier-depuis]').length); break; }
      dit(!!(rel && rel.ouverte), `R1 ${W} « À relier à une vente » touché ⇒ la feuille Relier de CET achat`, rel || 'aucun achat « à relier » dans la base du banc');
      dit(!!(rel && rel.nFeuilles === 1 && rel.apresEchap === 0), `R2 ${W} une seule feuille « Relier » (Échap la ferme)`, rel);
      // F1 la source « Kops » (la rangée des sources ; au téléphone, la feuille du « ⋯ »).
      const tel = W < 600;
      if (tel) { await pg.locator('[data-n-coque-plus]:visible').first().click().catch(() => {}); await attendre(pg, () => !!document.querySelector('[data-ach-plus-feuille]'), 8000); await pg.waitForTimeout(500); }
      await attendre(pg, () => !!document.querySelector('[data-fsc-site="kops"]'), 10000);
      const nK = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-fsc-site="kops"]')].find((x) => x.getClientRects().length); const v = e && (e.getAttribute('data-fsc-n') || (e.querySelector('.n-ad-puce-n') || {}).textContent); return v == null ? null : Number(String(v).replace(/\D/g, '')); });
      await pg.screenshot({ path: path.join(SHOTS, `sources-${W}.png`) });
      await pg.locator('[data-fsc-site="kops"]:visible').first().click().catch(() => {});
      await pg.waitForTimeout(700);
      for (let i = 0; i < 3 && tel; i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); }
      const vus = new Set();
      for (const c of onglets) { await pg.locator(`[data-av3-tuile="${c}"]:visible`).first().click().catch(() => {}); await pg.waitForTimeout(500); for (const x of await titres(pg)) vus.add(x); }
      const marques = await pg.evaluate(() => [...document.querySelectorAll('[data-ra-outil]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-ra-outil')));
      dit(nK === AK.length && AK.every((a) => vus.has(a.titre)) && marques.every((m) => m === 'kops'), `F1 ${W} la source « Kops » (${nK}) : ses achats, marqués « via Kops »`, { nK, marques: [...new Set(marques)] });
      await pg.screenshot({ path: path.join(SHOTS, `kops-${W}.png`) });
      const deborde = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      dit(!deborde && !erreurs.length, `F2 ${W} rien ne déborde, aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} achats-kops-etat : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
