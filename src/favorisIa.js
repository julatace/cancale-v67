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
  if (s.elan !== false) l.push('dis simplement, une fois, que tu peux l’expédier rapidement ; aucune pression : jamais « bientôt », jamais « vendre », jamais d’autre acheteur, jamais « dernière chance », aucune date');
  if (s.plus) l.push('dis aussi, avec tes mots : ' + s.plus);
  return 'Style demandé : ' + l.join(' ; ');
}
// Le tutoiement / vouvoiement demandé est-il tenu ? (le français seulement ; rien de demandé ⇒ oui)
// (29 déc.) sans lookbehind (Safari < 16.4, audit-safari) : « t' » collé à une lettre s'écrit dans l'alternative, même réponse.
function adresseTenueFavori(t, style) {
  const s = styleFavoriPropre(style); if (!s || !s.adresse || s.adresse === 'libre') return true;
  const v = ' ' + String(t || '').toLowerCase().replace(/\{[a-z_]+\}/g, ' ').replace(/[’]/g, "'") + ' ', B = '[^a-zà-ÿ0-9]';
  return s.adresse === 'vous' ? !new RegExp(B + "(?:(?:tu|te|toi|ton|ta|tes|t')" + B + "|t'[a-zà-ÿ])").test(v) : !new RegExp(B + '(?:vous|votre|vos)' + B).test(v);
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
const PRESSION_FAVORI = /\bbient[ôo]t\b|d[ée]p[êe]ch|\bne\s+tard(?:ez|e)\s+pas|derni[èe]re\s+chance|avant\s+qu['’]\s*(?:il|elle)\s+(?:ne\s+)?(?:parte|s['’]en)|\bpress[ée]e?s?\b|\b[ée]couler\b|\bliquider\b|\bhurry\b|last\s+chance|before\s+it['’]?s\s+gone|\bsoon\b|don['’]?t\s+wait|date\s+prisa|[úu]ltima\s+oportunidad|\bpronto\b|antes\s+de\s+que\s+(?:se|lo|la)|sbrigat|ultima\s+occasione|\bpresto\b|prima\s+che\s+(?:sia|vada|lo|la)|beeil|letzte\s+chance|\bbald\b|bevor\s+(?:es|er|sie)\s+weg/i;
function sensFavori(x) {
  const t = String(x || '');
  if (/\\/.test(t)) return false;
  if (((t.match(/"/g) || []).length % 2) || ((t.match(/«/g) || []).length !== (t.match(/»/g) || []).length) || ((t.match(/“/g) || []).length !== (t.match(/”/g) || []).length)) return false;
  if (/\bvendre\b|\bvendu|\bsell(?:ing)?\b|\bvender(?:lo|la)?\b|\bvenderlo\b|\bvenderla\b|\bverkaufen\b/i.test(t)) return false;
  if (/^[^A-Za-zÀ-ÿ{¡¿"«“]/.test(t)) return false;
  // (29 déc., Julien : « je souhaite vendre cette blouse bientôt » se lit « achète maintenant ») AUCUNE PRESSION, en 5 langues : ni « bientôt »,
  //   ni « dépêche-toi », ni « dernière chance », ni « avant qu'il parte » ; et un ton posé : un « ! » au plus, trois phrases au plus.
  if (PRESSION_FAVORI.test(t)) return false;
  if ((t.match(/!/g) || []).length > 1 || (t.replace(/\{[a-z_]+\}/g, 'x').match(/[.!?…]+(?=\s|$)/g) || []).length > 3) return false;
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
  const exemples = (Array.isArray(o.exemples) ? o.exemples : []).filter((t) => typeof t === 'string' && t.length >= 8 && t.length <= 280 && !/[<>\\]/.test(t)).slice(0, 5);   // SES exemples (29 déc.)
  return Object.assign({ at: Number(o.at) || 0, offre: o.offre === true, style: styleFavoriPropre(o.style), textes }, mains.length ? { mains } : {}, exemples.length ? { exemples } : {}, o.ia === 'chrome' || o.ia === 'vrm' || o.ia === 'ecrit' ? { ia: o.ia } : {});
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
// ── (29 déc., Julien, son choix : « Messages écrits par VRM ») LES MESSAGES ÉCRITS PAR VRM : trente textes relus à la main, courts et
//    simples (« Bonjour, merci d'avoir ajouté mon article en favori, je peux l'expédier rapidement, bonne journée »), {pseudo} et {article}
//    posés par l'extension. C'est le lot PAR DÉFAUT (aucune IA appelée, rien d'inventé) ; il peut les modifier ou les retirer un par un ;
//    l'IA (Chrome ou VRM) reste un choix, derrière. Quatre séries : vous / tu, sans offre / avec offre (un lot est tout avec offre ou tout
//    sans). Chacun passe `unDuLotFavori` et `sensFavori` (scripts/audit-favoris-ecrits.cjs).
const FAVORI_ECRITS = Object.freeze({
  vous: Object.freeze([
    'Bonjour {pseudo}, merci d’avoir ajouté mon article en favori. Je peux l’expédier rapidement. Bonne journée.',
    'Bonjour {pseudo}, merci pour votre favori sur « {article} ». Je reste disponible si vous avez une question.',
    'Bonjour {pseudo}, merci pour le favori. L’article est toujours disponible.',
    'Bonjour {pseudo}, « {article} » est toujours disponible. Je réponds volontiers à vos questions.',
    'Merci pour votre favori, {pseudo}. Si vous voulez des photos en plus, demandez-moi.',
    'Bonjour {pseudo}, merci de votre intérêt pour « {article} ». Je l’envoie rapidement après l’achat.',
    'Bonjour {pseudo}, merci pour le favori. Je soigne l’emballage de chaque envoi.',
    'Bonjour {pseudo}, une question sur « {article} » ? Je vous réponds avec plaisir.',
    'Merci {pseudo} pour le favori. J’expédie rapidement après l’achat. Bonne journée.',
    'Bonjour {pseudo}, merci d’avoir mis « {article} » en favori. Il est toujours disponible.',
    'Bonjour {pseudo}, merci d’avoir remarqué cet article. Je suis disponible pour toute question.',
    'Bonjour {pseudo}, merci pour votre favori. Dites-moi si je peux vous aider.',
    'Bonjour {pseudo}, merci pour le favori sur « {article} ». Bonne journée.',
    'Merci pour le favori, {pseudo}. L’article est disponible et je l’envoie avec soin.',
    'Bonjour {pseudo}, merci pour votre favori. Si « {article} » vous intéresse, je l’expédie rapidement.',
    'Bonjour {pseudo}, merci pour votre intérêt. Une mesure ou une photo en plus vous aiderait ?',
    'Bonjour {pseudo}, j’ai vu votre favori sur « {article} ». Je reste disponible.',
    'Bonjour {pseudo}, merci pour le favori. L’article est disponible, je peux l’envoyer rapidement.',
    'Merci {pseudo} d’avoir ajouté « {article} » à vos favoris. Je suis là si vous avez une question.',
    'Bonjour {pseudo}, l’article est toujours disponible. Je vous souhaite une bonne journée.',
    'Bonjour {pseudo}, merci pour votre favori sur « {article} ». Je l’emballe avec soin.',
    'Bonjour {pseudo}, merci pour le favori. Au moindre doute sur un détail, demandez-moi.',
    'Bonjour {pseudo}, merci de suivre « {article} ». Je réponds ici à toutes vos questions.',
    'Merci pour votre favori, {pseudo}. N’hésitez pas à m’écrire si besoin.',
    'Bonjour {pseudo}, merci pour le favori. Je suis disponible pour vous renseigner sur « {article} ».',
    'Bonjour {pseudo}, merci d’avoir ajouté cet article à vos favoris. Il peut partir rapidement.',
    'Bonjour {pseudo}, merci pour votre favori. « {article} » est prêt à être envoyé.',
    'Bonjour {pseudo}, merci pour votre favori. Je vous souhaite une bonne journée.',
    'Bonjour {pseudo}, merci pour le favori. Écrivez-moi si vous avez besoin de quoi que ce soit.',
    'Merci {pseudo} pour votre favori. L’article est disponible, je reste à votre disposition.',
  ]),
  tu: Object.freeze([
    'Salut {pseudo}, merci d’avoir ajouté mon article en favori. Je peux l’expédier rapidement. Bonne journée.',
    'Salut {pseudo}, merci pour ton favori sur « {article} ». Je reste dispo si tu as une question.',
    'Salut {pseudo}, merci pour le favori. L’article est toujours disponible.',
    'Salut {pseudo}, « {article} » est toujours disponible. Je réponds volontiers à tes questions.',
    'Merci pour ton favori, {pseudo}. Si tu veux des photos en plus, demande-moi.',
    'Salut {pseudo}, merci de ton intérêt pour « {article} ». Je l’envoie rapidement après l’achat.',
    'Salut {pseudo}, merci pour le favori. Je soigne l’emballage de chaque envoi.',
    'Salut {pseudo}, une question sur « {article} » ? Je te réponds avec plaisir.',
    'Merci {pseudo} pour le favori. J’expédie rapidement après l’achat. Bonne journée.',
    'Salut {pseudo}, merci d’avoir mis « {article} » en favori. Il est toujours disponible.',
    'Salut {pseudo}, merci d’avoir remarqué cet article. Je suis dispo pour toute question.',
    'Salut {pseudo}, merci pour ton favori. Dis-moi si je peux t’aider.',
    'Salut {pseudo}, merci pour le favori sur « {article} ». Bonne journée.',
    'Merci pour le favori, {pseudo}. L’article est disponible et je l’envoie avec soin.',
    'Salut {pseudo}, merci pour ton favori. Si « {article} » t’intéresse, je l’expédie rapidement.',
    'Salut {pseudo}, merci pour ton intérêt. Une mesure ou une photo en plus t’aiderait ?',
    'Salut {pseudo}, j’ai vu ton favori sur « {article} ». Je reste dispo.',
    'Salut {pseudo}, merci pour le favori. L’article est disponible, je peux l’envoyer rapidement.',
    'Merci {pseudo} d’avoir ajouté « {article} » à tes favoris. Je suis là si tu as une question.',
    'Salut {pseudo}, l’article est toujours disponible. Je te souhaite une bonne journée.',
    'Salut {pseudo}, merci pour ton favori sur « {article} ». Je l’emballe avec soin.',
    'Salut {pseudo}, merci pour le favori. Au moindre doute sur un détail, demande-moi.',
    'Salut {pseudo}, merci de suivre « {article} ». Je réponds ici à toutes tes questions.',
    'Merci pour ton favori, {pseudo}. N’hésite pas à m’écrire si besoin.',
    'Salut {pseudo}, merci pour le favori. Je suis dispo pour te renseigner sur « {article} ».',
    'Salut {pseudo}, merci d’avoir ajouté cet article à tes favoris. Il peut partir rapidement.',
    'Salut {pseudo}, merci pour ton favori. « {article} » est prêt à être envoyé.',
    'Salut {pseudo}, merci pour ton favori. Je te souhaite une bonne journée.',
    'Salut {pseudo}, merci pour le favori. Écris-moi si tu as besoin de quoi que ce soit.',
    'Merci {pseudo} pour ton favori. L’article est disponible, je reste à ta disposition.',
  ]),
  vousOffre: Object.freeze([
    'Bonjour {pseudo}, merci pour votre favori. Je vous propose « {article} » à {prix_offre}.',
    'Bonjour {pseudo}, merci pour le favori. Je vous ai fait une offre à {prix_offre}.',
    'Bonjour {pseudo}, merci d’avoir ajouté mon article en favori. Je vous le laisse à {prix_offre}. Bonne journée.',
    'Bonjour {pseudo}, je vous envoie une offre à {prix_offre} pour « {article} ». Je reste disponible.',
    'Merci pour votre favori, {pseudo}. Je peux vous laisser l’article à {prix_offre}.',
    'Bonjour {pseudo}, « {article} » est à {prix_offre} pour vous. Je l’expédie rapidement.',
    'Bonjour {pseudo}, merci pour votre favori. Je vous propose l’article à {prix_offre}, envoi soigné.',
    'Bonjour {pseudo}, si « {article} » vous intéresse, je vous le laisse à {prix_offre}.',
    'Merci {pseudo} pour le favori. Une offre à {prix_offre} vous attend sur l’article.',
    'Bonjour {pseudo}, merci pour le favori. « {article} » à {prix_offre} pour vous.',
    'Bonjour {pseudo}, merci de votre intérêt pour l’article. Je vous le propose à {prix_offre}.',
    'Bonjour {pseudo}, « {article} » peut être à vous pour {prix_offre}. L’offre est dans la conversation.',
    'Bonjour {pseudo}, merci pour votre favori. Je vous fais une offre à {prix_offre}.',
    'Merci pour votre favori, {pseudo}. Offre à {prix_offre}, et j’envoie rapidement après l’achat.',
    'Bonjour {pseudo}, merci pour le favori sur « {article} ». Je vous le propose à {prix_offre}.',
    'Bonjour {pseudo}, je vous laisse l’article à {prix_offre}. Dites-moi si vous voulez une photo en plus.',
    'Bonjour {pseudo}, pour votre favori, « {article} » passe à {prix_offre}.',
    'Bonjour {pseudo}, merci pour le favori. L’article est à {prix_offre} pour vous, prêt à partir.',
    'Merci {pseudo} d’avoir mis « {article} » en favori. Je vous fais une offre à {prix_offre}.',
    'Bonjour {pseudo}, je vous propose {prix_offre} pour l’article. Bonne journée.',
    'Bonjour {pseudo}, « {article} » est à {prix_offre} pour vous. Je l’emballe avec soin.',
    'Bonjour {pseudo}, merci pour le favori. Une offre à {prix_offre} est partie pour vous.',
    'Bonjour {pseudo}, merci pour votre favori. Je vous laisse « {article} » à {prix_offre}.',
    'Merci pour votre favori, {pseudo}. L’article est à {prix_offre} pour vous, je l’envoie rapidement.',
    'Bonjour {pseudo}, je peux vous proposer « {article} » à {prix_offre}. Je reste disponible.',
    'Bonjour {pseudo}, merci d’avoir remarqué cet article. Je vous le propose à {prix_offre}.',
    'Bonjour {pseudo}, merci pour le favori. Je vous fais une offre à {prix_offre} sur « {article} ».',
    'Bonjour {pseudo}, l’offre à {prix_offre} est pour vous. Je reste disponible pour toute question.',
    'Bonjour {pseudo}, « {article} » à {prix_offre}, si cela vous convient. Je l’expédie rapidement.',
    'Merci {pseudo} pour votre favori. Je vous propose l’article à {prix_offre}. Bonne journée.',
  ]),
  tuOffre: Object.freeze([
    'Salut {pseudo}, merci pour ton favori. Je te propose « {article} » à {prix_offre}.',
    'Salut {pseudo}, merci pour le favori. Je t’ai fait une offre à {prix_offre}.',
    'Salut {pseudo}, merci d’avoir ajouté mon article en favori. Je te le laisse à {prix_offre}. Bonne journée.',
    'Salut {pseudo}, je t’envoie une offre à {prix_offre} pour « {article} ». Je reste dispo.',
    'Merci pour ton favori, {pseudo}. Je peux te laisser l’article à {prix_offre}.',
    'Salut {pseudo}, « {article} » est à {prix_offre} pour toi. Je l’expédie rapidement.',
    'Salut {pseudo}, merci pour ton favori. Je te propose l’article à {prix_offre}, envoi soigné.',
    'Salut {pseudo}, si « {article} » t’intéresse, je te le laisse à {prix_offre}.',
    'Merci {pseudo} pour le favori. Une offre à {prix_offre} t’attend sur l’article.',
    'Salut {pseudo}, merci pour le favori. « {article} » à {prix_offre} pour toi.',
    'Salut {pseudo}, merci de ton intérêt pour l’article. Je te le propose à {prix_offre}.',
    'Salut {pseudo}, « {article} » peut être à toi pour {prix_offre}. L’offre est dans la conversation.',
    'Salut {pseudo}, merci pour ton favori. Je te fais une offre à {prix_offre}.',
    'Merci pour ton favori, {pseudo}. Offre à {prix_offre}, et j’envoie rapidement après l’achat.',
    'Salut {pseudo}, merci pour le favori sur « {article} ». Je te le propose à {prix_offre}.',
    'Salut {pseudo}, je te laisse l’article à {prix_offre}. Dis-moi si tu veux une photo en plus.',
    'Salut {pseudo}, pour ton favori, « {article} » passe à {prix_offre}.',
    'Salut {pseudo}, merci pour le favori. L’article est à {prix_offre} pour toi, prêt à partir.',
    'Merci {pseudo} d’avoir mis « {article} » en favori. Je te fais une offre à {prix_offre}.',
    'Salut {pseudo}, je te propose {prix_offre} pour l’article. Bonne journée.',
    'Salut {pseudo}, « {article} » est à {prix_offre} pour toi. Je l’emballe avec soin.',
    'Salut {pseudo}, merci pour le favori. Une offre à {prix_offre} est partie pour toi.',
    'Salut {pseudo}, merci pour ton favori. Je te laisse « {article} » à {prix_offre}.',
    'Merci pour ton favori, {pseudo}. L’article est à {prix_offre} pour toi, je l’envoie rapidement.',
    'Salut {pseudo}, je peux te proposer « {article} » à {prix_offre}. Je reste dispo.',
    'Salut {pseudo}, merci d’avoir remarqué cet article. Je te le propose à {prix_offre}.',
    'Salut {pseudo}, merci pour le favori. Je te fais une offre à {prix_offre} sur « {article} ».',
    'Salut {pseudo}, l’offre à {prix_offre} est pour toi. Je reste dispo pour toute question.',
    'Salut {pseudo}, « {article} » à {prix_offre}, si ça te va. Je l’expédie rapidement.',
    'Merci {pseudo} pour ton favori. Je te propose l’article à {prix_offre}. Bonne journée.',
  ]),
});
// LE LOT ÉCRIT PAR VRM pour CE style (seul le tu / vous compte : rien de choisi ou « libre » ⇒ vous) et CETTE offre, vérifié comme un autre.
// (29 déc., Julien : « je veux écrire mes exemples, et qu'on en prépare une trentaine dans le même style ») SANS IA, PAR RÈGLES, depuis SES
//   exemples : la salutation et la fin échangées (les siennes d'abord), l'ordre de ses phrases inversé, « mon article » ⇔ « {article} » ;
//   rien d'autre n'est inventé, sauf, quand il fait une offre et que son exemple n'en parle pas, UNE phrase d'offre de VRM. Chaque variante
//   passe le validateur (`unDuLotFavori`, donc `sensFavori` : aucune pression, aucun « vendre ») ; ses exemples eux-mêmes d'abord. Au plus `n`.
const SALUT_FAVORI_RE = /^((?:bonjour|bonsoir|salut|coucou|hello|hey)(?:\s+\{pseudo\})?)\s*[,!.]?\s*/i;
const FIN_FAVORI_RE = /^(?:(?:tr[èe]s\s+)?(?:bonne|belle|excellente)\s+(?:journ[ée]e|soir[ée]e|semaine|fin\s+de\s+journ[ée]e)|cordialement|[àa]\s+(?:plus|tr[èe]s\s+vite))\b[^.!?]*[.!?]?$/i;
function variantesFavoriParRegles(exemples, offre, style, n = 30) {
  const tu = !!(style && style.adresse === 'tu'), off = offre === true;
  const ex = (Array.isArray(exemples) ? exemples : []).map((t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim()).filter((t) => t.length >= 8 && t.length <= 280).slice(0, 5);
  if (!ex.length) return [];
  // Ses phrases ; une phrase faite de deux propositions (« merci pour le favori, je peux l'expédier rapidement ») compte pour deux, chacune
  //   d'au moins trois mots ; une fin écrite en proposition (« …, bonne journée ») devient SA fin.
  const point = (x) => (/[.!?…]$/.test(x) ? x : x + '.'), maj = (x) => x.charAt(0).toUpperCase() + x.slice(1), mots = (x) => x.split(/\s+/).filter(Boolean).length;
  // (29 déc.) sans lookbehind (Safari < 16.4, audit-safari) : la même coupe que `t.split(/(?<=[.!?…])\s+/)`.
  const phrasesDe = (t) => { const o = []; let de = 0; for (const m of t.matchAll(/[.!?…](\s+)/g)) { const a = m.index + 1; o.push(t.slice(de, a)); de = a + m[1].length; } o.push(t.slice(de)); return o; };
  const coupe = (t) => phrasesDe(t).map((x) => x.trim()).filter(Boolean).flatMap((x) => {
    const c = x.replace(/[.!?…]+$/, '').split(/,\s+/);
    return c.length >= 2 && c.length <= 3 && c.every((y) => mots(y) >= 2) && c.slice(0, -1).every((y) => mots(y) >= 3) ? c.map((y) => point(maj(y.trim()))) : [point(x)];
  });
  const salutsLui = [], finsLui = [], corps = [];
  for (const t of ex) {
    const m = SALUT_FAVORI_RE.exec(t), sal = m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : '', reste = m ? t.slice(m[0].length) : t;
    if (sal && !salutsLui.includes(sal)) salutsLui.push(sal);
    const ph = coupe(reste), fins = ph.filter((x) => FIN_FAVORI_RE.test(x)), milieu = ph.filter((x) => !FIN_FAVORI_RE.test(x));
    for (const f of fins) if (!finsLui.includes(f)) finsLui.push(f);
    if (milieu.length) corps.push(milieu);
  }
  if (!corps.length) return [];
  const saluts = salutsLui.concat(tu ? ['Salut {pseudo}', 'Bonjour {pseudo}', 'Bonjour'] : ['Bonjour {pseudo}', 'Bonjour']).filter((x, i, l) => l.indexOf(x) === i).slice(0, 4);
  const fins = finsLui.concat(['Bonne journée.', 'Belle journée.', 'Bonne soirée.', '']).filter((x, i, l) => l.indexOf(x) === i).slice(0, 4);
  const offres = tu ? ['Je te fais une offre à {prix_offre}.', 'Je te le laisse à {prix_offre}.'] : ['Je vous fais une offre à {prix_offre}.', 'Je vous le laisse à {prix_offre}.'];
  const article = (ph) => ph.map((x) => (/\{article\}/.test(x) ? x.replace(/«\s*\{article\}\s*»|"\{article\}"|\{article\}/, 'mon article') : x.replace(/\b(?:mon|cet|cette|ce)\s+article\b/i, '« {article} »')));
  const formes = [];
  corps.forEach((ph, k) => {
    const f = [ph]; if (ph.length >= 2) f.push(ph.slice().reverse()); f.push(article(ph)); if (ph.length >= 2) f.push(article(ph.slice().reverse()));
    for (const x of f) formes.push({ k, ph: x });
  });
  const minus = (t) => (/^[A-ZÀ-Þ][a-zà-ÿ’']/.test(t) && !/^(?:Je|J’|J')\b/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t.replace(/^Je\b/, 'je').replace(/^J([’'])/, 'j$1'));
  const out = [], vus = new Set(), prendre = (t) => { const x = unDuLotFavori(t.replace(/\s+/g, ' ').trim(), off, style); if (x && !vus.has(cleLotFavori(x)) && out.length < n) { vus.add(cleLotFavori(x)); out.push(x); } };
  const avecOffre = (ph, j) => (off && !ph.some((x) => x.includes('{prix_offre}')) ? ph.concat([offres[j % offres.length]]) : ph);
  for (const t of ex) prendre(t);
  // Variantes dans un ordre qui ALTERNE (salutation, fin, forme) : les trente ne se ressemblent pas deux à deux.
  for (let tour = 0; tour < saluts.length * Math.max(fins.length, offres.length) && out.length < n; tour++) {
    for (let i = 0; i < formes.length && out.length < n; i++) {
      const s0 = saluts[(tour + i) % saluts.length], f0 = off ? '' : fins[(tour + Math.floor(i / 2)) % fins.length], ph = avecOffre(formes[i].ph, tour + Math.floor(i / 2));
      prendre([s0 + ', ' + minus(ph[0])].concat(ph.slice(1).map(maj), f0 ? [f0] : []).join(' '));
    }
  }
  return out;
}
// (30 déc., Julien : « les messages favoris doivent être mieux ») LA LANGUE DU SITE : un compte vinted.it, .de, .es (ou un autre pays, en anglais)
//   reçoit les messages écrits par VRM dans SA langue — jamais du français à un acheteur italien. Mêmes règles que les trente du français : courts,
//   aucun prix sans offre, aucune pression, aucun « vendre », {pseudo} {article} {prix_offre} posés par l'extension. Le tutoiement de Vinted
//   dans ces pays ; le tu / vous de SON style ne vaut que pour le français.
const FAVORI_ECRITS_LANGUES = Object.freeze({
  en: Object.freeze({
    base: Object.freeze([
      'Hi {pseudo}, thanks for adding {article} to your favourites. It is still available.',
      'Hi {pseudo}, thanks for the like on {article}. Happy to answer any question.',
      'Hello {pseudo}, thanks for your interest in {article}. I ship it carefully after purchase.',
      'Hi {pseudo}, glad you like {article}. Ask me if you want more photos.',
      'Thanks for the favourite, {pseudo}. {article} is ready to ship.',
      'Hi {pseudo}, thanks for liking {article}. Let me know if you need a measurement.',
      'Hello {pseudo}, {article} is still available. Have a nice day.',
      'Hi {pseudo}, thanks for the favourite. I am here if you have a question about {article}.',
      'Thanks {pseudo} for liking {article}. It ships quickly and well packed.',
      'Hi {pseudo}, thanks for noticing {article}. Feel free to message me.',
    ]),
    offre: Object.freeze([
      'Hi {pseudo}, thanks for the favourite. I can let you have {article} for {prix_offre}.',
      'Hi {pseudo}, thanks for liking {article}. I sent you an offer at {prix_offre}.',
      'Hello {pseudo}, {article} is yours for {prix_offre} if you like. The offer is in the chat.',
      'Thanks for the favourite, {pseudo}. Here is an offer at {prix_offre} for {article}.',
      'Hi {pseudo}, I can do {prix_offre} for {article}. Have a nice day.',
      'Hi {pseudo}, thanks for your interest. {article} at {prix_offre} for you.',
      'Hello {pseudo}, thanks for the like. I made you an offer at {prix_offre}.',
      'Hi {pseudo}, an offer at {prix_offre} is waiting for you on {article}.',
      'Thanks {pseudo} for liking {article}. I can let it go for {prix_offre}.',
      'Hi {pseudo}, thanks for the favourite. {prix_offre} for {article}, shipped with care.',
    ]),
  }),
  es: Object.freeze({
    base: Object.freeze([
      'Hola {pseudo}, gracias por añadir {article} a favoritos. Sigue disponible.',
      'Hola {pseudo}, gracias por el favorito en {article}. Te respondo encantado si tienes dudas.',
      'Hola {pseudo}, gracias por tu interés en {article}. Lo envío con cuidado tras la compra.',
      'Hola {pseudo}, me alegra que te guste {article}. Si quieres más fotos, dímelo.',
      'Gracias por el favorito, {pseudo}. {article} está listo para enviar.',
      'Hola {pseudo}, gracias por fijarte en {article}. Si necesitas una medida, pregúntame.',
      'Hola {pseudo}, {article} sigue disponible. Que tengas buen día.',
      'Hola {pseudo}, gracias por el favorito. Aquí estoy si tienes una pregunta sobre {article}.',
      'Gracias {pseudo} por tu favorito en {article}. Lo envío rápido y bien embalado.',
      'Hola {pseudo}, gracias por tu favorito. Escríbeme cuando quieras.',
    ]),
    offre: Object.freeze([
      'Hola {pseudo}, gracias por el favorito. Te dejo {article} a {prix_offre}.',
      'Hola {pseudo}, gracias por fijarte en {article}. Te he enviado una oferta a {prix_offre}.',
      'Hola {pseudo}, {article} puede ser tuyo por {prix_offre}. La oferta está en el chat.',
      'Gracias por el favorito, {pseudo}. Tienes una oferta a {prix_offre} por {article}.',
      'Hola {pseudo}, te propongo {article} a {prix_offre}. Que tengas buen día.',
      'Hola {pseudo}, gracias por tu interés. {article} a {prix_offre} para ti.',
      'Hola {pseudo}, gracias por el favorito. Te hice una oferta a {prix_offre}.',
      'Hola {pseudo}, tienes una oferta a {prix_offre} en {article}.',
      'Gracias {pseudo} por tu favorito en {article}. Te lo dejo a {prix_offre}.',
      'Hola {pseudo}, gracias por el favorito. {article} a {prix_offre}, enviado con cuidado.',
    ]),
  }),
  it: Object.freeze({
    base: Object.freeze([
      'Ciao {pseudo}, grazie per aver aggiunto {article} ai preferiti. È ancora disponibile.',
      'Ciao {pseudo}, grazie per il preferito su {article}. Rispondo volentieri alle tue domande.',
      'Ciao {pseudo}, grazie per l’interesse per {article}. Lo spedisco con cura dopo l’acquisto.',
      'Ciao {pseudo}, mi fa piacere che {article} ti piaccia. Se vuoi altre foto, chiedimi.',
      'Grazie per il preferito, {pseudo}. Ti spedisco {article} con cura dopo l’acquisto.',
      'Ciao {pseudo}, grazie per aver notato {article}. Se ti serve una misura, chiedimi.',
      'Ciao {pseudo}, {article} è ancora disponibile. Buona giornata.',
      'Ciao {pseudo}, grazie per il preferito. Sono qui se hai una domanda su {article}.',
      'Grazie {pseudo} per il preferito su {article}. Lo spedisco in fretta e ben imballato.',
      'Ciao {pseudo}, grazie per il preferito. Scrivimi quando vuoi.',
    ]),
    offre: Object.freeze([
      'Ciao {pseudo}, grazie per il preferito. Ti lascio {article} a {prix_offre}.',
      'Ciao {pseudo}, grazie per aver notato {article}. Ti ho inviato un’offerta a {prix_offre}.',
      'Ciao {pseudo}, {article} può essere tuo per {prix_offre}. L’offerta è nella chat.',
      'Grazie per il preferito, {pseudo}. C’è un’offerta a {prix_offre} per {article}.',
      'Ciao {pseudo}, ti propongo {article} a {prix_offre}. Buona giornata.',
      'Ciao {pseudo}, grazie per l’interesse. {article} a {prix_offre} per te.',
      'Ciao {pseudo}, grazie per il preferito. Ti ho fatto un’offerta a {prix_offre}.',
      'Ciao {pseudo}, ti aspetta un’offerta a {prix_offre} su {article}.',
      'Grazie {pseudo} per il preferito su {article}. Te lo lascio a {prix_offre}.',
      'Ciao {pseudo}, grazie per il preferito. {article} a {prix_offre}, spedito con cura.',
    ]),
  }),
  de: Object.freeze({
    base: Object.freeze([
      'Hallo {pseudo}, danke, dass du {article} gemerkt hast. Der Artikel ist noch verfügbar.',
      'Hallo {pseudo}, danke für dein Like bei {article}. Ich beantworte gern deine Fragen.',
      'Hallo {pseudo}, danke für dein Interesse an {article}. Ich verschicke sorgfältig nach dem Kauf.',
      'Hallo {pseudo}, schön, dass dir {article} gefällt. Wenn du mehr Fotos möchtest, sag Bescheid.',
      'Danke für dein Like, {pseudo}. {article} ist versandbereit.',
      'Hallo {pseudo}, danke fürs Merken von {article}. Brauchst du ein Maß, frag mich einfach.',
      'Hallo {pseudo}, {article} ist noch zu haben. Einen schönen Tag.',
      'Hallo {pseudo}, danke für dein Like. Ich bin da, wenn du eine Frage zu {article} hast.',
      'Danke {pseudo} fürs Merken von {article}. Ich verschicke schnell und gut verpackt.',
      'Hallo {pseudo}, danke für dein Like. Schreib mir gern.',
    ]),
    offre: Object.freeze([
      'Hallo {pseudo}, danke für dein Like. Ich lasse dir {article} für {prix_offre}.',
      'Hallo {pseudo}, danke fürs Merken von {article}. Ich habe dir ein Angebot über {prix_offre} geschickt.',
      'Hallo {pseudo}, für {prix_offre} gehört {article} dir. Das Angebot ist im Chat.',
      'Danke für dein Like, {pseudo}. Es gibt ein Angebot über {prix_offre} für {article}.',
      'Hallo {pseudo}, ich biete dir {article} für {prix_offre} an. Einen schönen Tag.',
      'Hallo {pseudo}, danke für dein Interesse. {article} für {prix_offre} für dich.',
      'Hallo {pseudo}, danke für dein Like. Ich habe dir ein Angebot über {prix_offre} gemacht.',
      'Hallo {pseudo}, ein Angebot über {prix_offre} wartet auf dich bei {article}.',
      'Danke {pseudo} fürs Merken von {article}. Ich lasse dir den Artikel für {prix_offre}.',
      'Hallo {pseudo}, danke für dein Like. {article} für {prix_offre}, sorgfältig verschickt.',
    ]),
  }),
});
function lotEcritParVrm(offre, style, langue) {
  const s = styleFavoriPropre(style), tu = !!(s && s.adresse === 'tu'), o = offre === true, st = { adresse: tu ? 'tu' : 'vous' };
  const L = FAVORI_ECRITS_LANGUES[langue];
  if (L) { const stL = { adresse: 'libre' }, textes = validerLotFavoris({ messages: L[o ? 'offre' : 'base'] }, o, stL); return textes.length ? { at: 0, offre: o, style: stL, textes, ia: 'ecrit', defaut: true, langue } : null; }
  const textes = validerLotFavoris({ messages: FAVORI_ECRITS[st.adresse + (o ? 'Offre' : '')] }, o, st);
  return textes.length ? { at: 0, offre: o, style: st, textes, ia: 'ecrit', defaut: true } : null;
}
// QUI ÉCRIT (la ligne du lot, `ia`) : 'chrome' | 'vrm' (une IA, SON choix) ; tout le reste (rien choisi, 'ecrit') ⇒ 'ecrit', les messages de VRM.
const sourceLotFavori = (choix) => (choix === 'chrome' || choix === 'vrm' ? choix : 'ecrit');
// LE LOT QUI SERT : écrit par VRM ⇒ SA copie modifiée s'il en a une (même offre), sinon les trente de VRM ; une IA choisie ⇒ le lot que cette IA
//   a écrit (comme avant), sinon rien (l'IA écrit pour chaque article, comme avant). `stocke` : la ligne relue (`lotFavorisPropre`).
// `langue` (facultatif) : la langue du SITE du compte (vinted.it ⇒ 'it') ; absente ou 'fr' ⇒ comme avant.
function lotFavoriQuiSert(stocke, choix, offre, style, langue) {
  const src = sourceLotFavori(choix), o = offre === true;
  if (src === 'ecrit') return stocke && stocke.ia === 'ecrit' && stocke.offre === o ? stocke : lotEcritParVrm(o, style, langue);
  return stocke && stocke.ia !== 'ecrit' ? stocke : null;
}
// </favoris-ia-regle>

export { FAVORI_ECRITS, FAVORI_ECRITS_LANGUES, lotEcritParVrm, variantesFavoriParRegles, sourceLotFavori, lotFavoriQuiSert, PRESSION_FAVORI, sensFavori, schemaFavoriLot, unDuLotFavori, raisonLotFavori, FAVORI_LOT, CONSIGNE_FAVORI_LOT, SCHEMA_FAVORI_LOT, donneesFavoriLot, validerLotFavoris, lotFavorisPropre, choisirDuLot, STYLE_FAVORI, STYLE_FAVORI_DEFAUT, styleFavoriPropre, erreurPlusFavori, ligneStyleFavori, adresseTenueFavori, FAVORI_IA, CONSIGNE_FAVORI, SCHEMA_FAVORI, modeMessageFavori, faitsFavori, donneesFavoriIa, nombresPermisFavori, validerMessageFavoriIa, cleCacheFavoriIa, messageFavoriFinal };
