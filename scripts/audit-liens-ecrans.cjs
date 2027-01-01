#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — CHAQUE LIEN QUE L'APP ÉCRIT VERS SES ÉCRANS MÈNE À UN ÉCRAN QUI EXISTE (13 déc., fix-liens-13dec)
//      node scripts/audit-liens-ecrans.cjs
// ════════════════════════════════════════════════════════════════════════════
// Des bêta-testeurs ont touché « Voir », « M'y emmener », une ligne de Quoi de neuf, et sont arrivés sur l'ancien tableau
// des ventes saisies à la main (`?tab=sales`), l'ancien Catalogue (`?tab=catalog`), Paramètres à la racine
// (`section=securite`, que la coque ne savait pas ouvrir), Ventes de TOUS les sites (`?tab=ventes&site=ebay`), ou ont lu
// « Paramètres → Affichage → Je vends », « Comptes liés » : des endroits qui n'existent plus. Aucune erreur nulle part.
//
// Ici, sur le CODE (commentaires retirés par esbuild — on juge ce qui s'exécute et s'affiche, pas ce qui se raconte) :
//   A. chaque `?tab=…` écrit dans src/** :
//      · l'écran est dans ONGLETS_LIENS (src/App.jsx) et n'est pas un écran d'avant (sales, catalog) ;
//      · `tab=settings&section=X` : la coque l'ouvre (une ligne `section==='X'` dans `goto`, ou la règle `rangeeDeSection`)
//        et la rangée existe dans Paramètres (src/ecrans/Reglages.jsx) ;
//      · `tab=settings&reglage=X` : liste fermée de la coque (REGLAGES_AIDE, LIENS_PROFONDS) et rangée qui existe ;
//      · `tab=plat_<site>&section=X` : une tâche, ou une place connue (PLACE_SECTION, src/navigationTache.js) ;
//      · `tab=<tâche>&site=<leboncoin|ebay|vestiaire>` : la coque mène à la vue du site (`vueDuSite`), sinon le lien
//        ouvre la tâche de TOUS les sites (le site écrit est perdu).
//   B. chaque nouveauté de Quoi de neuf : l'écran où « Voir » mène VRAIMENT (après `ecranActuel`, si la coque l'applique).
//   C. chaque chemin « Paramètres → X → Y » (ou « Réglages → … ») d'un texte visible en français : il suit l'arbre des
//      Paramètres tel qu'il s'AFFICHE (catégorie, puis sous-page, puis rangée : src/parametres/categoriesV4.js, noms en
//      français) ; la suite, dans le panneau, n'est pas jugée. Un chemin hors de VRM (Windows, iPhone, Vinted, le panneau
//      de l'extension…) n'est pas jugé.
//   D. aucun texte visible ne nomme « Comptes liés » (fondu dans « Mes comptes » le 1er déc.).
// Hors champ, dits : src/nouveautes*.js (l'historique daté, tenu par l'orchestrateur), les langues autres que le français
// (traductions des mêmes clés).
// Un audit ne meurt pas, il rapporte.
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? '\n   → ' + d : ''}`); };
const lire = (rel) => fs.readFileSync(path.join(R, rel), 'utf8');
const imp = (rel) => import(pathToFileURL(path.join(R, rel)).href);

// ── Les fichiers jugés ─────────────────────────────────────────────────────
const AUTRES_LANGUES = /^src\/i18n\/langues\/(en|es|it|de)([-./]|$)/;
const HISTORIQUE = /^src\/nouveautes[^/]*\.js$/;
function fichiers(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) fichiers(p, out);
    else if (/\.(js|jsx)$/.test(e.name)) out.push(path.relative(R, p).split(path.sep).join('/'));
  }
  return out;
}
const sansCommentaires = (rel) => {
  const src = lire(rel);
  try { return esbuild.transformSync(src, { loader: 'jsx', charset: 'utf8', jsx: 'transform', legalComments: 'none', minifyWhitespace: true }).code; }
  catch (e) { return null; }
};

(async () => {
  const app = lire('src/App.jsx');
  // ── ONGLETS_LIENS (src/App.jsx), avec les chemins d'Argent ──
  const mL = /const ONGLETS_LIENS=\[([^\]]*)\]/.exec(app);
  const { CHEMINS_ARGENT } = await imp('src/argent.js');
  const ONGLETS = new Set(mL ? [...mL[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).concat(Object.keys(CHEMINS_ARGENT)) : []);
  dit(ONGLETS.size > 40, `ONGLETS_LIENS relu dans src/App.jsx (${ONGLETS.size} écrans)`);
  // Les alias que `goto` réécrit lui-même (`notifications` ⇒ Paramètres → Notifications).
  for (const a of ['notifications', 'notifs']) if (/t==='notifications'\|\|t==='notifs'/.test(app)) ONGLETS.add(a);
  // Les écrans d'avant : la liste de l'audit (elle ne dépend pas du code jugé).
  const ANCIENS = { sales: 'ventes', catalog: 'garage' };

  // ── Paramètres : les rangées qui existent, leur nom affiché, l'arbre v4 ──
  const cat = await imp('src/parametres/categories.js');
  const v4 = await imp('src/parametres/categoriesV4.js');
  const { REGLAGES_AIDE } = await imp('src/aideEcrans.js');
  const fr = {};
  const dirFr = path.join(SRC, 'i18n', 'langues');
  for (const f of fs.readdirSync(dirFr)) if (/^fr(-[\w]+)?\.js$/.test(f)) Object.assign(fr, (await imp('src/i18n/langues/' + f)).default || {});
  for (const f of fs.readdirSync(path.join(dirFr, 'fr'))) if (f.endsWith('.js')) Object.assign(fr, (await imp('src/i18n/langues/fr/' + f)).default || {});
  const reg = lire('src/ecrans/Reglages.jsx');
  const LIB = {};
  const { L: LIBELLES } = await imp('src/libelles.js');
  for (const m of reg.matchAll(/\{\s*id:\s*'([\w-]+)',[^\n]*?\blib:\s*(?:tr\('([^']+)'\)|'([^']*)'|L\.(\w+))/g)) if (!(m[1] in LIB)) LIB[m[1]] = m[2] ? fr[m[2]] : m[4] ? (LIBELLES[m[4]] && (LIBELLES[m[4]].titre || LIBELLES[m[4]])) : m[3];
  const RANGEES = new Set([...reg.matchAll(/\{\s*id:\s*'([\w-]+)',\s*type:/g)].map((m) => m[1]));
  // (1er janv. 2027) L'ordre de l'écran : NOMS_V4 gagne, sinon `nomme6` (Reglages.jsx, NOMS_6 ⇒ `pm6.lib.<id>`), sinon le libellé.
  const NOMS_6 = new Set([...((/const NOMS_6 = new Set\(\[([^\]]*)\]\)/.exec(reg) || [])[1] || '').matchAll(/'([\w-]+)'/g)].map((m) => m[1]));
  const nomRangee = (id) => (v4.NOMS_V4.includes(id) ? fr['v4.pm.l.' + id] : (NOMS_6.has(id) && fr['pm6.lib.' + id]) || LIB[id]) || null;
  dit(RANGEES.size > 80, `les rangées de Paramètres relues dans src/ecrans/Reglages.jsx (${RANGEES.size})`);

  // L'arbre affiché : catégorie ⇒ { rangées, sous-pages ⇒ rangées } ; « Tout va bien ? » ⇒ ses rangées sœurs.
  // (30 déc., lancement) Les catégories AFFICHÉES : « Mon compte » puis l'ordre v4 (ORDRE_V4) — plus une liste écrite ici, qui gardait
  // une catégorie retirée (« Prix et offres ») et ignorait une nouvelle (« E-mails »). « Données et sécurité » = la catégorie `donnees`.
  const CAT_V4 = Object.fromEntries(['compte', ...v4.ORDRE_V4].map((c4) => [c4, c4 === 'securite-donnees' ? 'donnees' : c4]));
  const nommes = new Set();
  for (const p of Object.values(v4.PAGES_V4)) for (const g of p) for (const id of g.items) { nommes.add(id.replace(/^@/, '')); const sp = id.startsWith('@') ? v4.SOUS_PAGES_V4[id.slice(1)] : null; if (sp) for (const g2 of sp.groupes) for (const x of g2.items) nommes.add(x); }
  for (const l of Object.values(v4.APRES_PANNEAU_V4)) for (const x of l) nommes.add(x);
  // (1er janv. 2027) Les noms qu'on TOUCHE dans une page sans être le libellé d'une rangée : chacun avec la preuve, lue dans le code, qu'il s'affiche
  // (rendus et touchés par scripts/bancs/chemins-aide.cjs). Une preuve qui disparaît ⇒ le chemin redevient rouge.
  const BOUTONS = [
    { cat: 'plateformes', nom: 'eBay', preuve: () => /<span [^\n]*>\{nomDe\(|nomMarqueSite\(id\) \|\|/.test(lire('src/connexions/Connexions.jsx') || '') && /['"]ebay['"]/.test(lire('src/connexions/toutesConnexions.js') || '') && /connecter: 'cxt\.g\.connecter'/.test(lire('src/connexions/Connexions.jsx') || '') },
    { cat: 'notifications', nom: fr['l13.ps.activer'], preuve: () => /tr\('l13\.ps\.activer'\)/.test(reg) },
  ];
  const arbre = {};
  for (const [c4, c] of Object.entries(CAT_V4)) {
    const noeud = { nom: fr['v4.pm.cat.' + c4], rangees: new Map(), pages: new Map() };
    for (const g of v4.PAGES_V4[c4] || []) for (const id of g.items) {
      if (id.startsWith('@')) { const sp = v4.SOUS_PAGES_V4[id.slice(1)]; if (!sp) continue; const r = new Map(); for (const g2 of sp.groupes) for (const x of g2.items) if (nomRangee(x)) r.set(x, nomRangee(x)); noeud.pages.set(fr[sp.titre], r); }
      else if (nomRangee(id)) noeud.rangees.set(id, nomRangee(id));
    }
    // Le filet de dispositionV4 : les rangées de la catégorie qu'aucune page v4 ne nomme, en bas de la catégorie.
    const cc = cat.CATEGORIES.find((x) => x.id === c);
    if (cc) for (const g of cc.groupes) for (const id of g.items) if (!nommes.has(id) && !v4.HORS_LISTE_V4.has(id) && nomRangee(id)) noeud.rangees.set(id, nomRangee(id));
    for (const b of BOUTONS) if (b.cat === c4 && b.preuve()) noeud.rangees.set('bouton:' + b.nom, b.nom);
    arbre[c4] = noeud;
  }
  if (process.env.ARBRE) for (const n of Object.values(arbre)) console.log(`${n.nom} : ${[...n.rangees.values()].join(' · ')}${n.pages.size ? ' || ' + [...n.pages].map(([k, v]) => `${k} → ${[...v.values()].join(' · ')}`).join(' || ') : ''}`);
  const norm = (s) => String(s || '').normalize('NFC').replace(/[«»“”"]/g, '').replace(/[’']/g, '’').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.,;:!]+$/, '').trim().toLowerCase();

  // ═════════════ A. LES `?tab=` ÉCRITS DANS src/ ═════════════
  const tous = fichiers(SRC).filter((f) => !AUTRES_LANGUES.test(f));
  const codes = new Map();
  for (const f of tous) { const c = sansCommentaires(f); if (c == null) { dit(false, `${f} se lit (esbuild)`); continue; } codes.set(f, c); }
  // La coque : quelles sections de Paramètres `goto` sait ouvrir.
  const gotoCode = (/const goto=\(?search\)?=>\{[\s\S]*?goto\(window\.location\.search\);/.exec(codes.get('src/App.jsx') || '') || [''])[0];
  dit(gotoCode.length > 2000, 'la fonction `goto` de la coque relue (src/App.jsx)');
  const sectionsExplicites = new Set([...gotoCode.matchAll(/section\s*===\s*['"]([a-z-]+)['"]/g)].map((m) => m[1]));
  const regleGenerique = /rangeeDeSection\(\s*section\s*\)/.test(gotoCode);
  const siteVue = /vueDuSite\(\s*t\s*,\s*site\s*\)/.test(gotoCode);
  const rangeeDeSection = cat.rangeeDeSection || ((s) => (cat.SECTIONS_ANCIENNES[s] || (cat.LIENS_PROFONDS.includes(s) ? s : null)));
  const SECTION_SPECIALE = { appareils: 'appareils', signalements: 'signalements' };
  const nav = lire('src/navigationTache.js');
  const place = /const PLACE_SECTION = \{([\s\S]*?)\n\};/.exec(nav);
  const PLACE = {};
  if (place) for (const m of place[1].matchAll(/(leboncoin|ebay|vestiaire|vinted):\s*\{([\s\S]*?)\}(?=,\s*\n|\s*,?\s*$)/g)) PLACE[m[1]] = new Set([...m[2].matchAll(/(\w+):\s*\[/g)].map((x) => x[1]));
  dit(Object.keys(PLACE).length >= 2, 'PLACE_SECTION relue (src/navigationTache.js)');
  const TACHES = ['ventes', 'annonces', 'messages', 'achats'];

  const liens = [];
  for (const [f, c] of codes) {
    if (HISTORIQUE.test(f)) continue;
    // Un lien de l'app : `?tab=` en tête de chaîne, ou après « / » (`/?tab=`, `vrm.center/?tab=`). `…/member/1?tab=feedback` est Vinted.
    for (const m of c.matchAll(/(?:["'`]|["'`]\/|vrm\.center\/)\?tab=([^'"`\s<>)\\]*)/g)) {
      const brut = m[1];
      if (!brut || brut.startsWith('$') || brut.includes('…') || /^[A-Z]/.test(brut)) continue;   // dynamique, ou un exemple écrit
      liens.push({ f, brut });
    }
  }
  dit(liens.length > 100, `${liens.length} liens « ?tab= » relus dans src/ (hors commentaires)`);
  const fautes = [];
  for (const { f, brut } of liens) {
    const q = new URLSearchParams('tab=' + brut.replace(/\$\{[^}]*\}/g, '§').replace(/#.*$/, ''));
    const t = q.get('tab'); if (!t || t.includes('§') || t === 'X' || t.includes('…')) continue;
    const ou = `${f} : ?tab=${brut}`;
    if (ANCIENS[t]) { fautes.push(`${ou} — écran d'avant « ${t} » (aujourd'hui : ${ANCIENS[t]})`); continue; }
    if (!ONGLETS.has(t)) { fautes.push(`${ou} — « ${t} » n'est pas dans ONGLETS_LIENS (le lien n'ouvre rien)`); continue; }
    const section = q.get('section'), reglage = q.get('reglage'), site = q.get('site');
    if (t === 'settings' && section && !section.includes('§')) {
      const geree = sectionsExplicites.has(section) || (regleGenerique && rangeeDeSection(section));
      const rg = SECTION_SPECIALE[section] || rangeeDeSection(section);
      if (!geree) fautes.push(`${ou} — la coque ne sait pas ouvrir la section « ${section} » (Paramètres s'ouvre à la racine)`);
      else if (!rg || !RANGEES.has(rg)) fautes.push(`${ou} — la section « ${section} » vise une rangée qui n'existe pas (${rg || '—'})`);
    }
    if (t === 'settings' && reglage && !reglage.includes('§') && reglage !== 'X') {
      const connu = REGLAGES_AIDE.includes(reglage) || cat.LIENS_PROFONDS.includes(reglage);
      const rg = cat.rangeeDuLien(reglage);
      if (!connu) fautes.push(`${ou} — « reglage=${reglage} » hors de la liste fermée de la coque (Paramètres à la racine)`);
      else if (!RANGEES.has(rg)) fautes.push(`${ou} — « reglage=${reglage} » vise une rangée qui n'existe pas (${rg})`);
    }
    const mp = /^plat_(\w+)$/.exec(t);
    if (mp && section && !section.includes('§') && !TACHES.includes(section) && !(PLACE[mp[1]] && PLACE[mp[1]].has(section))) fautes.push(`${ou} — la section « ${section} » est inconnue de ${t} (PLACE_SECTION)`);
    if (TACHES.includes(t) && ['leboncoin', 'ebay', 'vestiaire'].includes(site) && !siteVue) fautes.push(`${ou} — « site=${site} » n'est plus gardé par ${t} : le lien ouvre tous les sites`);
  }
  dit(!fautes.length, 'chaque « ?tab= » de src/ mène à un écran, une section et un site qui existent', fautes.join('\n   → '));

  // ═════════════ B. QUOI DE NEUF : où « Voir » mène VRAIMENT ═════════════
  const { NOUVEAUTES } = await imp('src/nouveautes.js');
  let ecranActuel = (x) => x;
  const quoiDeNeuf = (/function useQuoiDeNeuf\(\)\{[\s\S]*?(?=function [A-Za-z])/.exec(codes.get('src/App.jsx') || '') || [''])[0];
  // La règle n'est comptée que si elle s'applique AUX DEUX listes rendues (`aVoir` : la carte et l'île ; `tout` : Paramètres →
  // Quoi de neuf) : une fonction déclarée mais pas appelée sur la liste ne change rien à l'écran (mutation essayée le 13 déc.).
  const mappeur = (/const ([A-Za-z_$][\w$]*)\s*=\s*\(?[A-Za-z_$][\w$]*\)?\s*=>\s*[A-Za-z_$][\w$]*\.map\([^;]*?ecranActuel\([A-Za-z_$][\w$]*\.tab\)/.exec(quoiDeNeuf) || [])[1];
  const appliqueA = (cle) => { const m = new RegExp(cle + ':\\s*([^\\n]*?)(?:,\\s*(?:aVoir|tout|vues|marquer)\\s*:|\\})').exec(quoiDeNeuf); return !!(m && mappeur && new RegExp('\\b' + mappeur.replace(/\$/g, '\\$') + '\\(').test(m[1])); };
  if (appliqueA('aVoir') && appliqueA('tout') && fs.existsSync(path.join(SRC, 'liensEcrans.js'))) ecranActuel = (await imp('src/liensEcrans.js')).ecranActuel;
  const qdn = NOUVEAUTES.filter((n) => n.tab).map((n) => ({ id: n.id, brut: n.tab, va: ecranActuel(n.tab) }))
    .filter((n) => ANCIENS[n.va] || !ONGLETS.has(n.va)).map((n) => `${n.id} : tab « ${n.brut} » ⇒ ${n.va}${ANCIENS[n.va] ? ' (écran d’avant)' : ' (inconnu)'}`);
  dit(!qdn.length, `chaque « Voir » de Quoi de neuf (${NOUVEAUTES.length} nouveautés) mène à un écran d'aujourd'hui`, qdn.join('\n   → '));
  const brutsAnciens = NOUVEAUTES.filter((n) => ANCIENS[n.tab]).map((n) => n.id);
  if (brutsAnciens.length) console.log(`ℹ️  ${brutsAnciens.length} nouveauté(s) écrite(s) vers un écran d'avant, remise(s) à l'écran d'aujourd'hui par la coque : ${brutsAnciens.join(', ')} (src/nouveautes.js, à corriger par l'orchestrateur)`);

  // ═════════════ C. LES CHEMINS « Paramètres → … » DES TEXTES VISIBLES ═════════════
  // Un chemin hors de VRM n'est pas jugé : la phrase parle d'un autre logiciel, ou « Paramètres » suit une flèche (« Vinted →
  // Paramètres », « panneau de l'extension → Paramètres ») ou une roue (« ⚙︎ Paramètres »).
  // (28 déc.) « Dans Claude : Paramètres → Connecteurs → … » (Brancher Claude) : les Paramètres de l'app Claude, pas de VRM.
  const DEHORS = /Dans Claude :|iPhone|iCloud|icloud|Windows|\bMac\b|Chrome|Orion|Gmail|outlook|Outlook|Yahoo|Batterie|Système|ton nom|Imprimantes|Courrier|vinted\.fr|Vinted →|panneau de l|extension VRM →|Firefox|Safari|Android|eBay\.com|Seller Hub|POP\/IMAP|Boîtes aux lettres|Mise à jour logicielle|sur Vinted|Général →/;
  const chemins = [];
  for (const [f, c] of codes) {
    if (HISTORIQUE.test(f)) continue;
    for (const m of c.matchAll(/(Paramètres|Réglages) [→›]/g)) {   // « › » aussi : le même chemin, une autre flèche
      const i = m.index;
      const avant = c.slice(Math.max(0, i - 160), i);
      const debut = Math.max(avant.lastIndexOf('"'), avant.lastIndexOf("'"), avant.lastIndexOf('`'), avant.lastIndexOf('>'), avant.lastIndexOf('. '));
      const phraseAvant = avant.slice(debut + 1);
      if (/(→|›|⚙︎?|⚙)\s*$/.test(phraseAvant)) continue;
      const apres = c.slice(i, i + 220);
      // Un nom entre guillemets garde sa ponctuation (« Journal : ce que VRM a fait ») : masqué le temps de chercher la fin.
      const fin = apres.replace(/«[^»\n]*»/g, (g) => 'x'.repeat(g.length)).search(/["'`<{}\n]|\.(\s|$)|;|\)|\s:\s|\s—\s|,\s|\(/);
      const texte = (fin < 0 ? apres : apres.slice(0, fin));
      if (DEHORS.test(phraseAvant + texte)) continue;
      chemins.push({ f, texte: texte.trim(), segs: texte.split(/\s*[→›]\s*/).map((s) => s.trim()) });
    }
  }
  dit(chemins.length >= 15, `${chemins.length} chemins « Paramètres → … » relus dans les textes visibles`);
  // Le dernier nom peut continuer la phrase (« … → Mon historique ouvert ») : le nom affiché en est le DÉBUT.
  const egal = (seg, nom, dernier) => { const a = norm(seg), b = norm(nom); return a === b || (dernier && a.startsWith(b + ' ')); };
  const juger = (segs) => {
    if (segs[0] !== 'Paramètres') return `l'écran s'appelle « Paramètres », pas « ${segs[0]} »`;
    const s1 = norm(segs[1]);
    const c = Object.values(arbre).find((n) => norm(n.nom) === s1);
    if (!c) return `« ${segs[1]} » n'est pas une catégorie de Paramètres (${Object.values(arbre).map((n) => n.nom).join(', ')})`;
    if (segs.length < 3 || !norm(segs[2])) return null;
    const s2 = norm(segs[2]);
    if ([...c.rangees.values()].some((n) => egal(segs[2], n, segs.length === 3))) return null;
    const page = [...c.pages.entries()].find(([n]) => norm(n) === s2);
    if (page) {
      if (segs.length < 4 || !norm(segs[3])) return null;
      return [...page[1].values()].some((n) => egal(segs[3], n, segs.length === 4)) ? null : `« ${segs[3]} » n'est pas dans ${c.nom} → ${page[0]} (${[...page[1].values()].join(', ')})`;
    }
    return `« ${segs[2]} » n'est pas dans ${c.nom} (${[...c.rangees.values(), ...c.pages.keys()].join(', ')})`;
  };
  const fauxChemins = [];
  // UNE exception nommée, jamais une famille : la règle des erreurs de connexion (src/auth/erreursOAuth.js) a sa copie
  // EXACTE dans l'extension (vinted-sync-extension/background.js, audit-connexions-oauth R0) ; la corriger demande une
  // version d'extension (manifeste, zip, EXT_ATTENDUE), hors de ce lot. Le chemin reste DIT ici (⚠️), et l'exception se
  // retire d'elle-même : le jour où le texte change, elle ne correspond plus à rien et la ligne rougit.
  // (31 déc.) src/relierBoite.js n'est plus recopié dans l'extension (l'onglet E-mails est parti dans l'app) : son chemin est corrigé
  // (« Paramètres → E-mails → Ma boîte e-mail ») et jugé comme les autres — l'exception du 30 déc. est retirée.
  const ATTENDU_EXTENSION = [{ f: 'src/auth/erreursOAuth.js', texte: 'Paramètres → Supprimer mon compte' }];
  const exceptionVue = new Set();
  for (const ch of chemins) {
    const e = juger(ch.segs); if (!e) continue;
    const x = ATTENDU_EXTENSION.findIndex((a) => a.f === ch.f && a.texte === ch.texte);
    if (x >= 0) { exceptionVue.add(x); console.log(`⚠️  ${ch.f} : « ${ch.texte} » — ${e} (copie de l'extension : à corriger avec sa prochaine version)`); continue; }
    fauxChemins.push(`${ch.f} : « ${ch.texte} » — ${e}`);
  }
  dit(exceptionVue.size === ATTENDU_EXTENSION.length, 'l’exception « copie de l’extension » désigne encore un chemin faux (sinon : la retirer)', ATTENDU_EXTENSION.filter((_, i) => !exceptionVue.has(i)).map((a) => `${a.f} : « ${a.texte} »`).join('\n   → '));
  dit(!fauxChemins.length, 'chaque chemin « Paramètres → … » nomme ce qui s’affiche (catégorie, sous-page, rangée)', fauxChemins.join('\n   → '));

  // ═════════════ D. « Comptes liés » ═════════════
  const lies = [];
  for (const [f, c] of codes) { if (HISTORIQUE.test(f)) continue; for (const m of c.matchAll(/Comptes liés/g)) lies.push(`${f} : « ${c.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ')} »`); }
  dit(!lies.length, 'aucun texte visible ne nomme « Comptes liés » (l’écran s’appelle « Mes comptes »)', lies.join('\n   → '));

  console.log(`\n${ko ? '❌' : '✅'} audit-liens-ecrans : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ l’audit s’exécute —', e && e.stack || e); process.exit(1); });
