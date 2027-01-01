// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA PREMIÈRE CONNEXION » (7 déc., fix-premiere-connexion).
//
//  Sur un navigateur neuf, la première session appelait `ensureLocalOwner(uid)` : aucun
//  propriétaire noté ⇒ `wipeLocalData` effaçait TOUT, y compris ce que la personne venait de
//  poser sur l'écran de connexion (la langue choisie, le prénom tapé, le code du lien de
//  parrainage). Et l'inscription envoyait la langue du navigateur ('fr' ou 'en' seulement),
//  et les erreurs de connexion et l'écran du code étaient écrits en français en dur.
//
//  Le VRAI code (App.jsx, src/ecrans/Connexion.jsx, lus bruts) est EXÉCUTÉ dans un `vm` :
//   P1 première session de ce navigateur (aucun propriétaire) : langue, langue notée, prénom,
//      parrain, partenaire RESTENT ; toute autre donnée part ; le propriétaire est noté ;
//   P2 un AUTRE vendeur était là : tout part, les clés « d'avant compte » comprises (cloisonnement) ;
//   P3 le même vendeur : rien ne part ;
//   S1 l'inscription envoie la langue AFFICHÉE (it, de, es…) et le prénom tapé sur le compte,
//      et toujours le code parrain gardé ;
//   S2 le prénom rangé sur le compte est repris quand l'appareil n'en a aucun, jamais par-dessus le sien ;
//   S3 le prénom tapé est rangé TOUT DE SUITE (pas seulement par la sauvegarde différée) ;
//   T  chaque erreur de connexion, d'inscription, de lien collé et du code de double vérification
//      passe par `tr()` (un `tr` témoin qui rend « ⟦clé⟧ » : une phrase française en dur se voit).
//  `--prouve` : chaque mutation (réaffaiblir la règle) doit rendre l'audit ROUGE.
//  `AUDIT_RACINE=<arbre>` : juge un autre arbre (ex. origin/main extrait par `git archive`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

const MUTATIONS = {
  'efface-avant-compte': ['src/App.jsx', 'if (prev !== uid) wipeLocalData(prev == null);', 'if (prev !== uid) wipeLocalData();'],
  'garde-chez-autre': ['src/App.jsx', 'if (prev !== uid) wipeLocalData(prev == null);', 'if (prev !== uid) wipeLocalData(true);'],
  'langue-navigateur': ['src/ecrans/Connexion.jsx', 'return LANGUES_COMPTE.includes(l) ? l : langueNavigateur(); };', 'return langueNavigateur(); };'],
  'sans-prenom': ['src/ecrans/Connexion.jsx', '...(p ? { prenom: p } : {}), ', ''],
  'prenom-par-dessus': ['src/App.jsx', "if (!String(load('vrm_prenom', '') || '').trim()) save('vrm_prenom', p);", "save('vrm_prenom', p);"],
  'pays-devine-envoye': ['src/ecrans/Connexion.jsx', "authSignUp(email, pw, '', null, majeur", "authSignUp(email, pw, '', paysDevine(), majeur"],
  'mfa-en-dur': ['src/App.jsx', "const MFA_TROP = () => tr('cx.mfa.trop');", "const MFA_TROP = () => 'Trop d’essais d’un coup.';"],
  'connexion-en-dur': ['src/ecrans/Connexion.jsx', "return { ok: false, error: tr('cx.in.incorrect') };", "return { ok: false, error: 'E-mail ou mot de passe incorrect.' };"],
};

if (process.argv.includes('--prouve')) {
  let ok = true;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'ROUGE' : 'reste vert (le contrôle ne la voit pas)'}`);
    if (!rouge) ok = false;
  }
  console.log(ok ? '\n✅ audit-premiere-connexion --prouve : chaque mutation rougit' : '\n❌ une mutation passe inaperçue');
  process.exit(ok ? 0 : 1);
}

let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const lire = (rel) => {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  if (MUT && MUTATIONS[MUT] && MUTATIONS[MUT][0] === rel) {
    const [, a, b] = MUTATIONS[MUT];
    if (!t.includes(a)) { console.log(`❌ mutation « ${MUT} » : texte introuvable`); process.exit(2); }
    t = t.replace(a, b);
  }
  return t;
};
const APP = lire('src/App.jsx');
const CX = lire('src/ecrans/Connexion.jsx');
const entre = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j); };
const stockage = (init) => {
  const m = new Map(Object.entries(init));
  return { _m: m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
};
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String(e && e.message).slice(0, 160)); } };
const TEMOIN = (k) => '⟦' + k + '⟧';

(async () => {
  // ── P. Le ménage à la première session ────────────────────────────────────
  console.log('── P. Première session : ce qui reste, ce qui part');
  const bloc = entre(APP, 'const KEEP_ON_SWITCH', '// (8 nov., CI verte)');
  const avant = {
    vrm_langue: '"it"', vrm_langue_detectee: '{"l":"it","at":"2026-12-07T08:00:00Z"}', vrm_prenom: '"Giulia"',
    vrm_parrain_code: 'ABCDEFGH', vrm_parrain_montrer: '1', vrm_partenaire_code: 'LEO',
    vrm_x: '"une donnée"', vinted_inventory: '[1,2]', vinted_dark: 'true', autre_site: 'garde',
  };
  const AVANT_COMPTE = ['vrm_langue', 'vrm_langue_detectee', 'vrm_prenom', 'vrm_parrain_code', 'vrm_parrain_montrer', 'vrm_partenaire_code'];
  const menage = (prev, uid) => {
    const ls = stockage({ ...avant, ...(prev ? { vrm_local_owner: prev } : {}) });
    const ctx = vm.createContext({ localStorage: ls, sessionStorage: stockage({}), SESSION_KEY: 'vrm_session', CACHE_QR: 'q', CACHE_PDF: 'p',
      oublierPhotosHl: () => {}, effacerCopies: () => {}, effacerCoffre: () => {}, effacerCopiesEcrans: () => {}, _acctCache: {}, Object, JSON, String });
    vm.runInContext(bloc + ';globalThis.__owner = ensureLocalOwner;', ctx);
    ctx.__owner(uid);
    return ls;
  };
  if (!bloc) dit(false, 'le bloc `KEEP_ON_SWITCH … ensureLocalOwner` est trouvé dans App.jsx', 'introuvable');
  else {
    await essaie('P1', () => {
      const ls = menage(null, 'U1');
      const perdues = AVANT_COMPTE.filter((k) => ls.getItem(k) !== avant[k]);
      dit(!perdues.length, 'P1 première session : langue, langue notée, prénom, parrain, partenaire restent', perdues.length ? 'effacées : ' + perdues.join(', ') : '');
      dit(ls.getItem('vrm_x') === null && ls.getItem('vinted_inventory') === null, 'P1 toute autre donnée vrm_/vinted_ part (rien d’inconnu ne survit)');
      dit(ls.getItem('vinted_dark') === 'true' && ls.getItem('autre_site') === 'garde', 'P1 les préférences d’affichage et les clés hors VRM restent');
      dit(ls.getItem('vrm_local_owner') === 'U1', 'P1 le propriétaire est noté');
    });
    await essaie('P2', () => {
      const ls = menage('AUTRE', 'U1');
      const restees = [...AVANT_COMPTE, 'vrm_x', 'vinted_inventory'].filter((k) => ls.getItem(k) !== null);
      dit(!restees.length, 'P2 un AUTRE vendeur était là : tout part, clés « d’avant compte » comprises', restees.join(', '));
      dit(ls.getItem('vrm_local_owner') === 'U1', 'P2 le nouveau propriétaire est noté');
    });
    await essaie('P3', () => {
      const ls = menage('U1', 'U1');
      const parties = Object.keys(avant).filter((k) => ls.getItem(k) !== avant[k]);
      dit(!parties.length, 'P3 le même vendeur : rien ne part', parties.join(', '));
    });
  }

  // ── S. L'inscription ──────────────────────────────────────────────────────
  console.log('── S. Inscription : langue affichée, prénom, parrain');
  const signup = entre(CX, '// ⟦← App.jsx #4⟧', 'const authReset');
  const { LANGUES_COMPTE, langueNavigateur, langueDesMails } = await import(path.join(RACINE, 'src', 'langueCompte.js'));
  const { groupeEnAttente } = await import('file://' + path.join(RACINE, 'src', 'communaute', 'lienGroupe.js'));   // (26 déc.) le lien d'un groupe part avec l'inscription : la VRAIE règle
  const inscrire = async (langueAffichee, prenom, stock) => {
    let corps = null;
    const ls = stockage(stock || {});
    const ctx = vm.createContext({
      paysLu: () => null, localStorage: ls, noterLienDemande: () => {}, avecRetour: (p) => p,
      codeParrainGarde: () => { const c = String(ls.getItem('vrm_parrain_code') || ''); return /^[A-HJ-NP-Z2-9]{8}$/.test(c) ? c : ''; },
      codePartenaireGarde: () => '', groupeEnAttente, LANGUES_COMPTE, langueCourante: () => langueAffichee,
      // (23 déc., international-ebay) la vraie règle `langueDesMails` (src/langueCompte.js), choix de langue OUVERT : la langue affichée.
      langueDesMails, choixLangueOuvert: () => true, langueChoisie: () => null,
      // Un navigateur réglé en italien : l'ancienne règle n'en tirait que 'fr'.
      langueNavigateur: () => langueNavigateur({ languages: ['it-IT'], language: 'it-IT' }),
      tr: TEMOIN, erreurAuthLisible: () => TEMOIN('cx.inconnu'), delaiDemandeEmail: () => 0, texteDelaiEmail: (x) => String(x), MAIL_QUOTA: 'quota',
      writeSession: () => {}, sessionFrom: (j) => j, String, JSON,
      authCall: async (route, body) => { corps = body; return { ok: true, status: 200, json: { id: 'nouveau' } }; },
    });
    vm.runInContext(signup + ';globalThis.__inscrire = authSignUp;', ctx);
    await ctx.__inscrire('client@exemple.test', 'Secret123x', prenom);
    return corps;
  };
  if (!signup) dit(false, '`authSignUp` est trouvé dans Connexion.jsx', 'introuvable');
  else {
    for (const l of ['it', 'de', 'es']) {
      await essaie('S1 ' + l, async () => {
        const c = await inscrire(l, '', {});
        dit(c && c.data && c.data.langue === l, `S1 écran en « ${l} » ⇒ l’e-mail de confirmation part en « ${l} »`, 'envoyé : ' + (c && c.data && c.data.langue));
      });
    }
    await essaie('S1 prénom', async () => {
      const c = await inscrire('fr', '  Giulia  ', { vrm_parrain_code: 'ABCDEFGH' });
      dit(c && c.data && c.data.prenom === 'Giulia', 'S1 le prénom tapé suit le compte (`user_metadata.prenom`)', 'envoyé : ' + JSON.stringify(c && c.data));
      dit(c && c.data && c.data.parrain === 'ABCDEFGH', 'S1 le code parrain gardé suit toujours le compte');
    });
    await essaie('S1 sans prénom', async () => {
      const c = await inscrire('fr', '', {});
      dit(c && c.data && !('prenom' in c.data), 'S1 aucun prénom tapé ⇒ aucun prénom inventé');
    });
  }
  const adopter = entre(APP, 'const adopterPrenomDuCompte', 'onCloudReady(adopterPrenomDuCompte);');
  if (!adopter) dit(false, 'S2 le prénom rangé sur le compte est repris (`adopterPrenomDuCompte`)', 'introuvable');
  else {
    const reprise = (ici, compte) => {
      const ecrits = [];
      const ctx = vm.createContext({ AUTH: { user: { id: 'U1', user_metadata: compte == null ? {} : { prenom: compte } } },
        load: (k, d) => (k === 'vrm_prenom' ? ici : d), save: (k, v) => ecrits.push([k, v]), String });
      vm.runInContext(adopter + ';adopterPrenomDuCompte();', ctx);
      return ecrits;
    };
    await essaie('S2', () => {
      const a = reprise('', 'Giulia');
      dit(a.length === 1 && a[0][0] === 'vrm_prenom' && a[0][1] === 'Giulia', 'S2 appareil sans prénom ⇒ celui du compte est repris', JSON.stringify(a));
      const b = reprise('Zoé', 'Giulia');
      dit(b.length === 0, 'S2 jamais par-dessus le prénom déjà écrit sur l’appareil', JSON.stringify(b));
      const c = reprise('', null);
      dit(c.length === 0, 'S2 rien sur le compte ⇒ rien écrit');
    });
  }
  {
    const sub = entre(CX, "} else if (mode === 'up') {", 'const r = await authSignUp(');
    // (1er janv. 2027, décision « oui aux trois ») l'inscription ne demande ni prénom ni pays : rien n'est rangé ni envoyé qu'il n'a pas tapé.
    const appel = CX.slice(CX.indexOf('const r = await authSignUp('), CX.indexOf('\n', CX.indexOf('const r = await authSignUp(')));
    dit(!/vrm_prenom|CLE_PAYS|valeurPays|paysDevine/.test(sub) && /authSignUp\(email, pw, '', null, majeur, codeCreateur\)/.test(appel) && !/autoComplete="(?:given-name|country)"/.test(CX), 'S3 ni prénom ni pays à l’inscription : rien de deviné n’est rangé ni envoyé', appel);
  }

  // ── T. Les erreurs passent par tr() ───────────────────────────────────────
  console.log('── T. Connexion, inscription, lien collé, code : par tr()');
  const enDur = [];
  const juge = (ou, r) => { const e = r && (r.error || r.message); if (typeof e === 'string' && e && !e.startsWith('⟦')) enDur.push(`${ou} : « ${e.slice(0, 60)} »`); };
  const signin = entre(CX, 'const authSignIn  =', '// ── CONFIRMER EN COLLANT');
  const confirm = entre(CX, 'const authConfirmFromLink', '// Renvoyer l');
  if (!signin || !confirm) dit(false, '`authSignIn` et `authConfirmFromLink` sont trouvés', 'introuvables');
  else {
    const ctxDe = (rep) => vm.createContext({ tr: TEMOIN, erreurAuthLisible: () => TEMOIN('cx.inconnu'), writeSession: () => {}, sessionFrom: (j) => j, URL, URLSearchParams, String,
      authCall: async () => rep });
    for (const [quoi, rep] of [
      ['non confirmé', { ok: false, status: 400, error: 'Email not confirmed' }],
      ['panne', { ok: false, status: 503, error: 'x' }],
      ['trop', { ok: false, status: 429, error: 'x' }],
      ['identifiants', { ok: false, status: 400, error: 'Invalid login credentials' }],
      // (7 déc., accueil-parfait) un refus que rien ne traduisait : l'anglais du serveur arrivait tel quel à l'écran.
      ['refus inconnu', { ok: false, status: 422, error: 'Password should be at least 6 characters.' }],
      ['réponse vide', { ok: true, status: 200, json: {} }],
    ]) {
      await essaie('T in ' + quoi, async () => { const c = ctxDe(rep); vm.runInContext(signin + ';globalThis.__f = authSignIn;', c); juge('connexion/' + quoi, await c.__f('a@b.c', 'x')); });
    }
    for (const [quoi, saisie, rep] of [
      ['vide', '', null], ['ni lien ni code', 'bonjour', null],
      ['lien de récupération', 'https://vrm.center/?type=recovery&token_hash=abc', null],
      ['sans jeton', 'https://vrm.center/?type=signup', null],
      ['expiré', '123456', { ok: false, status: 403, error: 'Token has expired or is invalid' }],
      ['incomplet', '123456', { ok: true, status: 200, json: {} }],
    ]) {
      await essaie('T lien ' + quoi, async () => { const c = ctxDe(rep); vm.runInContext(confirm + ';globalThis.__f = authConfirmFromLink;', c); juge('lien/' + quoi, await c.__f(saisie, 'a@b.c')); });
    }
    if (signup) {
      for (const [quoi, rep] of [
        ['existe', { ok: false, status: 422, error: 'User already registered' }],
        ['adresse', { ok: false, status: 400, error: 'Email address is invalid' }],
        ['fermées', { ok: false, status: 403, error: 'Signups not allowed for this instance' }],
        ['panne', { ok: false, status: 503, error: 'x' }],
        ['mot de passe faible', { ok: false, status: 422, error: 'Password should be at least 6 characters.' }],
        ['quota', { ok: false, status: 429, error: 'email rate limit exceeded' }],
        ['incomplète', { ok: true, status: 200, json: {} }],
      ]) {
        await essaie('T up ' + quoi, async () => {
          const ctx = vm.createContext({ paysLu: () => null /* (22 déc.) aucun pays confirmé : jugé par inscription-parcours et pays-inscription */, localStorage: stockage({}), noterLienDemande: () => {}, avecRetour: (p) => p, codeParrainGarde: () => '', codePartenaireGarde: () => '', groupeEnAttente,
            LANGUES_COMPTE, langueCourante: () => 'fr', langueNavigateur: () => 'fr', langueDesMails, choixLangueOuvert: () => true, langueChoisie: () => null, tr: TEMOIN, erreurAuthLisible: () => TEMOIN('cx.inconnu'), delaiDemandeEmail: () => 0, texteDelaiEmail: String, MAIL_QUOTA: '⟦quota⟧',
            writeSession: () => {}, sessionFrom: (j) => j, String, JSON, authCall: async () => rep });
          vm.runInContext(signup + ';globalThis.__f = authSignUp;', ctx);
          juge('inscription/' + quoi, await ctx.__f('a@b.c', 'Secret123x', ''));
        });
      }
    }
  }
  const mfa = entre(APP, 'const MFA_CODE_FAUX', 'function PorteMfa') || entre(APP, 'const MFA_CODE_FAUX', 'const authValid');
  if (!mfa) dit(false, 'les règles du code de double vérification sont trouvées', 'introuvables');
  else {
    const parmi = async (ids, code, etat) => {
      const ctx = vm.createContext({ tr: TEMOIN, writeSession: () => {}, sessionFrom: (j) => j, Array, Set, String, Object, encodeURIComponent,
        mfaInjoignable: (r) => !r || r.status === 0 || r.status >= 500,
        mfaAppel: async (m, chemin) => {
          if (etat === 'trop') return { ok: false, status: 429, json: {} };
          if (etat === 'absent') return { ok: false, status: 404, json: {} };
          if (/challenge$/.test(chemin)) return { ok: true, status: 200, json: { id: 'ch' } };
          return { ok: false, status: 422, json: {} };
        } });
      vm.runInContext(mfa + ';globalThis.__f = mfaVerifierCodeParmi;', ctx);
      return ctx.__f(ids, code);
    };
    for (const [quoi, ids, code, etat] of [['court', ['a'], '12', ''], ['aucun', [], '123456', ''], ['trop', ['a'], '123456', 'trop'], ['faux', ['a'], '123456', ''], ['retirés', ['a'], '123456', 'absent']]) {
      await essaie('T mfa ' + quoi, async () => juge('code/' + quoi, await parmi(ids, code, etat)));
    }
  }
  dit(!enDur.length, 'T aucune erreur de connexion, d’inscription, de lien ni du code n’est écrite en dur', enDur.slice(0, 4).join(' · '));

  console.log(`\n${ko ? '❌' : '✅'} audit-premiere-connexion : ${n - ko} vert(s), ${ko} rouge(s)${MUT ? ' [mutation ' + MUT + ']' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-premiere-connexion a levé : ' + (e && e.stack || e)); process.exit(1); });
