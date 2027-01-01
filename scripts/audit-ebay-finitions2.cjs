// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : LES FINITIONS eBAY, 2e LOT (24 déc. 2026, lot ebay-finitions2)      node scripts/audit-ebay-finitions2.cjs
//  Points 19 à 50 de la lecture du 24 déc. (validés par Julien). EXÉCUTE les vrais modules avec des réponses d'eBay À LA FORME
//  DE LA DOCUMENTATION (Trading GetBestOffers : ItemBestOffersArray › ItemBestOffers › Item{BuyItNowPrice, SellingStatus} ›
//  BestOffers › BestOffer{Buyer{UserID, FeedbackScore}} ; RespondToBestOffer + SellerResponse ; Fulfillment getOrder
//  `buyerCheckoutNotes`) — forgées ici, aucune donnée réelle, AUCUN appel à eBay, aucune écriture en base.
//    O  les offres : prix de l'annonce et écart, évaluations, puces (prix mini, mi-chemin), garde du prix mini pour la
//       contre-offre, SON mot (jamais avec Accepter, 250 caractères), l'issue dite telle qu'elle est, la devise de la phrase ;
//    P  premier article et première connexion : ce que tu recevras, défauts, 24 photos, conseil sans source retiré, étape
//       Vinted, « Relier dans VRM », textes exacts (relecture, reconnexion) ;
//    T  états vides, textes et chiffres : seuil unique « ne se voit pas », signature hors « À faire », seuil d'Authenticité
//       retiré, prix de l'offre lu, pays nommés, eBay.fr en Europe, mots de .de/.it/.es, TVA en franchise, note de l'acheteur ;
//    I  5 langues, « article » jamais « paire », §2.8 (jamais « livraison gratuite »).
//  Preuve (§6) : lancé sur l'arbre d'avant (d4755ca), il est ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return !!c; };
const L = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import('file://' + path.join(R, f) + '?t=' + Math.random()); } catch (e) { console.log('   (import ' + f + ' : ' + (e && e.message) + ')'); return null; } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : exception', String(e && e.stack || e).slice(0, 300)); } };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const XML = (appel, corps) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-24T10:00:00.000Z</Timestamp><Ack>Success</Ack><Version>1349</Version>${corps}</${appel}Response>`;
const offreXml = ({ id = '5011111111', itemId = '110011112222', prix = '80.0', bin = '120.0', score = '0', avecPrix = true, statut = 'Active' } = {}) => XML('GetBestOffers',
  `<ItemBestOffersArray><ItemBestOffers><Role>Seller</Role><Item><ItemID>${itemId}</ItemID><Title>Article de banc</Title>${avecPrix ? `<BuyItNowPrice currencyID="EUR">${bin}</BuyItNowPrice><SellingStatus><CurrentPrice currencyID="EUR">${bin}</CurrentPrice></SellingStatus>` : ''}</Item>`
  + `<BestOffers><BestOffer><BestOfferID>${id}</BestOfferID><ExpirationTime>2099-12-26T10:00:00.000Z</ExpirationTime><Buyer><UserID>acheteur_banc</UserID>${score == null ? '' : `<FeedbackScore>${score}</FeedbackScore>`}</Buyer>`
  + `<Price currencyID="EUR">${prix}</Price><Status>${statut}</Status><Quantity>1</Quantity><BuyerMessage>Dispo ?</BuyerMessage></BestOffer></BestOffers></ItemBestOffers></ItemBestOffersArray>`);

(async () => {
  // ── O. LES OFFRES ─────────────────────────────────────────────────────────
  const G = await imp('api/_lib/ebay-gestion.js');
  await essaie('O lecture', async () => {
    const o = G.offresEbay(G.lireXmlEbay(offreXml({ score: '0' }), 'GetBestOffers'))[0];
    dit(o && o.prixAnnonce === '120.0' && o.deviseAnnonce === 'EUR', 'O1 (19) le prix de l’ANNONCE est lu (Item.BuyItNowPrice, sa devise)', o);
    dit(o && o.buyerScore === 0, 'O2 (21) 0 évaluation se lit 0 (Buyer.FeedbackScore), jamais « pas su »', o && o.buyerScore);
    const o2 = G.offresEbay(G.lireXmlEbay(offreXml({ avecPrix: false, score: null }), 'GetBestOffers'))[0];
    dit(o2 && o2.prixAnnonce === null && o2.buyerScore === null, 'O3 prix de l’annonce ou évaluations absents ⇒ null (rien inventé)', o2);
  });
  await essaie('O réponse', async () => {
    const appels = [];
    const tradingCall = async (token, call, inner) => {
      appels.push({ call, inner });
      if (call === 'GetBestOffers') return { ok: true, ack: 'Success', xml: offreXml({ statut: appels.filter((a) => a.call === 'RespondToBestOffer').length ? 'Countered' : 'Active' }) };
      if (call === 'RespondToBestOffer') return { ok: true, ack: 'Success', xml: XML('RespondToBestOffer', '') };
      return { ok: false };
    };
    const g = G.creerGestionEbay({ accessToken: async () => ({ ok: true, token: 'jeton' }), ebayJson: async () => ({ ok: false }), tradingCall, apiOrigin: 'https://api.ebay.invalid' });
    const base = { itemId: '110011112222', offerId: '5011111111', expectedPrice: '80.0', currency: 'EUR', confirme: true };
    const r1 = await g.repondreOffre({ ...base, decision: 'Counter', price: '100', message: 'Je peux à 100 € <merci>' }, 'owner');
    const w1 = appels.find((a) => a.call === 'RespondToBestOffer');
    dit(r1.body.ok && w1 && /<Action>Counter<\/Action>/.test(w1.inner) && /<SellerResponse>Je peux à 100 € &lt;merci&gt;<\/SellerResponse>/.test(w1.inner), 'O4 (23) SON mot part avec la contre-offre (SellerResponse, échappé)', w1 && w1.inner);
    appels.length = 0;
    await g.repondreOffre({ ...base, decision: 'Accept', message: 'merci' }, 'owner');
    const w2 = appels.find((a) => a.call === 'RespondToBestOffer');
    dit(w2 && !/SellerResponse/.test(w2.inner), 'O5 (23) jamais de mot avec une acceptation', w2 && w2.inner);
    appels.length = 0;
    const r3 = await g.repondreOffre({ ...base, decision: 'Decline', message: 'x'.repeat(251) }, 'owner');
    dit(!r3.body.ok && appels.length === 0, 'O6 (23) plus de 250 caractères ⇒ refusé AVANT tout appel à eBay', { r: r3.body, n: appels.length });
    appels.length = 0;
    await g.repondreOffre({ ...base, decision: 'Decline', message: 'Désolé, pas en dessous de 110.' }, 'owner');
    const w4 = appels.find((a) => a.call === 'RespondToBestOffer');
    dit(w4 && /<Action>Decline<\/Action><SellerResponse>Désolé, pas en dessous de 110\.<\/SellerResponse>/.test(w4.inner), 'O7 (23) SON mot part avec le refus', w4 && w4.inner);
  });
  const C = await imp('src/ebay/offreCarte.js');
  await essaie('O carte', async () => {
    const o = { price: '80.0', currency: 'EUR', prixAnnonce: '120.0', deviseAnnonce: 'EUR' };
    const e = C.ecartOffre(o);
    dit(e && e.annonceC === 12000 && e.pct === -33, 'O8 (19) « sur 120 €, −33 % »', e);
    dit(C.ecartOffre({ ...o, deviseAnnonce: 'GBP' }) === null && C.ecartOffre({ ...o, prixAnnonce: null }) === null, 'O9 (19) autre devise ou prix pas lu ⇒ rien (jamais converti)');
    const p = C.pucesContre(o, 9000);
    dit(JSON.stringify(p) === '[{"cle":"mini","c":9000},{"cle":"mi","c":10000}]', 'O10 (24) puces : prix mini 90 €, mi-chemin 100 €', p);
    dit(C.pucesContre(o, 7000).map((x) => x.cle).join() === 'mi' && C.pucesContre(o, 13000).map((x) => x.cle).join() === 'mi', 'O11 (24) un prix mini sous l’offre ou au-dessus du prix de l’annonce n’est pas proposé');
    dit(C.pucesContre({ ...o, currency: 'GBP', deviseAnnonce: 'GBP' }, 9000).map((x) => x.cle).join() === 'mi', 'O12 (24) le prix mini (en euros) n’est jamais proposé sur une offre en livres');
    dit(C.sousMini(8500, 'EUR', 9000) && !C.sousMini(9000, 'EUR', 9000) && !C.sousMini(8500, 'GBP', 9000) && !C.sousMini(8500, 'EUR', null), 'O13 (22) sous le prix mini : dit (en euros, mini lu), sinon rien');
    dit(C.cleSucces('Decline') === 'ebf2.offre.ok.refus' && C.cleSucces('Counter') === 'ebf2.offre.ok.contre' && C.cleSucces('Accept') === 'ebf2.offre.ok.accept', 'O14 (25) l’issue : « Refus envoyé », « Contre-offre de … envoyée », jamais « acceptée » pour les deux');
  });
  const vue = sansCommentaires(L('src/ebayGestion.jsx'));
  dit(/if\(rp && sousMini\(pc,o\.currency,rp\.miniC\)\)gardeTxt\+=trEbt\('ebe\.offre\.sousMini'/.test(vue) && /ebe\.offre\.sousMini/.test(vue.slice(vue.indexOf("if(decision==='Counter'){const pc"))), 'O15 (22) la contre-offre passe par la MÊME garde du prix mini que l’acceptation, dite dans la confirmation');
  dit(!/Réponse à l’offre acceptée par eBay/.test(vue) && /cleSucces\(decision\)/.test(vue), 'O16 (25) plus de « Réponse à l’offre acceptée par eBay » après un refus');
  dit(/data-ebay-offre-photo/.test(vue) && /reperes\.photoDe/.test(vue) && /photoDe: \(id\) => \{ const l = lienEbay\(id\)/.test(L('src/App.jsx')), 'O17 (20) la photo de l’offre vient du LIEN de l’annonce (identité), avec la pastille N°');
  dit(/data-ebay-offre-evals/.test(vue) && /data-ebay-offre-ecart/.test(vue) && /data-ebay-contre-puce/.test(vue) && /data-ebay-offre-mot/.test(vue), 'O18 la carte montre évaluations, écart, puces et le champ « un mot »');
  const IA = await imp('src/ebay/iaEbay.js');
  await essaie('O phrase', async () => {
    const gb = IA.phraseContreOffre({ contreC: 9000, plancherC: 8000, langue: 'en', devise: 'GBP' });
    const eu = IA.phraseContreOffre({ contreC: 9000, plancherC: 8000, langue: 'fr' });
    dit(/£90/.test(gb) && !/€/.test(gb) && /90 €/.test(eu), 'O19 (26) la phrase automatique dit « £90 » à l’acheteur d’eBay.co.uk, « 90 € » en euros', { gb, eu });
    dit(IA.phraseContreOffre({ contreC: 9000, plancherC: 8000, langue: 'en', devise: 'USD' }) === '', 'O20 (26) une devise inconnue ⇒ aucune phrase (jamais un montant faux)');
    dit(/profil: R\.ia\.profil, devise \}/.test(L('api/_lib/ebay-automatismes.js')), 'O21 (26) le moteur passe la devise de l’offre');
  });

  // ── P. PREMIER ARTICLE ET PREMIÈRE CONNEXION ──────────────────────────────
  const A = await imp('src/ebay/accompagnement.js');
  await essaie('P assistant', async () => {
    const b = { photos: Array.from({ length: 30 }, (_, i) => 'https://i.ebayimg.com/' + i + '.jpg'), titre: 'Baskets', categorie: { id: '15709' }, etat: '3000', requis: [], aspects: {}, description: '', prix: '80', colis: 'moyen', defauts: '  Trace au talon  ' };
    const it = A.itemAssistant(b);
    dit(A.PHOTOS_MAX === 24 && it && it.photos.length === 24, 'P1 (30) 24 photos, la limite d’eBay et de la route', it && it.photos.length);
    dit(it && it.conditionDescription === 'Trace au talon', 'P2 (29) SES défauts partent dans ConditionDescription', it && it.conditionDescription);
    const neuf = A.itemAssistant({ ...b, etat: '1000' });
    dit(neuf && !('conditionDescription' in neuf), 'P3 (29) jamais de défauts sur un article neuf (1000)');
  });
  const acc = sansCommentaires(L('src/ebay/Accompagnement.jsx'));
  dit(/ceQueTuRecevras\(/.test(acc) && /data-eba-recevras/.test(acc) && /marche: typeof j\.marche === 'string'/.test(acc), 'P4 (27) la confirmation dit ce qu’il recevra (règle existante, devise du site lu par pubverify)');
  dit(/if \(etape === 'prix'\) return null;/.test(acc), 'P5 (50) « Un prix rond se lit plus vite » n’est plus affiché (retiré, pas remplacé)');
  const RC = await imp('src/ebay/publierIa/recevras.js'), PM = await imp('src/ebay/prixMemeNet.js');
  await essaie('P recevras', async () => {
    const r = RC.ceQueTuRecevras({ prix: '80.00', modele: PM.modeleFraisEbay({ commandes: null, marketplace: 'EBAY_GB', statut: 'particulier', categorieId: '15709' }) });
    dit(r.etat !== 'ok' || r.netC > 0, 'P6 (27) pas de grille lue ⇒ pas de chiffre (« — »)', r);
  });
  const CB = await imp('src/ebay/connexionBelle.js');
  await essaie('P guide', async () => {
    dit(CB.etapesDe(true).join() === 'annonces,vinted,numeros,politiques,automatismes,fini' && CB.etapesDe(false).join() === CB.ETAPES.join(), 'P7 (31) Vinted relié ⇒ l’étape « Importer de Vinted » après les annonces ; sinon rien de changé');
    const d = CB.avecEtape(CB.avecEtape({}, 'annonces', 'fait'), 'vinted', 'fait');
    dit(CB.departDepuis(d).etapes.vinted === 'fait' && CB.etapeSuivante(d, CB.etapesDe(true)) === 'numeros' && CB.etapeSuivante({ etapes: { annonces: 'fait' } }, CB.etapesDe(true)) === 'vinted', 'P8 (31) l’étape se garde et se suit', CB.departDepuis(d));
  });
  const cx = sansCommentaires(L('src/ebay/ConnexionEbayBelle.jsx'));
  dit(/data-ecx-importer-vinted/.test(cx) && /data-ecx-relier/.test(cx) && /vintedRelie=\{vintedRelie\}/.test(L('src/ecrans/Ebay.jsx')) && /vintedRelie=\{Array\.isArray\(vintedAccounts\)/.test(L('src/App.jsx')), 'P9 (31, 32) « Importer mes annonces Vinted » et « Relier dans VRM » sont branchés');
  const fr = (f) => L('src/i18n/langues/fr/' + f + '.js');
  dit(!/toutes les 6 heures/.test(fr('ebayConnexion')) && /ouvres l'écran eBay/.test(fr('ebayConnexion')), 'P10 (33) plus de « toute seule toutes les 6 heures » : la relecture à l’ouverture, comme le code');
  dit(!/ajoute ce SKU chez eBay/.test(fr('ebayConnexion')) && /« Relier »/.test(fr('ebayConnexion')), 'P11 (32) le guide propose « Relier » dans VRM, plus « chez eBay »');
  dit(!/Déconnecter » ce compte/.test(L('api/_lib/ebay.js')) && !/Paramètres → Connexions/.test((fr('ebaytableau').match(/"ebt\.panne\.reconnecter\.geste": "[^"]*"/) || [''])[0]), 'P12 (34) jeton refusé : un toucher « Reconnecter », plus le chemin à quatre gestes');

  // ── T. ÉTATS VIDES, TEXTES, CHIFFRES ──────────────────────────────────────
  const eb = sansCommentaires(L('src/ecrans/Ebay.jsx'));
  dit(/data-ebay-ventes-vide="premiere"/.test(eb) && /data-ebay-ventes-publier/.test(eb), 'T1 (36) aucune vente et aucun filtre : « Tes ventes eBay arriveront ici » + Publier');
  dit(/data-ebay-brouillons-importer/.test(eb) && /data-ebg-vide-publier/.test(L('src/ebay/gerer/GererEbay.jsx')), 'T2 (37) brouillons et Gérer vides : un geste');
  dit(/sousTitre=\{tr\('ebf2\.boutique\.pourquoi'\)\}|<Pourquoi attrs=\{\{ 'data-ebg-pourquoi': 'boutique' \}\}>\{tr\('ebf2\.boutique\.pourquoi'\)\}<\/Pourquoi>/.test(L('src/ebay/gerer/GererEbay.jsx')), 'T3 (38) « Pas de boutique » dit à quoi elle sert (29 déc. : sous « Pourquoi ? »)');
  const TB = await imp('api/_lib/ebay-tableau.js'), AN = await imp('src/ebay/analyse.js');
  await essaie('T seuil', async () => {
    const vieux = '2026-11-01T00:00:00.000Z';
    const inv = TB.annoncesInvisibles({ annonces: [{ itemId: '110000000001', affichages: 70, vues: 3 }, { itemId: '110000000002', affichages: 150, vues: 3 }] }, [{ itemId: '110000000001', debut: vieux }, { itemId: '110000000002', debut: vieux }], Date.parse('2026-12-24'));
    dit(AN.SEUILS_ENTONNOIR.affichagesPeu === 100 && inv.invisibles.map((x) => x.itemId).join() === '110000000001', 'T4 (39) « ne se voit pas » = la règle de l’Analyse (moins de 100 affichages), une seule', inv);
    dit(/100/.test((fr('ebaytableau').match(/"ebt\.afaire\.invisibles\.geste": "[^"]*"/) || [''])[0]) && /seuil de VRM/.test(fr('ebaytableau')) && /ceux de VRM/.test(fr('ebayAnalyse')), 'T5 (39) le seuil est dit, et dit « de VRM »');
  });
  const TA = await imp('src/ebay/tableau.js');
  dit(TA && !TA.aFaireEbay({ tableau: { argent: { ko: { raison: 'signature' } } }, aExpedier: 0 }).some((x) => x.cle === 'signature'), 'T6 (40) « L’argent attend une clé de VRM » n’est plus dans « À faire »');
  const AG = await imp('src/ebay/authenticite.js');
  dit(AG && AG.propositionAG({ categorieId: '15709', prixC: 15000, devise: 'EUR' }, 'DE') === 'pas-su' && !/presse|2021|100 €/.test(fr('ebayEurope').match(/"ebayAG\.pourquoi": "[^"]*"/)[0]), 'T7 (41) le seuil d’Authenticité (presse 2021, non vérifié) a disparu : « pas su »');
  dit(!/20 €|19,99/.test((fr('ebaystats').match(/"ebst\.offre\.titre": "[^"]*"/) || ['20 €'])[0] + (fr('ebaySurveiller').match(/"ebs\.pub\.fermes\.aide": "[^"]*"/) || ['19,99'])[0]) && /PRIX_PRO_CENTIMES \/ 100/.test(L('src/ebay/stats/StatsEbay.jsx')) && /PRIX_PRO_CENTIMES \/ 100/.test(L('src/ebay/PubEbay.jsx')), 'T8 (42) le prix de l’offre est lu (PRIX_PRO_CENTIMES), plus écrit en dur');
  const RG = await imp('src/ebay/gerer/regles.js');
  dit(RG && typeof RG.paysNommes === 'function' && RG.paysNommes('de-DE').some((p) => p.code === 'DE' && p.nom === 'Deutschland') && /data-ebg-pays-choix/.test(L('src/ebay/gerer/GererEbay.jsx')) && !/placeholder="DE"/.test(L('src/ebay/gerer/GererEbay.jsx')), 'T9 (43) port par pays : une liste de pays nommés, plus « DE » à taper');
  const EU = await imp('src/ebay/europe.js'), EP = await imp('src/ebay/europePrix.js');
  dit(EU && EU.siteEurope('FR') && EU.siteEurope('FR').devise === 'EUR' && EP.prixSurSite({ site: 'FR', prixSourceC: 12000, regle: null }).ok && /if \(code === o\.source\.site\) continue;/.test(L('api/_lib/ebay-europe.js')), 'T10 (45) eBay.fr en arrivée depuis un autre site (le site d’origine toujours sauté)');
  dit(/'herren'/.test(eb) && /'damen'/.test(eb) && /abteilung\|reparto\|departamento/.test(eb) && /'turnschuhe'/.test(eb), 'T11 (46) « Herren », « Damen », « Abteilung », « Turnschuhe » : les mots d’eBay.de, .it, .es');
  dit(/tva_regime === 'franchise'/.test(L('src/ebay/FeuilleParametresEbay.jsx')) && /data-ebay-tva-franchise/.test(L('src/ebay/FeuilleParametresEbay.jsx')), 'T12 (47) en franchise de TVA (Ma facture), le champ TVA le dit');
  dit(/QuestionGestes/.test(vue) && /gererrepondrepublic/.test(L('src/ebay/gerer/QuestionGestes.jsx')), 'T13 (48) répondre en public : le même geste dans Messages et dans Gérer');
  dit(/data\.order\.buyerCheckoutNotes/.test(vue) && /peutExpedier && typeof data\.order\.buyerCheckoutNotes/.test(vue) && /delete c\.buyer; delete c\.buyerCheckoutNotes;/.test(L('api/_lib/ebay-historique.js')), 'T14 (49) la note de l’acheteur est montrée sur la commande à envoyer, jamais gardée dans l’historique');

  // ── I. LANGUES, VOCABULAIRE, §2.8 ─────────────────────────────────────────
  const langues = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const m = await imp('src/i18n/langues/' + l + '.js'); langues[l] = (m && m.default) || {}; }
  const cles = Object.keys((await imp('src/i18n/langues/fr/ebayFinitions2.js') || {}).default || {});
  const sources = ['src/ebayGestion.jsx', 'src/ebay/Accompagnement.jsx', 'src/ebay/ConnexionEbayBelle.jsx', 'src/ecrans/Ebay.jsx', 'src/ebay/gerer/GererEbay.jsx', 'src/ebay/FeuilleParametresEbay.jsx'].map(L).join('\n');
  const utilisees = [...new Set((sources.match(/ebf2\.[a-zA-Z0-9.]+/g) || []).filter((k) => !k.endsWith('.')))];
  const manquent = utilisees.filter((k) => !cles.includes(k) && !(k + '.mini' in langues.fr) && !(k === 'ebf2.offre.puce'));
  dit(cles.length >= 25 && !manquent.length, 'I1 chaque clé ebf2.* utilisée existe', manquent);
  const trous = []; for (const l of Object.keys(langues)) for (const k of [...cles, 'ecx.etape.vinted.titre']) if (langues[l][k] == null) trous.push(l + ':' + k);
  dit(!trous.length, 'I2 les 5 langues ont chaque texte', trous);
  const frTextes = cles.map((k) => JSON.stringify(langues.fr[k])).join(' ');
  dit(!/\bpaires?\b/i.test(frTextes) && !/livraison gratuite|port offert/i.test(frTextes), 'I3 « article », jamais « paire » ; jamais « livraison gratuite » (§2.8)');
  dit(!/fetch\(|appelerEbay/.test(L('src/ebay/offreCarte.js')), 'I4 la carte d’offre est une règle pure : elle n’écrit rien');

  console.log('\n' + ok + ' ✅ · ' + ko + ' ❌');
  process.exitCode = ko ? 1 : 0;
})();
