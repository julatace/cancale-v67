// (22 déc., robot-ia) LES VENTES DU ROBOT, pour `saisonDe` et `partentTropVite` — PUR, aucune règle neuve :
//   · les ventes = le relevé publié par Ventes (`vrm_stats_ventes`, ventes FINALISÉES : [plateforme, compte, id, ts, …]) ;
//   · la catégorie = `fabriqueFamDe` (src/categoriesLecture.js : la catégorie LUE de l'annonce, sinon SON choix) ;
//   · la marque et la taille = celles de L'ANNONCE reliée par SA transaction (`extras.txn[tx].item` → `extras.items`),
//     jamais le titre ;
//   · le délai = vente − mise en ligne, par `enLigneDe(annonce)` = `dateMiseEnLigneMs` de l'app (la date Vinted, puis la date
//     lue sur la page) ; inconnu ⇒ null (la vente compte pour la saison, pas pour la vitesse).
const J = 86400e3;
export function ventesPourRobot({ releve, extras, famDe, enLigneDe = () => null }) {
  if (!Array.isArray(releve)) return null;
  const out = [];
  for (const r of releve) {
    if (!Array.isArray(r)) continue;
    const [plateforme, , id, ts] = r;
    if (!Number.isFinite(Number(ts))) continue;
    let marque = '', taille = '', jours = null;
    const f = famDe ? famDe(plateforme, id) : null;
    if (plateforme === 'Vinted' && extras && extras.txn && extras.items) {
      const t = extras.txn[String(id)]; const it = t && t.item ? String(t.item) : '';
      const x = it ? extras.items[it] : null;
      if (x) {
        marque = String(x.brand || ''); taille = String(x.size || '');
        let dm = null; try { dm = enLigneDe(x); } catch (_) { dm = null; }
        if (dm != null && Number.isFinite(Number(dm)) && Number(ts) >= Number(dm)) jours = (Number(ts) - Number(dm)) / J;
      }
    }
    out.push({ ts: Number(ts), famille: f ? f.famille : '', marque, taille, jours });
  }
  return out;
}
