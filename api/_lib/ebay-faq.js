// ════════════════════════════════════════════════════════════════════════════
//  eBAY › « QUESTIONS FRÉQUENTES » DANS L'ANNONCE (23 déc. 2026, lot idees-dix) — CÔTÉ SERVEUR
// ════════════════════════════════════════════════════════════════════════════
// Deux actions de la route `api/ebay.js` (aucune 13e fonction) ; la RÈGLE est pure (src/ebay/faqAnnonce.js) :
//   · `faqapercu` {itemId} — LIT : l'annonce (GetItem : description, caractéristiques, état, offres, délai d'envoi) et
//     les questions qu'il a REÇUES (GetMemberMessages, AskSellerQuestion : sur CETTE annonce, et sur toutes ses annonces
//     des 30 derniers jours) ⇒ les sujets demandés, le bloc proposé, les sujets écartés faute d'info, l'empreinte de la
//     description lue. Rien n'est écrit. Aucun texte d'acheteur ni pseudo n'est renvoyé (des NOMBRES par sujet).
//   · `faqajouter` {itemId, sujets, empreinte, confirme:true} — SON toucher : l'annonce est RELUE, la description doit
//     être celle de l'aperçu (empreinte égale, sinon 409 et rien), le bloc est REFAIT ici à partir des faits relus (jamais
//     un texte venu du navigateur), posé par ReviseItem <Description>, puis RELU : « fait » seulement si eBay rend le bloc.
// Données de banc INVENTÉES (scripts/audit-faq-annonce.cjs). ⚠️ NON MESURÉ sur ses comptes.
// ════════════════════════════════════════════════════════════════════════════
import crypto from 'crypto';
import { clientEbay } from './ebay-automatismes.js';
import { sujetsDemandes, faitsAnnonce, lignesFaq, htmlFaq, descriptionAvecFaq, aDejaFaq, langueDuMarche, SUJETS_FAQ } from '../../src/ebay/faqAnnonce.js';

const ID = /^\d{9,19}$/;
const JOURS_AILLEURS = 30;
const RIEN = ' Rien n\'a été envoyé à eBay.';
const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
const dexml = (s) => String(s == null ? '' : s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;|&gt;|&quot;|&apos;|&#39;|&amp;/g, (m) => ({ '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&amp;': '&' })[m]);
const re = (t) => new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`);
const balise = (x, t) => { const m = re(t).exec(String(x || '')); return m ? dexml(m[1]).trim() : ''; };
const brut = (x, t) => { const m = re(t).exec(String(x || '')); return m ? m[1] : ''; };
const tous = (x, t) => { const out = []; const r = new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'g'); let m; while ((m = r.exec(String(x || '')))) out.push(m[1]); return out; };
export const empreinte = (desc) => crypto.createHash('sha256').update(String(desc || ''), 'utf8').digest('hex').slice(0, 24);

// L'annonce lue (GetItem) ⇒ { itemId, titre, description, faits, variantes, enLigne } ou null.
export function annonceLue(xml, itemId) {
  const it = brut(xml, 'Item');
  if (!it || balise(it, 'ItemID') !== String(itemId)) return null;
  const description = dexml(brut(it, 'Description'));
  const specifiques = tous(brut(it, 'ItemSpecifics'), 'NameValueList').map((nv) => ({ nom: balise(nv, 'Name'), valeur: tous(nv, 'Value').map(dexml).join(', ') }));
  const statut = balise(brut(it, 'SellingStatus'), 'ListingStatus');
  const offresTxt = balise(brut(it, 'BestOfferDetails'), 'BestOfferEnabled');
  const delai = balise(it, 'DispatchTimeMax');
  const enLigne = statut === 'Active';
  return {
    itemId: String(itemId), titre: balise(it, 'Title').slice(0, 120), description, variantes: /<Variations>/.test(it),
    enLigne,
    faits: faitsAnnonce({ offres: offresTxt === 'true' ? true : offresTxt === 'false' ? false : null, delaiJours: delai === '' ? null : Number(delai),
      etat: balise(it, 'ConditionDisplayName'), etatDetail: balise(it, 'ConditionDescription'), specifiques, enLigne }),
  };
}
// GetMemberMessages ⇒ [{ itemId, texte }] (les questions REÇUES). null = pas lu.
export function questionsLues(xml) {
  if (!/<Ack>(Success|Warning)<\/Ack>/.test(String(xml || ''))) return null;
  return tous(xml, 'MemberMessageExchange').map((m) => ({ itemId: balise(brut(m, 'Item'), 'ItemID'), texte: balise(brut(m, 'Question'), 'Body') })).filter((x) => x.texte);
}

export function creerFaqEbay(d) {
  const jeton = async (ctx) => { const at = await d.accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''); return at && at.ok ? { token: at.token } : { ko: refus((at && at.status) || 502, (at && at.reason) || 'jeton', (at && at.error) || 'Compte eBay indisponible.') }; };
  const client = (token) => clientEbay({ fetcher: d.fetcher, token, marche: d.marche(), origine: d.origine || 'https://api.ebay.com' });
  const maintenant = d.maintenant || (() => Date.now());

  async function lireTout(c, itemId) {
    const g = await c.trading('GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`);
    if (!g.ok) return { ko: refus(g.status === 0 ? 504 : 502, 'annonce-pas-lue', 'Je n\'ai pas pu relire l\'annonce chez eBay.' + RIEN) };
    const a = annonceLue(g.xml, itemId);
    if (!a) return { ko: refus(404, 'annonce', 'Cette annonce n\'est pas à toi, ou n\'existe plus.' + RIEN) };
    const ici = await c.trading('GetMemberMessages', `<ItemID>${itemId}</ItemID><MailMessageType>AskSellerQuestion</MailMessageType><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>1</PageNumber></Pagination>`);
    const fin = new Date(maintenant()), debut = new Date(maintenant() - JOURS_AILLEURS * 864e5);
    const ail = await c.trading('GetMemberMessages', `<MailMessageType>AskSellerQuestion</MailMessageType><StartCreationTime>${debut.toISOString()}</StartCreationTime><EndCreationTime>${fin.toISOString()}</EndCreationTime><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>1</PageNumber></Pagination>`);
    const qi = ici.ok ? questionsLues(ici.xml) : null;
    const qa = ail.ok ? questionsLues(ail.xml) : null;
    return { a, qi, qa };
  }
  const calculer = (a, qi, qa, choisis) => {
    const ailleurs = (qa || []).filter((q) => q.itemId !== a.itemId).map((q) => q.texte);
    const sujets = sujetsDemandes({ ici: (qi || []).map((q) => q.texte), ailleurs });
    const langue = langueDuMarche(d.marche().marketplace);
    const { lignes, manques } = lignesFaq({ sujets, faits: a.faits, langue, choisis });
    return { sujets, langue, lignes, manques };
  };

  async function apercu(b, ctx) {
    const itemId = String((b && b.itemId) || '');
    if (!ID.test(itemId)) return refus(400, 'annonce', 'Annonce invalide.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const t = await lireTout(client(j.token), itemId); if (t.ko) return t.ko;
    // « Pas lu » ne vaut pas « aucune question » : les questions de CETTE annonce sont exigées.
    if (t.qi == null) return refus(503, 'questions-pas-lues', 'Je n\'ai pas pu relire les questions reçues chez eBay.' + RIEN);
    const c = calculer(t.a, t.qi, t.qa, null);
    return { status: 200, body: { ok: true, itemId, titre: t.a.titre, langue: c.langue, enLigne: t.a.enLigne, variantes: t.a.variantes,
      questionsIci: t.qi.length, questionsAilleurs: t.qa == null ? null : t.qa.filter((q) => q.itemId !== itemId).length,
      sujets: c.sujets, lignes: c.lignes, manques: c.manques, html: htmlFaq(c.lignes, c.langue), deja: aDejaFaq(t.a.description), empreinte: empreinte(t.a.description) } };
  }

  async function ajouter(b, ctx) {
    if (!b || b.confirme !== true) return refus(400, 'confirmation', 'Confirme d\'abord.' + RIEN);
    const itemId = String(b.itemId || '');
    if (!ID.test(itemId)) return refus(400, 'annonce', 'Annonce invalide.' + RIEN);
    const choisis = Array.isArray(b.sujets) ? b.sujets.filter((s) => SUJETS_FAQ.includes(s)) : [];
    if (!choisis.length) return refus(400, 'sujets', 'Aucune question choisie.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c0 = client(j.token);
    const t = await lireTout(c0, itemId); if (t.ko) return t.ko;
    if (!t.a.enLigne) return refus(409, 'pas-en-ligne', 'L\'annonce n\'est plus en ligne.' + RIEN);
    if (t.qi == null) return refus(503, 'questions-pas-lues', 'Je n\'ai pas pu relire les questions reçues chez eBay.' + RIEN);
    if (String(b.empreinte || '') !== empreinte(t.a.description)) return refus(409, 'description-changee', 'La description a changé depuis l\'aperçu : rouvre-le.' + RIEN);
    const c = calculer(t.a, t.qi, t.qa, choisis);
    if (!c.lignes.length) return refus(409, 'rien-a-ajouter', 'Aucune réponse sûre pour ces questions.' + RIEN);
    const html = htmlFaq(c.lignes, c.langue);
    const nouvelle = descriptionAvecFaq(t.a.description, html);
    if (nouvelle.length > 500000) return refus(409, 'trop-longue', 'La description serait trop longue pour eBay.' + RIEN);
    const w = await c0.trading('ReviseItem', `<Item><ItemID>${itemId}</ItemID><Description><![CDATA[${nouvelle.replace(/\]\]>/g, ']]&gt;')}]]></Description></Item>`, true);
    if (!w.ack) return refus(504, 'incertain', 'eBay n\'a pas répondu clairement : rouvre l\'annonce pour voir.');
    if (!w.ok) return refus(422, 'refus', String(w.err || 'eBay a refusé.').slice(0, 200));
    const g2 = await c0.trading('GetItem', `<ItemID>${itemId}</ItemID><DetailLevel>ReturnAll</DetailLevel>`);
    const a2 = g2.ok ? annonceLue(g2.xml, itemId) : null;
    if (!a2) return { status: 200, body: { ok: true, relu: null, lignes: c.lignes.length } };
    if (!a2.description.includes(html)) return refus(409, 'pas-relu', 'eBay a répondu, mais le bloc n\'apparaît pas dans l\'annonce relue.');
    return { status: 200, body: { ok: true, relu: true, lignes: c.lignes.length } };
  }
  return { apercu, ajouter };
}
