// ════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES LUES DANS LES E-MAILS » (10 déc., lot ventes-email-plateformes)
//  Julien : « J'ai une vente sur Vestiaire Collective. Je n'ai pas encore chargé l'extension dessus, mais je veux déjà
//  que tu puisses lire le mail de la vente. […] Fais pareil pour Leboncoin, pareil pour eBay. »
//  Des lignes INVENTÉES à la forme rangée par le serveur (api/email-inbound.js) : une vente Vestiaire connue par e-mail
//  seulement (`vc_ventes`, sources ['email']), une vente Leboncoin et une eBay sûres (`vente_email_*`), une eBay
//  « à confirmer », une Leboncoin déjà capturée par l'extension (même n° : ne doit PAS paraître deux fois).
//   G  Ventes → À envoyer : le groupe « Reçues par e-mail » en tête, une rangée par vente (logo du site, montant ou « — »),
//      « À confirmer · hors des totaux », la phrase du geste UNE fois, la vente capturée absente du groupe ;
//   R  la vente Vestiaire dans la liste « À envoyer », « Reçue par e-mail » sur sa rangée ;
//   P  pires cas : titre très long, montant à 6 chiffres — rien ne déborde ; cibles ≥ 44 px ;
//   J  Aujourd'hui s'ouvre sans erreur (VENDU compte les sûres) ;
//   S  rien ne bouge : la place du groupe ne saute pas une fois posé (deux relevés à 1,5 s d'écart).
//   S2 2e ouverture : la 1re vente d'« À envoyer » et le groupe ne bougent pas du tout pendant le chargement (place tenue) ;
//   C  les quatre cases : chaque vente (rangée ou SÛRE par e-mail) dans UNE case et dans « Toutes », la somme = Toutes (11 déc.) ;
//   (28 déc., v18-defauts) Le vendeur est le PROPRIÉTAIRE (les quatre sites ouverts) : depuis le 22 déc., un client a Leboncoin et
//   Vestiaire « Bientôt » (la règle : api/_lib/plateformes-ouvertes.js) — ses ventes n'y sont pas des ventes montrées. CC (client) : aucune vente d'un site fermé, ni sous « À expédier » ni
//   sous « Toutes », et le nombre d'une case n'est jamais au-dessus de « Toutes » (avant : À expédier 4, Toutes 2).
//   (29 déc.) … SAUF ses ventes Leboncoin LUES par l'extension (il utilise Leboncoin) : elles restent, sous À expédier comme dans « Toutes ».
//   T  « trop d'écriture » (10 déc.) : aucun texte visible de plus de 12 mots (groupe, guide iCloud et Gmail), la phrase sous le groupe ≤ 8 mots.
//  390 px tactile et 1512 px, sombre et clair (`THEMES`, `LARGEURS`), captures dans `SHOTS`. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(26000 + Math.floor(Math.random() * 500));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; if (!bon || process.env.BAVARD) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom, plein = false) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: plein }).catch(() => {}); };
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const eur = (v) => ({ valeur: v, devise: 'EUR' });
const limite = (j) => new Date(now + j * 86400000).toISOString();

const ART = '74200001';
const venteVc = { productId: ART, ref: '', etat: '', date: iso(0.05), montant: { valeur: 120, devise: 'EUR', cle: 'vousGagnez' }, limite: limite(6), suivi: '', transporteur: '',
  titre: 'Longchamp Sac Le Pliage noir', photo: '', etiquette: null, aExpedier: true, sources: ['email'], premiereVue: iso(0.05), compte: '', emailLe: iso(0.05) };
const ve = (o) => ({ id: `vente_email_${o.site}_${o.cle}`, data: { site: o.site, commande: o.commande || '', annonce: o.annonce || '', titre: o.titre || '', limite: o.limite || '',
  montant: o.montant || { net: null, prix: null, total: null }, issue: o.issue || 'sure', evenements: { vente: iso(o.j || 0.1) }, messages: ['<banc@vep>'], premierAt: iso(o.j || 0.1), vente: true, venduLe: iso(o.j || 0.1) } });
const LIGNES = (pire) => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vrm_ventes_montrees: { _anim: now - 86400000, ['vestiaire:' + ART]: now - 3600000 } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } },
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), items: {}, liens: {} } },
  { id: 'vc_ventes', data: { forme: 2, ventes: { [ART]: venteVc }, lectures: {} } },
  { id: 'lbc_accounts', data: { accounts: { lbcA: { id: 'lbcA', name: 'Ma boutique', sessionAt: iso(1) } } } },
  { id: 'lbc_listings', data: { items: {} } },
  // Une vente Leboncoin DÉJÀ capturée par l'extension (n° 2600999999) : son e-mail ne doit jamais la doubler.
  { id: 'lbc_ventes', data: { ventes: { '2600999999': { txId: '2600999999', itemId: '2780000001', isSeller: true, title: 'Asics Gel-1130 argent T42', price: 7000, dateVente: iso(0.3), stepStatus: 'validation', at: iso(0.2) } } } },
  ve({ site: 'leboncoin', cle: 'c2600123456', commande: '2600123456', annonce: '2789012345', titre: pire ? 'New Balance 550 blanche et verte édition limitée collaboration très longue taille 41 boîte d’origine' : 'New Balance 550 blanche 41', montant: { net: null, prix: eur(pire ? 123456 : 65), total: null }, limite: limite(4), j: 0.2 }),
  ve({ site: 'leboncoin', cle: 'c2600999999', commande: '2600999999', titre: 'Asics Gel-1130 argent T42', montant: { net: null, prix: eur(70), total: null }, j: 0.3 }),
  ve({ site: 'ebay', cle: 'c12_34567_89012', commande: '12-34567-89012', annonce: '254433221100', titre: 'Nike Air Max 90 blanche 42', montant: { net: null, prix: eur(89), total: null }, limite: limite(3), j: 0.15 }),
  // (28 déc., mail-ebay) « à confirmer » : un titre lu, aucun montant ⇒ « — ». Une ligne SANS titre, SANS montant, SANS commande est
  // désormais « à vérifier » (ci-dessous) : la fixture d'avant (titre vide) porte un titre pour garder la règle « à confirmer » jugée.
  ve({ site: 'ebay', cle: 'mabc123', titre: 'Adidas Samba noire 42', issue: 'probable', montant: { net: null, prix: null, total: null }, j: 0.4 }),
  // (28 déc., mail-ebay — Julien : « Erreur ») la forme mesurée du conseil « pas encore vendu » rangé « sûr » : `_a{objet}`, ni titre,
  // ni montant, ni commande ⇒ « à vérifier » avec son SUJET, jamais à expédier ni comptée.
  { id: 'vente_email_ebay_a254400000001', data: { site: 'ebay', commande: '', annonce: '254400000001', titre: '', limite: '', montant: { net: null, prix: null, total: null }, issue: 'sure',
    evenements: { vente: iso(0.2) }, messages: ['<banc-verif@vep>'], premierAt: iso(0.2), vente: true, venduLe: iso(0.2), sujet: 'Cet objet n’a pas encore été vendu ? Voici quelques idées' } },
  // Même montant (70 €) et même jour que la vente Leboncoin captée, AUCUNE identité commune : « peut-être déjà dans tes ventes ».
  ve({ site: 'leboncoin', cle: 'c2600777777', commande: '2600777777', titre: 'Asics Gel-1130 argent', montant: { net: null, prix: eur(70), total: null }, j: 0.3 }),
  // Le premier e-mail eBay noté par le serveur ; Vestiaire et Leboncoin : aucun.
  { id: 'email_sites_vus', data: { ebay: { premier: iso(9) } } },
];

// « Trop d'écriture, ça marche pas » (10 déc.) : un texte visible de plus de 12 mots (hors feuille « ? ») est ROUGE. Les mots sont
// comptés par élément porteur de texte (les flèches, puces et signes seuls ne sont pas des mots). Le titre d'une annonce est SA donnée
// (écrite par le vendeur, tronquée sur une ligne), pas un texte de VRM : il n'entre pas dans le compte.
const MESURE = `
  var mots = function (t) { return String(t || '').split(/\\s+/).filter(function (w) { return /[\\p{L}\\p{N}]/u.test(w); }).length; };
  var textesLongs = function (racine) {
    if (!racine) return [];
    var out = [], vus = new Set(), it = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), n;
    while ((n = it.nextNode())) { var e = n.parentElement; if (!e || vus.has(e) || !e.getClientRects().length || e.closest('[data-aide-feuille]') || e.closest('[data-vem-ligne] .n-v3-ligne-titre')) continue; vus.add(e);
      var t = [].filter.call(e.childNodes, function (c) { return c.nodeType === 3; }).map(function (c) { return c.textContent; }).join(' ').replace(/\\s+/g, ' ').trim();
      if (mots(t) > 12) out.push(t.slice(0, 120)); }
    return out;
  };`;
const etat = (pg) => pg.evaluate(`(() => { ${MESURE} return (${(() => {
  const g = document.querySelector('[data-ventes-email-sites]');
  const vis = (e) => !!e && e.getClientRects().length > 0;
  const lignes = g ? [...g.querySelectorAll('[data-vem-ligne]')] : [];
  const r = g ? g.getBoundingClientRect() : null;
  return {
    n: g ? Number(g.getAttribute('data-ventes-email-sites')) : 0, visible: vis(g),
    lignes: lignes.map((l) => ({ site: l.getAttribute('data-vem-ligne'), issue: l.getAttribute('data-vem-issue'), texte: l.innerText.replace(/\s+/g, ' ').slice(0, 160), logo: !!l.querySelector('.n-logo-site'),
      h: Math.round((l.querySelector('button, .n-v3-ligne-corps') || l).getBoundingClientRect().height), droite: Math.round(l.getBoundingClientRect().right) })),
    geste: (g && g.querySelector('[data-vem-geste]') || {}).innerText || '',
    gesteFois: g ? g.querySelectorAll('[data-vem-geste]').length : 0,
    gesteMots: mots(g && g.querySelector('[data-vem-geste]') && g.querySelector('[data-vem-geste]').innerText),
    longs: textesLongs(g),
    vcRang: (() => { const x = document.querySelector('[data-vn-par-email]'); return x && vis(x) ? x.innerText : ''; })(),
    top: r ? Math.round(r.top + scrollY) : null,
    deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    largeur: innerWidth,
  };
}).toString()})(); })()`);

async function un(nav, { W, theme, pire }) {
  const T = `[${W}px ${theme}${pire ? ' pire' : ''}]`, nom = (x) => `${W}-${theme}-${x}${pire ? '-pire' : ''}`;
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(pire), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'ventes', proprio: true });
  const pg = o.pg;
  const vu = await pg.waitForSelector('[data-ventes-email-sites]', { timeout: 25000 }).then(() => true).catch(() => false);
  dit(vu, `G ${T} · le groupe « Reçues par e-mail » paraît dans Ventes`, await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)));
  if (vu) {
    await pg.waitForTimeout(1200);
    const a = await etat(pg);
    await pg.waitForTimeout(1500);
    const b = await etat(pg);
    dit(a.n === 5 && a.lignes.length === 5, `G ${T} · cinq rangées : Leboncoin, eBay sûres, une eBay à confirmer, une Leboncoin « peut-être déjà », un e-mail eBay à vérifier — la Leboncoin capturée n'y est pas`, JSON.stringify(a.lignes.map((x) => [x.site, x.issue, x.texte])));
    dit(a.lignes.some((x) => x.issue === 'probable' && /en double/i.test(x.texte) && /hors totaux/.test(x.texte)), `D ${T} · même montant, même jour qu'une vente captée : « En double ? · hors totaux »`, JSON.stringify(a.lignes.map((x) => x.texte)));
    dit(a.lignes.every((x) => x.logo), `G ${T} · chaque rangée porte le logo de SON site`);
    dit(a.lignes.some((x) => x.issue === 'probable' && /confirmer|confirm/i.test(x.texte) && /—/.test(x.texte)), `G ${T} · « à confirmer · hors des totaux », montant pas lu ⇒ « — »`, JSON.stringify(a.lignes));
    // (28 déc., mail-ebay) la ligne vide : « à vérifier », le SUJET de son e-mail à la place du titre, aucun montant, jamais « Vente eBay ».
    dit(a.lignes.some((x) => x.issue === 'a-verifier' && /pas encore été vendu/.test(x.texte) && /vérifier|check|revisar|verificare|prüfen/i.test(x.texte) && !/Vente eBay|—/.test(x.texte)), `I ${T} · le conseil eBay « pas encore vendu » : « à vérifier » avec son sujet, sans montant`, JSON.stringify(a.lignes.map((x) => [x.issue, x.texte])));
    dit(a.gesteFois === 1 && /Leboncoin/.test(a.geste) && /eBay/.test(a.geste) && a.gesteMots <= 8, `G ${T} · la phrase du geste, une fois, nomme les sites, 8 mots au plus`, `${a.geste} (${a.gesteMots} mots)`);
    dit(!a.longs.length, `T ${T} · aucun texte de plus de 12 mots dans le groupe`, JSON.stringify(a.longs));
    dit(a.lignes.every((x) => x.h >= 44), `P ${T} · cibles ≥ 44 px`, JSON.stringify(a.lignes.map((x) => x.h)));
    dit(!a.deborde && a.lignes.every((x) => x.droite <= a.largeur + 1), `P ${T} · rien ne déborde`, JSON.stringify({ d: a.deborde, l: a.lignes.map((x) => x.droite) }));
    dit(a.top === b.top, `S ${T} · le groupe ne bouge plus une fois posé`, JSON.stringify([a.top, b.top]));
    if (W < 800) dit(/e-mail/i.test(a.vcRang) && /\d/.test(a.vcRang), `R ${T} · la vente Vestiaire dans À envoyer : sa date limite et « Reçue par e-mail » sur sa rangée`, a.vcRang);
    if (W >= 800) { const st = await pg.evaluate(() => [...document.querySelectorAll('[data-tt-col="statut"]')].map((x) => x.innerText.trim())); dit(st.some((x) => /e-mail/i.test(x)), `R ${T} · tableau : Statut « Reçue par e-mail » pour la vente Vestiaire`, JSON.stringify(st)); }
    // C (11 déc., coordinateur : « un total ne peut pas être plus petit qu'une de ses cases ») chaque vente dans UNE case et dans
    // « Toutes » : les 2 ventes captées/rangées (Vestiaire, Leboncoin) + les 2 SÛRES reçues par e-mail (Leboncoin, eBay) = 4 ;
    // les « à confirmer » / « en double ? » hors totaux. La vente Leboncoin capturée (à envoyer) n'est pas recomptée parmi les « autres ».
    // (28 déc., bancs v18) Le nombre lu une fois l'écran POSÉ (la même valeur 1,5 s de suite, 20 s au plus) : le premier publié peut précéder
    // l'arrivée des e-mails. Depuis le 27 déc. (1eddde81ed, onglets de l'extension) les cases sont À expédier · En route · Terminées · Litiges ·
    // Retours · Annulées : « En cours » = À expédier + En route, la somme des six = Toutes.
    const C = await pg.waitForFunction(() => { const v = window.__vrmVq; if (!(v && v.toutes != null && v.coursMontre != null)) return null; const k = JSON.stringify(v); const w = window.__bancVq || (window.__bancVq = { k: '', t: 0 }); if (w.k !== k) { w.k = k; w.t = Date.now(); return null; } return Date.now() - w.t >= 1500 ? v : null; }, null, { timeout: 20000, polling: 250 }).then((h) => h.jsonValue()).catch(() => null);
    // Le nombre ÉCRIT sur la case (pas seulement l'attribut) : attendu jusqu'à 10 s, comme l'écran le montre à Julien.
    const tuileCours = await pg.waitForFunction(() => { const x = document.querySelector('[data-vq-case="envoyer"]'); return x && /\d/.test(x.innerText) ? x.innerText.replace(/\s+/g, ' ') : null; }, null, { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => '');
    const casesN = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-vq-case]')].map((x) => [x.getAttribute('data-vq-case'), Number(x.getAttribute('data-colis-onglet-n'))])));
    if (!('cours' in casesN) && 'envoyer' in casesN) casesN.cours = (Number.isFinite(casesN.envoyer) ? casesN.envoyer : NaN) + (Number.isFinite(casesN.route) ? casesN.route : NaN);
    const sommeC = ('envoyer' in casesN ? ['envoyer', 'route', 'terminees', 'litiges', 'retours', 'annulees'] : ['cours', 'terminees', 'annulees', 'retours']).reduce((t, k) => t + (Number.isFinite(casesN[k]) ? casesN[k] : NaN), 0);
    dit(!!C && C.toutes === 4 && casesN.cours === 4 && /\b4\b/.test(tuileCours) && sommeC === C.toutes && C.autres === 0, `C ${T} · Toutes = 4 (2 rangées + 2 sûres par e-mail), En cours = 4, somme des cases = Toutes, aucune vente comptée deux fois`, JSON.stringify({ vq: C, cases: casesN, tuile: tuileCours }));
    if (pire) dit(a.lignes.some((x) => /123\s?456/.test(x.texte)), `P ${T} · montant à 6 chiffres écrit entier`, JSON.stringify(a.lignes.map((x) => x.texte)));
    await capture(pg, nom('ventes'));
    if (W < 800) await capture(pg, nom('ventes-page'), true);
    // S2 « rien ne bouge au chargement » : à la DEUXIÈME ouverture (le même appareil), la première vente d'« À envoyer » et le
    // groupe ne bougent plus une fois posés — la place du groupe (arrivé ~1,5 s après la liste, morceau chargé à la demande) est
    // tenue dès la première image. Relevé à chaque image depuis le tout début du chargement, jusqu'à 9 s après l'arrivée de la liste.
    if (!pire) {
      await pg.addInitScript(() => {
        const rel = window.__vemReleves = [];
        const t0 = performance.now();
        const tic = () => {
          const doc = (e) => (e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top + scrollY) : null);
          // (28 déc., v18-defauts) Ce que la personne VOIT : jamais une rangée de l'écran vrai encore caché derrière la copie ou le
          // squelette (`.vrm-attente-cache`, invisible, sans hauteur) — sa place y suivait la lecture en cours (ligne d'état de 10 px au
          // téléphone ; 76 px plus haut à l'ordinateur, où l'attente est statique — refonte-ventes.css), sans que rien ne bouge à l'écran.
          const vue = (q) => [...document.querySelectorAll(q)].find((x) => !x.closest('.vrm-attente-cache')) || null;
          const r = vue('[data-vn-rang]');
          const gq = vue('[data-ventes-email-sites]'); rel.push({ t: Math.round(performance.now() - t0), rang: doc(r), groupe: doc(gq), hg: gq ? Math.round(gq.getBoundingClientRect().height) : null, txt: gq ? [...gq.querySelectorAll('[data-vem-ligne]')].map((x) => x.getAttribute('data-vem-ligne') + ':' + x.getAttribute('data-vem-issue')).join(',') : '' });
          if (r && window.__vemVu == null) window.__vemVu = performance.now();
          const fin = window.__vemVu != null ? window.__vemVu + 9000 : t0 + 30000;
          if (performance.now() < fin) requestAnimationFrame(tic); else window.__vemFini = true;
        };
        requestAnimationFrame(tic);
      });
      await pg.reload();
      await pg.waitForFunction(() => window.__vemFini === true, null, { timeout: 45000 }).catch(() => {});
      const rel = await pg.evaluate(() => window.__vemReleves || []);
      const sauts = (k) => { const v = rel.filter((x) => x[k] != null); const out = []; for (let i = 1; i < v.length; i++) if (Math.abs(v[i][k] - v[i - 1][k]) > 1) out.push(`${v[i - 1][k]}→${v[i][k]} à ${v[i].t} ms`); return { vu: v.length, out }; };
      const r = sauts('rang'), gg = sauts('groupe'); const hg = sauts('hg');
      dit(r.vu > 0 && !r.out.length && !gg.out.length && !hg.out.length, `S2 ${T} · 2e ouverture : la 1re vente d'À envoyer et le groupe ne bougent pas pendant le chargement`, JSON.stringify({ rang: r, groupe: gg, hauteur: hg, rangees: [...new Set(rel.map((x) => x.txt).filter(Boolean))] }));
    }
  }
  dit(!o.journal.erreurs.length, `${T} · Ventes : aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  if (pire) return;
  // Aujourd'hui (VENDU compte les ventes sûres reçues par e-mail).
  const j = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(false), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'journee', proprio: true });
  await j.pg.waitForTimeout(9000);
  await capture(j.pg, nom('aujourdhui'));
  dit(!j.journal.erreurs.length, `J ${T} · Aujourd'hui : aucune erreur JS`, j.journal.erreurs.join(' ¦ '));
  await j.ctx.close();
  // Le guide « Recevoir tes ventes par e-mail » (Paramètres).
  const p = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(false), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'settings' });
  // Au téléphone, Paramètres montre des tuiles : la ligne se trouve par la recherche des réglages (comme le banc adresse-reception).
  if (!(await p.pg.locator('[data-reglage-ventes-email]').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false))) await p.pg.locator('input[placeholder^="Chercher"]').first().fill('ventes par e-mail').catch(() => {});
  const ligneG = await p.pg.locator('[data-reglage-ventes-email]').first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  dit(ligneG, `GV ${T} · Paramètres : la rangée « Recevoir tes ventes par e-mail »`);
  if (ligneG) {
    await p.pg.locator('[data-reglage-ventes-email]').first().click().catch(() => {});
    const g = await p.pg.waitForSelector('[data-guide-ventes-email] [data-gve-site="vestiaire"][data-gve-recu="non"]', { timeout: 15000 }).then(() => true).catch(() => false);
    await p.pg.waitForTimeout(800);
    const e = await p.pg.evaluate(`(() => { ${MESURE} return (${(() => ({ longs: textesLongs(document.querySelector('[data-guide-ventes-email]')), sites: [...document.querySelectorAll('[data-gve-site]')].map((x) => [x.getAttribute('data-gve-site'), x.getAttribute('data-gve-recu'), x.innerText.replace(/\s+/g, ' ')]), etapes: document.querySelectorAll('[data-gve-etape]').length, deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 })).toString()})(); })()`);
    dit(g && e.sites.length === 3 && e.sites.find((x) => x[0] === 'ebay')[1] === 'oui' && /1er e-mail reçu le/.test(e.sites.find((x) => x[0] === 'ebay')[2]) && /Aucun e-mail reçu pour/.test(e.sites.find((x) => x[0] === 'vestiaire')[2]), `GV ${T} · l'état : eBay « 1er e-mail reçu le … ✓ », Vestiaire « aucun e-mail reçu pour l'instant »`, JSON.stringify(e.sites));
    dit(e.etapes === 3 && !e.deborde, `GV ${T} · trois gestes iCloud, rien ne déborde`, JSON.stringify(e));
    dit(!e.longs.length, `T ${T} · le guide : aucun texte de plus de 12 mots`, JSON.stringify(e.longs));
    await capture(p.pg, nom('guide'));
    await p.pg.locator('[data-guide-ventes-email] button:has-text("Gmail"), [data-guide-ventes-email] [role="radio"]:has-text("Gmail")').first().click().catch(() => {});
    await p.pg.waitForTimeout(500);
    const gm = await p.pg.evaluate(`(() => { ${MESURE} return { n: document.querySelectorAll('[data-gve-etapes="gmail"] [data-gve-etape]').length, longs: textesLongs(document.querySelector('[data-guide-ventes-email]')) }; })()`);
    dit(gm.n === 3 && !gm.longs.length, `GV ${T} · Gmail : trois gestes, aucun texte de plus de 12 mots`, JSON.stringify(gm));
    await capture(p.pg, nom('guide-gmail'));
  }
  dit(!p.journal.erreurs.length, `GV ${T} · aucune erreur JS`, p.journal.erreurs.join(' ¦ '));
  await p.ctx.close();
}

// CC (28 déc.) Un CLIENT (Leboncoin et Vestiaire « Bientôt ») avec ces mêmes lignes : Ventes ne montre que ses sites ouverts.
async function client(nav, { W, theme }) {
  const T = `[${W}px ${theme} client]`;
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base: { lignes: LIGNES(false), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'ventes' });
  const pg = o.pg;
  const V = await pg.waitForFunction(() => { const v = window.__vrmVq; const c = document.querySelector('[data-vq-case="envoyer"]'); if (!(v && v.toutes != null && c && c.getAttribute('data-colis-onglet-n') !== '')) return null; const k = JSON.stringify(v) + c.getAttribute('data-colis-onglet-n'); const w = window.__bancCc || (window.__bancCc = { k: '', t: 0 }); if (w.k !== k) { w.k = k; w.t = Date.now(); return null; } return Date.now() - w.t >= 2500 ? v : null; }, null, { timeout: 30000, polling: 250 }).then((h) => h.jsonValue()).catch(() => null);
  const e = await pg.evaluate(() => ({ cases: Object.fromEntries([...document.querySelectorAll('[data-vq-case]')].map((x) => [x.getAttribute('data-vq-case'), Number(x.getAttribute('data-colis-onglet-n'))])),
    rangs: [...document.querySelectorAll('[data-vn-rang]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-vn-rang')),
    groupeSites: (() => { const g = document.querySelector('[data-ventes-email-sites]'); return g && g.getClientRects().length ? [...g.querySelectorAll('[data-vem-ligne]')].map((x) => x.getAttribute('data-vem-ligne')) : []; })() }));
  // Les sites fermés à un client : LA règle (api/_lib/plateformes-ouvertes.js), jamais une liste recopiée (eBay est ouvert à tous depuis le 24 déc.).
  const PO = await import(path.join(__dirname, '..', '..', 'api', '_lib', 'plateformes-ouvertes.js'));
  const bientot = PO.plateformesBientot({ proprietaire: false });
  const PREF = { leboncoin: 'l', vestiaire: 'vc', ebay: 'e' };
  // (29 déc., coutures-sites-bientot — consigne : « aucune tuile, aucun lien, aucun nombre d'un site fermé pour un client ; le propriétaire qui
  // utilise Leboncoin garde ses vraies ventes ») Un site fermé à CE compte n'a AUCUNE vente ici, captée par l'extension ou connue par e-mail :
  // la coque ne passe plus ses ventes (`lbcOuvertCoque`, src/App.jsx). Le propriétaire les garde toutes (les quatre sites ouverts : la passe
  // principale de ce banc). Avant (29 déc. matin), la vente Leboncoin captée restait sous « À expédier » d'un client.
  const ligneLbc = LIGNES(false).find((r) => r.id === 'lbc_ventes');
  const captesLbc = new Set(Object.keys((ligneLbc && ligneLbc.data && ligneLbc.data.ventes) || {}).map((t) => 'l:' + t));
  const fermes = e.rangs.filter((k) => bientot.some((s) => String(k).startsWith(PREF[s] + ':')));
  const groupeFerme = e.groupeSites.filter((s) => bientot.includes(s));
  dit(!!V && Number.isFinite(e.cases.envoyer) && Object.entries(e.cases).every(([, n]) => !Number.isFinite(n) || n <= V.toutes), `CC ${T} · aucune case au-dessus de « Toutes »`, JSON.stringify({ toutes: V && V.toutes, cases: e.cases }));
  dit(bientot.length > 0 && !fermes.length && !groupeFerme.length, `CC ${T} · aucune vente d'un site fermé (« Bientôt » : ${bientot.join(', ')}) sous À expédier ni dans « Reçues par e-mail »`, JSON.stringify({ bientot, fermes, groupe: e.groupeSites }));
  dit(!bientot.includes('leboncoin') || (captesLbc.size > 0 && ![...captesLbc].some((k) => e.rangs.includes(k))), `CC ${T} · la vente Leboncoin LUE par l'extension n'est pas sous À expédier d'un client (Leboncoin « Bientôt »)`, JSON.stringify({ captes: [...captesLbc], rangs: e.rangs }));
  dit(!o.journal.erreurs.length, `CC ${T} · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  if (SHOTS) await capture(pg, `${W}-${theme}-client`);
  await o.ctx.close();
}

module.exports = { LIGNES };
if (require.main === module) (async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await un(nav, { W, theme, pire: false }); } catch (e) { dit(false, `[${W}px ${theme}] le banc a planté`, e && e.stack); }
  }
  try { await un(nav, { W: LARGEURS[0], theme: THEMES[0], pire: true }); } catch (e) { dit(false, 'pire cas : le banc a planté', e && e.stack); }
  for (const W of LARGEURS) { try { await client(nav, { W, theme: THEMES[0] }); } catch (e) { dit(false, `[${W}px client] le banc a planté`, e && e.stack); } }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`ventes-email-sites : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
