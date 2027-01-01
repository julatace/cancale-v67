// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE GESTE APPRIS, REJOUÉ (19 déc., ext. 5.722.0 — `gesteappris`)
//        node scripts/bancs/publier-geste-appris.cjs [--src background.js] [--depot vrm-depot-aussi.js] [--prouve]
//
//  Julien : « prépare-moi une extension à part qui va apprendre tous les faits et gestes pour publier une annonce sur
//  Le Bon Coin […] et après tu auras simplement implémenté ça dans VRM pour que VRM apprenne à publier automatiquement ».
//  VRM Apprentie (vrm-apprentie-extension/) enregistre SA publication ; l'app la range dans `vrm_gestes_appris`. Ici, le
//  VRAI background.js (scripts/_fond-vm.cjs) et le VRAI vrm-depot-aussi.js mènent le faux Leboncoin de
//  scripts/bancs/publier-aussi.cjs dans une variante où les libellés NE DISENT RIEN à VRM (« Intitulé », « Votre texte »,
//  « Montant », « Suite › », « Mettre l’annonce en ligne ») — exactement le cas où seul SON geste sait où toucher.
//  Tout est INVENTÉ (le dépôt est public) ; le geste ci-dessous a la forme EXACTE que rend l'enregistreur (G0 le passe
//  par `ficheSure` de vrm-apprentie-extension/regle.js et exige qu'il en ressorte identique).
//   G0  le geste du banc est un geste de l'enregistreur (format, aucune valeur, repères seuls)
//   G1  SANS geste appris : arrêt AVANT « Publier », l'étape nommée, 0 publication (comme avant : rien n'est deviné)
//   G2  AVEC son geste : publiée UNE fois ; titre, description, prix relus égaux à l'article ; « annonce vue » (identifiant)
//   G3  un repère appris qui désigne DEUX éléments est écarté (jamais « le premier ») ⇒ arrêt nommé, 0 publication
//   G4  son bouton final introuvable (repère faux) ⇒ arrêt AVANT, « Publier » nommé, 0 publication, rien de noté
//   G5  les repères gardés : ni la fenêtre de dialogue (mot de passe), ni une option de liste, ni une valeur
//   G6  chez un CLIENT (Leboncoin caché, 30 déc. : « rien de leurs pages n'est capté ni fait ») : 0 publication, rien de noté
//  `--prouve` : chaque règle réaffaiblie doit rougir le banc.  Captures : SHOTS=dossier.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const racine = path.join(__dirname, '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F_SRC = arg('--src', path.join(racine, 'vinted-sync-extension/background.js'));
const F_DEPOT = arg('--depot', path.join(racine, 'vinted-sync-extension/vrm-depot-aussi.js'));

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['apprisIgnore', 'depot', "      if (msg.appris && typeof msg.appris === 'object') appris = msg.appris;", ''],
    ['apprisPremier', 'depot', "      if (l.length !== 1) continue;\n      if (accepte && !accepte(l[0])) continue;", "      if (!l.length) continue;\n      if (accepte && !accepte(l[0])) continue;"],
    ['apprisPasLu', 'src', "    const appris = await lireGesteAppris(site);", "    const appris = null;"],
    ['clientOuvert', 'src', "(sp && plateformeCachee(sp) ? eteinteIci(sp) : Promise.resolve(false))", "Promise.resolve(false)"],
    ['apprisDialogue', 'src', "    if (!sig || sig.dialogue === true) return;", "    if (!sig) return;"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-geste-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    const f = cle === 'src' ? F_SRC : F_DEPOT;
    const txt = fs.readFileSync(f, 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    const fichier = path.join(tmp, nom + '-' + path.basename(f));
    fs.writeFileSync(fichier, txt.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, '--' + cle, fichier, '--' + (cle === 'src' ? 'depot' : 'src'), cle === 'src' ? F_DEPOT : F_SRC],
      { encoding: 'utf8', timeout: 1500000, env: Object.assign({}, process.env, { SHOTS: '' }) });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA RÈGLE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque règle réaffaiblie fait rougir le banc' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

// Le banc de « Publier aussi » prend ses fichiers sur la ligne de commande : on lui passe les nôtres.
process.argv.push('--src', F_SRC, '--depot', F_DEPOT);
const { scenario, IDS, NUMS } = require('./publier-aussi.cjs');
let ko = 0, okN = 0;
const dit = (ok, nom, det) => { if (ok) okN++; else ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || !det ? '' : ' — ' + String(det).slice(0, 700)}`); };
const SHOTS = process.env.SHOTS || '';
const shot = async (pg, nom) => { if (!SHOTS || !pg) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true }).catch(() => {}); };
const publ = async (pg) => (pg ? pg.evaluate(() => ({ n: window.__publications || 0, a: window.__annonce || null })).catch(() => ({ n: -1 })) : { n: 0 });

// ── LE GESTE : la forme que rend VRM Apprentie (repères, genres, attentes ; aucune valeur) ──
const sig = (o) => Object.assign({ dialogue: false }, o);
const suite = (ancre) => ({ action: 'cliquer', genre: 'bouton', attente: { ms: 400 },
  cible: { reperes: [{ par: 'testid', v: 'step-next' }, { par: 'role', role: 'button', nom: 'suite' }, { par: 'texte', v: 'suite' }, { par: 'css', v: 'button[data-testid="step-next"]' }], sig: sig({ tag: 'button', testid: 'step-next', type: 'button', ancre }) } });
function gesteBrut(o = {}) {
  const E = [
    { action: 'page', genre: 'texte', page: 'www.leboncoin.fr/deposer-une-annonce', attente: { ms: 900, navigation: true } },
    { action: 'saisir', genre: 'titre', attente: { ms: 1200 }, saisie: { min: 1, max: 100 },
      cible: { reperes: [{ par: 'name', v: 'champ_a' }, { par: 'id', v: 't' }, { par: 'label', v: 'intitule' }, { par: 'role', role: 'textbox' }, { par: 'css', v: 'input#t' }], sig: sig({ tag: 'input', id: 't', name: 'champ_a', type: 'text', ancre: 'e1' }) } },
    suite('e1'),
    { action: 'cliquer', genre: 'categorie', attente: { ms: 300 }, cible: { reperes: [{ par: 'css', v: 'button[data-rub]' }], sig: sig({ tag: 'button', role: 'radio', ancre: 'e2' }) } },
    { action: 'choisir', genre: 'categorie', attente: { ms: 300 }, cible: { reperes: [{ par: 'css', v: 'div > ul > li:nth-of-type(2)' }], sig: sig({ tag: 'li', role: 'option', ancre: 'e2' }) }, option: { rang: 1 } },
    suite('e2'), suite('e3'), suite('e4'),
    { action: 'saisir', genre: 'description', attente: { ms: 500 }, saisie: { min: 1, max: 4000 },
      cible: { reperes: o.descAmbigue ? [{ par: 'css', v: 'textarea' }] : [{ par: 'name', v: 'champ_b' }, { par: 'id', v: 'd' }, { par: 'label', v: 'votre texte' }, { par: 'css', v: 'textarea#d' }], sig: sig({ tag: 'textarea', id: 'd', name: 'champ_b', ancre: 'e5' }) } },
    suite('e5'),
    { action: 'saisir', genre: 'prix', attente: { ms: 500 }, saisie: { min: 1, max: 6, nombre: true },
      cible: { reperes: [{ par: 'name', v: 'champ_c' }, { par: 'id', v: 'p' }, { par: 'label', v: 'montant' }, { par: 'css', v: 'input#p' }], sig: sig({ tag: 'input', id: 'p', name: 'champ_c', type: 'text', ancre: 'e6' }) } },
    suite('e6'),
    { action: 'envoyer', genre: 'bouton', attente: { ms: 300 },
      cible: { reperes: [{ par: 'testid', v: o.publierFaux ? 'publish-now' : 'submit-ad' }, { par: 'role', role: 'button', nom: 'mettre l annonce en ligne' }, { par: 'css', v: o.publierFaux ? 'button#publish' : 'button#pub' }], sig: sig({ tag: 'button', testid: o.publierFaux ? 'publish-now' : 'submit-ad', type: 'button', ancre: 'e7' }) } },
    // Une fenêtre de connexion après l'envoi (mot de passe) : jamais un repère de dépôt.
    { action: 'saisir', genre: 'sensible', attente: { ms: 500 }, cible: { reperes: [{ par: 'id', v: 'pub' }, { par: 'css', v: 'button#pub' }], sig: sig({ tag: 'input', id: 'pwd', dialogue: true }) } },
    { action: 'cliquer', genre: 'bouton', attente: { ms: 100 }, cible: { reperes: [{ par: 'testid', v: 'confirm-identity' }], sig: sig({ tag: 'button', testid: 'confirm-identity', dialogue: true }) } },
    { action: 'page', genre: 'texte', page: 'www.leboncoin.fr/deposer-une-annonce/confirmation/{id}', attente: { ms: 200, navigation: true } },
  ].map((e, i) => Object.assign({ n: i + 1 }, e));
  return { format: 'vrm-geste-appris', v: 1, site: 'leboncoin', geste: 'publier', id: 'g' + (o.id || 'banc01'), appris: '2026-12-19T10:00:00.000Z', duree: 95, outil: '1.0.0',
    depart: 'www.leboncoin.fr/deposer-une-annonce', etapes: E, requetes: [{ m: 'POST', h: 'api.leboncoin.fr', p: '/api/adsubmit/v2/classifieds', q: [], corps: ['subject:texte', 'price:nombre'], st: 200, reponse: ['ad_id:nombre'] }],
    fin: { envoyer: 13, confirmation: { page: 'www.leboncoin.fr/deposer-une-annonce/confirmation/{id}', titre: 'votre annonce a bien ete deposee', vue: true } }, resume: { etapes: E.length, sensibles: 1 } };
}

// Le geste RANGÉ : ce que l'app range est passé par la règle de l'enregistreur (src/gestesAppris/ecoute.js, `ficheSure`).
const geste = (o = {}) => regleApprentie().ficheSure(gesteBrut(o));
// La règle de l'enregistreur (le même fichier que l'extension à part), chargée comme dans le navigateur.
function regleApprentie() {
  const ctx = { console }; ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(path.join(racine, 'vrm-apprentie-extension/regle.js'), 'utf8'), ctx);
  return ctx.VrmApprentieRegle;
}
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v);

let chromium;
try { ({ chromium } = require('playwright')); } catch (_) { ({ chromium } = require(path.join(racine, 'node_modules', 'playwright'))); }

(async () => {
  // ── G0 ──
  const R = regleApprentie();
  const g = R && R.ficheSure ? R.ficheSure(gesteBrut()) : null;
  const sur = g ? R.ficheSure(g) : null;
  const ecarts = sur ? Object.keys(g).filter((k) => JSON.stringify(canon(g[k])) !== JSON.stringify(canon(sur[k]))) : ['rien'];
  dit(!!sur && !ecarts.length && g.etapes.length === 16 && !/champ_.*"valeur"|"value"/.test(JSON.stringify(g)), 'G0 — le geste rangé est celui de VRM Apprentie : passé par SA règle (`ficheSure`), stable, sans valeur', 'écarts : ' + ecarts.join(', ') + ' ' + JSON.stringify(g && g.etapes && g.etapes[1]));

  const nav = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] } : { args: ['--no-sandbox'] });
  try {
    // ── G5 : les repères gardés par le fond (le même fond que la publication) ──
    try {
      const B = await scenario(nav, { inconnu: true, geste: geste() });
      const r = B.F.ctx.reperesAppris(geste(), 'leboncoin');
      const tous = JSON.stringify(r || {});
      dit(!!r && r.champs && r.champs.titre && r.champs.description && r.champs.prix && !r.champs.categorie && r.continuer.length === 6 && r.publier.length === 1
        && !/pwd|confirm-identity|"par":"role"|"par":"texte"|nth-of-type|"min"|"max"/.test(tous),
      'G5 — gardés : titre, description, prix, 6 « suite », 1 envoi ; écartés : fenêtre de connexion, option de liste, rôle et texte, toute valeur', tous);
      dit(B.F.ctx.reperesAppris(Object.assign(geste(), { site: 'vestiaire' }), 'leboncoin') === null && B.F.ctx.reperesAppris({ format: 'autre' }, 'leboncoin') === null,
        'G5 — un geste d’un autre site ou d’une autre forme n’est jamais pris', '');
      await B.fermer();
    } catch (e) { dit(false, 'G5 — le fond sait lire un geste appris (`reperesAppris`)', String(e).slice(0, 200)); }
    // ── G1 : sans geste ──
    {
      const B = await scenario(nav, { inconnu: true });
      await B.lancer({ ids: [IDS[4]], sites: ['leboncoin'] });
      const job = await B.finJob();
      const s = job && job.articles[0].sites.leboncoin;
      const pg = B.pages.get(B.ouverts[0] && B.ouverts[0].id);
      const pL = await publ(pg);
      await shot(pg, 'geste-1-sans-geste');
      dit(!!s && s.etat === 'arrete' && /\(Continuer\)|\(Titre|\(Publier\)/.test(s.raison) && pL.n === 0, 'G1 — sans geste appris : arrêt AVANT « Publier », l’étape nommée, 0 publication (rien n’est deviné)', JSON.stringify({ s, n: pL.n }));
      await B.fermer();
    }
    // ── G2 : avec SON geste ──
    {
      const B = await scenario(nav, { inconnu: true, geste: geste() });
      const ap = await B.apercu({ ids: [IDS[6]], sites: ['leboncoin'], pct: { leboncoin: 0 } });
      const lb = ((ap.articles[0] || {}).sites || {}).leboncoin || {};
      const v = (c) => ((lb.lignes || []).find((l) => l.champ === c) || {}).site;
      await B.lancer({ ids: [IDS[6]], sites: ['leboncoin'], pct: { leboncoin: 0 } });
      const job = await B.finJob();
      const s = job && job.articles[0].sites.leboncoin;
      const pg = B.pages.get(B.ouverts[0] && B.ouverts[0].id);
      const pL = await publ(pg);
      await shot(pg, 'geste-2-publiee');
      const a = pL.a || {};
      dit(!!s && s.etat === 'publiee' && pL.n === 1, 'G2 — avec SON geste : publiée UNE fois (libellés inconnus, « Suite › », « Mettre l’annonce en ligne »)', JSON.stringify({ s, n: pL.n }));
      dit(a.titre === v('titre') && a.description === v('description') && String(a.prix) === String(v('prix')).replace(/\s*€$/, ''),
        'G2 — titre, description et prix tapés dans les champs DÉSIGNÉS par son geste, égaux à l’article', JSON.stringify({ a, attendu: { t: v('titre'), d: v('description'), p: v('prix') } }));
      dit(!!s && /^\d{6,15}$/.test(String(s.id || '')) && Array.isArray(s.frise) && s.frise.length === 8 && s.frise.every((x) => x.etat === 'fait'), 'G2 — « fait » seulement VU : l’identifiant de l’annonce rendu par le site, chaque étape datée', JSON.stringify(s));
      await B.fermer();
    }
    // ── G3 : un repère qui désigne deux éléments ──
    {
      const B = await scenario(nav, { inconnu: true, geste: geste({ descAmbigue: true }) });
      await B.lancer({ ids: [IDS[8]], sites: ['leboncoin'] });
      const job = await B.finJob();
      const s = job && job.articles[0].sites.leboncoin;
      const pL = await publ(B.pages.get(B.ouverts[0] && B.ouverts[0].id));
      dit(!!s && s.etat === 'arrete' && pL.n === 0 && /description|relecture|Continuer|Publier/i.test(String(s.raison) + JSON.stringify(s.ecarts || '')), 'G3 — repère appris ambigu (deux éléments) : écarté, arrêt nommé, 0 publication', JSON.stringify({ s, n: pL.n }));
      await B.fermer();
    }
    // ── G4 : son bouton final introuvable ──
    {
      const B = await scenario(nav, { inconnu: true, geste: geste({ publierFaux: true }) });
      await B.lancer({ ids: [IDS[10]], sites: ['leboncoin'] });
      const job = await B.finJob();
      const s = job && job.articles[0].sites.leboncoin;
      const pg = B.pages.get(B.ouverts[0] && B.ouverts[0].id);
      const pL = await publ(pg);
      await shot(pg, 'geste-4-publier-introuvable');
      dit(!!s && s.etat === 'arrete' && /Publier/.test(s.raison) && pL.n === 0 && !(B.store.vrmAussiFaits || {})['leboncoin:' + NUMS[10]], 'G4 — son bouton final introuvable : arrêt AVANT, « Publier » nommé, 0 publication, rien de noté', JSON.stringify({ s, n: pL.n }));
      await B.fermer();
    }
    // ── G6 : le même geste, chez un client ──
    {
      const B = await scenario(nav, { inconnu: true, geste: geste(), client: true });
      await B.lancer({ ids: [IDS[6]], sites: ['leboncoin'], pct: { leboncoin: 0 } });
      const job = await B.finJob();
      const s = job && job.articles[0].sites.leboncoin;
      const pL = await publ(B.pages.get(B.ouverts[0] && B.ouverts[0].id));
      dit((!s || s.etat !== 'publiee') && pL.n === 0 && !(B.store.vrmAussiFaits || {})['leboncoin:' + NUMS[6]], 'G6 — chez un client, Leboncoin est « Bientôt » : la page ne reçoit rien, 0 publication, rien de noté', JSON.stringify({ s, n: pL.n }));
      await B.fermer();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} publier-geste-appris : ${okN} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
