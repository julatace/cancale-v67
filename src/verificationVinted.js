// ═══════════════════════════════════════════════════════════════════════════
// « EN VÉRIFICATION PAR VINTED » — UNE RÈGLE, APP ET EXTENSION (23 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « Tu as mis masqué, donc c'est masqué, mais il faut également que tu mettes vérification si un
// article est en vérification sur Vinted. Ce n'est pas la même chose que masqué. » — et : « masqué, c'est souvent nous
// qui masquons, donc on peut démasquer ; en vérification, on ne peut pas démasquer. »
//
// MESURÉ (23 déc., vraie base, lecture seule, scalaires) : 1 319 annonces dans 22 dressings captés. Champs d'état
// présents : `is_draft` (true 18 · false 1 301), `is_hidden` (true 14 · false 1 305), `is_closed` (true 891),
// `item_closing_action` ('sold' 891 · null 428), `is_reserved` (true 1), `promoted` (false 1 319), `can_push_up`.
// `status` est l'ÉTAT DE L'ARTICLE (« Très bon état »…), pas celui de l'annonce. Sur les 2 annonces NON allégées :
// `is_processing` (false ×2), `item_alert_type` (null ×2), `can_edit` (true 1 · false 1). Aucune annonce réellement
// « en vérification » n'a jamais été captée : la VALEUR positive n'est pas mesurée. La règle ne lit donc que ces deux
// champs, sous ces noms exacts : `is_processing === true`, ou une alerte posée sur l'annonce (`item_alert_type`, ou
// `item_alert.item_alert_type`, texte non vide). Jamais déduit d'une absence ni de `is_hidden` (masquée ≠ vérifiée).
//
// Trois états (« pas su » ne vaut pas « oui ») : true (lu : Vinted la vérifie) · false (lu : non) · null (aucun champ lu,
// par ex. un dressing rangé par une extension d'avant la 5.748 qui jetait ces champs).
//
// Le bloc entre les balises est RECOPIÉ, texte pour texte, dans l'extension (background.js) et dans la copie serveur
// de la règle « en ligne » (api/_lib/enligne-regle.js) : `node scripts/audit-en-verification.cjs --recopie`.
// ═══════════════════════════════════════════════════════════════════════════

// <verification-regle>
// Une annonce que Vinted VÉRIFIE avant de la montrer : ni « en ligne » (aucun acheteur ne la voit), ni « masquée » (on ne
// la démasque pas : elle apparaîtra seule si elle est acceptée). Elle reste une annonce PRÉSENTE (l'article est chez lui).
function texteAlerteVerif(v) { return typeof v === 'string' && v.trim() !== '' && !/^(null|false|none)$/i.test(v.trim()) ? v.trim().slice(0, 40) : ''; }
function alerteVerifLue(it) {
  if (!it || typeof it !== 'object') return '';
  const al = it.item_alert && typeof it.item_alert === 'object' ? it.item_alert : null;
  return texteAlerteVerif(it.item_alert_type) || (al ? texteAlerteVerif(al.item_alert_type) || texteAlerteVerif(al.type) : '');
}
function enVerificationLue(it) {
  if (!it || typeof it !== 'object') return null;
  if (it.is_processing === true || alerteVerifLue(it)) return true;
  if (it.is_processing === false || Object.prototype.hasOwnProperty.call(it, 'item_alert_type')) return false;
  return null;
}
// L'état d'UNE annonce lue : 'fermee' · 'brouillon' · 'verification' · 'masquee' · 'enligne' · null (pas une annonce).
// Un brouillon n'est jamais montré : « en vérification » ne le concerne pas.
function etatAnnonceLue(it) {
  if (!it || typeof it !== 'object' || it.id == null) return null;
  if (it.is_closed === true) return 'fermee';
  if (it.is_draft === true) return 'brouillon';
  if (enVerificationLue(it) === true) return 'verification';
  if (it.is_hidden === true) return 'masquee';
  return 'enligne';
}
// « Démasquer » (Afficher) ne se propose et ne part QUE sur une annonce masquée qui n'est pas en vérification.
function demasquableLue(it) { return etatAnnonceLue(it) === 'masquee'; }
// </verification-regle>

export { texteAlerteVerif, alerteVerifLue, enVerificationLue, etatAnnonceLue, demasquableLue };
