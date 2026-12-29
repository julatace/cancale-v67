// ═══════════════════════════════════════════════════════════════════════════
// LES MESSAGES AUX FAVORIS ÉCRITS PAR L'IA (24 déc. 2026, lot favoris-ia)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « l'intégration de l'IA pour l'abonnement à 19,99 booste ces messages favoris avec de l'IA » ;
// « pour le simple abonnement à 9,99, c'est juste automatique, une template » ; « on garde les messages aux favoris avec l'IA ».
//
// · À 9,99 € (et Gratuit) : le MODÈLE du vendeur et ses variantes, exactement comme avant (rien ne change ici).
// · À 19,99 € et plus (`iaPermise`, api/_lib/plan-regle.js — le serveur pose `messageIa` dans le travail de la file) :
//   chaque message est ÉCRIT PAR L'IA pour CE favori, à partir des FAITS de l'article (titre, marque, taille, état) et de
//   l'offre jointe éventuelle. L'IA ne voit AUCUN prix et n'en écrit aucun : le prix de l'offre est la variable
//   {prix_offre}, posée par l'extension avec l'offre RÉELLEMENT faite (la chaîne d'avant, `fpPreremplir`).
// · Peu de jetons : une consigne courte, les faits en quelques lignes, au plus 3 exemples courts (SES modèles), une sortie
//   de `sortieJetons` jetons, le cache PAR ARTICLE (un article = une demande, pas une par favori).
// · L'IA de Chrome d'abord (sur l'appareil, gratuite), sinon l'IA en ligne (POST /api/ai?mode=en-ligne, sorte `favori`,
//   consigne fixée par le serveur, porte `iaPermise`, aucune clé côté navigateur).
// · Tout échec (porte fermée, IA muette, délai, réponse illisible, un fait inventé) ⇒ le MODÈLE part : l'envoi n'est
//   JAMAIS bloqué ni retardé au-delà de `delaiMs`. La file, les plafonds (15/h), le rythme au hasard (20–60 s), le plancher
//   de l'offre et les gardes ne sont PAS ici et ne changent pas (api/_lib/favoris-file.js, l'extension).
//
// ⚠️ Le bloc entre les balises <favoris-ia-regle> est fait pour être RECOPIÉ tel quel dans
// vinted-sync-extension/background.js par le train extension (aucun import, aucun `export` dedans) ;
// `scripts/audit-favoris-ia.cjs` exige les deux copies identiques dès que la copie existe.
// Ce module est une CONSIGNE pour le modèle (jamais affichée) : ses phrases ne passent pas par tr().
// <favoris-ia-regle>
const FAVORI_IA = Object.freeze({
  texteMax: 280,        // le message rendu (caractères)
  faitMax: 80,          // chaque fait de l'article
  exemplesMax: 3,       // SES modèles montrés en exemple
  exempleMax: 220,      // chaque exemple
  donneesMax: 1100,     // la demande entière (faits + exemples)
  sortieJetons: 120,    // la sortie du modèle (jetons)
  delaiMs: 8000,        // au-delà, le modèle part
  cacheMs: 14 * 24 * 3600 * 1000,
  variables: ['{pseudo}', '{prix_offre}'],
});
const CONSIGNE_FAVORI = 'Tu écris le message court (1 ou 2 phrases, 200 caractères au plus) qu’un vendeur Vinted envoie à une personne '
  + 'qui a mis son article en favori. Imite le ton et la longueur des exemples du vendeur. Utilise UNIQUEMENT les faits donnés : '
  + 'n’invente ni défaut, ni matière, ni couleur, ni délai, ni authenticité. Aucun nombre sauf la taille donnée. Aucun prix : '
  + 'si une offre est jointe, écris {prix_offre} à la place de son prix ; sans offre, ne parle ni d’offre ni de remise. '
  + 'Pour saluer la personne, écris {pseudo}. Aucun lien, aucun contact. Aucun emoji, sauf si le style demandé en autorise un. '
  + 'Si une ligne « Style demandé » est donnée, elle passe AVANT le ton des exemples. Rends le JSON {"message": "..."} seul.';
const SCHEMA_FAVORI = { type: 'object', properties: { message: { type: 'string', maxLength: 280 } }, required: ['message'], additionalProperties: false };

// (27 déc., Julien : « je veux que l'on puisse paramétrer les messages aux favoris, le style de message, […] si on vouvoie ») LE STYLE, SON choix :
//   adresse 'tu' | 'vous' · ton 'chaleureux' | 'simple' | 'direct' · longueur 'court' | 'normal' · emoji (un au plus) · plus : SA phrase à dire.
//   Rien de choisi ⇒ null : le message d'avant, à l'identique. Le tutoiement demandé est VÉRIFIÉ (validerMessageFavoriIa), jamais supposé.
const STYLE_FAVORI = Object.freeze({ adresse: ['tu', 'vous', 'libre'], ton: ['chaleureux', 'simple', 'direct', 'libre'], longueur: ['court', 'normal', 'libre'], plusMax: 120 });
// (Julien, le même jour : « ça fait peut-être un peu trop familier ») Tant qu'il n'a rien choisi : vouvoyer, simplement. « Comme elle veut » se choisit.
const STYLE_FAVORI_DEFAUT = Object.freeze({ adresse: 'vous', ton: 'simple' });
function erreurPlusFavori(t) {
  const v = String(t == null ? '' : t);
  if (/https?:|www\.|@|\b[\w.-]+\.(?:com|fr|net|org|io)\b/i.test(v)) return 'lien';
  if (/€|\$|£|\beur(?:os?)?\b|\bprix\b|\boffr|\bremise|\br[ée]duc|\bpromo/i.test(v)) return 'prix';
  return '';
}
function styleFavoriPropre(x) {
  const o = x && typeof x === 'object' && !Array.isArray(x) ? x : {}, s = {};
  for (const k of ['adresse', 'ton', 'longueur']) if (STYLE_FAVORI[k].includes(o[k])) s[k] = o[k];
  if (o.emoji === true) s.emoji = true;
  if (typeof o.elan === 'boolean') s.elan = o.elan;
  const plus = String(o.plus == null ? '' : o.plus).replace(/[\u0000-\u001f\u007f{}<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, STYLE_FAVORI.plusMax);
  if (plus && !erreurPlusFavori(plus)) s.plus = plus;
  return Object.keys(s).length ? s : null;
}
function ligneStyleFavori(x) {
  const s = styleFavoriPropre(x); if (!s) return '';
  const l = [];
  if (s.adresse && s.adresse !== 'libre') l.push(s.adresse === 'vous' ? 'VOUVOIE la personne (vous, votre), jamais tu' : 'TUTOIE la personne (tu, ton), jamais vous');
  if (s.ton && s.ton !== 'libre') l.push({ chaleureux: 'ton chaleureux et souriant', simple: 'ton simple et naturel', direct: 'ton direct, sans formule' }[s.ton]);
  if (s.longueur && s.longueur !== 'libre') l.push(s.longueur === 'court' ? 'UNE seule phrase courte après le salut' : 'deux phrases');
  l.push(s.emoji ? 'un emoji au plus' : 'aucun emoji');
  // (27 déc., Julien : « je veux à chaque fois qu'on précipite un peu l'achat, qu'on dise qu'on est pressé ou qu'on va bientôt expédier ») Tant qu'il
  // n'a pas dit « Non ». Sans rien inventer : ni autre acheteur, ni « dernière chance », ni date.
  if (s.elan !== false) l.push('donne envie de se décider vite, d’une façon différente à chaque message : tu aimerais le vendre bientôt, ou tu l’expédies rapidement après l’achat ; jamais d’autre acheteur, jamais « dernière chance », aucune date');
  if (s.plus) l.push('dis aussi, avec tes mots : ' + s.plus);
  return 'Style demandé : ' + l.join(' ; ');
}
// Le tutoiement / vouvoiement demandé est-il tenu ? (le français seulement ; rien de demandé ⇒ oui)
function adresseTenueFavori(t, style) {
  const s = styleFavoriPropre(style); if (!s || !s.adresse || s.adresse === 'libre') return true;
  const v = ' ' + String(t || '').toLowerCase().replace(/\{[a-z_]+\}/g, ' ').replace(/[’]/g, "'") + ' ', B = '[^a-zà-ÿ0-9]';
  return s.adresse === 'vous' ? !new RegExp(B + "(?:tu|te|toi|ton|ta|tes|t')" + '(?:' + B + "|(?<=t')[a-zà-ÿ])").test(v) : !new RegExp(B + '(?:vous|votre|vos)' + B).test(v);
}

const fiaPropre = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f{}<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// Le MODE du message : 'ia' seulement si le serveur a dit oui (`messageIa === true`, posé par `iaPermise`) ; tout le reste
// (9,99 €, Gratuit, plan pas su, extension d'avant) ⇒ 'modele'. « Pas su » ne vaut pas « oui ».
function modeMessageFavori(travail) { return travail && travail.messageIa === true ? 'ia' : 'modele'; }
// Les FAITS de l'article (lus par l'extension sur l'annonce), bornés. Le prix n'en fait PAS partie : l'IA n'en voit aucun.
function faitsFavori(fav, offre) {
  const f = fav && typeof fav === 'object' ? fav : {};
  return {
    titre: fiaPropre(f.titre != null ? f.titre : f.article, FAVORI_IA.faitMax),
    marque: fiaPropre(f.marque, 40), taille: fiaPropre(f.taille, 30), etat: fiaPropre(f.etat, 40),
    offre: !!(offre && Number(offre.prix) > 0),
  };
}
// Les DONNÉES envoyées au modèle (la consigne est à part : CONSIGNE_FAVORI, ou celle du serveur — la même).
function donneesFavoriIa(faits, exemples, style) {
  const f = faits && typeof faits === 'object' ? faits : {};
  const l = ['Article : ' + (f.titre || '—'), 'Marque : ' + (f.marque || '—'), 'Taille : ' + (f.taille || '—'), 'État : ' + (f.etat || '—'),
    'Offre jointe : ' + (f.offre ? 'oui, écris {prix_offre}' : 'non')];
  const st = ligneStyleFavori(style); if (st) l.push(st);
  const ex = (Array.isArray(exemples) ? exemples : []).map((t) => fiaPropre(String(t == null ? '' : t).replace(/\{([a-z_]+)\}/gi, '[$1]'), FAVORI_IA.exempleMax))
    .filter(Boolean).slice(0, FAVORI_IA.exemplesMax);
  if (ex.length) l.push('Exemples du vendeur (son ton seulement ; [x] = une variable) :', ...ex.map((t) => '- ' + t));
  return l.join('\n').slice(0, FAVORI_IA.donneesMax);
}
// Les nombres PERMIS dans le message : ceux de la taille et du titre de l'article (jamais un prix).
function nombresPermisFavori(faits, style) {
  const s = new Set(); const f = faits && typeof faits === 'object' ? faits : {};
  for (const t of [f.taille, f.titre, (styleFavoriPropre(style) || {}).plus]) for (const n of String(t || '').match(/\d+(?:[.,]\d+)?/g) || []) s.add(n.replace(',', '.'));
  return s;
}
// LE MESSAGE DE L'IA, VÉRIFIÉ : le texte propre, ou null (⇒ le modèle part). Accepte la réponse brute (JSON ou texte).
function validerMessageFavoriIa(brut, faits, style) {
  let t = brut;
  if (typeof t === 'string') { const s = t.trim(); if (s.startsWith('{')) { try { t = JSON.parse(s); } catch (_) { return null; } } }
  if (t && typeof t === 'object') t = t.message;
  if (typeof t !== 'string') return null;
  t = t.replace(/\s+/g, ' ').trim().replace(/^["«“]\s*|\s*["»”]$/g, '');
  if (t.length < 8 || t.length > FAVORI_IA.texteMax) return null;
  const f = faits && typeof faits === 'object' ? faits : {};
  if (/https?:|www\.|@|\b[\w.-]+\.(?:com|fr|net|org|io)\b/i.test(t)) return null;              // aucun lien, aucun contact
  if (/€|\$|£|\beur(?:os?)?\b|\bprix\b(?!_)/i.test(t.replace(/\{prix_offre\}/g, ''))) return null;  // aucun prix écrit
  if ((t.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length > ((styleFavoriPropre(style) || {}).emoji ? 1 : 0)) return null;   // aucun emoji (un seul s'il l'a choisi)
  if (!adresseTenueFavori(t, style)) return null;                                              // SON tu / vous, tenu ou rien
  for (const v of t.match(/\{[^{}]*\}/g) || []) {                                               // seulement SES variables
    if (!FAVORI_IA.variables.includes(v)) return null;
    if (v === '{prix_offre}' && !f.offre) return null;                                         // un prix sans offre : jamais
  }
  if (/[{}]/.test(t.replace(/\{(?:pseudo|prix_offre)\}/g, ''))) return null;
  const permis = nombresPermisFavori(f, style);
  for (const n of t.replace(/\{[a-z_]+\}/g, '').match(/\d+(?:[.,]\d+)?/g) || []) if (!permis.has(n.replace(',', '.'))) return null;  // aucun nombre inventé
  if (!f.offre && /\boffr|\bremise|\br[ée]duc|\bpromo|\bdiscount|\bsconto|\brabatt|\bdescuento/i.test(t)) return null;  // aucune offre promise
  return t;
}
// ── (27 déc. soir, Julien : « elle clique sur générer et ça lui fait une template de 20 ou 30 messages d'un coup, et après c'est automatique »)
//    SES MESSAGES D'AVANCE : l'IA qu'IL a choisie en écrit 30 dans SON style ; l'envoi les prend à tour de rôle et n'appelle plus l'IA
//    (le coût ne suit plus le nombre d'envois). {pseudo}, {article} et {prix_offre} sont posés par l'extension. Chaque texte passe la même
//    vérification qu'un message écrit pour un favori ; un lot écrit AVEC offre ne sert qu'avec une offre, et l'inverse.
const FAVORI_LOT = Object.freeze({ n: 30, max: 30, min: 5, donneesMax: 2800, sortieJetons: 4096, paquet: 8, essais: 7 });   // (27 déc., Julien : « les 30 ») `paquet`, `essais` : l'IA de Chrome, un petit modèle, en écrit 8 à la fois
const CONSIGNE_FAVORI_LOT = 'Tu écris des messages courts et TOUS DIFFÉRENTS (1 ou 2 phrases, 200 caractères au plus chacun) qu’un vendeur Vinted envoie à une '
  + 'personne qui a mis un de ses articles en favori. La ligne « Nombre de messages » dit combien en écrire, ni plus ni moins. Ils serviront pour n’importe quel article : écris « {article} » pour le nommer (dans la moitié des '
  + 'messages environ ; c’est le titre exact de l’annonce, toujours entre guillemets) et {pseudo} pour saluer la personne. N’invente rien sur l’article : ni état, ni défaut, ni matière, ni couleur, ni taille, ni délai. '
  + 'Aucun nombre. Aucun prix : si une offre est jointe, chaque message l’annonce avec {prix_offre} à la place du prix ; sans offre, ne parle ni d’offre ni de '
  + 'remise. Aucun lien, aucun contact. Aucun emoji, sauf si le style demandé en autorise un. Varie les débuts, les tournures et la longueur. Si une ligne '
  + '« Style demandé » est donnée, elle passe avant tout. Si des débuts « Déjà écrits » sont donnés, n’en reprends aucun. Rends le JSON {"messages": ["...", "..."]} seul.';
const schemaFavoriLot = (n) => ({ type: 'object', properties: { messages: { type: 'array', maxItems: Math.max(1, Math.min(FAVORI_LOT.max + 2, Math.round(Number(n) || FAVORI_LOT.n))), items: { type: 'string', maxLength: 280 } } }, required: ['messages'], additionalProperties: false });
const SCHEMA_FAVORI_LOT = schemaFavoriLot(FAVORI_LOT.n);
// `plus` : { n (combien), deja (les textes déjà écrits : seuls leurs DÉBUTS partent, à ne pas reprendre) }.
function donneesFavoriLot(offre, style, exemples, plus) {
  const p = plus && typeof plus === 'object' ? plus : {}, n = Math.max(1, Math.min(FAVORI_LOT.max, Math.round(Number(p.n) || FAVORI_LOT.n)));
  const l = ['Nombre de messages : ' + n, 'Offre jointe : ' + (offre ? 'oui, écris {prix_offre}' : 'non')], st = ligneStyleFavori(style); if (st) l.push(st);
  const ex = (Array.isArray(exemples) ? exemples : []).map((t) => fiaPropre(String(t == null ? '' : t).replace(/\{([a-z_]+)\}/gi, '[$1]'), FAVORI_IA.exempleMax)).filter(Boolean).slice(0, FAVORI_IA.exemplesMax);
  if (ex.length) l.push('Exemples du vendeur ([x] = une variable) :', ...ex.map((t) => '- ' + t));
  const deja = (Array.isArray(p.deja) ? p.deja : []).map((t) => fiaPropre(String(t == null ? '' : t).replace(/\{([a-z_]+)\}/gi, '[$1]'), 200).slice(0, 46)).filter(Boolean).slice(0, FAVORI_LOT.max);
  if (deja.length) l.push('Déjà écrits (débuts) :', ...deja.map((t) => '- ' + t));
  return l.join('\n').slice(0, FAVORI_LOT.donneesMax);
}
const cleLotFavori = (t) => String(t || '').toLowerCase().replace(/[^a-zà-ÿ]/g, '');
// UN message du lot, vérifié : le texte propre, ou null.
function unDuLotFavori(t0, offre, style) {
  if (typeof t0 !== 'string') return null;
  const t = validerMessageFavoriIa(t0.replace(/\{article\}/g, '\u0002article\u0002'), { offre: offre === true }, style); if (!t) return null;
  const x = t.replace(/\u0002article\u0002/g, '{article}');
  if (!sensFavori(x)) return null;
  return (offre === true) === x.includes('{prix_offre}') ? x : null;
}
// (29 déc., photo de Julien : « Vous aimeriez le vendre bientôt… », « "Robe noire\ ») UNE PHRASE QUI A DU SENS : guillemets
//   appariés, aucune barre oblique inverse, et jamais « vendre » dit à l'ACHETEUR (c'est lui qui achète) — en 5 langues.
function sensFavori(x) {
  const t = String(x || '');
  if (/\\/.test(t)) return false;
  if (((t.match(/"/g) || []).length % 2) || ((t.match(/«/g) || []).length !== (t.match(/»/g) || []).length) || ((t.match(/“/g) || []).length !== (t.match(/”/g) || []).length)) return false;
  if (/\bvendre\b|\bvendu|\bsell(?:ing)?\b|\bvender(?:lo|la)?\b|\bvenderlo\b|\bvenderla\b|\bverkaufen\b/i.test(t)) return false;
  if (/^[^A-Za-zÀ-ÿ{¡¿"«“]/.test(t)) return false;
  return true;
}
// Les textes VÉRIFIÉS du lot (chacun une fois) ; `offre` : tous l'annoncent, ou aucun ; `deja` : ceux qu'il a déjà (jamais un doublon).
function validerLotFavoris(brut, offre, style, deja) {
  let j = brut; if (typeof j === 'string') { try { j = JSON.parse(j.slice(j.indexOf('{'), j.lastIndexOf('}') + 1)); } catch (_) { return []; } }
  const l = j && Array.isArray(j.messages) ? j.messages : [], vus = new Set((Array.isArray(deja) ? deja : []).map(cleLotFavori)), out = [];
  for (const t0 of l) {
    if (out.length >= FAVORI_LOT.max) break;
    const x = unDuLotFavori(t0, offre, style); if (!x || vus.has(cleLotFavori(x))) continue;
    vus.add(cleLotFavori(x)); out.push(x);
  }
  return out;
}
// (27 déc.) SON message écrit à la main : la MÊME vérification, et POURQUOI il est refusé — '' (bon) | 'court' | 'long' | 'lien' | 'prix' |
//   'offre_absente' | 'offre' | 'emoji' | 'tu' | 'vous' | 'nombre' | 'variable' | 'doublon' | 'forme'. `autres` : les messages qui restent.
function raisonLotFavori(texte, offre, style, autres) {
  const t = String(texte == null ? '' : texte).replace(/\s+/g, ' ').trim(), nu = t.replace(/\{(?:pseudo|article|prix_offre)\}/g, ' ');
  const bon = unDuLotFavori(t, offre, style);
  if (bon) return (Array.isArray(autres) ? autres : []).some((x) => cleLotFavori(x) === cleLotFavori(bon)) ? 'doublon' : '';
  if (t.length < 8) return 'court';
  if (t.length > FAVORI_IA.texteMax) return 'long';
  if (/[{}]/.test(nu)) return 'variable';
  if (/https?:|www\.|@|\b[\w.-]+\.(?:com|fr|net|org|io)\b/i.test(t)) return 'lien';
  if (offre !== true && t.includes('{prix_offre}')) return 'offre';
  if (/€|\$|£|\beur(?:os?)?\b|\bprix\b/i.test(nu)) return 'prix';
  const permis = nombresPermisFavori({}, style); if ((nu.match(/\d+(?:[.,]\d+)?/g) || []).some((n) => !permis.has(n.replace(',', '.')))) return 'nombre';
  if (offre === true && !t.includes('{prix_offre}')) return 'offre_absente';
  if (!adresseTenueFavori(t, style)) return (styleFavoriPropre(style) || {}).adresse === 'vous' ? 'vous' : 'tu';
  if (offre !== true && /\boffr|\bremise|\br[ée]duc|\bpromo|\bdiscount|\bsconto|\brabatt|\bdescuento/i.test(t)) return 'offre';
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t)) return 'emoji';
  return 'forme';
}
// `mains` : ceux qu'IL a réécrits (« Tout refaire » demande alors) ; `ia` : qui a écrit le lot ('chrome' | 'vrm').
function lotFavorisPropre(x) {
  const o = x && typeof x === 'object' && !Array.isArray(x) ? x : {}, textes = validerLotFavoris({ messages: Array.isArray(o.textes) ? o.textes : [] }, o.offre === true, Object.assign({}, styleFavoriPropre(o.style) || {}));
  if (!textes.length) return null;
  const mains = (Array.isArray(o.mains) ? o.mains : []).filter((t) => textes.includes(t));
  return Object.assign({ at: Number(o.at) || 0, offre: o.offre === true, style: styleFavoriPropre(o.style), textes }, mains.length ? { mains } : {}, o.ia === 'chrome' || o.ia === 'vrm' ? { ia: o.ia } : {});
}
// Le prochain, À TOUR DE RÔLE : tiré au hasard parmi ceux qui n'ont pas encore servi ; tous servis ⇒ le plus ancien. `convient(t)` (facultatif) :
//   un message qui ne peut pas partir pour ce favori (une variable pas sue) laisse sa place, le lot sert quand même.
function choisirDuLot(lot, offre, derniers, hasard, convient) {
  const L = (lot && Array.isArray(lot.textes) ? lot.textes : []).filter((t) => typeof convient !== 'function' || convient(t)); if (!L.length || lot.offre !== (offre === true)) return null;
  const d = (Array.isArray(derniers) ? derniers : []).filter((t) => L.includes(t)), servis = L.length > 1 ? d.slice(-(L.length - 1)) : [], P = L.filter((t) => !servis.includes(t));
  return P[Math.min(P.length - 1, Math.floor((typeof hasard === 'number' ? hasard : Math.random()) * P.length))];
}
// LA CLÉ DU CACHE : par ARTICLE (et selon qu'une offre est jointe) ; des faits changés ⇒ une autre clé.
function cleCacheFavoriIa(itemId, faits, style) {
  const f = faits && typeof faits === 'object' ? faits : {};
  const st = styleFavoriPropre(style), s = [f.titre, f.marque, f.taille, f.etat, ...(st ? [JSON.stringify(st)] : [])].join('\u0001');
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'vrm_fav_ia_' + String(itemId || '').replace(/[^0-9]/g, '').slice(0, 20) + '_' + (f.offre ? 'o' : 'n') + '_' + h.toString(36);
}
// Un moteur borné dans le temps : sa réponse, ou null (délai, exception).
function fiaAvecDelai(p, ms) {
  return new Promise((ok) => { let fini = false; const t = setTimeout(() => { if (!fini) { fini = true; ok(null); } }, ms);
    Promise.resolve(p).then((v) => { if (!fini) { fini = true; clearTimeout(t); ok(v); } }, () => { if (!fini) { fini = true; clearTimeout(t); ok(null); } }); });
}
// LE CHOIX DU TEXTE. x = { travail, modele (le texte du modèle déjà choisi par `choisirMessageFavori`), itemId, fav, offre,
//   exemples (SES modèles), style (SON style, `styleFavoriPropre`), moteurs: [ async (demande) => réponse brute | null ] (Chrome, puis en ligne),
//   cache: { lire(cle) → { texte, at } | null, ecrire(cle, valeur) }, maintenant }.
// → { texte, source: 'modele' | 'ia', raison } — JAMAIS d'exception, JAMAIS de texte vide si le modèle en a un.
async function messageFavoriFinal(x) {
  const o = x && typeof x === 'object' ? x : {};
  const modele = typeof o.modele === 'string' ? o.modele : '';
  if (modeMessageFavori(o.travail) !== 'ia') return { texte: modele, source: 'modele', raison: 'offre' };
  try {
    const faits = faitsFavori(o.fav, o.offre);
    if (!faits.titre && !faits.marque) return { texte: modele, source: 'modele', raison: 'faits' };
    const maintenant = Number.isFinite(Number(o.maintenant)) ? Number(o.maintenant) : Date.now();
    const cle = cleCacheFavoriIa(o.itemId, faits, o.style), cache = o.cache && typeof o.cache === 'object' ? o.cache : null;
    if (cache && typeof cache.lire === 'function') {
      const c = await fiaAvecDelai(cache.lire(cle), 1000);
      const ok = c && typeof c === 'object' && maintenant - Number(c.at) < FAVORI_IA.cacheMs ? validerMessageFavoriIa(c.texte, faits, o.style) : null;
      if (ok) return { texte: ok, source: 'ia', raison: 'cache' };
    }
    const demande = { consigne: CONSIGNE_FAVORI, donnees: donneesFavoriIa(faits, o.exemples, o.style), schema: SCHEMA_FAVORI, sortieJetons: FAVORI_IA.sortieJetons, article: 'annonce:' + String(o.itemId || '').replace(/[^0-9]/g, '') };
    let raison = 'ia_muette';
    for (const m of (Array.isArray(o.moteurs) ? o.moteurs : []).slice(0, 2)) {
      if (typeof m !== 'function') continue;
      const brut = await fiaAvecDelai(m(demande), FAVORI_IA.delaiMs);
      if (brut == null) continue;
      const t = validerMessageFavoriIa(brut, faits, o.style);
      if (!t) { raison = 'ia_refusee'; continue; }
      if (cache && typeof cache.ecrire === 'function') { try { await fiaAvecDelai(cache.ecrire(cle, { texte: t, at: maintenant }), 1000); } catch (_) { /* le cache ne bloque rien */ } }
      return { texte: t, source: 'ia', raison: 'ia' };
    }
    return { texte: modele, source: 'modele', raison };
  } catch (_) { return { texte: modele, source: 'modele', raison: 'erreur' }; }
}
// </favoris-ia-regle>

export { schemaFavoriLot, unDuLotFavori, raisonLotFavori, FAVORI_LOT, CONSIGNE_FAVORI_LOT, SCHEMA_FAVORI_LOT, donneesFavoriLot, validerLotFavoris, lotFavorisPropre, choisirDuLot, STYLE_FAVORI, STYLE_FAVORI_DEFAUT, styleFavoriPropre, erreurPlusFavori, ligneStyleFavori, adresseTenueFavori, FAVORI_IA, CONSIGNE_FAVORI, SCHEMA_FAVORI, modeMessageFavori, faitsFavori, donneesFavoriIa, nombresPermisFavori, validerMessageFavoriIa, cleCacheFavoriIa, messageFavoriFinal };
