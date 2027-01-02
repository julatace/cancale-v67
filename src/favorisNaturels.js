// ═══════════════════════════════════════════════════════════════════════════
// LES MESSAGES AUX FAVORIS, COMME UNE PERSONNE (30 déc. 2026)
// Julien (capture du message reçu par une acheteuse) : « Bonjour lea, je vous envoie une offre à 60,80 € pour « New Balance 9060 x
// Joe Freshgoods Baby Shower Blue Taille 40 ». Je reste disponible. » — « ces messages font IA, c'est horrible, c'est pas du tout
// naturel, c'est nul ». Puis : « on doit pouvoir beaucoup mieux paramétrer les messages ».
//
// La règle des messages PAR DÉFAUT (jamais ceux qu'il a écrits, « Mes modèles », qui ne sont jamais réécrits) :
//   · courts, décontractés, chaleureux, au TU par défaut (« Poli » = vous, « Court » = les plus courts) ;
//   · JAMAIS le titre entier : au plus un nom court tiré du titre, déterministe (`fnNomCourt` : « New Balance 9060 x Joe Freshgoods
//     … Taille 40 » ⇒ « 9060 »), seulement pour un article chaussant au pluriel (« les 9060 ») ; sinon « ton favori », « l'article » ;
//   · ni « je reste disponible », ni « vous » au tutoiement, ni raison inventée (aucun « dernier jour », aucune « promo ») ;
//   · le prix écrit = l'offre faite, au centime (`{prix_offre}` posé depuis le montant envoyé, jamais un autre) ;
//   · la LANGUE DE L'ACHETEUR : le pays de son profil Vinted (`opposite_user.country_code`, mesuré le 30 déc. dans la base :
//     FR, IT, NL, ES, DE, IE, BE, PT, AT, LU…) ⇒ fr, es, it, de, en, nl, pt, pl ; un pays connu hors de ces langues ⇒ l'anglais ;
//     pas de pays lu ⇒ le français ; son réglage « dans la langue de l'acheteur » éteint ⇒ le français ;
//   · tiré au hasard, JAMAIS deux fois de suite le même modèle pour un compte (`dernier`) ; emoji rares (son réglage).
// Le bloc entre les balises est RECOPIÉ tel quel dans vinted-sync-extension/background.js
// (`node scripts/audit-favoris-naturels.cjs --recopie`), jamais réécrit à la main là-bas.
// ═══════════════════════════════════════════════════════════════════════════

import { FN_MODELES, FN_STOP } from './i18n/favorisNaturelsLangues.js';   // (31 déc.) les messages, par langue : bloc <favoris-naturels-langues>, recopié lui aussi
// <favoris-naturels-regle>
const FN_LANGUES = ['fr', 'es', 'it', 'de', 'en', 'nl', 'pt', 'pl'];
const FN_PAYS = { FR: 'fr', BE: 'fr', LU: 'fr', MC: 'fr', CH: 'fr', ES: 'es', AD: 'es', IT: 'it', SM: 'it', VA: 'it', DE: 'de', AT: 'de', LI: 'de', NL: 'nl', PT: 'pt', PL: 'pl', IE: 'en', GB: 'en', UK: 'en', US: 'en', MT: 'en' };
// Le pays de l'acheteur ⇒ la langue : pas de pays lu ⇒ le français ; un pays connu sans modèles ⇒ l'anglais.
function fnLangue(pays) {
  const c = String(pays == null ? '' : pays).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return 'fr';
  return FN_PAYS[c] || 'en';
}
// ── LE NOM COURT (jamais le titre entier) : un article CHAUSSANT d'une marque connue (ou nommé « baskets », « sneakers »…), sans
//    mot de vêtement ⇒ les mots du modèle après la marque, deux au plus (trois si le dernier est un numéro de modèle, pas une
//    pointure), arrêtés à la taille, la couleur, la collaboration (« x »), l'état. Rien de sûr ⇒ null (les modèles génériques).
const FN_MARQUES = ['new balance', 'air jordan', 'jordan', 'nike', 'adidas', 'asics', 'puma', 'converse', 'vans', 'reebok', 'salomon', 'yeezy', 'hoka', 'veja', 'saucony', 'mizuno', 'onitsuka tiger', 'autry', 'golden goose', 'on running', 'timberland', 'dr martens', 'birkenstock', 'ugg', 'fila', 'diadora', 'karhu', 'le coq sportif', 'kangaroos', 'clarks'];
const FN_CHAUSSURE = /\b(baskets?|sneakers?|chaussures?|bottes?|bottines?|boots|mocassins?|sandales?|zapatillas?|scarpe|sneaker|schuhe|trainers?|shoes|sapatilhas?|t[eé]nis|buty|sportschuhe)\b/i;
const FN_VETEMENT = /\b(pull|sweat|sweatshirt|hoodie|veste|jacket|jacke|chaqueta|giacca|t-?shirt|tee|polo|polaire|fleece|jogging|pantalon|pants|hose|short|shorts|robe|jupe|chemise|shirt|manteau|coat|doudoune|parka|casquette|cap|bonnet|beanie|sac|bag|tasche|chaussettes|socks|maillot|jersey|survêtement|survetement|tracksuit|legging|brassi[eè]re|top|gilet|blouson|bermuda|ensemble|montre|lunettes|ceinture)\b/i;
function fnNomCourt(titre) {
  const t = String(titre == null ? '' : titre).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 200) return null;
  const bas = t.toLowerCase();
  if (FN_VETEMENT.test(bas)) return null;
  const m = FN_MARQUES.find((b) => (' ' + bas + ' ').includes(' ' + b + ' '));
  if (!m && !FN_CHAUSSURE.test(bas)) return null;
  if (!m) return null;                                   // « baskets » sans marque : pas de nom sûr ⇒ les modèles génériques
  const i = bas.indexOf(m) + m.length;
  const mots = t.slice(i).split(' ').map((w) => w.replace(/^[«"“(]+|[»"”),.;:!?]+$/g, '')).filter(Boolean);
  const pris = [];
  for (const w of mots) {
    const b = w.toLowerCase();
    if (FN_STOP.has(b) || FN_CHAUSSURE.test(b) || /^t?\d{2}(?:[.,]5)?$/.test(b) && Number(b.replace(/^t/, '').replace(',', '.')) >= 16 && Number(b.replace(/^t/, '').replace(',', '.')) <= 50 && pris.length) break;
    if (/^(?:t|eu|us|uk)\d/.test(b)) break;
    if (!/^[\p{L}\p{N}][\p{L}\p{N}'’.-]*$/u.test(w)) break;
    pris.push(w);
    if (pris.length >= 3 || (pris.length >= 2 && !/^\d{1,4}$/.test(mots[pris.length] || ''))) break;
  }
  const nom = pris.join(' ').trim();
  if (!nom || nom.length > 24 || /^\d{2}$/.test(nom)) return null;
  return nom;
}
// Le prix écrit comme on l'écrit dans CETTE langue (au centime, jamais arrondi : c'est l'offre faite).
// Le montant comme on l'écrit dans CE pays (Intl.NumberFormat) : en « €60.80 », nl « € 60,80 », fr/de/es/it/pt/pl « 60,80 € » ;
//   un montant rond sans centimes (« 61 € »). Les mêmes locales que `prixTexteFavori(v, langue)` (audit-mes-messages N4).
const FN_LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', nl: 'nl-NL', pt: 'pt-PT', pl: 'pl-PL' };
function fnPrix(montant, langue) {
  const c = Math.round(Number(montant) * 100);
  if (!(c > 0) || !Number.isFinite(c)) return '';
  const rond = c % 100 === 0;
  try { return new Intl.NumberFormat(FN_LOCALES[langue] || 'fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: rond ? 0 : 2, maximumFractionDigits: rond ? 0 : 2, useGrouping: false }).format(c / 100).replace(/[\u00a0\u202f]/g, ' '); }
  catch (_) { return (rond ? String(c / 100) : (c / 100).toFixed(2).replace('.', ',')) + ' €'; }
}
// Son réglage « Mes messages » (`mesMessages`), borné : ton, emoji, signature, langue de l'acheteur. Absent ⇒ les défauts sûrs.
const FN_TONS = ['decontracte', 'poli', 'court'], FN_EMOJIS = ['non', 'rare', 'oui'];
function fnReglage(x) {
  const o = x && typeof x === 'object' ? x : {};
  const sig = String(o.signature == null ? '' : o.signature).replace(/[\u0000-\u001f\u007f{}<>@]/g, ' ').replace(/https?:\S*/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  return { ton: FN_TONS.includes(o.ton) ? o.ton : 'decontracte', emoji: FN_EMOJIS.includes(o.emoji) ? o.emoji : 'rare', signature: sig, langueAcheteur: o.langueAcheteur !== false };
}
// Les modèles de CETTE langue, CE ton, CETTE offre ; avec {nom} seulement si le nom court est sûr.
function fnModeles(langue, offre, ton, nom) {
  const L = FN_MODELES[FN_LANGUES.includes(langue) ? langue : 'fr'];
  const reg = ton === 'poli' && L.vous ? L.vous : L.tu, s = reg[offre ? 'offre' : 'sans'];
  let l = s.g.map((t, i) => ({ t, k: 'g' + i })).concat(nom ? s.n.map((t, i) => ({ t, k: 'n' + i })) : []);
  if (ton === 'court') { const c = l.filter((x) => x.t.replace(/\{[a-z_]+\}/g, 'xxxxxx').length <= 64); if (c.length >= 4) l = c; }
  return l;
}
// LE CHOIX : { langue, offre (prix de l'offre FAITE, ou null), titre, pseudo, reglage, dernier (clé du dernier modèle de CE compte),
//   alea () ⇒ [0,1) } ⇒ { texte, cle, langue } ou null. Jamais le titre ; le prix = l'offre ; jamais deux fois la même clé de suite.
function fnChoisir(x) {
  const o = x && typeof x === 'object' ? x : {};
  const R = fnReglage(o.reglage), alea = typeof o.alea === 'function' ? o.alea : Math.random;
  const langue = FN_LANGUES.includes(o.langue) ? o.langue : 'fr';
  // `gabarit` (l'extension) : {pseudo} et {prix} restent des variables, posées à l'envoi par la règle d'avant
  //   (personnaliserMessageFavori : {prix} = le montant de l'offre RÉELLEMENT faite, au centime) ; `offre: true` = une offre part.
  const gab = o.gabarit === true;
  const px = gab ? (o.offre === true || Number(o.offre) > 0 ? 1 : null) : Number(o.offre) > 0 ? Number(o.offre) : null;
  const prixT = gab ? (px ? '{prix}' : '') : px ? fnPrix(px, langue) : '';
  if (!gab && o.offre != null && o.offre !== false && !prixT) return null;     // une offre sans montant sûr : rien
  const nom = fnNomCourt(o.titre);
  const l = fnModeles(langue, !!px, R.ton, nom).map((y) => Object.assign(y, { cle: 'fn:' + langue + ':' + (R.ton === 'poli' && FN_MODELES[langue].vous ? 'v' : 't') + ':' + (px ? 'o' : 's') + ':' + y.k }));
  // `dernier` : la clé du dernier message du compte (jamais lui) ; `recents` : les 6 d'avant, évités tant qu'il en reste.
  const rec = new Set((Array.isArray(o.recents) ? o.recents : []).slice(-6));
  let pool = l.length > 1 ? l.filter((y) => y.cle !== o.dernier) : l;
  if (pool.filter((y) => !rec.has(y.cle)).length >= 3) pool = pool.filter((y) => !rec.has(y.cle));
  if (!pool.length) return null;
  const pick = pool[Math.min(pool.length - 1, Math.floor(Math.max(0, alea()) * pool.length))];
  const pseudo = gab ? '{pseudo}' : /^[\p{L}\p{N}._-]{1,40}$/u.test(String(o.pseudo || '')) ? String(o.pseudo) : '';
  let t = pick.t.replace(/\{prix_offre\}/g, prixT).replace(/\{nom\}/g, nom || '');
  t = pseudo ? (gab ? t : t.replace(/\{pseudo\}/g, pseudo)) : t.replace(/[ \t]*\{pseudo\}/g, '').replace(/ +([,.])/g, '$1').replace(/([¡¿]) +/g, '$1');
  if (R.emoji === 'oui' || (R.emoji === 'rare' && alea() < 0.15)) { const e = ['🙂', '😊'][Math.floor(alea() * 2) % 2]; t = /[.]$/.test(t) ? t.replace(/\.$/, ' ' + e) : t + ' ' + e; }
  if (R.signature) t = t + '\n' + R.signature;
  return { texte: t, cle: pick.cle, langue, nom: nom || '' };
}
// ── L'IA QUI RÉPOND, AVEC SES RÉGLAGES (« Mes messages » → L'IA) : ce qu'elle ne dit JAMAIS (un mot ou une phrase de sa liste dans
//    la réponse ⇒ la conversation est à lui, rien ne part), ce qu'elle dit TOUJOURS (sa phrase ajoutée si la place le permet), la
//    longueur (coupée à la fin d'une phrase, jamais au milieu ; trop court ensuite ⇒ à lui), sa signature. Rend { ok, texte } ou
//    { ok: false, raison } — jamais un texte qu'il n'aurait pas pu écrire.
const fnNorm = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const fnListe = (t) => String(t == null ? '' : t).split(/[,;\n]+/).map(fnNorm).filter((x) => x.length >= 2).slice(0, 20);
function fnIaAppliquer(texte, reglage) {
  const R = reglage && typeof reglage === 'object' ? reglage : {}, ia = R.ia && typeof R.ia === 'object' ? R.ia : {};
  let t = String(texte == null ? '' : texte).trim();
  if (!t) return { ok: false, raison: 'vide' };
  const n = fnNorm(t);
  if (fnListe(ia.jamais).some((w) => n.includes(w))) return { ok: false, raison: 'mm_jamais' };
  const max = Number.isInteger(ia.longueurMax) && ia.longueurMax >= 80 && ia.longueurMax <= 500 ? ia.longueurMax : 300;
  const sig = String(R.signature || '').trim(), place = max - (sig ? sig.length + 1 : 0);
  if (t.length > place) {
    const coupe = t.slice(0, place), fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf('! '), coupe.lastIndexOf('? '), /[.!?]$/.test(coupe) ? coupe.length - 1 : -1);
    if (fin < 20) return { ok: false, raison: 'mm_longueur' };
    t = coupe.slice(0, fin + 1).trim();
  }
  const tj = String(ia.toujours || '').trim();
  if (tj && !n.includes(fnNorm(tj))) { const avec = t + (/[.!?]$/.test(t) ? ' ' : '. ') + tj; if (avec.length <= place) t = avec; }
  if (sig && !t.endsWith(sig)) t = t + '\n' + sig;
  return { ok: true, texte: t };
}
// Le texte d'un message PAR DÉFAUT de VRM (le lot écrit par VRM, d'avant ou de maintenant) : seul celui-là est remplacé, jamais SES modèles.
// (2 janv. 2027, Julien : « ça nous demande de choisir des questions, mais au final ça n'envoie pas ces questions-là ») LE LOT QU'IL VOIT = LE LOT
//    QUI PART. Tant qu'il n'a rien changé, « Tes 30 messages » montrait les textes relus d'avant et l'envoi les remplaçait par les modèles
//    naturels ci-dessus : la liste montrée EST maintenant ces modèles (français, son tu / vous), puis ils partent mot pour mot. SA copie, le lot
//    d'une IA choisie et les séries des autres langues ne changent pas.
function fnLotMontre(lot) {
  if (!lot || lot.defaut !== true || (lot.langue && lot.langue !== 'fr')) return lot;
  const fr = FN_MODELES.fr, r = lot.style && lot.style.adresse === 'tu' ? fr.tu : fr.vous;
  return Object.assign({}, lot, { textes: r[lot.offre === true ? 'offre' : 'sans'].g.slice(0, 30) });
}
function fnEmpreinte(t) { const s = String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z{}_]+/g, ''); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
// </favoris-naturels-regle>

export { fnLotMontre, fnIaAppliquer, FN_LANGUES, FN_PAYS, FN_MODELES, fnLangue, fnNomCourt, fnPrix, fnReglage, fnModeles, fnChoisir, fnEmpreinte };
