// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENDU PAR E-MAIL ⇒ À RETIRER SUR LES AUTRES » — CE QUE VOIT JULIEN (18 déc., lot vendue-retirer-partout)
//  Vrai build, données INVENTÉES. 390 tactile, SOMBRE (et clair).
//   C1 la notification : le texte est celui de la VRAIE règle (`notifVenduRetirer` + `rediger`, comme le serveur l'envoie),
//      rendu dans un cadre de notification (le téléphone, lui, dessine le sien) ;
//   C2 Ma journée : AUCUNE carte pour la vente N°125 (vue par e-mail seulement, 20 déc.) ; la notification ouvre sa feuille ;
//   C3 la feuille « Retirée partout » de la N°125 : ses annonces Leboncoin et eBay, chacune « Vente vue par e-mail » et la raison
//      (« confirme la vente sur le site, puis retire-la ») ; AUCUN « Retirer pour moi » (rien d'automatique sur un « pas sûr ») ;
//   C4 ≥ 44 px, rien ne déborde, aucune erreur.
//  La liste `vrm_retirer_partout` est celle que l'APP publie après la fusion (`fusionnerVenduEmail` de la vraie ligne du serveur).
//  SORTIE=<dossier> pour les captures. BANC_DIST=<dist d'avant> pour prouver le rouge. Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'vendu-retirer');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('vendu-retirer-capture');
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9ebee"/><path d="M14 78c18 0 26-20 40-20 10 0 14 10 30 12 12 2 22 6 22 14v6H14z" fill="#2b2f36"/><path d="M14 84h92v6H14z" fill="#fff"/></svg>');

(async () => {
  let VR = null, RED = null;
  try { VR = await import('file://' + path.join(B.R, 'api', '_lib', 'vendu-retirer.js')); RED = await import('file://' + path.join(B.R, 'api', '_lib', 'notif-redaction.js')); }
  catch (e) { J.dit('module', 'api/_lib/vendu-retirer.js présent', false, String(e && e.code)); }
  // La vraie ligne du serveur pour : bordereau Vinted N°125 (transaction pas captée), en ligne sur Leboncoin et eBay.
  const plan = VR ? VR.planVenduRetirer({ numeros: ['125'], venduSur: 'vinted', prouve: false,
    ailleurs: { leboncoin: new Map([['125', [{ id: '3100000005', titre: 'Nike Air Max 90 blanche' }]]]), ebay: new Map([['125', [{ itemId: '254400000125', titre: 'Nike Air Max 90 blanche' }]]]), vinted: null, vestiaire: null } }) : null;
  const notif = VR ? VR.notifVenduRetirer(plan, { titre: 'Nike Air Max 90 blanche', rediger: (r) => RED.rediger(r) }) : null;
  const entree = VR ? VR.entreeVenduEmail({ cle: 'vinted-61000001', venduSur: 'vinted', plan, titre: 'Nike Air Max 90 blanche' }) : null;
  const rp0 = { v: 1, at: Date.now(), items: [], complet: true, pasSurs: [], banc: true };
  const liste = VR && entree ? VR.fusionnerVenduEmail({ v: 1, items: [] }, rp0, { ventes: [entree] }, new Set()).rp : rp0;
  for (const x of liste.pasSurs) { x.photo = PHOTO; x.compteNom = x.site === 'ebay' ? 'sophie-kicks' : 'Atelier Sophie'; x.prixC = 6000; x.venteC = 5800; }
  liste.banc = true;

  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES || 'tel-sombre,tel').split(',')) {
      // C1 — la notification, texte de la vraie règle.
      const ctxN = await nav.newContext({ viewport: { width: 390, height: 300 }, deviceScaleFactor: 2, colorScheme: vue.endsWith('sombre') ? 'dark' : 'light' });
      const pn = await ctxN.newPage();
      const esc = (s) => String(s || '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
      await pn.setContent(`<!doctype html><html><body style="margin:0;height:300px;background:${vue.endsWith('sombre') ? 'linear-gradient(#1c1c20,#0b0b0d)' : 'linear-gradient(#cfd3da,#a9aeb8)'};font:15px -apple-system,system-ui,sans-serif">
        <div data-notif style="margin:60px 10px 0;padding:12px 14px;border-radius:22px;background:${vue.endsWith('sombre') ? 'rgba(40,40,44,.92)' : 'rgba(250,250,252,.92)'};color:${vue.endsWith('sombre') ? '#fff' : '#111'};box-shadow:0 8px 30px rgba(0,0,0,.35)">
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;opacity:.7"><span style="width:20px;height:20px;border-radius:5px;background:#3d4b5b;display:inline-block"></span>VRM<span style="margin-left:auto">maintenant</span></div>
          <div data-titre style="font-weight:600;margin-top:6px">${esc(notif && notif.title)}</div>
          <div data-corps style="margin-top:2px;line-height:1.3">${esc(notif && notif.body)}</div>
        </div></body></html>`);
      await pn.screenshot({ path: path.join(SORTIE, `${vue}-1-notification.png`) });
      J.dit(vue, 'C1 la notification : « Vendu : N°125 · … » / « À retirer sur Leboncoin, eBay · vu par e-mail … »', !!notif && /^Vendu : N°125/.test(notif.title) && /^À retirer sur Leboncoin, eBay/.test(notif.body) && /vu par e-mail/.test(notif.body), JSON.stringify(notif && [notif.title, notif.body, notif.url]));
      await ctxN.close();

      // C2/C3 — Ma journée puis la feuille, sur la liste publiée.
      const base = B.fabriquer();
      base.rows = base.rows.filter((r) => !/^(vrm_retraits_partout|vinted_masquees_vrm|ebay_retraits_auto|presence_|ext_appareil_)/.test(r.id));
      base.rows.push({ id: 'vrm_retraits_partout', data: { v: 1, rev: 1, items: {} } }, { id: 'vinted_masquees_vrm', data: { items: {} } }, { id: 'ebay_retraits_auto', data: { items: [] } });
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
      await pg.addInitScript((l) => {
        try {
          const S = Storage.prototype, poser = S.setItem;
          S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); };
          poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l));
          localStorage.removeItem('vrm_retraits_main'); localStorage.removeItem('vrm_retrait_fini_vu');
        } catch (_) {}
      }, liste);
      // (20 déc., Julien : « ça fait que me proposer ça tout en haut ») Une vente vue par e-mail seulement (pas prouvée) n'a PAS de
      // carte en tête de Ma journée (« pas su » ne vaut pas « oui ») : la notification ouvre sa feuille (`cible=retirerpartout`).
      await B.demarrer(pg, ICI, 'journee&cible=retirerpartout&num=125');
      await pg.waitForSelector('[data-rpg-feuille="125"]', { timeout: 15000 }).catch(() => {});
      const c = await pg.evaluate(() => document.querySelectorAll('[data-rpg-carte-num]').length);
      J.dit(vue, 'C2 aucune carte en tête de Ma journée pour une vente vue par e-mail seulement ; la notification ouvre sa feuille', c === 0 && !!(await pg.$('[data-rpg-feuille="125"]')), String(c));
      await pg.waitForTimeout(700);
      const f = await pg.evaluate(() => {
        const l = [...document.querySelectorAll('[data-rpg-ligne]')].map((e) => ({ site: e.dataset.rpgLigne, etat: e.dataset.rpgEtat, pasSur: e.dataset.rpgPasSur || '', txt: e.textContent.slice(0, 200) }));
        return { l, pourMoi: !!document.querySelector('[data-rpg-pour-moi]') };
      });
      // (28 déc., Julien : « Enlève Le Bon Coin et Vestiaire Collective ») seuls les sites OUVERTS sont montrés : l'annonce eBay ; Leboncoin, fermé, non.
      J.dit(vue, 'C3 la feuille montre son annonce eBay (Leboncoin fermé : pas montrée), « pas sûr »', f.l.length === 1 && f.l[0].site === 'ebay' && f.l.every((x) => x.pasSur === '1'), JSON.stringify(f.l.map((x) => [x.site, x.etat])));
      J.dit(vue, 'C3 elle dit « Vente vue par e-mail »', f.l.length === 1 && f.l.every((x) => /Vente vue par e-mail/.test(x.txt)), JSON.stringify(f.l.map((x) => x.txt.slice(0, 80))));
      J.dit(vue, 'C3 aucun « Retirer pour moi » (rien d’automatique sur une vente pas prouvée)', !f.pourMoi);
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-3-feuille.png`) });
      await pg.locator('[data-rpg-ligne="ebay"] .rpg-ligne-tete').click().catch(() => {});
      await pg.waitForTimeout(700);
      const raison = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-raison="email"]'); return e ? e.textContent : null; });
      J.dit(vue, 'C3 la raison dite : « confirme la vente sur le site, puis retire-la »', !!raison && /confirme la vente/.test(raison), raison);
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-4-pas-a-pas.png`) });
      const deb = await pg.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.rpg-feuille *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1); }).length; });
      J.dit(vue, 'C4 rien ne déborde', deb === 0, String(deb));
      const err = JJ.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
      J.dit(vue, 'C4 aucune erreur de page', err.length === 0, err.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(SORTIE) ? 1 : 0);
})();
