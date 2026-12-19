// AUDIT — les restes du banc clic-partout (19 déc.), chacun sur SA règle.
//   node scripts/audit-clic-restes.cjs [--prouve]
// Trouvés par scripts/bancs/clic-partout.cjs (docs/passation/2026-12-19-clic-partout.md, « Pas corrigé ») :
//   M  `?tab=messages&site=leboncoin` montrait les conversations de TOUS les sites (le site du lien perdu) ;
//   S  l'ancien tableau `?tab=sales` (« Aucune vente · CA 0,00 € ») s'ouvrait encore ;
//   P  base injoignable : Aujourd'hui gardait « Imprimer les bordereaux » ACTIF vers un Ventes vide, et Ventes cachait sa ligne de panne ;
//   C  « Compte non identifié », « Compte principal », « il y a 22 min » (src/comptesLies.js) en français dans l'app traduite ;
//   J  ce que VRM a fait d'un e-mail (« Rangé avec le colis n° … », « Ajouté aux colis à expédier · vente n° … ») en français ;
//   O  la phrase d'Organisation en français ; T  « Translate » et « Clear » sous 44 px.
// Les règles pures sont EXÉCUTÉES (src/messagesSiteLien.js, src/liensEcrans.js, src/comptesLies.js) ; le câblage se juge sur le
// code, commentaires retirés. `--prouve` : chaque mutation (la règle d'avant remise) doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

// Importe un module de src/ (une copie posée À CÔTÉ de l'original : ses imports relatifs restent justes).
let n = 0;
async function importer(rel, texte) {
  const f = path.join(R, path.dirname(rel), `.audit-clic-${process.pid}-${n++}-${path.basename(rel)}`);
  fs.writeFileSync(f, texte);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

async function juger(S) {
  const ko = []; const dit = (ok, m) => { if (!ok) ko.push(m); };
  // ── M : le site d'un lien vers Messages ──
  try {
    const m = await importer('src/messagesSiteLien.js', S['src/messagesSiteLien.js']);
    dit(m.siteMessagesDuLien('messages', 'leboncoin') === 'leboncoin' && m.siteMessagesDuLien('messages', 'ebay') === 'ebay'
      && m.siteMessagesDuLien('messages', 'vestiaire') === 'vestiaire' && m.siteMessagesDuLien('messages', 'vinted') === 'vinted', 'M1 chaque site d’un lien vers Messages est pris');
    dit(m.siteMessagesDuLien('messages', 'toutes') === '' && m.siteMessagesDuLien('ventes', 'leboncoin') === '' && m.siteMessagesDuLien('messages', 'x') === '', 'M2 rien d’autre (« toutes », un autre écran, un site inconnu)');
    const t0 = 1e12; m.demanderSiteMessages('leboncoin', t0);
    dit(m.prendreSiteMessages(t0 + 1000) === 'leboncoin' && m.prendreSiteMessages(t0 + 1000) === '', 'M3 la demande se prend UNE fois');
    m.demanderSiteMessages('ebay', t0); dit(m.prendreSiteMessages(t0 + 120000) === '', 'M4 une demande périmée ne filtre plus');
    dit(JSON.stringify(m.sitesMontresMessages('leboncoin', ['vinted', 'ebay'])) === '["leboncoin"]' && JSON.stringify(m.sitesMontresMessages('', ['vinted'])) === '["vinted"]', 'M5 le site du lien passe devant le choix retenu, sans lui le choix');
  } catch (e) { dit(false, 'M0 src/messagesSiteLien.js : ' + e.message.slice(0, 80)); }
  const app = sansCommentaires(S['src/App.jsx']);
  dit(/const vs=vueDuSite\(t, site\);[^\n]*\n\s*\{ const sm=siteMessagesDuLien\(t, site\); if\(sm\) demanderSiteMessages\(sm\); \}/.test(app), 'M6 le lien (`goto`) pose la demande du site de Messages');
  const fils = sansCommentaires(S['src/ecrans/FilsTous.jsx']);
  dit(/const sitesF = sitesMontresMessages\(siteLien, sitesEffectifs\(/.test(fils), 'M7 Messages filtre sur le site du lien');
  dit(/useState\(\(\) => prendreSiteMessages\(\)\)/.test(fils) && /addEventListener\(EVT_SITE_MESSAGES/.test(fils), 'M8 Messages prend la demande au montage et quand il est déjà ouvert');
  dit(/const poserSites = React\.useCallback\(\(l\) => \{ setSiteLien\(''\); poserSitesRetenu\(l\); \}/.test(fils) && !/onSites=\{poserSitesRetenu\}/.test(fils), 'M9 un toucher sur la rangée des sites lève le filtre du lien');
  dit(/data-msg-site-lien=\{siteLien\}/.test(fils) && /data-msg-site-lien-tout="" onClick=\{\(\) => setSiteLien\(''\)\}/.test(fils), 'M10 au téléphone, le filtre du lien se dit avec « Tout voir »');
  // ── S : l'ancien tableau `sales` ──
  try {
    const l = await importer('src/liensEcrans.js', S['src/liensEcrans.js']);
    dit(l.ecranRedirige('sales') === 'ventes' && l.ecranRedirige('ventes') === null && l.ecranRedirige('catalog') === null, 'S1 `sales` ⇒ Ventes, rien d’autre');
  } catch (e) { dit(false, 'S0 src/liensEcrans.js : ' + e.message.slice(0, 80)); }
  dit(/React\.useEffect\(\(\)=>\{ const r=ecranRedirige\(tab\); if\(r\) setTab\(r\); \},\[tab\]\);/.test(app), 'S2 la coque redirige `sales` d’où qu’on vienne (adresse, reprise, retour)');
  // ── P : base injoignable ──
  const auj = sansCommentaires(S['src/natif/ecrans/Aujourdhui.jsx']);
  dit(/const panneBords = !peutImprimer && \(baseKO === true \|\| horsLigneIci\);/.test(auj) && /const versBordereaux = !peutImprimer && !panneBords && /.test(auj), 'P1 base injoignable : le bouton des bordereaux ne mène plus à Ventes vide');
  dit(/panneBords \? tr\('v4\.imprimerPanne'\)/.test(auj) && /panneBords \? 'panne'/.test(auj), 'P2 … et dit pourquoi');
  dit(/allerBordereaux=\{[^\n]*\n\s*baseKO=\{!!baseKO\}/.test(sansCommentaires(S['src/ecrans/Comptabilite.jsx'])), 'P3 la coque passe l’état de la base à Aujourd’hui');
  dit(/<CacheSiV2 si=\{!baseKO && \(natifV \|\| lbcNatif \|\| \(designV2App && t === 'ventes' && v2VentesColis\)\) && !estListeVentes\(ongletColis\)\}>/.test(app), 'P4 Ventes ne cache plus sa ligne de panne quand la base ne répond pas');
  dit(/data-ventes-panne=""><LignePanne>\{tr\('v4\.panneLecture'\)\}/.test(app), 'P5 la ligne de panne de Ventes est traduite');
  // ── C : les noms et âges des comptes liés ──
  try {
    const c = await importer('src/comptesLies.js', S['src/comptesLies.js']);
    const vc = { plateforme: 'vestiaire', nonIdentifie: true, id: 'x' }, eb = { plateforme: 'ebay', principal: true, id: 'p' };
    dit(c.nomCompteLie(vc) === 'Compte non identifié' && c.nomCompteLie(eb) === 'Compte principal', 'C1 sans traduction posée (serveur) : le français');
    const D = { 'messages.compteNonIdentifie': 'Unidentified account', 'msgf.ebayPrincipal': 'Main account', 'autoT.min': 'MIN {n}', 'autoT.h': 'H {n}', 'autoT.j': 'J {n}', 'autoT.maintenant': 'NOW' };
    c.poserTraductionComptes((k, v) => (D[k] ? D[k].replace('{n}', v && v.n != null ? v.n : '') : k));
    dit(c.nomCompteLie(vc) === 'Unidentified account' && c.nomCompteLie(eb) === 'Main account', 'C2 l’app posée en anglais : les noms traduits');
    const t = Date.now();
    dit(c.ageLecture(t - 22 * 60000, t) === 'MIN 22' && c.ageLecture(t - 3 * 3600000, t) === 'H 3' && c.ageLecture(t - 72 * 3600000, t) === 'J 3' && c.ageLecture(t, t) === 'NOW', 'C3 les âges traduits');
    c.poserTraductionComptes((k) => k);
    dit(c.nomCompteLie(vc) === 'Compte non identifié' && c.ageLecture(t - 22 * 60000, t) === 'il y a 22 min', 'C4 une clé absente retombe sur le français, jamais la clé brute');
  } catch (e) { dit(false, 'C0 src/comptesLies.js : ' + e.message.slice(0, 80)); }
  dit(/poserTraductionComptes\(\(k, v\) => tr\(k, v\)\);/.test(app), 'C5 l’app pose sa traduction dans src/comptesLies.js');
  // ── J : le journal des e-mails ──
  const je = sansCommentaires(S['src/journalEmail.js']);
  const durs = (je.match(/fait: (?:'[^']*'|`(?!\$\{)[^`]*`)/g) || []);
  dit(!durs.length, `J1 aucun « fait » d’e-mail en français en dur (${durs.length} : ${durs.slice(0, 2).join(' · ')})`);
  dit(/F\('rangeColis', 'Rangé avec le colis n° \{s\}'/.test(je) && /F\('ajouteExpedier', 'Ajouté aux colis à expédier · vente n° \{tx\}'/.test(je), 'J2 les deux phrases vues par le banc passent par trOu');
  // ── O : Organisation ──
  dit(/trOu\('ops\.description', DESCRIPTION_ORGANISATION\)/.test(sansCommentaires(S['src/operations/Operations.jsx'])), 'O1 la phrase d’Organisation est traduite');
  // ── T : cibles ──
  dit(/@layer vrm-v3 \{\s*:root:root body \.vrm-trad-btn \{ min-height: 44px !important; min-width: 44px !important; \}/.test(S['src/styles-traduire.css']), 'T1 « Translate » ≥ 44 px dans la couche qui rabattait sa hauteur');
  dit(/:root:root body \.n-v4a-lien \{[^}]*min-width: 44px !important;/.test(S['src/natif/v4-annonces.css']), 'T2 « Clear » ≥ 44 px de large');
  // ── les clés, dans les cinq langues ──
  const CLES = { ongletsV3: ['v4.imprimerPanne', 'v4.panneLecture'], messages: ['msg.siteLien', 'msg.siteLienTout', 'messages.compteNonIdentifie'], connexions: ['cl.ouvrir', 'ops.description'],
    emails: ['je.rangeColis', 'je.ajouteExpedier', 'je.garde', 'je.notif'] };
  for (const [f, cles] of Object.entries(CLES)) for (const l of LANGUES) { const t = S[`src/i18n/langues/${l}/${f}.js`] || ''; for (const k of cles) dit(new RegExp(`"${k.replace(/\./g, '\\.')}":\\s*"[^"]+"`).test(t), `K ${k} en ${l}`); }
  return ko;
}

const FICHIERS = ['src/messagesSiteLien.js', 'src/liensEcrans.js', 'src/comptesLies.js', 'src/App.jsx', 'src/ecrans/FilsTous.jsx', 'src/natif/ecrans/Aujourdhui.jsx', 'src/ecrans/Comptabilite.jsx',
  'src/journalEmail.js', 'src/operations/Operations.jsx', 'src/styles-traduire.css', 'src/natif/v4-annonces.css',
  ...['ongletsV3', 'messages', 'connexions', 'emails'].flatMap((f) => LANGUES.map((l) => `src/i18n/langues/${l}/${f}.js`))];
const S0 = {}; for (const f of FICHIERS) { try { S0[f] = lire(f); } catch (_) { S0[f] = ''; } }

(async () => {
  const ko = await juger(S0);
  if (process.argv.includes('--prouve')) {
    const mut = (f, a, b) => (S) => ({ ...S, [f]: S[f].replace(a, b) });
    const M = [
      ['M lien perdu (goto)', mut('src/App.jsx', '{ const sm=siteMessagesDuLien(t, site); if(sm) demanderSiteMessages(sm); }', '')],
      ['M filtre ignoré', mut('src/ecrans/FilsTous.jsx', 'const sitesF = sitesMontresMessages(siteLien, sitesEffectifs(', 'const sitesF = ((x, y) => y)(siteLien, sitesEffectifs(')],
      ['M demande jamais périmée', mut('src/messagesSiteLien.js', 'maintenant - DEMANDE.at < FRAIS_MS', 'true')],
      ['M demande gardée', mut('src/messagesSiteLien.js', "DEMANDE.site = ''; DEMANDE.at = 0;\n  return s;", 'return s;')],
      ['S sales rouvert', mut('src/liensEcrans.js', "Object.freeze({ sales: 'ventes' })", 'Object.freeze({})')],
      ['P bouton actif', mut('src/natif/ecrans/Aujourdhui.jsx', 'const versBordereaux = !peutImprimer && !panneBords && ', 'const versBordereaux = !peutImprimer && ')],
      ['P panne cachée', mut('src/App.jsx', '<CacheSiV2 si={!baseKO && (natifV', '<CacheSiV2 si={(natifV')],
      ['C nom en dur', mut('src/comptesLies.js', "motCompte('messages.compteNonIdentifie', 'Compte non identifié')", "'Compte non identifié'")],
      ['C âge en dur', mut('src/comptesLies.js', "age('autoT.min', `il y a ${min} min`, min)", '`il y a ${min} min`')],
      ['J fait en dur', mut('src/journalEmail.js', "F('rangeColis', 'Rangé avec le colis n° {s}', { s: r.s })", '`Rangé avec le colis n° ${r.s}`')],
      ['T Translate 40 px', mut('src/styles-traduire.css', ':root:root body .vrm-trad-btn { min-height: 44px !important; min-width: 44px !important; }', '')],
      ['K clé absente en allemand', mut('src/i18n/langues/de/messages.js', '"msg.siteLienTout"', '"msg.siteLienTout_"')],
    ];
    let rouges = 0;
    for (const [nom, f] of M) { const k = await juger(f(S0)); if (k.length) { rouges++; console.log(`  ✅ mutation « ${nom} » : rouge (${k[0]})`); } else console.log(`  ❌ mutation « ${nom} » : reste vert`); }
    if (rouges !== M.length) { console.log(`❌ audit-clic-restes --prouve : ${M.length - rouges} mutation(s) restée(s) verte(s)`); process.exit(1); }
  }
  if (ko.length) { for (const m of ko) console.log('  ❌ ' + m); console.log(`❌ audit-clic-restes : ${ko.length} défaut(s)`); process.exit(1); }
  console.log('✅ audit-clic-restes : tout est vert');
})();
