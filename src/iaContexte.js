// ── src/iaContexte.js — LE CONTEXTE DE L'IA : LES FAITS CONNUS, CHACUN AVEC SA SOURCE (22 déc., ia-reponses-22dec) ──────────
// Julien (22 déc.) : « se servir des données qu'elle trouve dans l'extension… répondre aux bonnes questions, faire les bons
// choix ». Avant chaque réponse, VRM rassemble ce qu'il SAIT (jamais ce qu'il suppose) :
//   annonce (titre, description complète, mesures écrites, taille, marque, état, matière, couleurs, photos, prix) · commande ou
//   offre en cours (payée ou non, statut, date limite d'envoi) · le fil COMPLET · les autres articles du vendeur · ses habitudes
//   d'envoi LUES dans ses ventes · le savoir commun (règles écrites ici, sans aucune donnée personnelle).
// L'IA ne répond QU'À PARTIR de ces faits. Une question sur un sujet qu'aucun fait ne couvre (`iacManques`) ⇒ rien d'inventé :
// en automatique, « je vérifie » et la conversation passe au vendeur, avec le sujet nommé.
// ⚠️ Le PLANCHER et le prix mini sont des faits PRIVÉS : ils servent à la règle, ils n'entrent JAMAIS dans le texte de l'IA.
// Le même bloc vit dans vinted-sync-extension/background.js (node scripts/audit-ia-memoire.cjs --recopie) : même règle des deux côtés.
// <ia-contexte-regle>
const IAC_PROMPT_MAX = 4000;      // le contexte entier (faits + fil + mémoire + savoir), en caractères
const IAC_FIL_MAX = 20;           // messages du fil gardés (les plus récents)
const IAC_AUTRES_MAX = 8;
const IAC_SOURCES = ['annonce', 'commande', 'offre', 'conversation', 'dressing', 'ventes', 'memoire', 'savoir'];
// LE SAVOIR COMMUN : écrit et maintenu dans le dépôt, AUCUNE donnée d'un vendeur ou d'un acheteur.
// (22 déc., train ext 12) En anglais, comme toutes les consignes à l'IA de Chrome (src/reponseAcheteur.js) ; elle répond dans la
// langue de l'acheteur.
const IAC_SAVOIR = [
  'Everything happens on Vinted: payment, shipping, messages. Never a payment, link or contact outside Vinted.',
  'A discount is made through a Vinted offer, never only in writing.',
  'Never promise a shipping time, a date or a condition that is written neither in the facts nor in the seller’s confirmed rules.',
  'Negotiate in steps: one concession at a time, never straight to the minimum, never below the minimum.',
  'A reminder stays short and friendly; only one per offer.',
  'A question the facts do not answer: say you will check, invent nothing.',
];
const iacS = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, n) : '');
function iacFait(cle, valeur, source, prive) {
  const v = Array.isArray(valeur) ? valeur.map((x) => iacS(x, 80)).filter(Boolean).join(', ') : iacS(valeur, cle === 'description' ? 1500 : 200);
  if (!v || !IAC_SOURCES.includes(source)) return null;
  return prive ? { cle, valeur: v, source, prive: true } : { cle, valeur: v, source };
}
// Les mesures ÉCRITES dans la description (jamais calculées depuis la taille).
function iacMesures(description) {
  const d = String(description || '');
  return (d.match(/\d{1,3}(?:[.,]\d)?\s?(?:cm|mm)\b[^.;\n]{0,40}|(?:longueur|largeur|hauteur|semelle|tour de|aisselle|epaules|épaules|length|width|height|insole|pit to pit|largo|ancho|alto|lunghezza|larghezza|altezza|lange|breite|hohe|höhe)[^.;\n]{0,40}\d{1,3}(?:[.,]\d)?\s?(?:cm|mm)/gi) || []).map((z) => z.trim()).slice(0, 8);
}
const IAC_COULEURS = ['noir', 'blanc', 'gris', 'bleu', 'rouge', 'vert', 'jaune', 'rose', 'beige', 'marron', 'kaki', 'bordeaux', 'creme', 'crème', 'marine'];
const IAC_MATIERES = ['cuir', 'daim', 'nubuck', 'coton', 'laine', 'polyester', 'nylon', 'lin', 'soie', 'synthetique', 'synthétique', 'mesh', 'toile', 'cachemire', 'denim', 'velours', 'suede', 'leather', 'cotton', 'wool'];
// (27 déc.) « Doublure en soie », « semelle cuir » : la matière d'une PARTIE n'est pas celle de l'article (une réponse disait « en soie noire »).
const iacSansParties = (t) => String(t || '').replace(/(?:doublures?|doubl[ée]e?s?|lining|lined|forros?|fodera|foderat[oa]|futter|gefüttert|semelles?|soles?|suelas?|suola|sohle|col|collar|cuello|colletto|kragen|détails?|details?|empiècements?|finitions?|ceinture|boutons?)\b[^.;,\n–—|-]{0,30}/gi, ' ');
const iacMotsDe = (texte, liste) => { const n = ' ' + String(texte || '').toLowerCase().replace(/[^a-zàâçéèêëîïôûùüÿœ]+/g, ' ') + ' '; return liste.filter((w) => n.includes(' ' + w + ' ')); };
// LE CONTEXTE : { faits: [{ cle, valeur, source, prive? }], connus: { cle: true }, fil: [lignes], texte }
//  e : { annonce { titre, description, marque, taille, etat, matiere, couleurs, photos, prix (€) }, plancherC, prixMiniC,
//        commande { payee (true/false/null), statut, limiteEnvoi }, offre { prixC, etat }, messages [{ deMoi, texte }], pseudo,
//        autres [{ titre, taille, prix }], envois { delaiMoyenJ, transporteurs: [] }, memoire (texte de iamPrompt) }
function construireContexte(e) {
  const x = e && typeof e === 'object' ? e : {};
  const a = x.annonce && typeof x.annonce === 'object' ? x.annonce : {};
  const F = [];
  const pose = (f) => { if (f) F.push(f); };
  pose(iacFait('titre', a.titre, 'annonce')); pose(iacFait('marque', a.marque, 'annonce')); pose(iacFait('taille', a.taille, 'annonce'));
  pose(iacFait('etat', a.etat, 'annonce')); pose(iacFait('description', a.description, 'annonce'));
  const mes = iacMesures(a.description); if (mes.length) pose(iacFait('mesures', mes, 'annonce'));
  const mat = a.matiere ? [a.matiere] : iacMotsDe(iacSansParties(a.description) + ' ' + iacSansParties(a.titre), IAC_MATIERES); if (mat.length) pose(iacFait('matiere', mat, 'annonce'));
  // (29 déc., revue messages n° 9) Les couleurs : SEULEMENT le champ lu de l'annonce. Un mot de la description (« boîte rouge, lacets
  //    blancs ») n'est jamais un fait sûr donné à l'IA ; sans champ lu, le sujet reste manquant (« je vérifie »).
  const coul = Array.isArray(a.couleurs) && a.couleurs.length ? a.couleurs : a.couleurs ? [a.couleurs] : []; if (coul.length) pose(iacFait('couleurs', coul, 'annonce'));
  if (Number(a.photos) > 0) pose(iacFait('photos', Math.round(Number(a.photos)) + ' photo(s) on the listing', 'annonce'));
  if (Number(a.prix) > 0) pose(iacFait('prix', (Math.round(Number(a.prix) * 100) / 100) + ' €', 'annonce'));
  if (Number(x.plancherC) > 0) pose(iacFait('plancher', Math.round(Number(x.plancherC)) / 100 + ' €', 'annonce', true));
  if (Number(x.prixMiniC) > 0) pose(iacFait('prix_mini', Math.round(Number(x.prixMiniC)) / 100 + ' €', 'annonce', true));
  const c = x.commande && typeof x.commande === 'object' ? x.commande : null;
  if (c) {
    if (c.payee === true || c.payee === false) pose(iacFait('paiement', c.payee ? 'paid' : 'not paid yet', 'commande'));
    pose(iacFait('statut_commande', c.statut, 'commande'));
    if (c.limiteEnvoi) pose(iacFait('limite_envoi', c.limiteEnvoi, 'commande', true));   // pour la règle ; jamais promise à l'acheteur
  }
  const o = x.offre && typeof x.offre === 'object' ? x.offre : null;
  if (o && Number(o.prixC) > 0) pose(iacFait('offre_en_cours', Math.round(Number(o.prixC)) / 100 + ' € (' + (iacS(o.etat, 30) || 'pending') + ')', 'offre'));
  const autres = (Array.isArray(x.autres) ? x.autres : []).filter((y) => y && iacS(y.titre, 80)).slice(0, IAC_AUTRES_MAX)
    .map((y) => [iacS(y.titre, 60), iacS(y.taille, 12), Number(y.prix) > 0 ? Math.round(Number(y.prix)) + ' €' : ''].filter(Boolean).join(' · '));
  if (autres.length) pose(iacFait('autres_articles', autres, 'dressing'));
  const env = x.envois && typeof x.envois === 'object' ? x.envois : null;
  if (env && Array.isArray(env.transporteurs) && env.transporteurs.length) pose(iacFait('transporteurs', env.transporteurs, 'ventes'));
  if (env && Number(env.delaiMoyenJ) > 0) pose(iacFait('envoi_habituel', 'on average ' + (Math.round(Number(env.delaiMoyenJ) * 10) / 10) + ' days after the sale (read from past sales, never a promise)', 'ventes', true));
  const fil = (Array.isArray(x.messages) ? x.messages : []).filter((m) => m && iacS(m.texte, 600)).slice(-IAC_FIL_MAX)
    .map((m) => (m.deMoi ? 'Seller: ' : 'Buyer: ') + iacS(m.texte, 400));
  const connus = {}; for (const f of F) connus[f.cle] = true;
  const pub = F.filter((f) => !f.prive);
  const mem = iacS(x.memoire, 1400) ? String(x.memoire).slice(0, 1400) : '';
  // Bornage : faits publics, puis savoir, puis mémoire, puis le fil (le plus récent d'abord) — jamais plus de IAC_PROMPT_MAX.
  const parts = ['Certain facts (use NOTHING else):\n' + pub.map((f) => '- ' + f.cle + ' [' + f.source + ']: ' + f.valeur).join('\n'), 'Rules:\n' + IAC_SAVOIR.map((s) => '- ' + s).join('\n')];
  if (mem) parts.push(mem);
  let texte = parts.join('\n');
  if (texte.length > IAC_PROMPT_MAX - 200) texte = texte.slice(0, IAC_PROMPT_MAX - 201) + '…';
  const garde = [];
  let reste = IAC_PROMPT_MAX - texte.length - 20;
  for (let i = fil.length - 1; i >= 0 && reste > 0; i--) { if (fil[i].length + 1 > reste) break; garde.unshift(fil[i]); reste -= fil[i].length + 1; }
  if (garde.length) texte += '\nConversation:\n' + garde.join('\n');
  return { faits: F, connus, fil: garde, texte: texte.slice(0, IAC_PROMPT_MAX) };
}
// LES SUJETS DEMANDÉS QU'AUCUN FAIT NE COUVRE (rien d'inventé) : [{ sujet }]. Sujets reconnus : mesures, matiere, couleurs,
// taille, etat, photos (en plus), paiement, envoi (délai).
const IAC_SUJETS = [
  { sujet: 'mesures', mots: ['dimension', 'dimensions', 'mesure', 'mesures', 'cm', 'longueur', 'largeur', 'hauteur', 'semelle', 'measure', 'measurements', 'length', 'width', 'medidas', 'misure', 'masse', 'lange'], faits: ['mesures'] },
  { sujet: 'matiere', mots: ['matiere', 'matière', 'tissu', 'cuir', 'composition', 'material', 'fabric', 'leather', 'material', 'materiale', 'stoff'], faits: ['matiere'] },
  { sujet: 'couleurs', mots: ['couleur', 'coloris', 'teinte', 'color', 'colour', 'colore', 'farbe'], faits: ['couleurs'] },
  { sujet: 'taille', mots: ['taille', 'pointure', 'size', 'talla', 'taglia', 'grosse', 'größe'], faits: ['taille'] },
  { sujet: 'etat', mots: ['etat', 'état', 'usure', 'defaut', 'défaut', 'tache', 'condition', 'estado', 'condizioni', 'zustand'], faits: ['etat'] },
  { sujet: 'photos', mots: ['photo', 'photos', 'picture', 'pictures', 'foto', 'fotos', 'bild'], faits: [] },
];
function iacManques(question, contexte) {
  const q = ' ' + String(question || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ';
  const K = contexte && contexte.connus ? contexte.connus : {};
  const out = [];
  for (const s of IAC_SUJETS) {
    const demande = s.mots.some((w) => q.includes(' ' + w.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' '));
    if (!demande) continue;
    if (s.faits.length && s.faits.some((f) => K[f])) continue;
    out.push({ sujet: s.sujet });
  }
  return out;
}
// </ia-contexte-regle>

export { IAC_PROMPT_MAX, IAC_FIL_MAX, IAC_SAVOIR, IAC_SOURCES, iacFait, iacMesures, construireContexte, iacManques };
