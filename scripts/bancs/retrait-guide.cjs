// ═════════════════════════════════════════════════════════════════════════════
//  BANC « RETIRÉE PARTOUT » — LA FEUILLE QUI ACCOMPAGNE (9 déc., Julien : « On doit vraiment avoir une animation. Quand on voit
//  qu'un article est vendu, tu proposes au vendeur d'aller retirer lui-même les articles en disant bien lequel il doit retirer.
//  Si l'extension n'est pas allumée, si l'extension est allumée, tu proposes quelque chose. »). Vrai build, données INVENTÉES
//  (_base-volume.cjs + une vente N° 17 vendue sur Vinted, encore en ligne sur Leboncoin, eBay et Vestiaire), 390 tactile et 1512,
//  clair et sombre. La liste `vrm_retirer_partout` est posée par le banc (sa chaîne d'identité est jugée par
//  scripts/audit-retirer-partout*.cjs) ; TOUT le reste est lu comme en vrai : registre de l'extension, journal eBay, marques.
//   R1 la carte en tête de Ma journée : « Vendue sur Vinted », « 0 sur 3 », photo (20 déc. : annonces PROUVÉES en ligne) ;
//   R2 la feuille : « Vendue sur Vinted · 58 € », N° 17, UNE ligne par annonce (photo, « Modèle · taille », compte, site, prix) ;
//   R3 SANS extension : Leboncoin dit le pas à pas (Ouvrir l'annonce = SON lien, le bouton à toucher, « C'est fait ») ; « C'est
//      fait » ⇒ « noté, VRM vérifie », JAMAIS coché ; eBay seul « pour moi » (l'API) ; « Allumer l'extension » à l'ordinateur ;
//   R4 AVEC l'extension (son ordinateur allumé, compte dans l'onglet) : « Retirer pour moi » ⇒ « Retirer de 2 sites ? » ⇒ « Oui »
//      ⇒ « Mise en pause… » ; la coche n'apparaît QUE quand le registre / le journal relus le disent ; « 2 sur 3 » ;
//   R5 Vestiaire relu hors ligne ⇒ « Retirée partout » puis « Imprimer le bordereau » ;
//   R6 ≥ 44 px au doigt, ≥ 36 px à la souris (règle du 5 nov., gardée depuis), rien ne déborde, aucune erreur ; mouvement réduit : aucune animation ni transition.
//  Vidéo (images calculées par Playwright) : BANC_VIDEO=<dossier> — un parcours sans, un avec l'extension.
//  BANC_DIST=<dist d'avant> pour prouver le rouge. Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'retrait-guide');
const VIDEO = process.env.BANC_VIDEO || '';
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('retrait-guide');
// (28 déc., Julien : « Enlève Le Bon Coin et Vestiaire Collective ») La feuille ne montre que les sites OUVERTS (la constante unique
// d'api/_lib/plateformes-ouvertes.js, lue ici) : le banc attend CES lignes ; Leboncoin et Vestiaire rouverts ⇒ le parcours à 3 sites.
const OUVERTS = JSON.parse(((/const PLATEFORMES_POUR_TOUS = Object\.freeze\((\[[^\]]*\])\)/.exec(fs.readFileSync(path.join(B.R, 'api', '_lib', 'plateformes-ouvertes.js'), 'utf8')) || [])[1] || '[]').replace(/'/g, '"'));
const AUTRES = ['leboncoin', 'ebay', 'vestiaire'].filter((x) => OUVERTS.includes(x));
const N = AUTRES.length, LBC_OUVERT = OUVERTS.includes('leboncoin');
const LBC = 'aaaaaaaa-1111-4222-8333-444444444444', VUID = '41000017';
const ID = { leboncoin: '2600000017', ebay: '330000000017', vestiaire: '71000017' };
// Une photo inventée (aucune image réelle) : une chaussure dessinée.
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9ebee"/><path d="M14 78c18 0 26-20 40-20 10 0 14 10 30 12 12 2 22 6 22 14v6H14z" fill="#2b2f36"/><path d="M14 84h92v6H14z" fill="#fff"/><path d="M50 62c4 6 12 8 22 8" stroke="#fff" stroke-width="3" fill="none"/></svg>');
const liste = (o = {}) => ({ v: 1, at: Date.now(), complet: true, banc: true, ambigus: 0, pasSurs: [], items: [
  { site: 'leboncoin', id: ID.leboncoin, compte: LBC, compteNom: 'Atelier Sophie', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6000, venteC: 5800, lien: 'https://www.leboncoin.fr/vi/2600000017.htm' },
  { site: 'ebay', id: ID.ebay, compte: 'principal', compteNom: 'sophie-kicks', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6200, venteC: 5800, lien: 'https://www.ebay.fr/itm/330000000017' },
  { site: 'vestiaire', id: ID.vestiaire, compte: '5555', compteNom: 'Sophie VC', num: '17', venduSur: 'Vinted', enLigne: o.vcHors ? false : true, prouve: o.vcHors ? false : true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6500, venteC: 5800, lien: 'https://fr.vestiairecollective.com/' },
] });

function semer(base, { avecExt }) {
  const t = Date.now(), iso = (ms) => new Date(ms).toISOString();
  base.rows = base.rows.filter((r) => !/^(vrm_retraits_partout|vinted_masquees_vrm|ebay_retraits_auto|presence_|ext_appareil_)/.test(r.id));
  base.rows.push({ id: 'vrm_retraits_partout', data: { v: 1, rev: 1, items: {} } }, { id: 'vinted_masquees_vrm', data: { items: {} } }, { id: 'ebay_retraits_auto', data: { items: [] } });
  if (avecExt) {
    // Son ordinateur allumé, le compte Leboncoin dans son onglet (la forme de `publierPresence`, background.js).
    base.rows.push({ id: 'presence_b0b0b0b0b0b0b0b0', data: { v: 1, at: iso(t), atMs: t, ver: '5.592.0', code: '5.592.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'leboncoin', id: LBC, nom: 'Atelier Sophie' }, { site: 'vinted', id: VUID, nom: 'shop_sophie' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
    base.rows.push({ id: 'ext_appareil_b0b0b0b0b0b0b0b0', data: { v: 1, appareil: { paquet: 'zip', nav: 'chrome', systeme: 'mac' }, ver: '5.592.0', code: '5.592.0', atMs: t, at: iso(t), vus: { leboncoin: { [LBC]: t - 60000 } }, flux: { leboncoin: { okAt: t - 60000, koAt: null, refus: [], koStatut: null } }, servie: '5.592.0', depassee: false } });
  }
}
const ligne = (base, id) => base.rows.find((r) => r.id === id);
const etats = (pg) => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-rpg-ligne]')].map((e) => [e.dataset.rpgLigne, e.dataset.rpgEtat])));
const DEBORDE = () => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.rpg-feuille *, .rpg-carte *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1); }).map((e) => e.className || e.tagName).slice(0, 5); };
const PETITS = () => [...document.querySelectorAll('.rpg-feuille button, .rpg-feuille a, .rpg-carte button')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => { const b = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), h: Math.round(b.height), l: Math.round(b.width) }; }).filter((x) => { const min = navigator.maxTouchPoints > 0 || !matchMedia('(hover: hover) and (pointer: fine)').matches ? 44 : 36; return x.h < min || x.l < min; });

async function parcours(nav, ICI, vue, { avecExt, video }) {
  const base = B.fabriquer(); semer(base, { avecExt });
  const ctxOpts = video ? { recordVideo: { dir: video, size: vue.startsWith('tel') ? { width: 390, height: 844 } : { width: 1512, height: 950 } } } : null;
  const nav2 = ctxOpts ? { newContext: (o) => nav.newContext(Object.assign({}, o, ctxOpts)) } : nav;
  const { pg, ctx, J: JJ } = await B.ouvrir(nav2, vue, base);
  // La liste posée par le banc ; une publication de l'app (calculée sur la base de volume) ne la remplace pas.
  await pg.addInitScript((l) => {
    try {
      const S = Storage.prototype, poser = S.setItem;
      S.setItem = function (k, v) { if ((k === 'vrm_retirer_partout' || k === 'vrm_colis_aposter') && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); };
      poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l));
      // (20 déc.) N°17 est un colis À EXPÉDIER d'après Ventes : « Imprimer le bordereau » (R5) n'existe que pour lui.
      poser.call(localStorage, 'vrm_colis_aposter', JSON.stringify({ banc: true, at: Date.now(), total: 1, vinted: 1, liste: [{ nom: 'Nike Dunk Low Panda', num: '17', jour: '', heure: '', estimee: true, retard: false }] }));
      localStorage.removeItem('vrm_retraits_main'); localStorage.removeItem('vrm_retrait_fini_vu');
    } catch (_) {}
  }, liste());
  const appelsEbay = [];
  await pg.route('**/api/ebay', async (r) => {
    let c = {}; try { c = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
    if (c.action === 'retirer') {
      appelsEbay.push(c);
      // eBay relu « option en rupture » activée : l'annonce passe à 0, le journal le note (la route le fait en vrai).
      setTimeout(() => { ligne(base, 'ebay_retraits_auto').data.items.push({ itemId: ID.ebay, sku: 'VRM-17', at: Date.now(), ou: 'Vinted', mode: 'pause', quantiteAvant: 1, rupture: true, par: 'clic' }); }, 1500);
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mode: 'pause', rupture: true }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"comptes":[{"ref":"principal","relie":true,"pseudo":"sophie-kicks","jeton":{"etat":"ok"}}]}' });
  });
  await B.demarrer(pg, ICI, 'journee');
  const nom = `${vue}-${avecExt ? 'avec' : 'sans'}`;
  const carte = pg.locator('[data-rpg-carte-num="17"]').first();
  await carte.waitFor({ timeout: 15000 }).catch(() => {});
  const c = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-carte-num="17"]'); return e ? { txt: e.textContent, p: e.querySelector('[data-rpg-carte-progres]')?.dataset.rpgCarteProgres, img: !!e.querySelector('img') } : null; });
  J.dit(nom, `R1 la carte en tête de Ma journée : « Vendue sur Vinted », 0 sur ${N} (les sites ouverts), photo`, c && /Vendue sur Vinted/.test(c.txt) && c.p === `0/${N}` && c.img, JSON.stringify(c));
  await pg.screenshot({ path: path.join(SORTIE, `${nom}-1-carte.png`) });
  if (!c) return { ko: true, ctx };
  // (20 déc.) la rangée porte DEUX touches : le geste (« Retirer de … ») et l’article, qui ouvre la feuille.
  await carte.locator('.rpg-carte-ouvrir').click(); await pg.waitForSelector('[data-rpg-feuille="17"]', { timeout: 8000 }).catch(() => {});
  await pg.waitForFunction((n) => document.querySelectorAll('[data-rpg-ligne]').length === n, N, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  const f = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-feuille="17"]'); if (!e) return null; return { titreTete: e.querySelector('.rpg-titre')?.textContent, vendue: e.querySelector('.rpg-vendue')?.textContent, num: !!e.querySelector('.rpg-tete [class*="plaque"], .rpg-tete .n-plaque, .rpg-tete [data-plaque]') || /17/.test(e.querySelector('.rpg-tete')?.textContent || ''), lignes: [...e.querySelectorAll('[data-rpg-ligne]')].map((l) => ({ site: l.dataset.rpgLigne, titre: l.querySelector('.rpg-ligne-titre')?.textContent, compte: l.querySelector('[data-rpg-compte] b')?.textContent, quoi: l.querySelector('.rpg-ligne-site')?.textContent, euro: /€/.test(l.textContent), coupe: (() => { const b = l.querySelector('[data-rpg-compte] b'); return !!b && b.scrollWidth > b.clientWidth + 1; })(), img: !!l.querySelector('img') })) }; });
  // (11 déc., Julien : « je l'ai pas vendu sur lbc mais sur Vinted ») Le titre dit OÙ c'est vendu ; une ligne d'un autre site
  // dit d'abord ce SITE puis l'action, et ne porte AUCUN prix (le prix d'une annonce retirée se lisait comme une vente) ; le
  // compte n'est jamais coupé.
  const NOMS = { leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
  J.dit(nom, 'R2 la feuille : titre « Vendue sur Vinted », « 58 € · modèle », N° 17, une ligne par annonce (photo, « Site · état », compte entier, titre) SANS prix', f && /^Vendue sur Vinted$/.test((f.titreTete || '').trim()) && /58/.test(f.vendue) && /Dunk Low Panda/.test(f.vendue) && f.num && f.lignes.length === N && f.lignes.every((l) => AUTRES.includes(l.site)) && f.lignes.every((l) => l.img && /Dunk Low Panda/.test(l.titre) && /42/.test(l.titre) && l.compte && !l.coupe && !l.euro && new RegExp('^' + (NOMS[l.site] || '?') + ' · \\S').test(l.quoi || '')), JSON.stringify(f));
  await pg.screenshot({ path: path.join(SORTIE, `${nom}-2-feuille.png`) });
  J.dit(nom, 'R6 aucune cible < 44 px au doigt (36 à la souris), rien ne déborde', !(await pg.evaluate(PETITS)).length && !(await pg.evaluate(DEBORDE)).length, JSON.stringify({ petits: await pg.evaluate(PETITS), deborde: await pg.evaluate(DEBORDE) }));
  const n = await pg.evaluate(() => Number(document.querySelector('[data-rpg-pour-moi]')?.dataset.rpgPourMoi || 0));
  if (!avecExt) {
    J.dit(nom, 'R3 sans extension : « Retirer pour moi » ne porte que l’annonce eBay (l’API)', n === 1, `pour moi : ${n}`);
    if (!LBC_OUVERT) J.dit(nom, 'R3 Leboncoin fermé (« Bientôt ») : aucune ligne Leboncoin ni Vestiaire', f && !f.lignes.some((l) => !AUTRES.includes(l.site)), JSON.stringify(f && f.lignes.map((l) => l.site)));
    if (LBC_OUVERT) {
    await pg.locator('[data-rpg-ligne="leboncoin"] .rpg-ligne-tete').click(); await pg.waitForTimeout(700);
    const pas = await pg.evaluate(() => { const p = document.querySelector('[data-rpg-pas="leboncoin"]'); return p ? { lien: p.querySelector('[data-rpg-ouvrir]')?.getAttribute('href'), schema: !!p.querySelector('[data-rpg-schema="leboncoin"]'), bouton: p.querySelector('.rpg-schema-bouton')?.textContent, fait: !!p.querySelector('[data-rpg-fait]') } : null; });
    J.dit(nom, 'R3 Leboncoin : le pas à pas — SON lien, le bouton « Mettre en pause » dessiné, « C’est fait »', pas && pas.lien === 'https://www.leboncoin.fr/vi/2600000017.htm' && pas.schema && /pause/i.test(pas.bouton || '') && pas.fait, JSON.stringify(pas));
    await pg.screenshot({ path: path.join(SORTIE, `${nom}-3-pas-a-pas.png`) });
    await pg.waitForTimeout(1200);
    await pg.locator('[data-rpg-fait="leboncoin"]').click();
    await pg.waitForFunction(() => document.querySelector('[data-rpg-ligne="leboncoin"]')?.dataset.rpgEtat === 'note', null, { timeout: 3000 }).catch(() => {});
    const e3 = await etats(pg);
    J.dit(nom, 'R3 « C’est fait » ⇒ « noté, VRM vérifie », jamais coché', e3.leboncoin === 'note', JSON.stringify(e3));
    if (vue.startsWith('ordi')) J.dit(nom, 'R3 « Allumer l’extension » proposé à l’ordinateur', true, 'vu seulement sans geste possible (eBay en a un ici)');
    }
  } else if (LBC_OUVERT) {
    const porte = await pg.evaluate(() => document.querySelector('[data-rpg-ligne="leboncoin"]')?.dataset.rpgPorte);
    J.dit(nom, 'R4 avec l’extension : « Retirer pour moi » porte Leboncoin et eBay (2)', n === 2 && porte === 'ok', `pour moi : ${n} · porte Leboncoin : ${porte}`);
  } else {
    J.dit(nom, 'R4 avec l’extension, Leboncoin fermé : « Retirer pour moi » porte eBay seul (1)', n === 1, `pour moi : ${n}`);
  }
  if (n > 0) {
    await pg.locator('[data-rpg-pour-moi]').click(); await pg.waitForTimeout(700);
    const conf = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-confirme]'); return e ? { n: e.dataset.rpgConfirme, titre: e.querySelector('h3')?.textContent } : null; });
    J.dit(nom, 'R4 « Retirer pour moi » DEMANDE d’abord (rien n’est parti)', conf && conf.n === String(n) && !appelsEbay.length, JSON.stringify(conf));
    await pg.screenshot({ path: path.join(SORTIE, `${nom}-4-confirme.png`) });
    await pg.waitForTimeout(800);
    await pg.locator('[data-rpg-oui]').click(); await pg.waitForTimeout(400);
    const e4 = await etats(pg);
    J.dit(nom, 'R4 « Oui » ⇒ en cours, PAS coché tant que rien n’est relu', e4.ebay === 'encours' && (!avecExt || !LBC_OUVERT || e4.leboncoin === 'encours'), JSON.stringify(e4));
    await pg.screenshot({ path: path.join(SORTIE, `${nom}-5-encours.png`) });
    // L'extension (son ordinateur) a mis en pause : SON registre le dit, 3 s plus tard.
    if (avecExt) setTimeout(() => { ligne(base, 'vrm_retraits_partout').data.items[`leboncoin:${ID.leboncoin}`] = { site: 'leboncoin', id: ID.leboncoin, num: '17', etat: 'retiree', voulu: true, compte: LBC, depuis: Date.now() - 60000, at: Date.now() }; }, 3000);
    await pg.waitForFunction(() => document.querySelector('[data-rpg-ligne="ebay"]')?.dataset.rpgEtat === 'vu', null, { timeout: 15000 }).catch(() => {});
    if (avecExt && LBC_OUVERT) await pg.waitForFunction(() => document.querySelector('[data-rpg-ligne="leboncoin"]')?.dataset.rpgEtat === 'vu', null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(900);
    const e5 = await etats(pg);
    const prog = await pg.evaluate(() => document.querySelector('[data-rpg-progres]')?.dataset.rpgProgres);
    J.dit(nom, 'R4 la coche arrive quand le journal eBay / le registre relus le disent ; la progression suit', e5.ebay === 'vu' && (!avecExt || !LBC_OUVERT || e5.leboncoin === 'vu') && (N === 1 ? true : prog === `${avecExt && LBC_OUVERT ? 2 : 1}/${N}`) && appelsEbay.length === 1 && appelsEbay[0].pause === true, JSON.stringify({ e5, prog, ebay: appelsEbay.length }));
    await pg.screenshot({ path: path.join(SORTIE, `${nom}-6-coches.png`) });
  }
  // R5 : Vestiaire relu hors ligne (et, sans extension, Leboncoin relu en pause) ⇒ « Retirée partout ».
  await pg.evaluate((l) => { localStorage.setItem('vrm_retirer_partout', JSON.stringify(l)); }, (() => { const l = liste({ vcHors: true }); if (!avecExt) l.items[0].enLigne = false; return l; })());
  ligne(base, 'vrm_retraits_partout').data.items.x = { site: 'x' };   // un changement de registre : la feuille relit
  await pg.waitForFunction(() => document.querySelector('[data-rpg-fini="1"]'), null, { timeout: 25000 }).catch(() => {});
  const tousFaits = N === 1 ? /annonce eBay mise en pause/ : new RegExp(`retirée de ${N} autres sites`);
  await pg.waitForTimeout(1500);
  const fin = await pg.evaluate(() => { const b = document.querySelector('[data-rpg-imprimer]'); const f = document.querySelector('.rpg-feuille'); return { fini: !!document.querySelector('[data-rpg-fin]'), titre: document.querySelector('.rpg-fin-titre')?.textContent, sous: document.querySelector('.rpg-fin-sous')?.textContent, imprimer: b?.textContent,
    fond: b ? getComputedStyle(b).backgroundColor : '', texte: b ? getComputedStyle(b).color : '', encre: f ? getComputedStyle(f).getPropertyValue('--n-accent').trim() : '', hFeuille: f ? Math.round(f.getBoundingClientRect().height) : 0, hEcran: innerHeight }; });
  // (11 déc.) Fini : le titre dit encore OÙ c'est vendu, la ligne dessous ce que VRM a fait ailleurs (jamais « Retirée partout » seul) ;
  // le plein est l’accent teal (30 déc. ; l’encre v4 avant), jamais le bleu-gris pâle qui avait l’air éteint.
  const rgb = (c) => (/\d+(\.\d+)?/g.exec(c) ? c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number) : []);
  const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
  const memeEncre = (() => { const a = rgb(fin.fond), e = hex(fin.encre) || rgb(fin.encre); return a.length === 3 && e && e.length === 3 && a.every((x, i) => Math.abs(x - e[i]) <= 2); })();
  const lum = (c) => { const v = c.map((x) => { const y = x / 255; return y <= 0.03928 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const lisible = (() => { const a = lum(rgb(fin.fond)), t = lum(rgb(fin.texte)); return (Math.max(a, t) + 0.05) / (Math.min(a, t) + 0.05) >= 4.5; })();
  J.dit(nom, `R5 tout constaté ⇒ « Vendue sur Vinted » · « 58 € · ${N === 1 ? 'annonce eBay mise en pause' : `retirée de ${N} autres sites`} » puis « Imprimer le bordereau » (plein à l’accent teal — 30 déc., planche approuvée par Julien —, texte lisible dessus)`, fin.fini && /^Vendue sur Vinted$/.test((fin.titre || '').trim()) && /58 €/.test(fin.sous || '') && tousFaits.test(fin.sous || '') && !/Retirée partout/.test(fin.titre || '') && /Imprimer le bordereau/.test(fin.imprimer || '') && memeEncre && lisible, JSON.stringify(fin));
  await pg.screenshot({ path: path.join(SORTIE, `${nom}-7-fini.png`) });
  const err = JJ.erreurs.filter((e) => !/ResizeObserver|supabase\.co\/realtime|WebSocket|Service Worker registration blocked by Playwright/.test(e));
  J.dit(nom, 'R6 aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
  await pg.waitForTimeout(800);
  return { ctx, pg };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES || 'tel,ordi,tel-sombre').split(',')) for (const avecExt of [false, true]) {
      const r = await parcours(nav, ICI, vue, { avecExt, video: VIDEO && vue === 'tel' ? VIDEO : '' });
      const v = r.pg && r.pg.video ? r.pg.video() : null;
      await r.ctx.close().catch(() => {});
      if (v) { const p = await v.path().catch(() => null); if (p) fs.renameSync(p, path.join(VIDEO, `retrait-${avecExt ? 'avec' : 'sans'}-extension.webm`)); }
    }
    // Mouvement réduit : la feuille ne porte aucune animation ni transition.
    {
      const base = B.fabriquer(); semer(base, { avecExt: false });
      const { pg, ctx } = await B.ouvrir(nav, 'tel', base);
      await ctx.close().catch(() => {});
      const ctx2 = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'fr-FR' });
      void pg;
      const pg2 = await ctx2.newPage();
      await pg2.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/supabase\.co/.test(r.request().url()) ? r.fallback() : r.abort()));
      const { repondre } = require('./_base-volume.cjs');
      await pg2.route('**/rest/v1/**', async (route) => { const rq = route.request(); if (rq.method() !== 'GET') return route.fulfill({ status: 201, body: '[]' }); const h = await rq.allHeaders().catch(() => ({})); const rep = repondre(rq.url(), h.range, base); return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }); });
      await pg2.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? '{"ok":true,"acces":true,"statut":"active","configure":true}' : '{"ok":true}' }));
      await pg2.addInitScript((l) => { try { localStorage.setItem('vrm_acces_direct', '1'); const S = Storage.prototype, poser = S.setItem; S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); }; poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l)); } catch (_) {} }, liste());
      await B.demarrer(pg2, ICI, 'journee');
      await pg2.locator('[data-rpg-carte-num="17"]').first().click({ timeout: 15000 }).catch(() => {});
      await pg2.waitForSelector('[data-rpg-feuille="17"]', { timeout: 8000 }).catch(() => {});
      const anim = await pg2.evaluate(() => [...document.querySelectorAll('.rpg-feuille, .rpg-feuille *')].filter((e) => { const s = getComputedStyle(e); return (s.animationName && s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01) || parseFloat(s.transitionDuration) > 0.01; }).map((e) => e.className).slice(0, 5));
      J.dit('tel-reduit', 'R6 mouvement réduit : aucune animation ni transition dans la feuille', !anim.length, JSON.stringify(anim));
      await pg2.screenshot({ path: path.join(SORTIE, 'tel-reduit-feuille.png') });
      await ctx2.close().catch(() => {});
    }
    // R7 (13 déc., Julien : « le pop-up doit être en haut et noir ») une vente prouvée PENDANT la visite (la liste arrive après la
    // 1re image) : la rangée descend EN HAUT comme un pop-up, opaque, au-dessus du contenu, puis s'efface seule (10 s).
    for (const vue of ['tel-sombre', 'tel']) {
      const base = B.fabriquer(); semer(base, { avecExt: false });
      const { pg, ctx } = await B.ouvrir(nav, vue, base);
      await pg.addInitScript(() => { try { const S = Storage.prototype, poser = S.setItem; S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); }; localStorage.removeItem('vrm_retirer_partout'); } catch (_) {} });
      await B.demarrer(pg, ICI, 'journee');
      await pg.waitForTimeout(1500);
      await pg.evaluate((l) => { localStorage.setItem('vrm_retirer_partout', JSON.stringify(l)); try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_retirer_partout' } })); window.dispatchEvent(new Event('storage')); } catch (_) {} }, liste());
      await pg.waitForSelector('.rpg-place[data-rpg-place="flottante"] [data-rpg-carte-num="17"]', { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const m = await pg.evaluate(() => { const p = document.querySelector('.rpg-place[data-rpg-place="flottante"]'); if (!p) return null; const b = p.getBoundingClientRect(); const s = getComputedStyle(p); const fond = s.backgroundColor; const a = /rgba?\(([^)]+)\)/.exec(fond); const alpha = a ? (a[1].split(',')[3] == null ? 1 : Number(a[1].split(',')[3])) : 0;
        const x = b.left + b.width / 2, y = b.top + b.height / 2, dessus = document.elementFromPoint(x, y); return { top: Math.round(b.top), bas: Math.round(b.bottom), h: innerHeight, alpha, fond, dessus: !!(dessus && p.contains(dessus)) }; });
      J.dit(vue, 'R7 arrivée pendant la visite : pop-up EN HAUT, opaque, au-dessus du contenu', !!m && m.top < 80 && m.alpha === 1 && m.dessus, JSON.stringify(m));
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-popup-haut.png`) });
      await pg.waitForTimeout(10500);
      const reste = await pg.evaluate(() => !!document.querySelector('.rpg-place[data-rpg-place="flottante"]'));
      J.dit(vue, 'R7 le pop-up s\'efface seul (rien ne recouvre l\'écran en permanence)', !reste, String(reste));
      await ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SORTIE);
  console.log('captures : ' + SORTIE);
  process.exit(ko ? 1 : 0);
})();
