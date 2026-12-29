// ── « TES EMAILS, CE QUE VRM EN A FAIT » : LA PHRASE DE CHAQUE EMAIL ────────
// (31 oct., demande de Julien : « mettre ce que l'app reçoit par mail de façon
// plus claire pour le vendeur, comme ça s'il y a une erreur c'est plus simple »)
//
// Une seule règle, pure, lue par le journal (src/JournalEmails.jsx) et par ses
// bancs. Elle part du RÉSUMÉ écrit au classement (api/_lib/resume-email.js) :
// de qui, ce que c'est, ce que VRM a fait, l'état, et — s'il faut vérifier —
// la RAISON en français et le GESTE à faire.
//
// ⚠️ §5 IDENTITÉ : le lien vers « la chose concernée » ne passe que par une
//    identité lue dans l'email (n° de transaction, n° de suivi, N° lu dans
//    l'email). Un N° retrouvé par le TITRE (`nt`) n'ouvre rien : il est dit « à
//    vérifier sur ton carton ».
// ⚠️ « Pas su » ≠ « rien » : un email classé avant le résumé dit « classé avant
//    le 31 oct. — détail non gardé », jamais une action inventée.

import { motsVendeur } from './profilVendeur.js';
import { trOu } from './i18n/index.js';
// (19 déc., clic partout) Ce que VRM a FAIT d'un e-mail, dans la langue de l'app (le serveur, en français : `trOu`).
const F = (cle, fr, v) => trOu('je.' + cle, fr, v);
export const ETATS_JOURNAL = {
  range: { picto: '✓', mot: 'Rangé' },
  verifier: { picto: '⚠', mot: 'À vérifier' },
  incompris: { picto: '✗', mot: 'Pas compris' },
  reessai: { picto: '↻', mot: 'En attente de réessai' },
  delie: { picto: '–', mot: 'Délié par toi' },
};

export const FILTRES_TYPE = [
  ['', 'Tous les types'],
  ['colis', 'Colis et retraits'],
  ['bordereau', 'Bordereaux'],
  ['vente', 'Ventes et argent reçu'],
  ['achat', 'Reçus d’achat'],
  ['messages', 'Offres, messages, favoris'],
  ['incompris', 'Pas compris'],
  ['autre', 'Informations'],
];

const ONGLETS = { cat_bord: 'Ouvrir Colis', achats: 'Ouvrir Achats', retraits: 'Ouvrir Colis à retirer', cat_ventes: 'Ouvrir Ventes', cat_msg: 'Ouvrir Messages', cat_annonces: 'Ouvrir Annonces' };
const lien = (tab) => (tab ? { tab, label: ONGLETS[tab] } : null);
const maj = (s) => { const t = String(s || '').trim(); return t ? t[0].toLocaleUpperCase('fr') + t.slice(1) : ''; };
const euros = (m) => { const t = String(m || '').trim(); return t ? `${t.replace('.', ',')}\u00a0€` : ''; };
// Un code de retrait se lit par groupes de trois (« 418 205 »).
export const codeLisible = (c) => { const t = String(c || '').replace(/\s+/g, ''); return /^\d{6,}$/.test(t) ? t.replace(/(\d{3})(?=\d)/g, '$1 ') : String(c || '').trim(); };

// DE QUI : l'expéditeur lisible. Un affichage, jamais une identité (c'est
// l'adresse de RÉCEPTION qui décide du vendeur, §5).
export function expediteurLisible(from) {
  const f = String(from || '').toLowerCase();
  if (!f.trim()) return 'Expéditeur non lu';
  if (/mondial\s*relay|mondialrelay/.test(f)) return 'Mondial Relay';
  if (/chronopost/.test(f)) return 'Chronopost';
  if (/colissimo|laposte/.test(f)) return 'La Poste';
  if (/relaiscolis|relais\s*colis/.test(f)) return 'Relais Colis';
  if (/vintedgo|vinted\s*go\b/.test(f)) return 'Vinted Go';
  if (/vinted/.test(f)) return 'Vinted';
  if (/leboncoin/.test(f)) return 'Leboncoin';
  if (/ebay/.test(f)) return 'eBay';
  if (/vestiaire/.test(f)) return 'Vestiaire Collective';
  const brut = String(from || '');
  const nom = brut.replace(/<[^>]*>/g, '').replace(/["']/g, '').trim();
  if (nom && !nom.includes('@')) return nom.slice(0, 40);
  const dom = (brut.match(/@([a-z0-9.-]+)/i) || [])[1];
  return dom ? dom.slice(0, 40) : 'Expéditeur non lu';
}

const POURQUOI_PAS_DELIER = {
  bordereau: 'Ce bordereau est relié par le n° de transaction que Vinted a écrit dedans : il appartient à cette vente et à aucune autre. Si le N° de rangement est faux, corrige-le dans Colis.',
  suivi: 'Ce colis est relié par son n° de suivi, écrit dans l’e-mail par le transporteur : rien n’a été deviné.',
};

const SITE_ACHAT = { leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const ANCIEN = 'Classé avant le 31 oct. — détail non gardé.';
const ongletDuType = { suivi: 'cat_bord', bordereau: 'cat_bord', achat: 'achats', 'achat-site': 'achats', 'achat-a-verifier': 'achats', 'vente-site': 'cat_ventes', vente: 'cat_ventes', 'vente-vestiaire': 'cat_ventes', finalisation: 'cat_ventes', offre: 'cat_msg', message: 'cat_msg', favori: 'cat_annonces', action: 'cat_msg' };
const TYPES_ANCIENS = { suivi: 'Suivi de colis', bordereau: 'Bordereau', achat: 'Reçu d’achat', vente: 'Vente', 'vente-vestiaire': 'Vente Vestiaire', finalisation: 'Versement', offre: 'Offre', message: 'Message', favori: 'Favori', action: 'Demande Vinted', 'connu-sans-action': 'Information', information: 'Information', ignoré: 'E-mail non reconnu' };

// (19 nov.) L'E-MAIL VINTED D'UN ACHAT ARRIVÉ (« Commande mise à jour pour {titre} » : « ton achat t'attend au point
// relais… », « ta commande t'attend ici… », « ton colis a été livré dans le Point Relais… » — api/_lib/achat-arrive-
// relais.js). Il ne porte JAMAIS de n° de suivi : son identité est la conversation de la commande (`cv`). Julien
// (19 nov., capture) en voyait une dizaine par jour « à vérifier · je n'ai pas trouvé le n° de suivi », que personne ne
// peut traiter. Reconnu par ce que la route a écrit (un suivi « autre », arrivé, sans n°) ET le sujet de la famille —
// avec `cv` (classé depuis le 19 nov.) ou sans (classé avant : la clé de sa ligne était déjà la conversation, mesuré
// 61 sur 61). Jamais un e-mail de transporteur (il a son transporteur, et son n° de suivi quand il est lisible).
const SUJET_ACHAT_VINTED = /^\s*(?:(?:TR|Fwd?|Re)\s*:\s*)*Commande mise [àa] jour pour\s+\S/i;
export function arriveeAchatVinted(e) {
  const r = e && e.resume && typeof e.resume === 'object' ? e.resume : null;
  if (!r || r.t !== 'suivi' || r.s || r.tr !== 'autre' || r.st !== 'available' || r.sens === 'sortant') return false;
  if (r.av && r.av !== 'sans-suivi') return false;
  return !!r.cv || SUJET_ACHAT_VINTED.test(String((e && e.subject) || ''));
}

// e : une ligne du journal (route `mode=journal`) ; delies : { [id de la ligne
// du reçu]: { tx } } — les reçus que LUI a déliés (« Ce n'est pas ça »).
export function lectureEmail(e, delies = {}) {
  const de = expediteurLisible(e && e.from);
  const sujet = String((e && e.subject) || '').trim() || 'E-mail sans objet';
  const r = e && e.resume && typeof e.resume === 'object' ? e.resume : null;
  const base = { de, sujet, num: null, lien: null, raison: '', geste: '', delier: null, cible: null };

  if ((e && e.etat === 'erreur') || (r && r.t === 'panne')) {
    return { ...base, etat: 'reessai', quoi: sujet, fait: F('reessai', 'Pas encore rangé : le service de réception va le renvoyer tout seul.'),
      raison: 'Le rangement n’a pas été confirmé (serveur de données injoignable ou traitement interrompu).',
      geste: 'Rien à faire : il revient tout seul. S’il est encore là dans une heure, regarde l’Aperçu des e-mails.' };
  }
  if (!r) {
    const ancienIncompris = e && e.type === 'ignoré';
    return { ...base, etat: ancienIncompris ? 'incompris' : e && e.etat === 'integre' ? 'range' : 'verifier',
      quoi: `${TYPES_ANCIENS[e && e.type] || 'Email'} · « ${sujet} »`, fait: ANCIEN,
      raison: e && e.etat === 'integre' ? '' : ancienIncompris ? 'Aucune règle de VRM ne le reconnaissait. Il est gardé, jamais jeté.' : 'Classé avant le 31 oct. : la raison n’a pas été gardée.',
      geste: e && e.etat === 'integre' ? '' : 'Ouvre l’original dans ta messagerie pour vérifier.',
      lien: lien(ongletDuType[e && e.type]) };
  }

  const t = r.t;
  let o;
  switch (t) {
    case 'suivi': {
      const lieu = r.lieu ? ` chez ${r.lieu}` : '';
      const quoi = r.st === 'available' ? (r.code ? `Code de retrait ${codeLisible(r.code)}${lieu}` : `Colis arrivé au point de retrait${lieu}`)
        : r.st === 'delivered' ? (r.sens === 'sortant' ? 'Ton acheteur a retiré son colis' : 'Colis livré')
        : r.st === 'transit' ? 'Colis en route'
        : r.st === 'retour' ? 'Colis reparti chez l’expéditeur'
        : 'Nouvelles d’un colis';
      // (19 nov.) L'e-mail Vinted « Commande mise à jour — ton achat t'attend » : pas de n° de suivi, mais la
      // CONVERSATION de sa commande (`cv`, une identité) ⇒ rangé avec SON achat, rien à vérifier (`arriveeAchatVinted`).
      const parAchat = arriveeAchatVinted(e);
      o = { quoi: r.lim && r.st === 'available' ? `${quoi} · à retirer avant le ${r.lim}` : quoi,
        fait: r.s ? F('rangeColis', 'Rangé avec le colis n° {s}', { s: r.s }) : parAchat ? (r.cv ? F('rangeAchatConv', 'Rangé avec ton achat, par la conversation de sa commande') : F('rangeRetirer', 'Rangé avec tes colis à retirer (l’e-mail de Vinted de ton achat)')) : F('gardeSansColis', 'Gardé, relié à aucun colis'),
        lien: lien(r.sens === 'sortant' && r.st === 'delivered' ? 'cat_ventes' : (r.st === 'delivered' || parAchat) ? 'achats' : 'cat_bord'),
        cible: r.s ? { k: 'suivi', v: r.s } : (parAchat && r.cv ? { k: 'conv', v: r.cv } : null) };
      if (parAchat) { o.etat = 'range'; o.delier = { offert: false, pourquoi: 'Cet e-mail de Vinted est relié à ton achat par la conversation de sa commande, écrite dans son lien : rien n’a été deviné.' }; break; }
      if (r.av === 'sans-suivi') Object.assign(o, { raison: 'Je n’ai pas trouvé le n° de suivi dans cet e-mail : je ne sais pas à quel colis il appartient.', geste: 'Lis le texte ci-dessous ; si c’est un de tes colis, retrouve-le dans Colis par son code.' });
      o.delier = { offert: false, pourquoi: POURQUOI_PAS_DELIER.suivi };
      break;
    }
    case 'bordereau': {
      if (r.av === 'analyse') {
        o = { quoi: `Bordereau · « ${sujet} »`, fait: F('gardeSansVente', 'Gardé entier, relié à aucune vente'),
          raison: 'Je reconnais un bordereau, mais je n’ai pas su lire à quelle vente il appartient.',
          geste: 'Imprime-le depuis la vente sur Vinted. Rien n’a été relié par le titre.', lien: lien('cat_bord') };
        break;
      }
      const numSur = r.n && !r.nt;
      o = { quoi: `Bordereau de la vente ${r.a ? r.a : 'n° ' + (r.tx || '?')}`,
        fait: `${F('ajouteExpedier', 'Ajouté aux colis à expédier · vente n° {tx}', { tx: r.tx })}${numSur ? ` · N°${r.n}` : ''}${r.tp ? ' · ' + F('dejaTamponne', 'déjà tamponné') : ''}`,
        lien: lien('cat_bord'), num: numSur ? String(r.n) : null, cible: { k: 'tx', v: r.tx } };
      if (r.av === 'num-titre') Object.assign(o, { raison: `Le N°${r.n} a été retrouvé par le titre de l’annonce, pas lu dans l’e-mail : il peut désigner ${motsVendeur().autre}.`, geste: 'Vérifie ce N° là où l’article est rangé (carton, étagère, bac…) avant d’imprimer le bordereau (Colis).' });
      if (r.av === 'sans-pdf') Object.assign(o, { raison: 'L’e-mail ne portait pas de PDF : il n’y a rien à imprimer depuis VRM.', geste: 'Télécharge le bordereau depuis la vente sur Vinted.' });
      o.delier = { offert: false, pourquoi: POURQUOI_PAS_DELIER.bordereau };
      break;
    }
    case 'finalisation':
      o = { quoi: `Argent reçu${r.mt ? ` : ${euros(r.mt)}` : ''}${r.a ? ` · ${r.a}` : ''}`, fait: F('gardeArgent', 'Gardé avec ton argent reçu Vinted'), lien: lien('cat_ventes') };
      break;
    case 'achat': {
      const d = r.id && delies && delies[r.id];
      o = { quoi: `Reçu d’achat${r.a ? ` · ${r.a}` : ''}${r.px ? ` (${euros(r.px)})` : ''}`,
        fait: r.tx ? (d ? F('delie', 'Délié par toi de l’achat n° {tx}', { tx: r.tx }) : F('recuRange', 'Reçu rangé avec ton achat n° {tx}', { tx: r.tx })) : F('gardeSansAchat', 'Gardé, relié à aucun achat'),
        lien: lien('achats'), cible: r.tx ? { k: 'tx', v: r.tx } : null };
      if (r.av === 'sans-tx') Object.assign(o, { raison: 'Je n’ai pas trouvé le n° de transaction dans ce reçu : il n’est relié à aucun achat (jamais par le titre).', geste: 'Retrouve-le dans Achats → Reçus d’achat par email.' });
      if (r.tx && r.id) o.delier = { offert: true, id: r.id, tx: r.tx, delie: !!d };
      if (d) o.etat = 'delie';
      break;
    }
    // (11 nov., lot achats-auto) Achat Leboncoin / eBay / Vestiaire lu dans l'e-mail.
    case 'achat-site': {
      const site = SITE_ACHAT[r.si] || 'un autre site';
      const etatAchat = r.fm === 'annulation' ? ' · annulé' : r.fm === 'remboursement' ? ' · remboursé' : r.fm === 'expedition' ? ' · expédié' : '';
      o = { quoi: `Achat ${site}${r.a ? ` : ${r.a}` : ''}${r.mt ? ` · ${euros(r.mt)}` : ''}${etatAchat}`,
        fait: `${r.nv ? F('ajouteAchats', 'Ajouté à tes achats') : F('dejaConnu', 'Déjà connu : complété')} · ${F('commandeN', 'commande n° {tx}', { tx: r.tx })}`, lien: lien('achats'), cible: r.tx ? { k: 'commande', v: r.tx } : null };
      break;
    }
    case 'achat-a-verifier':
      o = { quoi: `Achat ${SITE_ACHAT[r.si] || ''} · « ${sujet} »`.replace('Achat  ·', 'Achat ·'), fait: F('gardeSansAchatCree', 'Gardé entier, aucun achat créé'),
        raison: 'Je reconnais un achat, mais je n’ai pas su lire son n° de commande sans hésiter (ou l’e-mail est transféré).',
        geste: 'Regarde-le dans Achats → « À vérifier » : rien n’est relié par le titre.', lien: lien('achats') };
      break;
    // (29 déc., revue e-mails #2) Vente Leboncoin / eBay / Vestiaire lue sans gabarit : relié par la commande ou l'annonce LUES.
    case 'vente-site': {
      const site = SITE_ACHAT[r.si] || '';
      const id = r.cmd ? F('commandeN', 'commande n° {tx}', { tx: r.cmd }) : r.an ? F('annonceN', 'annonce {p}', { p: r.an }) : '';
      o = { quoi: `${F('venteSite', 'Vente {site}', { site })}${r.a ? ` : ${r.a}` : ''}`,
        fait: r.pr ? F('venteAConfirmer', 'Gardée « à confirmer », hors de tes totaux') : `${F('venteAjoutee', 'Ajoutée à tes ventes')}${id ? ' · ' + id : ''}`,
        lien: lien('cat_ventes'), cible: r.cmd ? { k: 'commandeVente', v: r.cmd, si: r.si } : r.an ? { k: 'annonceVente', v: r.an, si: r.si } : null };
      if (r.pr) Object.assign(o, { raison: F('venteSite.raison', 'Je reconnais une vente, sans être sûr de l’expéditeur ou de son n°.'), geste: F('venteSite.geste', 'Vérifie-la sur {site}, puis dans Ventes.', { site: site || 'le site' }) });
      break;
    }
    case 'vente': {
      if (r.av === 'analyse') {
        o = { quoi: `Vente · « ${sujet} »`, fait: F('gardeRienNote', 'Gardé entier, rien noté'),
          raison: 'Je reconnais une vente, mais je n’ai pas su lire l’article ni le prix.',
          geste: 'Vérifie la vente dans Ventes : elle arrive aussi par l’extension.', lien: lien('cat_ventes') };
        break;
      }
      o = { quoi: `Vente${r.a ? ` : ${r.a}` : ''}${r.px ? ` · ${euros(r.px)}` : ''}${r.ps ? ` · à ${r.ps}` : ''}`,
        fait: `${F('notee', 'Notée, notification envoyée')}${r.n ? ` · N°${r.n}` : ''}${r.fac ? ' · ' + F('facture', 'facture {fac}', { fac: r.fac }) : ''}`,
        lien: lien('cat_ventes'), num: r.n ? String(r.n) : null };
      break;
    }
    case 'vente-vestiaire': {
      if (r.av === 'analyse') {
        o = { quoi: `Vente Vestiaire · « ${sujet} »`, fait: F('gardeRienNote', 'Gardé entier, rien noté'),
          raison: 'Je reconnais une vente Vestiaire, mais je n’ai pas su lire de quelle annonce il s’agit (ou deux références différentes).',
          geste: 'Vérifie la vente sur Vestiaire : elle arrive aussi par l’extension.', lien: lien('cat_ventes') };
        break;
      }
      const jour = r.lim && /^\d{4}-\d{2}-\d{2}/.test(r.lim) ? r.lim.slice(8, 10) + '/' + r.lim.slice(5, 7) : '';
      o = { quoi: `Vente Vestiaire${r.a ? ` : ${r.a}` : ''}${r.mt ? ` · tu reçois ${euros(r.mt)}` : ''}`,
        fait: `${r.nv ? F('ajouteeVentes', 'Ajoutée à tes ventes et à tes colis à envoyer') : F('dejaConnue', 'Déjà connue : complétée')} · ${F('annonceN', 'annonce {p}', { p: r.p })}${jour ? ' · ' + F('envoyerAvant', 'à envoyer avant le {jour}', { jour }) : ''}`,
        lien: lien('cat_ventes') };
      break;
    }
    case 'offre':
      o = { quoi: `Offre${r.mt ? ` de ${euros(r.mt)}` : ''}${r.de ? ` de ${r.de}` : ''}${r.a ? ` sur ${r.a}` : ''}`, fait: F('notif', 'Notification envoyée'), lien: lien('cat_msg') };
      break;
    case 'message':
      o = { quoi: `Message${r.de ? ` de ${r.de}` : ''}${r.a ? ` à propos de ${r.a}` : ''}`, fait: F('notif', 'Notification envoyée'), lien: lien('cat_msg') };
      break;
    case 'favori':
      o = { quoi: `${r.de || 'Quelqu’un'} a mis ${r.a ? `« ${r.a} »` : 'ton article'} en favori`, fait: F('notif', 'Notification envoyée'), lien: lien('cat_annonces') };
      break;
    case 'action':
      o = { quoi: maj(r.f) || `« ${sujet} »`, fait: F('notifVinted', 'Notification envoyée — la réponse se fait sur Vinted'), lien: lien(/achat/i.test(r.f || '') ? 'achats' : 'cat_msg') };
      break;
    case 'connu-sans-action':
      o = { quoi: maj(r.f) || `« ${sujet} »`, fait: F('rienAFaire', 'Rien à faire — gardé') };
      break;
    case 'incompris':
      o = { quoi: `« ${sujet} »`, fait: F('gardeJamaisJete', 'Gardé entier, jamais jeté'), etat: 'incompris',
        raison: 'Aucune règle de VRM ne reconnaît cet email.', geste: 'Lis-le ci-dessous : s’il compte pour toi, traite-le sur Vinted ou dans ta messagerie.' };
      break;
    default:
      o = { quoi: `« ${sujet} »`, fait: F('garde', 'Gardé') };
  }
  const etat = o.etat || (r.av ? 'verifier' : 'range');
  return { ...base, ...o, etat };
}
