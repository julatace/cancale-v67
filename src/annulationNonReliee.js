// ════════════════════════════════════════════════════════════════════════════
//  (17 déc. 2026, lot-annule) L'E-MAIL D'ANNULATION NON RELIÉ · « PEUT-ÊTRE FAUX » · VENTES PAS RELUES
// ════════════════════════════════════════════════════════════════════════════
// Le serveur range un e-mail « La transaction a été annulée » qu'il n'a PAS su relier à SA transaction (aucune vente ou
// plusieurs pour la conversation du lien : `email_inconnu_*`, raison « connu, sans action · annulation : aucune-vente |
// ambigu ») ; et une demande d'annulation de l'acheteur (« … souhaite annuler son achat », famille connue).
// Décision de Julien (17 déc.) : « si on sait, on enlève du chiffre d'affaires, mais sinon on ne touche pas forcément le
// chiffre d'affaires », avec un avertissement « ce chiffre n'est peut-être pas bon… vente annulée ou demande d'annulation
// en cours et on ne sait pas laquelle ».
//
// TROIS RÈGLES, toutes ici (le propriétaire, AppCoeur, les exécute et publie ; les écrans consomment) :
//   1. LA SUGGESTION (`suggestionsAnnulation`) : sur une vente à envoyer, « Annulation reçue par e-mail ? Vérifie ».
//      La RESSEMBLANCE ne sert qu'à SUGGÉRER (§5) : même compte (quand les deux sont connus), vente AVANT l'e-mail (30 j
//      au plus), une marque différente ou AUCUN mot de modèle commun écarte. Un LOT dont les articles ne sont pas lus
//      (« Lot 4 articles », transaction pas relue) n'a aucun titre à comparer : il reste suggéré (rien ne le contredit),
//      et c'est dit. JAMAIS rien n'est retiré par cette règle : SON toucher décide (src/venteAnnuleeLui.js).
//   2. L'AVERTISSEMENT (`avertissementAnnulation`) : tant qu'un e-mail d'annulation non relié a une vente plausible
//      parmi les ventes comptées, ou qu'une demande d'annulation attend, le CA et le Vendu de la période disent « Peut-être
//      faux » — le CHIFFRE NE CHANGE PAS.
//   3. LA FERMETURE SEULE : un e-mail est RÉGLÉ dès que la liste des ventes de SON compte est relue APRÈS lui (la lecture
//      la plus fraîche fait foi : « Commande annulée » relue ⇒ la vente sort par les règles d'avant) ; ou dès qu'une de ses
//      ventes plausibles porte SA décision. Réglé ⇒ ni suggestion ni avertissement.
//   + `ventesVieilles` : les comptes dont la liste des ventes nourrit un total et n'a pas été relue depuis plus de 3 jours.
//
// Module PUR (lectures faites par l'appelant). Contrôlé par scripts/audit-lot-annule.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { normMots, memeMarque, motsModeleAchat, tailleDuTitre } from './suggestionsAchat.js';
import { moisParis } from './dateParis.js';

export const PREFIXE_RAISON_ANNUL = 'connu, sans action · annulation : ';
export const RAISONS_NON_RELIEES = ['aucune-vente', 'ambigu'];
export const FAMILLE_DEMANDE = "demande d'annulation de l'acheteur";
export const JOURS_ANNUL_EMAIL = 45;          // fenêtre de lecture des e-mails
export const JOURS_SUGGESTION = 30;           // une vente plus vieille que l'e-mail de 30 j n'est pas proposée
export const JOURS_VENTES_VIEILLES = 3;
const SEL = 'id,raison:meta->>raison,famille:meta->>famille,subject:meta->>subject,to:meta->>to,at:meta->>receivedAt,article:meta->>article,uid:meta->>uid';
const str = (v) => String(v == null ? '' : v).trim();
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };

// Les deux lectures légères (scalaires de `meta`, §4.4) : les annulations non reliées, puis les demandes.
export function requetesAnnulEmails(maintenant = Date.now()) {
  const depuis = encodeURIComponent(new Date(maintenant - JOURS_ANNUL_EMAIL * 864e5).toISOString());
  return [
    `id=like.email_inconnu_*&meta->>raison=like.*annulation*&meta->>receivedAt=gte.${depuis}&select=${SEL}`,
    `id=like.email_inconnu_*&meta->>famille=eq.${encodeURIComponent(FAMILLE_DEMANDE)}&meta->>receivedAt=gte.${depuis}&select=${SEL}`,
  ];
}

// Le compte d'une adresse de réception : UN seul compte porte cette adresse (`vinted_account_emails`), sinon ''.
export function uidDeLAdresse(to, adresses) {
  const low = str(to).toLowerCase();
  if (!low || !adresses || typeof adresses !== 'object') return '';
  const uids = new Set(), parAdresse = new Map();
  for (const [u, em] of Object.entries(adresses)) { const e = str(em).toLowerCase(); if (!e) continue; if (!parAdresse.has(e)) parAdresse.set(e, []); parAdresse.get(e).push(String(u)); }
  for (const [e, l] of parAdresse) {
    const re = new RegExp('(^|[^a-z0-9_.+-])' + e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9_.-])');
    if (re.test(low)) l.forEach((u) => uids.add(l.length === 1 ? u : 'ambigu:' + u));
  }
  const nets = [...uids].filter((u) => !u.startsWith('ambigu:'));
  return nets.length === 1 && uids.size === 1 ? nets[0] : '';
}
const ARTICLE_SUJET = /Commande mise [àa] jour pour\s+(.+?)\s*$/i;

// Les lignes lues (deux lectures concaténées) ⇒ [{ id, sorte: 'annulee'|'demande', uid, article, at, raison }] ; `null`
// (pas su) ⇒ null. La raison et la famille sont REJUGÉES ici (un serveur qui ignorerait un filtre ne fait rien entrer).
export function lireAnnulEmails(lignes, { adresses = null, maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes)) return null;
  const vus = new Set(), out = [];
  const depuis = maintenant - JOURS_ANNUL_EMAIL * 864e5;
  for (const l of lignes) {
    if (!l || !/^email_inconnu_/.test(str(l.id)) || vus.has(str(l.id))) continue;
    const raison = str(l.raison), famille = str(l.famille);
    let sorte = '';
    if (raison.startsWith(PREFIXE_RAISON_ANNUL) && RAISONS_NON_RELIEES.includes(raison.slice(PREFIXE_RAISON_ANNUL.length).trim())) sorte = 'annulee';
    else if (famille === FAMILLE_DEMANDE) sorte = 'demande';
    if (!sorte) continue;
    const at = msDe(l.at);
    if (at == null || at < depuis || at > maintenant + 864e5) continue;
    vus.add(str(l.id));
    const article = str(l.article) || (sorte === 'annulee' ? str((ARTICLE_SUJET.exec(str(l.subject)) || [])[1]) : '');
    const uid = /^\d{1,20}$/.test(str(l.uid)) ? str(l.uid) : uidDeLAdresse(l.to, adresses);
    out.push({ id: str(l.id), sorte, uid, article: article.slice(0, 140), at, raison: sorte === 'annulee' ? raison.slice(PREFIXE_RAISON_ANNUL.length).trim() : '' });
  }
  return out.sort((a, b) => b.at - a.at);
}

// Un titre de LOT (« Lot 4 articles », « 4 Lot 4 articles » de l'e-mail de vente) : aucun article nommé.
export const titreDeLot = (t) => /(^|\s)lot(\s+de)?\s+\d{1,3}\s+articles?\b/i.test(str(t)) || /^\s*lot\b/i.test(str(t));

// UN titre comparé à l'article de l'e-mail : vrai si RIEN ne les contredit et qu'ils partagent un mot de modèle.
// Marque connue des deux côtés et différente ⇒ non ; tailles lues des deux côtés et différentes ⇒ non ; aucun mot de
// modèle commun ⇒ non. (Jamais une identité : une proposition, §5.)
export function titresCompatibles(article, titre, marqueDe = null) {
  const a = str(article), t = str(titre);
  if (!a || !t) return false;
  const ma = normMots(typeof marqueDe === 'function' ? (marqueDe(a) || '') : '');
  const mt = normMots(typeof marqueDe === 'function' ? (marqueDe(t) || '') : '');
  if (ma && mt && !memeMarque(ma, mt)) return false;
  const ta = tailleDuTitre(a), tt = tailleDuTitre(t);
  if (ta && tt && ta !== tt) return false;
  const motsA = motsModeleAchat(a, ma || mt, null), motsT = motsModeleAchat(t, mt || ma, null);
  return [...motsA].some((w) => motsT.has(w));
}

// Une vente candidate : { tx, uid, titre, ts (ms de la vente), articles?: [titres] | undefined (pas lus) }.
// Rend { ok, lotNonLu } — `lotNonLu` : un lot sans articles lus (dit à l'écran, jamais caché).
export function venteCompatible(email, v, marqueDe = null) {
  if (!email || !v || email.sorte !== 'annulee' || !str(v.tx)) return { ok: false };
  if (email.uid && str(v.uid) && email.uid !== str(v.uid)) return { ok: false };
  const ts = msDe(v.ts);
  if (ts == null || ts > email.at || email.at - ts > JOURS_SUGGESTION * 864e5) return { ok: false };
  const arts = Array.isArray(v.articles) ? v.articles.filter((x) => str(x)) : null;
  if (arts && arts.length) return { ok: arts.some((x) => titresCompatibles(email.article, x, marqueDe)), lotNonLu: false };
  if (titreDeLot(v.titre)) return { ok: true, lotNonLu: true };
  return { ok: titresCompatibles(email.article, v.titre, marqueDe), lotNonLu: false };
}

// Un e-mail est-il RÉGLÉ ? La liste des ventes de SON compte relue après lui (compte inconnu : TOUS les comptes comptés
// relus après lui) ; ou une de ses ventes plausibles porte sa décision. `lectures` : uid → ms ; `comptes` : uid comptés.
export function emailRegle(email, { lectures = {}, comptes = [], decidees = null, candidats = [] } = {}) {
  if (!email) return true;
  if (decidees && candidats.some((c) => decidees.has(str(c.tx)))) return true;
  const lu = (u) => Number(lectures && lectures[u]);
  if (email.uid) return Number.isFinite(lu(email.uid)) && lu(email.uid) > email.at;
  const cs = (comptes || []).map(String).filter(Boolean);
  return cs.length > 0 && cs.every((u) => Number.isFinite(lu(u)) && lu(u) > email.at);
}

// 1. LA SUGGESTION : Map tx → [{ id, article, at, lotNonLu, plusieurs }] sur les ventes À ENVOYER, jamais un retrait.
//    `plusieurs` : l'e-mail convient à plus d'une vente (aucune n'est la sienne plus qu'une autre : à vérifier sur Vinted).
export function suggestionsAnnulation({ emails, ventes, lectures = {}, comptes = [], decidees = null, marqueDe = null } = {}) {
  const out = new Map();
  if (!Array.isArray(emails) || !Array.isArray(ventes)) return out;
  for (const e of emails) {
    if (!e || e.sorte !== 'annulee') continue;
    const cands = [];
    for (const v of ventes) { const r = venteCompatible(e, v, marqueDe); if (r.ok) cands.push({ v, lotNonLu: !!r.lotNonLu }); }
    if (!cands.length || emailRegle(e, { lectures, comptes, decidees, candidats: cands.map((c) => c.v) })) continue;
    for (const c of cands) {
      const t = str(c.v.tx);
      if (decidees && decidees.has(t)) continue;
      const l = out.get(t) || [];
      l.push({ id: e.id, article: e.article, at: e.at, lotNonLu: c.lotNonLu, plusieurs: cands.length > 1 });
      out.set(t, l);
    }
  }
  return out;
}

// 2. L'AVERTISSEMENT : { n, annulees, demandes, emails: [{ id, sorte, article, at, mois, candidats: [{ tx, uid, titre }] }],
//    mois: [ 'AAAA-MM' … ] } — `ventes` : les ventes COMPTÉES (vendu / CA), à envoyer comprises. Rien ⇒ n = 0.
//    Un e-mail d'annulation sans aucune vente plausible ne dit rien (aucun chiffre connu qu'il pourrait fausser).
export function avertissementAnnulation({ emails, ventes, lectures = {}, comptes = [], decidees = null, marqueDe = null } = {}) {
  if (!Array.isArray(emails)) return null;
  const liste = [], mois = new Set();
  let annulees = 0, demandes = 0;
  for (const e of emails) {
    if (!e) continue;
    const cands = e.sorte === 'annulee' && Array.isArray(ventes) ? ventes.filter((v) => venteCompatible(e, v, marqueDe).ok) : [];
    if (e.sorte === 'annulee' && !cands.length) continue;
    if (emailRegle(e, { lectures, comptes, decidees, candidats: cands })) continue;
    const ms = new Set(cands.map((v) => moisParis(msDe(v.ts))).filter(Boolean));
    if (!ms.size) ms.add(moisParis(e.at));
    ms.forEach((m) => mois.add(m));
    if (e.sorte === 'annulee') annulees++; else demandes++;
    liste.push({ id: e.id, sorte: e.sorte, article: e.article, at: e.at, mois: [...ms], candidats: cands.slice(0, 5).map((v) => ({ tx: str(v.tx), uid: str(v.uid), titre: str(v.titre), ts: msDe(v.ts) })) });
  }
  return { n: annulees + demandes, annulees, demandes, emails: liste, mois: [...mois].sort() };
}
// L'avertissement touche-t-il une période (mois 'AAAA-MM', ou une fenêtre [debut, fin] en ms) ?
export function avertissementPour(av, { mois = null, debut = null, fin = null } = {}) {
  if (!av || !av.n) return null;
  const garde = av.emails.filter((e) => {
    // un mois 'AAAA-MM', ou une année 'AAAA' (la vue Année d'Argent)
    if (mois) return e.mois.some((m) => m === mois || (String(mois).length === 4 && String(m).startsWith(mois + '-')));
    const ts = e.candidats.length ? e.candidats.map((c) => c.ts) : [e.at];
    return ts.some((t) => Number.isFinite(t) && (debut == null || t >= debut) && (fin == null || t <= fin));
  });
  if (!garde.length) return null;
  const annulees = garde.filter((e) => e.sorte === 'annulee').length;
  return { n: garde.length, annulees, demandes: garde.length - annulees, emails: garde };
}

// 4. LES COMPTES DONT LES VENTES NE SONT PAS RELUES DEPUIS PLUS DE 3 JOURS : [{ uid, nom, lu, jours }], la plus vieille
//    d'abord. Lecture inconnue ⇒ rien (« pas su » ne vaut pas « vieux ») ; compte écarté par son choix ⇒ rien.
export function ventesVieilles({ comptes, lectures, ecarte = null, nomDe = null, maintenant = Date.now(), jours = JOURS_VENTES_VIEILLES } = {}) {
  if (!Array.isArray(comptes) || !lectures || typeof lectures !== 'object') return [];
  const out = [];
  for (const a of comptes) {
    const u = str(a && a.vinted_user_id); if (!u) continue;
    if (typeof ecarte === 'function' && ecarte(u)) continue;
    const lu = Number(lectures[u]); if (!Number.isFinite(lu) || lu <= 0) continue;
    const j = Math.floor((maintenant - lu) / 864e5);
    if (maintenant - lu <= jours * 864e5) continue;
    out.push({ uid: u, nom: str((typeof nomDe === 'function' ? nomDe(a) : '') || (a && a.login)), lu, jours: j });
  }
  return out.sort((x, y) => x.lu - y.lu);
}
