// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENDEUR LEBONCOIN SEUL » (12 déc. 2026, lot leboncoin — §2.11 : « Vinted n'est pas la plateforme principale des
//  autres vendeurs »). Un vendeur INVENTÉ sans aucun compte Vinted, Leboncoin seul parmi ses plateformes, une vente Leboncoin
//  lue (`lbc_ventes`, prix en centimes, date de vente), ses annonces lues (`lbc_listings`). Vues : 390 tactile et 1512, SOMBRE
//  (+ clair à 1512). Cas `fil` (une conversation Leboncoin lue) et `vide` (aucune conversation). Il exige :
//    L1 Ventes : jamais « Aucune vente lue » + « Relier un site » quand une vente Leboncoin est lue (Aujourd'hui la compte) —
//       l'état vide sans compte (`data-colis-sans-compte`) n'est pas posé, la vente est sous « En cours » ;
//    L2 sa rangée « À envoyer » porte SON prix lu (70,00 €, `data-vn-prix`) et, à l'ordinateur, SA date de vente (jamais « — »
//       pour un prix et une date LUS — la liste « Toutes » les montrait déjà) ;
//    L3 Messages vide : « Aucune conversation lue » a sa marge (≥ 12 px du bord de l'écran) ;
//    L4 Aujourd'hui (ordinateur) : « 1 vente », jamais « 1 ventes » ;
//    L5 aucune erreur JS, aucune clé de traduction brute ;
//    L6 (cas `nonlus` : 2 non-lus comptés par Leboncoin, aucun fil rangé) Messages dit « 2 messages non lus sur Leboncoin » et
//       où les ouvrir (leboncoin.fr/messages) — jamais « Aucune conversation lue » quand des non-lus sont connus ; chaque compte
//       NOMMÉ avec SON nombre (cas `session` : le nom vient de la session privée `lbc-account:`) ; cas `panne` (compteur illisible,
//       522) : « Autre site : pas pu lire » (site caché, 1er janv.), jamais un 0 ni « non lu » inventé. (Règles portées de lbc-messages.cjs, 4 oct.)
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel-sombre,ordi-sombre,ordi').split(',');
const CAS = (process.env.CAS || 'fil,vide,nonlus,session,panne').split(',');
const iso = (j) => new Date(Date.now() - j * 864e5).toISOString();
const MON = 'aaaa1111-0000-4000-8000-000000000001';

function base(cas) {
  const ITEMS = {
    '3290000002': { id: '3290000002', subject: 'Basket inventée A T42', price: 100, ref: '13', account: MON, accountName: 'Boutique inventée', platform: 'leboncoin', status: 'active', seenAt: iso(0), publieeLe: iso(20), images: [], stats: { favoris: 4, vues: 120, at: iso(0) } },
    '3290000005': { id: '3290000005', subject: 'Basket inventée B T38', price: 44, account: MON, platform: 'leboncoin', status: 'active', seenAt: iso(0), images: [] },
    '3290000009': { id: '3290000009', subject: 'Basket inventée vendue', price: 70, ref: '16', account: MON, platform: 'leboncoin', status: 'sold', seenAt: iso(0), images: [] },
  };
  // Une vente Leboncoin EN COURS (`validation`, l'état mesuré le plus courant) : 70,00 € (centimes), vendue il y a 2 jours.
  const VENTES = { T1: { txId: 'T1', itemId: '3290000009', isSeller: true, title: 'Basket inventée vendue', price: 7000, stepStatus: 'validation', stepLabel: 'En attente', dateVente: iso(2), at: iso(2), account: MON } };
  const rows = [
    { id: 'lbc_listings', data: { items: ITEMS, lectures: { [MON]: { at: iso(0.01), total: 3, n: 3 } } } },
    { id: 'lbc_accounts', data: { accounts: { [MON]: { id: MON, name: 'Boutique inventée', type: 'particulier', sessionAt: iso(0), source: 'session:messagerie' }, ...(cas === 'session' ? { 'lbc-account:abc': { id: 'lbc-account:abc', name: 'Compte de session', type: 'particulier', sessionAt: iso(0) } } : {}) } } },
    { id: 'lbc_ventes', data: { ventes: VENTES } },
    { id: 'lbc_messages', data: cas === 'session'
      // (porté de lbc-messages.cjs) le compteur porte l'id NU, le nom vient de la session privée `lbc-account:{id}` (une identité, 5.212)
      ? { compteurs: { abc: { unread: 3, at: iso(0) } }, comptes: {} }
      : { compteurs: { [MON]: { unread: cas === 'fil' ? 1 : cas === 'nonlus' ? 2 : 0, at: iso(0) } }, comptes: { [MON]: { name: 'Boutique inventée', pro: false, at: iso(0) } } } },
  ];
  if (cas === 'fil') rows.push({ id: 'lbc_fil_conv-inventee-1', data: { n: 1, dernierAt: iso(0.1), apercu: 'Bonjour, toujours disponible ?', dernierDeMoi: false, compte: MON } });
  return { accounts: [], rows, main: [{ id: 'main', data: { vinted_annonce_numeros: {}, vinted_used_nums: [13, 16], vrm_plateformes_affichees: { sites: ['leboncoin'], at: iso(5) } } }] };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('lbc-vendeur-seul');
  for (const vue of VUES) for (const cas of CAS) {
    const nom = `${vue} ${cas}`;
    const tel = /tel/.test(vue);
    // (29 déc., coutures-sites-bientot) Un vendeur qui UTILISE Leboncoin : Leboncoin lui est OUVERT (`proprio`). Fermé (un client), ses ventes ne
    // sont plus montrées (`lbcOuvertCoque`, src/App.jsx) — jugé par coutures-sites-bientot.
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base(cas), { proprio: true });
    // (1er janv.) Ce vendeur n'a PAS eBay : le serveur répond « not-connected » (api/ebay.js), la vraie forme. La réponse passe-partout du banc
    // se lisait comme une panne d'eBay — « eBay : pas pu lire » chez quelqu'un qui n'a jamais relié eBay, et l'état vide ne se montrait plus.
    await pg.route(/\/api\/ebay(\?|$)/, (r) => r.fulfill({ status: 409, contentType: 'application/json', body: '{"ok":false,"reason":"not-connected","error":"Relie ton compte eBay."}' }));
    try {
      await B.demarrer(pg, ICI, 'ventes');
      await pg.waitForSelector('[data-vq-case], [data-colis-sans-compte]', { timeout: 30000 }).catch(() => {});
      // (24 déc., CI du train ext 19 : « En cours » lu avant son nombre sur un runner chargé) l'ÉTAT prêt, pas un délai (§6.5) :
      //   la case « En cours » porte son nombre ET la rangée Leboncoin est montrée — au plus 30 s ; sinon les contrôles disent ce qu'ils voient
      //   (l'état « sans compte » n'arrête pas l'attente : il passe le temps que la vente lue arrive).
      await pg.waitForFunction(() => { const c = document.querySelector('[data-vq-case="envoyer"]'); const n = c && c.getAttribute('data-colis-onglet-n');
        return !!(n != null && n !== '' && n !== '0' && document.querySelector('[data-vn-rang^="l:"]')); }, null, { timeout: 30000 }).catch(() => {});
      const V = await pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden],[inert]');
        const rangs = [...document.querySelectorAll('[data-vn-rang^="l:"]')].filter(vis).map((e) => ({ prix: e.getAttribute('data-vn-prix'), t: (e.innerText || '').replace(/\s+/g, ' ').trim() }));
        const cours = document.querySelector('[data-vq-case="envoyer"]');
        return { sansCompte: [...document.querySelectorAll('[data-colis-sans-compte]')].some(vis), cours: cours ? cours.getAttribute('data-colis-onglet-n') : null, rangs,
          brute: ((document.body.innerText || '').match(/\b(?:vq|vv|v2v|v4|vn|pil|uxr)\.[a-zA-Z.]+/) || [''])[0] };
      });
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-${cas}-ventes.png`) }); }
      J.dit(nom, 'L1 Ventes : une vente Leboncoin lue ⇒ jamais l’état « Aucune vente lue · Relier un site »', !V.sansCompte, JSON.stringify({ sansCompte: V.sansCompte }));
      J.dit(nom, 'L1 … la vente est comptée sous « En cours »', Number(V.cours) >= 1, String(V.cours));
      const r = V.rangs[0] || {};
      J.dit(nom, 'L2 sa rangée « À envoyer » porte son prix lu (70,00 €)', V.rangs.length === 1 && /70,00/.test(r.prix || ''), JSON.stringify(V.rangs));
      if (!tel) {
        // (1er janv.) Depuis le 31 déc. (v19-onglets, src/natif/ecrans/VentesBureau.jsx), « À envoyer » n'affiche plus « Date » d'office : la
        // date limite y suffit. SA date de vente reste à un toucher : on coche la colonne « Date » comme lui, et on juge SA case, pas la rangée entière.
        await pg.locator('[data-tt-ouvre="colonnes"]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
        await pg.locator('[data-tt-colonne="date"]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
        await pg.keyboard.press('Escape');
        const caseDate = pg.locator('[data-vn-rang^="l:"] [data-tt-col="date"]').filter({ visible: true }).first();
        await caseDate.waitFor({ timeout: 8000 }).catch(() => {});
        const date = (await caseDate.count()) ? (await caseDate.innerText()).replace(/\s+/g, ' ').trim() : '(colonne absente)';
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-${cas}-ventes-date.png`) });
        const mois = new Date(Date.now() - 2 * 864e5).toLocaleDateString('fr-FR', { month: 'short' });
        J.dit(nom, 'L2 … et sa date de vente (pas « — »)', date.includes(mois) && /\b\d{1,2}\s/.test(date), date);
      }
      J.dit(nom, 'L5 aucune clé de traduction brute (Ventes)', !V.brute, V.brute);

      if (cas === 'vide') {
        await B.aller(pg, 'messages', 4000);
        const M = await pg.evaluate(() => { const e = document.querySelector('[data-fils-vide]'); if (!e || !e.getClientRects().length) return null;
          const rg = document.createRange(); rg.selectNodeContents(e); const b = rg.getBoundingClientRect(); const c = (e.closest('#vrm-contenu') || document.body).getBoundingClientRect(); return { gauche: Math.round(b.left - c.left), t: e.textContent }; });
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-messages-vide.png`) });
        J.dit(nom, 'L3 Messages vide : « Aucune conversation lue » a sa marge (≥ 12 px du bord)', M && M.gauche >= 12, JSON.stringify(M));
      }
      if (cas === 'panne' || cas === 'session') {
        if (cas === 'panne') await pg.route(/id=eq\.lbc_messages/, (r) => r.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: '<html>522</html>' }));
        await B.aller(pg, 'messages', 6000);
        const P = await pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0; const pl = document.querySelector('[data-fils-pas-lus]'); const e = document.querySelector('[data-fils-lbc-nonlus]');
          return { pasLus: vis(pl) ? pl.getAttribute('data-fils-pas-lus') + ' | ' + pl.textContent : '', bloc: vis(e) ? e.textContent : '', zero: /\b0 messages? non lus?\b/.test(document.body.innerText || '') }; });
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-messages-${cas}.png`) });
        if (cas === 'panne') J.dit(nom, 'L6 compteur illisible : « Autre site : pas pu lire » (Leboncoin caché, jamais nommé), jamais un nombre inventé', /^leboncoin \| Autre site/.test(P.pasLus) && !/Leboncoin/.test(P.pasLus) && !P.bloc && !P.zero, JSON.stringify(P));
        else J.dit(nom, 'L6 le compte du compteur est NOMMÉ par sa session privée, avec SON nombre', /Compte de session · 3 messages non lus sur Leboncoin/.test(P.bloc), JSON.stringify(P));
      }
      if (cas === 'nonlus') {
        await B.aller(pg, 'messages', 4000);
        await pg.waitForSelector('[data-fils-lbc-nonlus], [data-fils-vide]', { timeout: 15000 }).catch(() => {});
        const N = await pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0; const e = document.querySelector('[data-fils-lbc-nonlus]'); const a = e && e.querySelector('a[data-fils-lbc-ouvrir]');
          return { n: vis(e) ? e.getAttribute('data-fils-lbc-nonlus') : null, t: e ? e.textContent : '', lien: a ? a.getAttribute('href') : null, vide: vis(document.querySelector('[data-fils-vide]')) || /Aucune conversation lue/.test(document.body.innerText || '') }; });
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-messages-nonlus.png`) });
        J.dit(nom, 'L6 Messages : les 2 non-lus Leboncoin connus sont dits, le compte nommé', N.n === '2' && /Boutique inventée · 2 messages non lus sur Leboncoin/.test(N.t), JSON.stringify(N));
        J.dit(nom, 'L6 … avec où les ouvrir, jamais « Aucune conversation lue »', /^https:\/\/www\.leboncoin\.fr\/messages/.test(N.lien || '') && !N.vide, JSON.stringify(N));
      }
      if (!tel) {
        await B.aller(pg, 'journee', 5000);
        const A = await pg.evaluate(() => ({ un: /(^|[^\d])1 ventes\b/.test(document.body.innerText || ''), brute: ((document.body.innerText || '').match(/\bpil\.[a-zA-Z.]+/) || [''])[0] }));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `lbc-seul-${vue}-${cas}-journee.png`) });
        J.dit(nom, 'L4 Aujourd’hui : jamais « 1 ventes »', !A.un && !A.brute, JSON.stringify(A));
      }
      J.dit(nom, 'L5 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
