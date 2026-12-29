// ════════════════════════════════════════════════════════════════════════════
//  LA BANDE DE CHIFFRES DE L'ONGLET eBAY (24 déc., propositions 27 et 29, « balance les 50 »), EXÉCUTÉE.
//        node scripts/audit-ebay-bande.cjs [--src dossier] [--sans-mutation]
//
//  L'onglet eBay redisait son accueil au-dessus de chaque partie. Il porte UNE bande compacte en haut : En ligne · À envoyer ·
//  Offres · Ventes ce mois, chacun touchable (src/ebay/BandeEbay.jsx, règles src/ebay/bandeChiffres.js). Exigé :
//    B1 l'ordre et les parties : enligne → Annonces·En ligne, expedier → Ventes, offres → Offres et messages·Offres,
//       mois → Chiffres·Le mois ;
//    B2 trois états : undefined en cours · null pas su · le nombre ; jamais un 0 inventé (une lecture absente n'est pas 0) ;
//    B3 ventes ce mois = commandes VENDUES (`garder`) créées dans le mois de PARIS (le 1er à 0 h 30 de Paris est de ce mois,
//       le 31 à 23 h 30 de Paris du mois d'avant) ; une commande non gardée (annulée, impayée) ne compte pas ; une date
//       illisible ne compte pas ; `garder` qui lève ⇒ pas comptée ;
//    B4 offres « au moins » ⇒ « + » ; un nombre négatif ou NaN ⇒ pas su ;
//    E1 l'onglet (src/ecrans/EspaceEbay.jsx) monte la bande sur l'accueil ET dans une partie (le même tableau, `bande: true`) ;
//    E2 le même nombre une seule fois : les cases « ventes » et « offres » ne portent plus de nombre (`n: 'voir'`), l'enseigne ne
//       porte plus « en ligne » ;
//    E3 la bande n'a aucun texte en dur : ses libellés sont des clés `tr()` qui existent dans les cinq langues ;
//    M  MUTATIONS ⇒ au moins un contrôle ROUGE chacune.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const iSrc = args.indexOf('--src');
const RACINE = iSrc >= 0 ? path.resolve(args[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUT = args.includes('--sans-mutation');
const sansCommentaires = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

let tmpN = 0;
async function chargerRegle(texteRegle) {
  // La règle est copiée à côté de l'original (ses imports relatifs restent justes), chargée, puis effacée.
  const dir = path.join(RACINE, 'src/ebay');
  const f = path.join(dir, `.bande-banc-${process.pid}-${tmpN++}.mjs`);
  fs.writeFileSync(f, texteRegle);
  try { return await import(f + '?v=' + tmpN); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

async function juger(lire) {
  const r = [];
  const dit = (ok, quoi, vu) => r.push({ ok: !!ok, quoi: quoi + (ok || vu === undefined ? '' : '  — vu ' + JSON.stringify(vu)) });
  const texte = lire('src/ebay/bandeChiffres.js');
  dit(!!texte, 'B0 src/ebay/bandeChiffres.js existe');
  if (texte) {
    let m = null; try { m = await chargerRegle(texte); } catch (e) { dit(false, 'B0 la règle se charge', String(e && e.message)); }
    if (m && typeof m.chiffresBandeEbay === 'function') {
      const MAINT = Date.parse('2026-12-24T10:00:00Z');
      const paye = (id, iso, ok = true) => ({ orderId: id, creationDate: iso, _vendue: ok });
      const garder = (o) => o._vendue === true;
      const cmds = [
        paye('a', '2026-12-01T00:30:00+01:00'),      // le 1er à 0 h 30 de Paris : décembre
        paye('b', '2026-11-30T23:30:00+01:00'),      // le 30 nov. à 23 h 30 de Paris : novembre
        paye('c', '2026-12-20T12:00:00Z'),
        paye('d', '2026-12-21T12:00:00Z', false),    // annulée / impayée : pas une vente
        paye('e', 'pas une date'),
        { creationDate: '2026-12-22T12:00:00Z', _vendue: true },   // sans n° de commande
        paye('f', '2026-12-23T12:00:00Z', 'leve'),
      ];
      const garderQuiLeve = (o) => { if (o._vendue === 'leve') throw new Error('x'); return garder(o); };
      const c = m.chiffresBandeEbay({ enLigne: { n: 3 }, aExpedier: 1, offres: { n: 2, auMoins: true }, commandes: cmds, garder: garderQuiLeve, maintenant: MAINT });
      dit(c.map((x) => x.cle).join() === 'enligne,expedier,offres,mois', 'B1 ordre : En ligne · À envoyer · Offres · Ventes ce mois', c.map((x) => x.cle));
      dit(JSON.stringify(c.map((x) => x.aller)) === JSON.stringify([['annonces', 'enligne'], ['ventes', 'envoyer'], ['echanges', 'offres'], ['ventes', 'mois']]), 'B1 chaque case ouvre SA partie', c.map((x) => x.aller));
      dit(c[0].n === 3 && c[1].n === 1 && c[2].n === 2 && c[2].plus === true, 'B1/B4 nombres lus et « au moins » des offres', c);
      dit(c[3].n === 2, 'B3 ventes ce mois : le 1er à 0 h 30 de Paris compte, le 30 nov. 23 h 30 non, ni annulée, ni date illisible, ni sans n°, ni garder qui lève', c[3].n);
      const enCours = m.chiffresBandeEbay({});
      dit(enCours.every((x) => x.n === undefined), 'B2 rien encore lu ⇒ en cours (undefined), pas 0', enCours.map((x) => x.n));
      const passu = m.chiffresBandeEbay({ enLigne: null, aExpedier: null, offres: null, commandes: null, garder });
      dit(passu.every((x) => x.n === null), 'B2 lectures ratées ⇒ pas su (null), pas 0', passu.map((x) => x.n));
      const sansGarder = m.chiffresBandeEbay({ commandes: cmds, garder: null });
      dit(sansGarder[3].n === null, 'B2 sans la règle « est une vente » ⇒ pas su, jamais tout compté', sansGarder[3].n);
      const zero = m.chiffresBandeEbay({ enLigne: { n: 0 }, aExpedier: 0, offres: { n: 0 }, commandes: [], garder });
      dit(zero.every((x) => x.n === 0), 'B2 lu et vide ⇒ 0', zero.map((x) => x.n));
      const faux = m.chiffresBandeEbay({ enLigne: { n: NaN }, aExpedier: -1, offres: { n: 'x', auMoins: true } });
      dit(faux[0].n === null && faux[1].n === null && faux[2].n === null && faux[2].plus === false, 'B4 un nombre illisible ⇒ pas su, sans « + »', faux);
    } else if (m) dit(false, 'B0 chiffresBandeEbay exportée');
  }
  // E1-E3
  const e = sansCommentaires(lire('src/ecrans/EspaceEbay.jsx') || '');
  const nBande = (e.match(/<BandeEbay\b/g) || []).length;
  dit(nBande >= 2 && /rendre\('tableau',\s*\{[^}]*bande:\s*true/.test(e), 'E1 la bande sur l\'accueil ET dans une partie (le même tableau, bande: true)', nBande);
  const iPartie = e.indexOf("corps = partie === 'accueil'");
  const apres = iPartie >= 0 ? e.slice(iPartie) : '';
  const iNav = apres.indexOf('<nav'), iTab = apres.indexOf("rendre('tableau', { aller, sansSelecteur: true, bande: true");
  dit(iTab > 0 && iNav > 0 && iTab < iNav, 'E1 dans une partie, la bande est EN HAUT (avant la navigation des parties)', { iTab, iNav });
  dit(/\{ cle: 'ventes',[^}]*n: 'voir'/.test(e) && /\{ cle: 'offres',[^}]*n: 'voir'/.test(e), 'E2 les cases « ventes » et « offres » ne redisent pas le nombre de la bande');
  dit(/<IdentiteSite site="ebay"[^>]*\/>/.test(e) && !/<IdentiteSite site="ebay"[^>]*enLigne=/.test(e), 'E2 l\'enseigne ne redit pas « en ligne »');
  const b = sansCommentaires(lire('src/ebay/BandeEbay.jsx') || '');
  const cles = [...b.matchAll(/'((?:ebe|journee|ebt)\.[\w.]+)'/g)].map((x) => x[1]);
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const tout = Object.fromEntries(langues.map((l) => { const d = path.join(RACINE, 'src/i18n/langues', l); let s = ''; try { for (const f of fs.readdirSync(d)) s += fs.readFileSync(path.join(d, f), 'utf8'); } catch (_) {} return [l, s]; }));
  const manque = cles.filter((k) => langues.some((l) => !tout[l].includes(`"${k}"`)));
  dit(cles.length >= 5 && !manque.length, 'E3 les libellés de la bande sont des clés tr() présentes dans les cinq langues', { cles, manque });
  const jsxTexte = b.replace(/\{[^{}]*\}/g, '').match(/>\s*([A-Za-zÀ-ÿ][^<>{}]{1,})\s*</g);
  dit(!jsxTexte, 'E3 aucun texte en dur dans la bande', jsxTexte);
  dit(/'—'/.test(b) && /data-n=\{c\.n === undefined \? 'en-cours' : c\.n === null \? 'pas-su'/.test(b), 'E3 pas su ⇒ « — », état posé en data-n');
  return r;
}

(async () => {
  const lireDe = (racine, remplacements = {}) => (f) => { const p = path.join(racine, f); let s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; if (remplacements[f]) s = remplacements[f](s); return s; };
  const base = await juger(lireDe(RACINE));
  const rouges = base.filter((x) => !x.ok);
  for (const x of base) console.log((x.ok ? '  ✓ ' : '  ✗ ') + x.quoi);
  if (!SANS_MUT) {
    const MUT = [
      ['src/ebay/bandeChiffres.js', (s) => s.replace("if (!Number.isFinite(t) || moisParis(t) !== m) continue;", "if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 7) !== m) continue;"), 'mois UTC au lieu de Paris'],
      ['src/ebay/bandeChiffres.js', (s) => s.replace("if (!Array.isArray(commandes) || typeof garder !== 'function') return null;", "if (!Array.isArray(commandes)) return 0; if (typeof garder !== 'function') garder = () => true;"), 'pas su devenu 0 / tout compté'],
      ['src/ebay/bandeChiffres.js', (s) => s.replace("n: enLigne === undefined ? undefined : enLigne ? entier(enLigne.n) : null", "n: enLigne ? entier(enLigne.n) : 0"), 'en ligne pas su = 0'],
      ['src/ebay/bandeChiffres.js', (s) => s.replace("aller: ['echanges', 'offres']", "aller: ['annonces', 'enligne']"), 'offres mène ailleurs'],
      ['src/ebay/bandeChiffres.js', (s) => s.replace("let g = false; try { g = !!garder(o); } catch (_) { g = false; }", "let g = true; try { g = !!garder(o); } catch (_) {}"), 'garder qui lève compté'],
      ['src/ecrans/EspaceEbay.jsx', (s) => s.replace("{ cle: 'offres', icone: 'euro', partie: ['echanges', 'offres'], n: 'voir',", "{ cle: 'offres', icone: 'euro', partie: ['echanges', 'offres'], n: of === undefined ? undefined : of ? of.n : null,"), 'offres redites dans la case'],
      ['src/ecrans/EspaceEbay.jsx', (s) => s.replace("{rendre ? rendre('tableau', { aller, sansSelecteur: true, bande: true, espace: espaceBande }) : null}", ''), 'bande absente des parties'],
      ['src/ecrans/EspaceEbay.jsx', (s) => s.replace("qui={compteNom || ''}/> : null}", "qui={compteNom || ''} enLigne={r.enLigne ? r.enLigne.n : r.enLigne}/> : null}"), 'en ligne redit dans l\'enseigne'],
      ['src/ebay/BandeEbay.jsx', (s) => s.replace("mois: 'journee.ventesMois'", "mois: 'ebe.bande.ventesDuMois'"), 'clé de texte qui n\'existe pas'],
      ['src/ebay/BandeEbay.jsx', (s) => s.replace("const txt = c.n === undefined || c.n === null ? '—' :", "const txt = c.n === undefined || c.n === null ? '0' :"), 'pas su écrit 0'],
    ];
    for (const [f, fn, nom] of MUT) {
      const avant = fs.readFileSync(path.join(RACINE, f), 'utf8');
      if (fn(avant) === avant) { console.log(`  ✗ M mutation « ${nom} » ne s'applique plus`); rouges.push({ quoi: 'mutation ' + nom }); continue; }
      const r = await juger(lireDe(RACINE, { [f]: fn }));
      const tue = r.some((x) => !x.ok);
      console.log((tue ? '  ✓ ' : '  ✗ ') + `M mutation « ${nom} » ⇒ rouge`);
      if (!tue) rouges.push({ quoi: 'mutation ' + nom });
    }
  }
  console.log(rouges.length ? `\n✗ ${rouges.length} contrôle(s) rouge(s)` : '\n✓ audit-ebay-bande : vert');
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
