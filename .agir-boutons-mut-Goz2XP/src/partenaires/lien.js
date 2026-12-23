// ═══════════════════════════════════════════════════════════════════════════
// LE LIEN D'UN PARTENAIRE (15 nov.) — `https://vrm.center/p/LEO` (vercel.json →
// `/?partenaire=LEO`). Même chemin que le lien de parrainage : le code est GARDÉ
// sur l'appareil jusqu'à ce qu'un compte connecté le présente au serveur, UNE
// fois ; le serveur décide tout (api/_lib/partenaires.js `rattacherPartenaire`).
// Un refus définitif l'efface ; « pas su » (5xx, pas de session) le garde.
// (`?code=` est pris par le retour d'une connexion Google : jamais utilisé ici.)
// ═══════════════════════════════════════════════════════════════════════════
export const CLE_PARTENAIRE = 'vrm_partenaire_code';
export const CODE_PARTENAIRE_RE = /^[A-Z0-9]{3,16}$/;
export const canon = (c) => { const t = String(c == null ? '' : c).trim().toUpperCase(); return CODE_PARTENAIRE_RE.test(t) ? t : ''; };

export function codePartenaireDe(search) {
  try { return canon(new URLSearchParams(search || '').get('partenaire')); } catch (_) { return ''; }
}
// `/p/LEO` ouvert sans la redirection (copie d'adresse, aperçu local).
export function codePartenaireDuChemin(chemin) {
  const m = /^\/p\/([A-Za-z0-9]{3,16})\/?$/.exec(String(chemin || ''));
  return m ? canon(m[1]) : '';
}
export function codePartenaireGarde(stock) {
  try { return canon(stock && stock.getItem(CLE_PARTENAIRE)); } catch (_) { return ''; }
}
export function garderCodePartenaire(stock, search, chemin) {
  const c = codePartenaireDe(search) || codePartenaireDuChemin(chemin);
  if (c) { try { stock.setItem(CLE_PARTENAIRE, c); } catch (_) {} }
  return c;
}

// (16 nov., lot vitesse-lectures) Présenter le code au serveur : src/partenaires/presenter.js (l'app seule ;
// ce fichier-ci est lu dès le démarrage par la page d'accueil, il reste minuscule).

// (1er déc., lot partenaires-2) LE CLIC : l'arrivée par le lien d'un partenaire est comptée UNE fois par
// appareil et par jour (rien d'autre n'est envoyé : ni adresse, ni appareil, ni compte). Rend `true` si ce
// clic est à envoyer (et le note), `false` sinon. Les clics ne rapportent rien au partenaire (seul un client
// payant rapporte) : les gonfler ne paie personne.
export const CLE_CLIC_PARTENAIRE = 'vrm_partenaire_clic';
export function clicAEnvoyer(stock, code, jour) {
  const c = canon(code);
  if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(String(jour || ''))) return false;
  const marque = c + '|' + jour;
  try { if (stock.getItem(CLE_CLIC_PARTENAIRE) === marque) return false; stock.setItem(CLE_CLIC_PARTENAIRE, marque); } catch (_) { return false; }
  return true;
}
export function envoyerClicPartenaire(stock, search, chemin, maintenant = Date.now(), envoyer = (corps) => fetch('/api/compte?mode=partenaire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), keepalive: true, credentials: 'omit' })) {
  const c = codePartenaireDe(search) || codePartenaireDuChemin(chemin);   // l'ARRIVÉE par le lien, pas un code gardé
  if (!c) return false;
  let jour = '';
  try { jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(maintenant)); } catch (_) { return false; }
  if (!clicAEnvoyer(stock, c, jour)) return false;
  try { Promise.resolve(envoyer({ action: 'clic', code: c })).catch(() => {}); } catch (_) {}
  return true;
}
