// ── src/iaMemoire.js — LA MÉMOIRE DE L'IA, PAR VENDEUR (22 déc., ia-reponses-22dec) ─────────────────────────────────────────
// Julien (22 déc.) : « elle doit aussi apprendre… que l'IA devienne de plus en plus intelligente et s'adapte ». Décision : une
// mémoire PAR VENDEUR (jamais globale), rangée dans SA ligne (`main`, clé `vrm_ia_memoire`, synchronisée, cloisonnée par owner
// en base) ; aucun texte d'un vendeur ou d'un acheteur n'est partagé avec un autre.
//   · `exemples` : ses CORRECTIONS (la réponse proposée → ce qu'il a envoyé), ses réponses VALIDÉES, ses REFUS ;
//   · `regles`   : SES règles (« pas d'échange », « envoi sous 48 h »), écrites par lui ou DÉDUITES puis confirmées par lui
//                  (une règle déduite pas confirmée n'entre JAMAIS dans le prompt) ;
//   · `ton`      : le profil qu'il garde (la feuille « Répondre aux acheteurs »).
// Les meilleurs exemples (même situation, même langue, mots communs, les plus récents) entrent dans le prompt, QUELQUES-UNS,
// dans une taille bornée (`IAM_PROMPT_MAX`). Conservation bornée (`IAM_JOURS`). « Effacer » vide tout en un toucher.
// Le bloc ci-dessous est recopié tel quel dans vinted-sync-extension/background.js (node scripts/audit-ia-memoire.cjs --recopie).
import { IAM_FERMETURES_L } from './i18n/iaMemoireLangues.js';
// <ia-memoire-regle>
const IAM_CLE = 'vrm_ia_memoire';
const IAM_V = 1;
const IAM_JOURS = 180;            // RGPD : un exemple plus vieux que 180 jours est oublié (les règles restent, ce sont les siennes)
const IAM_MAX_EXEMPLES = 120;
const IAM_MAX_REGLES = 30;
const IAM_TEXTE_MAX = 300;
const IAM_PROMPT_MAX = 1400;      // la part de la mémoire dans le prompt (caractères)
const IAM_EXEMPLES_PROMPT = 3;
const IAM_SORTES = ['correction', 'validee', 'refus'];
const iamTexte = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n || IAM_TEXTE_MAX) : '');
// Le texte d'un acheteur ou du vendeur, gardé SANS ce qui identifie quelqu'un hors de la conversation (adresse, téléphone, lien).
const iamPropre = (v, n) => iamTexte(v, n).replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, '[e-mail]').replace(/https?:\/\/\S+|www\.\S+/gi, '[lien]').replace(/(?:\+?\d[\s.-]?){8,}/g, '[numéro]');
const iamId = (at, s) => { let h = 5381; const t = String(s || ''); for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return 'm' + Math.round(Number(at) || 0).toString(36) + h.toString(36); };
const iamMots = (s) => { const n = String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' '); return n.split(/\s+/).filter((w) => w.length > 2); };
function iamVide(owner) { return { v: IAM_V, owner: String(owner || ''), exemples: [], regles: [], ton: null }; }
// LA mémoire d'UN vendeur, propre : celle d'un autre owner (ou illisible) ⇒ une mémoire VIDE pour lui, jamais la sienne lue.
function iamNormalise(m, owner, maintenant) {
  const o = String(owner || '');
  if (!o) return null;
  if (!m || typeof m !== 'object' || Array.isArray(m) || String(m.owner || '') !== o) return iamVide(o);
  const t = Number(maintenant) || Date.now(), lim = t - IAM_JOURS * 864e5;
  const ex = (Array.isArray(m.exemples) ? m.exemples : []).filter((e) => e && typeof e === 'object' && IAM_SORTES.includes(e.sorte) && Number(e.at) > lim && Number(e.at) <= t + 864e5)
    .map((e) => ({ id: iamTexte(e.id, 40) || iamId(e.at, e.question), at: Number(e.at), sorte: e.sorte, type: iamTexte(e.type, 20) || 'autre', langue: iamTexte(e.langue, 5) || 'fr',
      question: iamPropre(e.question), propose: iamPropre(e.propose), final: iamPropre(e.final) }))
    .sort((a, b) => a.at - b.at).slice(-IAM_MAX_EXEMPLES);
  const rg = (Array.isArray(m.regles) ? m.regles : []).filter((r) => r && typeof r === 'object' && iamTexte(r.texte, 160))
    .map((r) => ({ id: iamTexte(r.id, 40) || iamId(r.at, r.texte), at: Number(r.at) || t, texte: iamPropre(r.texte, 160), source: r.source === 'deduite' ? 'deduite' : 'lui', confirmee: r.source === 'deduite' ? r.confirmee === true : true }))
    .slice(-IAM_MAX_REGLES);
  return { v: IAM_V, owner: o, exemples: ex, regles: rg, ton: iamTonNormalise(m.ton) };
}
// (22 déc., décision de Julien) LE TON APPRIS de SES messages déjà envoyés (jamais ceux des acheteurs) : un profil COURT et
// borné — longueur, tu/vous, formules d'ouverture et de fin (prises dans une LISTE FERMÉE de formules courantes : aucun nom,
// aucun chiffre, aucune donnée personnelle ne peut y entrer), émojis oui/non, langue. Moins de 5 messages ⇒ null (ton neutre).
// Le profil CHOISI (Gentil, Direct…) prime ; effaçable avec la mémoire ; jamais partagé (owner).
const IAM_TON_MIN = 5;
const IAM_OUVERTURES = ['bonjour', 'salut', 'hello', 'coucou', 'bonsoir', 'hey', 'hi', 'hola', 'ciao', 'buongiorno', 'hallo'];
// (train ext 14) les formules par langue : src/i18n/iaMemoireLangues.js (<ia-memoire-langues>, recopié lui aussi), mises à plat.
const IAM_FERMETURES = ['fr', 'en', 'es', 'it', 'de'].flatMap((l) => IAM_FERMETURES_L[l] || []);
const IAM_LONGUEURS = ['court', 'moyen', 'long'];
function iamTonNormalise(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  const n = Math.floor(Number(t.n)); if (!(n >= IAM_TON_MIN)) return null;
  const pris = (l, liste) => (Array.isArray(l) ? l : []).map((x) => String(x || '').toLowerCase()).filter((x) => liste.includes(x)).slice(0, 2);
  return { n: Math.min(n, 9999), longueur: IAM_LONGUEURS.includes(t.longueur) ? t.longueur : 'moyen', adresse: t.adresse === 'tu' || t.adresse === 'vous' ? t.adresse : null,
    ouvertures: pris(t.ouvertures, IAM_OUVERTURES), fermetures: pris(t.fermetures, IAM_FERMETURES), emojis: t.emojis === true,
    langue: ['fr', 'en', 'es', 'it', 'de'].includes(t.langue) ? t.langue : null, at: Number(t.at) > 0 ? Number(t.at) : null };
}
// `messages` : les textes de SES messages (l'appelant ne passe QUE les messages du vendeur).
function iamTonDe(messages, maintenant) {
  const l = (Array.isArray(messages) ? messages : []).map((x) => String(x || '').trim()).filter((x) => x.length >= 2).slice(-300);
  if (l.length < IAM_TON_MIN) return null;
  const norm = (x) => ' ' + x.toLowerCase().normalize('NFC').replace(/[!?.,;:()"«»]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const compte = (liste, ou) => { const c = {}; for (const x of l) { const n = norm(x); const debut = n.slice(0, 24), fin = n.slice(-28); for (const f of liste) if ((ou === 'debut' ? debut : fin).includes(' ' + f + ' ')) c[f] = (c[f] || 0) + 1; } return Object.keys(c).filter((k) => c[k] >= 2).sort((a, b) => c[b] - c[a]).slice(0, 2); };
  let tu = 0, vous = 0, emo = 0, total = 0;
  for (const x of l) { const n = norm(x); if (/ (tu|te|t'|toi|ton|ta|tes) /.test(n)) tu++; if (/ (vous|votre|vos) /.test(n)) vous++; if (/\p{Extended_Pictographic}/u.test(x)) emo++; total += x.length; }
  const moy = total / l.length;
  return iamTonNormalise({ n: l.length, longueur: moy < 60 ? 'court' : moy < 160 ? 'moyen' : 'long', adresse: tu > vous * 1.5 ? 'tu' : vous > tu * 1.5 ? 'vous' : null,
    ouvertures: compte(IAM_OUVERTURES, 'debut'), fermetures: compte(IAM_FERMETURES, 'fin'), emojis: emo / l.length >= 0.25, langue: null, at: Number(maintenant) || Date.now() });
}
function iamTon(m, messages, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return null;
  return Object.assign({}, M, { ton: iamTonDe(messages, maintenant) });
}
function iamTonPhrase(ton) {
  const t = iamTonNormalise(ton); if (!t) return '';
  // (train ext 14) consigne du modèle en anglais, comme les autres (train ext 12) ; les formules citées restent les SIENNES.
  const p = [(t.longueur === 'court' ? 'short' : t.longueur === 'long' ? 'detailed' : 'medium-length') + ' messages'];
  if (t.adresse) p.push(t.adresse === 'tu' ? 'informal address' : 'formal address');
  if (t.ouvertures.length) p.push('often starts with « ' + t.ouvertures.join(' » or « ') + ' »');
  if (t.fermetures.length) p.push('often ends with « ' + t.fermetures.join(' » or « ') + ' »');
  p.push(t.emojis ? 'uses emojis' : 'no emojis');
  return p.join(', ');
}
// APPRENDRE d'un geste : la réponse proposée et ce qu'il en a fait (envoyée telle quelle, corrigée, refusée).
function iamApprendre(m, g, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return null;
  const x = g && typeof g === 'object' ? g : {};
  const propose = iamPropre(x.propose), final = x.refus === true ? '' : iamPropre(x.final);
  const question = iamPropre(x.question);
  if (!question || (!propose && !final)) return M;
  const n = (s) => iamMots(s).join(' ');
  const sorte = x.refus === true || !final ? 'refus' : propose && n(propose) === n(final) ? 'validee' : 'correction';
  const at = Number(maintenant) || Date.now();
  const e = { id: iamId(at, question + final), at, sorte, type: iamTexte(x.type, 20) || 'autre', langue: iamTexte(x.langue, 5) || 'fr', question, propose, final };
  return iamNormalise(Object.assign({}, M, { exemples: M.exemples.concat([e]) }), owner, maintenant);
}
// SES règles : ajoutée par lui (confirmée), déduite (à confirmer), confirmée, oubliée.
function iamRegle(m, r, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return null;
  const texte = iamPropre(r && r.texte, 160);
  if (!texte) return M;
  if (M.regles.some((y) => iamMots(y.texte).join(' ') === iamMots(texte).join(' '))) return M;
  const at = Number(maintenant) || Date.now();
  return iamNormalise(Object.assign({}, M, { regles: M.regles.concat([{ id: iamId(at, texte), at, texte, source: r && r.source === 'deduite' ? 'deduite' : 'lui', confirmee: !(r && r.source === 'deduite') }]) }), owner, maintenant);
}
function iamConfirmer(m, id, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return null;
  return Object.assign({}, M, { regles: M.regles.map((r) => (r.id === id ? Object.assign({}, r, { confirmee: true }) : r)) });
}
function iamOublier(m, id, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return null;
  return Object.assign({}, M, { exemples: M.exemples.filter((e) => e.id !== id), regles: M.regles.filter((r) => r.id !== id) });
}
function iamEffacer(owner) { return owner ? iamVide(owner) : null; }
// Les règles que VRM DÉDUIT de ses réponses (proposées, jamais appliquées sans SON « Oui ») : un motif écrit au moins 2 fois.
// (train ext 12) La règle proposée est un texte d'ÉCRAN : une clé de traduction (`cle`, + `vars`), rendue par `texteDe`
// (l'app passe tr()) — le texte rendu est ce que le vendeur confirme et ce qui entre ensuite dans le prompt.
const IAM_MOTIFS = [
  { re: /pas d.?[ée]change|no exchange|sin cambios|niente scambi|kein tausch/i, cle: 'rac.mem.d.echange' },
  { re: /(?:envoi|exp[ée]di)\w*\s+(?:sous|en|dans les)\s+(24|48|72)\s?h/i, cle: 'rac.mem.d.envoi', vars: (mm) => ({ h: mm[1] }) },
  { re: /pas (?:de )?(?:remise )?en main propre|no (?:hand delivery|meet ?up)/i, cle: 'rac.mem.d.mainPropre' },
  { re: /prix (?:est )?ferme|pas de n[ée]go|firm price|precio fijo|prezzo fisso|festpreis/i, cle: 'rac.mem.d.prixFerme' },
  { re: /pas de (?:r[ée]servation|r[ée]serve)|no (?:hold|reserv)/i, cle: 'rac.mem.d.reservation' },
];
function iamDeduire(m, owner, maintenant, texteDe) {
  const rendre = typeof texteDe === 'function' ? texteDe : (cle, v) => cle + (v && v.h ? ':' + v.h : '');
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return [];
  const compte = new Map();
  for (const e of M.exemples) {
    if (!e.final) continue;
    for (const mo of IAM_MOTIFS) { const mm = mo.re.exec(e.final); if (!mm) continue; const t = String(rendre(mo.cle, mo.vars ? mo.vars(mm) : undefined) || ''); if (t) compte.set(t, (compte.get(t) || 0) + 1); }
  }
  const deja = new Set(M.regles.map((r) => iamMots(r.texte).join(' ')));
  return [...compte.entries()].filter(([t, n]) => n >= 2 && !deja.has(iamMots(t).join(' '))).map(([t]) => t);
}
// Les MEILLEURS exemples pour CETTE situation : même type (+3), même langue (+1), mots communs, les plus récents ; les corrections
// d'abord (ce qu'il a changé apprend plus que ce qu'il a gardé). Jamais un refus comme modèle.
function iamExemples(m, situation, owner, maintenant, n) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return [];
  const s = situation && typeof situation === 'object' ? situation : {};
  const q = new Set(iamMots(s.question));
  const t = Number(maintenant) || Date.now();
  return M.exemples.filter((e) => e.sorte !== 'refus' && e.final)
    .map((e) => { const com = iamMots(e.question).filter((w) => q.has(w)).length; const age = (t - e.at) / 864e5;
      return { e, sc: (e.type === s.type ? 3 : 0) + (e.langue === s.langue ? 1 : 0) + Math.min(3, com) + (e.sorte === 'correction' ? 1 : 0) - Math.min(2, age / 60) }; })
    .filter((x) => x.sc >= 2)
    .sort((a, b) => b.sc - a.sc || b.e.at - a.e.at).slice(0, Math.max(0, Math.min(IAM_EXEMPLES_PROMPT, n == null ? IAM_EXEMPLES_PROMPT : n))).map((x) => x.e);
}
// LA PART DE LA MÉMOIRE DANS LE PROMPT : ses règles CONFIRMÉES, puis ses meilleurs exemples — bornée à IAM_PROMPT_MAX caractères.
function iamPrompt(m, situation, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  if (!M) return '';
  const out = [];
  const rg = M.regles.filter((r) => r.confirmee).map((r) => '- ' + r.texte);
  if (rg.length) out.push('Seller rules (follow them):\n' + rg.join('\n'));
  const tp = iamTonPhrase(M.ton);
  if (tp) out.push('Seller’s usual tone (the chosen profile wins if they conflict): ' + tp + '.');
  const ex = iamExemples(M, situation, owner, maintenant);
  if (ex.length) out.push('How the seller replies (real examples: copy the tone, reuse NO number from them):\n'
    + ex.map((e) => 'Buyer: ' + e.question.slice(0, 140) + '\nSeller: ' + e.final.slice(0, 200)).join('\n'));
  let txt = out.join('\n');
  if (txt.length > IAM_PROMPT_MAX) txt = txt.slice(0, IAM_PROMPT_MAX - 1) + '…';
  return txt;
}
// (revue du 22 déc.) SES règles CONFIRMÉES (textes) : des faits pour le filtre de sortie (« Envoi sous 48 h. » ⇒ 48 et le délai
// permis). La mémoire d'un autre owner se lit vide (iamNormalise) : jamais ses règles.
function iamReglesConfirmees(m, owner, maintenant) {
  const M = iamNormalise(m, owner, maintenant);
  return M ? M.regles.filter((r) => r.confirmee).map((r) => r.texte) : [];
}
// </ia-memoire-regle>

export { iamTon, iamTonDe, iamTonPhrase, iamTonNormalise, IAM_TON_MIN, IAM_CLE, IAM_V, IAM_JOURS, IAM_MAX_EXEMPLES, IAM_MAX_REGLES, IAM_PROMPT_MAX, IAM_EXEMPLES_PROMPT, iamVide, iamNormalise, iamApprendre, iamRegle, iamConfirmer, iamOublier, iamEffacer, iamDeduire, iamExemples, iamPrompt, iamReglesConfirmees };
// Pour l’IA en ligne (src/iaEnLigne.js) et l’annonce complète : LA mémoire d'un vendeur, propre, ou null (pas d'owner).
export function memoireVendeur(m, owner, maintenant = Date.now()) { return iamNormalise(m, owner, maintenant); }
