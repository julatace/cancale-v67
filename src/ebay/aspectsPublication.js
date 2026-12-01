// ════════════════════════════════════════════════════════════════════════════
// LES CARACTÉRISTIQUES D'UNE CATÉGORIE eBAY, RANGÉES ET VÉRIFIÉES AVANT L'ENVOI
// (30 nov., lot `ebay-publication-complete` — Julien : « la publication avec toutes
// les catégories, avec absolument tout, je veux vraiment que ce soit eBay dans VRM »).
//
// Pur : aucune lecture, aucun appel. La forme d'un attribut est celle de
// `lireAspects` (api/_lib/ebay-parametres.js) : { nom, requis, recommande, multi,
// mode: 'SELECTION_ONLY' | 'FREE_TEXT', longueurMax, valeurs, complete }.
// Un attribut d'un ancien brouillon (sans `recommande` ni `complete`) reste lisible :
// ce qui n'est pas dit n'est jamais supposé (pas de « hors liste » sans liste entière).
//
// • `groupesAspects` : obligatoires, conseillées (eBay les dit « RECOMMENDED »),
//   le reste — l'ordre d'eBay gardé dans chaque groupe.
// • `validerAspects` : ce qui ferait refuser l'annonce, AVANT d'appeler eBay :
//   obligatoire vide, valeur hors de la liste FERMÉE d'eBay (liste entière seulement),
//   valeur trop longue, plusieurs valeurs là où eBay n'en prend qu'une. Rien n'est
//   corrigé en silence : la phrase nomme la caractéristique et le geste.
// ════════════════════════════════════════════════════════════════════════════

const liste = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).map((x) => (x == null ? '' : String(x).trim())).filter(Boolean);
const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function groupesAspects(attributs) {
  const a = (Array.isArray(attributs) ? attributs : []).filter((x) => x && x.nom);
  return {
    requis: a.filter((x) => x.requis === true),
    recommandes: a.filter((x) => x.requis !== true && x.recommande === true),
    autres: a.filter((x) => x.requis !== true && x.recommande !== true),
  };
}

// Rend [{ nom, cle, valeur?, max?, proche? }] — `cle` : 'manque' · 'horsListe' · 'tropLong' · 'uneSeule'.
// `proche` : la valeur d'eBay qui ne diffère que par les accents ou la casse (proposée, jamais posée seule).
export function validerAspects(attributs, valeurs) {
  const out = [];
  const val = valeurs && typeof valeurs === 'object' ? valeurs : {};
  for (const a of Array.isArray(attributs) ? attributs : []) {
    if (!a || !a.nom) continue;
    const vs = liste(val[a.nom]);
    if (!vs.length) { if (a.requis === true) out.push({ nom: a.nom, cle: 'manque' }); continue; }
    if (a.multi !== true && vs.length > 1) { out.push({ nom: a.nom, cle: 'uneSeule' }); continue; }
    const max = Number(a.longueurMax) > 0 ? Number(a.longueurMax) : 65;   // 65 : la borne d'eBay pour toute valeur
    const long = vs.find((v) => v.length > max);
    if (long) { out.push({ nom: a.nom, cle: 'tropLong', valeur: long, max }); continue; }
    const fermee = a.mode === 'SELECTION_ONLY' && a.complete === true && Array.isArray(a.valeurs) && a.valeurs.length > 0;
    if (fermee) {
      const ok = new Set(a.valeurs.map(String));
      const hors = vs.find((v) => !ok.has(v));
      if (hors) {
        const proche = a.valeurs.find((x) => sansAccent(x) === sansAccent(hors)) || null;
        out.push({ nom: a.nom, cle: 'horsListe', valeur: hors, ...(proche ? { proche } : {}) });
      }
    }
  }
  return out;
}

// La clé de traduction et ses variables pour UN problème (src/i18n/langues/*/ebayPublication.js).
export function phraseAspect(p) {
  if (!p) return null;
  const vars = { nom: p.nom, valeur: p.valeur || '', max: p.max != null ? String(p.max) : '', proche: p.proche || '' };
  const cle = p.cle === 'horsListe' && p.proche ? 'ebpub.asp.horsListeProche' : `ebpub.asp.${p.cle}`;
  return { cle, vars };
}
