// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LITIGE / RÉCLAMATION : LE BROUILLON CALME (22 déc. 2026, lot ia-trois-idees — ajout validé par Julien)
//  Quand une conversation ou une transaction LUE est en litige (« non conforme », « pas reçu », « endommagé », demande de
//  remboursement, ou un état de transaction de litige), VRM PRÉPARE une réponse calme et polie, dans SA langue VRM et
//  son ton (tutoiement ou vouvoiement), avec les FAITS PROUVÉS seulement :
//    · le titre de l'annonce, ses photos (listées comme preuves à joindre), sa description d'origine ;
//    · les défauts déclarés — `[]` ⇒ « aucun défaut déclaré » ; `null` (pas su) ⇒ rien n'est dit ;
//    · le n° de suivi et les étapes LUES chez le transporteur (dépôt, livraison), datées.
//  Jamais un fait inventé, jamais une promesse de remboursement, aucun chiffre hors des faits : un FILTRE DE SORTIE
//  (`sortieSure`) refuse tout texte qui en contient (il sert aussi si une IA reformule un jour le brouillon).
//  C'est un BROUILLON : il va dans le champ de réponse sur SON toucher, c'est SON « Envoyer » qui part (chemin existant).
//  JAMAIS d'envoi automatique en litige : `estLitige(conversation)` est exposé pour l'automatisme de réponse aux acheteurs
//  (branche claude/ia-reponses-22dec), qui ne doit JAMAIS répondre à un fil en litige (comme `estSuspect`).
//  Module PUR : scripts/audit-ia-trois-idees.cjs (section L).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { normaliser } from '../antiArnaque.js';

// ── Les mots du litige, cinq langues (messages PROUVÉS de l'autre personne seulement) ──
const MOTS_LITIGE = /\b(non conforme|pas conforme|ne correspond pas|pas recu|jamais recu|toujours pas recu|pas arrive|jamais arrive|endommage|abime|casse|dechire|contrefacon|faux article|c'est un faux|rembourse|remboursement|remboursez|litige|reclamation|not as described|doesn't match|does not match|never (arrived|received)|not received|haven't received|damaged|broken|torn|stained|counterfeit|refund|dispute|no coincide|no (me )?ha llegado|nunca llego|no lo he recibido|danado|roto|reembolso|reclamacion|non corrisponde|non (e )?arrivato|mai arrivato|non l'ho ricevuto|danneggiato|rotto|strappato|macchiato|rimborso|contestazione|nicht wie beschrieben|entspricht nicht|nicht angekommen|nie angekommen|nicht erhalten|beschadigt|kaputt|zerrissen|fleckig|falschung|gefalscht|erstattung|ruckerstattung|reklamation|streitfall)\b/;
// Les états de transaction qui disent un litige (le texte de l'état LU — `status_title` Vinted, statut eBay…).
const ETAT_LITIGE = /\b(litige|reclamation|probleme signale|retour|suspendu|suspendue|dispute|claim|return|on hold|disputa|devolucion|contestazione|reso|streitfall|ruckgabe)\b/;

const messagesDe = (c) => (Array.isArray(c) ? c : c && Array.isArray(c.messages) ? c.messages : []);

// LA CONVERSATION EST-ELLE EN LITIGE ? `conversation` : [{ t, deMoi }] · { messages, transaction?: { etat | status_title }, litige?: true }.
// `litige: true` : une carte de litige PROUVÉE par VRM (src/litiges.js, e-mail de la plateforme). Rend true · false.
export function estLitige(conversation) {
  const c = conversation && typeof conversation === 'object' ? conversation : null;
  if (!c) return false;
  if (!Array.isArray(c) && c.litige === true) return true;
  const etat = !Array.isArray(c) && c.transaction ? normaliser(c.transaction.etat || c.transaction.status_title || '') : '';
  if (etat && ETAT_LITIGE.test(etat)) return true;
  return messagesDe(c).some((m) => m && m.deMoi === false && MOTS_LITIGE.test(normaliser(m.t)));
}

// ── Le brouillon ──
const TEXTES = {
  fr: {
    salut: { tu: 'Bonjour,', vous: 'Bonjour,' },
    merci: { tu: 'Merci pour ton message, je comprends ta déception et je veux régler ça calmement avec toi.', vous: 'Merci pour votre message, je comprends votre déception et je souhaite régler cela calmement avec vous.' },
    faits: { tu: 'Voici ce que je peux montrer :', vous: 'Voici ce que je peux montrer :' },
    titre: 'Article : « {titre} ».', description: 'Description de l’annonce : « {description} ».', aucunDefaut: 'Aucun défaut n’était déclaré dans l’annonce.',
    defauts: 'Défauts déclarés dans l’annonce : {defauts}.', photos: 'Les photos de l’annonce sont jointes ({n}).', suivi: 'Numéro de suivi : {numero}.',
    depot: 'Colis déposé le {date}.', livraison: 'Colis livré le {date}.',
    suite: { tu: 'Peux-tu m’envoyer des photos de ce que tu constates ? On trouvera une solution par la plateforme.', vous: 'Pouvez-vous m’envoyer des photos de ce que vous constatez ? Nous trouverons une solution par la plateforme.' },
    fin: { tu: 'Bonne journée', vous: 'Bonne journée' },
  },
  en: {
    salut: { tu: 'Hello,', vous: 'Hello,' }, merci: { tu: 'Thank you for your message. I understand your disappointment and I want to settle this calmly with you.', vous: 'Thank you for your message. I understand your disappointment and I want to settle this calmly with you.' },
    faits: { tu: 'Here is what I can show:', vous: 'Here is what I can show:' }, titre: 'Item: “{titre}”.', description: 'Listing description: “{description}”.', aucunDefaut: 'No defect was declared in the listing.',
    defauts: 'Defects declared in the listing: {defauts}.', photos: 'The listing photos are attached ({n}).', suivi: 'Tracking number: {numero}.', depot: 'Parcel dropped off on {date}.', livraison: 'Parcel delivered on {date}.',
    suite: { tu: 'Could you send me photos of what you see? We will find a solution through the platform.', vous: 'Could you send me photos of what you see? We will find a solution through the platform.' }, fin: { tu: 'Have a nice day', vous: 'Have a nice day' },
  },
  es: {
    salut: { tu: 'Hola,', vous: 'Hola,' }, merci: { tu: 'Gracias por tu mensaje, entiendo tu decepción y quiero resolverlo con calma contigo.', vous: 'Gracias por su mensaje, entiendo su decepción y quiero resolverlo con calma con usted.' },
    faits: { tu: 'Esto es lo que puedo mostrar:', vous: 'Esto es lo que puedo mostrar:' }, titre: 'Artículo: «{titre}».', description: 'Descripción del anuncio: «{description}».', aucunDefaut: 'No se declaró ningún defecto en el anuncio.',
    defauts: 'Defectos declarados en el anuncio: {defauts}.', photos: 'Adjunto las fotos del anuncio ({n}).', suivi: 'Número de seguimiento: {numero}.', depot: 'Paquete depositado el {date}.', livraison: 'Paquete entregado el {date}.',
    suite: { tu: '¿Puedes enviarme fotos de lo que ves? Encontraremos una solución a través de la plataforma.', vous: '¿Puede enviarme fotos de lo que ve? Encontraremos una solución a través de la plataforma.' }, fin: { tu: 'Buen día', vous: 'Buen día' },
  },
  it: {
    salut: { tu: 'Ciao,', vous: 'Buongiorno,' }, merci: { tu: 'Grazie per il messaggio, capisco la tua delusione e voglio risolvere con calma insieme a te.', vous: 'Grazie per il messaggio, capisco la sua delusione e desidero risolvere con calma insieme a lei.' },
    faits: { tu: 'Ecco cosa posso mostrare:', vous: 'Ecco cosa posso mostrare:' }, titre: 'Articolo: «{titre}».', description: 'Descrizione dell’annuncio: «{description}».', aucunDefaut: 'Nell’annuncio non era dichiarato alcun difetto.',
    defauts: 'Difetti dichiarati nell’annuncio: {defauts}.', photos: 'Allego le foto dell’annuncio ({n}).', suivi: 'Numero di tracciamento: {numero}.', depot: 'Pacco spedito il {date}.', livraison: 'Pacco recapitato il {date}.',
    suite: { tu: 'Puoi mandarmi delle foto di ciò che vedi? Troveremo una soluzione tramite la piattaforma.', vous: 'Può mandarmi delle foto di ciò che vede? Troveremo una soluzione tramite la piattaforma.' }, fin: { tu: 'Buona giornata', vous: 'Buona giornata' },
  },
  de: {
    salut: { tu: 'Hallo,', vous: 'Guten Tag,' }, merci: { tu: 'Danke für deine Nachricht. Ich verstehe deine Enttäuschung und möchte das in Ruhe mit dir klären.', vous: 'Danke für Ihre Nachricht. Ich verstehe Ihre Enttäuschung und möchte das in Ruhe mit Ihnen klären.' },
    faits: { tu: 'Das kann ich zeigen:', vous: 'Das kann ich zeigen:' }, titre: 'Artikel: „{titre}“.', description: 'Beschreibung der Anzeige: „{description}“.', aucunDefaut: 'In der Anzeige war kein Mangel angegeben.',
    defauts: 'In der Anzeige angegebene Mängel: {defauts}.', photos: 'Die Fotos der Anzeige sind angehängt ({n}).', suivi: 'Sendungsnummer: {numero}.', depot: 'Paket abgegeben am {date}.', livraison: 'Paket zugestellt am {date}.',
    suite: { tu: 'Kannst du mir Fotos davon schicken, was du siehst? Wir finden eine Lösung über die Plattform.', vous: 'Können Sie mir Fotos davon schicken, was Sie sehen? Wir finden eine Lösung über die Plattform.' }, fin: { tu: 'Schönen Tag', vous: 'Schönen Tag' },
  },
};
export const LANGUES_LITIGE = Object.keys(TEXTES);
const remplir = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] == null ? '' : v[k]));
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : Date.parse(String(v)); return Number.isFinite(n) && n > 0 ? n : null; };
const jourLisible = (t, langue) => { try { return new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(t)); } catch (_) { return ''; } };
const court = (s, n) => { const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };

// Les mots d'une promesse de remboursement (ou d'un geste d'argent) : jamais dans un brouillon.
const PROMESSE = /\b(rembours\w*|refund\w*|reembols\w*|rimbors\w*|erstatt\w*|ruckerstatt\w*|geld zuruck|money back|je (te|vous) (rends|renvoie) l'argent|dedommag\w*|compens\w*|indemni\w*|entschadig\w*)\b/;

// LE FILTRE DE SORTIE : un texte n'est sûr que s'il ne promet aucun remboursement et si chaque nombre qu'il contient
// apparaît dans les FAITS (n° de suivi, dates rendues, nombre de photos, titre, description, défauts, signature).
// Rend { ok: true } ou { ok: false, raison: 'promesse' | 'chiffre', chiffre? }.
export function sortieSure(texte, permis) {
  const n = normaliser(texte);
  if (PROMESSE.test(n)) return { ok: false, raison: 'promesse' };
  const source = (Array.isArray(permis) ? permis : []).map((x) => String(x == null ? '' : x)).join(' ');
  for (const c of String(texte || '').match(/\d+(?:[.,]\d+)?/g) || []) if (!source.includes(c)) return { ok: false, raison: 'chiffre', chiffre: c };
  return { ok: true };
}

// LE BROUILLON. `faits` : { titre, description, defauts: [texte] | null, photos: [url], suivi: { numero, depot, livraison } }
// (chaque champ absent ou null = pas su = pas dit). `langue` : la langue VRM ; `ton` : 'tu' | 'vous' (défaut 'vous', le plus sûr).
// Rend { texte, preuves: [{ sorte: 'photo', u }], faits: [clé], permis } ou null si le filtre refuse (jamais un texte douteux).
export function brouillonLitige(faits = {}, { langue = 'fr', ton = 'vous', signature = '' } = {}) {
  const T = TEXTES[langue] || TEXTES.fr, t = ton === 'tu' ? 'tu' : 'vous';
  const f = faits && typeof faits === 'object' ? faits : {};
  const lignes = [], utilises = [], permis = [];
  const titre = court(f.titre, 120), description = court(f.description, 400);
  if (titre) { lignes.push('· ' + remplir(T.titre, { titre })); utilises.push('titre'); permis.push(titre); }
  if (description) { lignes.push('· ' + remplir(T.description, { description })); utilises.push('description'); permis.push(description); }
  if (Array.isArray(f.defauts)) {
    const d = f.defauts.map((x) => court(x, 80)).filter(Boolean);
    if (d.length) { lignes.push('· ' + remplir(T.defauts, { defauts: d.join(', ') })); permis.push(...d); } else lignes.push('· ' + T.aucunDefaut);
    utilises.push('defauts');
  }
  const photos = (Array.isArray(f.photos) ? f.photos : []).filter((u) => typeof u === 'string' && /^(https:|data:image\/)/.test(u)).slice(0, 12);
  if (photos.length) { lignes.push('· ' + remplir(T.photos, { n: photos.length })); utilises.push('photos'); permis.push(String(photos.length)); }
  const s = f.suivi && typeof f.suivi === 'object' ? f.suivi : {};
  const numero = /^[A-Za-z0-9-]{6,40}$/.test(String(s.numero || '')) ? String(s.numero) : '';
  if (numero) { lignes.push('· ' + remplir(T.suivi, { numero })); utilises.push('suivi'); permis.push(numero); }
  const depot = ms(s.depot), livraison = ms(s.livraison);
  if (depot) { const d = jourLisible(depot, langue); if (d) { lignes.push('· ' + remplir(T.depot, { date: d })); utilises.push('depot'); permis.push(d); } }
  if (livraison && (!depot || livraison >= depot)) { const d = jourLisible(livraison, langue); if (d) { lignes.push('· ' + remplir(T.livraison, { date: d })); utilises.push('livraison'); permis.push(d); } }
  const sig = court(signature, 60);
  if (sig) permis.push(sig);
  const texte = [T.salut[t], '', T.merci[t], ...(lignes.length ? ['', T.faits[t], ...lignes] : []), '', T.suite[t], '', T.fin[t] + (sig ? `,\n${sig}` : '.')].join('\n');
  if (!sortieSure(texte, permis).ok) return null;
  return { texte, preuves: photos.map((u) => ({ sorte: 'photo', u })), faits: utilises, permis };
}

// Les faits LUS d'une conversation Vinted ouverte (la forme captée : `conversation.transaction`) — rien n'est deviné.
export function faitsDeConversationVinted(conv) {
  const tx = conv && conv.transaction && typeof conv.transaction === 'object' ? conv.transaction : null;
  if (!tx) return {};
  const ph = [];
  for (const p of [].concat(tx.item_photo || [], tx.photos || [], (tx.item && tx.item.photos) || [])) {
    const u = typeof p === 'string' ? p : p && (p.full_size_url || p.url);
    if (typeof u === 'string' && /^https:/.test(u) && !ph.includes(u)) ph.push(u);
  }
  return { titre: tx.item_title || (tx.item && tx.item.title) || '', photos: ph };
}
