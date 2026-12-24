// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LES AVIS DE VRAIS CLIENTS (1er déc. 2026, lot avis-clients)
//         node scripts/audit-avis-clients.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : après 30 jours d'abonnement, UNE question 0–10 (+ texte facultatif), une seule fois, « plus tard » une fois ;
// une case d'accord « avec mon prénom » ; l'écran du propriétaire choisit ceux de la page d'accueil — jamais publié sans
// l'accord du client ET le choix de Julien ; isolement strict. EXÉCUTE le vrai api/compte.js (fausse base, faux Stripe) :
//   V1 la question : jamais pendant l'essai, ni avant 30 jours, ni au propriétaire ; 30 jours payés ⇒ posée ;
//   V2 « plus tard » une fois ⇒ 7 jours de silence, puis sans « plus tard » ; une réponse ⇒ plus jamais ;
//   V3 l'avis est rangé dans la ligne de SA session (un owner glissé dans le corps ne décide rien), scellé ;
//   V4 la liste de tous les avis : propriétaire seul (403 sinon) ; un vendeur ne lit que le sien ;
//   V5 « Afficher » exige l'accord du client ; le choix vit dans la ligne du propriétaire ;
//   V6 la page d'accueil : seulement CHOISI ET accepté ET scellé ; une ligne forgée à la main, un avis non choisi, un accord
//      retiré ⇒ absents ; ni identifiant ni e-mail dans la réponse publique ;
//   V7 l'app : la question n'apparaît que sur « demander » ; textes en 5 langues ; branchements.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_AV_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999';
const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test' }, 'aa.bb.B': { id: B, email: 'b@exemple.test' }, 'aa.bb.P': { id: P, email: 'p@exemple.test' } };
const JOUR = 86400000;

async function serveur() {
  let lignes, abos, subs;
  const reset = () => {
    lignes = new Map();
    abos = { [A]: { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A' }, [B]: { statut: 'active', client_stripe: 'cus_B', abonnement_stripe: 'sub_B' } };
    subs = { sub_A: { id: 'sub_A', customer: 'cus_A', status: 'active', start_date: Math.floor((Date.now() - 40 * JOUR) / 1000), trial_end: null, items: { data: [] } },
      sub_B: { id: 'sub_B', customer: 'cus_B', status: 'active', start_date: Math.floor((Date.now() - 45 * JOUR) / 1000), trial_end: null, items: { data: [] } } };
  };
  const rep = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url)), m = o.method || 'GET', h = o.headers || {};
    const qui = JETONS[String(h.Authorization || '').replace('Bearer ', '')];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({}, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: false, proprietaire: qui.id === P, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/vrm_reglages')) return rep(/cle=eq\.proprietaire/.test(u) ? [{ valeur: P }] : []);
    if (u.includes('/rest/v1/abonnements')) return rep(qui && abos[qui.id] ? [abos[qui.id]] : []);
    if (u.includes('/rest/v1/app_data')) {
      if (m === 'POST') { for (const l of JSON.parse(o.body)) lignes.set(l.owner + '|' + l.id, { owner: l.owner, id: l.id, data: l.data, updated_at: l.updated_at }); return rep('', 201); }
      const ow = (/owner=eq\.([^&]+)/.exec(u) || [])[1], id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
      const l = [...lignes.values()].filter((x) => (!ow || x.owner === ow) && (!id || x.id === id));
      const plage = /^(\d+)-(\d+)$/.exec(String(h.Range || ''));   // (17 déc.) comme PostgREST : la plage demandée
      return rep((plage ? l.slice(+plage[1], +plage[2] + 1) : l).map((x) => ({ owner: x.owner, data: x.data })));
    }
    if (u.includes('/rest/v1/')) return rep([]);
    if (u.startsWith('https://api.stripe.com/v1/subscriptions/')) { const id = u.split('/').pop().split('?')[0]; return subs[id] ? rep(subs[id]) : rep({ error: {} }, 404); }
    return rep({}, 404);
  };
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc'; delete process.env.VRM_OWNER_UID;
  let compte;
  try { compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default; } catch (e) { dit(false, 'api/compte.js se charge', e.message); return; }
  const appel = async ({ method = 'GET', jeton = null, corps = null, vue = '' }) => {
    const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.end = () => r;
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps));
    await compte({ method, query: { mode: 'avis', ...(vue ? { vue } : {}) }, headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, async *[Symbol.asyncIterator]() { if (buf) yield buf; } }, r);
    return r;
  };
  const ligneDe = (o) => lignes.get(o + '|avis_client');

  await essaie('V1 question', async () => {
    reset();
    let r = await appel({ jeton: 'aa.bb.A' });
    dit(r.code === 200 && r.corps.demander === true && r.corps.plusTardPossible === true && r.corps.mien === null, 'V1 abonné payé depuis 40 jours : la question est posée (« plus tard » possible)', JSON.stringify(r.corps));
    subs.sub_A.start_date = Math.floor((Date.now() - 20 * JOUR) / 1000);
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'V1b abonné depuis 20 jours : rien', JSON.stringify(r.corps));
    subs.sub_A.start_date = Math.floor((Date.now() - 40 * JOUR) / 1000); subs.sub_A.trial_end = Math.floor((Date.now() - 25 * JOUR) / 1000);
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'V1c les 30 jours comptent à partir de la fin de l’essai', JSON.stringify(r.corps));
    subs.sub_A.trial_end = null; abos[A].statut = 'trialing';
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'V1d pendant l’essai : jamais');
    abos[A].statut = 'active';
    r = await appel({ jeton: 'aa.bb.P' });
    dit(r.corps.demander === false, 'V1e le propriétaire : jamais');
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', note: 11 } });
    dit(r.code === 400 && !ligneDe(A), 'V1f note hors 0–10 : refusée, rien rangé', `HTTP ${r.code}`);
  });

  await essaie('V2 plus tard', async () => {
    reset();
    let r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'plus-tard' } });
    dit(r.code === 200 && ligneDe(A) && ligneDe(A).data.plusTard, 'V2 « plus tard » : rangé');
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'V2b dans les 7 jours : silence');
    const d = ligneDe(A).data; d.plusTard = new Date(Date.now() - 8 * JOUR).toISOString();
    // (le sceau couvre plusTard : on le refait comme le serveur, sinon la ligne serait ignorée — c'est justement V6c)
    const L = await import('file://' + path.join(R, 'api', '_lib', 'avis-clients.js'));
    delete d.sceau; d.sceau = L.sceauAvis(A, d, 'sb_secret_banc');
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === true && r.corps.plusTardPossible === false, 'V2c 8 jours après : redemandée, SANS « plus tard »', JSON.stringify(r.corps));
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'plus-tard' } });
    dit(r.code === 409, 'V2d un second « plus tard » : refusé', `HTTP ${r.code}`);
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', note: 9, texte: 'Gain de temps', accordPrenom: true, prenom: 'Lina', owner: B } });
    dit(r.code === 200 && ligneDe(A) && ligneDe(A).data.note === 9 && !ligneDe(B), 'V3 la réponse est rangée chez SA session (un owner glissé dans le corps ne décide rien)', JSON.stringify([...lignes.keys()]));
    dit(typeof ligneDe(A).data.sceau === 'string' && ligneDe(A).data.sceau.length === 32, 'V3b l’avis est scellé');
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', note: 3 } });
    dit(r.code === 409 && ligneDe(A).data.note === 9, 'V2e une seule fois : une seconde réponse est refusée');
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false && r.corps.mien && r.corps.mien.note === 9 && r.corps.mien.prenom === 'Lina', 'V2f répondu : plus jamais redemandé ; « Mon avis » le relit');
  });

  await essaie('V4-V6 propriétaire et accueil', async () => {
    reset();
    await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', note: 10, texte: 'Indispensable', accordPrenom: true, prenom: 'Lina' } });
    await appel({ method: 'POST', jeton: 'aa.bb.B', corps: { action: 'repondre', note: 6, texte: 'Bien', accordPrenom: false, prenom: 'Bob' } });
    dit(ligneDe(B) && ligneDe(B).data.prenom === null && ligneDe(B).data.accordPrenom === false, 'V3c sans la case cochée : le prénom n’est même pas rangé', JSON.stringify(ligneDe(B) && ligneDe(B).data));
    let r = await appel({ jeton: 'aa.bb.B' });
    dit(r.corps.mien && r.corps.mien.note === 6 && !JSON.stringify(r.corps).includes('Indispensable'), 'V4 un vendeur ne lit que SON avis', JSON.stringify(r.corps));
    r = await appel({ jeton: 'aa.bb.A', vue: 'tous' });
    dit(r.code === 403 && !r.corps.avis, 'V4b la liste de tous les avis : 403 à un vendeur', `HTTP ${r.code}`);
    r = await appel({ vue: 'tous' });
    dit(r.code === 401, 'V4c sans session : 401');
    r = await appel({ jeton: 'aa.bb.P', vue: 'tous' });
    dit(r.code === 200 && r.corps.avis.length === 2 && r.corps.avis.find((a) => a.note === 6).prenom === null, 'V4d le propriétaire lit les deux avis ; le prénom d’un avis sans accord n’est pas montré', JSON.stringify(r.corps.avis));
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'publier', owner: A, publier: true } });
    dit(r.code === 403 && !lignes.get(A + '|avis_publies') && !lignes.get(P + '|avis_publies'), 'V5 « Afficher » : 403 à un vendeur', `HTTP ${r.code}`);
    r = await appel({ method: 'POST', jeton: 'aa.bb.P', corps: { action: 'publier', owner: B, publier: true } });
    dit(r.code === 409 && !lignes.get(P + '|avis_publies'), 'V5b sans l’accord du client : refusé', `HTTP ${r.code}`);
    r = await appel({ vue: 'publics' });
    dit(r.code === 200 && Array.isArray(r.corps.avis) && r.corps.avis.length === 0, 'V6 rien de choisi par Julien : la page d’accueil ne montre rien (même un avis accepté)', JSON.stringify(r.corps));
    r = await appel({ method: 'POST', jeton: 'aa.bb.P', corps: { action: 'publier', owner: A, publier: true } });
    const pub = lignes.get(P + '|avis_publies');
    dit(r.code === 200 && pub && pub.data.liste.includes(A) && !(ligneDe(A).data.publie), 'V5c accord + choix : rangé dans la ligne du PROPRIÉTAIRE, jamais dans celle du client', JSON.stringify(pub && pub.data));
    // Une ligne FORGÉE par B (RLS lui permet d'écrire ses propres lignes) : accord et note, sans sceau ; et Julien la « choisit ».
    lignes.set(B + '|avis_client', { owner: B, id: 'avis_client', data: { note: 10, texte: 'faux', accordPrenom: true, prenom: 'Faux', at: new Date().toISOString() } });
    pub.data.liste.push(B);
    r = await appel({ vue: 'publics' });
    const t = JSON.stringify(r.corps);
    dit(r.code === 200 && r.corps.avis.length === 1 && r.corps.avis[0].prenom === 'Lina' && r.corps.avis[0].note === 10 && !/Faux/.test(t), 'V6b la page d’accueil : l’avis choisi ET accepté ; une ligne forgée (sans sceau) n’apparaît jamais', t);
    const rb = await appel({ jeton: 'aa.bb.B' });
    dit(rb.corps.mien === null && rb.corps.demander === true, 'V6e sa propre ligne forgée n’est pas « son avis » (sceau absent) : la question reste posée', JSON.stringify(rb.corps));
    dit(!t.includes(A) && !t.includes(B) && !/@/.test(t) && !/"at"|owner|"id"/.test(t), 'V6c aucune identité ni date précise dans la réponse publique', t);
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'retirer-accord' } });
    const r2 = await appel({ vue: 'publics' });
    dit(r.code === 200 && r2.corps.avis.length === 0, 'V6d le client retire son accord : son avis quitte la page d’accueil aussitôt', JSON.stringify(r2.corps));
  });
}

async function app() {
  const J = lire('src/avisClients/AvisClients.jsx'), App = lire('src/App.jsx'), C = lire('src/ecrans/Comptabilite.jsx'), RG = lire('src/ecrans/Reglages.jsx');
  dit(/if \(!etat \|\| etat\.demander !== true\) return null;/.test(J), 'V7 la question n’apparaît que si le serveur dit « demander » (pas su ⇒ rien)');
  dit(/prenom: accord \? prenom : ''/.test(J), 'V7b le prénom ne part qu’avec la case cochée');
  dit(/bas=\{!baseKO \? (?:<>)?<QuestionAvisApp\/>(?:<CarteParrainageApp onNav=\{onNav\} masquable\/><\/>)? : null\}/.test(C) && /if \(exempleActif\(\) \|\| !\(AUTH\.user && AUTH\.user\.id\)\) return null;/.test(App), 'V7c Aujourd’hui : la question en bas, jamais dans l’exemple');
  dit(/proprioInst && \{ id:'avis-clients'/.test(RG) && /AUTH\.user && !proprioInst && \{ id:'mon-avis'/.test(RG), 'V7d Paramètres : « Avis des clients » au propriétaire, « Mon avis » aux vendeurs');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/avisClients.js`);
    const manque = [...J.matchAll(/tr\('(avis\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.'))   /* (24 déc.) `'avis.public.' + l.id` : un préfixe, pas une clé */.concat(['avis.mien.lib', 'avis.mien.desc', 'avis.proprio.lib', 'avis.proprio.desc']).filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length && /ecran_avis_clients/.test(lire(`src/i18n/langues/${l}.js`)), `V7e textes ${l}`, manque.join(', '));
  }
}

const MUT = [
  ['sceau ignoré', 'api/_lib/avis-clients.js', "  return d && sceauValable(owner, d, service) ? d : null;", '  return d || null;'],
  ['sceau ignoré (liste)', 'api/_lib/avis-clients.js', " && x.data && sceauValable(x.owner, x.data, service) && ", ' && x.data && '],
  ['publier sans accord', 'api/compte.js', "    if (corps.publier === true && a.d.accordPrenom !== true) return repondre(res, 409, { ok: false, raison: 'sans-accord' });\n", ''],
  ['accueil sans choix de Julien', 'api/_lib/avis-clients.js', 'filter((a) => ch.has(a.owner) && a.d.accordPrenom === true', 'filter((a) => a.d.accordPrenom === true'],
  ['liste ouverte à tous', 'api/compte.js', "    if (!estProprio) return repondre(res, 403, { ok: false, raison: 'proprietaire' });\n  }", '  }'],
  ['question dès le 1er jour', 'api/_lib/avis-clients.js', 'export const JOURS_AVANT_QUESTION = 30;', 'export const JOURS_AVANT_QUESTION = 0;'],
  ['deux « plus tard »', 'api/_lib/avis-clients.js', "? { demander: true, plusTardPossible: false, raison: null } : non('plus-tard');", "? { demander: true, plusTardPossible: true, raison: null } : non('plus-tard');"],
  ['essai compté', 'api/_lib/avis-clients.js', "  if (statut !== 'active' && statut !== 'past_due') return non('abonnement');\n", ''],
  ['prénom rangé sans accord', 'api/_lib/avis-clients.js', 'const prenom = c.accordPrenom === true ? prenomAffichable(c.prenom) : null;', 'const prenom = prenomAffichable(c.prenom);'],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_AV_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── Le serveur (api/compte.js exécuté)'); await serveur();
  console.log('── L’app'); await essaie('app', app);
  console.log(ko ? `❌ audit-avis-clients : ${ok} verts, ${ko} rouge(s)` : `✅ audit-avis-clients : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
