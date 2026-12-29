// ═══════════════════════════════════════════════════════════════════════════
//  LES PAGES DE CONFIANCE TIRÉES DU CODE (24 déc., lot comptes-confiance — Julien, propositions 86 et 89)
//
//  1. public/.well-known/security.txt (RFC 9116) : le contact est CELUI de src/contact.js (`CONTACT_EMAIL`,
//     l'adresse générique de VRM — jamais une adresse personnelle écrite ici), la politique est la page
//     publique /securite, la date d'expiration est posée ICI (`EXPIRE`) : moins d'un an, à renouveler.
//  2. La liste des AUTORISATIONS de l'extension sur /confiance (public/confiance.html, entre les deux
//     marqueurs `autorisations:debut` / `autorisations:fin`) : LUE dans vinted-sync-extension/manifest.json.
//     Chaque autorisation demandée a SA phrase « pourquoi » dans `POURQUOI` (permissions) ou `SITES`
//     (adresses) ; une autorisation du manifeste sans phrase ⇒ ROUGE (on ne publie pas une autorisation
//     qu'on n'explique pas) ; une phrase sans autorisation n'est pas montrée.
//
//  `node scripts/pages-confiance.cjs`            — vérifie (rouge si une page n'est plus celle que le code donne)
//  `node scripts/pages-confiance.cjs --ecrire`   — réécrit les deux morceaux
//  `PAGES_RACINE=<arbre>` : juger un autre arbre.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.PAGES_RACINE || path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };

// ── 1. security.txt ──────────────────────────────────────────────────────────
// Moins d'un an (RFC 9116 §2.5.5) : l'audit rougit 30 jours avant, pour qu'on la renouvelle à temps.
const EXPIRE = '2027-06-24T00:00:00.000Z';
const SITE = 'https://vrm.center';
function contactDuCode() {
  const src = lire('src/contact.js') || '';
  const m = /export\s+const\s+CONTACT_EMAIL\s*=\s*['"]([^'"]*)['"]/.exec(src);
  const e = m ? m[1].trim() : '';
  return /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(e) ? e : '';
}
function securityTxt() {
  const e = contactDuCode();
  if (!e) return null;   // pas de contact posé : pas de fichier (mieux vaut rien qu'une adresse inventée)
  return [
    '# Signaler une faille de sécurité de VRM — voir ' + SITE + '/securite',
    'Contact: mailto:' + e,
    'Expires: ' + EXPIRE,
    'Policy: ' + SITE + '/securite',
    'Preferred-Languages: fr, en',
    'Canonical: ' + SITE + '/.well-known/security.txt',
    '',
  ].join('\n');
}

// ── 2. Les autorisations de l'extension ──────────────────────────────────────
const POURQUOI = {
  cookies: ['Lire la session de tes sites', 'Pour savoir quel compte est ouvert dans ton onglet et agir seulement en son nom. Rien n’est envoyé à un autre site.'],
  storage: ['Garder ses réglages', 'Tes réglages, ses plafonds d’actions et ce qui attend d’être envoyé à VRM, dans ton navigateur.'],
  unlimitedStorage: ['Ne rien perdre d’une longue lecture', 'Un historique de ventes peut être long : il reste dans ton navigateur le temps d’arriver dans VRM.'],
  alarms: ['Se réveiller à l’heure', 'Pour relire tes ventes et respecter les pauses entre deux actions, même quand Chrome endort l’extension.'],
  scripting: ['Lire et remplir les pages de tes sites', 'Sur Vinted, Leboncoin, eBay et Vestiaire seulement, pour lire tes annonces et remplir ce que tu lui demandes.'],
  tabs: ['Retrouver l’onglet de ton site', 'Pour savoir quel onglet est sur Vinted ou Leboncoin, et y travailler sans toucher aux autres.'],
  downloads: ['Enregistrer tes bordereaux', 'Les bordereaux et les fichiers que tu demandes arrivent dans tes téléchargements.'],
  contextMenus: ['Un menu sur son icône', 'Les raccourcis du clic droit sur l’icône de l’extension.'],
  power: ['Garder l’ordinateur éveillé', 'Seulement pendant une série que tu as lancée : l’écran peut s’éteindre, la série continue.'],
  notifications: ['Te prévenir', 'Une vente, un captcha à passer, une série finie : un message de ton ordinateur.'],
  offscreen: ['L’aide à écrire de Chrome', 'Pour utiliser le modèle de langue intégré à Chrome, sur ton ordinateur, sans l’envoyer ailleurs.'],
};
// Les adresses, par famille. `motif` : l'adresse du manifeste ; `nom` : ce que la page montre (jamais un identifiant interne).
const SITES = [
  { cle: 'vinted', motif: /^https:\/\/\*\.vinted\.(?:[a-z]{2,3})\/\*$/, nom: 'Vinted', pourquoi: 'Lire tes annonces, ventes, achats et messages, et faire ce que tu lui demandes, avec la session de ton onglet.' },
  { cle: 'leboncoin', motif: /^https:\/\/\*\.leboncoin\.fr\/\*$/, nom: 'Leboncoin', pourquoi: 'Lire tes annonces et tes ventes, et publier ce que tu lui demandes.' },
  { cle: 'vestiaire', motif: /^https:\/\/\*\.vestiairecollective\.com\/\*$/, nom: 'Vestiaire Collective', pourquoi: 'Lire tes annonces, ventes et « j’aime », et préparer ce que tu lui demandes.' },
  { cle: 'ebay', motif: /^https:\/\/(?:\*\.ebay\.(?:[a-z]{2,3})|i\.ebayimg\.com)\/\*$/, nom: 'eBay', pourquoi: 'Seulement si tu l’autorises : remplir sous tes yeux une annonce que tu prépares, avec ses photos.' },
  { cle: 'images', motif: /^https:\/\/(?:\*\.(?:vinted\.net|amazonaws\.com)|svc-shipping-labels\.s3(?:[.-]eu-central-1)?\.amazonaws\.com)\/\*$/, nom: 'Photos et bordereaux', pourquoi: 'Les photos de tes annonces et les bordereaux PDF que ces sites rangent chez leurs hébergeurs.' },
  { cle: 'transporteurs', motif: /^https:\/\/(?:www\.mondialrelay\.(?:fr|be)|ws\.chronopost\.fr|carrier\.vintedgo\.com)\/\*$/, nom: 'Transporteurs', pourquoi: 'Lire le suivi de tes colis (Mondial Relay, Chronopost, Vinted Go).' },
  { cle: 'vrm', motif: /^https:\/\/(?:vrm\.center|[a-z0-9]{20}\.supabase\.co)\/\*$/, nom: 'VRM', pourquoi: 'Envoyer ce qu’elle lit dans TON espace VRM, et rien ailleurs.' },
  { cle: 'outils', motif: /^https:\/\/(?:\*\.)?(?:getkops\.com|v-tools\.com|kops\.gg|souk\.to)\/\*$/, nom: 'Autres outils de revente', pourquoi: 'Seulement si tu l’autorises : reprendre tes achats depuis un autre outil que tu utilises. Éteint au départ.' },
];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function autorisations() {
  const m = JSON.parse(lire('vinted-sync-extension/manifest.json') || 'null');
  if (!m) return { erreur: 'manifeste illisible' };
  const perms = [...(m.permissions || []), ...(m.optional_permissions || [])];
  const hotes = [...(m.host_permissions || []), ...(m.optional_host_permissions || [])];
  const optionnels = new Set([...(m.optional_permissions || []), ...(m.optional_host_permissions || [])]);
  const sansPhrase = perms.filter((p) => !POURQUOI[p]);
  const familles = new Map();
  const sansFamille = [];
  for (const h of hotes) {
    const f = SITES.find((s) => s.motif.test(h));
    if (!f) { sansFamille.push(h); continue; }
    if (!familles.has(f.cle)) familles.set(f.cle, { f, tous: [], optionnel: true });
    const x = familles.get(f.cle); x.tous.push(h); if (!optionnels.has(h)) x.optionnel = false;
  }
  return { perms, sansPhrase, sansFamille, familles: SITES.filter((s) => familles.has(s.cle)).map((s) => familles.get(s.cle)), version: m.version };
}
function blocAutorisations() {
  const a = autorisations();
  if (a.erreur || a.sansPhrase.length || a.sansFamille.length) return { a, html: null };
  const li = [];
  for (const p of a.perms) li.push(`      <li data-autorisation="${esc(p)}"><b>${esc(POURQUOI[p][0])}</b><span><span class="perm">${esc(p)}</span> · ${esc(POURQUOI[p][1])}</span></li>`);
  for (const x of a.familles) li.push(`      <li data-autorisation-site="${x.f.cle}"${x.optionnel ? ' data-facultative=""' : ''}><b>${esc(x.f.nom)}${x.optionnel ? ' — facultatif' : ''}</b><span>${esc(x.f.pourquoi)}</span></li>`);
  const html = [
    '<!-- autorisations:debut — écrit par le script des pages de confiance, depuis le manifeste ; ne pas modifier à la main -->',
    '  <section data-section="autorisations" aria-labelledby="t-autorisations">',
    '    <h2 id="t-autorisations">Ce que l’extension demande à Chrome</h2>',
    `    <p class="sous">Chaque autorisation de l’extension, et pourquoi. Lue dans l’extension elle-même (version <span data-autorisations-version="">${esc(a.version)}</span>).</p>`,
    '    <ul>',
    ...li,
    '    </ul>',
    '  </section>',
    '  <!-- autorisations:fin -->',
  ].join('\n');
  return { a, html };
}
const RE_BLOC = /<!-- autorisations:debut[\s\S]*?<!-- autorisations:fin -->/;

function verifier({ ecrire = false } = {}) {
  const ennuis = [];
  // security.txt
  const attendu = securityTxt();
  const f = 'public/.well-known/security.txt';
  if (!attendu) ennuis.push('src/contact.js : aucun contact posé, security.txt ne peut pas être écrit');
  else if (lire(f) !== attendu) {
    if (ecrire) { fs.mkdirSync(path.join(R, 'public/.well-known'), { recursive: true }); fs.writeFileSync(path.join(R, f), attendu); }
    else ennuis.push(f + ' n’est pas celui que donne src/contact.js (lance --ecrire)');
  }
  // la page /securite : la même adresse
  const pageS = lire('public/securite.html') || '';
  const RE_C = /<!-- contact:debut -->[\s\S]*?<!-- contact:fin -->/;
  const e = contactDuCode();
  if (!RE_C.test(pageS)) ennuis.push('public/securite.html : marqueurs contact absents');
  else if (e) {
    const voulu = `<!-- contact:debut --><li data-securite-contact=""><b><a href="mailto:${esc(e)}">${esc(e)}</a></b><span>Mets « Sécurité » dans l’objet. En français ou en anglais.</span></li><!-- contact:fin -->`;
    if (RE_C.exec(pageS)[0] !== voulu) {
      if (ecrire) fs.writeFileSync(path.join(R, 'public/securite.html'), pageS.replace(RE_C, () => voulu));
      else ennuis.push('public/securite.html : l’adresse n’est pas celle de src/contact.js (lance --ecrire)');
    }
  }
  // autorisations
  const { a, html } = blocAutorisations();
  if (a.erreur) ennuis.push(a.erreur);
  if (a.sansPhrase && a.sansPhrase.length) ennuis.push('autorisation sans phrase « pourquoi » : ' + a.sansPhrase.join(', '));
  if (a.sansFamille && a.sansFamille.length) ennuis.push('adresse sans phrase « pourquoi » : ' + a.sansFamille.join(', '));
  const page = lire('public/confiance.html') || '';
  if (html) {
    const actuel = (RE_BLOC.exec(page) || [''])[0];
    if (!actuel) ennuis.push('public/confiance.html : marqueurs autorisations absents');
    else if (actuel !== html) {
      if (ecrire) fs.writeFileSync(path.join(R, 'public/confiance.html'), page.replace(RE_BLOC, () => html));
      else ennuis.push('public/confiance.html : la liste des autorisations n’est plus celle du manifeste (lance --ecrire)');
    }
  }
  return ennuis;
}
module.exports = { EXPIRE, securityTxt, contactDuCode, autorisations, blocAutorisations, verifier, POURQUOI, SITES };
if (require.main === module) {
  const ennuis = verifier({ ecrire: process.argv.includes('--ecrire') });
  if (ennuis.length) { for (const e of ennuis) console.log('✗ ' + e); process.exit(1); }
  console.log('✓ security.txt et autorisations : à jour');
}
