#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — REVUE DE L'ÉCRAN MESSAGES DU 29 DÉC. (les défauts vérifiés, numérotés comme la revue : M0…M42)
//  Les règles pures sont EXÉCUTÉES (vraie source, dans un dossier temporaire) ; un branchement dans un écran est LU, commentaires
//  retirés. `--mutation` : chaque règle réaffaiblie ⇒ SON contrôle rouge. Aucune donnée réelle (fils inventés pour le banc).
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const brut = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const nu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const lecteur = (mut = {}) => (f) => { let s = brut(f); for (const [a, b] of mut[f] || []) { if (!s.includes(a)) throw new Error('mutation introuvable : ' + f + ' « ' + a.slice(0, 60) + ' »'); s = s.split(a).join(b); } return s; };
async function moduleDe(lire, f) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-rvmsg-')); const fait = new Set();
  const poser = (x) => { if (fait.has(x)) return; fait.add(x); const s = lire(x); const d = path.join(dir, x); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, s);
    for (const m of s.matchAll(/from '(\.[^']+\.js)'/g)) poser(path.normalize(path.join(path.dirname(x), m[1]))); };
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); poser(f);
  try { return await import(pathToFileURL(path.join(dir, f)).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// Le corps d'une déclaration `const nom=…;` sur UNE ligne (les helpers de l'écran le sont).
const ligne = (s, debut) => { const i = s.indexOf(debut); if (i < 0) throw new Error('introuvable : ' + debut); return s.slice(i, s.indexOf('\n', i)); };
const C = 'src/ecrans/Comptabilite.jsx', P = 'src/messages/ReponseProposee.jsx', O = 'src/messages/offrePuisMessage.js', L = 'src/messages/lienBordereau.js',
  K = 'src/messages/propositionCle.js', RA = 'src/reponseAcheteur.js', IC = 'src/iaContexte.js', RR = 'src/ReponsesRapidesApp.jsx', CSS = 'src/messages/messages-clair-conv.css';

async function verifier(mut = {}) {
  const lire = lecteur(mut); const res = [];
  const essai = async (id, quoi, f) => { try { const r = await f(); res.push({ id, ok: r === true, quoi, d: r === true ? '' : JSON.stringify(r) }); } catch (e) { res.push({ id, ok: false, quoi, d: String(e.message || e) }); } };
  const c = nu(lire(C)), p = nu(lire(P));
  const dfil = ligne(c, 'const proposeeDuFil=');
  const corpsDuFil = c.slice(c.indexOf('const proposeeDuFil='), c.indexOf('const rendreConversation='));

  await essai('M0', '<ra-role-regle> dans l’app : il achète ⇒ rien ; pas su ⇒ rien', async () => {
    const ra = await moduleDe(lire, RA);
    const regle = ra.raRoleConv({ achat: true, item: '9' }, { 9: {} }) === 'achat' && ra.raRoleConv({ item: '9' }, null) === 'pas_su' && ra.raRoleConv({ item: '9' }, { 9: {} }) === 'vend';
    const branche = /raRoleConv\(\{ achat: t\.current_user_side==='buyer', vend: t\.current_user_side==='seller', item: itP \}/.test(corpsDuFil) && /if\(role==='achat'\) return null;/.test(corpsDuFil) && /if\(role!=='vend'\) return Object\.assign\(communs, \{ role: 'pas_su' \}\)/.test(corpsDuFil);
    const tait = !/rolePasSu/.test(p) && !/data-rac-prop="role"/.test(p) && /role === 'pas_su'\) \{ setRes\(null\)/.test(p);   // (2 janv., Julien : « on ne comprend rien ») l'encart est retiré
    return (regle && branche && tait) || { regle, branche, tait }; });

  await essai('M1', 'le plancher : SA fiche, sinon SA règle générale sur le prix affiché — jamais la table des prix d’achat', async () => {
    const ok = /plancherDe\(numeros\[itP\]\|\|\{\}, regleGeneraleApp\(\), prixOk\)/.test(corpsDuFil) && !/plancherDe\([^)]*buyByNum/.test(c);
    return ok || corpsDuFil.match(/plancherDe\([^)]*\)/g); });

  await essai('M2', 'le fil donné à la règle : l’auteur en trois états, les messages de Vinted écartés, SON offre = SA réponse', async () => {
    const ra = await moduleDe(lire, RA);
    const f = vm.runInNewContext('(' + ligne(c, 'const filPourLaRegle=').replace(/^const filPourLaRegle=/, '').replace(/;\s*$/, '') + ')');
    const mess = (o) => Object.assign({ kind: 'message', body: 'x' }, o);
    const sansAuteur = ra.raDecider({ conv: '1', messages: f([mess({ mine: true, body: 'bonjour' }), mess({ body: 'Tu fais 40 € ?' })]) });
    const vinted = f([mess({ autre: true, body: 'dispo ?' }), mess({ vinted: true, body: 'La commande est finalisée 45,00 €' })]);
    const offre = ra.raDecider({ conv: '1', messages: f([mess({ autre: true, body: 'tu fais 40 ?' }), { kind: 'offer', offre: { sens: 'envoyee', montant: 50 } }]) });
    const ok = sansAuteur.raison === 'auteur_pas_su' && vinted.length === 1 && vinted[0].deMoi === false && offre.raison === 'dernier_de_moi' && !/deMoi: !!m\.mine/.test(c);
    return ok || { sansAuteur: sansAuteur.raison, vinted, offre: offre.raison }; });

  await essai('M3', 'un texte qui part avec une offre se lit EN ENTIER (aucune coupe à 2 lignes)', () => {
    const css = lire(CSS);
    const ok = /data-rac-prop-entier=\{a && a\.prixC \? '' : undefined\}/.test(p) && /\.n-rac-prop-texte\[data-rac-prop-entier\] \{[^}]*-webkit-line-clamp: unset !important[^}]*overflow: visible !important/.test(css);
    return ok || 'attribut ou règle CSS absents'; });

  await essai('M6', '« en ligne » et « vendue » : la règle de l’écran (onlineAnnonceIds, venduesMail), transmises à la règle', () => {
    const ok = /enLigne: onlineAnnonceIds\.has\(itP\), vendue: venduesMail\.has\(itP\)/.test(corpsDuFil) && /args: \{ mode: 'manuel', conv, messages, article, pseudo, enLigne, vendue,/.test(p) && /proposerReponse\(Object\.assign\(\{\}, entreesRef\.current\.args/.test(p);
    return ok || 'branchement absent'; });

  await essai('M8', 'la proposition se recalcule quand ce qui la décide change (prix, plancher, en ligne, texte entier)', async () => {
    const k = await moduleDe(lire, K);
    const base = { conv: '1', messages: [{ deMoi: false, texte: 'Bonjour '.repeat(12) + 'tu fais 40 ?' }], article: { prix: 80 }, enLigne: true, plancherC: 6000, dejaC: [], tx: '9' };
    const v = (o) => k.cleProposition(Object.assign({}, base, o));
    const diff = [v({ plancherC: 5500 }), v({ enLigne: false }), v({ article: { prix: 70 } }), v({ messages: [{ deMoi: false, texte: 'Bonjour '.repeat(12) + 'tu fais 50 ?' }] }), v({ dejaC: [5000] }), v({ vendue: true })].every((x) => x !== v({}));
    const branche = /const cleFil = cleProposition\(/.test(p);
    return (diff && branche) || { diff, branche }; });

  await essai('M15', 'un état n’est jamais un bouton : en file / partie ⇒ une ligne d’état, aucun bouton', () => {
    const ok = /\['depot', 'offre', 'message', 'ok'\]\.includes\(offreEtape\) \? null/.test(p) && /data-rac-prop-etat=\{offreEtape\}/.test(p) && !/disabled=\{[^}]*\['depot', 'offre', 'message', 'ok'\]/.test(p);
    return ok || 'le bouton porte encore les états'; });

  await essai('M16', '« Réponse proposée » montrée ⇒ pas de 2de proposition IA dans les puces', () => {
    const rr = nu(lire(RR));
    const ok = /const iaNav = puces && onChoisir && !sansIA &&/.test(rr) && /<ReponsesRapidesAppP puces sansIA=\{!!\(propFil && !propFil\.role\)\}/.test(c);
    return ok || 'doublon IA'; });

  await essai('M17', '« Utiliser » n’apparaît que si le champ peut le recevoir (porte « répondre »)', () => {
    const ok = /const vRep = agirMaintenant\('vinted', uid, 'repondre', 'file'\)/.test(p) && /\{a && a\.prixC \|\| !vRep\.ok \? null : <Bouton/.test(p);
    return ok || 'Utiliser sans porte'; });

  await essai('M18', 'porte de l’offre fermée : la raison n’est pas redite dans l’encart (aria-describedby vers celle de l’écran)', () => {
    const ok = !/PasConnectee/.test(p) && /'aria-describedby': decrit/.test(p) && /decrit: idBandeau\('vinted',openConv\.convId\)/.test(corpsDuFil);
    return ok || 'raison redite'; });

  await essai('M19', 'aucune note « Lecture seule » au-dessus d’un champ que la porte laisse agir', () => (!/data-conv-lecture-seule/.test(c)) || 'note encore là');

  await essai('M20', 'une offre de l’acheteur à trancher (la carte du fil) ⇒ aucune proposition concurrente', () => {
    const ok = /if\(!cv\|\|cv\.allow_reply===false\|\|carteOffreLa\) return null;/.test(corpsDuFil) && /const propFil = proposeeDuFil\(carteOffre\);/.test(c);
    return ok || 'deux circuits d’offre'; });

  await essai('M21', 'chaque sujet manquant possible a son libellé dans les 5 langues (jamais une clé brute)', async () => {
    const sujets = new Set(['dispo', 'taille', 'mesures', 'etat', 'coupe', 'pointure'].filter((x) => x !== 'dispo'));
    for (const m of lire(IC).matchAll(/\{ sujet: '(\w+)'/g)) sujets.add(m[1]);
    const manque = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire('src/i18n/langues/' + l + '/reponsesIA.js'); for (const s of sujets) if (!t.includes('"rac.sujet.' + s + '"')) manque.push(l + ':' + s); }
    return !manque.length || manque; });

  await essai('M22', 'offre « pas sûre » ⇒ à vérifier, aucune 2de offre avant SON « J’ai vérifié » ; périmée / annulée gardent leur cause', async () => {
    const o = await moduleDe(lire, O);
    const course = (etat, raison = '') => { let vu = null; const envoyer = async () => ({ ok: true, id: 'c1' }); const suivre = (id, f) => { vu = f; return () => {}; };
      return { envoyer, suivre, finir: () => vu && vu({ etat, raison }) }; };
    const lancer = async (cle, x) => o.lancerOffrePuisMessage(cle, { offre: {}, message: {}, envoyer: x.envoyer, suivre: x.suivre, minuteur: () => 0, annuler: () => {} });
    const a = course('incertain'); await lancer('k1', a); a.finir();
    const e1 = o.etatOffrePuisMessage('k1').etat; let n = 0; const b = course('fait'); const env2 = async () => { n++; return { ok: true, id: 'c2' }; };
    const bloque = await o.lancerOffrePuisMessage('k1', { offre: {}, message: {}, envoyer: env2, suivre: b.suivre, minuteur: () => 0, annuler: () => {} });
    o.verifieOffre('k1'); await o.lancerOffrePuisMessage('k1', { offre: {}, message: {}, envoyer: env2, suivre: b.suivre, minuteur: () => 0, annuler: () => {} });
    const p1 = course('perimee'); await lancer('k2', p1); p1.finir(); const e2 = o.etatOffrePuisMessage('k2');
    const ok = e1 === 'aVerifier' && bloque === 'aVerifier' && n === 1 && e2.etat === 'refus' && e2.raison === 'perimee';
    return ok || { e1, bloque, n, e2 }; });

  await essai('M25', 'un lien écrit par l’acheteur n’est JAMAIS un bordereau ; seul un lien de Vinted, d’un domaine sûr', async () => {
    const l = await moduleDe(lire, L);
    const regle = !l.lienEstBordereau('https://vinted-colis-securise.example/label.pdf', true, false) && !l.lienEstBordereau('https://vinted-colis-securise.example/label.pdf', true, true)
      && !l.lienEstBordereau('https://www.vinted.fr/label.pdf', true, false) && l.lienEstBordereau('https://www.vinted.fr/shipping/label/1.pdf', true, true) && l.lienEstBordereau('https://www.mondialrelay.fr/etiquette.pdf', true, true)
      && !l.lienEstBordereau('https://evilvinted.fr/label.pdf', true, true);
    const branche = /const deVinted = lu\.kind === 'event' \|\| !!lu\.vinted;\s*for \(const l of links\) l\.bordereau = lienEstBordereau\(l\.url, l\.bordereau, deVinted\);/.test(c);
    return (regle && branche) || { regle, branche }; });

  await essai('M27', 'revenir sur une conversation dont l’offre et le message sont partis : le bouton reste éteint (état « ok » restauré)', async () => {
    const o = await moduleDe(lire, O);
    let vu = null; const env = async () => ({ ok: true, id: 'z' }); const suivre = (id, f) => { vu = f; return () => {}; };
    await o.lancerOffrePuisMessage('k3', { offre: {}, message: {}, envoyer: env, suivre, minuteur: () => 0, annuler: () => {} }); vu({ etat: 'fait' }); await new Promise((r) => setTimeout(r, 0));
    const e = o.etatOffrePuisMessage('k3').etat; const encore = await o.lancerOffrePuisMessage('k3', { offre: {}, message: {}, envoyer: env, suivre, minuteur: () => 0, annuler: () => {} });
    const restaure = /if \(c\.etat === 'ok' && !\(Date\.now\(\) - \(Number\(c\.at\) \|\| 0\) < BLOQUE_OK_MS\)\) return undefined; setOffreEtape\(c\.etat\)/.test(p);
    return (e === 'ok' && encore === 'ok' && restaure) || { e, encore, restaure }; });

  await essai('M9', 'les couleurs ne sont jamais devinées dans la description (« boîte rouge, lacets blancs »)', async () => {
    const x = await moduleDe(lire, IC);
    const cx = x.construireContexte({ annonce: { titre: 'Nike Dunk', description: 'Nike Dunk noires, livrées avec boîte rouge et lacets blanc' } });
    const lu = x.construireContexte({ annonce: { titre: 'Nike Dunk', couleurs: ['Noir'] } });
    const ok = !cx.faits.some((f) => f.cle === 'couleurs') && lu.faits.some((f) => f.cle === 'couleurs');
    return ok || cx.faits.map((f) => f.cle); });

  // ── LES COUTURES ──
  const app = nu(lire('src/App.jsx')), ft = nu(lire('src/ecrans/FilsTous.jsx'));
  await essai('M10', 'Aujourd’hui « N offres sans réponse › » : Messages · Tous (le seul monté) prend la demande et montre la liste', () => {
    const ok = /if\(only==='messages' && filTous && prendreVue\('offressansreponse'\)\) \{ setZoneMessages\('conversations'\); setOsrTous\(true\); \}/.test(c)
      && /curSub==='messages' && filTous && osrTous && zoneMessages!=='favoris' && <div className="vrm-osr" data-osr-messages="tous">[\s\S]{0,400}<OffresSansReponseListe res=\{offresSR\}/.test(c);
    return ok || 'la demande se perd'; });
  await essai('M11', 'la pastille de Messages = le nombre que l’écran publie (règle « Non lues », tous sites), puis la chaîne d’avant', async () => {
    const m = await moduleDe(lire, 'src/messages/nonLuesEcran.js');
    const fils = [{ n: 1, p: ['leboncoin'] }, { n: 0, p: ['ebay'], q: 1 }, { n: 0, p: ['vinted'] }];
    const n = m.compterNonLuesEcran(fils, (f) => f.n === 1, (f) => f.p.includes('ebay') && f.q === 1);
    const pub = /const nPastille = vinted === undefined \|\| vinted === null \? null : compterNonLuesEcran\(fils, filNonLu,/.test(ft) && /publierNonLuesEcran\(nPastille\)/.test(ft);
    const lu = /const nMessagesPastille=typeof nonLuesEcran==='number' \? nonLuesEcran :/.test(app);
    return (n === 2 && pub && lu) || { n, pub, lu }; });
  await essai('M12', 'les offres Vestiaire à trancher ne s’affichent pas dans l’espace d’un autre site', () => {
    const ok = /\{!baseKO && offresVestiaireIci\(\) \? <OffresVestiaireMessages\/> : null\}/.test(app) && /const offresVestiaireIci = \(\) => !espIci \|\| !espIci\.site \|\| espIci\.site === 'vestiaire';/.test(app);
    return ok || 'Vestiaire chez Vinted'; });
  await essai('M13', 'dans l’espace d’un autre site, pas de « Favoris » de Vinted (segment ni rangée du ⋯)', () => {
    const ok = /const favorisIciPermis = \(\) => \{ const x = siteDeLEspace\(\); return !x \|\| x === 'vinted'; \};/.test(c) && /favorisIciPermis\(\) && <div className="v2m-tete" data-msg-zone-tous="">/.test(c) && /onFavoris=\{favorisIciPermis\(\) \? \(\)=>setZoneMessages\('favoris'\) : null\}/.test(c);
    return ok || 'Favoris partout'; });
  await essai('M14', '« N conversations à surveiller » compte la liste montrée (celle qui porte les pastilles)', () => (/<CompteurArnaque key="arnaque" n=\{filsMontres\.filter\(/.test(ft)) || 'compte tous les fils');
  await essai('M33', 'l’étiquette « À répondre » suit la règle du nombre « À répondre » (Vinted compris)', () => (/\{aRepondreFil\(f\) \? <span className="vrm-kr-etat vrm-kr-a-repondre"/.test(ft) && !/attenteARepondre\(f\) != null \? <span className="vrm-kr-etat/.test(ft)) || 'eBay seul');
  await essai('M34', 'le gras « non lu » d’une rangée suit la règle du nombre « Non lues » (7 jours)', () => (/\(filNonLu\(f\) \? ' is-nonlu' : ''\)/.test(ft) && !/f\.nonLu === true \? ' is-nonlu'/.test(ft) && /\{filNonLu\(f\) \? <span className="vrm-sr-seul" data-fil-nonlu-dit/.test(ft)) || 'deux règles');
  await essai('M24', 'sans plancher : le texte nomme le geste (prix mini ou règle générale), jamais le prix d’achat ; « 1 € » sans nommer Vinted', () => {
    const bad = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) for (const f of ['messagesParfaits', 'contreOffre']) { const t = lire('src/i18n/langues/' + l + '/' + f + '.js');
      for (const k of ['mparf.contre.sansPlancher', 'mparf.contre.sansPlancher.art', 'mparf.contre.confirmerSans', 'mparf.contre.confirmerSans.art', 'contre.sansPlancher', 'mparf.contre.tropBas']) {
        const m = new RegExp('"' + k.replace(/\./g, '\\.') + '"\\s*:\\s*"([^"]*)"').exec(t); if (!m) continue;
        if (/achat|purchase|compra|acquisto|einkauf|Vinted/i.test(m[1])) bad.push(l + ':' + k); } }
    return !bad.length || bad; });
  await essai('M30', 'la veille du fil ouvert lit le fil À JOUR (son uuid reconnu), pas la fermeture du rendu d’ouverture', () => {
    const ok = /const openConvRef = React\.useRef\(openConv\); openConvRef\.current = openConv;/.test(c) && (c.match(/nomsDeConv\(openConvRef\.current\?\.conversation\)/g) || []).length === 2 && !/nomsDeConv\(openConv\.conversation\)/.test(c);
    return ok || 'fermeture périmée'; });

  // ── LES MINEURS ──
  const ag = nu(lire('src/agir/Agir.jsx')), rra = nu(lire('src/reponseAcheteurApp.js'));
  await essai('M31', 'la mémoire de l’IA apprend d’une réponse RELUE faite, jamais d’un simple dépôt', () => (/window\.dispatchEvent\(new CustomEvent\('vrm:agir-reponse-faite'/.test(ag) && /window\.addEventListener\('vrm:agir-reponse-faite', f\)/.test(p) && !/addEventListener\('vrm:agir-envoye'/.test(p)) || 'apprend au dépôt');
  await essai('M32', 'l’essai de Réglages n’invente aucun plancher (75 %) : SA règle générale, sinon aucune négociation', () => { const r = nu(lire('src/automatisations/ReglagesReponses.jsx')); return (/const plancherC = plancherDe\(fiche \|\| \{\}, regleGeneraleApp\(\), article\.prix\);/.test(r) && !/\* 75\)/.test(r)) || 'plancher inventé'; });
  await essai('M35', 'offre sans transaction : un lien « Ouvrir Vinted » (jamais une impasse)', () => (/a && a\.prixC && !tx && lienVinted \? <a className="sb-lien" href=\{lienVinted\}/.test(p)) || 'impasse');
  await essai('M36', 'la carte « annonce partie » : un bouton des 4 formes, aucun style en ligne', () => (/<Natif\.Bouton variante="texte" taille="compact" onClick=\{\(\)=>retirerConvDeLaListe\(openConv\)\} attrs=\{\{ 'data-offre-retirer': '' \}\}>/.test(c) && !/data-offre="annonce-partie" style=/.test(c)) || '5e forme');
  await essai('M37', 'la puce IA ne dessine qu’une étincelle (l’icône, pas un « ✦ » dans le libellé)', () => { const bad = ['fr', 'en', 'es', 'it', 'de'].filter((l) => /"iaNav\.rep\.b":\s*"✦/.test(lire('src/i18n/langues/' + l + '/rangement.js'))); return !bad.length || bad; });
  await essai('M40', 'un programme refusé dit combien et quoi faire (pluriel {n}, 5 langues)', () => { const bad = ['fr', 'en', 'es', 'it', 'de'].filter((l) => !/"mf\.issue\.refus":\s*\{"one":\s*"\{n\}[^"]+", "other":\s*"\{n\}/.test(lire('src/i18n/langues/' + l + '/messagesFavoris.js'))); return !bad.length || bad; });
  await essai('M41', 'ouvrir une conversation n’envoie rien à l’IA en ligne : seulement SON toucher « Rédiger avec l’IA »', () => (/iaEnLigne: null \}\)\)\)\(\)/.test(p) && /const redigerEnLigne = async \(\) =>/.test(p) && /onClick=\{redigerEnLigne\}/.test(p) && !/\.then\(async \(iaEnLigne\) => proposerReponse/.test(p)) || 'part à l’ouverture');
  await essai('M42', 'l’état de l’IA en ligne : une lecture pour plusieurs conversations (gardée, partagée)', async () => {
    const m = await moduleDe(lire, 'src/reponseAcheteurApp.js').catch(() => null);
    const src = /const ETAT_IA_MS = 3 \* 60000;/.test(rra) && /if \(!fetcher && g && g\.cle === cle && Date\.now\(\) - g\.at < ETAT_IA_MS\) return g\.promesse;/.test(rra);
    return src || 'relu à chaque conversation'; });
  return res;
}
const MUTATIONS = [
  ['M0', C, "if(role==='achat') return null;", ''],
  ['M1', C, 'plancherDe(numeros[itP]||{}, regleGeneraleApp(), prixOk)', 'plancherDe(numeros[itP]||{}, buyByNum)'],
  ['M2', C, "deMoi: m.mine ? true : (m.autre ? false : null)", 'deMoi: !!m.mine'],
  ['M3', CSS, '-webkit-line-clamp: unset !important;', ''],
  ['M6', C, 'enLigne: onlineAnnonceIds.has(itP)', "enLigne: (listings.items||[]).some((x)=>x && String(x.id)===itP)"],
  ['M8', K, "plancherC == null ? null : Number(plancherC), ", ''],
  ['M15', P, ": ['depot', 'offre', 'message', 'ok'].includes(offreEtape) ? null", ''],
  ['M16', RR, '&& !sansIA &&', '&&'],
  ['M17', P, '{a && a.prixC || !vRep.ok ? null', '{a && a.prixC ? null'],
  ['M19', C, '{/* (29 déc., revue messages n° 19)', '<div data-conv-lecture-seule="1"/>{/* (29 déc., revue messages n° 19)'],
  ['M20', C, '||carteOffreLa) return null;', ') return null;'],
  ['M21', 'src/i18n/langues/de/reponsesIA.js', '"rac.sujet.coupe"', '"rac.sujet.coupeX"'],
  ['M22', O, "if (v.etat === 'incertain') noter(c, 'aVerifier', r);", ''],
  ['M25', L, 'return motsBordereau === true && deVinted === true && domaineSur(url);', 'return motsBordereau === true;'],
  ['M27', O, "  if (avant && avant.etat === 'ok' && Date.now() - (Number(avant.at) || 0) < BLOQUE_OK_MS) return avant.etat;", ''],
  ['M10', C, "if(only==='messages' && filTous && prendreVue('offressansreponse')) { setZoneMessages('conversations'); setOsrTous(true); }", ''],
  ['M11', 'src/App.jsx', "typeof nonLuesEcran==='number' ? nonLuesEcran : ", ''],
  ['M12', 'src/App.jsx', '{!baseKO && offresVestiaireIci() ? <OffresVestiaireMessages/>', '{!baseKO ? <OffresVestiaireMessages/>'],
  ['M13', C, "onFavoris={favorisIciPermis() ? ()=>setZoneMessages('favoris') : null}", "onFavoris={()=>setZoneMessages('favoris')}"],
  ['M14', 'src/ecrans/FilsTous.jsx', '<CompteurArnaque key="arnaque" n={filsMontres.filter(', '<CompteurArnaque key="arnaque" n={fils.filter('],
  ['M33', 'src/ecrans/FilsTous.jsx', '{aRepondreFil(f) ? <span className="vrm-kr-etat', '{attenteARepondre(f) != null ? <span className="vrm-kr-etat'],
  ['M34', 'src/ecrans/FilsTous.jsx', "(filNonLu(f) ? ' is-nonlu' : '')", "(f.nonLu === true ? ' is-nonlu' : '')"],
  ['M24', 'src/i18n/langues/it/contreOffre.js', '"contre.sansPlancher": "Nessuna soglia', '"contre.sansPlancher": "Nessun prezzo d’acquisto'],
  ['M30', C, 'nomsDeConv(openConvRef.current?.conversation)', 'nomsDeConv(openConv.conversation)'],
  ['M31', P, "window.addEventListener('vrm:agir-reponse-faite', f);", "window.addEventListener('vrm:agir-envoye', f);"],
  ['M32', 'src/automatisations/ReglagesReponses.jsx', 'const plancherC = plancherDe(fiche || {}, regleGeneraleApp(), article.prix);', 'const plancherC = fiche ? plancherDe(fiche, regleGeneraleApp(), article.prix) : Math.round(Number(article.prix) * 75);'],
  ['M35', P, 'a && a.prixC && !tx && lienVinted ? <a', 'false ? <a'],
  ['M37', 'src/i18n/langues/en/rangement.js', '"iaNav.rep.b": "Suggest"', '"iaNav.rep.b": "✦ Suggest"'],
  ['M41', P, 'iaEnLigne: null })))()', 'iaEnLigne: entetes ? await iaEnLigneDe(entetes) : null })))()'],
  ['M42', 'src/reponseAcheteurApp.js', 'if (!fetcher && g && g.cle === cle && Date.now() - g.at < ETAT_IA_MS) return g.promesse;', ''],
  ['M9', IC, ": a.couleurs ? [a.couleurs] : [];", ": a.couleurs ? [a.couleurs] : iacMotsDe(a.description + ' ' + a.titre, IAC_COULEURS);"],
];
(async () => {
  const res = await verifier(); let rouges = 0;
  for (const r of res) { console.log(`${r.ok ? '✅' : '❌'} ${r.id} ${r.quoi}${r.ok ? '' : ' — ' + r.d}`); if (!r.ok) rouges++; }
  if (process.argv.includes('--mutation')) for (const [id, f, x, y] of MUTATIONS) {
    let r; try { r = (await verifier({ [f]: [[x, y]] })).find((q) => q.id === id); } catch (e) { console.log(`❌ mutation ${id} : ${e.message}`); rouges++; continue; }
    const ok = r && !r.ok; console.log(`${ok ? '✅' : '❌'} mutation ${id} (${path.basename(f)}) ⇒ ${ok ? 'rouge' : 'reste vert'}`); if (!ok) rouges++;
  }
  console.log(rouges ? `\n❌ audit-revue-messages-29dec : ${rouges} rouge(s)` : `\n✅ audit-revue-messages-29dec : ${res.length} verts, 0 rouge`);
  process.exit(rouges ? 1 : 0);
})();
