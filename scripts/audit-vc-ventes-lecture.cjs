#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA LECTURE DES VENTES VESTIAIRE PAR L'EXTENSION (10 déc., ext. 5.597.0)
//  Julien : « l'extension lit mal les ventes sur Vestiaire Collective, tu dois corriger ce bug ».
//
//  On EXÉCUTE le vrai vc-inject.js (la page), vc.js (le relais) et background.js (le fond, `_fond-vm.cjs`)
//  sur des réponses à la FORME MESURÉE (`scripts/_vc-vente-orion.cjs` : `/ots/sales?status=…` → `data.products[]`,
//  `/users/me/awaiting-shipping-items?…&limit=10&offset=0` → `data[]`, `meta.{limit,offset,count}` ; adresses
//  `apiv2` avec `isoCountry`, `x-siteid`, `x-language`, `x-currency`, mesurées le 28 nov.). Valeurs INVENTÉES.
//   L. les paramètres de langue de Vestiaire ne sont pas des filtres : « à expédier » lue en entier fait foi
//      (une vente expédiée ou annulée en sort) ; l'onglet `status=` reste un filtre (jamais « entière ») ;
//   F. « Mes ventes » relue qui dit la vente FINIE (annulée, terminée) ⇒ plus « à expédier » ; IN_PROGRESS ne prouve rien ;
//      une liste « à expédier » relue APRÈS qui la liste encore la remet ;
//   M. la veille garde d'abord les listes où arrive une NOUVELLE vente (« à expédier », onglet ACTION_NEEDED) ;
//   S. la frise d'une vente RANGÉE en cours (de CE compte, prouvée) est suivie même si elle n'est pas dans la liste relue ;
//      jamais celle d'un autre compte, d'une vente payée, annulée, ou sans identifiant ;
//   T. la trace de forme d'une liste (pagination) est rangée SANS aucune valeur (ni identifiant, ni prix, ni nom).
//
//  node scripts/audit-vc-ventes-lecture.cjs [--racine <arbre>]   (le code d'AVANT : §6.1)
//  node scripts/audit-vc-ventes-lecture.cjs --prouve              (chaque règle réaffaiblie dans une copie : rouge exigé)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const EXT = (f) => path.join(RACINE, 'vinted-sync-extension', f);

if (args.includes('--prouve')) {
  const MUT = [
    ['langue = filtre', 'vc-inject.js', "if (!PARAMS_NEUTRES.test(k) && !PARAMS_LANGUE_VC.test(k)) return false;", 'if (!PARAMS_NEUTRES.test(k)) return false;'],
    ['status neutre', 'vc-inject.js', 'const PARAMS_LANGUE_VC = /^x-(siteid|language|currency)$/i;', 'const PARAMS_LANGUE_VC = /^(x-(siteid|language|currency)|status)$/i;'],
    ['finie ignorée', 'background.js', "const finieLue = source === 'ventes' && VC_ETAT_FINI.test(String((x && x.etat) || ''));", 'const finieLue = false;'],
    ['IN_PROGRESS = finie', 'background.js', "const finieLue = source === 'ventes' && VC_ETAT_FINI.test(String((x && x.etat) || ''));", "const finieLue = source === 'ventes' && !!(x && x.etat);"],
    ['modèles par date seule', 'background.js', '(listeNouvellesVentesVc(a[1].url) ? 0 : 1) - (listeNouvellesVentesVc(b[1].url) ? 0 : 1) || ', ''],
    ['rangées pas suivies', 'background.js', 'candidatsSuiviVc(lues.concat(rangees), suivis, maintenant)', 'candidatsSuiviVc(lues, suivis, maintenant)'],
    ['autre compte suivi', 'background.js', "if (!v || typeof v !== 'object' || String(v.compte || '') !== String(compte)) continue;", "if (!v || typeof v !== 'object') continue;"],
    ['payée suivie', 'background.js', "if (String(e.sellerPayment || '').toLowerCase() === 'done' || verseLeVc(v.verseLe)) continue;", ''],
    ['trace brute rangée', 'background.js', 'const tout = Object.assign({}, base, { [cle]: propre });', 'const tout = Object.assign({}, base, { [cle]: Object.assign({}, t, propre, { status: t.status }) });'],
    ['trace pas rangée', 'background.js', "data: { ventes, lectures, forme, capturedAt: now, ...tracesVentesVc(cur.traces, m.trace, source, now) }", 'data: { ventes, lectures, forme, capturedAt: now }'],
  ];
  let tues = 0;
  for (const [nom, f, de, vers] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-vcl-'));
    try {
      fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'), { recursive: true });
      for (const x of ['vc-inject.js', 'vc.js', 'background.js']) {
        let s = fs.readFileSync(EXT(x), 'utf8');
        if (x === f) { if (!s.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable dans ${f}`); s = null; } else s = s.split(de).join(vers); }
        if (s == null) throw new Error('ancre');
        fs.writeFileSync(path.join(tmp, 'vinted-sync-extension', x), s);
      }
      const r = spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' });
      const rouges = ((r.stdout || '').match(/^❌/mg) || []).length;
      console.log(`${rouges ? '✅ tuée   ' : '❌ SURVIT '} ${nom} (${rouges} rouge(s))`);
      if (rouges) tues++;
    } catch (_) { /* ancre introuvable : survit */ } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(`\n${tues === MUT.length ? '✅' : '❌'} mutations : ${tues}/${MUT.length} tuées`);
  process.exit(tues === MUT.length ? 0 : 1);
}

const H = require('./_vc-vente-orion.cjs');
const { faireFond } = require('./_fond-vm.cjs');
let rouges = 0;
const dit = (ok, quoi, detail = '') => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) rouges++; };
const F = { src: EXT('background.js'), inject: EXT('vc-inject.js'), relais: EXT('vc.js') };
const Q = H.Q;   // ?isoCountry=FR&x-siteid=1&x-language=fr&x-currency=EUR (mesuré)
const A_EXP = `${H.API}/users/me/awaiting-shipping-items${Q}&limit=10&offset=0`;
const A_EXP_P2 = `${H.API}/users/me/awaiting-shipping-items${Q}&limit=10&offset=10`;
const OTS = (st) => `${H.API}/ots/sales?status=${st}&isoCountry=FR&x-siteid=1&x-language=fr&x-currency=EUR`;
const repAExp = (ventes, count = ventes.length, offset = 0) => ({ data: ventes, meta: { limit: 10, offset, count } });
const repOts = (ventes, count = ventes.length) => ({ data: { products: ventes }, meta: { limit: 10, offset: 0, count } });

async function page(lignes) {
  const S = H.systeme(F, { next: H.nextData(), lignes: lignes ? { vc_ventes: H.copie(lignes) } : {} });
  await S.p.charge();
  return S;
}
const lire = async (S, url, body) => { await S.p.demande(url, body); await H.attendre(250); return H.copie(S.lignes.vc_ventes); };

(async () => {
  // ── L. Les paramètres de langue ne filtrent rien ───────────────────────────
  {
    const S = await page();
    const v1 = await lire(S, A_EXP, repAExp([H.venteAExp(H.ART)]));
    const l1 = v1 && v1.lectures && v1.lectures['a-expedier'];
    dit(!!l1 && l1.complet === true && l1.total === 1, 'L1 « à expédier » (x-siteid, x-language, x-currency) lue en entier ⇒ entière, total dit', JSON.stringify(l1));
    const S2 = await page(v1);
    const v2 = await lire(S2, A_EXP, repAExp([]));
    const x = v2 && v2.ventes && v2.ventes[H.ART];
    dit(!!x && x.aExpedier === false && !!x.plusAExpedierDepuis, 'L2 relue VIDE en entier ⇒ la vente expédiée/annulée n’est plus « à expédier »', JSON.stringify(x && { a: x.aExpedier, p: x.plusAExpedierDepuis }));
    // Deux pages : la 1re seule ne décide rien ; les deux ⇒ entière.
    const S3 = await page(v1);
    const v3 = await lire(S3, A_EXP, repAExp([H.venteAExp('79990011')], 2));
    dit(v3.ventes[H.ART].aExpedier === true && !!v3.lectures['a-expedier'].partielleAt, 'L3 page 1 sur 2 ⇒ partielle (datée à côté de la lecture entière), rien ne sort de « à expédier »');
    const v3b = await lire(S3, A_EXP_P2, repAExp([H.venteAExp('79990012')], 2, 10));
    dit(v3b.ventes[H.ART].aExpedier === false && v3b.ventes['79990011'].aExpedier === true && v3b.ventes['79990012'].aExpedier === true, 'L4 les deux pages lues ⇒ entière : seule celle qui n’y est plus en sort');
    // L'onglet `status=` reste un filtre.
    const S4 = await page();
    const v4 = await lire(S4, OTS('ACTION_NEEDED'), repOts([H.venteOts(H.ART)]));
    const l4 = v4 && v4.lectures && v4.lectures.ventes;
    dit(!!l4 && l4.complet !== true && l4.total == null, 'L5 « Mes ventes » sur un onglet (`status=`) ⇒ jamais « entière »', JSON.stringify(l4));
    // Un autre compte rangé reste à expédier.
    const autre = { ventes: { 79990099: { productId: '79990099', aExpedier: true, compte: '50505050', sources: ['a-expedier'] } } };
    const S5 = await page(autre);
    const v5 = await lire(S5, A_EXP, repAExp([]));
    dit(v5.ventes['79990099'].aExpedier === true, 'L6 la liste entière d’UN compte ne retire rien à un autre compte');
  }

  // ── F. Une vente FINIE lue dans « Mes ventes » ─────────────────────────────
  {
    const S = await page();
    const v1 = await lire(S, A_EXP, repAExp([H.venteAExp(H.ART)]));
    const S2 = await page(v1);
    const v2 = await lire(S2, OTS('CANCELLED'), repOts([H.venteOts(H.ART, { status: 'CANCELLED' })]));
    const x = v2.ventes[H.ART];
    dit(x.aExpedier === false && x.etat === 'CANCELLED', 'F1 « Mes ventes » dit CANCELLED (plus frais que « à expédier ») ⇒ plus à expédier', JSON.stringify({ a: x.aExpedier, e: x.etat }));
    let regle = null; try { regle = await import('file://' + path.join(__dirname, '..', 'api/_lib/vestiaire-regle.js')); } catch (_) {}
    dit(!!regle && regle.vcVenteAnnulee(x) && !regle.aExpedierVc(x, v2.lectures), 'F2 l’app la dit annulée (règle partagée), plus « À envoyer », plus dans Colis');
    const S3 = await page(v1);
    const v3 = await lire(S3, OTS('COMPLETED'), repOts([H.venteOts(H.ART, { status: 'COMPLETED' })]));
    dit(v3.ventes[H.ART].aExpedier === false, 'F3 COMPLETED ⇒ plus à expédier');
    const S4 = await page(v1);
    const v4 = await lire(S4, OTS('IN_PROGRESS'), repOts([H.venteOts(H.ART, { status: 'IN_PROGRESS' })]));
    dit(v4.ventes[H.ART].aExpedier === true, 'F4 IN_PROGRESS ne prouve rien ⇒ reste à expédier (pas su ≠ oui)');
    const v5 = await lire(S2, A_EXP, repAExp([H.venteAExp(H.ART)]));
    dit(v5.ventes[H.ART].aExpedier === true && !v5.ventes[H.ART].plusAExpedierDepuis, 'F5 « à expédier » relue APRÈS qui la liste ⇒ de nouveau à expédier');
  }

  // ── M et S. La veille (le vrai fond) ───────────────────────────────────────
  const MOI = '9000001', MAINTENANT = Date.parse('2026-12-10T12:00:00Z');
  const fond = (lignes = {}) => {
    const f = faireFond({ src: F.src, lignes: H.copie(lignes), onglets: [{ id: 7, url: 'https://fr.vestiairecollective.com/', status: 'complete' }] });
    const appels = [];
    f.ctx.sansSessionPourEcrire = async () => false;
    f.ctx.pauseVc = async () => false;
    f.ctx.compteVcOnglet = async () => MOI;
    f.ctx.poserPauseVc = async () => {};
    f.ctx.compterLecture = async () => ({ ok: true });
    f.ctx.pauseVeilleVc = async () => {};
    f.reponses = {};
    f.ctx.ordreVeilleVc = async (tabId, compte, quoi, url) => { appels.push({ quoi, url }); const r = f.reponses[quoi]; return typeof r === 'function' ? r(url) : r; };
    return Object.assign(f, { appels });
  };
  {
    const f = fond();
    const ok = typeof f.ctx.noterModeleVeilleVc === 'function' && typeof f.ctx.veilleVentesVcUn === 'function';
    if (!ok) dit(false, 'M0 la veille existe');
    else {
      for (const u of [OTS('ACTION_NEEDED'), A_EXP, OTS('IN_PROGRESS'), OTS('COMPLETED')]) { await f.ctx.noterModeleVeilleVc(MOI, 'ventes', u); await H.attendre(5); }
      const st = (await f.ctx.lireVeilleVc())[MOI];
      const urls = Object.values((st && st.ventes) || {}).map((x) => x.url).sort();
      dit(JSON.stringify(urls) === JSON.stringify([OTS('ACTION_NEEDED'), A_EXP].sort()), 'M1 après les onglets « en cours » et « terminées », la veille garde « à expédier » et ACTION_NEEDED', JSON.stringify(urls.map((u) => new URL(u).pathname + (new URL(u).searchParams.get('status') || ''))));
      const g = fond();
      for (const u of [OTS('IN_PROGRESS'), OTS('COMPLETED'), OTS('CANCELLED')]) { await g.ctx.noterModeleVeilleVc(MOI, 'ventes', u); await H.attendre(5); }
      const urls2 = Object.values(((await g.ctx.lireVeilleVc())[MOI] || {}).ventes || {}).map((x) => new URL(x.url).searchParams.get('status')).sort();
      dit(JSON.stringify(urls2) === '["CANCELLED","COMPLETED"]', 'M2 sans liste « nouvelles ventes » vue : les deux plus récentes, comme avant', JSON.stringify(urls2));
    }
  }
  {
    const SUIVI = 'https://apiv2.vestiairecollective.com/contents/timeline/seller?product=11111&version=3&isoCountry=FR&x-siteid=1';
    const V = (pid, o = {}) => ({ productId: pid, etat: 'IN_PROGRESS', compte: MOI, sources: ['ventes'], date: '2026-12-01T10:00:00+01:00', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'ongoing' }, ...o });
    const lignes = { vc_ventes: { ventes: {
      74100001: V('74100001'),                                                        // en cours, de ce compte ⇒ suivie
      74100002: V('74100002', { compte: '50505050' }),                                // autre compte ⇒ jamais
      74100003: V('74100003', { etapesVc: { sellerPayment: 'done' } }),               // payée ⇒ finie
      74100004: V('74100004', { etat: 'CANCELLED' }),                                 // annulée
      'Sac noir': V('Sac noir'),                                                      // pas un identifiant
      74100005: V('74100005', { sources: ['suivi'] }),                                // frise seule : pas une vente prouvée
    } } };
    const f = fond(lignes);
    if (typeof f.ctx.veilleVentesVcUn !== 'function') dit(false, 'S0 la veille existe');
    else {
      await f.ctx.noterModeleVeilleVc(MOI, 'ventes', OTS('ACTION_NEEDED'));
      await f.ctx.noterModeleVeilleVc(MOI, 'suivi', SUIVI);
      f.reponses.ventes = { ok: true, statut: 200, ventes: [] };       // l'onglet ACTION_NEEDED est vide : la vente est en contrôle
      f.reponses.suivi = { ok: true, statut: 200 };
      const r = await f.ctx.veilleVentesVcUn(7, MOI, { maintenant: MAINTENANT });
      const suivis = f.appels.filter((x) => x.quoi === 'suivi').map((x) => new URL(x.url).searchParams.get('product'));
      dit(r === 'fait' && JSON.stringify(suivis) === '["74100001"]', 'S1 la frise de la vente RANGÉE en cours (ce compte, prouvée) est relue ; ni autre compte, ni payée, ni annulée, ni titre, ni frise seule', `${r} ${JSON.stringify(suivis)}`);
      const n = f.appels.length;
      await f.ctx.veilleVentesVcUn(7, MOI, { maintenant: MAINTENANT + 30 * 60000 });
      dit(f.appels.filter((x) => x.quoi === 'suivi').length === 1 && f.appels.length > n, 'S2 pas relue avant 6 h');
      // La liste relue dit la vente finie : la base ne la reprend pas.
      const g = fond(lignes);
      await g.ctx.noterModeleVeilleVc(MOI, 'ventes', OTS('ACTION_NEEDED'));
      await g.ctx.noterModeleVeilleVc(MOI, 'suivi', SUIVI);
      g.reponses.ventes = { ok: true, statut: 200, ventes: [{ productId: '74100001', etat: 'COMPLETED' }] };
      g.reponses.suivi = { ok: true, statut: 200 };
      await g.ctx.veilleVentesVcUn(7, MOI, { maintenant: MAINTENANT });
      dit(g.appels.filter((x) => x.quoi === 'suivi').length === 0, 'S3 finie dans la liste relue ⇒ sa frise n’est pas relue');
    }
  }

  // ── T. La trace de forme ───────────────────────────────────────────────────
  {
    const S = await page();
    const v = await lire(S, OTS('ACTION_NEEDED'), repOts([H.venteOts(H.ART), H.venteOts(H.ART2)], 14));
    const tr = v && v.traces ? Object.values(v.traces)[0] : null;
    dit(!!tr && tr.source === 'ventes' && JSON.stringify(tr.status) === '["ACTION_NEEDED"]' && tr.count === 14 && tr.lus === 2 && tr.metaLimit === 10 && tr.params.includes('x-siteid') && tr.chemin === '/ots/sales',
      'T1 trace rangée : chemin, noms des paramètres, onglet, annoncé 14, lu 2', JSON.stringify(tr));
    const s = JSON.stringify(v.traces || {});
    dit(!!tr && !s.includes(H.ART) && !s.includes(H.ART2) && !/€|Escarpins|Maison|Inventé|R7999/.test(s) && !s.includes(H.MOI), 'T2 aucune valeur dans la trace (ni identifiant, ni prix, ni nom, ni compte)', s.slice(0, 200));
    const v2 = await lire(S, A_EXP, repAExp([H.venteAExp(H.ART)]));
    dit(v2.traces && Object.keys(v2.traces).length === 2 && !!v2.ventes[H.ART], 'T3 une trace par liste, les ventes gardées');
    // Un message qui porterait des valeurs (extension d'avant, relais contourné) : le fond rebâtit la trace champ par champ.
    await S.envoyer({ action: 'vcVentes', source: 'ventes', ventes: [], offset: 0, total: null, lus: 0, forme: [], moi: H.MOI,
      trace: { chemin: '/ots/sales', params: ['status'], status: ['COMPLETED', 'Sac noir 203,23 €'], count: 3, lus: 3, montant: '203,23 €', acheteur: 'Prénom-Inventé' } });
    await H.attendre(250);
    const s4 = JSON.stringify((S.lignes.vc_ventes || {}).traces || {});
    // 17 déc. (audit extension, constat 13) : les HORODATAGES sont ôtés avant de chercher « 203 » — une heure qui finissait en
    //    « …46.203Z » faisait rougir le contrôle sans défaut (un banc ne dépend pas de l'heure, §6).
    const s4v = s4.replace(/"\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})"/g, '""').replace(/"(?:at|majAt|vuAt|lueAt|capturedAt)":\s*\d{10,}/g, '"at":0');
    dit(/COMPLETED/.test(s4v) && !/203|Sac noir|Prénom|montant|acheteur/.test(s4v), 'T4 le fond ne range que des noms, des mots de Vestiaire et des nombres', s4.slice(0, 300));
  }

  console.log(`\n${rouges ? `❌ ${rouges} rouge(s)` : '✅ tout est vert'}`);
  process.exit(rouges ? 1 : 0);
})();
