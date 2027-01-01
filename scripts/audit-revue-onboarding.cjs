#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — LA REVUE DE L'ACCUEIL D'UN NOUVEAU VENDEUR (30 déc. 2026, « onboarding »)
// ═══════════════════════════════════════════════════════════════════════════
// Les défauts vérifiés de la revue (Brancher VRM, Premiers pas, parcours nouveau, voyant, « Vérifier mon installation »,
// connexion, premiers gestes), jugés sur les RÈGLES exécutées (modules importés depuis l'arbre jugé) et, pour l'écran, sur
// les repères du code (commentaires retirés). Les routes serveur ont leurs audits exécutés : audit-deja-relie (le litige
// jugé après la preuve de Vinted) et audit-effacement-complet (les connexions par QR effacées avec le compte).
//   node scripts/audit-revue-onboarding.cjs                 l'arbre courant
//   node scripts/audit-revue-onboarding.cjs --arbre <dir>   un autre arbre (git archive origin/main | tar -x -C <dir>) ⇒ rouge
//   node scripts/audit-revue-onboarding.cjs --mutation      chaque règle réaffaiblie dans une copie ⇒ rouge
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iArbre = process.argv.indexOf('--arbre');
const ARBRE = iArbre > 0 ? path.resolve(process.argv[iArbre + 1]) : path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(ARBRE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const imp = async (racine, rel) => { try { return await import(pathToFileURL(path.join(racine, rel)).href + '?v=' + Math.random()); } catch (e) { return { _erreur: String(e && e.message || e) }; } };

async function juger(racine, bavard) {
  let ok = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) ok++; else rouges.push(m + (d ? ' — ' + String(d).slice(0, 240) : '')); if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 240) : '')); };
  const L = (rel) => { try { return fs.readFileSync(path.join(racine, rel), 'utf8'); } catch (_) { return ''; } };

  // ── 1. Brancher VRM ──
  const B = await imp(racine, 'src/brancher/etatBrancher.js');
  if (B._erreur) dit(false, 'la règle de Brancher VRM se charge', B._erreur);
  else {
    const vm = (code, sites = []) => ({ navigateur: { code, vars: {} }, autres: [], sites, avertissements: [] });
    const listes = { vinted: [], leboncoin: [], vestiaire: [], ebay: [] };
    const p = B.etatBrancher(vm('perime'), { listes, lusSu: true });
    dit(p.etapes[0].geste === 'relancer', '#1 extension mise à jour mais ancien code : « relancer », jamais « garde une seule extension »', JSON.stringify(p.etapes[0]));
    const site = [{ site: 'vinted', comptes: [{ id: '7', nom: 'shop', ouverture: 'ici', etat: { code: 'ok' } }] }];
    const m = B.etatBrancher(vm('maj', site), { listes: { ...listes, vinted: [{ id: '7' }] }, lusSu: true });
    const tv = B.texteVerdict(m.global);
    dit(m.global.code === 'pret' && m.global.geste === 'mettre-a-jour' && tv.bouton === 'br.b.maj', '#2 prête mais plus ancienne : « Prêt » ET le bouton « Mettre à jour » (Premiers pas y envoie)', JSON.stringify(m.global));
    const lec = B.etatCompteBrancher({ site: 'vinted', id: '7', etat: { code: 'ok' }, ouverture: '' }, { lusSu: undefined });
    dit(lec.etat === 'lecture' && !lec.geste, '#3 dates de lecture encore lues : « lecture », jamais « à ouvrir » avec un bouton', JSON.stringify(lec));
    const ord = B.etatCompteBrancher({ site: 'vinted', id: '7', etat: { code: 'ok' }, ouverture: '' }, { lusSu: true, sansExtensionIci: true });
    dit(ord.geste === 'ordinateur', '#4 sur le téléphone (extension sur l’ordinateur) : le geste est « sur ton ordinateur », jamais « Ouvrir Vinted » ici', JSON.stringify(ord));
    const exclu = B.etatBrancher(vm('ok', [{ site: 'vinted', comptes: [{ id: '7', ouverture: 'ici', etat: { code: 'ok' } }, { id: '8', ouverture: '', etat: { code: 'ok' } }] }]), { listes: { ...listes, vinted: [{ id: '7' }, { id: '8' }] }, lusSu: true, ecarte: (s, id) => id === '8' });
    const ub = sansCom(L('src/brancher/useBrancher.js'));
    dit(exclu.global.code === 'pret' && exclu.comptes.length === 1 && /ecarte:\s*ecarteSite/.test(ub) && /estExclu\(/.test(ub), '#5 un compte retiré de ses totaux n’est ni compté ni demandé (la règle ET Brancher VRM qui lui passe les exclusions)', JSON.stringify(exclu.global));
  }
  const CL = await imp(racine, 'src/brancher/compteLu.js');
  dit(!CL._erreur && CL.compteAutreLu && CL.compteAutreLu('leboncoin', { annoncesLues: 1700000000000 }) && !CL.compteAutreLu('leboncoin', { ouvert: true }) && !CL.compteAutreLu('ebay', { implicite: true }),
    '#6 « compte lu » : une règle (Leboncoin par ses annonces lues, eBay relié pour de vrai)', CL._erreur);
  dit(!CL._erreur && JSON.stringify(CL.lusCompteVinted({ annonces: { 7: 5 }, ventes: { 7: 9 }, achats: {} })) === '{"7":9}' && CL.lusCompteVinted(null) === null,
    '#7 lecture d’un compte Vinted : la plus fraîche de ses annonces, ventes, achats ; pas su = null', CL._erreur);

  // ── 2. Premiers pas ──
  const P = await imp(racine, 'src/premiersPas/regle.js');
  if (P._erreur) dit(false, 'la règle de Premiers pas se charge', P._erreur);
  else {
    dit(P.clePhrase({ cle: 'extension', etat: 'fait', raison: 'relais', telephone: true }) === 'pp.s.extension.ordinateur', '#8 extension constatée sur l’ordinateur : « Sur ton ordinateur », pas « Lecture seule sur iPhone »');
    dit(P.clePhrase({ cle: 'extension', etat: 'afaire', raison: 'retard' }) === 'pp.s.extension.maj', '#9 extension trop ancienne : « Mets-la à jour », jamais « Installe-la »');
    dit(P.clePhrase({ cle: 'abonnement', etat: 'afaire', raison: 'impaye' }) === 'pp.s.abonnement.impaye', '#10 abonnement impayé : sa phrase, jamais « Commence ton essai gratuit »');
  }

  // ── 3. Parcours nouveau, premiers gestes ──
  const N = await imp(racine, 'src/parcoursNouveau/regle.js');
  if (N._erreur) dit(false, 'la règle du parcours nouveau se charge', N._erreur);
  else {
    dit(/vue=republier/.test(N.GESTES_PREMIERS.republier.tab), '#11 « Republier » mène à l’atelier Republier', N.GESTES_PREMIERS.republier.tab);
    const h = N.etatHistorique({ a: { etat: 'fini', ventes: { lus: 5, total: 5 }, achats: { lus: 2, total: 2 } }, b: null });
    dit(h.etat !== 'fait' && h.N == null, '#12 historique : un compte sans import n’est pas « fini » (couverture partielle jamais complète)', JSON.stringify(h));
    const h2 = N.etatHistorique({ a: { etat: 'encours', ventes: { lus: 12, total: 5 }, achats: { lus: 0, total: 0 } } });
    dit(h2.n === 5, '#13 historique : les lus plafonnés au total de leur sorte (jamais « 12 sur 5 »)', JSON.stringify(h2));
    const cc = N.comptesCaptes(['leboncoin'], { leboncoin: [{ id: 'x', ouvert: true }] });
    dit(cc && cc.leboncoin && cc.leboncoin.etat !== 'fait' && cc.leboncoin.n === 0, '#14 un compte Leboncoin « ouvert » sans annonces lues n’est pas « capté »', JSON.stringify(cc));
  }
  const E = await imp(racine, 'src/parcoursEssai/regle.js');
  dit(!E._erreur && E.GESTE_ETAPE && E.GESTE_ETAPE.republier === 'republier', '#15 premiers gestes : « Republier » ouvre l’atelier', E._erreur || (E.GESTE_ETAPE && E.GESTE_ETAPE.republier));
  const pg = sansCom(L('src/parcoursEssai/PremiersGestes.jsx'));
  dit(/republier:\s*'\?tab=annonces&vue=republier'/.test(pg), '#15b l’écran a l’adresse de l’atelier Republier');
  dit(/envoyes\.current\.delete/.test(pg), '#16 une preuve dont l’envoi a échoué est réessayée (marquée seulement le temps de l’envoi)');
  dit(/c\.auMoins && c\.minutes === 0/.test(pg), '#17 jamais « Au moins 0 min gagnées »');
  const frPp = L('src/i18n/langues/fr/premiersPas.js');
  dit(/"pe\.f\.colis":\s*\{\s*"one"/.test(frPp) && /tr\('pe\.f\.' \+ l\.cle, \{ n:/.test(pg), '#18 « 1 bordereau imprimé » (pluriel par nombre), jamais « 1 bordereaux imprimés »');
  const R = await imp(racine, 'src/premierResultat/regle.js');
  dit(!R._erreur && R.texteChiffre({ n: 0, auMoins: true }).texte === '—', '#19 premier résultat : jamais « au moins 0 » pour un nombre', R._erreur || JSON.stringify(R.texteChiffre && R.texteChiffre({ n: 0, auMoins: true })));

  // ── 4. « Vérifier mon installation » ──
  const G = await imp(racine, 'src/guideDemarrage.js');
  if (G._erreur) dit(false, 'le guide de démarrage se charge', G._erreur);
  else {
    const maintenant = Date.parse('2026-12-30T12:00:00Z');
    const base = { pont: { etape: 'absente', telephone: true, ici: false }, comptes: [{ vinted_user_id: '7' }], emails: [], maintenant };
    const vieux = G.verifierInstallation({ ...base, relu: { 7: maintenant - 12 * 86400000 } }).lignes.find((l) => l.cle === 'extension');
    const frais = G.verifierInstallation({ ...base, relu: { 7: maintenant - 3600000 } }).lignes.find((l) => l.cle === 'extension');
    dit(vieux.etat !== 'ok' && frais.etat === 'ok', '#20 « tes comptes arrivent bien » seulement sur une lecture de moins de 24 h', JSON.stringify([vieux, frais]));
  }

  // ── 5. Connexion ──
  const cx = sansCom(L('src/ecrans/Connexion.jsx'));
  const mfa = cx.slice(cx.indexOf('function PorteMfa'), cx.indexOf('function useCaptcha'));
  dit(/data-cx-direction="encre"/.test(mfa) && !/borderRadius:12,background:C\.accent/.test(mfa), '#21 la double vérification est dans la direction « Encre » de la connexion');
  dit(/data-cx-isolation/.test(cx) && /<Pourquoi attrs=\{\{ 'data-cx-pourquoi': 'isolation' \}\}>/.test(cx), '#22 la phrase d’isolation : courte, l’explication sous « Pourquoi ? »');
  dit(/vuInteractif/.test(cx) && /vuInteractif/.test(sansCom(L('src/captcha.js'))), '#23 la connexion silencieuse ne consomme jamais le jeton d’une case cochée à la main');
  dit(/r\.trop \|\| r\.refuse/.test(cx), '#24 la surveillance ne s’arrête que sur 429 ou identifiants refusés (jamais sur une coupure réseau)');
  const css = L('src/ecrans/connexion-encre.css');
  const ex = css.slice(css.indexOf('.vrm-cx-exemple a {'), css.indexOf('}', css.indexOf('.vrm-cx-exemple a {')));
  dit(ex && !/text-decoration:\s*underline/.test(ex), '#25 aucun lien souligné sur la page de connexion');
  dit(/variante="danger" plein\s+data-nouveau-oauth="supprimer"/.test(cx), '#26 « Supprimer ce compte vide » est un geste destructif confirmé, pas le plein primaire');
  const T = await imp(racine, 'src/auth/erreursOAuthTraduites.js');
  const O = await imp(racine, 'src/auth/erreursOAuth.js');
  if (T._erreur || O._erreur) dit(false, '#27 les refus de connexion se disent dans la langue choisie (module de traduction)', T._erreur || O._erreur);
  else {
    const codes = ['otp_expired', 'email_not_confirmed', 'email_address_not_authorized', 'provider_email_needs_verification', 'identity_already_exists', 'manual_linking_disabled', 'email_exists', 'signup_disabled', 'user_banned', 'bad_oauth_state', 'flow_state_expired', 'access_denied', 'server_error', 'unexpected_failure', ''];
    let manque = [];
    for (const f of ['google', 'discord', 'apple', '']) for (const ctx of ['connexion', 'liaison', 'extension']) for (const code of codes) {
      const msg = O.messageErreurOAuth({ code, description: code === '' ? 'Something odd' : '' }, f, ctx);
      if (msg && !T.formeErreurOAuth(msg)) manque.push(msg);
    }
    manque = [...new Set(manque)];
    dit(!manque.length, '#27 chaque refus que la règle peut rendre a sa traduction (cinq langues)', manque.slice(0, 3).join(' | '));
  }
  const cc2 = sansCom(L('src/auth/ConnexionsCompte.jsx'));
  dit(!/'Délier'|>Relié<|'Ouverture…'|`Relier \$\{/.test(cc2) && /tr\('cxc\.relier'/.test(cc2), '#28 la rangée des connexions (Relier, Délier, Relié) passe par tr()');
  const psc = sansCom(L('src/auth/PorteSansCompte.jsx'));
  dit(/tr\('cx\.sansCompte\.verif'/.test(psc), '#29 « Vérification de ton compte … » traduit');
  const cn = await imp(racine, 'src/auth/compteNeuf.js');
  dit(!cn._erreur && cn.nomFournisseur('apple') === 'Apple', '#29b Apple se nomme Apple (jamais « Discord »)', cn._erreur || cn.nomFournisseur('apple'));

  // ── 6. Le voyant ──
  // 31 déc. : la feuille a son fichier (FeuilleVoyant.jsx) et la règle nomme le geste : chaque situation sans issue en a un, et la feuille le dessine.
  const voy = sansCom(L('src/etatExtension/FeuilleVoyant.jsx'));
  const RV = await imp(racine, 'src/etatExtension/regle.js');
  const gestePassu = RV._erreur ? '' : (RV.situationVoyant({ presences: null, ext: {} }, { niveau: 'passu', comptes: [] }, Date.UTC(2026, 11, 31)) || {}).geste;
  const gesteSansVrm = /sans-vrm', 'brancher'/.test(sansCom(L('src/etatExtension/regle.js')));
  dit(!!gestePassu && new RegExp("g === '" + gestePassu + "' \\? plein\\(").test(voy) && gesteSansVrm && /g === 'brancher' \? plein\(/.test(voy), '#30 voyant « pas su » : une issue (un geste dessiné), et « Brancher » quand VRM n’est pas relié : jamais un cul-de-sac', RV._erreur || gestePassu);
  // (1er janv. 2027) L'heure est sortie dans src/etatExtension/quand.js (la notification « en ligne » la dit aussi) : les DEUX fichiers sont jugés.
  const quand = voy + '\n' + sansCom(L('src/etatExtension/quand.js'));
  dit(/from '\.\/quand\.js'/.test(voy) && !/toLocale(Time|Date)String\((?![^;]*timeZone)/.test(quand) && /timeZone:\s*'Europe\/Paris'/.test(quand), '#31 l’heure du voyant à l’heure de Paris');
  return { ok, rouges };
}

const MUTATIONS = [
  ['src/brancher/etatBrancher.js', "geste: 'relancer', vars", "geste: 'extensions', vars", '#1 '],
  ['src/brancher/etatBrancher.js', "if (inst && inst.raison === 'maj')", 'if (false)', '#2 '],
  ['src/brancher/etatBrancher.js', "&& 'lusSu' in f && !lu) return { etat: 'lecture'", "&& false) return { etat: 'lecture'", '#3 '],
  ['src/brancher/etatBrancher.js', "if (f.sansExtensionIci && c.site !== 'ebay')", 'if (false)', '#4 '],
  ['src/brancher/compteLu.js', "if (site === 'leboncoin') return !!date(c.annoncesLues);", "if (site === 'leboncoin') return true;", '#6 '],
  ['src/premiersPas/regle.js', "? 'pp.s.extension.ordinateur'", "? 'pp.s.fait'", '#8 '],
  ['src/premiersPas/regle.js', "return 'pp.s.extension.maj';", "return 'pp.s.extension.afaire';", '#9 '],
  ['src/parcoursNouveau/regle.js', "const fini = !manque.length && ", 'const fini = ', '#12 '],
  ['src/parcoursNouveau/regle.js', 'lus: t != null ? Math.min(lus, t) : lus', 'lus', '#13 '],
  ['src/parcoursNouveau/regle.js', 'l.filter((c) => compteAutreLu(s, c))', 'l', '#14 '],
  ['src/parcoursEssai/regle.js', "republier: 'republier'", "republier: 'annonces'", '#15 '],
  ['src/premierResultat/regle.js', "if (!montant && c.auMoins && !(c.n > 0)) return { texte: '—', etat: 'passu' };", '', '#19 '],
  ['src/guideDemarrage.js', 'else if (frais) lignes.push', 'else if (true) lignes.push', '#20 '],
  ['src/auth/compteNeuf.js', "apple: 'Apple'", "apple: 'Discord'", '#29b '],
];

(async () => {
  const r = await juger(ARBRE, true);
  let ko = r.rouges.length;
  if (process.argv.includes('--mutation')) {
    for (const [rel, a, b, attendu] of MUTATIONS) {
      const src = lire(rel);
      if (!src.includes(a)) { ko++; console.log(`❌ mutation : ancre introuvable dans ${rel} (${a.slice(0, 50)})`); continue; }
      // Une copie de l'arbre jugé (src/ et api/_lib/ seulement, + package.json : type module), la règle réaffaiblie.
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-revue-onb-'));
      try {
        for (const d of ['src/brancher', 'src/premiersPas', 'src/parcoursNouveau', 'src/parcoursEssai', 'src/premierResultat', 'src/auth', 'src/etatExtension', 'src/ecrans', 'src/i18n', 'src/etiquetage', 'src/accueil', 'src/ebay', 'api/_lib'])
          if (fs.existsSync(path.join(ARBRE, d))) fs.cpSync(path.join(ARBRE, d), path.join(dir, d), { recursive: true });
        for (const f of fs.readdirSync(path.join(ARBRE, 'src'))) if (/\.js$/.test(f)) fs.copyFileSync(path.join(ARBRE, 'src', f), path.join(dir, 'src', f));
        fs.copyFileSync(path.join(ARBRE, 'package.json'), path.join(dir, 'package.json'));
        fs.writeFileSync(path.join(dir, rel), src.replace(a, b));
        const m = await juger(dir, false);
        if (m.rouges.some((x) => x.startsWith(attendu))) { r.ok++; console.log(`✅ mutation ${rel} « ${a.slice(0, 40)} » ⇒ rouge (${m.rouges[0].slice(0, 80)})`); }
        else { ko++; console.log(`❌ mutation ${rel} « ${a.slice(0, 40)} » : ${attendu}reste vert` + (m.rouges.length ? ` (rouge ailleurs : ${m.rouges[0].slice(0, 80)})` : '')); }
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-revue-onboarding : ${r.ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
