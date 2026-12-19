#!/usr/bin/env node
// ══ LA BARRE D'ONGLETS AU CHOIX (9 déc., Julien : « laisser le choix, comme les apps iPhone, de mettre les onglets qu'on veut ») ══
// Exécute la VRAIE règle (src/ongletsChoix.js, copie posée à côté de l'original) sur des choix INVENTÉS, et lit l'app.
// `--mutation=<nom>` réaffaiblit une règle : l'audit doit virer au rouge (`--mutation` seul : toutes, une à une).
//   A · rien posé (ou un choix abîmé, vide, inconnu) ⇒ LA BARRE D'AUJOURD'HUI, EXACTEMENT (la liste `BARRE_DU_BAS` de l'app),
//       sans « Plus » ;
//   B · un des cinq d'aujourd'hui retiré ⇒ « Plus » ; 5 places au plus, toujours ; aucun doublon, rien d'inconnu ;
//   C · un écran retiré de la barre est dans « Plus » (`horsBarre`) — et l'écran Menu (= « Plus ») le montre ou le porte déjà ;
//   D · les cinq d'aujourd'hui réordonnés : 5 places, sans « Plus » ; ajouter quand c'est plein garde 5 places ;
//   E · le choix est un réglage du compte : SYNC_KEYS, `onCloudReady`, un choix plus ancien n'écrase pas le plus récent ;
//   F · l'app : la barre lit le choix, « Plus » ouvre le Menu, la colonne de l'ordinateur suit le même ordre, textes par tr().
const fs = require('fs'), path = require('path');
const R0 = path.join(__dirname, '..');
const arg = process.argv.find((a) => a.startsWith('--mutation'));
const MUTATIONS = {
  'defaut-change': ["export const ONGLETS_DEFAUT = Object.freeze(['journee', 'paires', 'ventes', 'achats', 'compta']);", "export const ONGLETS_DEFAUT = Object.freeze(['journee', 'paires', 'achats', 'ventes', 'compta']);"],
  'plus-absent': ["export const plusNecessaire = (ids, ctx = contexte) => !contientTout(ids, ONGLETS_DEFAUT) && !contientTout(ids, defautDe(ctx));", 'export const plusNecessaire = (ids, ctx = contexte) => false;'],
  // (13 déc., revue navigation n° 1) la règle d'avant : « Plus » dès qu'un des cinq d'aujourd'hui manque, même dans la barre eBay.
  // (19 déc.) « plus-sans-contexte » retirée : la barre par défaut est la même pour tous (defautDe = ONGLETS_DEFAUT), la mutation
  // ne change plus rien (équivalente) ; sa règle — aucun « Plus » sans raison — reste tenue par « plus-absent » et D1/G8.
  'site-jamais-pris': ["if (!s.groupe) { siteEnCours = maintenant - s.at < 4000 && groupe ?", "if (!s.groupe) { siteEnCours = false && groupe ?"],
  'site-jamais-efface': ['if (s.groupe !== groupe) { siteEnCours = null; direSite(); }', 'if (false) { siteEnCours = null; direSite(); }'],
  'six-places': ['export const PLACES_BARRE = 5;', 'export const PLACES_BARRE = 6;'],
  // (19 déc., onglets-sites) ancres suivies sur le code d'aujourd'hui (horsBarre et defautDe lisent la règle des sites, `ebay` se pose seul).
  'retire-injoignable': ['export const horsBarre = (ids) => IDS_ONGLETS.filter((id) => !ids.includes(id) && ongletPermis(id));', 'export const horsBarre = (ids) => [];'],
  'ancien-ecrase': ['if (ra !== rb) return ra > rb ? a : b;', 'if (ra !== rb) return b;'],
  // (19 déc., audit de design §1.4 : « Argent doit rester dans la barre ») les mutations de la barre eBay du 10 déc. (« ebay-ignore »,
  // « ebay-defaut-faux ») n'ont plus d'objet : la barre eBay est retirée. Elles sont remplacées par la règle d'aujourd'hui, mutée :
  'ebay-chasse-argent': ["export const defautDe = (ctx = contexte) => (void ctx, ONGLETS_DEFAUT);", "export const defautDe = (ctx = contexte) => (ctx && ctx.ebay === true ? ONGLETS_DEFAUT_EBAY : ONGLETS_DEFAUT);"],
  'site-dans-barre': ["export const ongletPermis = (id) => !SITES_ONGLETS.includes(id);", "export const ongletPermis = (id) => true;"],
  'sites-jamais': ["export const sitesEspaces = (ctx = contexte) => (regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : []);", "export const sitesEspaces = (ctx = contexte) => [];"],
  'sites-un-seul': ["  return s.length >= 2 ? 'parSite' : 'aucun';", "  return s.length >= 1 ? 'parSite' : 'aucun';"],
};
if (arg === '--mutation') {
  const { execFileSync } = require('child_process');
  let ok = true;
  for (const m of Object.keys(MUTATIONS)) {
    // (19 déc.) seul un contrôle ROUGE (code 1) attrape une mutation : une ancre perdue (code 2) n'est plus comptée comme attrapée.
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'vire au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
    if (!rouge) ok = false;
  }
  process.exit(ok ? 0 : 1);
}
const mut = arg ? arg.slice('--mutation='.length) : '';
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R0, f), 'utf8'); } catch (_) { return null; } };
const sans = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

(async () => {
  const src0 = lire('src/ongletsChoix.js');
  let tmp = null, tmpEd = null;
  try {
    if (src0 == null) { dit(false, 'src/ongletsChoix.js existe (la règle de la barre au choix)'); return; }
    let src = src0;
    if (mut) { const [a, b] = MUTATIONS[mut] || []; if (!a || !src.includes(a)) { console.error('mutation inconnue ou ancre absente :', mut); process.exit(2); } src = src.replace(a, b); }
    tmp = path.join(R0, 'src', `.audit-onglets-${process.pid}.mjs`);
    fs.writeFileSync(tmp, src);
    const M = await import('file://' + tmp);
    // ajouter / retirer (la feuille « Modifier », à la demande) : src/onglets/edition.js, posé à côté et branché sur la copie.
    const ed0 = lire('src/onglets/edition.js');
    if (ed0 == null) { dit(false, 'src/onglets/edition.js existe (ajouter, retirer)'); return; }
    tmpEd = path.join(R0, 'src', 'onglets', `.audit-edition-${process.pid}.mjs`);
    fs.writeFileSync(tmpEd, ed0.replace("from '../ongletsChoix.js'", `from '../${path.basename(tmp)}'`));
    const E = await import('file://' + tmpEd);
    const app = sans(require('./_source-app.cjs').sourceApp());
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    // ── A. le défaut = la barre d'aujourd'hui ─────────────────────────────────
    const mB = app.match(/const BARRE_DU_BAS=\[([^\]]*)\]/);
    const barreApp = mB ? mB[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).map((x) => (x === 'ID_PAIRES' ? 'paires' : x)) : null;
    dit(!!barreApp && eq([...M.ONGLETS_DEFAUT], barreApp), 'A1 le défaut est EXACTEMENT la barre d\'aujourd\'hui (BARRE_DU_BAS de l\'app)', { defaut: M.ONGLETS_DEFAUT, app: barreApp });
    for (const [nom, brut] of [['rien posé', null], ['undefined', undefined], ['objet vide', {}], ['liste vide', { barre: [] }], ['inconnu', { barre: ['ecran-disparu', 42, null] }], ['abîmé', 'texte'], ['barre pas liste', { barre: 'journee' }]]) {
      const b = M.barreDe(brut);
      dit(eq(b.ids, barreApp) && b.plus === false && b.perso === false, `A2 ${nom} ⇒ la barre d'aujourd'hui, sans « Plus »`, b);
    }

    // ── B. 5 places, « Plus » dès qu'un des cinq manque ───────────────────────
    const CAT = [...M.IDS_ONGLETS];
    for (const id of barreApp || []) {
      const b = M.barreDe({ barre: (barreApp || []).filter((x) => x !== id) });
      dit(b.plus === true && b.ids.length + 1 <= 5, `B1 sans « ${id} » ⇒ « Plus » en dernière place (5 places au plus)`, b);
    }
    let pire = null, graine = 7;
    const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
    for (let k = 0; k < 400; k++) {
      const l = []; const t = 1 + Math.floor(hasard() * 9);
      for (let j = 0; j < t; j++) l.push(hasard() < 0.1 ? 'inconnu' + j : CAT[Math.floor(hasard() * CAT.length)]);
      const b = M.barreDe({ barre: l });
      const places = b.ids.length + (b.plus ? 1 : 0);
      const ok = places <= 5 && places >= 1 && new Set(b.ids).size === b.ids.length && b.ids.every((x) => CAT.includes(x)) && b.plus === (barreApp || []).some((x) => !b.ids.includes(x));
      if (!ok) { pire = { l, b }; break; }
    }
    dit(!pire, 'B2 400 choix inventés : 5 places au plus, « Plus » quand il faut, aucun doublon ni inconnu', pire);
    dit(['garage', 'messages', 'emails', 'ebay', 'leboncoin', 'vestiaire', 'vinted'].every((x) => CAT.includes(x)) && (barreApp || []).every((x) => CAT.includes(x)),
      'B3 le catalogue porte les cinq d\'aujourd\'hui, Stock, Messages, E-mails et les espaces eBay, Leboncoin, Vestiaire, Vinted', CAT);

    // ── C. retiré ⇒ joignable par « Plus » ─────────────────────────────────────
    const gm0 = () => (app.match(/function groupesMenu\([\s\S]*?\n}\n/) || [''])[0];
    let perdu = null;
    for (const id of CAT) {
      const ids = M.barreDe({ barre: CAT.filter((x) => x !== id).slice(0, 4) }).ids;
      // (19 déc.) un SITE n'est jamais dans la barre ni dans « Plus » : il est dans le groupe « Sites » quand il vend sur plusieurs sites (C1b).
      if (M.SITES_ONGLETS.includes(id)) { if (ids.includes(id) || M.horsBarre(ids).includes(id)) { perdu = 'site dans la barre : ' + id; break; } continue; }
      if (!ids.includes(id) && !M.horsBarre(ids).includes(id)) { perdu = id; break; }
    }
    dit(!perdu, 'C1 tout écran hors de la barre est dans « Plus » (horsBarre) ; un site n’y est jamais', perdu);
    { const P2 = { ebay: true, sites: ['ebay', 'leboncoin', 'vestiaire', 'vinted'] }, U1 = { ebay: false, sites: ['vinted'] };
      const ok = eq(M.sitesEspaces(P2), ['ebay', 'leboncoin', 'vestiaire', 'vinted']) && eq(M.sitesEspaces(U1), []) && eq(M.sitesEspaces({ sites: null }), [])
        && eq(M.sitesEspaces({ sites: ['leboncoin', 'vinted'] }), ['leboncoin', 'vinted']);
      dit(ok && /const groupeSites = /.test(gm0()) && /\.\.\.groupeSites, \.\.\.v4/.test(gm0()) && /\.\.\.tete, \.\.\.groupeSites/.test(gm0()),
        'C1b (19 déc.) le groupe « Sites » (Plus, colonne) : les sites prouvés à partir de deux, rien pour un seul ou pas su', M.sitesEspaces(P2)); }
    const gm = gm0();
    dit(/horsBarre\(barre\.ids\)/.test(gm) && /cle: 'plus'/.test(gm) && /action: 'modifier'/.test(gm),
      'C2 le Menu (= « Plus ») pose en tête les écrans hors de la barre et « Modifier »');
    dit(/ongletsNatifs\.push\(\{ cle:ID_PLUS/.test(app) && /id0===ID_PLUS\?'menu'/.test(app), 'C3 la place « Plus » de la barre ouvre le Menu');

    // ── D. réordonner, ajouter ────────────────────────────────────────────────
    const ro = [...(barreApp || [])].reverse();
    const bro = M.barreDe({ barre: ro });
    dit(eq(bro.ids, ro) && bro.plus === false && bro.perso === true, 'D1 les cinq d\'aujourd\'hui réordonnés : 5 places, sans « Plus »', bro);
    const plein = E.ajouterA([...(barreApp || [])], 'garage');
    const bp = M.barreDe({ barre: plein });
    dit(plein.includes('garage') && bp.ids.length + (bp.plus ? 1 : 0) <= 5 && eq(bp.ids, plein), 'D2 ajouter quand c\'est plein : il entre, 5 places tenues', { plein, bp });
    dit(E.peutRetirer(['journee'], 'journee') === false, 'D3 la barre garde au moins un écran');

    // ── E. le réglage du compte ───────────────────────────────────────────────
    const vieux = { v: 1, barre: ['journee'], rev: 2, at: 2000 }, neuf = { v: 1, barre: ['ventes'], rev: 3, at: 1000 };
    dit(M.choixPlusRecent(neuf, vieux) === neuf && M.choixPlusRecent(vieux, neuf) === neuf, 'E1 un choix reçu plus ancien n\'écrase pas le plus récent (rev)');
    const sk = (app.match(/const SYNC_KEYS = \[([\s\S]*?)\n\];/) || ['', ''])[1];
    dit(sk.includes("'" + M.CLE_ONGLETS + "'") && M.CLE_ONGLETS === 'vrm_onglets_barre', 'E2 la clé est dans SYNC_KEYS (synchronisée entre ses appareils)');
    dit(/onCloudReady\(relire\)/.test(src) && /OUTILS_ONGLETS = \{ load, save, onCloudReady, cle: CLE_ONGLETS \}/.test(app), 'E3 relu au chargement du nuage (onCloudReady) par le chemin des réglages');

    // ── F. l'app ─────────────────────────────────────────────────────────────
    dit(/const ORDRE_NATIF=barreChoisie\.ids;/.test(app) && /if\(barreChoisie\.plus\)/.test(app), 'F1 la barre du bas lit SON choix (et « Plus » seulement s\'il le faut)');
    dit(/ordreLaterale\(choixOnglets\)/.test(gm), 'F2 à l\'ordinateur, la même liste ordonne la tête de la colonne');
    const ordreLat = M.ordreLaterale(null);
    dit(eq(ordreLat, barreApp), 'F3 la colonne de l\'ordinateur, rien posé : l\'ordre d\'aujourd\'hui', ordreLat);
    const fr = lire('src/i18n/langues/fr/ongletsChoix.js') || '';
    const cles = [...new Set((src + lire('src/onglets/ModifierBarre.jsx') + app).match(/tr\('onglets\.[a-zA-Z.]+'/g) || [])].map((x) => x.slice(4, -1)).filter((c) => !c.endsWith('.'));
    const manque = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/ongletsChoix.js`) || ''; for (const c of cles) if (!t.includes(`"${c}"`)) manque.push(l + ':' + c); }
    dit(cles.length >= 10 && !manque.length && !!fr, 'F4 chaque texte passe par tr(), en cinq langues', manque.slice(0, 5));
    dit(/'onglets\.site\.'/.test(app) || /tr\('onglets\.site\.' \+ c\.site\)/.test(app), 'F5 le nom d\'un espace de site passe par tr()');
    dit(/\{tab==='espace_ebay'&&/.test(app) && /chargerEspaceEbay/.test(lire('src/onglets/EspaceEbayChoix.jsx') || '') && /repli/.test(lire('src/onglets/EspaceEbayChoix.jsx') || ''),
      'F6 l\'onglet eBay : l\'espace eBay à la demande, sinon Ventes · eBay (jamais blanc)');

    // ── G. (10 déc., Julien : « tu n'as pas fait un onglet dédié pour eBay ») eBay RELIÉ ⇒ la barre par défaut portait eBay. ⚠️ (19 déc.,
    //    onglets-sites + audit de design §1.4, « Argent doit rester dans la barre » : avec 4 sites l'onglet eBay chassait Argent) G1, G5
    //    et G8 jugent la règle d'aujourd'hui : la barre est la même pour tous, l'espace eBay est dans le groupe « Sites » (C1b).
    const EB = ['journee', 'paires', 'ventes', 'achats', 'compta'];
    const g1 = M.barreDe(null, { ebay: true, sites: ['ebay', 'vinted'] });
    dit(eq(g1.ids, EB) && g1.plus === false, 'G1 eBay relié, rien posé ⇒ la barre de tous, Argent compris (5 places, sans « Plus »)', g1);
    const g2 = M.barreDe({ barre: ['journee', 'ventes', 'compta'] }, { ebay: true });
    dit(eq(g2.ids, ['journee', 'ventes', 'compta']), 'G2 un choix POSÉ gagne toujours, même avec eBay relié', g2);
    for (const [nom, c] of [['pas su (undefined)', undefined], ['null', null], ['« 1 »', { ebay: '1' }], ['faux', { ebay: false }]]) {
      dit(eq(M.barreDe(null, c).ids, barreApp), `G3 eBay ${nom} ⇒ la barre d'aujourd'hui, inchangée`, M.barreDe(null, c));
    }
    M.poserContexteOnglets({ ebay: 'oui' });
    dit(eq(M.barreDe(null).ids, barreApp), 'G4 le contexte n\'est vrai que PROUVÉ (ebay === true)', M.barreDe(null).ids);
    M.poserContexteOnglets({ ebay: true });
    dit(eq(M.barreDe(null).ids, EB) && M.ordreLaterale(null).includes('compta') && !M.ordreLaterale(null).includes('ebay'), 'G5 eBay relié : la barre et la tête de la colonne gardent Argent, sans site', M.ordreLaterale(null));
    M.poserContexteOnglets({ ebay: false });
    const hook = (app.match(/function useEbayRelieBarre\([\s\S]*?\n}\n/) || [''])[0];
    dit(/if \(!Array\.isArray\(comptesEbay\)\) return;/.test(hook) && /!c\.implicite/.test(hook) && /useEbayRelieBarre\(comptesEbay\)/.test(app),
      'G6 l\'app : « relié » = un compte eBay du registre hors le principal sous-entendu ; en lecture ou pas su ne change rien');
    dit(/ONGLETS_DEFAUT\.filter\(\(id\) => !barre\.ids\.includes\(id\)\)/.test(gm), 'G7 le Menu porte en tête ce que la barre eBay a laissé (Argent)');
    // ── G8 (13 déc., revue navigation n° 1) eBay relié : RÉORDONNER la barre eBay garde ses 5 écrans, sans « Plus » ; l'aperçu de
    //    « Modifier » est la barre elle-même (jamais un recalcul sans le contexte).
    const EBC = { ebay: true };
    // (19 déc.) une barre eBay POSÉE avant : eBay sort, Argent revient à la suite, sans « Plus » (rien n'est perdu).
    for (const [nom, l, att] of [['Annonces ⇄ Ventes', ['journee', 'ventes', 'paires', 'achats', 'ebay'], ['journee', 'ventes', 'paires', 'achats', 'compta']], ['eBay en 2e', ['journee', 'ebay', 'paires', 'ventes', 'achats'], ['journee', 'paires', 'ventes', 'achats', 'compta']], ['telle quelle', EB, EB]]) {
      const b = M.barreDe({ barre: l }, EBC);
      dit(eq(b.ids, att) && b.plus === false, `G8 eBay relié, ${nom} : 5 écrans, Argent dedans, sans « Plus »`, b);
    }
    M.poserContexteOnglets({ ebay: true });
    const g8 = E.ajouterA([...EB], 'garage'); const bg8 = M.barreDe({ barre: g8 });
    dit(g8.includes('garage') && bg8.plus === true && bg8.ids.length === 4 && eq(bg8.ids, g8), 'G8 eBay relié, ajouter Stock : il entre, 4 écrans + « Plus »', { g8, bg8 });
    M.poserContexteOnglets({ ebay: false });
    const mb = sans(lire('src/onglets/ModifierBarre.jsx') || '');
    dit(/const apercu = choix\.barre;/.test(mb) && !/barreDe\(\{ barre: ids \}\)/.test(mb), 'G8 l\'aperçu de « Modifier » est la barre (choix.barre), avec SON contexte');

    // ── H (13 déc., revue navigation n° 2, 13, 14, 23) le site en cours : la rubrique d'un espace garde l'onglet du site allumé ──
    M.annoncerSiteEnCours('vestiaire', 1000);
    M.suivreSiteEnCours('paires', 2000);
    dit(M.siteAllumePour(M.lireSiteEnCours(), 'paires') === 'vestiaire' && M.ongletAllume({ ids: ['journee', 'vestiaire', 'ventes'], plus: true }, 'paires', M.siteAllumePour(M.lireSiteEnCours(), 'paires')) === 'vestiaire',
      'H1 Vestiaire · Annonces (groupe « paires ») : l\'onglet Vestiaire reste allumé, pas « Plus »', M.lireSiteEnCours());
    M.suivreSiteEnCours('ventes', 3000);
    dit(M.lireSiteEnCours() === null, 'H2 un autre écran posé efface le site en cours', M.lireSiteEnCours());
    M.annoncerSiteEnCours('leboncoin', 1000); M.suivreSiteEnCours('ventes', 9000);
    dit(M.lireSiteEnCours() === null, 'H3 un site annoncé trop tôt (> 4 s) n\'est pris par personne', M.lireSiteEnCours());
    M.poserSiteEnCours('vinted', 'espace_vinted');
    dit(M.ongletAllume({ ids: ['journee', 'vinted'], plus: true }, 'espace_vinted', '') === 'vinted', 'H4 l\'espace d\'un site allume son onglet', null);
    M.poserSiteEnCours(null);
    dit(/annoncerSiteEnCours\(/.test(app) && /suivreSiteEnCours\(groupeBarre\(tab,BAR_GROUPE\)\)/.test(app) && /siteAllumePour\(siteEnCours,groupeMontre\)/.test(app),
      'H5 l\'app : l\'espace annonce le site, chaque écran posé le suit, la barre du bas le lit');
    dit(/siteAllumePour\(siteEnCoursLat, groupeBarre\(tab, BAR_GROUPE\)\)/.test(app), 'H6 l\'app : la colonne de l\'ordinateur lit le même site en cours (n° 13)');
  } catch (e) { dit(false, 'l\'audit tourne', String(e && e.stack || e)); }
  finally { for (const f of [tmp, tmpEd]) if (f) { try { fs.unlinkSync(f); } catch (_) {} } }
  console.log(`\n${ko ? '❌' : '✅'} audit-onglets-choix${mut ? ' [mutation ' + mut + ']' : ''} : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})();
