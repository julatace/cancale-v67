// ── CE QUE VRM A FAIT D'UN EMAIL (31 oct., demande de Julien) ───────────────
// « Mettre ce que l'app reçoit par mail de façon plus claire pour le vendeur,
// comme ça s'il y a une erreur c'est plus simple. »
//
// Au classement (`repondre` d'api/email-inbound.js), la ligne de suivi
// `email_reception_*` reçoit un RÉSUMÉ COURT : le type, les quelques champs
// lus qui disent ce que l'email a déclenché, et les IDENTITÉS de la chose
// touchée (n° de transaction, n° de suivi, id de la ligne du reçu). Jamais le
// corps, jamais une pièce jointe, jamais un montant recalculé : quelques
// dizaines d'octets. La phrase lisible est fabriquée à l'écran
// (src/journalEmail.js) depuis ces champs — une seule règle.
//
// ⚠️ §5 : une identité est un n° LU DANS L'EMAIL. Un N° de rangement retrouvé
//    par RESSEMBLANCE de titre (`numeroDEmail(...).parTitre`) n'en est pas une :
//    il est marqué `nt` et l'email passe « à vérifier » — l'écran ne relie rien
//    par ce N°.
// ⚠️ « Pas su » ≠ « rien » : un champ non lu est ABSENT, jamais `0` ni `''`.

export const RESUME_VERSION = 1;
// Plafond du texte gardé pour « voir le texte » (lu un email à la fois, sur
// son clic, dans une ligne À PART — jamais dans la liste).
export const TEXTE_MAX = 1500;

const court = (s, n = 50) => { const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return t ? t.slice(0, n) : undefined; };
const ident = (s, n = 40) => { const t = String(s == null ? '' : s).replace(/\s+/g, '').trim(); return /^[A-Za-z0-9_-]{1,40}$/.test(t) ? t.slice(0, n) : undefined; };
const propre = (o) => { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null || o[k] === '') delete o[k]; return o; };

// Les raisons « à vérifier » — des CODES (l'écran dit la phrase et le geste).
export const RAISONS = ['num-titre', 'sans-pdf', 'sans-suivi', 'sans-tx', 'analyse', 'incompris', 'panne'];

// corps : ce que la branche répond (`repondre(res, code, corps)`) ;
// extra : ce que la branche a posé dans le contexte de la requête (identités
//         qui ne partent pas dans la réponse : `parTitre`, id de la ligne…).
export function resumeClassement(code, corps, extra) {
  const c = corps && typeof corps === 'object' ? corps : {};
  const x = extra && typeof extra === 'object' ? extra : {};
  if (code >= 400) return { v: RESUME_VERSION, t: 'panne', av: 'panne' };
  const t = String(c.type || '');
  let r;
  switch (t) {
    case 'suivi': {
      // (19 nov.) `cv` : la CONVERSATION de la commande, lue dans le lien de l'e-mail Vinted « Commande mise à jour pour
      // {titre} — ton achat t'attend » (api/_lib/achat-arrive-relais.js). Cet e-mail n'a jamais de n° de suivi, mais la
      // conversation est une IDENTITÉ : la ligne `email_track_autre_conv-{conversation}` est celle de SON achat.
      // Mesuré sur la base de Julien (30 jours) : 78 e-mails, 61 colis, 61 reliés à leur achat par la conversation — et
      // les 78 étaient rangés « à vérifier · relié à aucun colis » parce que seule l'absence de n° de suivi était
      // regardée. Avec sa conversation, l'e-mail est RANGÉ (plus « sans-suivi ») ; sans elle, rien ne change.
      r = { t, tr: court(c.carrier, 20), s: ident(c.suivi), cv: ident(c.conv), st: court(c.status, 12), code: court(x.code, 20), lieu: court(x.lieu, 50), lim: court(x.limite, 25), sens: x.sens === 'sortant' ? 'sortant' : undefined };
      if (!r.s && !r.cv && ['available', 'delivered', 'retour'].includes(c.status)) r.av = 'sans-suivi';
      break;
    }
    case 'bordereau': {
      if (c.garde) { r = { t, av: 'analyse' }; break; }
      r = { t, tx: ident(c.transaction), n: court(c.numero, 12), nt: x.parTitre ? 1 : undefined, pdf: c.pdf ? 1 : 0, tp: c.tamponne ? 1 : undefined, a: court(x.article) };
      r.av = !r.tx ? 'analyse' : !c.pdf ? 'sans-pdf' : x.parTitre && r.n ? 'num-titre' : undefined;
      break;
    }
    case 'finalisation': r = { t, mt: court(c.montant, 12), a: court(c.article) }; break;
    // (2 nov.) Vente Vestiaire : l'identité est l'annonce Vestiaire (n° du sujet).
    case 'vente-vestiaire': {
      if (c.garde) { r = { t, av: 'analyse' }; break; }
      r = { t, p: ident(c.productId), a: court(x.article), mt: court(c.gain, 12), lim: court(c.limite, 25), nv: c.nouvelle ? 1 : undefined };
      if (!r.p) r.av = 'analyse';
      break;
    }
    case 'achat': {
      r = { t, tx: ident(c.transaction), a: court(c.article), px: court(c.prix, 12), id: ident(x.ligne, 40), pdf: c.pdf ? 1 : 0 };
      if (!r.tx) r.av = 'sans-tx';
      break;
    }
    // (11 nov., lot achats-auto) Achat Leboncoin / eBay / Vestiaire lu dans l'e-mail :
    // l'identité est le n° de COMMANDE lu derrière son libellé (api/_lib/achats-email.js).
    case 'achat-site': r = { t, si: court(c.site, 12), tx: ident(c.commande), a: court(x.article), mt: c.total != null ? court(c.total, 12) : undefined, fm: court(c.famille, 14), nv: c.nouvelle ? 1 : undefined }; if (!r.tx) r.av = 'analyse'; break;
    case 'achat-a-verifier': r = { t, si: court(c.site, 12), fm: court(c.famille, 14), av: 'analyse' }; break;
    // (29 déc., revue e-mails #2) Vente Leboncoin / eBay / Vestiaire reconnue sans gabarit (`traiterVenteSite`) : le site, la
    // commande et l'annonce LUES (des identités), l'article, l'évènement, l'issue. « À confirmer » (probable) ⇒ « à vérifier ».
    case 'vente-site': r = { t, si: court(c.site, 12), cmd: ident(c.commande), an: ident(c.annonce), a: court(x.article), ev: court(c.evenement, 14), pr: c.issue === 'sure' ? undefined : 1 }; if (c.issue !== 'sure') r.av = 'analyse'; break;
    case 'vente': {
      if (c.garde) { r = { t, av: 'analyse' }; break; }
      r = { t, a: court(x.article), px: court(c.prix, 12), n: court(c.numero, 12), ps: court(c.pseudo, 30), fac: c.facture && c.facture.number ? court(c.facture.number, 30) : undefined, vf: c.verification ? 1 : undefined };
      break;
    }
    case 'offre': r = { t, mt: court(c.montant, 12), de: court(c.de, 30), a: court(c.article) }; break;
    case 'message': r = { t, de: court(c.de, 30), a: court(c.paire) }; break;
    case 'favori': r = { t, de: court(c.de, 30), a: court(c.article) }; break;
    case 'action': r = { t, f: court(c.famille, 60) }; break;
    case 'connu-sans-action': r = { t, f: court(c.famille, 60) }; break;
    case 'ignoré': r = { t: 'incompris', av: 'incompris' }; break;
    default: r = { t: 'information' };
  }
  // (22 déc., lot emails-ia) « Lu par l'IA » : la proposition compacte (`ia` : c, s, l, d, tx, mt), jamais une identité ;
  // l'e-mail est alors « à vérifier » (`av: 'ia'`) s'il ne l'était pas déjà. `inc` : les incohérences NOUVELLES dites par
  // cet e-mail (leurs sortes ; le détail vit dans `email_incoherences`).
  if (x.ia && typeof x.ia === 'object') { const ia = {}; for (const k of ['c', 's', 'l', 'd', 'tx', 'mt']) if (x.ia[k]) ia[k] = court(x.ia[k], k === 'l' ? 60 : 30); if (Object.keys(ia).length) { r.ia = ia; if (!r.av) r.av = 'ia'; } }
  if (Array.isArray(x.inc) && x.inc.length) r.inc = x.inc.filter((k) => typeof k === 'string' && /^[a-z0-9-]{2,12}$/.test(k)).slice(0, 7);
  return propre({ v: RESUME_VERSION, ...r });
}

// Le texte lisible d'un email, borné, pour « voir le texte » : du TEXTE seul
// (jamais de HTML), espaces resserrés, plafonné. Les liens de preuve d'adresse
// sont déjà retirés en amont (`retirerLiensPreuve`, normalizeInbound).
export function texteBorne(texte) {
  const t = String(texte == null ? '' : texte)
    .replace(/<[^>]{0,400}>/g, ' ')
    .replace(/[ \t ]+/g, ' ')
    .replace(/\s*\n\s*(\n\s*)+/g, '\n\n')
    .trim();
  if (!t) return '';
  return t.length > TEXTE_MAX ? t.slice(0, TEXTE_MAX) + '…' : t;
}
