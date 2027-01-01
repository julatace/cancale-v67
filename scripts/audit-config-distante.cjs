// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA CONFIGURATION DISTANTE SIGNÉE ET L'AUTO-DIAGNOSTIC (ext. 5.613, `configdistante`, `autodiag`)
//      node scripts/audit-config-distante.cjs [--src background.js] [--mutations]
//
//  Ce qui est EXÉCUTÉ (jamais lu comme du texte) :
//   A. le VRAI background.js dans un vm (`_fond-vm.cjs`), avec une clé de BANC à la place de la clé publique `c1`
//      (une seule ligne changée) :
//      · la configuration SERVIE par api/_lib/config-extension.js passe la vraie règle de forme ;
//      · une configuration bien signée est adoptée : chemins où apprendre, autres noms de champs, statuts, versions
//        minimales ; la requête de commandes reste APPRISE de la page (aucune n'est fabriquée) ;
//      · non signée, signée par une autre clé, charge modifiée, clé inconnue, une écriture (chemin d'écriture, clé
//        « ecritures », « methode »), un autre hôte, un garde-fou ou un plafond, une phrase de statut inconnue, une version
//        plus ancienne, périmée ⇒ refusée, les valeurs intégrées ;
//      · absente (404, 503 sans clé, réseau en panne) ⇒ les valeurs intégrées ;
//      · l'auto-diagnostic : 3 échecs en 24 h ⇒ une panne dans la fiche du navigateur, sans aucune valeur.
//   B. la route serveur (api/_lib/config-extension.js) : 503 sans clé ; avec une clé de banc, une enveloppe que le
//      fond (clé de banc) adopte telle quelle.
//   C. inject.js : la traduction des chemins en expressions (sa fonction `motifCfg`, extraite et exécutée).
//   --mutations : chaque garde est réaffaiblie dans une copie du fond ; l'audit DOIT devenir rouge pour chacune.
//  Aucune donnée réelle (dépôt public) : tout est inventé.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const argv = process.argv;
const SRC = cheminSource(argv);
const INJECT = path.join(path.dirname(SRC), 'inject.js');
const LIB = path.join(RACINE, 'api', '_lib', 'config-extension.js');

const banc = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const autre = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const PUB_BANC = banc.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const signer = (obj, cle = banc.privateKey, id = 'c1', charge = JSON.stringify(obj)) => ({ format: 1, cle: id, charge, sig: crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64') });
const auj = new Date().toISOString().slice(0, 10);
const dans = (j) => new Date(Date.now() + j * 86400000).toISOString().slice(0, 10);
const base = (o = {}) => Object.assign({ format: 1, nom: 'vrm-config-extension', version: 2, emise: auj, expire: dans(60),
  apprendre: { commandes: ['/orders/api/v{n}/me/orders', 'https://api.vinted.fr/sales/api/v{n}/current-user/sales'] },
  champs: { commande: { transaction_id: ['transactionId'], status: ['state_text'] }, listeCommandes: ['orders'] },
  statuts: [{ contient: 'wrapped up nicely', fr: "Commande finalisée - l'acheteur a validé la commande" }],
  versionsMin: { commandes: '5.583.0', futur: '9.0.0' } }, o);
// (22 déc., canal test, ext. 5.748) le fond demande la configuration AVEC l'état du canal test (`&canal=1`).
// (24 déc., train app 7) Le canal test part au train ext : l'extension SERVIE (5.799.0) demande encore l'adresse sans `&canal=1`.
// Le banc suit l'adresse que le fond écrit (l'une ou l'autre), jamais une troisième.
const URL_CONFIG = /mode=config-extension&canal=1/.test(fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8')) ? 'https://vrm.center/api/compte?mode=config-extension&canal=1' : 'https://vrm.center/api/compte?mode=config-extension';

function avecCleBanc(src) {
  const s = fs.readFileSync(src, 'utf8');
  const t = s.replace(/const CONFIG_CLES_PUBLIQUES = Object\.freeze\(\{ c1: '[^']+' \}\);/, `const CONFIG_CLES_PUBLIQUES = Object.freeze({ c1: '${PUB_BANC}' });`);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-config-')), 'background.js');
  fs.writeFileSync(f, t);
  return { f, change: t !== s };
}

async function lancer(src, { bavard = true } = {}) {
  let ok = 0, ko = 0;
  const dit = (bon, quoi, detail) => { if (bon) { ok++; if (bavard) console.log(`  ✅ ${quoi}`); } else { ko++; if (bavard) console.log(`  ❌ ${quoi}${detail !== undefined ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 300) : ''}`); } };
  const SB = avecCleBanc(src);
  const fond = ({ servir = () => ({ status: 404 }), store = {} } = {}) => {
    const F = faireFond({ src: SB.f, store });
    const avant = F.ctx.fetch;
    F.servies = 0;
    F.ctx.fetch = async (u, o) => {
      if (String(u) === URL_CONFIG) {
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
  };
  const charger = async (F) => { try { await F.ctx.configDistante({ attendre: true }); } catch (_) {} await new Promise((r) => setTimeout(r, 5)); };
  const NOUVEAU = '/orders/api/v3/me/orders';
  const connu = (F, p) => { const r = F.g(`cheminCommandesConnu(${JSON.stringify(p)})`); return !!(r && r.ok); };
  const statut = (F, s) => F.g(`statutFrAdapte(${JSON.stringify(s)})`);
  const cmd = (F, el) => F.g(`commandeDeLaNouvelleListe(${JSON.stringify(el)})`);

  if (bavard) console.log('\nA. Le fond (vrai background.js, clé de banc)');
  dit(SB.change, 'A0 la clé publique c1 se remplace par celle du banc (une seule ligne)');
  {
    const F = fond();
    const manque = ['verifierConfig', 'formeConfig', 'configDistante', 'cheminCommandesConnu', 'statutFrAdapte', 'commandeAuxNomsDuCode', 'capacitesDepassees', 'noterPanneLecture', 'pannesPourFiche', 'modeleDeRequete'].filter((n) => F.g(`typeof ${n}`) !== 'function');
    dit(!manque.length, 'A0 la règle de la configuration distante existe dans le fond', manque.join(', '));
    if (manque.length) return { ok, ko };
  }
  // A1 — la configuration servie passe la vraie règle de forme.
  {
    const F = fond();
    const lib = await import(LIB);
    const f = F.ctx.formeConfig(JSON.parse(JSON.stringify(lib.CONFIG_EXTENSION)));
    dit(!!(f && f.config), 'A1 la configuration de api/_lib/config-extension.js passe la vraie règle de l’extension', f);
    dit(f && f.config && f.config.version >= 1 && !!f.config.expire, 'A1 elle porte une version et une date de fin');
  }
  // A2 — absente ⇒ les valeurs intégrées (le code seul).
  for (const [nom, r] of [['404', { status: 404 }], ['503 (clé pas posée)', { status: 503, body: { ok: false, raison: 'cle_absente' } }], ['réseau en panne', { reseau: true }]]) {
    const F = fond({ servir: () => r });
    await charger(F);
    dit(F.g('_config') === null && connu(F, '/escrow-orders/api/v2/current-user/escrow-orders') && !connu(F, NOUVEAU) && statut(F, 'Sale wrapped up nicely') === 'Sale wrapped up nicely' && !F.store.vrmConfigDistante?.env,
      `A2 configuration ${nom} ⇒ valeurs intégrées (le chemin du code connu, rien d’autre ; rien rangé)`, { c: F.g('_config'), diags: F.diags().slice(-200) });
  }
  // A3 — une configuration valide est adoptée.
  {
    const F = fond({ servir: () => ({ status: 200, body: signer(base()) }) });
    dit(!connu(F, NOUVEAU), 'A3 sans configuration, un chemin inconnu du code n’est pas reconnu');
    await charger(F);
    dit(F.servies === 1 && F.store.vrmConfigDistante?.version === 2, 'A3 la configuration signée est lue sur vrm.center et rangée', { servies: F.servies, v: F.store.vrmConfigDistante?.version });
    dit(connu(F, NOUVEAU) && connu(F, '/sales/api/v2/current-user/sales') && !connu(F, '/orders/api/v3/me/orders/123/cancel'), 'A3 les chemins OÙ APPRENDRE sont reconnus (cases traduites ici, rien de plus)');
    const pg = F.store.vrmConfigPage;
    dit(pg && Array.isArray(pg.commandes) && pg.commandes.length === 2 && Object.keys(pg).sort().join(',') === 'commandes,v', 'A3 la page ne reçoit que les chemins où apprendre', pg);
    dit(statut(F, 'Sale wrapped up nicely') === "Commande finalisée - l'acheteur a validé la commande", 'A3 un statut inconnu du code est ramené au français par la configuration');
    dit(statut(F, 'Order completed successfully') === "Commande finalisée - l'acheteur a validé la commande" && statut(F, 'Commande annulée') === 'Commande annulée', 'A3 la table du code passe d’abord ; le français reste tel quel');
    const o = cmd(F, { transactionId: 123456, state_text: 'Sale wrapped up nicely', title: 'x' });
    dit(o && String(o.transaction_id) === '123456' && /finalisée/.test(o.status), 'A3 d’autres noms de champs remplissent les champs du code (même règle ensuite)', o);
    const o2 = cmd(F, { transactionId: 'abc', state_text: 'x' });
    dit(o2 === null, 'A3 la valeur lue par un autre nom passe la règle du code (un n° de transaction invalide est écarté)', o2);
    const o3 = cmd(F, { transaction_id: 111, transactionId: 222, status: 'Payment successful' });
    dit(o3 && String(o3.transaction_id) === '111', 'A3 le nom du code gagne toujours sur un autre nom');
    dit(JSON.stringify(F.g('capacitesDepassees(_config, "5.600.0")')) === '["futur"]' && JSON.stringify(F.g('capacitesDepassees(_config, "5.500.0")')) === '["commandes","futur"]', 'A3 les versions minimales disent « trop ancienne » par capacité');
    // La requête n'est jamais fabriquée : sans modèle appris, rien ; appris de la page ⇒ rejoué tel quel.
    const p0 = await F.ctx.parametresNouvelleListe();
    dit(p0.sold.length === 0 && p0.purchased.length === 0 && JSON.stringify(p0.cles) === '["my_orders","orders"]', 'A3 configuration adoptée mais rien appris de la page ⇒ aucune requête de commandes (règle de la 5.533)', p0);
    await F.ctx.apprendreParametresNouvelleListe('https://api.vinted.fr/orders/api/v3/me/orders?type=sold&per_page=20&page=1');
    const p1 = await F.ctx.parametresNouvelleListe();
    dit(p1.sold.length === 1 && p1.sold[0].chemin === NOUVEAU && p1.sold[0].api === true && JSON.stringify(p1.sold[0].params) === '[["type","sold"],["per_page","20"]]', 'A3 la requête que SA page a envoyée au nouveau chemin est apprise (hôte d’API noté), seule la page changera', p1.sold);
    const m = F.g('modeleDeRequete("https://www.vinted.fr/orders/api/v3/me/orders/5/cancel?type=sold")');
    dit(m === null, 'A3 un sous-chemin (écriture) du chemin appris n’est jamais appris');
    // Relue moins de 6 h après : pas de nouvel appel.
    await F.ctx.configDistante(); await new Promise((r) => setTimeout(r, 5));
    dit(F.servies === 1, 'A3 relue moins de 6 h après : vrm.center n’est pas rappelé', F.servies);
  }
  // A4 — refusées ⇒ rien rangé, les valeurs intégrées.
  const refusees = [
    ['non signée', Object.assign(signer(base()), { sig: undefined }), 'enveloppe'],
    ['signée par une autre clé', signer(base(), autre.privateKey), 'signature'],
    ['charge modifiée après signature', (() => { const e = signer(base()); e.charge = e.charge.replace('"version":2', '"version":3'); return e; })(), 'signature'],
    ['identifiant de clé inconnu', signer(base(), banc.privateKey, 'c9'), 'cle_inconnue'],
    ['clé « __proto__ »', signer(base(), banc.privateKey, '__proto__'), 'cle_inconnue'],
    ['une écriture déclarée (« ecritures »)', signer(base({ ecritures: [{ methode: 'POST', chemin: '/api/v2/items' }] })), 'cle_inconnue'],
    ['une méthode (« methode »)', signer(base({ methode: 'POST' })), 'cle_inconnue'],
    ['un chemin d’écriture (« /send »)', signer(base({ apprendre: { commandes: ['/api/v2/conversations/{n}/send'] } })), 'chemin_ecriture'],
    ['un chemin d’écriture (« /mark_as_shipped »)', signer(base({ apprendre: { commandes: ['/api/v2/transactions/{n}/mark_as_shipped'] } })), 'chemin_ecriture'],
    ['un chemin d’écriture (« /delete »)', signer(base({ apprendre: { commandes: ['/api/v2/items/{n}/delete'] } })), 'chemin_ecriture'],
    ['un autre hôte', signer(base({ apprendre: { commandes: ['https://evil.example/api/v2/orders'] } })), 'hote'],
    ['un hôte qui imite vinted', signer(base({ apprendre: { commandes: ['https://api.vinted.fr.evil.example/api/v2/orders'] } })), 'hote'],
    ['un hôte en http', signer(base({ apprendre: { commandes: ['http://api.vinted.fr/api/v2/orders'] } })), 'hote'],
    ['« // » en tête', signer(base({ apprendre: { commandes: ['//evil.example/api/v2/orders'] } })), 'hote'],
    ['un « .. »', signer(base({ apprendre: { commandes: ['/api/v2/../v3/orders'] } })), 'chemin'],
    ['un « ? »', signer(base({ apprendre: { commandes: ['/api/v2/orders?type=sold'] } })), 'chemin'],
    ['une expression régulière', signer(base({ apprendre: { commandes: ['/api/v2/.*'] } })), 'chemin'],
    ['une page (pas une lecture d’API)', signer(base({ apprendre: { commandes: ['/my_orders/sold'] } })), 'chemin_pas_api'],
    ['un plafond (« plafonds »)', signer(base({ plafonds: { actionsHeure: 500 } })), 'cle_inconnue'],
    ['un garde-fou retiré (« gardes »)', signer(base({ gardes: { captcha: false } })), 'cle_inconnue'],
    ['un champ que le code ne lit pas', signer(base({ champs: { commande: { buyer_email: ['email'] } } })), 'champ_inconnu'],
    ['un nom de champ « __proto__ »', signer(base({ champs: { commande: { status: ['__proto__'] } } })), 'champ_nom'],
    ['une phrase française inconnue des règles', signer(base({ statuts: [{ contient: 'completed', fr: 'Vendue (inventé)' }] })), 'statut_fr'],
    ['une version mal écrite', signer(base({ versionsMin: { commandes: '5.x' } })), 'versions'],
    ['périmée', signer(base({ emise: '2026-01-01', expire: '2026-02-01' })), 'perimee'],
    ['une vie de plus de 200 jours', signer(base({ expire: dans(400) })), 'expire'],
    ['format 2', signer(base({ format: 2 })), 'format'],
    ['charge qui n’est pas du JSON', signer(null, banc.privateKey, 'c1', 'function(){}'), 'json'],
  ];
  for (const [nom, env, raison] of refusees) {
    const F = fond({ servir: () => ({ status: 200, body: env }) });
    await charger(F);
    dit(!F.store.vrmConfigDistante?.env && F.g('_config') === null && !connu(F, NOUVEAU) && F.diags().includes('config_refusee_' + raison),
      `A4 ${nom} ⇒ refusée (« config_refusee_${raison} »), valeurs intégrées`, { rangee: !!F.store.vrmConfigDistante?.env, diags: F.diags().slice(-200) });
  }
  // A5 — jamais de retour en arrière ; rangée abîmée ⇒ intégrée ; panne ⇒ la rangée reste.
  {
    let servie = signer(base({ version: 5 }));
    const F = fond({ servir: () => (servie === 'panne' ? { reseau: true } : { status: 200, body: servie }) });
    await charger(F);
    dit(F.store.vrmConfigDistante?.version === 5 && connu(F, NOUVEAU), 'A5 la configuration n° 5 est rangée');
    servie = signer(base({ version: 4, apprendre: { commandes: ['/autre/api/v{n}/liste'] } }));
    F.store.vrmConfigDistante.at = 0; F.store.vrmConfigDistante.essai = 0;
    await charger(F);
    dit(F.store.vrmConfigDistante?.version === 5 && !connu(F, '/autre/api/v2/liste') && F.diags().includes('config_retour_arriere'), 'A5 une n° 4 (plus ancienne, bien signée) servie ensuite ⇒ refusée, la n° 5 reste');
    servie = 'panne'; F.store.vrmConfigDistante.at = 0; F.store.vrmConfigDistante.essai = 0;
    await charger(F);
    dit(F.store.vrmConfigDistante?.version === 5 && connu(F, NOUVEAU), 'A5 vrm.center injoignable ⇒ la configuration rangée reste');
    const env = signer(base({ version: 6 })); env.charge = env.charge.replace('me/orders', 'xx/orders');
    const G = fond({ store: { vrmConfigDistante: { env, version: 6, at: Date.now() } } });
    await G.ctx.chargerConfig();
    dit(G.g('_config') === null && !connu(G, '/orders/api/v3/xx/orders'), 'A5 une configuration RANGÉE dont la signature ne tient plus ⇒ valeurs intégrées');
  }
  // A6 — l'auto-diagnostic.  (Identifiant long : « 98765 » se lisait dans l'heure elle-même, 1798765…, le 1er janv. vers 1 h 15.)
  {
    const F = fond();
    for (let i = 0; i < 2; i++) await F.ctx.noterPanneLecture('commandes_sold', 404, 'https://www.vinted.fr/api/v2/my_orders?type=sold&page=1&user=40400404998');
    let l = F.ctx.pannesPourFiche(F.store.vrmPannesLecture);
    dit(Array.isArray(l) && l.length === 0, 'A6 deux échecs ⇒ rien de signalé', l);
    await F.ctx.noterPanneLecture('commandes_sold', 404, 'https://www.vinted.fr/api/v2/my_orders?type=sold&page=2&user=40400404998');
    l = F.ctx.pannesPourFiche(F.store.vrmPannesLecture);
    dit(l.length === 1 && l[0].c === 'commandes_sold' && l[0].s === '404' && l[0].p === '/api/v2/my_orders' && l[0].n === 3, 'A6 la 3e fois en 24 h ⇒ signalée : clé, code, chemin', l);
    dit(l.length === 1 && Object.keys(l[0]).sort().join(',') === 'at,c,d,n,p,s,v' && !/40400404998|sold&|user/.test(JSON.stringify(l)), 'A6 aucune valeur : ni paramètre, ni identifiant', l);
    await F.ctx.noterPanneLecture('commandes_liste_sold', 404, '/escrow-orders/api/v2/escrow-orders/123456789/x');
    const p = F.ctx.cheminSansValeur('/escrow-orders/api/v2/escrow-orders/123456789/x');
    dit(p === '/escrow-orders/api/v2/escrow-orders/{n}/x', 'A6 un nombre dans le chemin devient « {n} »', p);
    dit(F.diags().includes('panne_lecture_commandes_sold_404'), 'A6 l’étiquette de diagnostic est posée');
    await F.ctx.panneLectureRevenue('commandes_sold');
    l = F.ctx.pannesPourFiche(F.store.vrmPannesLecture);
    dit(!l.some((x) => x.c === 'commandes_sold'), 'A6 la lecture revenue efface la panne');
  }
  // B — la route serveur.
  {
    const lib = await import(LIB + '?b=' + Date.now());
    let code = 0, corps = null;
    const res = {}; const rep = (r, c, b) => { code = c; corps = b; };
    const avant = process.env.VRM_CONFIG_CLE_PRIVEE;
    delete process.env.VRM_CONFIG_CLE_PRIVEE;
    lib.routeConfigExtension({ method: 'GET' }, res, rep);
    dit(code === 503 && corps && corps.raison === 'cle_absente', 'B1 sans clé posée : 503, rien de signé', corps);
    process.env.VRM_CONFIG_CLE_PRIVEE = banc.privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, '\\n');
    lib.routeConfigExtension({ method: 'GET' }, res, rep);
    dit(code === 200 && corps && corps.cle === 'c1' && typeof corps.sig === 'string', 'B2 avec la clé (PEM à plat) : une enveloppe signée');
    lib.routeConfigExtension({ method: 'POST' }, res, rep);
    dit(code === 405, 'B3 GET seulement');
    if (avant === undefined) delete process.env.VRM_CONFIG_CLE_PRIVEE; else process.env.VRM_CONFIG_CLE_PRIVEE = avant;
    const env = lib.enveloppeConfig(lib.CONFIG_EXTENSION, banc.privateKey);
    const F = fond({ servir: () => ({ status: 200, body: env }) });
    await charger(F);
    dit(F.store.vrmConfigDistante?.version === lib.CONFIG_EXTENSION.version && connu(F, '/escrow-orders/api/v2/current-user/escrow-orders'), 'B4 ce que sert la route est adopté par le fond (même clé)', F.diags().slice(-200));
    const G = fond({ servir: () => ({ status: 200, body: lib.enveloppeConfig(lib.CONFIG_EXTENSION, autre.privateKey) }) });
    await charger(G);
    dit(!G.store.vrmConfigDistante?.env, 'B5 signée par une clé que l’extension ne connaît pas ⇒ refusée');
  }
  // C — inject.js : la traduction des chemins (fonction extraite et exécutée).
  {
    const s = fs.readFileSync(INJECT, 'utf8');
    const seg = /const SEG_CFG = (\/.*\/);/.exec(s), mf = /const motifCfg = \((ch)\) => \{([\s\S]*?)\n  \};/.exec(s);
    let motif = null;
    try { motif = new Function('SEG_CFG', 'ch', mf[2])(); } catch (_) {}
    const f = seg && mf ? (ch) => new Function('SEG_CFG', 'ch', mf[2])(eval(seg[1]), ch) : null;
    dit(!!f, 'C0 inject.js traduit les chemins reçus (motifCfg)');
    if (f) {
      const re = f('/orders/api/v{n}/me/orders');
      dit(re && re.test('/orders/api/v3/me/orders') && !re.test('/orders/api/v3/me/orders/1/cancel') && !re.test('/xorders/api/v3/me/orders'), 'C1 le chemin reconnu exactement, jamais un sous-chemin');
      dit(f('/api/.*') === null && f('https://evil.example/api/v2/x') === null && f('/my_orders/sold') === null, 'C2 une expression, un hôte, une page ⇒ rien');
    }
    void motif;
  }
  return { ok, ko };
}

// Les mutations : chaque garde réaffaiblie dans une copie du fond ⇒ l'audit doit devenir rouge.
const MUTATIONS = [
  ['signature ignorée', "if (!ok) return { raison: 'signature' };\n    let o = null; try { o = JSON.parse(env.charge); } catch (_) { return { raison: 'json' }; }\n    const f = formeConfig(o);", "let o = null; try { o = JSON.parse(env.charge); } catch (_) { return { raison: 'json' }; }\n    const f = formeConfig(o);"],
  ['clés en trop permises', "for (const k of Object.keys(o)) if (!CONFIG_CLES.includes(k)) return { raison: 'cle_inconnue' };", ''],
  ['autre hôte permis', "|| !CONFIG_HOTE.test(u.hostname)) return { raison: 'hote' };", ") return { raison: 'hote' };"],
  ['chemins d’écriture permis', "if (segs.some((s) => CONFIG_MOT_ECRITURE.test(s.replace(/[-_]/g, '_')))) return { raison: 'chemin_ecriture' };", ''],
  ['retour en arrière permis', "if (c && v.config.version < c.version) { noterDiag('config_retour_arriere'); return _config; }", ''],
  ['phrase française libre', "if (!fr.has(s.fr)) return { raison: 'statut_fr' };", ''],
  ['configuration avant le code pour les statuts', "if (fr !== s || !c || !c.statuts.length", "if (!c || !c.statuts.length"],
  ['chemins de la configuration ignorés', "if (c) for (const x of c.apprendre.commandes) if (configMotif(x.chemin).test(p))", "if (false) for (const x of c.apprendre.commandes) if (configMotif(x.chemin).test(p))"],
  ['seuil de panne à 1', 'const PANNE_SEUIL = 3,', 'const PANNE_SEUIL = 1,'],
  ['chemin de panne avec ses paramètres', "try { p = new URL(p, 'https://www.vinted.fr/').pathname; } catch (_) { p = p.split('?')[0]; }", 'p = p;'],
  ['périmée acceptée', "if (f.config.expire && f.config.expire < new Date().toISOString().slice(0, 10)) return { raison: 'perimee' };", ''],
];

(async () => {
  console.log('AUDIT — configuration distante signée et auto-diagnostic (5.613)');
  const r = await lancer(SRC);
  console.log(`\n${r.ok} ✅ · ${r.ko} ❌`);
  let rouge = r.ko > 0;
  if (argv.includes('--mutations')) {
    console.log('\nMutations (chacune DOIT rendre l’audit rouge) :');
    const s = fs.readFileSync(SRC, 'utf8');
    for (const [nom, a, b] of MUTATIONS) {
      if (!s.includes(a)) { console.log(`  ❌ mutation « ${nom} » : texte introuvable`); rouge = true; continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-config-'));
      fs.writeFileSync(path.join(d, 'background.js'), s.replace(a, b));
      fs.copyFileSync(INJECT, path.join(d, 'inject.js'));
      const m = await lancer(path.join(d, 'background.js'), { bavard: false });
      if (m.ko > 0) console.log(`  ✅ « ${nom} » ⇒ rouge (${m.ko} ❌)`); else { console.log(`  ❌ « ${nom} » ⇒ resté vert`); rouge = true; }
    }
  }
  process.exit(rouge ? 1 : 0);
})();
