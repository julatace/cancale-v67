// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES VIDES, VENTES CONNUES PAR E-MAIL » (11 déc. 2026). Capture de Julien : un compte dont la liste des ventes est
//  ancienne (relue il y a 2 jours), ses ventes du jour connues seulement par leur e-mail (`email_sale_*`). Ventes → En cours
//  disait deux fois le même vide (« Rien à envoyer », puis « Aucun colis à envoyer » + « Une vente à envoyer apparaît ici dès
//  que l'extension la lit. »), posait un bouton gris « Aucun bordereau à imprimer » (un bouton qui ne dit qu'un état, §7), et
//  les quatre cases pouvaient dire « — » alors que des ventes étaient connues.
//  Vendeur INVENTÉ (_base-volume.cjs, 2 comptes) ; aucune donnée réelle. Cas :
//    · `email` : aucune vente à envoyer dans les listes ; le compte 1 relu il y a 2 jours ; 3 e-mails de vente de ce compte
//                arrivés depuis (2 sans n°, 1 avec n°) ;
//    · `vide`  : aucune vente, aucun e-mail (le vide « vrai ») ;
//    · `lecture` : le cas `email`, mais la lecture des ventes Leboncoin ne répond jamais (TENUE) : les ventes connues se disent
//                « au moins », le site manquant nommé — jamais « — » quand des ventes sont connues, jamais un total complet.
//  Vues : 390 tactile et 1512, clair ET sombre. Il exige :
//    V1 UN seul état vide visible sous « À envoyer » (jamais « Rien à envoyer » puis « Aucun colis à envoyer ») ; sa phrase
//       visible ≤ 8 mots ;
//    V2 aucun bouton d'impression quand il n'y a rien à imprimer (ni « Aucun bordereau à imprimer », ni bouton éteint) ;
//    V3 (cas `email`) les ventes connues par e-mail comptent : la case « En cours » a un NOMBRE (jamais « — ») ≥ 3, la somme
//       des quatre cases = « Toutes », et les ventes e-mail sont montrées sous En cours ;
//    V4 aucune erreur JS, aucune clé de traduction brute ;
//    V5 (cas `lecture`) au téléphone dès 6 s, à l'ordinateur passé l'attente (22 s) : « En cours » ≥ 3 (jamais « — »), marqué « au
//       moins », « Pourquoi ? » nomme Leboncoin ; aucune case ne dit « au moins 0 » (une case à 0 reste « — »).
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');
const CAS = (process.env.CAS || 'email,vide,lecture').split(',');
const J_MS = 86400000;
const iso = (j) => new Date(Date.now() - j * J_MS).toISOString();

function base(cas) {
  const b = B.fabriquer({ comptes: 2 });
  for (const r of b.rows.filter((x) => /_orders_sold$/.test(x.id))) { r.data.payload.my_orders = []; r.data.nItems = 0; }
  // Aucune étiquette à imprimer, aucune transaction en cours : rien à envoyer, rien à imprimer.
  b.rows = b.rows.filter((r) => !/_label_|_txn_/.test(r.id));
  if (cas === 'email' || cas === 'lecture') {
    const uid = b.accounts[0].vinted_user_id;
    const sold = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
    sold.data.capturedAt = iso(2);   // la liste de ce compte : relue il y a 2 jours (« pas relue »)
    const mail = (cle, j, o) => ({ id: 'email_sale_' + cle, data: { type: 'vente', designation: 'Paire inventée ' + cle, prix: '64.00', account: b.accounts[0].login, uid, transaction: '', receivedAt: iso(j), ...o } });
    b.rows.push(mail('bancvide01', 0.2), mail('bancvide02', 0.4), mail('bancvide03', 0.6, { transaction: '29990000001' }));
    b.nEmail = 3;
  }
  return b;
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('ventes-vide-email');
  for (const vue of VUES) for (const cas of CAS) {
    const nom = `${vue} ${cas}`;
    const bb = base(cas);
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
    const tel = /tel/.test(vue);
    try {
      // La lecture Leboncoin TENUE (jamais relâchée) : le site reste « en lecture ».
      if (cas === 'lecture') await pg.route(/lbc/, () => {});
      const t0 = Date.now();
      await B.demarrer(pg, ICI, 'ventes');
      if (cas === 'lecture') {
        await pg.waitForSelector('[data-vq-case]', { timeout: 30000 }).catch(() => {});
        const attendre = (tel ? 6000 : 22000) - (Date.now() - t0); if (attendre > 0) await pg.waitForTimeout(attendre);
        const L = await pg.evaluate(() => {
          const vis = (e) => !!e && e.getClientRects().length > 0;
          const cases = [...document.querySelectorAll('[data-vq-case]')].filter(vis).map((x) => ({ c: x.getAttribute('data-vq-case'), n: x.getAttribute('data-colis-onglet-n'), am: x.getAttribute('data-vq-au-moins'), t: (x.innerText || '').replace(/\s+/g, ' ').trim() }));
          const pq = [...document.querySelectorAll('[data-vq-manque]')].filter(vis).map((x) => ({ m: x.getAttribute('data-vq-manque'), t: (x.textContent || '').replace(/\s+/g, ' ').trim() }));
          const am = [...document.querySelectorAll('[data-vq-au-moins-ligne], .vq-toutes-n')].filter(vis).map((x) => (x.textContent || '').trim());
          return { cases, pq, am, vq: window.__vrmVq || null, zero: /au moins 0\b/i.test(document.body.innerText || '') };
        });
        const cours = L.cases.find((x) => x.c === 'cours') || {};
        J.dit(nom, 'V5 un site en lecture : « En cours » dit les ventes connues (≥ 3), jamais « — »', Number(cours.n) >= 3 && !/—/.test(cours.t || ''), JSON.stringify(L.cases));
        J.dit(nom, 'V5 le nombre est dit « au moins » (marqué, et écrit)', cours.am === '1' && L.am.some((t) => /au moins/i.test(t)), JSON.stringify({ am: L.am, c: cours }));
        J.dit(nom, 'V5 « Pourquoi ? » nomme le site pas encore lu (Leboncoin)', L.pq.some((x) => /leboncoin/.test(x.m) && /Leboncoin/.test(x.t)), JSON.stringify(L.pq));
        J.dit(nom, 'V5 jamais « au moins 0 » ; une case à 0 reste « — »', !L.zero && L.cases.filter((x) => x.c !== 'cours').every((x) => x.n === '' || Number(x.n) > 0), JSON.stringify(L.cases));
        if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `ventes-vide-${vue}-${cas}.png`) }); }
        J.dit(nom, 'V4 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
        await ctx.close().catch(() => {});
        continue;
      }
      const vu = await pg.waitForSelector('[data-vq-case]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'l’écran Ventes montre les cases', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => window.__vrmVq && window.__vrmVq.toutes != null, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(3000);
      const R = await pg.evaluate(() => {
        const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && !e.closest('[hidden],[inert],.n-feuille:not(.is-ouverte)'); };
        const txt = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
        const page = document.querySelector('#vrm-contenu') || document.body;
        // Tout l'écran (pas seulement la page natif : le second vide venait de la section d'avant, posée dessous) ; hors du volet de détail.
        const vides = [...page.querySelectorAll('.n-vide, [data-colis-aucun], .vrm-colis-vide-envoi')].filter((e) => vis(e) && !e.closest('[data-vn-detail]') && !e.parentElement.closest('.n-vide, [data-colis-aucun], .vrm-colis-vide-envoi')).map((e) => {
          const p = e.querySelector('.n-vide-phrase, .vrm-colis-vide-titre') || e;
          const sous = [...e.querySelectorAll('.vrm-colis-vide-sous, .n-vide-sous')].filter(vis).map(txt);
          // Ce qui se LIT sans toucher : la phrase, et ce qui n'est pas replié sous « Pourquoi ? ».
          const lu = [txt(p), ...sous].join(' ').trim();
          return { phrase: txt(p), sous, mots: lu ? lu.split(' ').length : 0 };
        });
        const texte = txt(page);
        const imprimer = [...document.querySelectorAll('[data-colis-barre-btn="imprimer"], [data-vn-plein]')].filter(vis).map((e) => ({ t: txt(e), off: e.disabled || e.getAttribute('aria-disabled') === 'true' }));
        const cases = [...document.querySelectorAll('[data-vq-case]')].filter(vis).map((x) => ({ c: x.getAttribute('data-vq-case'), n: x.getAttribute('data-colis-onglet-n'), t: txt(x) }));
        const emailMontre = [...document.querySelectorAll('[data-vq-autre], [data-fl-tx^="email:"], [data-tx^="email:"], [data-vn-rang^="v:email"], [data-cle*="email_sale_"]')].filter(vis).length
          + [...document.querySelectorAll('[data-vq-autre]')].filter((e) => vis(e) && /Paire inventée/.test(txt(e))).length * 0;
        const inventees = (texte.match(/Paire inventée bancvide0\d/g) || []).length;
        return { vides, imprimer, cases, rienImprimer: /Aucun bordereau à imprimer/.test(texte), deuxVides: vides.some((v) => /Rien à envoyer/.test(v.phrase)) && vides.some((v) => /Aucun colis à envoyer/.test(v.phrase)), inventees, emailMontre, vq: window.__vrmVq || null,
          brute: ((document.body.innerText || '').match(/\b(?:vq|vv|v2v|v4|vn)\.[a-zA-Z.]+/) || [''])[0] };
      });
      const onglet = await pg.evaluate(() => (document.querySelector('[data-vn-onglet]') || {}).getAttribute ? document.querySelector('[data-vn-onglet]').getAttribute('data-vn-onglet') : '');
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `ventes-vide-${vue}-${cas}.png`) }); }
      // V1 — un seul vide, court (seulement quand rien n'est à envoyer, sur « À envoyer »).
      if (cas === 'vide' || (R.vides.length && onglet === 'envoyer')) {
        J.dit(nom, 'V1 UN seul état vide visible (jamais « Rien à envoyer » puis « Aucun colis à envoyer »)', R.vides.length === 1 && !R.deuxVides, JSON.stringify(R.vides));
        J.dit(nom, 'V1 la phrase visible du vide : 8 mots au plus', R.vides.every((v) => v.mots <= 8), JSON.stringify(R.vides));
      }
      // V2 — rien à imprimer : aucun bouton d'impression.
      J.dit(nom, 'V2 rien à imprimer ⇒ aucun bouton « Aucun bordereau à imprimer », aucun bouton d’impression éteint', !R.rienImprimer && R.imprimer.every((b) => !b.off), JSON.stringify(R.imprimer));
      // V3 — les ventes connues par e-mail comptent.
      const cours = R.cases.find((x) => x.c === 'cours') || {};
      const nCours = cours.n === '' || cours.n == null ? null : Number(cours.n);
      if (cas === 'email') {
        J.dit(nom, 'V3 « En cours » a un nombre (jamais « — ») et compte les 3 ventes e-mail', nCours != null && nCours >= bb.nEmail && !/—/.test(cours.t || ''), JSON.stringify(R.cases));
        const N = R.vq;
        J.dit(nom, 'V3 la somme des quatre cases = « Toutes »', !!N && N.toutes != null && N.cours + N.terminees + N.annulees + N.retours === N.toutes && N.toutes >= bb.nEmail, JSON.stringify(N));
        J.dit(nom, 'V3 les ventes e-mail sont montrées sous En cours', R.inventees >= bb.nEmail, String(R.inventees));
      } else {
        J.dit(nom, 'V3 vide : aucune case ne dit « — » une fois lu', R.cases.every((x) => !/—/.test(x.t)), JSON.stringify(R.cases));
      }
      J.dit(nom, 'V4 aucune clé de traduction brute', !R.brute, R.brute);
      J.dit(nom, 'V4 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
