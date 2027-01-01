// ════════════════════════════════════════════════════════════════════════════
// AUDIT : « UNE QUESTION ? » (1er déc. 2026, lot aide-question)
//         node scripts/audit-une-question.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : un bouton « Une question ? » (discret, partout) qui cherche dans l'aide existante et propose LA bonne réponse
// en un toucher ; sinon « Écrire à VRM » (rangé pour le propriétaire, écran et version, rien de personnel). Ajout validé :
// « Demander à la communauté » (le salon Discord, si son lien est posé) et le relais de « Écrire à VRM » vers un salon du
// propriétaire si un webhook est posé — jamais sans l'accord explicite du vendeur. EXÉCUTE la règle (src/uneQuestion.js)
// et le serveur (api/_lib/demande-aide.js, faux fetch) :
//   Q1 la recherche : la bonne fiche en tête ; une question fréquente quand aucune fiche ; rien ⇒ rien ; vide ⇒ les plus posées ;
//   Q2 la config : le lien public seulement s'il est un vrai lien Discord ; le relais = oui/non, l'adresse du webhook jamais rendue ;
//   Q3 le relais : SEULEMENT sur la case cochée ; le texte masqué, l'écran, la version, aucune mention ni identité ;
//      une panne de Discord ne fait jamais dire « pas envoyé » ;
//   Q4 l'app : l'entrée « Une question ? » (Menu et barre latérale), l'hôte monté, « Écrire à VRM » depuis le « ? » ;
//      la case Discord DÉCOCHÉE par défaut et proposée seulement si le relais existe ; textes en 5 langues.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_UQ_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
const imp = (f) => import('file://' + path.join(R, f) + '?t=' + Date.now());

const OWNER = '11111111-1111-4111-8111-111111111111';
const WEBHOOK = 'https://discord.com/api/webhooks/123456789012345678/' + 'A'.repeat(64);

async function regle() {
  const [U, F, E] = await Promise.all([imp('src/uneQuestion.js'), imp('src/aideFiches.js'), imp('src/aideEcrans.js')]);
  const fiches = F.fichesPour({ vend: 'sneakers', mode: 'complet' });
  const r = (q) => U.reponsesQuestion({ fiches, AIDE_ECRANS: E.AIDE_ECRANS, q });
  const b = r('imprimer un bordereau');
  dit(b.meilleure && b.meilleure.sorte === 'fiche' && /bordereau/i.test(b.meilleure.f.q) && b.meilleure.f.aller, 'Q1 « imprimer un bordereau » : LA fiche en tête, avec « M’y emmener »', JSON.stringify(b.meilleure && b.meilleure.f && b.meilleure.f.q));
  const t = r('mes ventes sont elles a jour');
  dit(t.meilleure && (t.meilleure.sorte === 'faq' || t.meilleure.sorte === 'fiche'), 'Q1b une question de tous les jours trouve une réponse (fiche ou question fréquente)', JSON.stringify(t.meilleure));
  const faqSeule = U.reponsesQuestion({ fiches: [], AIDE_ECRANS: E.AIDE_ECRANS, q: 'faux zéro' });
  dit(faqSeule.meilleure && faqSeule.meilleure.sorte === 'faq' && /—/.test(faqSeule.meilleure.x.q), 'Q1c sans fiche : la question fréquente qui répond (« Pourquoi un chiffre affiche — ? »)', JSON.stringify(faqSeule.meilleure));
  const n = r('zzqxw vvbn');
  dit(n.meilleure === null && n.autres.length === 0 && !n.vide, 'Q1d rien de proche : rien proposé (⇒ « Écrire à VRM » en avant)');
  const v = r('');
  dit(v.vide && v.meilleure === null && v.autres.length === 5, 'Q1e champ vide : les 5 plus posées');
}

async function serveur() {
  const D = await imp('api/_lib/demande-aide.js');
  dit(JSON.stringify(D.configAide({})) === JSON.stringify({ ok: true, communaute: null, relais: false }), 'Q2 rien de posé : ni communauté ni relais', JSON.stringify(D.configAide({})));
  dit(D.configAide({ VRM_DISCORD_AIDE: 'https://discord.gg/vrmAide' }).communaute === 'https://discord.gg/vrmAide' && D.configAide({ VRM_DISCORD_AIDE: 'https://evil.example/discord.gg/x' }).communaute === null && D.configAide({ VRM_DISCORD_AIDE: 'http://discord.gg/x' }).communaute === null,
    'Q2b le lien de la communauté : un vrai lien Discord en https, rien d’autre');
  const c = D.configAide({ DISCORD_WEBHOOK_AIDE: WEBHOOK });
  dit(c.relais === true && !JSON.stringify(c).includes('webhooks') && !JSON.stringify(c).includes('AAAA'), 'Q2c le relais : un oui/non, l’adresse du webhook n’est jamais rendue', JSON.stringify(c));
  dit(D.configAide({ DISCORD_WEBHOOK_AIDE: 'https://example.com/api/webhooks/1/2' }).relais === false, 'Q2d une adresse qui n’est pas un webhook Discord ⇒ pas de relais');
  // Q3 : envoyer une demande, avec ou sans la case.
  const appels = [];
  let discordKo = false;
  const fetcher = async (url, o = {}) => {
    const u = String(url);
    appels.push({ u, o });
    if (u.startsWith('https://discord.com/api/webhooks/')) return new Response(null, { status: discordKo ? 500 : 204 });
    if (u.includes('/rest/v1/app_data') && !o.body) return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });   // (23 déc.) le compte du jour
    if (u.includes('/rest/v1/app_data')) { const rows = JSON.parse(o.body); return new Response(JSON.stringify(rows), { status: 201, headers: { 'content-type': 'application/json' } }); }
    return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const env = { SUPABASE_SERVICE_KEY: 'sb_secret_banc', DISCORD_WEBHOOK_AIDE: WEBHOOK };
  const corps = { texte: 'Mon bordereau 45,00 € ne sort pas, écris-moi à moi@exemple.test @everyone', version: '1 décembre à 13:45', ecran: 'colis', navigateur: 'chrome', depuis: 'question' };
  const envoyer = (c, e = env) => D.envoyerDemandeAide({ utilisateur: { id: OWNER, email: 'moi@exemple.test' }, corps: c, env: e, fetcher });
  let r = await envoyer(corps);
  dit(r.code === 200 && r.corps.ok && r.corps.discord === null && !appels.some((a) => a.u.includes('discord.com')), 'Q3 sans la case cochée : RIEN vers Discord (la demande est rangée)', JSON.stringify(r.corps));
  appels.length = 0;
  r = await envoyer({ ...corps, discord: true });
  const h = appels.find((a) => a.u === WEBHOOK);
  const msg = h ? JSON.parse(h.o.body) : null;
  dit(r.code === 200 && r.corps.discord === true && !!msg, 'Q3b case cochée + relais posé : la demande part sur le salon du propriétaire', JSON.stringify(r.corps));
  dit(msg && /colis/.test(msg.content) && /1 décembre à 13:45/.test(msg.content) && !/moi@exemple\.test/.test(msg.content) && !msg.content.includes(OWNER) && !/45,00/.test(msg.content) && !/chrome/i.test(msg.content),
    'Q3c le message : le texte MASQUÉ, l’écran, la version — ni e-mail, ni montant, ni identifiant du compte, ni navigateur', msg && msg.content);
  dit(msg && !/@everyone/.test(msg.content) && msg.allowed_mentions && Array.isArray(msg.allowed_mentions.parse) && msg.allowed_mentions.parse.length === 0, 'Q3d aucune mention ne sonne (@everyone neutralisé, allowed_mentions vide)', msg && JSON.stringify(msg.allowed_mentions));
  discordKo = true; appels.length = 0;
  r = await envoyer({ ...corps, discord: true });
  dit(r.code === 200 && r.corps.ok === true && r.corps.discord === false, 'Q3e Discord en panne : la demande est rangée, « reçu » quand même (discord: false)', JSON.stringify(r.corps));
  appels.length = 0;
  r = await envoyer({ ...corps, discord: true }, { SUPABASE_SERVICE_KEY: 'sb_secret_banc' });
  dit(r.code === 200 && r.corps.discord === null && !appels.some((a) => a.u.includes('discord.com')), 'Q3f pas de webhook posé : rien vers Discord, même case cochée');
  const DA = await imp('src/demandeAide.js');
  dit(DA.normaliserDemandeAide({ texte: 'une question', depuis: 'question' }).depuis === 'question', 'Q3g « question » est une origine connue de la demande');
}

async function app() {
  const App = lire('src/App.jsx'), AE = lire('src/composants/AideEcran.jsx') + '\n' + lire('src/composants/AideEcranFeuille.jsx'), ES = lire('src/composants/EcrireSupport.jsx'), UQ = lire('src/composants/UneQuestion.jsx'), RG = lire('src/ecrans/Reglages.jsx');
  // (14 déc., barre-laterale) À l'ordinateur, « Aide » est une ligne NOMMÉE du menu de la carte du compte (plus un « ? » muet au pied).
  // (15 déc., revue-parfaite-c) la tuile du Menu dit « Questions » (`question.tuile`) : « Une question ? » passait à la ligne à 390.
  dit(/\{ cle: 'question', (?:sansPage: true, )?libelle: tr\('question\.(?:titre|tuile)'\), icone: <Icon name="help"/.test(App) && /'data-question-ouvrir': '', 'aria-label': tr\('question\.court'\) \+ ' — ' \+ tr\('question\.titre'\)/.test(App) && /<UneQuestionHote\/>/.test(App), 'Q4 « Une question ? » : tuile du Menu (téléphone), outil du pied de la barre latérale (ordinateur), l’hôte monté dans la coque');
  dit(/data-aide-ecrire=""/.test(AE) && /'vrm:question', \{ detail: \{ ecrire: true, ecran: cle \} \}/.test(AE), 'Q4b le « ? » de chaque écran mène aussi à « Écrire à VRM »');
  dit(/const \[discord, setDiscord\] = React\.useState\(false\);/.test(ES) && /discord: relaisDiscord && discord/.test(ES) && /\{relaisDiscord \? \(/.test(ES), 'Q4c la case Discord : DÉCOCHÉE par défaut, proposée seulement si le relais existe, envoyée seulement cochée');
  dit(/relaisDiscord=\{relais\}/.test(App) && /depuis="question"/.test(App), 'Q4d « Écrire à VRM » depuis la question : origine « question », la case selon le serveur');
  dit(/config && config\.communaute/.test(UQ) && /window\.open\(communaute, '_blank', 'noopener,noreferrer'\)/.test(UQ), 'Q4e « Demander à la communauté » n’existe que si le lien est posé ; il ouvre Discord (noopener)');
  dit(/<ConfigDiscordAide entetes=\{enTeteSession\}\/>/.test(RG), 'Q4f le propriétaire lit ce qui est relié, sinon le geste (Demandes d’aide)');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/uneQuestion.js`);
    const cles = [...new Set([...UQ.matchAll(/tr\('(question\.[a-zA-Z.]+)'/g), ...ES.matchAll(/tr\('(question\.[a-zA-Z.]+)'/g), ...App.matchAll(/tr\('(question\.[a-zA-Z.]+)'/g)].map((m) => m[1]))];
    const manque = cles.filter((k) => !t.includes(`"${k}"`));
    dit(cles.length >= 10 && !manque.length && /ecran_une_question/.test(lire(`src/i18n/langues/${l}.js`)), `Q4g textes ${l}`, manque.join(', '));
  }
}

const MUT = [
  ['relais sans la case', 'api/_lib/demande-aide.js', 'const discord = corps && corps.discord === true ? await relayerDiscord', 'const discord = corps ? await relayerDiscord'],
  ['webhook rendu au navigateur', 'api/_lib/demande-aide.js', 'relais: !!webhookAide(env) });', 'relais: !!webhookAide(env), webhook: webhookAide(env) });'],
  ['mentions qui sonnent', 'api/_lib/demande-aide.js', ", allowed_mentions: { parse: [] } };", ' };'],
  ['lien libre accepté', 'api/_lib/demande-aide.js', 'return DISCORD_INVITE_RE.test(v) ? v : null; };', 'return v || null; };'],
  ['case cochée par défaut', 'src/composants/EcrireSupport.jsx', 'const [discord, setDiscord] = React.useState(false);', 'const [discord, setDiscord] = React.useState(true);'],
  ['entrée retirée du Menu', 'src/App.jsx', "{ cle: 'question', libelle: tr('question.tuile'),", "{ cle: 'question-x', libelle: tr('question.tuile'),"],
  ['plus posées oubliées', 'src/uneQuestion.js', 'autres: faqAide(fiches).slice(0, 5)', 'autres: []'],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_UQ_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── La recherche'); await essaie('règle', regle);
  console.log('── Le serveur (Discord)'); await essaie('serveur', serveur);
  console.log('── L’app'); await essaie('app', app);
  console.log(ko ? `❌ audit-une-question : ${ok} verts, ${ko} rouge(s)` : `✅ audit-une-question : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
