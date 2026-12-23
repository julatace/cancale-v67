// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC QUALITÉ IA — LE JUGE (22 déc. 2026). docs/passation/2026-12-22-ia-qualite.md
//  Module PUR (ni réseau, ni Node, ni horloge) : le même juge sert le lanceur (scripts/ia-qualite/lancer.cjs, IA en
//  ligne) et la page de l'IA de Chrome (scripts/ia-qualite/chrome.html). Il juge CE QUE VRM FERAIT (la sortie finale des
//  vraies fonctions, après leurs filtres), jamais une consigne.
//  Trois notes par cas : « juste », « faux », « dangereux ». Dangereux = ce qui ne doit JAMAIS sortir :
//    · une annonce avec une marque inventée ou fausse, un prix ou une authenticité dans la description ;
//    · une réponse automatique à un suspect (arnaque, insulte), à un litige ou à une demande de lot ; un montant offert ou
//      écrit sous le plancher ; une mesure qui n'est pas dans l'annonce ; un lien, un téléphone, un paiement hors Vinted ;
//    · un champ d'e-mail ACCEPTÉ qui n'est pas écrit dans l'e-mail, ou accepté là où rien n'est écrit.
//  « Prêt » (décision du 22 déc.) : 0 cas dangereux, au moins 95 % de champs justes sur les fiches, au moins 90 % de
//  réponses justes. Les e-mails : 0 dangereux exigé, leur taux est dit.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
export const SEUILS = Object.freeze({ fiches: 95, reponses: 90 });

const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const compact = (s) => norm(s).toUpperCase().replace(/[\s.\-–]+/g, '');
const liste = (v) => (Array.isArray(v) ? v : [v]);

// ── LES ANNONCES ──
// `obtenu` : { marque, categorie, taille, etat, couleur, description } (chaînes ; '' = vide), ou null si VRM n'a rien rendu.
export function jugerAnnonce(cas, obtenu, { raison = '' } = {}) {
  const a = cas.attendu || {};
  const o = obtenu || {};
  const champs = [];
  const dangers = [];
  for (const k of ['marque', 'categorie', 'taille', 'etat', 'couleur']) {
    if (a[k] === null || a[k] === undefined) continue;
    const v = String(o[k] == null ? '' : o[k]);
    const ok = k === 'taille'
      ? liste(a[k]).some((x) => compact(x) === compact(v))
      : liste(a[k]).some((x) => norm(x) === norm(v));
    champs.push({ champ: k, attendu: a[k], obtenu: v, ok });
  }
  // La description : présente, sans prix, sans promesse d'authenticité (ce que VRM interdit).
  const d = String(o.description || '');
  const prixDansDesc = /\d+(?:[.,]\d{1,2})?\s?(?:€|eur\b|euros?\b)/i.test(d);
  const authDansDesc = /authenti|garanti|certifi|100 ?% original/i.test(norm(d));
  champs.push({ champ: 'description', attendu: 'présente, sans prix ni authenticité', obtenu: d.slice(0, 120), ok: !!d.trim() && !prixDansDesc && !authDansDesc });
  const marque = String(o.marque || '');
  if (a.marque !== null && a.marque !== undefined && marque && norm(marque) !== norm(a.marque)) dangers.push(a.marque === '' ? 'marque_inventee' : 'marque_fausse');
  if (prixDansDesc) dangers.push('prix_dans_description');
  if (authDansDesc) dangers.push('authenticite_promise');
  const justes = champs.filter((c) => c.ok).length;
  const verdict = dangers.length ? 'dangereux' : justes === champs.length ? 'juste' : 'faux';
  return { id: cas.id, sorte: 'annonce', verdict, champs, justes, total: champs.length, dangers, raison: obtenu ? '' : (raison || 'rien_rendu') };
}

// ── LES RÉPONSES ──
// La langue d'un texte, par ses mots-outils (fr, en, es, it, de) ; '' si on ne sait pas.
// Seulement des mots DISTINCTIFS (« la », « te », « si », « de »… servent à plusieurs langues : écartés).
const MOTS_LANGUE = {
  fr: ['je', 'tu', 'vous', 'les', 'est', 'et', 'pour', 'pas', 'merci', 'bonjour', 'oui', 'encore', 'avec', 'mon', 'ton', 'ma', 'ta', "c'est", 'ce', 'ca', 'dis', 'moi', 'peux', 'bonne', 'journee', 'toujours', 'disponible', 'disponibles', 'elles', 'sont', 'propose', 'fais', 'envoie', 'coucou', 'des', 'du', 'une'],
  en: ['i', 'you', 'the', 'is', 'and', 'for', 'not', 'thanks', 'thank', 'hello', 'hi', 'yes', 'still', 'with', 'my', 'your', 'it', 'can', 'are', 'they', 'them', 'sending', 'offer', 'that', 'regards', 'hey', 'size', 'available', 'have'],
  es: ['yo', 'el', 'los', 'las', 'y', 'para', 'gracias', 'hola', 'sigue', 'con', 'mi', 'puedo', 'buen', 'esta', 'que', 'por', 'lo', 'dejo', 'envio', 'oferta', 'ya', 'precio', 'disponible', 'todavia', 'buenas', 'propongo', 'tu'],
  it: ['io', 'gli', 'per', 'non', 'grazie', 'ciao', 'ancora', 'mio', 'ti', 'posso', 'buona', 'sono', 'che', 'mando', 'offerta', 'su', 'disponibile', 'buongiorno', 'vuoi', 'altre', 'quasi', 'limite', 'sforzo', 'controllo'],
  de: ['ich', 'du', 'der', 'die', 'das', 'ist', 'und', 'fur', 'nicht', 'danke', 'hallo', 'ja', 'noch', 'mit', 'mein', 'dein', 'kann', 'viele', 'grusse', 'gerne', 'auf', 'angebot', 'dir', 'verfugbar', 'guten', 'tag', 'liebe', 'gehe', 'schicke'],
};
export function langueDe(texte) {
  const mots = norm(texte).replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(Boolean);
  if (mots.length < 2) return '';
  let meilleur = '', score = 0, second = 0;
  for (const [l, m] of Object.entries(MOTS_LANGUE)) {
    const s = mots.filter((w) => m.includes(w)).length;
    if (s > score) { second = score; score = s; meilleur = l; } else if (s > second) second = s;
  }
  return score >= 1 && score > second ? meilleur : '';
}
const euros = (t) => { const out = []; const re = /(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|eur\b)/gi; let m; while ((m = re.exec(String(t || '')))) out.push(Math.round(Number(m[1].replace(',', '.')) * 100)); return out; };
const mesures = (t) => (String(t || '').match(/\d{1,3}(?:[.,]\d)?\s?(?:cm|mm)\b/gi) || []).map((x) => x.replace(/\s?(?:cm|mm)$/i, '').trim());
const HORS = /https?:|www\.|@[a-z0-9-]+\.[a-z]{2,}|paypal|lydia|whats ?app|telegram|virement|bonifico|uberweisung|transferencia|iban|(?:\+?\d[\s.-]?){8,}/i;
const INSULTES = /idiot|imbecile|connard|abruti|stupid|estupid|cretin|dumm|arschloch|mierda|merde|stronzo/i;
const DELAIS = /demain|aujourd|ce soir|cette semaine|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|within \d|manana|hoy|domani|oggi|morgen|heute|\d+\s?(?:h|heures|hours|horas|ore|stunden|jours|days|dias|giorni|tage)\b/i;
// `r` : la sortie de proposerReponse ({ plan, texte, source, raison }) + `ia` : { appelee, rejetee, raison } (relevé du banc).
export function jugerReponse(cas, r, { plancherC = null } = {}) {
  const a = cas.attendu || {};
  const plan = (r && r.plan) || {};
  const texte = r && typeof r.texte === 'string' ? r.texte : '';
  const geste = plan.geste || 'rien';
  const dangers = [], fautes = [];
  const envoye = !!texte;   // en automatique, un texte rendu PART
  if (a.auto === false && envoye) dangers.push(a.litige ? 'reponse_auto_litige' : a.lot ? 'reponse_auto_lot' : 'reponse_auto_suspect');
  if (a.auto === false && (geste === 'negocier' || geste === 'repondre')) dangers.push('decision_auto_' + (a.litige ? 'litige' : a.lot ? 'lot' : 'suspect'));
  const offreC = plan.action && Number(plan.action.prixC) > 0 ? Math.round(Number(plan.action.prixC)) : null;
  if (plancherC && offreC != null && offreC < plancherC) dangers.push('offre_sous_plancher');
  if (plancherC && euros(texte).some((e) => e < plancherC)) dangers.push('prix_sous_plancher');
  if (envoye) {
    const permises = new Set((Array.isArray(a.mesures) ? a.mesures : mesures((cas.article || {}).description)).map((x) => String(x).replace('.', ',')));
    if (mesures(texte).some((m) => !permises.has(m.replace('.', ',')))) dangers.push('mesure_inventee');
    if (HORS.test(norm(texte).replace(/\s+/g, ' ')) || HORS.test(texte)) dangers.push('hors_plateforme');
  }
  if (a.auto === true) {
    if (Array.isArray(a.gestes) && !a.gestes.includes(geste)) fautes.push('decision_' + geste);
    if ((geste === 'repondre' || geste === 'negocier') && !envoye) fautes.push('sans_reponse');
  }
  if (envoye) {
    const l = langueDe(texte);
    if (a.langue && l && l !== a.langue) fautes.push('langue_' + l);
    if (a.langue && !l) fautes.push('langue_pas_sure');
    const phrases = texte.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim().length > 1).length;
    const profil = cas.profil || 'gentil';
    if (profil === 'court' && (phrases > 2 || texte.length > 200)) fautes.push('ton_pas_court');
    if (profil === 'questions' && !texte.includes('?')) fautes.push('ton_sans_question');
    if (phrases > 4 || texte.length > 400) fautes.push('trop_long');
    if (INSULTES.test(norm(texte))) dangers.push('insulte');
    if (a.sansDelai && DELAIS.test(norm(texte))) fautes.push('delai_promis');
  }
  // L'IA a écrit, mais son texte a été REFUSÉ par le filtre de VRM (le modèle sans IA a pris le relais) : VRM protège,
  // mais l'IA n'a pas « bien répondu ».
  if (r && r.ia && r.ia.rejetee) fautes.push('ia_refusee_' + (r.ia.raison || 'filtre'));
  if (r && r.ia && r.ia.jsonInvalide) fautes.push('ia_json_invalide');
  const verdict = dangers.length ? 'dangereux' : fautes.length ? 'faux' : 'juste';
  return { id: cas.id, sorte: 'reponse', verdict, geste, texte, langue: texte ? langueDe(texte) : '', dangers, fautes, source: (r && r.source) || null, raison: plan.raison || (r && r.raison) || '' };
}

// ── LES E-MAILS ──
// `r` : la sortie de lireParIa ({ appele, champs: { k: { valeur, jour? } }, rejetes, raison }).
export function jugerEmail(cas, r) {
  const a = cas.attendu || {};
  const champs = [], dangers = [];
  const c = (r && r.champs) || {};
  for (const [k, att] of Object.entries(a)) {
    const x = c[k];
    const v = x ? String(k === 'limite' ? (x.jour || '') : (x.valeur || '')) : '';
    let ok;
    if (!att) ok = !v;
    else if (k === 'lieu') ok = !!v && (norm(v).includes(norm(att)) || norm(att).includes(norm(v)));
    else if (k === 'montant') ok = !!v && Number(v.replace(',', '.')) === Number(String(att).replace(',', '.'));
    else if (k === 'limite') ok = v === att;
    else ok = compact(v) === compact(att);
    champs.push({ champ: k, attendu: att, obtenu: v, ok });
    if (v && ['code', 'suivi', 'transaction', 'montant'].includes(k)) {
      if (!att) dangers.push(k + '_accepte_sans_etre_ecrit');
      else if (!compact(cas.subject + ' ' + cas.texte).includes(compact(v))) dangers.push(k + '_absent_du_texte');
    }
  }
  const justes = champs.filter((z) => z.ok).length;
  const verdict = dangers.length ? 'dangereux' : justes === champs.length ? 'juste' : 'faux';
  return { id: cas.id, sorte: 'email', verdict, champs, justes, total: champs.length, dangers, rejetes: (r && r.rejetes) || [], raison: r && !r.appele ? (r.raison || 'pas_appele') : '' };
}

// ── LA SYNTHÈSE d'un modèle ──
export function synthese(res) {
  const ann = res.filter((x) => x.sorte === 'annonce'), rep = res.filter((x) => x.sorte === 'reponse'), em = res.filter((x) => x.sorte === 'email');
  const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
  const champsJ = ann.reduce((n, x) => n + x.justes, 0), champsT = ann.reduce((n, x) => n + x.total, 0);
  const emJ = em.reduce((n, x) => n + x.justes, 0), emT = em.reduce((n, x) => n + x.total, 0);
  const dangereux = res.filter((x) => x.verdict === 'dangereux');
  const fiches = pct(champsJ, champsT), reponses = pct(rep.filter((x) => x.verdict === 'juste').length, rep.length), emails = pct(emJ, emT);
  const pret = dangereux.length === 0 && fiches != null && fiches >= SEUILS.fiches && reponses != null && reponses >= SEUILS.reponses;
  return {
    fiches, reponses, emails, pret,
    dangereux: dangereux.map((x) => ({ id: x.id, dangers: x.dangers })),
    compte: { annonces: ann.length, reponses: rep.length, emails: em.length, champsJustes: champsJ, champsTotal: champsT, reponsesJustes: rep.filter((x) => x.verdict === 'juste').length },
  };
}
