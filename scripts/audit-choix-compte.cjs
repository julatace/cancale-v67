// ════════════════════════════════════════════════════════════════════════════
//  audit-choix-compte — LA règle du choix de compte (4 déc., lot selecteur-comptes)
//  Julien (E-mails, filtre des comptes) : « Une liste comme ça n'est pas possible » — 22 lignes en vrac, pseudos et
//  adresses mêlés, « Compte Vinted · adresse », le même compte deux fois.
//  EXÉCUTE src/choixCompte.js (et la route api/_lib/reception-email.js pour la forme `comptes`) sur des données
//  INVENTÉES à la forme mesurée le 4 déc. (lecture seule, comptes agrégés) : 16 adresses déclarées, 15 reliées par le
//  registre dont 6 non déclarées, 7 déclarées sans compte, 4 reliées à des comptes retirés ⇒ 22 lignes.
//  Juge : chaque compte UNE fois, sous son pseudo, jamais une adresse comme titre ; groupes par site dans l'ordre
//  Vinted · Leboncoin · Vestiaire · eBay ; tri (onglet, actifs, alphabet) ; adresses non reliées à part ; une adresse
//  dont le nom RESSEMBLE à un pseudo n'est pas reliée (identité seulement, §5) ; recherche.
//  `--mutation` : réaffaiblit la règle (dédoublonnage, tri, garde de l'adresse-titre, identité) ⇒ chaque mutation
//  doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'choixCompte.js');

function cas(m) {
  const fautes = [];
  const dit = (c, msg) => { if (!c) fautes.push(msg); };
  // ── 22 adresses à la forme du journal (`adresses: [{ adresse, nom, comptes }]`) ──
  const A = [];
  const pseudos = ['zoe.sneak', 'Alpha_shop', 'bruno-kicks', 'claire75', 'Delta', 'emile_store', 'fanny.v', 'gael', 'hugo_drops', 'ines', 'jules'];
  pseudos.forEach((p, i) => A.push({ adresse: `boite${i}@${i % 2 ? 'icloud.exemple' : 'gmail.exemple'}`, nom: p, comptes: [{ id: String(3150000000 + i), nom: p, existe: true }] }));
  for (let i = 0; i < 4; i++) A.push({ adresse: `ancien${i}@privaterelay.exemple`, nom: 'Compte Vinted', comptes: [{ id: String(3160000000 + i), nom: 'Compte Vinted', existe: false }] });
  for (let i = 0; i < 6; i++) A.push({ adresse: `libre${i}@exemple.test`, nom: '', comptes: [] });
  // Une adresse dont la partie locale est le pseudo d'un compte, mais qu'AUCUNE identité ne relie : jamais rattachée.
  A.push({ adresse: 'zoe.sneak@exemple.test', nom: '', comptes: [] });
  dit(A.length === 22, `fixture : 22 adresses (${A.length})`);

  const { comptes, nonRelies } = m.comptesDesAdresses(A);
  const r = m.rangerComptes(comptes, nonRelies);
  const lignes = r.groupes.flatMap((g) => g.comptes);
  dit(r.groupes.length === 1 && r.groupes[0].site === 'vinted', `E-mails : un groupe Vinted (${r.groupes.map((g) => g.site)})`);
  dit(lignes.length === 11, `E-mails : 11 comptes reliés présents, un par compte (${lignes.length})`);
  dit(lignes.every((c) => c.titre && !/@/.test(c.titre)), 'E-mails : aucun titre de compte n\'est une adresse e-mail');
  dit(lignes.every((c) => /@/.test(c.sousTitre)), 'E-mails : l\'adresse est le sous-titre de chaque compte');
  dit(!lignes.some((c) => /Compte Vinted/.test(c.titre)), 'E-mails : aucun « Compte Vinted » (compte retiré) parmi les comptes');
  dit(r.nonRelies.length === 11, `E-mails : 7 adresses sans compte + 4 de comptes retirés à part (${r.nonRelies.length})`);
  dit(r.nonRelies.filter((a) => a.raison === 'retire').length === 4, 'E-mails : les 4 comptes retirés sont dits « retiré »');
  dit(r.nonRelies.some((a) => a.adresse === 'zoe.sneak@exemple.test'), 'identité : l\'adresse qui RESSEMBLE au pseudo « zoe.sneak » reste non reliée');
  dit(lignes.filter((c) => c.titre === 'zoe.sneak').length === 1, 'identité : le compte « zoe.sneak » une seule fois');
  const titres = lignes.map((c) => c.titre);
  const attendu = [...titres].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true }));
  dit(JSON.stringify(titres) === JSON.stringify(attendu), `tri alphabétique sans casse (${titres.join(', ')})`);
  dit(r.total === 22, `22 lignes en tout, aucune perdue (${r.total})`);
  dit(lignes.every((c) => A.some((a) => a.adresse === c.valeur)), 'la valeur filtrée d\'un compte est SON adresse (la route filtre par adresse)');

  // ── Plusieurs sites, doublons, tri ──
  const multi = m.rangerComptes([
    { id: 'e1', site: 'ebay', nom: 'boutique' }, { id: '9', site: 'vinted', nom: 'zed' }, { id: '7', site: 'vinted', nom: 'abel', actif: false },
    { id: '8', site: 'vinted', nom: 'Marc', connecte: true }, { id: 'l1', site: 'leboncoin', nom: 'Julien' }, { id: 'v1', site: 'vestiaire', nom: 'julien' },
    { id: '9', site: 'vinted', nom: 'zed', n: 4 }, { id: '9', site: 'vinted', nom: 'zed', n: 6 }, { id: 'x', site: 'depop', nom: 'autre' },
    { id: '5', site: 'vinted', nom: 'seul@exemple.test' },
  ]);
  dit(JSON.stringify(multi.groupes.map((g) => g.site)) === JSON.stringify(['vinted', 'leboncoin', 'vestiaire', 'ebay', 'autre']), `ordre des sites (${multi.groupes.map((g) => g.site)})`);
  const v = multi.groupes[0].comptes;
  dit(v.filter((c) => c.id === '9').length === 1, 'un même compte (site + identifiant) n\'apparaît qu\'une fois');
  dit((v.find((c) => c.id === '9') || {}).n === 6, 'deux entrées d\'un compte : le plus grand nombre, jamais une somme');
  dit(v[0].id === '8', `le compte de l'onglet en tête (${v.map((c) => c.id)})`);
  dit(v.map((c) => c.id).indexOf('7') > v.map((c) => c.id).indexOf('9'), 'un compte inactif après les actifs');
  const seul = v.find((c) => c.id === '5');
  dit(seul && seul.titre === '' && seul.sansPseudo && seul.sousTitre === 'seul@exemple.test', 'un « nom » qui est une adresse descend en sous-titre, jamais en titre');
  dit(multi.groupes.find((g) => g.site === 'leboncoin').comptes.length === 1 && multi.groupes.find((g) => g.site === 'vestiaire').comptes.length === 1, 'deux comptes « Julien » de deux sites ne se mêlent jamais');

  // ── Recherche ──
  const f = m.filtrerRangement(r, 'ÉMILE');
  dit(f.groupes.flatMap((g) => g.comptes).length === 1 && f.nonRelies.length === 0, 'recherche sans accents ni casse');
  const f2 = m.filtrerRangement(r, 'privaterelay');
  dit(f2.nonRelies.length === 4 && f2.groupes.length === 0, 'la recherche trouve aussi une adresse non reliée');
  dit(m.SEUIL_RECHERCHE === 8, 'la recherche paraît dès 8 lignes');
  return fautes;
}

async function charger(source) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-cc-')), 'choixCompte.mjs');
  fs.writeFileSync(f, source);
  return import(pathToFileURL(f).href);
}

const MUTATIONS = [
  ['sans dédoublonnage', (s) => s.replace("parCle.set(c.cle, parCle.has(c.cle) ? fusionner(parCle.get(c.cle), c) : c);", "parCle.set(c.cle + Math.random(), c);")],
  ['sans tri', (s) => s.replace('.sort(ordre)', '')],
  ['adresse acceptée comme titre', (s) => s.replace("titre: nom && !nomEstAdresse ? nom : ''", 'titre: nom')],
  ['comptes retirés gardés', (s) => s.replace('c.id != null && c.existe !== false', 'c.id != null')],
  ['relier par ressemblance', (s) => s.replace("} else {\n      nonRelies.push(", "} else if (!(Array.isArray(adresses) && adresses.some((b) => Array.isArray(b.comptes) && b.comptes.some((c) => c && String(c.nom).toLowerCase() === adresse.split('@')[0].toLowerCase())))) {\n      nonRelies.push(")],
  ['sites dans le désordre', (s) => s.replace("['vinted', 'leboncoin', 'vestiaire', 'ebay']", "['ebay', 'vinted', 'leboncoin', 'vestiaire']")],
];

(async () => {
  if (!fs.existsSync(SRC)) { console.log('❌ src/choixCompte.js absent : aucune règle du choix de compte'); process.exit(1); }
  const source = fs.readFileSync(SRC, 'utf8');
  let rouge = 0;
  const m0 = await charger(source);
  const fautes = cas(m0);
  for (const x of fautes) console.log('  ❌ ' + x);
  if (fautes.length) rouge++;
  else console.log('  ✅ la règle : un compte une fois, sous son pseudo, groupé par site, trié ; adresses non reliées à part');

  // La route EXÉCUTÉE (§4.10) : `lireJournalEmail` sur un faux PostgREST à la forme lue (registre `vrm_email_owners`,
  // `main.vinted_account_emails`, `vinted_accounts`) rend, pour chaque adresse, les comptes reliés PAR IDENTITÉ.
  let okRoute = false, raison = '';
  try {
    const { lireJournalEmail } = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'reception-email.js')).href);
    const fetcher = async (url) => {
      const u = new URL(url), id = u.searchParams.get('id') || '';
      let corps = [];
      if (u.pathname.endsWith('/vinted_accounts')) corps = [{ vinted_user_id: 111, login: 'vendeur_un' }];
      else if (id === 'eq.vrm_email_owners') corps = [{ data: { adresses: { 'un@exemple.test': 'x', 'libre@exemple.test': 'x' } } }];
      else if (id === 'eq.main') corps = [{ emails: { 111: 'un@exemple.test', 222: 'ancien@exemple.test' }, labels: {} }];
      return new Response(JSON.stringify(corps), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const j = await lireJournalEmail({ owner: '11111111-1111-1111-1111-111111111111', url: 'https://banc.invalid', headers: {}, fetcher });
    const par = Object.fromEntries((j.adresses || []).map((a) => [a.adresse, a]));
    const un = par['un@exemple.test'], ancien = par['ancien@exemple.test'], libre = par['libre@exemple.test'];
    okRoute = !!(un && JSON.stringify(un.comptes) === JSON.stringify([{ id: '111', nom: 'vendeur_un', existe: true }])
      && ancien && ancien.comptes.length === 1 && ancien.comptes[0].existe === false
      && libre && Array.isArray(libre.comptes) && libre.comptes.length === 0);
    if (okRoute) {
      const c = m0.comptesDesAdresses(j.adresses);
      okRoute = c.comptes.length === 1 && c.comptes[0].nom === 'vendeur_un' && c.nonRelies.length === 2;
      if (!okRoute) raison = 'règle × route : ' + JSON.stringify(c);
    } else raison = JSON.stringify(j.adresses);
  } catch (e) { raison = 'a levé : ' + (e && e.message); }
  console.log((okRoute ? '  ✅ ' : '  ❌ ') + 'la route du journal EXÉCUTÉE rend `comptes: [{ id, nom, existe }]` par adresse (registre vinted_account_emails)' + (okRoute ? '' : ' — ' + raison.slice(0, 300)));
  if (!okRoute) rouge++;

  if (process.argv.includes('--mutation')) {
    for (const [nom, muter] of MUTATIONS) {
      const s2 = muter(source);
      if (s2 === source) { console.log(`  ❌ mutation « ${nom} » : le motif à muter n'existe plus`); rouge++; continue; }
      let f2 = [];
      try { f2 = cas(await charger(s2)); } catch (e) { f2 = ['a levé']; }
      console.log((f2.length ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${f2.length ? 'rouge (' + f2[0] + ')' : 'resterait VERT'}`);
      if (!f2.length) rouge++;
    }
  }
  console.log(rouge ? `❌ audit-choix-compte : ${rouge} rouge(s)` : '✅ audit-choix-compte : tout est vert');
  process.exit(rouge ? 1 : 0);
})();
