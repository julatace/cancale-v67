// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES RECETTES DE LECTURE À DISTANCE (ext. 5.541, `recettes`, chantier F8)
//      node scripts/audit-recettes-distance.cjs [--src background.js] [--trouver vrm-trouver.js]
//
//  Ce qui est EXÉCUTÉ (jamais lu comme du texte) :
//   A. le VRAI background.js dans un vm (`_fond-vm.cjs`), avec une clé de BANC à la place
//      de la clé publique (le reste du fichier tel quel) :
//      · une recette bien signée est rangée, et ses chemins servent APRÈS ceux du code ;
//      · signature fausse, clé inconnue, forme fausse (clé en trop, garde-fou, élément ou
//        champ inconnu, poids hors 1–5, chemin piégé, CSS avec accolade…), version minimale
//        non atteinte, retour à une version plus ancienne, réseau en panne, recette rangée
//        abîmée ⇒ la recette intégrée (le code seul), jamais une recette à moitié lue ;
//      · la recette servie par vrm.center (public/recettes/vinted.json) passe la VRAIE clé ;
//      · l'étape de la page remet à la couche de repérage les ÉLÉMENTS seulement.
//   B. le VRAI vrm-trouver.js dans Chromium : une stratégie de recette trouve un bouton
//      que le code ne reconnaît plus ; `garder`, `seuil` et l'ambiguïté restent ceux du code ;
//      une recette de forme fausse est ignorée entière.
//  Aucune donnée réelle (dépôt public) : tout est inventé.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const argv = process.argv;
const iT = argv.indexOf('--trouver');
const TROUVER = iT > 0 ? path.resolve(argv[iT + 1]) : path.join(RACINE, 'vinted-sync-extension', 'vrm-trouver.js');
const SRC = cheminSource(argv);
const SERVIE = path.join(path.dirname(SRC), '..', 'public', 'recettes', 'vinted.json');

let ok = 0, ko = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail !== undefined ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); } };

// ── La clé de BANC (jamais la vraie) ───────────────────────────────────────
const banc = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const autre = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const PUB_BANC = banc.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const signer = (obj, cle = banc.privateKey, id = 'k1', charge = JSON.stringify(obj)) => ({ format: 1, cle: id, charge, sig: crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64') });
const VERSION = (() => { const m = /const CODE_VERSION = '([\d.]+)'/.exec(fs.readFileSync(SRC, 'utf8')); return m ? m[1] : '0.0.0'; })();
// Une adresse de recette pour « Mes commandes » (Vinted l'aurait encore déplacée) — inventée.
const ADR = (o = {}) => Object.assign({ chemin: '/orders/api/v3/current-user/orders', params: { pg: '{page}', size: '{par_page}', side: '{type}' }, liste: 'data.orders', pagination: 'meta.pagination', par_page: 20, types: { sold: 'seller', purchased: 'buyer' } }, o);
const base = (o = {}) => Object.assign({ format: 1, site: 'vinted', version: 2, ext_min: VERSION, emise: '2026-12-04', elements: {}, champs: { prixTransaction: ['montant_nouveau.valeur'] } }, o);

// Le background avec la clé de banc à la place de la vraie (une seule ligne changée).
const SRC_BANC = (() => {
  const s = fs.readFileSync(SRC, 'utf8');
  const t = s.replace(/const RECETTE_CLES_PUBLIQUES = Object\.freeze\(\{ k1: '[^']+' \}\);/, `const RECETTE_CLES_PUBLIQUES = Object.freeze({ k1: '${PUB_BANC}' });`);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-recettes-')), 'background.js');
  fs.writeFileSync(f, t);
  return { f, change: t !== s };
})();

const URL_RECETTE = 'https://vrm.center/recettes/vinted.json';
function fond({ servir = () => ({ status: 404 }), store = {}, src = SRC_BANC.f } = {}) {
  const F = faireFond({ src, store });
  const avant = F.ctx.fetch;
  F.servies = 0;
  F.ctx.fetch = async (u, o) => {
    if (String(u) === URL_RECETTE) {
      F.servies++;
      const r = servir();
      if (r && r.reseau) throw new TypeError('Failed to fetch');
      const texte = JSON.stringify(r.body === undefined ? {} : r.body);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, headers: { get: () => 'application/json' }, json: async () => JSON.parse(texte), text: async () => texte };
    }
    return avant(u, o);
  };
  F.g = (expr) => { try { return vm.runInContext(expr, F.ctx); } catch (e) { return { __erreur: String(e && e.message) }; } };
  F.diags = () => JSON.stringify(F.store.vrmDiag || F.j.diags || '');
  return F;
}
const aFonction = (F, n) => typeof F.g(`typeof ${n}`) === 'string' && F.g(`typeof ${n}`) === 'function';
const prix = (F, tr) => { const r = F.ctx.prixDeTransaction(tr); return r ? r.montant : null; };
// Tout ce qui est lu de la recette passe par un tour de `recetteVinted({ attendre: true })`.
const charger = async (F) => { try { await F.ctx.recetteVinted({ attendre: true }); } catch (_) {} await new Promise((r) => setTimeout(r, 5)); };

async function partieA() {
  console.log('\nA. Le fond (vrai background.js, clé de banc)');
  dit(SRC_BANC.change, 'A0 la clé publique se remplace par celle du banc (une seule ligne)');
  {
    const F = fond();
    const manque = ['verifierRecette', 'formeRecette', 'recetteVinted', 'cheminsRecette', 'recettePourPage', 'prixDeTransaction'].filter((n) => !aFonction(F, n));
    dit(!manque.length, 'A0 la règle des recettes existe dans le fond', manque.join(', '));
    if (manque.length) return;
  }
  // A1 — la recette SERVIE par vrm.center passe la VRAIE clé et la vraie règle.
  {
    const F = fond({ src: SRC });
    let v = null; try { v = await F.ctx.verifierRecette(JSON.parse(fs.readFileSync(SERVIE, 'utf8'))); } catch (e) { v = { raison: String(e.message) }; }
    dit(!!(v && v.recette), 'A1 public/recettes/vinted.json : signature et forme acceptées par la vraie clé', v);
    let source = null; try { source = JSON.parse(fs.readFileSync(path.join(path.dirname(SERVIE), '..', '..', 'recettes', 'vinted.source.json'), 'utf8')); } catch (_) {}
    let charge = null; try { charge = JSON.parse(JSON.parse(fs.readFileSync(SERVIE, 'utf8')).charge); } catch (_) {}
    dit(!!source && JSON.stringify(source) === JSON.stringify(charge), 'A1 la recette servie est exactement recettes/vinted.source.json (signée après sa dernière modification)');
    const vk = await F.ctx.verifierRecette(signer(base(), banc.privateKey));
    dit(vk && !vk.recette && vk.raison === 'signature', 'A1 une recette signée par une AUTRE clé que la vraie est refusée', vk);
  }
  // A2 — une bonne recette : rangée, et son chemin sert APRÈS ceux du code.
  {
    const F = fond({ servir: () => ({ status: 200, body: signer(base()) }) });
    const tr = { montant_nouveau: { valeur: { amount: '12.5', currency_code: 'EUR' } } };
    dit(prix(F, tr) === null, 'A2 sans recette, un prix à un endroit inconnu du code n’est pas lu (rien n’est deviné)');
    await charger(F);
    dit(F.servies === 1 && F.store.vrmRecetteVinted && F.store.vrmRecetteVinted.version === 2, 'A2 la recette signée est lue sur vrm.center et rangée', { servies: F.servies, rangee: F.store.vrmRecetteVinted && F.store.vrmRecetteVinted.version });
    dit(prix(F, tr) === 12.5, 'A2 avec la recette, le prix est lu au chemin qu’elle donne', prix(F, tr));
    dit(prix(F, { item: { price: { amount: '20' } }, montant_nouveau: { valeur: 30 } }) === 20, 'A2 les chemins du code passent AVANT ceux de la recette');
    dit(prix(F, { montant_nouveau: { valeur: -4 } }) === null && prix(F, { montant_nouveau: { valeur: 'abc' } }) === null, 'A2 la valeur lue par la recette est jugée par la règle du code (un prix > 0)');
    dit(prix(F, { montant_nouveau: Object.create({ valeur: 9 }) }) === null, 'A2 un chemin ne lit jamais une propriété héritée');
    const pg = F.ctx.recettePourPage(F.ctx.recetteVinted && (await F.ctx.recetteVinted()));
    dit(pg === null, 'A2 une recette sans éléments ne pose rien dans la page', pg);
    // Relue moins de 6 h après : aucun nouvel appel.
    await F.ctx.recetteVinted(); await new Promise((r) => setTimeout(r, 5));
    dit(F.servies === 1, 'A2 relue moins de 6 h après : vrm.center n’est pas rappelé', F.servies);
  }
  // A3 — signature fausse, clé inconnue, enveloppe fausse ⇒ la recette intégrée.
  const refusees = [
    ['charge modifiée après signature', (() => { const e = signer(base()); e.charge = e.charge.replace('"version":2', '"version":3'); return e; })(), 'signature'],
    ['signée par une autre clé', signer(base(), autre.privateKey), 'signature'],
    ['identifiant de clé inconnu', signer(base(), banc.privateKey, 'k9'), 'cle_inconnue'],
    ['clé « __proto__ »', signer(base(), banc.privateKey, '__proto__'), 'cle_inconnue'],
    ['enveloppe sans signature', Object.assign(signer(base()), { sig: undefined }), 'enveloppe'],
    ['charge qui n’est pas du JSON', signer(null, banc.privateKey, 'k1', 'function(){}'), 'json'],
  ];
  for (const [nom, env, raison] of refusees) {
    const F = fond({ servir: () => ({ status: 200, body: env }) });
    await charger(F);
    const tr = { montant_nouveau: { valeur: 15 } };
    dit(!F.store.vrmRecetteVinted?.env && prix(F, tr) === null && F.diags().includes('recette_refusee_' + raison), `A3 ${nom} ⇒ rien rangé, la recette intégrée seule (« recette_refusee_${raison} »)`, { rangee: !!F.store.vrmRecetteVinted?.env, prix: prix(F, tr), diags: F.diags().slice(-300) });
  }
  // A4 — la FORME : toute clé hors de la liste blanche refuse la recette ENTIÈRE.
  const st = (o) => ({ cloche: [Object.assign({ poids: 3, testid: ['cloche-neuve'] }, o)] });
  const formes = [
    ['une clé en trop au premier niveau (« plafond »)', base({ plafond: 100 })],
    ['un garde-fou dans un élément (« seuil »)', base({ elements: st({ seuil: 1 }) })],
    ['un garde-fou dans un élément (« garder »)', base({ elements: st({ garder: false }) })],
    ['une expression régulière (« regex »)', base({ elements: st({ regex: '.*' }) })],
    ['un élément que le code ne connaît pas (« acheter »)', base({ elements: { acheter: [{ poids: 3, testid: ['buy'] }] } })],
    ['un poids de 9', base({ elements: st({ poids: 9 }) })],
    ['un poids de 0', base({ elements: st({ poids: 0 }) })],
    ['un poids non entier', base({ elements: st({ poids: 2.5 }) })],
    ['une stratégie sans critère', base({ elements: { cloche: [{ poids: 3 }] } })],
    ['un critère vide', base({ elements: st({ nom: [] }) })],
    ['un texte avec « < »', base({ elements: st({ nom: ['<img src=x>'] }) })],
    ['un CSS avec accolade', base({ elements: st({ css: 'a{color:red}' }) })],
    ['un CSS de 300 caractères', base({ elements: st({ css: 'a'.repeat(300) }) })],
    ['un champ que le code ne connaît pas (« statutVente »)', base({ champs: { statutVente: ['status'] } })],
    ['un chemin « __proto__ »', base({ champs: { prixTransaction: ['__proto__.amount'] } })],
    ['un chemin « constructor »', base({ champs: { prixTransaction: ['item.constructor'] } })],
    ['un chemin à deux points', base({ champs: { prixTransaction: ['item..price'] } })],
    ['un chemin trop profond', base({ champs: { prixTransaction: ['a.b.c.d.e.f.g'] } })],
    ['format 2', base({ format: 2 })],
    ['un autre site', base({ site: 'leboncoin' })],
    ['version 0', base({ version: 0 })],
    ['ext_min mal écrit', base({ ext_min: '5.x' })],
    ['éléments en tableau', base({ elements: [] })],
    ['une adresse que le code ne lit pas (« supprimer »)', base({ adresses: { supprimer: ADR() } })],
    ['une adresse vers un autre site', base({ adresses: { commandes: ADR({ chemin: 'https://evil.example/api/v1/x' }) } })],
    ['une adresse « // »', base({ adresses: { commandes: ADR({ chemin: '//evil.example/api/v1/x' }) } })],
    ['une adresse avec « .. »', base({ adresses: { commandes: ADR({ chemin: '/api/v2/../v3/x' }) } })],
    ['une adresse avec « ? »', base({ adresses: { commandes: ADR({ chemin: '/api/v3/orders?x=1' }) } })],
    ['une méthode (« methode: POST »)', base({ adresses: { commandes: ADR({ methode: 'POST' }) } })],
    ['un paramètre à case inconnue', base({ adresses: { commandes: ADR({ params: { page: '{page}', who: '{uid}' } }) } })],
    ['un paramètre avec « & »', base({ adresses: { commandes: ADR({ params: { page: '{page}', x: 'a&b=c' } }) } })],
    ['une adresse sans {page}', base({ adresses: { commandes: ADR({ params: { size: '{par_page}' } }) } })],
    ['une liste au chemin piégé', base({ adresses: { commandes: ADR({ liste: '__proto__.x' }) } })],
    ['par_page 500', base({ adresses: { commandes: ADR({ par_page: 500 }) } })],
    ['deux côtés au même mot', base({ adresses: { commandes: ADR({ types: { sold: 'x', purchased: 'x' } }) } })],
  ];
  {
    const F = fond();
    for (const [nom, o] of formes) {
      const v = await F.ctx.verifierRecette(signer(o));
      dit(v && !v.recette && typeof v.raison === 'string', `A4 bien signée mais ${nom} ⇒ refusée entière`, v);
    }
    const v = await F.ctx.verifierRecette(signer(base({ elements: { cloche: [{ poids: 5, testid: ['cloche-neuve'], css: 'button.cl', nom: ['alertes'], lien: ['/notifs'], icone: ['bell-2'] }], envoyer: [{ poids: 2, nom: ['poster'] }] } })));
    dit(!!(v && v.recette) && JSON.stringify(Object.keys(v.recette).sort()) === JSON.stringify(['adresses', 'champs', 'elements', 'ext_min', 'version']), 'A4 une recette complète bien formée passe (et seuls ses champs permis sont gardés)', v);
    // Une version d'extension trop ancienne pour la recette.
    const [a, b, c] = VERSION.split('.').map(Number);
    const v2 = await F.ctx.verifierRecette(signer(base({ ext_min: `${a}.${b + 1}.${c}` })));
    dit(v2 && !v2.recette && v2.raison === 'ext_min_pas_atteinte', 'A4 « ext_min » au-dessus de la version installée ⇒ pas appliquée', v2);
  }
  // A5 — jamais de retour en arrière ; réseau en panne ⇒ la recette rangée reste ; rangée abîmée ⇒ intégrée.
  {
    let servie = signer(base({ version: 3, champs: { prixTransaction: ['v3'] } }));
    const F = fond({ servir: () => (servie === 'panne' ? { reseau: true } : servie === '500' ? { status: 500 } : { status: 200, body: servie }) });
    await charger(F);
    dit(F.store.vrmRecetteVinted?.version === 3 && prix(F, { v3: 7 }) === 7, 'A5 la recette n° 3 est rangée');
    servie = signer(base({ version: 2, champs: { prixTransaction: ['v2'] } }));
    F.store.vrmRecetteVinted.at = 0; F.store.vrmRecetteVinted.essai = 0;
    await charger(F);
    dit(F.servies === 2 && F.store.vrmRecetteVinted?.version === 3 && prix(F, { v3: 7 }) === 7 && prix(F, { v2: 7 }) === null && F.diags().includes('recette_retour_arriere'), 'A5 une recette n° 2 (plus ancienne, même bien signée) servie ensuite ⇒ refusée, la n° 3 reste', { servies: F.servies, v: F.store.vrmRecetteVinted?.version });
    for (const p of ['panne', '500']) {
      servie = p; F.store.vrmRecetteVinted.at = 0; F.store.vrmRecetteVinted.essai = 0;
      await charger(F);
      dit(F.store.vrmRecetteVinted?.version === 3 && prix(F, { v3: 7 }) === 7, `A5 vrm.center ${p === 'panne' ? 'injoignable' : 'en erreur 500'} ⇒ la recette rangée reste`);
    }
    // 15 min après un échec : pas de nouvel essai.
    const n = F.servies; await F.ctx.recetteVinted(); await new Promise((r) => setTimeout(r, 5));
    dit(F.servies === n, 'A5 moins de 15 min après un échec, vrm.center n’est pas rappelé', { avant: n, apres: F.servies });
    // La recette rangée abîmée dans le stockage : re-vérifiée au chargement, refusée.
    const G = fond({ store: { vrmRecetteVinted: { env: Object.assign(signer(base({ version: 4, champs: { prixTransaction: ['v4'] } })), { charge: JSON.stringify(base({ version: 4, champs: { prixTransaction: ['v4'] } })).replace('v4', 'xx') }), version: 4, at: Date.now() } } });
    await G.ctx.chargerRecette();
    dit(prix(G, { v4: 7 }) === null && prix(G, { xx: 7 }) === null, 'A5 une recette RANGÉE dont la signature ne tient plus ⇒ la recette intégrée');
    const H = fond({ servir: () => ({ status: 404 }) });
    await charger(H);
    dit(prix(H, { montant_nouveau: { valeur: 5 } }) === null && H.ctx.cheminsRecette('prixTransaction').length === 0, 'A5 aucune recette jamais reçue ⇒ la recette intégrée seule');
  }
  // A6 — la page reçoit les ÉLÉMENTS seulement, et seulement s'il y en a.
  {
    const rec = base({ version: 5, elements: { cloche: [{ poids: 4, testid: ['cloche-neuve'] }] } });
    const F = fond({ servir: () => ({ status: 200, body: signer(rec) }) });
    await charger(F);
    const posees = [];
    F.ctx.__vrmTrouver = { poserRecette: (r) => { posees.push(JSON.parse(JSON.stringify(r))); return true; } };
    F.ctx.__vrmFormulaire = Object.assign(() => ({ ok: true, code: 'banc' }), { __emule: false });
    try { await F.ctx.etapeFormulaireBrute({ vinted_user_id: '111' }, 7, 'lireNotifs', {}); } catch (_) {}
    dit(posees.length >= 1 && JSON.stringify(posees[0]) === JSON.stringify({ version: 5, elements: rec.elements }), 'A6 l’étape de la page remet la recette à la couche de repérage (éléments seulement, aucun chemin, aucune autre donnée)', posees);
    const G = fond();
    const posees2 = [];
    G.ctx.__vrmTrouver = { poserRecette: (r) => { posees2.push(r); return true; } };
    G.ctx.__vrmFormulaire = Object.assign(() => ({ ok: true, code: 'banc' }), { __emule: false });
    try { await G.ctx.etapeFormulaireBrute({ vinted_user_id: '111' }, 7, 'lireNotifs', {}); } catch (_) {}
    dit(posees2.length === 0, 'A6 sans recette, rien de plus n’est injecté dans la page', posees2.length);
  }
}

// ── B. vrm-trouver.js dans Chromium ────────────────────────────────────────
async function partieB() {
  console.log('\nB. La couche de repérage (vrai vrm-trouver.js, Chromium)');
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { dit(false, 'B0 playwright introuvable'); return; }
  const navigateur = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  try {
    const page = await navigateur.newPage({ viewport: { width: 1200, height: 800 } });
    const code = fs.readFileSync(TROUVER, 'utf8');
    const monter = async (html) => { await page.setContent(`<!doctype html><html><body>${html}</body></html>`); await page.addScriptTag({ content: code }); };
    const trouve = (nom) => page.evaluate((n) => { const r = globalThis.__vrmTrouver.trouver(n, {}); return { id: r.el ? r.el.id : null, ambigu: !!r.ambigu, strategie: r.strategie || null }; }, nom);
    const poser = (r) => page.evaluate((x) => (typeof globalThis.__vrmTrouver.poserRecette === 'function' ? globalThis.__vrmTrouver.poserRecette(x) : 'absente'), r);
    const ENTETE = '<header><button id="c1" data-testid="xq-alerte-27"><svg width="20" height="20"><path d="M0 0h20v20H0z"/></svg></button></header><main style="height:600px"></main>';
    await monter(ENTETE);
    dit((await trouve('cloche')).id === null, 'B1 un bouton que Vinted aurait renommé (data-testid inconnu, sans nom) : le code seul ne le trouve pas');
    const p1 = await poser({ version: 2, elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }] } });
    const r1 = await trouve('cloche');
    dit(p1 === true && r1.id === 'c1' && r1.strategie === 'recette', 'B1 avec la recette, il est trouvé (stratégie « recette »)', { p1, r1 });
    // Tous les critères donnés, jamais un seul.
    await poser({ elements: { cloche: [{ poids: 4, testid: ['xq-alerte'], nom: ['autre chose'] }] } });
    dit((await trouve('cloche')).id === null, 'B2 deux critères dans une stratégie : il faut les DEUX');
    await poser({ elements: { cloche: [{ poids: 4, css: 'header button[data-testid^="xq-"]' }] } });
    dit((await trouve('cloche')).id === 'c1', 'B2 un sélecteur CSS de recette reconnaît le bouton');
    // L'ambiguïté reste celle du code : deux boutons ⇒ rien.
    await monter('<header><button id="c1" data-testid="xq-alerte-27"><svg width="20" height="20"></svg></button><button id="c2" data-testid="xq-alerte-28"><svg width="20" height="20"></svg></button></header>');
    await poser({ elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }] } });
    const r3 = await trouve('cloche');
    dit(r3.id === null && r3.ambigu, 'B3 deux candidats au même score ⇒ « ambigu », rien n’est désigné (la règle du code)', r3);
    // `garder` reste celui du code : un bouton dans le pied de page n'est jamais la cloche.
    await monter('<main style="height:900px"></main><footer><button id="c9" data-testid="xq-alerte-27"><svg width="20" height="20"></svg></button></footer>');
    await poser({ elements: { cloche: [{ poids: 5, testid: ['xq-alerte'] }] } });
    dit((await trouve('cloche')).id === null, 'B4 « garder » du code tient : la recette ne fait pas d’un bouton du pied de page la cloche');
    // `seuil` reste celui du code : « Envoyer » demande 5 points, une stratégie de recette à 4 ne suffit pas seule.
    await monter('<form><textarea name="body"></textarea><button id="e1" class="zz-poste">Poster</button></form>');
    await poser({ elements: { envoyer: [{ poids: 1, nom: ['poster'] }] } });
    dit((await trouve('envoyer')).id === null, 'B5 « seuil » du code tient : un poids de recette trop faible ne suffit pas');
    await poser({ elements: { envoyer: [{ poids: 5, nom: ['poster'] }] } });
    dit((await trouve('envoyer')).id === 'e1', 'B5 un poids qui atteint le seuil du code le trouve');
    // Une recette de forme fausse est ignorée ENTIÈRE (même la partie juste).
    await monter(ENTETE);
    for (const [nom, rec] of [
      ['un poids de 9', { elements: { cloche: [{ poids: 9, testid: ['xq-alerte'] }] } }],
      ['un garde-fou « seuil »', { elements: { cloche: [{ poids: 4, testid: ['xq-alerte'], seuil: 0 }] } }],
      ['un élément inconnu à côté d’un juste', { elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }], acheter: [{ poids: 4, nom: ['acheter'] }] } }],
      ['un CSS invalide', { elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }, { poids: 2, css: 'button[[' }] } }],
      ['une fonction', { elements: { cloche: [{ poids: 4, testid: ['xq-alerte'], test: 'el => true' }] } }],
    ]) {
      await poser({ elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }] } });
      const p = await poser(rec);
      dit(p === false && (await trouve('cloche')).id === null, `B6 recette avec ${nom} ⇒ refusée entière, la recette intégrée seule`, p);
    }
    await poser({ elements: { cloche: [{ poids: 4, testid: ['xq-alerte'] }] } });
    await poser(null);
    dit((await trouve('cloche')).id === null, 'B7 « pas de recette » efface la précédente');
  } finally { await navigateur.close(); }
}


// ── C. « Mes commandes » : Vinted déplace l'adresse, la recette signée apporte la nouvelle ─────────────
//    Cas réel du 23 nov. (my_orders ⇒ 404). Ici Vinted la déplace ENCORE : `my_orders` ET l'adresse écrite dans le code
//    (`/escrow-orders/…`) répondent 404 ; la nouvelle (`/orders/api/v3/current-user/orders`, autres paramètres, liste
//    sous `data.orders`, pagination sous `meta.pagination`, côtés « seller »/« buyer ») n'est connue que par la recette.
async function partieC() {
  console.log('\nC. « Mes commandes » déplacée : la nouvelle adresse arrive par une recette signée');
  const UID = '424242', PID = 990001, AVANT = '2026-11-22T10:00:00.000Z', FINAL = 'Commande finalisée';
  const ligne = (tx) => ({ transaction_id: tx, title: 'Ancienne ' + tx, status: FINAL, transaction_user_status: 'completed', date: AVANT, price: { amount: '40.0', currency_code: 'EUR' } });
  const ligneCmd = (type, l) => ({ type, uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: l.length, payload: { my_orders: l, pagination: { total_entries: l.length, total_pages: 1 } } });
  const neuve = (tx, statut = 'Bordereau envoyé') => ({ transaction_id: tx, title: 'Neuve ' + tx, status: statut, transaction_user_status: 'needs_action', date: '2026-12-04T09:00:00+01:00', price: { amount: '55.0', currency_code: 'EUR' } });
  const VENTES = [[neuve(9101), neuve(9102), Object.assign(neuve(0), { transaction_id: null })], [neuve(9103)]];
  const ACHATS = [[neuve(9201, 'Colis au point relais')]];
  function monter({ recette = null, recetteKO = 0, escrowVivant = false, appris = false } = {}) {
    const store = {};
    if (recette) store.vrmRecetteVinted = { env: recette, version: 9, at: Date.now() };
    // 5.533 : les requêtes que SA page a envoyées à `/escrow-orders/…` (modèles appris, valeurs inventées).
    if (appris) store.vrmCmdNouvelleParams = { modeles: { sold: [{ chemin: '/escrow-orders/api/v2/current-user/escrow-orders', params: [['per_page', '20'], ['type', 'sold']], at: Date.now() }], purchased: [{ chemin: '/escrow-orders/api/v2/current-user/escrow-orders', params: [['per_page', '20'], ['type', 'purchased']], at: Date.now() }] } };
    const lignes = {
      [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
      [`harvest_${UID}_orders_sold`]: ligneCmd('orders_sold', [ligne(7001), ligne(7002)]),
      [`harvest_${UID}_orders_purchased`]: ligneCmd('orders_purchased', [ligne(8001)]),
    };
    const F = faireFond({ src: SRC_BANC.f, store, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
      onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
      vinted: (r) => {
        const ch = r.chemin;
        if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
        if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [], pagination: { total_entries: 0, total_pages: 1 } } };
        if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
        if (/^\/escrow-orders\/api\/v2\/current-user\/escrow-orders\?/.test(ch)) {
          if (!escrowVivant) return { status: 404, body: { code: 404 } };
          const t = new URL('https://www.vinted.fr' + ch).searchParams.get('type');
          return { status: 200, body: { my_orders: t === 'sold' ? [neuve(9301)] : [], pagination: { total_pages: 1 } } };
        }
        if (/^\/orders\/api\/v3\/current-user\/orders\?/.test(ch)) {
          if (recetteKO) return { status: recetteKO, body: { code: recetteKO } };
          const u = new URL('https://www.vinted.fr' + ch);
          const pg = Number(u.searchParams.get('pg')) || 0, side = u.searchParams.get('side');
          if (u.searchParams.get('size') !== '20' || !pg) return { status: 400, body: { code: 400 } };
          const pages = side === 'seller' ? VENTES : side === 'buyer' ? ACHATS : null;
          if (!pages) return { status: 400, body: { code: 400 } };
          return { status: 200, body: { data: { orders: pages[pg - 1] || [] }, meta: { pagination: { current_page: pg, total_pages: pages.length } } } };
        }
        if (/\/api\/v2\/inbox/.test(ch)) return { status: 200, body: { conversations: [], pagination: { current_page: 1, total_entries: 0 } } };
        if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
        return { status: 404, body: {} };
      } });
    F.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
    F.tx = (type) => ((((F.lignes[`harvest_${UID}_${type}`] || {}).payload || {}).my_orders) || []).map((o) => String(o.transaction_id));
    F.req = (re) => F.j.vinted.filter((x) => re.test(x.chemin));
    return F;
  }
  const NOUV = /^\/orders\/api\/v3\//;
  const rec = (o = {}) => signer(base({ version: 9, champs: {}, adresses: { commandes: ADR(o) } }));
  {
    const F = monter();
    if (typeof F.ctx.runActiveUnPassage !== 'function') { dit(false, 'C0 la moisson (`runActiveUnPassage`) existe'); return; }
    await F.ctx.runActiveUnPassage();
    dit(F.tx('orders_sold').join(',') === '7001,7002' && F.tx('orders_purchased').join(',') === '8001' && F.req(NOUV).length === 0,
      'C1 sans recette ni modèle appris : `my_orders` à 404 ⇒ rien rangé (rien lu ≠ rien), la nouvelle adresse jamais devinée', { v: F.tx('orders_sold'), nouv: F.req(NOUV).length });
  }
  {
    const F = monter({ recette: rec() });
    await F.ctx.runActiveUnPassage();
    const v = F.tx('orders_sold'), a = F.tx('orders_purchased');
    dit(['9101', '9102', '9103', '7001', '7002'].every((k) => v.includes(k)), 'C2 avec la recette : les ventes sont lues à la nouvelle adresse (2 pages) et FUSIONNÉES', v.join(','));
    dit(a.includes('9201') && a.includes('8001'), 'C2 les achats aussi (côté « buyer » donné par la recette)', a.join(','));
    dit(!v.includes('0') && !v.includes('null'), 'C2 une ligne sans n° de transaction reste écartée (la règle du code)', v.join(','));
    const r = F.req(NOUV);
    dit(r.length === 3 && r.every((x) => x.methode === 'GET' && x.origine === 'page'), 'C2 3 lectures, toutes GET depuis la PAGE (même file, même compte)', r.map((x) => x.methode + ' ' + x.origine + ' ' + x.chemin));
    dit(r.every((x) => /[?&]size=20(&|$)/.test(x.chemin) && /[?&]side=(seller|buyer)(&|$)/.test(x.chemin)), 'C2 avec les paramètres de la recette (taille, côté)', r.map((x) => x.chemin));
    dit(F.j.diags.includes('lecture_commandes_recette_sold') && F.j.diags.includes('lecture_commandes_recette_purchased'), 'C2 la lecture par recette est notée au diagnostic', F.j.diags.filter((d) => /commandes/.test(d)));
    const o = (((F.lignes[`harvest_${UID}_orders_sold`] || {}).payload || {}).my_orders || []).find((x) => String(x.transaction_id) === '9101') || {};
    dit(o.status === 'Bordereau envoyé' && o.price && o.price.amount === '55.0' && !('item_id' in o), 'C2 chaque ligne a la forme de `my_orders` (statut texte, prix objet), aucun `item_id` fabriqué', o);
  }
  {
    const F = monter({ recette: rec(), recetteKO: 404, escrowVivant: true, appris: true });
    await F.ctx.runActiveUnPassage();
    dit(F.tx('orders_sold').includes('9301') && F.req(NOUV).length >= 1, 'C3 l’adresse de la recette répond 404 ⇒ les requêtes apprises de SA page sont rejouées ensuite, et lues', { v: F.tx('orders_sold'), nouv: F.req(NOUV).length });
  }
  {
    const F = monter({ recette: rec(), escrowVivant: true, appris: true });
    await F.ctx.runActiveUnPassage();
    dit(F.tx('orders_sold').includes('9101') && F.req(/escrow-orders/).length === 0, 'C3 la recette a rendu la liste ⇒ les requêtes apprises ne repartent pas (pas de lecture en double)', { v: F.tx('orders_sold'), escrow: F.req(/escrow-orders/).length });
  }
  {
    const F = monter({ recette: rec(), recetteKO: 429 });
    await F.ctx.runActiveUnPassage();
    dit(F.req(NOUV).length === 1 && F.req(/escrow-orders/).length === 0 && F.tx('orders_sold').join(',') === '7001,7002', 'C4 un 429 à la nouvelle adresse arrête la série (frein du code), rien rangé', { nouv: F.req(NOUV).length, escrow: F.req(/escrow-orders/).length });
  }
  {
    const env = rec(); env.charge = env.charge.replace('/orders/api/v3/', '/ordres/api/v3/');
    const F = monter({ recette: env });
    await F.ctx.runActiveUnPassage();
    dit(F.req(/api\/v3/).length === 0 && F.tx('orders_sold').join(',') === '7001,7002', 'C5 recette rangée dont la signature ne tient plus ⇒ son adresse n’est jamais appelée', F.req(/api\/v3/).map((x) => x.chemin));
  }
}
(async () => {
  console.log('Recettes de lecture à distance — ' + path.relative(RACINE, SRC));
  try { await partieA(); } catch (e) { dit(false, 'A planté', e && e.stack); }
  try { await partieB(); } catch (e) { dit(false, 'B planté', e && e.stack); }
  try { await partieC(); } catch (e) { dit(false, 'C planté', e && e.stack); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
