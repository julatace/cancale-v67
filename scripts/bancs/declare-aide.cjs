// ════════════════════════════════════════════════════════════════════════════
//  BANC « DECLARE-AIDE » (15 déc. 2026) — docs/passation/2026-12-15-declare-aide-essai.md
//  A. vrm.center/combien-je-declare, SANS compte (vrai dist/, 390 tactile et 1512, clair et sombre) :
//     · sans statut ⇒ rien calculé (data-cd-etat="aChoisir") ;
//     · micro-entrepreneur, Leboncoin 3 ventes 1 234,56 €, eBay 2 ventes 300 € (frais non vérifiés), Vinted 40 ventes
//       2 500 € ⇒ les cotisations = `aPayerUrssaf` de l'app sur ce qui est su, « au moins », eBay ET Vinted nommés ;
//       DAC7 Vinted « atteint », Leboncoin « sous » (= `verdictDac7`) ; jugé sur les data-* (§6.4) ;
//     · (2e jet, 15 déc.) AUCUN champ « reçu / relevé » ; le compte Vinted choisi (particulier) ⇒ Vinted compté, sans saisie ;
//       UN bouton plein « Remplir tout seul avec VRM » vers l'inscription ; un grand chiffre héros ; chaque carte de site
//       porte sa marque ; aucun paragraphe visible de plus de 8 mots hors « Pourquoi ? » ; aucun gris interdit
//       (#2E3339, #22262B, #383E45) ; texte gris ≥ 4,5:1 sur son fond ;
//     · titre et description posés ; en anglais, le titre change ; aucune requête vers /api ni /rest ;
//     · aucun débordement, champs et choix ≥ 44 px au doigt, aucune erreur ; captures.
//  B. Paramètres → Aide → « Téléphone ou ordinateur ? » (vendeur inventé, `?tab=settings&reglage=telephone-ordinateur`) :
//     chaque ligne du module rendue (data-tlo-ligne), chacune avec son icône dessinée, aucun bouton, rien qui déborde.
//  npm run build && node scripts/bancs/declare-aide.cjs      ·  BANC_DIST=<dist d'avant> : ROUGE.
//  SHOTS=<dossier> : captures (défaut : tmp).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-declare-aide');
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const U = await import(pathToFileURL(path.join(B.R, 'api/_lib/urssaf-regle.js')).href);
  const S = await import(pathToFileURL(path.join(B.R, 'src/seuilsAnnee.js')).href);
  const T = await import(pathToFileURL(path.join(B.R, 'src/aide/telephoneOrdinateur.js')).href).catch(() => ({ TELEPHONE: [], ORDINATEUR: [] }));
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('declare-aide');

  // ── A. la page publique ──
  for (const vue of ['tel', 'tel-sombre', 'ordi', 'ordi-sombre']) {
    const V = B.VUES[vue];
    const ctx = await nav.newContext({ viewport: { width: V.W, height: V.H }, isMobile: V.t, hasTouch: V.t, deviceScaleFactor: V.t ? 2 : 1, locale: 'fr-FR', colorScheme: V.s ? 'dark' : 'light' });
    const pg = await ctx.newPage();
    const erreurs = [], requetes = [];
    pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
    pg.on('request', (r) => { if (/\/api\/|\/rest\/v1\//.test(r.url())) requetes.push(r.url()); });
    await pg.addInitScript((s) => { try { localStorage.setItem('vinted_dark', s ? 'true' : 'false'); localStorage.setItem('vrm_langue', 'fr'); } catch (_) {} }, V.s);
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    try {
      await pg.goto(`${ICI}/combien-je-declare`, { waitUntil: 'domcontentloaded' });
      const monte = await pg.waitForSelector('[data-combien-declare]', { timeout: 60000 }).then(() => true).catch(() => false);
      J.dit(vue, 'la page /combien-je-declare se monte sans compte', monte);
      if (!monte) { await pg.screenshot({ path: path.join(SHOTS, `declare-${vue}-absente.png`) }); continue; }
      await pg.waitForTimeout(500);
      const meta = await pg.evaluate(() => ({ titre: document.title, desc: (document.querySelector('meta[name="description"]') || {}).content || '' }));
      J.dit(vue, 'titre et description de la page posés', /Combien je déclare/.test(meta.titre) && /DAC7/.test(meta.desc), JSON.stringify(meta));
      J.dit(vue, 'l’année s’écrit sans espace (« 2026 », jamais « 2 026 »)', !/\b\d \d{3}\b/.test(await pg.locator('legend').nth(1).innerText()), await pg.locator('legend').nth(1).innerText());
      J.dit(vue, 'sans statut : rien calculé', await pg.locator('[data-cd-etat="aChoisir"]').count() === 1);
      await pg.screenshot({ path: path.join(SHOTS, `declare-${vue}-vide.png`), fullPage: true });
      await pg.locator('[data-cd-statut-choix="micro"]').click();
      await pg.fill('[data-cd-champ="cd-leboncoin-n"]', '3');
      await pg.fill('[data-cd-champ="cd-leboncoin-montant"]', '1234,56');
      await pg.fill('[data-cd-champ="cd-ebay-n"]', '2');
      await pg.fill('[data-cd-champ="cd-ebay-montant"]', '300');
      await pg.fill('[data-cd-champ="cd-vinted-n"]', '40');
      await pg.fill('[data-cd-champ="cd-vinted-montant"]', '2500');
      await pg.waitForTimeout(300);
      const r = await pg.evaluate(() => {
        const a = (s, at) => { const e = document.querySelector(s); return e ? e.getAttribute(at) : null; };
        return { ca: a('[data-cd-ca]', 'data-cd-ca'), partiel: a('[data-cd-ca]', 'data-cd-partiel'), apayer: a('[data-cd-apayer]', 'data-cd-apayer'),
          manquent: a('[data-cd-manquent]', 'data-cd-manquent'), dac7: Object.fromEntries([...document.querySelectorAll('[data-cd-dac7]')].map((e) => [e.getAttribute('data-cd-dac7'), e.getAttribute('data-cd-dac7-verdict')])),
          touche: Object.fromEntries([...document.querySelectorAll('[data-cd-touche]')].map((e) => [e.getAttribute('data-cd-touche'), e.getAttribute('data-cd-touche-etat')])),
          seuils: [...document.querySelectorAll('[data-cd-seuil]')].map((e) => e.getAttribute('data-cd-seuil') + ':' + e.getAttribute('data-cd-seuil-etat')),
          mention: !!document.querySelector('[data-cd-mention]'), essayer: (document.querySelector('[data-cta="inscription-declare"]') || {}).getAttribute?.('href'),
          sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
      });
      const attendu = U.aPayerUrssaf(1234.56, U.TAUX_URSSAF_DEFAUT);
      J.dit(vue, `micro : cotisations = aPayerUrssaf de l’app (${attendu}) sur ce qui est su, « au moins »`, r.ca === '1234.56' && Number(r.apayer) === attendu && r.partiel === '1', JSON.stringify(r));
      J.dit(vue, 'eBay (frais non vérifiés) et Vinted (compte pas su) nommés, jamais comptés à 0', r.manquent === 'vinted,ebay' && r.touche.ebay === 'inconnu' && r.touche.vinted === 'inconnu' && r.touche.leboncoin === 'connu', JSON.stringify(r.touche));
      const dv = S.verdictDac7({ n: 40, centimes: 250000 }).verdict, dl = S.verdictDac7({ n: 3, centimes: 123456 }).verdict;
      J.dit(vue, 'DAC7 par site = verdictDac7 de l’app', r.dac7.vinted === dv && r.dac7.leboncoin === dl, JSON.stringify(r.dac7));
      J.dit(vue, 'seuils de l’année comparés (plafond, TVA)', r.seuils.join() === 'plafond:ok,tva:ok', r.seuils.join());
      J.dit(vue, 'mention « pas un conseil fiscal »', r.mention);
      const v2 = await pg.evaluate(() => {
        const lum = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map((x) => { const v = Number(x) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        // Fond RÉEL : chaque couche translucide composée sur celle d'en dessous (une capsule à 14 % n'est pas son vert plein).
        const fond = (e) => { const couches = []; for (let x = e; x; x = x.parentElement) { const m = (getComputedStyle(x).backgroundColor.match(/[\d.]+/g) || []).map(Number); if (m.length >= 3) { const al = m.length > 3 ? m[3] : 1; if (al > 0) couches.push([m[0], m[1], m[2], al]); if (al >= 1) break; } }
          let c = [255, 255, 255]; for (const [r, g, b, al] of couches.reverse()) c = [r * al + c[0] * (1 - al), g * al + c[1] * (1 - al), b * al + c[2] * (1 - al)]; return `rgb(${c.join(', ')})`; };
        const ratio = (e) => { const a = lum(getComputedStyle(e).color), b = lum(fond(e)); return a == null || b == null ? 99 : (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
        const visibles = [...document.querySelectorAll('.cd :is(p, small, label, h1, h2, h3, legend, .cd-capsule, .cd-pilule span)')].filter((e) => e.getClientRects().length && !e.closest('details:not([open]) > .cd-pq-texte') && !e.closest('.cd-pied'));
        const longs = visibles.filter((e) => !e.querySelector('p, small, b, .cd-capsule') || e.matches('.cd-capsule')).map((e) => (e.innerText || '').trim()).filter((s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 8);
        const faibles = visibles.map((e) => ({ t: (e.innerText || '').slice(0, 30), r: Math.round(ratio(e) * 10) / 10 })).filter((x) => x.t && x.r < 4.5);
        const interdits = [...document.querySelectorAll('.cd, .cd *')].map((e) => getComputedStyle(e).backgroundColor).filter((c) => ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'].includes(c));
        return { releve: document.querySelectorAll('[data-cd-champ$="-recu"], [data-cd-champ*="releve"]').length, pleins: [...document.querySelectorAll('.cd-plein')].map((e) => [e.getAttribute('href'), e.innerText.trim()]),
          heros: (() => { const e = document.querySelector('.cd-heros-chiffre'); return e ? Math.round(parseFloat(getComputedStyle(e).fontSize)) : 0; })(),
          logos: document.querySelectorAll('[data-cd-site] .n-logo-site').length, longs, faibles: faibles.slice(0, 6), interdits: interdits.length };
      });
      J.dit(vue, 'aucun champ « reçu / relevé » à remplir', v2.releve === 0, String(v2.releve));
      J.dit(vue, 'UN bouton plein « Remplir tout seul avec VRM » vers l’inscription', v2.pleins.length === 1 && v2.pleins[0][0] === '/?inscription' && /Remplir tout seul avec VRM/.test(v2.pleins[0][1]) && r.essayer === '/?inscription', JSON.stringify(v2.pleins));
      // (16 déc., testeurs) Tant que l'accès est offert (ACCES_OFFERT, `abonnement_obligatoire` = '0'), la page ne promet
      // aucun essai ni paiement : « Gratuit pour l'instant, sans carte bancaire. », jamais « Essai gratuit de 3 jours ».
      {
        const offert = /export const ACCES_OFFERT = true;/.test(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'src', 'accueil-reglages.js'), 'utf8'));
        const cta = await pg.evaluate(() => { const e = document.querySelector('.cd-cta-sous'); return { t: e ? e.innerText : '', o: e ? e.getAttribute('data-cd-offert') : null, essai: /essai|trial/i.test(document.querySelector('.cd-cta') ? document.querySelector('.cd-cta').innerText : '') }; });
        J.dit(vue, offert ? 'accès offert : « Gratuit pour l’instant », aucun essai ni carte promis sous le bouton' : 'abonnement exigé : l’essai gratuit est dit sous le bouton',
          offert ? (cta.o === '1' && /Gratuit pour l’instant/.test(cta.t) && !cta.essai) : (cta.o === '0' && cta.essai), JSON.stringify(cta));
      }
      J.dit(vue, 'un grand chiffre héros (≥ 44 px)', v2.heros >= 44, String(v2.heros));
      J.dit(vue, 'chaque carte de site porte sa marque', v2.logos === 4, String(v2.logos));
      J.dit(vue, 'aucune phrase visible de plus de 8 mots hors « Pourquoi ? »', !v2.longs.length, JSON.stringify(v2.longs.slice(0, 4)));
      J.dit(vue, 'texte ≥ 4,5:1 sur son fond (AA)', !v2.faibles.length, JSON.stringify(v2.faibles));
      J.dit(vue, 'aucun gris interdit (#2E3339, #22262B, #383E45)', v2.interdits === 0, String(v2.interdits));
      // Le compte Vinted, SON choix (jamais deviné) : particulier ⇒ Vinted compté au montant, sans rien saisir de plus.
      await pg.locator('[data-cd-compte-choix="particulier"]').click();
      await pg.waitForTimeout(200);
      const r2 = await pg.evaluate(() => ({ ca: document.querySelector('[data-cd-ca]').getAttribute('data-cd-ca'), manquent: (document.querySelector('[data-cd-manquent]') || { getAttribute: () => '' }).getAttribute('data-cd-manquent'),
        vinted: document.querySelector('[data-cd-touche="vinted"]').getAttribute('data-cd-touche-etat') }));
      J.dit(vue, 'compte Vinted « particulier » : Vinted compté au montant, eBay seul nommé', r2.ca === '3734.56' && r2.manquent === 'ebay' && r2.vinted === 'connu', JSON.stringify(r2));
      J.dit(vue, 'aucun débordement horizontal', r.sw <= r.cw + 1, `${r.sw} > ${r.cw}`);
      if (V.t) {
        const petits = await pg.evaluate(() => [...document.querySelectorAll('.cd input:not([type="radio"]), .cd-statut span, .cd-pilule, .cd-plein, .cd-segment-choix, .cd-pq > summary, .cd-pied a')]
          .filter((e) => e.getClientRects().length).map((e) => ({ t: (e.getAttribute('data-cd-champ') || e.innerText || '').slice(0, 24), h: Math.round(e.getBoundingClientRect().height) })).filter((x) => x.h < 44));
        J.dit(vue, 'cibles au doigt : champs, choix et liens ≥ 44 px', !petits.length, JSON.stringify(petits.slice(0, 6)));
      }
      // Le taux : hors bornes ⇒ dit, rien calculé.
      if (await pg.locator('[data-cd-champ="cd-taux"]').count()) {
        await pg.fill('[data-cd-champ="cd-taux"]', '60');
        await pg.waitForTimeout(200);
        J.dit(vue, 'taux de 60 % : dit, aucune cotisation', await pg.locator('[data-cd-erreur="cd-taux"]').count() === 1 && (await pg.getAttribute('[data-cd-apayer]', 'data-cd-apayer')) === '');
        await pg.locator('[data-cd-taux-propose="standard"]').click();
      }
      await pg.screenshot({ path: path.join(SHOTS, `declare-${vue}-micro.png`), fullPage: true });
      await pg.locator('[data-cd-statut-choix="particulier"]').click();
      await pg.waitForTimeout(200);
      J.dit(vue, 'particulier : rien à l’URSSAF, aucune cotisation calculée', await pg.locator('[data-cd-urssaf="rien"]').count() === 1 && await pg.locator('[data-cd-apayer]').count() === 0);
      await pg.screenshot({ path: path.join(SHOTS, `declare-${vue}-particulier.png`), fullPage: true });
      if (vue === 'tel') {
        await pg.selectOption('.cd-langue select', 'en');
        await pg.waitForTimeout(400);
        J.dit(vue, 'en anglais, le titre de la page change', /How much do I declare/.test(await pg.title()), await pg.title());
        await pg.screenshot({ path: path.join(SHOTS, `declare-${vue}-en.png`), fullPage: true });
      }
      J.dit(vue, 'rien ne part : aucune requête /api ni /rest', !requetes.length, requetes.slice(0, 3).join(' '));
      J.dit(vue, 'aucune erreur de page', !erreurs.length, erreurs.join(' | '));
    } catch (e) { J.dit(vue, 'la page publique a levé', false, String((e && e.message) || e).split('\n')[0]); }
    await ctx.close().catch(() => {});
  }

  // ── B. l'aide « Téléphone ou ordinateur ? » ──
  const lignes = [...T.TELEPHONE.map((l) => `telephone.${l.id}`), ...T.ORDINATEUR.map((l) => `ordinateur.${l.id}`)];
  for (const vue of ['tel', 'tel-sombre', 'ordi', 'ordi-sombre']) {
    const { pg, ctx, J: JP } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      await B.demarrer(pg, ICI, 'journee');
      await pg.goto(`${ICI}/?tab=settings&reglage=telephone-ordinateur`, { waitUntil: 'domcontentloaded' });
      const vu = await pg.waitForSelector('[data-telephone-ordinateur]', { timeout: 60000 }).then(() => true).catch(() => false);
      J.dit(vue, 'Paramètres → Aide → « Téléphone ou ordinateur ? » s’ouvre par son lien', vu);
      if (!vu) { await pg.screenshot({ path: path.join(SHOTS, `aide-${vue}-absente.png`) }); continue; }
      await pg.waitForTimeout(600);
      const m = await pg.evaluate(() => {
        const r = document.querySelector('[data-telephone-ordinateur]');
        return { lignes: [...r.querySelectorAll('[data-tlo-ligne]')].map((e) => e.getAttribute('data-tlo-ligne')),
          sansIcone: [...r.querySelectorAll('[data-tlo-ligne]')].filter((e) => !e.querySelector('.n-glyphe svg')).map((e) => e.getAttribute('data-tlo-ligne')),
          boutons: r.querySelectorAll('button, [role="button"]').length, cotes: [...r.querySelectorAll('[data-tlo-cote]')].map((e) => e.getAttribute('data-tlo-cote')),
          pourquoi: !!r.querySelector('[data-tlo-pourquoi]'), ia: /\bIA\b|intelligence artificielle/i.test(r.innerText), paire: /\bpaires?\b/i.test(r.innerText),
          deborde: [...r.querySelectorAll('[data-tlo-ligne]')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
          coupes: [...r.querySelectorAll('[data-tlo-ligne] .n-rangee-titre, [data-tlo-ligne] .n-rangee-sous-texte')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.slice(0, 30)),
          sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
      });
      J.dit(vue, `les ${lignes.length} lignes du module rendues, dans l’ordre`, lignes.length > 0 && m.lignes.join() === lignes.join(), m.lignes.join());
      J.dit(vue, 'deux groupes : iPhone puis ordinateur, et un « Pourquoi ? » replié', m.cotes.join() === 'telephone,ordinateur' && m.pourquoi);
      J.dit(vue, 'chaque ligne a son icône dessinée', !m.sansIcone.length, m.sansIcone.join());
      J.dit(vue, 'aucun bouton (une aide à lire), aucune mention d’IA, jamais « paire »', m.boutons === 0 && !m.ia && !m.paire, JSON.stringify({ b: m.boutons, ia: m.ia, paire: m.paire }));
      J.dit(vue, 'rien ne déborde', !m.deborde && m.sw <= m.cw + 1, `${m.deborde} · ${m.sw}/${m.cw}`);
      J.dit(vue, 'aucun titre ni sous-titre coupé (« … »)', !m.coupes.length, m.coupes.join(' | '));
      J.dit(vue, 'aucune erreur de page', !JP.erreurs.filter((x) => /^pageerror/.test(x)).length, JP.erreurs.slice(0, 3).join(' | '));
      await pg.locator('[data-telephone-ordinateur]').scrollIntoViewIfNeeded().catch(() => {});
      await pg.screenshot({ path: path.join(SHOTS, `aide-${vue}.png`), fullPage: true });
      if (vue === 'tel') {
        // L'allemand, la langue la plus longue : aucun titre coupé non plus.
        await pg.evaluate(() => { try { localStorage.setItem('vrm_langue', 'de'); } catch (_) {} });
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('[data-telephone-ordinateur]', { timeout: 60000 }).catch(() => {});
        await pg.waitForTimeout(800);
        const de = await pg.evaluate(() => [...document.querySelectorAll('[data-tlo-ligne] .n-rangee-titre, [data-tlo-ligne] .n-rangee-sous-texte')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.slice(0, 30)));
        const lang = await pg.evaluate(() => (document.querySelector('[data-tlo-cote="telephone"]') || { innerText: '' }).innerText.slice(0, 40));
        J.dit(vue, 'en allemand, aucun titre coupé', /iPhone/.test(lang) && !/Sur l/.test(lang) && !de.length, lang + ' · ' + de.join(' | '));
        await pg.screenshot({ path: path.join(SHOTS, `aide-${vue}-de.png`) });
      }
    } catch (e) { J.dit(vue, 'l’aide a levé', false, String((e && e.message) || e).split('\n')[0]); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.fin(SHOTS); process.exit(ko ? 1 : 0);
})();
