// Audit « E-MAILS DE BIENVENUE » (23 déc., lancement — validé par Julien) : exécute le VRAI api/_lib/bienvenue-mails.js et le
// VRAI rendu du cycle (api/_lib/cycle-mails.js `mailCycle`, `envoyerCycle`) avec des faux (aucun envoi réel, aucune base) :
//   W1 J+0 : part seulement si AUCUNE extension n'est reliée (lu `false`) ; reliée ou pas su ⇒ rien ;
//   W2 une fois par compte et par étape : un 2e passage ne renvoie rien (registre) ;
//   W3 la veille de la fin de l'essai : essai qui finit DEMAIN et aucun abonnement vivant (lu `false`) ; sinon rien ;
//   W4 J+7 : chiffres SÛRS seulement ; sans montant sous 19,99 € (Gratuit, 9,99 €, pas su), avec à 19,99 € ;
//   W5 dans la langue du compte ; lien de désinscription + List-Unsubscribe ; désinscrit ou choix pas su ⇒ rien ;
//   W6 jamais au propriétaire ; `BIENVENUE_MAILS=0` éteint ; envoi pas configuré ⇒ rien ;
//   W7 `ins-j1` (même geste que J+0) ne part pas quand la bienvenue J+0 est partie ;
//   W8 le passage du matin la lance (api/ship-reminders.js), sans variable à poser.
// `--prouve` : mutations (chacune doit rendre du rouge).
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333', P = '99999999-9999-4999-8999-999999999999';
const J = 864e5, T0 = Date.parse('2026-12-28T06:00:00Z');
const SEMAINE = { vendu: { etat: 'su', n: 3, eur: 210 }, benefice: { etat: 'su', brut: 64, n: 3, nCout: 3 }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'su', n: 0 } };

function fauxDeps({ desinscrits = new Set(), choixPasSu = new Set(), langues = {}, registre = new Map(), envoyes = [], pret = true } = {}) {
  return {
    cfg: { pret, modeTest: false, port: 465, manque: pret ? [] : ['RELANCES_SMTP_HOTE'] }, service: 'cle-de-service-de-banc', registre, envoyes,
    adresse: async (o) => ({ etat: 'ok', email: `${o.slice(0, 4)}@exemple.test`, langue: langues[o] || 'fr' }),
    lireChoix: async (o) => (choixPasSu.has(o) ? null : { desinscrit: desinscrits.has(o) }),
    lireEnvois: async (o) => Object.fromEntries([...registre].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.split('|')[1], v])),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; const x = registre.get(k); if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { const k = `${o}|${cle}`; if (issue === 'refuse') registre.delete(k); else registre.set(k, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    // (24 déc., mails-lissage) Les non vitaux passent par la FILE (api/_lib/mails-file.js, audit-mails-lissage) : ce faux la
    // sert sur-le-champ (réserve la clé, envoie, conclut) pour que les contrôles de contenu ci-dessous restent les mêmes.
    enfiler: async function (o, it, t) { const r = await this.reserver(o, it.registre.cle, t); if (!r || !r.reserve) return 'déjà en file'; const ad = await this.adresse(o); const e = await this.envoyer({ a: ad && ad.email, sujet: it.sujet, texte: it.texte, html: it.html, entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${it.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }); await this.conclure(o, it.registre.cle, e.issue, t); return 'en file'; },
  };
}

async function controles(racine) {
  const BV = await import('file://' + path.join(racine, 'api', '_lib', 'bienvenue-mails.js') + '?v=' + Math.random());
  const IN = await import('file://' + path.join(racine, 'api', '_lib', 'inscrits-mails.js') + '?v=' + Math.random());
  const passe = async ({ comptes, ext = {}, abo = {}, essais = [], semaine = {}, deps = fauxDeps(), env = {}, maintenant = T0, proprio = new Set([P]) }) => {
    const r = await BV.passageBienvenue({ maintenant, deps, env, proprio,
      crees: async () => comptes.map(([id, j]) => ({ id, creeLe: new Date(maintenant - j * J).toISOString() })),
      extension: async (o) => (o in ext ? ext[o] : null),
      abonnement: async (o) => (o in abo ? abo[o] : null),
      essais: async () => essais,
      semaineDe: async (o) => (o in semaine ? semaine[o] : null) });
    return { r, deps };
  };

  // W1
  let { deps } = await passe({ comptes: [[A, 0], [B, 0], [C, 1]], ext: { [A]: false, [B]: true } });
  const pour = (d, o) => d.envoyes.filter((m) => m.a.startsWith(o.slice(0, 4)));
  dit(pour(deps, A).length === 1 && pour(deps, B).length === 0 && pour(deps, C).length === 0, 'W1 J+0 : seulement sans extension reliée (reliée ou pas su ⇒ rien)', JSON.stringify(deps.envoyes.map((m) => m.a)));
  dit(/extension/i.test((pour(deps, A)[0] || {}).sujet || '') && /tab=extension/.test((pour(deps, A)[0] || {}).html || ''), 'W1 le sujet parle de l’extension, le bouton y mène', (pour(deps, A)[0] || {}).sujet);
  // W2
  const d2 = deps;
  await passe({ comptes: [[A, 1]], ext: { [A]: false }, deps: d2, maintenant: T0 + J });
  dit(pour(d2, A).length === 1, 'W2 le lendemain (encore dans la fenêtre) : rien de plus, une fois par compte');
  // W3
  ({ deps } = await passe({ comptes: [[A, 2], [B, 2], [C, 1]],
    essais: [{ owner: A, fin: new Date(T0 + 1.1 * J).toISOString() }, { owner: B, fin: new Date(T0 + 1.1 * J).toISOString() }, { owner: C, fin: new Date(T0 + 2.2 * J).toISOString() }],
    abo: { [A]: { abonne: false, plan: 'gratuit' }, [B]: { abonne: true, plan: 'pro' } }, ext: { [C]: true } }));
  dit(pour(deps, A).length === 1 && /demain|tomorrow/i.test(pour(deps, A)[0].sujet) && pour(deps, B).length === 0 && pour(deps, C).length === 0, 'W3 la veille de la fin d’essai : seulement essai qui finit demain ET pas abonné', JSON.stringify(deps.envoyes.map((m) => [m.a, m.sujet])));
  ({ deps } = await passe({ comptes: [[A, 2]], essais: [{ owner: A, fin: new Date(T0 + 1.1 * J).toISOString() }] }));
  dit(deps.envoyes.length === 0, 'W3 abonnement pas su ⇒ rien');
  // W3b (23 déc., coordinateur) Un ABONNÉ 9,99 € qui essaie 19,99 € : jamais « choisissez une offre / payez » — « demain, vous
  // revenez à votre offre à 9,99 € ; pour tout garder, passez à 19,99 € ». Rouge avant : il ne recevait rien ou le texte du non-abonné.
  ({ deps } = await passe({ comptes: [[A, 2], [B, 2]], essais: [{ owner: A, plan: 'pro', fin: new Date(T0 + 1.1 * J).toISOString() }, { owner: B, plan: 'pro', fin: new Date(T0 + 1.1 * J).toISOString() }],
    abo: { [A]: { abonne: true, plan: 'extension' }, [B]: { abonne: false, plan: 'gratuit' } }, deps: fauxDeps({ langues: { [B]: 'fr' } }) }));
  const mR = pour(deps, A)[0], mN = pour(deps, B)[0];
  const txtR = mR ? mR.sujet + ' ' + mR.texte : '';
  dit(!!mR && /9,99/.test(txtR) && /19,99/.test(txtR) && /revenez/.test(txtR) && !/choisissez une offre|essai gratuit de 3 jours prend fin/i.test(txtR), 'W3b abonné 9,99 € en essai : « vous revenez à 9,99 € », jamais « choisissez une offre »', txtR.slice(0, 300));
  dit(!!mN && /choisissez une offre/i.test(mN.texte) && /revenez au Gratuit/.test(mN.texte) && !/9,99|19,99/.test(mN.texte), 'W3b non-abonné : le texte de fin d’essai habituel', mN && mN.texte.slice(0, 200));
  const dR = deps;
  await passe({ comptes: [[A, 2]], essais: [{ owner: A, plan: 'pro', fin: new Date(T0 + 1.1 * J).toISOString() }], abo: { [A]: { abonne: true, plan: 'extension' } }, deps: dR, maintenant: T0 + 3600e3 });
  dit(pour(dR, A).length === 1, 'W3b une seule fois (même clé que la veille d’essai)');
  for (const L of ['en', 'es', 'it', 'de']) {
    ({ deps } = await passe({ comptes: [[A, 2]], essais: [{ owner: A, plan: 'pro', fin: new Date(T0 + 1.1 * J).toISOString() }], abo: { [A]: { abonne: true, plan: 'extension' } }, deps: fauxDeps({ langues: { [A]: L } }) }));
    const m = deps.envoyes[0];
    dit(!!m && /9[.,]99/.test(m.sujet + m.texte) && !/choose a plan|elija una oferta|scelga un’offerta|wählen Sie ein Angebot/.test(m.texte), `W3b en ${L} aussi`, m && m.sujet);
  }
  // W4
  ({ deps } = await passe({ comptes: [[A, 7], [B, 7], [C, 8]], semaine: { [A]: SEMAINE, [B]: SEMAINE, [C]: { ...SEMAINE, vendu: { etat: 'partiel', n: 2, eur: 100 } } },
    abo: { [A]: { abonne: true, plan: 'extension' }, [B]: { abonne: true, plan: 'pro' } } }));
  const mA = pour(deps, A)[0], mB = pour(deps, B)[0];
  dit(!!mA && !/€|210|64,00/.test(mA.texte + mA.html) && /\b3\b/.test(mA.texte), 'W4 J+7 à 9,99 € : les ventes lues, AUCUN montant', mA ? mA.texte.slice(0, 300) : 'aucun');
  dit(!!mB && /210/.test(mB.texte) && /€/.test(mB.texte), 'W4 J+7 à 19,99 € : avec les montants', mB ? mB.texte.slice(0, 200) : 'aucun');
  dit(pour(deps, C).length === 0, 'W4 chiffres pas sûrs ⇒ rien (jamais un chiffre inventé)');
  ({ deps } = await passe({ comptes: [[A, 7]], semaine: { [A]: SEMAINE } }));
  dit(deps.envoyes.length === 1 && !/€/.test(deps.envoyes[0].texte), 'W4 offre pas sue ⇒ sans montant', deps.envoyes[0] && deps.envoyes[0].texte.slice(0, 200));
  // W5
  ({ deps } = await passe({ comptes: [[A, 0], [B, 0], [C, 0]], ext: { [A]: false, [B]: false, [C]: false }, deps: fauxDeps({ langues: { [A]: 'it' }, desinscrits: new Set([B]), choixPasSu: new Set([C]) }) }));
  const mI = pour(deps, A)[0];
  dit(!!mI && /Benvenuto/.test(mI.sujet), 'W5 dans la langue du compte (italien)', mI && mI.sujet);
  dit(!!mI && /List-Unsubscribe/.test(Object.keys(mI.entetes || {}).join(' ')) && /mode=/.test(String((mI.entetes || {})['List-Unsubscribe'])), 'W5 lien de désinscription en un clic (List-Unsubscribe)', JSON.stringify(mI && mI.entetes));
  dit(pour(deps, B).length === 0 && pour(deps, C).length === 0, 'W5 désinscrit ou choix pas su ⇒ rien');
  // W6
  ({ deps } = await passe({ comptes: [[P, 0]], ext: { [P]: false } }));
  dit(deps.envoyes.length === 0, 'W6 jamais au propriétaire');
  let r6 = await passe({ comptes: [[A, 0]], ext: { [A]: false }, env: { BIENVENUE_MAILS: '0' } });
  dit(r6.deps.envoyes.length === 0 && r6.r.allume === false, 'W6 BIENVENUE_MAILS=0 : éteint');
  r6 = await passe({ comptes: [[A, 0]], ext: { [A]: false }, deps: fauxDeps({ pret: false }) });
  dit(r6.deps.envoyes.length === 0 && r6.r.pret === false, 'W6 envoi pas configuré : rien, et dit');
  // W7 : ins-j1 après bvn-j0
  const d7 = fauxDeps();
  await passe({ comptes: [[A, 0]], ext: { [A]: false }, deps: d7 });
  const avant = d7.envoyes.length;
  await IN.passageInscrits({ maintenant: T0 + J, deps: d7, proprio: new Set([P]), abonnes: async () => new Set(), crees: async () => [{ id: A, creeLe: new Date(T0).toISOString() }],
    aUnAbonnement: async () => false, relie: async () => false, essaiOffert: async () => null, semaineDe: async () => null, offreOuverte: async () => true });
  dit(avant === 1 && d7.envoyes.length === 1, 'W7 « branchez votre plateforme » (ins-j1) ne répète pas la bienvenue J+0', `${avant} → ${d7.envoyes.length}`);
  // W8
  const sr = fs.readFileSync(path.join(racine, 'api', 'ship-reminders.js'), 'utf8');
  const ligne = (sr.split('\n').find((l) => /passageBienvenue\(/.test(l) && !/import/.test(l)) || '');
  dit(/globales && !soir && !reveil\)/.test(ligne) && !/process\.env\.[A-Z_]+ ===/.test(ligne), 'W8 le passage du matin lance la bienvenue (sans variable à poser)', ligne.trim().slice(0, 160));
}

(async () => {
  console.log('── E-mails de bienvenue');
  await controles(RACINE);
  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const MUT = [
      ['api/_lib/bienvenue-mails.js', 'J+0 même extension reliée', (s) => s.replace("if (type === 'bvn-j0') return faits.extension === false;", "if (type === 'bvn-j0') return faits.extension !== true;")],
      ['api/_lib/bienvenue-mails.js', 'veille d’essai même abonné', (s) => s.replace("if (type === 'bvn-j2') return faits.abonne === false;", "if (type === 'bvn-j2') return true;")],
      ['api/_lib/bienvenue-mails.js', 'abonné 9,99 € traité comme un non-abonné', (s) => s.replace("if (a && a.abonne === true) { etape.type = 'bvn-j2r';", "if (a && a.abonne === true) { faits.abonne = false; etape.type = 'bvn-j2';")],
      ['api/_lib/bienvenue-mails.js', 'variante pour tout abonné', (s) => s.replace("if (type === 'bvn-j2r') return faits.abonne === true && faits.plan === 'extension' && ['pro', 'illimite', 'solo'].includes(faits.essai);", "if (type === 'bvn-j2r') return true;")],
      ['api/_lib/bienvenue-mails.js', 'montants pour tous', (s) => s.replace("export const sansMontants = (plan) => !OFFRES_AVEC_MONTANTS.has(String(plan || ''));", "export const sansMontants = () => false;")],
      // Deux gardes (la condition ET le rendu du cycle) : la mutation retire les deux.
      [['api/_lib/bienvenue-mails.js', 'api/_lib/cycle-mails.js'], 'chiffres pas sûrs envoyés', (s) => s.replace("if (type === 'bvn-j7') return chiffresSurs(faits.semaine);", "if (type === 'bvn-j7') return !!faits.semaine;").replace('if (M.semaine && !chiffresSurs(semaine)) return null;', '')],
      ['api/_lib/bienvenue-mails.js', 'pas de registre (rejoué)', (s) => s.replace("return fait(envois, cle) ? null : { type: e.type, cle, jour: j };", "return { type: e.type, cle: cle + ':' + maintenant, jour: j };")],
      ['api/_lib/inscrits-mails.js', 'ins-j1 répète la bienvenue', (s) => s.replace("if (etape.type === 'ins-j1' && fait(envois, `bvn-j0:${owner}`))", 'if (false)')],
      ['api/_lib/bilan-semaine-mail.js', 'les rangées en euros gardées', (s) => s.replace('return sansMontants ? [l[0], l[3], l[4]] : l;', 'return l;')],
    ];
    for (const [f, nom, mut] of MUT) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bienvenue-mut-'));
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      for (const d of ['src', 'public', 'node_modules', 'package.json']) { try { fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d)); } catch (_) {} }
      let applicable = true;
      for (const ff of [].concat(f)) { const src = fs.readFileSync(path.join(tmp, ff), 'utf8'), m = mut(src); if (m === src) applicable = false; else fs.writeFileSync(path.join(tmp, ff), m); }
      if (!applicable) { dit(false, `mutation « ${nom} » applicable`, 'texte visé introuvable'); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      const avant = ko; silencieux = true;
      try { await controles(tmp); } catch (_) { ko++; }
      silencieux = false;
      const rouges = ko - avant; ko = avant;
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-bienvenue-mails : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
