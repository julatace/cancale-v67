// ── (28 déc. 2026, lot tampon) LES N° QUI DEMANDENT AVANT D'ÊTRE TAMPONNÉS — UNE règle pour l'app ET l'extension ─────────
// Julien : « l'extension, il n'y a pas de tamponnage de bordereau […] Dans l'application, il y a ». L'app demandait avant de
// tamponner un N° douteux (`confirmerNumerosAVerifier`, App.jsx) ; la règle vivait dans la fonction, mêlée à la question.
// Elle est ICI, pure, et l'app comme l'extension (empaquetée par scripts/recopier-gardes-extension.cjs) l'appellent :
//   · DEUX articles sous le même N° (fiches `vinted_annonce_numeros`), une annonce REPUBLIÉE et sa reprise (`recreeDe`, de
//     proche en proche) comptant pour UN article ;
//   · un N° « à vérifier sur son carton » (`aVerifier` : la règle `ficheAVerifier` de l'app, donnée par l'appelant — la
//     fenêtre de la panne du 11-18 octobre), la fiche remplacée par sa republication n'étant pas redite.
// Rend { doubles: [{ cle, fiches }], doute: [[id, fiche]] } ; rien à demander ⇒ deux listes vides.
// Pur : aucune lecture, aucun texte (scripts/audit-tampon-extension.cjs l'EXÉCUTE).
export function numerosDouteux({ fiches = {}, numeros = [], cleNum, aVerifier = () => false } = {}) {
  const F = fiches && typeof fiches === 'object' ? fiches : {};
  const cles = new Set((numeros || []).filter(Boolean).map((n) => cleNum(n)).filter(Boolean));
  if (!cles.size) return { doubles: [], doute: [] };
  const parCle = {};
  for (const [id, f] of Object.entries(F)) { const k = f && cleNum(f.numero); if (k && cles.has(k)) (parCle[k] = parCle[k] || []).push({ id: String(id), f }); }
  const pairesDe = (liste) => {
    const chef = new Map(liste.map((x) => [x.id, x.id]));
    const trouve = (a) => { while (chef.get(a) !== a) a = chef.get(a); return a; };
    for (const x of liste) {
      const de = x.f && x.f.recreeDe != null ? String(x.f.recreeDe) : '';
      if (de && chef.has(de)) chef.set(trouve(x.id), trouve(de));
    }
    const groupes = new Map();
    for (const x of liste) { const r = trouve(x.id); if (!groupes.has(r)) groupes.set(r, x.f); }
    return [...groupes.values()];
  };
  const doubles = [];
  for (const k of Object.keys(parCle)) { const p = pairesDe(parCle[k]); if (p.length > 1) doubles.push({ cle: k, fiches: p }); }
  const remplacees = new Set();
  for (const f of Object.values(F)) { if (f && f.recreeDe != null && cles.has(cleNum(f.numero))) { const a = F[String(f.recreeDe)]; if (a && cleNum(a.numero) === cleNum(f.numero)) remplacees.add(String(f.recreeDe)); } }
  const doute = Object.entries(F).filter(([id]) => !remplacees.has(String(id))).filter(([, f]) => f && cles.has(cleNum(f.numero)) && aVerifier(f));
  return { doubles, doute };
}

// Le N° de l'article relié à CET achat (son clic « 🔗 », `buyFromId` = le n° de transaction de l'achat) : { [tx]: numero }.
// Le bordereau de RETOUR d'un achat porte ce N° — par l'identité de l'achat, jamais par son titre.
export function numerosParAchat(fiches) {
  const m = {};
  for (const k in (fiches || {})) { const e = fiches[k]; if (e && e.buyFromId && e.numero != null && String(e.numero).trim()) m[String(e.buyFromId)] = e.numero; }
  return m;
}
