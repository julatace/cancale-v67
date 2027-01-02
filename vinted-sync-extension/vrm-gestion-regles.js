// vrm-gestion-regles.js — COPIE REFABRIQUÉE de src/gestionExt/modele.js et des règles de l’app qu’il importe, par
// scripts/gestion-extension.cjs --recopie. NE PAS MODIFIER ICI (§5 : une règle, un propriétaire).
var __vrmGestionRegles = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/gestionExt/modele.js
  var modele_exports = {};
  __export(modele_exports, {
    RACCOURCIS_DATES: () => RACCOURCIS_DATES,
    cleMois: () => cleMois,
    coupDoeilPanneau: () => coupDoeilPanneau,
    echelle: () => echelle,
    exporter: () => exporter,
    modeleCompta: () => modeleCompta,
    modeleMois: () => modeleMois,
    modeleStats: () => modeleStats,
    noterDeclares: () => noterDeclares,
    partsDeRangs: () => partsDeRangs,
    plageDe: () => plageDe,
    preparer: () => preparer,
    quatreCarres: () => quatreCarres,
    serieCases: () => serieCases,
    siteDe: () => siteDe,
    sommePoints: () => sommePoints,
    statsDuCompte: () => statsDuCompte,
    svgAnneau: () => svgAnneau,
    svgPoints: () => svgPoints
  });

  // src/sommeConnue.js
  function valeurSue(v) {
    if (v == null || v === "") return null;
    if (typeof v === "object") {
      const dev = v.currency_code || v.currency || v.devise;
      if (dev && String(dev).toUpperCase() !== "EUR") return null;
      return valeurSue(v.amount != null ? v.amount : v.valeur);
    }
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    const t = String(v).trim().replace(/[\s  €]/g, "");
    if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return null;
    const n = Number(t.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }

  // src/microEntreprise.js
  var SEUILS_MICRO = {
    2026: {
      plafondVente: 203100,
      tvaBase: 85e3,
      tvaMajore: 93500,
      rfrLiberatoire: 29579,
      verifie: "29 octobre 2026 (service-public.gouv.fr)",
      // (9 nov.) Les PRESTATIONS DE SERVICES (BIC), lues le 9 nov. 2026 :
      // F32353 (« vérifié le 21 février 2026 ») plafond 83 600 € ; F21746
      // (« vérifié le 1er janvier 2026 ») franchise de TVA 37 500 € / 41 250 €.
      services: { plafondVente: 83600, tvaBase: 37500, tvaMajore: 41250 }
    },
    // (31 déc. 2026) 2027, lu par la recherche limitée aux sites officiels (pages pas joignables depuis la session) :
    //   · plafond micro : fixé pour 2026, 2027 ET 2028 (entreprendre.service-public.gouv.fr/actualites/A18813) ;
    //   · franchise de TVA : aucun barème propre à 2027 n'est publié ; les montants en vigueur (art. 293 B, F21746) n'ont pas de date
    //     de fin et restent la règle tant qu'une loi ne les change pas — À RELIRE dans la loi de finances pour 2027 une fois publiée ;
    //   · versement libératoire en 2027 : revenu de référence 2025 jusqu'à 29 579 € par part (impots.gouv.fr).
    2027: {
      plafondVente: 203100,
      tvaBase: 85e3,
      tvaMajore: 93500,
      rfrLiberatoire: 29579,
      verifie: "31 décembre 2026 (service-public.gouv.fr)",
      services: { plafondVente: 83600, tvaBase: 37500, tvaMajore: 41250 }
    }
  };
  var seuilsDe = (annee, activite = "vente") => {
    const s = SEUILS_MICRO[annee];
    if (!s) return null;
    if (activite !== "services") return s;
    return s.services ? { ...s, ...s.services } : null;
  };
  var PROCHE_PCT = 80;
  var r2 = (x) => Math.round(x * 100) / 100;
  var aDaterSurDansAnnee = (ligne, annee) => {
    const ad = ligne && ligne.aDater;
    if (!ad || !ad.annees || typeof ad.annees !== "object") return null;
    const at = Number(ligne.at);
    if (!(at > 0)) return null;
    const lue = new Date(at).getFullYear();
    const q = lue === Number(annee) ? ad.annees[String(annee)] : lue > Number(annee) && ad.sures ? ad.sures[String(annee)] : null;
    if (!q || !(Number(q.n) > 0) || !Number.isFinite(Number(q.ca))) return null;
    return { n: Number(q.n), ca: Number(q.ca), par: q.par && typeof q.par === "object" ? q.par : {} };
  };
  var nonCompteesAnnee = (ligne, annee) => {
    const N = ligne && ligne.nonComptees;
    if (!N) return { n: 0, par: {} };
    const M = N.mois && typeof N.mois === "object" ? N.mois : null;
    if (!M) return { n: Number(N.n) || 0, par: N.par || {} };
    const par = {};
    let n = 0;
    for (const ym of Object.keys(M)) {
      if (ym !== "" && ym.slice(0, 4) !== String(annee)) continue;
      for (const [k, v] of Object.entries(M[ym] && M[ym].par || {})) {
        const x = Number(v) || 0;
        par[k] = (par[k] || 0) + x;
        n += x;
      }
    }
    return { n, par };
  };
  var caAnnee = (ligne, annee) => {
    if (!ligne || !Array.isArray(ligne.mois)) return null;
    let ca = 0, mois = 0, illisibles = 0, n = 0;
    for (const m of ligne.mois) {
      if (!m || typeof m.ym !== "string" || m.ym.slice(0, 4) !== String(annee)) continue;
      const v = valeurSue(m.ca);
      if (v == null) {
        illisibles += 1;
        continue;
      }
      ca += v;
      mois += 1;
      n += Number(m.n) || 0;
    }
    const date = { n, ca: r2(ca) };
    const sur = aDaterSurDansAnnee(ligne, annee);
    if (sur) {
      ca += sur.ca;
      n += sur.n;
    }
    const raisons = [];
    const src = ligne.sources || {};
    const pasSu = Object.keys(src).filter((k) => src[k] === "pasSu");
    if (pasSu.length) raisons.push(`${pasSu.join(" et ")} pas lu${pasSu.length > 1 ? "s" : ""}`);
    if (illisibles) raisons.push(`${illisibles} mois au chiffre illisible`);
    const ad = ligne.aDater || null, doute = ad && ad.peut && typeof ad.peut === "object" ? ad.peut[String(annee)] || { n: 0, ca: 0 } : null;
    const nAdReste = doute ? (Number(doute.n) || 0) + (Number(ad.sansDateVente) || 0) : (ad ? Number(ad.n) || 0 : 0) - (sur ? sur.n : 0);
    if (nAdReste > 0) raisons.push(`${nAdReste} vente${nAdReste > 1 ? "s" : ""} sans date de réception`);
    const ncA = nonCompteesAnnee(ligne, annee), nc = ncA.n;
    if (nc > 0) raisons.push(`${nc} vente${nc > 1 ? "s" : ""} dont l'argent ne se lit pas (${Object.keys(ncA.par).map((k) => k.split("|")[0]).filter((x, i, a) => a.indexOf(x) === i).join(", ") || "plateforme non dite"})`);
    const manques = { pasLus: pasSu, illisibles, sansDate: Math.max(0, nAdReste), nonComptees: nc > 0 ? nc : 0 };
    return { ca: r2(ca), n, mois, date, partiel: raisons.length > 0, raisons, manques, aDaterSur: sur ? { n: sur.n, ca: r2(sur.ca) } : null, peut: nAdReste > 0 ? { n: nAdReste, ca: doute ? r2(Number(doute.ca) || 0) : null } : null };
  };
  var cotisationsAnnee = ({ ligne, annee, taux, payer }) => {
    const A = caAnnee(ligne, annee);
    if (!A) return null;
    let base = 0, total = 0;
    const parMois = {};
    for (const m of ligne.mois) {
      if (!m || String(m.ym).slice(0, 4) !== String(annee)) continue;
      const v = valeurSue(m.ca), c = v == null ? null : payer(v, taux(m.ym));
      if (c == null) {
        if (v != null) return null;
        continue;
      }
      base += v;
      total += c;
      parMois[m.ym] = c;
    }
    const ad = A.aDaterSur ? payer(A.aDaterSur.ca, taux(`${annee}-12`)) : 0;
    if (ad == null) return null;
    return { base: r2(base + (A.aDaterSur ? A.aDaterSur.ca : 0)), total: r2(total + ad), aDater: r2(ad), parMois };
  };
  var RE_DEBUT_ACT = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/;
  function lireDebut(v) {
    const m = RE_DEBUT_ACT.exec(String(v == null ? "" : v).trim());
    if (!m) return null;
    const annee = Number(m[1]), mois = Number(m[2]), jour = m[3] ? Number(m[3]) : null;
    if (annee < 1950 || annee > 2100) return null;
    if (jour != null && jour > new Date(Date.UTC(annee, mois, 0)).getUTCDate()) return null;
    const pad2 = (n) => String(n).padStart(2, "0");
    return { annee, mois, jour, iso: jour != null ? `${annee}-${pad2(mois)}-${pad2(jour)}` : `${annee}-${pad2(mois)}` };
  }
  var JOURS_PRORATA = 365;
  function joursActiviteAnnee(debut, annee) {
    const d = typeof debut === "object" && debut ? debut : lireDebut(debut);
    if (!d || d.annee !== Number(annee)) return null;
    if (d.jour == null) return { manque: "jour" };
    const t0 = Date.UTC(d.annee, d.mois - 1, d.jour), t1 = Date.UTC(d.annee, 11, 31);
    return { jours: Math.round((t1 - t0) / 864e5) + 1 };
  }
  var seuilProratise = (seuil, jours) => Math.round(seuil * jours / JOURS_PRORATA);
  var caRameneAnnee = (ca, jours) => Math.round(ca * JOURS_PRORATA / jours * 100) / 100;
  var position = (ca, seuil) => ({ seuil, pct: seuil > 0 ? Math.min(999, Math.round(ca / seuil * 1e3) / 10) : 0, reste: r2(Math.max(0, seuil - ca)) });
  var jaugeSeuils = ({ ligne, now = /* @__PURE__ */ new Date(), activite = "vente", debut: debutActivite = null } = {}) => {
    const annee = now.getFullYear();
    const s = seuilsDe(annee, activite);
    if (!s) return null;
    const cur = caAnnee(ligne, annee);
    if (!cur) return null;
    const prec = caAnnee(ligne, annee - 1);
    const debut = new Date(annee, 0, 1), fin = new Date(annee + 1, 0, 1);
    const jours = Math.max(1, Math.round((now - debut) / 864e5));
    const joursAn = Math.round((fin - debut) / 864e5);
    const projection = !cur.partiel && jours >= 60 && cur.ca > 0 ? Math.round(cur.ca / jours * joursAn) : null;
    const crea = joursActiviteAnnee(debutActivite, annee), creaPrec = joursActiviteAnnee(debutActivite, annee - 1);
    const sPrec = seuilsDe(annee - 1, activite) || s;
    const caPrecRamene = prec && creaPrec && creaPrec.jours ? caRameneAnnee(prec.ca, creaPrec.jours) : null;
    const tva = position(cur.ca, s.tvaBase);
    let tvaEtat;
    if (prec && (caPrecRamene != null ? caPrecRamene : prec.ca) > sPrec.tvaBase) tvaEtat = "due_depuis_janvier";
    else if (cur.ca > s.tvaMajore) tvaEtat = "majore_depasse";
    else if (cur.ca > s.tvaBase) tvaEtat = "base_depasse";
    else if (crea && crea.jours && caRameneAnnee(cur.ca, crea.jours) > s.tvaBase) tvaEtat = "ramene_depasse";
    else if (tva.pct >= PROCHE_PCT) tvaEtat = "proche";
    else tvaEtat = "ok";
    tva.etat = tvaEtat;
    tva.ramene = crea && crea.jours ? caRameneAnnee(cur.ca, crea.jours) : null;
    tva.rameneJours = crea && crea.jours ? crea.jours : null;
    tva.precRamene = caPrecRamene;
    tva.majore = s.tvaMajore;
    tva.resteMajore = r2(Math.max(0, s.tvaMajore - cur.ca));
    const plafondAn = crea && crea.jours ? seuilProratise(s.plafondVente, crea.jours) : s.plafondVente;
    const plafondPrec = creaPrec && creaPrec.jours ? seuilProratise(sPrec.plafondVente, creaPrec.jours) : sPrec.plafondVente;
    const plafond = position(cur.ca, plafondAn);
    plafond.etat = cur.ca > plafondAn ? prec && prec.ca > plafondPrec ? "sortie" : "depasse" : plafond.pct >= PROCHE_PCT ? "proche" : "ok";
    plafond.annuel = s.plafondVente;
    plafond.prorata = crea && crea.jours ? { jours: crea.jours, debut: typeof debutActivite === "string" ? debutActivite : null } : null;
    plafond.prorataManque = !!(crea && crea.manque);
    const projTva = projection != null && projection > s.tvaBase && (tvaEtat === "ok" || tvaEtat === "proche");
    const projPlafond = projection != null && projection > plafondAn && (plafond.etat === "ok" || plafond.etat === "proche");
    return {
      annee,
      seuils: s,
      ca: cur.ca,
      mois: cur.mois,
      partiel: cur.partiel,
      raisons: cur.raisons,
      aDaterSur: cur.aDaterSur || null,
      caPrec: prec ? prec.ca : null,
      projection,
      projTva,
      projPlafond,
      tva,
      plafond
    };
  };

  // src/profilFiscal.js
  var REGIMES = ["particulier", "micro", "societe", "marge"];
  var regimeLu = (r) => REGIMES.includes(r) ? r : null;
  var TAUX_ACTIVITE = Object.freeze({
    vente: Object.freeze({ nom: "Achat-revente", detail: "vente de marchandises (BIC)", cotisations: 12.3, acre: 6.2, acre2026: 9.225, formation: 0.1, liberatoire: 1 }),
    services: Object.freeze({ nom: "Prestations de services", detail: "prestations commerciales (BIC)", cotisations: 21.2, acre: 10.6, acre2026: 15.9, formation: 0.1, liberatoire: 1.7 })
  });
  var ACTIVITES = Object.keys(TAUX_ACTIVITE);
  var activiteMicro = (opts) => opts && opts.activite === "services" ? "services" : "vente";
  var r1 = (x) => Math.round(x * 10) / 10;
  function tauxMicro({ activite = "vente", liberatoire = false, acre = false } = {}) {
    const t = TAUX_ACTIVITE[activite === "services" ? "services" : "vente"];
    const cot = acre === "apres" ? t.acre2026 : acre ? t.acre : t.cotisations;
    return r1(cot + t.formation + (liberatoire ? t.liberatoire : 0));
  }
  function tauxEstOfficiel(brut) {
    if (brut == null || brut === "") return true;
    const v = parseFloat(String(brut).replace(",", "."));
    if (!Number.isFinite(v)) return true;
    for (const activite of ACTIVITES) for (const acre of [false, "avant", "apres"]) for (const liberatoire of [false, true]) {
      if (tauxMicro({ activite, acre, liberatoire }) === v) return true;
    }
    return false;
  }
  var DAC7 = Object.freeze({ ventes: 30, euros: 2e3 });
  var SOURCES_OFFICIELLES = Object.freeze([
    Object.freeze({ nom: "Vendre en ligne : particulier ou professionnel ?", url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F36126" }),
    Object.freeze({ nom: "Le régime de la micro-entreprise", url: "https://entreprendre.service-public.gouv.fr/vosdroits/F23961" }),
    Object.freeze({ nom: "Le site officiel des micro-entrepreneurs", url: "https://www.autoentrepreneur.urssaf.fr" })
  ]);
  var cotisationsUrssaf = (regime, pays = "FR") => (!pays || pays === "FR") && regimeLu(regime) === "micro";
  var MOTS = Object.freeze({
    particulier: Object.freeze({ ca: "tes ventes", Ca: "Tes ventes", argent: "ce que tu as reçu" }),
    pro: Object.freeze({ ca: "ton chiffre d’affaires", Ca: "Ton chiffre d’affaires", argent: "tes recettes" }),
    neutre: Object.freeze({ ca: "tes ventes", Ca: "Tes ventes", argent: "ce que tu as reçu" })
  });

  // src/acre.js
  var ACRE_BASCULE = "2026-07-01";
  var TAUX_DEFAUT = 12.4;
  var pad = (n) => String(n).padStart(2, "0");
  var iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  var dernierJour = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  function finAcre(debut) {
    const d = typeof debut === "object" && debut ? debut : lireDebut(debut);
    if (!d) return null;
    const q = Math.floor((d.mois - 1) / 3);
    const qFin = q + 3;
    const annee = d.annee + Math.floor(qFin / 4);
    const moisFin = qFin % 4 * 3 + 3;
    return iso(annee, moisFin, dernierJour(annee, moisFin));
  }
  function varianteAcre(debut) {
    const d = typeof debut === "object" && debut ? debut : lireDebut(debut);
    if (!d) return null;
    return `${d.annee}-${pad(d.mois)}` < ACRE_BASCULE.slice(0, 7) ? "avant" : "apres";
  }
  function jourIso(j) {
    if (typeof j === "string") {
      if (/^\d{4}-\d{2}-\d{2}$/.test(j)) return j;
      if (/^\d{4}-\d{2}$/.test(j)) return j + "-01";
      return null;
    }
    const d = j instanceof Date ? j : new Date(Number.isFinite(Number(j)) ? Number(j) : Date.now());
    if (Number.isNaN(d.getTime())) return null;
    return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }
  var acreDite = (options) => {
    const o = options && typeof options === "object" ? options : {};
    return o.acre === true || o.acre === "avant" || o.acre === "apres" ? o.acre === "apres" ? "apres" : "avant" : false;
  };
  function etatAcre({ options = null, debut = null, jour = /* @__PURE__ */ new Date() } = {}) {
    const dite = acreDite(options);
    if (!dite) return { dite: false, active: false };
    const d = lireDebut(debut);
    if (!d) return { dite: true, debut: null, fin: null, active: null, variante: dite };
    const fin = finAcre(d);
    const j = jourIso(jour);
    const active = !!(j && j <= fin && j >= (d.jour != null ? d.iso : `${d.iso}-01`));
    const ms = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
    return { dite: true, debut: d.iso, fin, active, variante: varianteAcre(d), joursRestants: active ? Math.round((ms(fin) - ms(j)) / 864e5) : 0 };
  }
  function liberatoireDe(options, brut, activite) {
    const o = options && typeof options === "object" ? options : {};
    if (o.liberatoire === "oui") return true;
    if (o.liberatoire === "non") return false;
    const v = parseFloat(String(brut == null ? TAUX_DEFAUT : brut).replace(",", "."));
    return [false, "avant", "apres"].some((acre) => tauxMicro({ activite, acre, liberatoire: true }) === v);
  }
  var tauxLu = (brut) => {
    const v = parseFloat(String(brut == null ? TAUX_DEFAUT : brut).replace(",", "."));
    return Number.isFinite(v) && v >= 0 && v <= 50 ? v : TAUX_DEFAUT;
  };
  function tauxEnVigueur({ tauxBrut = null, options = null, debut = null, jour = /* @__PURE__ */ new Date() } = {}) {
    const enregistre = tauxLu(tauxBrut);
    const e = etatAcre({ options, debut, jour });
    if (!e.dite || e.active == null || !tauxEstOfficiel(tauxBrut)) return { taux: enregistre, source: "enregistre", acre: e };
    const activite = activiteMicro(options);
    const liberatoire = liberatoireDe(options, tauxBrut, activite);
    const taux = tauxMicro({ activite, liberatoire, acre: e.active ? e.variante : false });
    return { taux, source: e.active ? "acre" : "apresAcre", acre: e };
  }

  // src/ebay/fraisHorsVente.js
  var CLE = "vrm_ebay_frais_hv";
  var _etat = null;
  var ecoutes = /* @__PURE__ */ new Set();
  var notifier = () => {
    [...ecoutes].forEach((f) => {
      try {
        f();
      } catch (_) {
      }
    });
  };
  try {
    const v = JSON.parse("null");
    if (v && typeof v === "object" && Array.isArray(v.lus)) _etat = v;
  } catch (_) {
    _etat = null;
  }
  function poserFraisHorsVente(lignes) {
    if (!Array.isArray(lignes)) return;
    _etat = { comptes: lignes.length, lus: lignes.map((l) => l && l.ligne && typeof l.ligne === "object" && l.ligne.m && typeof l.ligne.m === "object" ? { mois: l.ligne.m } : null), at: Date.now() };
    try {
      (void 0).setItem(CLE, JSON.stringify(_etat));
    } catch (_) {
    }
    notifier();
  }
  function fraisEbayDuMois(ym, etat = _etat) {
    if (!etat || !Number(etat.comptes)) return { etat: "aucun", euros: null, couvert: false, types: {}, autreDevise: 0 };
    let c = 0, lu = 0, couverts = 0, autreDevise2 = 0;
    const types = {};
    for (const l of etat.lus || []) {
      const m = l && l.mois ? l.mois[ym] : null;
      if (!m || !Number.isInteger(m.c)) continue;
      lu++;
      c += m.c;
      if (m.couvert === true) couverts++;
      autreDevise2 += Number(m.autreDevise) || 0;
      for (const [k, v] of Object.entries(m.types || {})) if (Number.isFinite(v)) types[k] = (types[k] || 0) + v;
    }
    if (!lu) return { etat: "pas-lu", euros: null, couvert: false, types: {}, autreDevise: 0 };
    return { etat: "lu", euros: Math.round(c) / 100, couvert: couverts === Number(etat.comptes), types: Object.fromEntries(Object.entries(types).map(([k, v]) => [k, v / 100])), autreDevise: autreDevise2 };
  }
  function fraisEbayDesMois(yms, etat = _etat) {
    const L = (yms || []).map((ym) => fraisEbayDuMois(ym, etat));
    if (!L.length || L.every((x) => x.etat === "aucun")) return { etat: "aucun", euros: null, couvert: false, moisLus: 0, mois: L.length };
    const lus = L.filter((x) => x.etat === "lu");
    if (!lus.length) return { etat: "pas-lu", euros: null, couvert: false, moisLus: 0, mois: L.length };
    return { etat: "lu", euros: Math.round(lus.reduce((s, x) => s + x.euros * 100, 0)) / 100, couvert: lus.length === L.length && lus.every((x) => x.couvert), moisLus: lus.length, mois: L.length };
  }

  // src/tarifsAbonnements.js
  var YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  var ymDe = (s) => /^\d{4}-\d{2}/.test(String(s || "")) ? String(s).slice(0, 7) : null;
  var nombre = (v) => {
    const n = Number(String(v == null ? "" : v).replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
  };
  var tarifsLus = (a) => a && Array.isArray(a.tarifs) ? a.tarifs.filter((t) => t && YM.test(String(t.depuis)) && nombre(t.montant) != null).slice().sort((x, y) => x.depuis < y.depuis ? -1 : x.depuis > y.depuis ? 1 : 0) : [];
  var historiqueConnu = (a) => tarifsLus(a).length > 0;
  function echeancesDe(a, jusqua) {
    const deb = ymDe(a && a.debut);
    if (!deb || !jusqua) return [];
    const fin = ymDe(a.fin);
    const borne = fin && fin < jusqua ? fin : jusqua;
    const pas = a.periode === "an" ? 12 : 1;
    const out = [];
    let y = Number(deb.slice(0, 4)), m = Number(deb.slice(5, 7));
    for (let i = 0; i < 2400; i++) {
      const ym = `${y}-${String(m).padStart(2, "0")}`;
      if (ym > borne) break;
      out.push(ym);
      m += pas;
      while (m > 12) {
        m -= 12;
        y += 1;
      }
    }
    return out;
  }
  function montantDuMois(a, ym) {
    const T = tarifsLus(a);
    if (!T.length) return nombre(a && a.montant);
    let m = T[0].montant;
    for (const t of T) if (t.depuis <= ym) m = t.montant;
    return nombre(m);
  }
  function chargeDesEcheances(a, echeances) {
    let s = 0;
    for (const ym of Array.isArray(echeances) ? echeances : []) s += montantDuMois(a, ym) || 0;
    return Math.round(s * 100) / 100;
  }

  // src/urssafPrecompte.js
  var CLE_RELEVE_PRECOMPTE = "vrm_urssaf_precompte";
  var DEBUT_PRECOMPTE = Object.freeze({ eBay: "2027-01", Vinted: "2027-01" });
  var DETAIL = Object.freeze({ eBay: "ebay", Vinted: "vinted" });
  var PLATEFORMES_PRECOMPTE = Object.freeze(Object.keys(DEBUT_PRECOMPTE));
  var PREMIER_MOIS_PRECOMPTE = Object.values(DEBUT_PRECOMPTE).sort()[0];
  var YM2 = /^\d{4}-(0[1-9]|1[0-2])$/;
  var CLE_RETENUES = "vrm_urssaf_retenues";
  var ETATS_RETENUE = Object.freeze(["oui", "sans", "non"]);
  var tauxSaisi = (t) => t == null || t === "" ? null : Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= 35 ? Number(t) : void 0;
  function etatRetenue(reglage, plateforme, ref, ym) {
    const o = ref == null ? null : objet(objet(reglage) && reglage[`${plateforme}:${ref}`]);
    if (!o || !YM2.test(String(ym || "")) || !DEBUT_PRECOMPTE[plateforme] || ym < DEBUT_PRECOMPTE[plateforme]) return null;
    for (const m of Object.keys(o).filter((k) => YM2.test(k) && k <= ym).sort().reverse()) {
      const x = objet(o[m]), t = x ? tauxSaisi(x.taux) : void 0;
      if (!x || !ETATS_RETENUE.includes(x.e) || t === void 0) continue;
      if (m !== ym && x.e === "sans") return null;
      return { e: x.e, taux: x.e === "oui" ? t : null, depuis: m, reporte: m !== ym };
    }
    return null;
  }
  var estCentimes = (c) => Number.isSafeInteger(c) && c >= 0;
  var centimes = (eur) => {
    const n = Number(eur);
    return eur == null || eur === "" || !Number.isFinite(n) ? null : Math.round(n * 100);
  };
  var partDe = (caC, taux) => Math.round(Number((caC * Number(taux) / 100).toFixed(6)));
  var objet = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : null;
  function typesEbayDuRegistre(reg) {
    if (reg === void 0) return void 0;
    const liste = Array.isArray(reg) ? reg : objet(reg) && Array.isArray(reg.comptes) ? reg.comptes : null;
    if (!liste) return null;
    const out = {};
    for (const c of liste) {
      if (!objet(c)) continue;
      const ref = c.ref ? String(c.ref) : c.principal === true ? "principal" : c.cle ? String(c.cle) : "";
      if (!ref) continue;
      out[ref] = c.type === "pro" || c.type === "particulier" ? c.type : null;
    }
    return out;
  }
  function lireReleve(brut) {
    const o = objet(brut);
    const out = {};
    if (!o) return out;
    for (const [ym, parP] of Object.entries(o)) {
      if (!YM2.test(ym) || !objet(parP)) continue;
      for (const [p, e] of Object.entries(parP)) {
        if (!DEBUT_PRECOMPTE[p] || ym < DEBUT_PRECOMPTE[p] || !objet(e)) continue;
        const cotC = centimes(e.cot);
        const caC = e.ca == null ? null : centimes(e.ca);
        if (!estCentimes(cotC) || caC !== null && !estCentimes(caC)) continue;
        if (caC !== null && cotC > caC) continue;
        (out[ym] || (out[ym] = {}))[p] = { caC, cotC, at: Number(e.at) || null };
      }
    }
    return out;
  }
  var retDe = (v, caC) => {
    const x = objet(v && v.ret), a = x ? centimes(x.ca) : null;
    return x && Number(x.n) > 0 && estCentimes(a) && estCentimes(x.c) && a <= caC + Number(x.n) && x.c <= a ? { n: Number(x.n), caC: Math.min(a, caC), c: x.c } : null;
  };
  function virementsDe(ligne) {
    const V = objet(ligne && ligne.retVir), out = {};
    if (!V) return out;
    const parVente = (uid) => Object.fromEntries((Array.isArray(ligne.mois) ? ligne.mois : []).map((m) => {
      const x = objet(m && m.vinted) && objet(m.vinted[uid]), r = x ? retDe(x, centimes(x.ca) || 0) : null;
      return [m && m.ym, r ? r.c : 0];
    }));
    for (const [uid, o] of Object.entries(V)) {
      const yms = Object.keys(objet(o) || {}).filter((ym) => YM2.test(ym) && ym >= DEBUT_PRECOMPTE.Vinted && estCentimes(o[ym]) && o[ym] > 0).sort();
      if (!yms.length) continue;
      const libre = parVente(uid), par = {};
      for (const ym of yms) {
        let c = o[ym];
        const [y, m] = ym.split("-").map(Number), avant = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
        for (const k of [avant, ym]) {
          const pris = Math.min(c, libre[k] || 0);
          if (pris) {
            libre[k] -= pris;
            c -= pris;
          }
        }
        par[ym] = c;
      }
      out[uid] = { par, yms, dernier: yms[yms.length - 1] };
    }
    return out;
  }
  var nulDe = (v, caC) => {
    const x = objet(v && v.nul), a = x ? centimes(x.ca) : null;
    return x && Number(x.n) > 0 && estCentimes(a) && a > 0 ? Math.min(a, caC) : 0;
  };
  function partagePlateforme(e, ym, p, typesP, releve, reglage, tauxDefaut) {
    if (ym < DEBUT_PRECOMPTE[p]) return null;
    const rel = releve && releve[ym] && releve[ym][p] ? releve[ym][p] : null;
    const caP = centimes(e.par && e.par[p] ? e.par[p].ca : 0) || 0;
    let paquets = [];
    const det = objet(e[DETAIL[p]]);
    if (det) {
      for (const [ref, v] of Object.entries(det)) {
        const c = centimes(v && v.ca);
        if (estCentimes(c) && c > 0) paquets.push({ ref, caC: c, n: Number(v.n) || 0, ret: retDe(v, c), nulC: nulDe(v, c) });
      }
      if (Math.abs(paquets.reduce((t, q) => t + q.caC, 0) - caP) > paquets.length) paquets = caP > 0 ? [{ ref: null, caC: caP }] : [];
    } else if (caP > 0) paquets = [{ ref: null, caC: caP }];
    const vir = p === "Vinted" ? objet(e.vir) || {} : {};
    for (const ref of Object.keys(vir)) if (vir[ref].c > 0 && !paquets.some((q) => q.ref === ref)) paquets.push({ ref, caC: 0, ret: null });
    const comptes = paquets.map((q) => {
      const v = q.ref != null && vir[q.ref] ? vir[q.ref] : null;
      const type = q.ref == null ? null : typesP === void 0 ? void 0 : typesP === null ? null : typesP[q.ref] === void 0 ? null : typesP[q.ref];
      let et = q.ref == null ? null : etatRetenue(reglage, p, q.ref, ym);
      if (v && v.c > 0 && et && et.e === "non" && et.reporte) et = null;
      const B = p === "Vinted" && q.ref != null && objet(e.cotMois) ? objet(e.cotMois[q.ref]) : null, bloc = B && B.t != null ? B : null, sansTaux = !!(B && B.sans === true && !q.ret);
      const rienPris = !B && p === "Vinted" && q.nulC > 0 && !q.ret && !v && !rel && type !== "particulier" && !(et && et.e === "oui" && !et.reporte);
      const depuis = p === "Vinted" && q.ref != null && objet(e.proDepuis) ? String(e.proDepuis[q.ref] || "").slice(0, 7) : "", passage = YM2.test(depuis) && depuis >= ym ? depuis : "";
      const statut = bloc || q.ret ? "couvert" : sansTaux ? "aDeclarer" : type === "particulier" && !(v && v.c > 0) ? "particulier" : rienPris ? "aDeclarer" : et ? et.e === "oui" ? "couvert" : "aDeclarer" : p === "Vinted" ? type === "pro" ? passage === "" ? "couvert" : passage === ym ? "aVerifier" : "aDeclarer" : "aVerifier" : type === "pro" ? rel ? "couvert" : "aDeclarer" : type === void 0 || rel ? "aVerifier" : "aDeclarer";
      const parBloc = bloc && bloc.ca >= (q.ret ? q.ret.caC : 0) ? bloc : null;
      const luC = parBloc ? parBloc.c : q.ret || v && v.c > 0 ? (q.ret ? q.ret.c : 0) + (v ? v.c : 0) : null, nulC = parBloc ? 0 : q.ret || v ? Math.min(q.nulC || 0, q.caC - (q.ret ? q.ret.caC : 0)) : 0, resteCaC = parBloc ? Math.max(0, q.caC - parBloc.ca) : q.caC - (q.ret ? q.ret.caC : 0) - nulC;
      const taux = bloc ? bloc.t : q.ret && q.ret.caC > 0 ? q.ret.c / q.ret.caC * 100 : et && et.taux != null ? et.taux : e.tauxVu && q.ref != null && p === "Vinted" && e.tauxVu[q.ref] != null ? e.tauxVu[q.ref] : tauxSaisi(typeof tauxDefaut === "function" ? tauxDefaut(ym) : tauxDefaut);
      const estimeC = statut !== "couvert" || rel || v && !parBloc || resteCaC <= 0 ? 0 : taux == null ? null : partDe(resteCaC, taux);
      return { plateforme: p, ref: q.ref, type, caC: q.caC, n: q.n || 0, statut, ...rienPris ? { rienPris: true } : {}, ...sansTaux ? { sansTaux: true } : {}, ...bloc ? { tauxLu: bloc.t } : {}, ...passage === ym ? { passage } : {}, ...statut === "couvert" && nulC > 0 && !v ? { nulC } : {}, ...et ? { etat: et } : {}, ...v && !parBloc ? { virement: { c: v.c, le: v.le } } : {}, ...statut === "couvert" ? { luC, estimeC, taux: taux == null ? null : taux } : luC != null ? { luC } : {} };
    });
    if (!rel && !comptes.some((c) => c.statut !== "particulier")) return null;
    let couvertC = 0, aVerifierC = 0;
    for (const c of comptes) {
      if (c.statut === "couvert") couvertC += c.caC - (c.nulC || 0);
      else if (c.statut === "aVerifier") aVerifierC += c.caC;
    }
    const lus = comptes.filter((c) => c.luC != null), couverts = comptes.filter((c) => c.statut === "couvert");
    return { couvertC, aVerifierC, estimeC: couverts.some((c) => c.estimeC == null) ? null : couverts.reduce((t, c) => t + c.estimeC, 0), dejaPayeC: rel ? rel.cotC : lus.length ? lus.reduce((t, c) => t + c.luC, 0) : null, caDeclareC: rel ? rel.caC : null, comptes, enLecture: comptes.some((c) => c.type === void 0 && c.statut === "aVerifier") };
  }
  function partageMois({ entree, types, typesVinted, releve, reglage = null, taux = null } = {}) {
    const e = objet(entree);
    const ym = e && YM2.test(String(e.ym || "")) ? e.ym : null;
    if (!ym || ym < DEBUT_PRECOMPTE.eBay) return { concerne: false, ym };
    const totalC = centimes(e.ca);
    if (!estCentimes(totalC)) return { concerne: false, ym };
    const typesDe = { eBay: types, Vinted: typesVinted };
    const parPlateforme = {};
    for (const p of PLATEFORMES_PRECOMPTE) {
      const r = partagePlateforme(e, ym, p, typesDe[p], releve, reglage, taux);
      if (r) parPlateforme[p] = r;
    }
    const pls = Object.values(parPlateforme);
    if (!pls.length) return { concerne: false, ym };
    const comptes = pls.flatMap((r) => r.comptes);
    const couvertC = pls.reduce((t, r) => t + r.couvertC, 0), aVerifierC = pls.reduce((t, r) => t + r.aVerifierC, 0);
    const payes = pls.filter((r) => r.dejaPayeC !== null), estimeC = pls.some((r) => r.estimeC === null) ? null : pls.reduce((t, r) => t + r.estimeC, 0);
    const dejaPayeC = payes.length ? payes.reduce((t, r) => t + r.dejaPayeC, 0) : null;
    const dejaPayePartiel = payes.length > 0 && pls.some((r) => r.dejaPayeC === null && r.couvertC + r.aVerifierC > 0);
    const eb = parPlateforme.eBay || null;
    const base = { concerne: true, ym, totalC, dejaPayeC, estimeC, dejaPayePartiel, caDeclareParEbayC: eb ? eb.caDeclareC : null, parPlateforme, comptes };
    if (couvertC + aVerifierC > totalC) return { ...base, etat: "incoherent", couvertC: null, aVerifierC: null, resteC: null };
    return {
      ...base,
      etat: pls.some((r) => r.enLecture) ? "encours" : aVerifierC > 0 ? "partiel" : "lu",
      couvertC,
      aVerifierC,
      resteC: totalC - couvertC - aVerifierC
      // reste + couvert + à vérifier = total (audit)
    };
  }
  function moisDeLigne(ligne) {
    const L = ligne && Array.isArray(ligne.mois) ? ligne.mois.filter((m) => objet(m) && YM2.test(String(m.ym || ""))) : [];
    const V = Object.entries(virementsDe(ligne)), D = objet(ligne && ligne.proDepuis), K = objet(ligne && ligne.cotMois);
    const avecDate = (m) => {
      if (m.ym < DEBUT_PRECOMPTE.Vinted || !D && !K) return m;
      const cm = {}, tv = {};
      for (const [uid, o] of Object.entries(K || {})) {
        if (o && o[m.ym]) cm[uid] = o[m.ym];
        const k = Object.keys(o || {}).filter((x) => x <= m.ym && o[x].t != null).sort().pop();
        if (k) tv[uid] = o[k].t;
      }
      return { ...m, ...D ? { proDepuis: D } : {}, ...K ? { cotMois: cm, tauxVu: tv } : {} };
    };
    if (!V.length) return D || K ? L.map(avecDate) : L;
    const la = new Set(L.map((m) => m.ym)), plus = [...new Set(V.flatMap(([, x]) => x.yms))].filter((ym) => !la.has(ym)).map((ym) => ({ ym, n: 0, ca: 0, par: {} }));
    return [...L, ...plus].map(avecDate).map((m) => {
      if (m.ym < DEBUT_PRECOMPTE.Vinted) return m;
      const vir = Object.fromEntries(V.filter(([, x]) => m.ym <= x.dernier).map(([uid, x]) => [uid, { c: x.par[m.ym] || 0, le: x.yms.find((k) => k >= m.ym) }]));
      return Object.keys(vir).length ? { ...m, vir } : m;
    });
  }
  function resteDePeriode({ yms, ligne, types, typesVinted, releve, reglage = null, taux = null } = {}) {
    const voulus = new Set(Array.isArray(yms) ? yms : []);
    const parts2 = moisDeLigne(ligne).filter((m) => voulus.has(m.ym)).map((m) => partageMois({ entree: m, types, typesVinted, releve, reglage, taux })).filter((p) => p.concerne);
    if (!parts2.length) return { concerne: false };
    if (parts2.some((p) => p.etat === "incoherent")) return { concerne: true, etat: "incoherent", mois: parts2.map((p) => p.ym) };
    const s = (k) => parts2.reduce((t, p) => t + p[k], 0);
    const sansReleve = parts2.filter((p) => p.dejaPayeC === null).map((p) => p.ym);
    const payes = parts2.filter((p) => p.dejaPayeC !== null);
    return {
      concerne: true,
      etat: parts2.some((p) => p.etat === "encours") ? "encours" : parts2.some((p) => p.etat === "partiel") ? "partiel" : "lu",
      mois: parts2.map((p) => p.ym),
      totalC: s("totalC"),
      couvertC: s("couvertC"),
      aVerifierC: s("aVerifierC"),
      resteC: s("resteC"),
      dejaPayeC: payes.length ? payes.reduce((t, p) => t + p.dejaPayeC, 0) : null,
      estimeC: parts2.some((p) => p.estimeC === null) ? null : s("estimeC"),
      moisSansReleve: sansReleve
    };
  }
  var precomptePour = ({ ligne, types, typesVinted, releve, reglage = null, taux = null }) => (yms) => resteDePeriode({ yms, ligne, types, typesVinted, releve, reglage, taux });
  function montantHorsPrecompte({ montant: montant2, precompte, payer, taux } = {}) {
    if (!montant2 || montant2.ca == null || !precompte || !precompte.concerne) return montant2;
    if (precompte.etat === "encours" || precompte.etat === "incoherent") return { ...montant2, ca: null, apayer: null, partiel: false, precompte };
    const ca = Math.max(0, Math.round(montant2.ca * 100) - precompte.couvertC - precompte.aVerifierC) / 100;
    return { ...montant2, ca, apayer: payer(ca, taux), partiel: montant2.partiel || precompte.aVerifierC > 0, precompte };
  }
  function tauxEffectif({ yms, ligne, types, typesVinted, releve, reglage = null, taux } = {}) {
    const voulus = new Set(Array.isArray(yms) ? yms : []), tauxDe2 = (ym) => typeof taux === "function" ? taux(ym) : taux;
    let caC = 0, cotC = 0, touche = false;
    for (const m of moisDeLigne(ligne)) {
      if (!voulus.has(m.ym)) continue;
      const c = centimes(m.ca);
      if (!estCentimes(c)) return null;
      const p = partageMois({ entree: m, types, typesVinted, releve, reglage, taux });
      caC += c;
      let deja = p.concerne ? p.dejaPayeC : null, part = 0;
      if (p.concerne) for (const x of p.comptes) {
        if (!x.virement || releve && releve[m.ym] && releve[m.ym][x.plateforme]) continue;
        if (x.luC != null) deja -= x.luC;
        if (x.statut === "couvert") part += partDe(x.caC, x.taux != null ? x.taux : tauxDe2(m.ym));
      }
      if (p.concerne && !p.comptes.some((x) => x.luC != null && !x.virement) && !p.comptes.some((x) => releve && releve[m.ym] && releve[m.ym][x.plateforme])) deja = null;
      if (!p.concerne || !(p.couvertC > 0)) {
        if (p.concerne && (p.etat === "incoherent" || deja !== null)) return null;
        cotC += partDe(c, tauxDe2(m.ym));
        continue;
      }
      if (p.etat === "incoherent" || p.etat === "encours" || p.estimeC === null) return null;
      if (Object.entries(p.parPlateforme).some(([pl, x]) => x.aVerifierC > 0 && releve && releve[m.ym] && releve[m.ym][pl])) return null;
      touche = true;
      cotC += (deja || 0) + part + p.estimeC + partDe(c - p.couvertC, tauxDe2(m.ym));
    }
    return touche && caC > 0 ? cotC / caC * 100 : null;
  }
  function precompteDeDeclaration(p) {
    if (!p || !p.concerne || p.etat === "incoherent" || p.etat === "encours") return null;
    return { couvert: p.couvertC / 100, aVerifier: p.aVerifierC / 100, reste: p.resteC / 100, dejaPaye: p.dejaPayeC === null ? null : p.dejaPayeC / 100 };
  }
  var montantAComparer = (d) => d && objet(d.precompte) && Number.isFinite(Number(d.precompte.reste)) ? Number(d.precompte.reste) : d ? Number(d.ca || 0) : 0;

  // src/pays.js
  var CLE_PAYS = "vrm_pays";
  var PAYS_DEFAUT = "FR";
  var PAYS = Object.freeze(["FR", "BE", "LU", "ES", "IT", "DE", "AT", "NL", "PT", "GB", "IE", "FI", "GR", "SK", "LT", "HR", "US"]);
  var PAYS_PRINCIPAUX = Object.freeze(["FR", "GB", "DE", "ES", "IT"]);
  var estPays = (p) => PAYS.includes(p);
  var paysLu = (v) => {
    const p = v && typeof v === "object" ? v.pays : v;
    const c = typeof p === "string" ? p.trim().toUpperCase() : "";
    return estPays(c) ? c : null;
  };
  var paysEffectif = (range, meta) => paysLu(range) || paysLu(meta) || PAYS_DEFAUT;
  var PAYS_PLUS_TARD_DEPUIS = Date.parse("2027-01-01T00:00:00Z");
  var urssafPour = (pays) => (paysLu(pays) || PAYS_DEFAUT) === "FR";
  var horsFrance = (pays) => !urssafPour(pays);
  var CHAMPS_ENTREPRISE = Object.freeze({
    FR: Object.freeze([{ k: "siret", cle: "pays.champ.siret", obligatoire: true, forme: /^(\d{9}|\d{14})$/ }]),
    ES: Object.freeze([{ k: "nif", cle: "pays.champ.nif", obligatoire: true, forme: /^[A-Z0-9]\d{7}[A-Z0-9]$/ }]),
    IT: Object.freeze([
      { k: "partitaIva", cle: "pays.champ.partitaIva", obligatoire: true, forme: /^(IT)?\d{11}$/ },
      { k: "codiceFiscale", cle: "pays.champ.codiceFiscale", obligatoire: true, forme: /^([A-Z0-9]{16}|\d{11})$/ },
      { k: "rea", cle: "pays.champ.rea", obligatoire: false, forme: /^[A-Z]{2}\d{1,7}$/ }
    ]),
    DE: Object.freeze([
      { k: "steuernummer", cle: "pays.champ.steuernummer", obligatoire: true, forme: /^\d{10,13}$/ },
      { k: "ustIdNr", cle: "pays.champ.ustIdNr", obligatoire: false, forme: /^DE\d{9}$/ }
    ]),
    GB: Object.freeze([
      { k: "utr", cle: "pays.champ.utr", obligatoire: true, forme: /^\d{10}$/ },
      { k: "vatGb", cle: "pays.champ.vatGb", obligatoire: false, forme: /^GB(\d{9}|\d{12})$/ }
    ]),
    BE: Object.freeze([{ k: "bce", cle: "pays.champ.bce", obligatoire: true, forme: /^(BE)?[01]\d{9}$/ }]),
    NL: Object.freeze([
      { k: "kvk", cle: "pays.champ.kvk", obligatoire: true, forme: /^\d{8}$/ },
      { k: "btwNl", cle: "pays.champ.btwNl", obligatoire: false, forme: /^NL\d{9}B\d{2}$/ }
    ]),
    PT: Object.freeze([{ k: "nifPt", cle: "pays.champ.nifPt", obligatoire: true, forme: /^\d{9}$/ }]),
    LU: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^LU\d{8}$/ }]),
    AT: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^ATU\d{8}$/ }]),
    IE: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^IE\d{7}[A-Z]{1,2}$/ }]),
    // (23 déc.) Les numéros de TVA intracommunautaire (formes VIES) ; aux États-Unis, l'EIN (9 chiffres, facultatif : un sole
    // proprietor peut déclarer sous son SSN, que VRM ne demande jamais).
    FI: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^FI\d{8}$/ }]),
    GR: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^EL\d{9}$/ }]),
    SK: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^SK\d{10}$/ }]),
    LT: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^LT(\d{9}|\d{12})$/ }]),
    HR: Object.freeze([{ k: "tvaIntra", cle: "pays.champ.tvaIntra", obligatoire: false, forme: /^HR\d{11}$/ }]),
    US: Object.freeze([{ k: "ein", cle: "pays.champ.ein", obligatoire: false, forme: /^\d{9}$/ }])
  });
  var FACTURE_PAYS = Object.freeze({
    FR: Object.freeze({ emission: true, mentions: null, source: null }),
    ES: Object.freeze({
      emission: false,
      raison: "pays.facture.raison.es",
      mentions: ["pays.m.es.numero", "pays.m.es.date", "pays.m.es.nif", "pays.m.es.description", "pays.m.es.tipo", "pays.m.es.simplificada", "pays.m.es.rebu"],
      source: { nom: "Real Decreto 1619/2012 (BOE-A-2012-14696)", url: "https://www.boe.es/buscar/act.php?id=BOE-A-2012-14696" }
    }),
    IT: Object.freeze({
      emission: false,
      raison: "pays.facture.raison.it",
      mentions: ["pays.m.it.numero", "pays.m.it.venditore", "pays.m.it.piva", "pays.m.it.cliente", "pays.m.it.beni", "pays.m.it.forfettario", "pays.m.it.bollo", "pays.m.it.sdi"],
      source: { nom: "DPR 633/1972, art. 21", url: "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.presidente.repubblica:1972-10-26;633~art21" }
    }),
    DE: Object.freeze({
      emission: false,
      raison: "pays.facture.raison.de",
      mentions: ["pays.m.de.namen", "pays.m.de.steuernummer", "pays.m.de.datumNummer", "pays.m.de.leistung", "pays.m.de.betrag", "pays.m.de.klein", "pays.m.de.p19"],
      source: { nom: "§ 14 UStG", url: "https://www.gesetze-im-internet.de/ustg_1980/__14.html" }
    }),
    GB: Object.freeze({
      emission: false,
      raison: "pays.facture.raison.gb",
      mentions: ["pays.m.gb.sansTva", "pays.m.gb.tva", "pays.m.gb.simplifiee"],
      source: { nom: "VAT Notice 700/21 (HMRC)", url: "https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021" }
    }),
    BE: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    LU: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    NL: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    PT: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    AT: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    IE: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    FI: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    GR: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    SK: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    LT: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    HR: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null }),
    US: Object.freeze({ emission: false, raison: "pays.facture.raison.autre", mentions: null, source: null })
  });
  var DECLARER_PAYS = Object.freeze({
    ES: Object.freeze({ statut: "pays.st.es", texte: ["pays.d.es.1", "pays.d.es.2", "pays.d.es.3"], sources: [
      { nom: "Agencia Tributaria — IVA, REBU", url: "https://sede.agenciatributaria.gob.es/Sede/iva/regimenes-tributacion-iva/regimen-especial-bienes-usados.html" },
      { nom: "Seguridad Social — Autónomos", url: "https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/CotizacionRecaudacionTrabajadores/10721/10724/1320/1322" }
    ] }),
    IT: Object.freeze({ statut: "pays.st.it", texte: ["pays.d.it.1", "pays.d.it.2", "pays.d.it.3"], sources: [
      { nom: "Agenzia delle Entrate — Regime forfetario", url: "https://www.agenziaentrate.gov.it/portale/regime-forfetario-le-regole-2020-/infogen-regime-forfetario-le-regole-2020-" },
      { nom: "INPS — Artigiani e commercianti 2026", url: "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.gestioni-artigiani-e-commercianti-i-contributi-per-il-2026.html" }
    ] }),
    DE: Object.freeze({ statut: "pays.st.de", texte: ["pays.d.de.1", "pays.d.de.2", "pays.d.de.3"], sources: [
      { nom: "§ 19 UStG — Kleinunternehmer", url: "https://www.gesetze-im-internet.de/ustg_1980/__19.html" },
      { nom: "BZSt — DAC7 (PStTG)", url: "https://www.bzst.de/DE/Unternehmen/Intern_Informationsaustausch/DAC7/FAQ/faq_node.html" }
    ] }),
    GB: Object.freeze({ statut: "pays.st.gb", texte: ["pays.d.gb.1", "pays.d.gb.2", "pays.d.gb.3"], sources: [
      { nom: "GOV.UK — Selling online and paying tax", url: "https://www.gov.uk/guidance/check-if-you-need-to-tell-hmrc-about-your-income-from-online-platforms" },
      { nom: "GOV.UK — Set up as a sole trader", url: "https://www.gov.uk/set-up-sole-trader" }
    ] }),
    BE: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.be.2"], sources: [
      { nom: "SPF Finances — Franchise de taxe", url: "https://finances.belgium.be/fr/entreprises/tva/assujettissement-tva/regime-franchise-taxe" }
    ] }),
    NL: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.nl.2"], sources: [
      { nom: "Belastingdienst — KOR", url: "https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/kor-voorwaarden" }
    ] }),
    PT: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.pt.2"], sources: [
      { nom: "Portal das Finanças — art. 53.º CIVA", url: "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/questoes_frequentes/Pages/faqs-01001.aspx" }
    ] }),
    LU: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    AT: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    IE: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    FI: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    GR: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    SK: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    LT: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    HR: Object.freeze({ statut: null, texte: ["pays.d.ue.1", "pays.d.autre.2"], sources: [] }),
    US: Object.freeze({ statut: "pays.st.us", texte: ["pays.d.us.1", "pays.d.us.2"], sources: [
      { nom: "IRS — Understanding your Form 1099-K", url: "https://www.irs.gov/businesses/understanding-your-form-1099-k" }
    ] })
  });
  var SOURCE_DAC7 = Object.freeze({ nom: "Directive (UE) 2021/514 (DAC7)", url: "https://eur-lex.europa.eu/eli/dir/2021/514/oj" });
  var SOURCE_DAC7_GB = Object.freeze({ nom: "GOV.UK — Reporting rules for digital platforms", url: "https://www.gov.uk/guidance/reporting-rules-for-digital-platforms" });
  var SOURCE_1099K = Object.freeze({ nom: "IRS — Understanding your Form 1099-K", url: "https://www.irs.gov/businesses/understanding-your-form-1099-k" });

  // src/beneficeNoms.js
  var finDuMois = (ym) => {
    const [y, m] = String(ym || "").split("-").map(Number);
    if (!y || !m) return null;
    return new Date(y, m, 1).getTime() - 1;
  };
  var moisCouvertParPublication = (ym, maintenant = Date.now()) => {
    const an0 = new Date(maintenant).getFullYear() - 1;
    return String(ym || "") >= `${an0}-01`;
  };

  // app-regles:app-regles
  var DONNEES = {};
  var poserDonnees = (d) => {
    DONNEES = d && typeof d === "object" ? d : {};
  };
  var load = (k, d) => DONNEES[k] === void 0 || DONNEES[k] === null ? d : DONNEES[k];
  var AUTH = { user: null };
  var localeCourante = () => "fr-FR";
  var _startOfDay = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  };
  var nextUrssafDeadline = (freq, now = /* @__PURE__ */ new Date()) => {
    const today = _startOfDay(now);
    const Y = now.getFullYear();
    const MOIS2 = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    const mk = (dueDate, periodStart, periodEnd, label) => ({ dueDate, periodStart, periodEnd, label, daysLeft: Math.round((_startOfDay(dueDate) - today) / 864e5) });
    if (freq === "mensuel") {
      for (let m = -2; m <= 2; m++) {
        const ps = new Date(Y, now.getMonth() + m, 1);
        const pe = new Date(ps.getFullYear(), ps.getMonth() + 1, 0);
        const due = new Date(ps.getFullYear(), ps.getMonth() + 2, 0);
        if (_startOfDay(due) >= today) return mk(due, ps, pe, `${MOIS2[ps.getMonth()]} ${ps.getFullYear()}`);
      }
      return null;
    }
    const cands = [
      mk(new Date(Y, 0, 31), new Date(Y - 1, 9, 1), new Date(Y - 1, 11, 31), `T4 ${Y - 1}`),
      mk(new Date(Y, 3, 30), new Date(Y, 0, 1), new Date(Y, 2, 31), `T1 ${Y}`),
      mk(new Date(Y, 6, 31), new Date(Y, 3, 1), new Date(Y, 5, 30), `T2 ${Y}`),
      mk(new Date(Y, 9, 31), new Date(Y, 6, 1), new Date(Y, 8, 30), `T3 ${Y}`),
      mk(new Date(Y + 1, 0, 31), new Date(Y, 9, 1), new Date(Y, 11, 31), `T4 ${Y}`)
    ];
    for (const c of cands) if (_startOfDay(c.dueDate) >= today) return c;
    return null;
  };
  var TAUX_URSSAF_DEFAUT = 12.4;
  var tauxDe = (brut) => {
    const v = parseFloat(String(brut == null ? TAUX_URSSAF_DEFAUT : brut).replace(",", "."));
    return isFinite(v) && v >= 0 && v <= 50 ? v : TAUX_URSSAF_DEFAUT;
  };
  var tauxUrssaf = (jour) => {
    const brut = load("vinted_urssaf_taux", TAUX_URSSAF_DEFAUT);
    if (typeof tauxEnVigueur !== "function") return tauxDe(brut);
    return tauxEnVigueur({ tauxBrut: brut, options: load("vrm_micro_options", null), debut: load("vrm_debut_activite", null), jour: jour == null ? /* @__PURE__ */ new Date() : jour }).taux;
  };
  var REGIMES_FISCAUX = [
    ["particulier", "Particulier", "Je vends mes propres affaires", "Rien à déclarer à l'URSSAF : VRM ne calcule aucune cotisation."],
    ["micro", "Micro-entrepreneur", "Auto-entrepreneur, achat-revente", "VRM estime tes cotisations URSSAF sur ce que tu reçois."],
    ["societe", "Société", "SAS, SASU, SARL, EURL…", "Impôts et cotisations hors chiffre d'affaires : VRM ne les estime pas."],
    ["marge", "Régime de la marge", "Société, TVA sur la marge", "VRM calcule la TVA sur ta marge."]
  ];
  var regimeValide = (r) => REGIMES_FISCAUX.some((x) => x[0] === r) ? r : null;
  function paysFiscal() {
    try {
      return paysEffectif(load(CLE_PAYS, null), AUTH && AUTH.user && AUTH.user.user_metadata && AUTH.user.user_metadata.pays);
    } catch (_) {
      return "FR";
    }
  }
  var regimeFiscal = () => typeof paysFiscal === "function" && horsFrance(paysFiscal()) ? null : regimeValide(load("vinted_regime", null));
  var urssafConcerne = (r = regimeFiscal()) => cotisationsUrssaf(r, typeof paysFiscal === "function" ? paysFiscal() : "FR");
  var aPayerUrssaf = (ca, tauxPct = tauxUrssaf()) => {
    if (ca == null || !isFinite(Number(ca))) return null;
    const centimes2 = Math.round(Number(ca) * 100);
    return Math.round(Number((centimes2 * Number(tauxPct) / 100).toFixed(6))) / 100;
  };
  var moisPeriodeUrssaf = (due) => {
    const yms = [];
    if (!due) return yms;
    for (let d = new Date(due.periodStart.getFullYear(), due.periodStart.getMonth(), 1); d <= due.periodEnd; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      yms.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    return yms;
  };
  var minuitParisMs = (a, m0, j) => {
    const base = Date.UTC(a, m0, j);
    const f = minuitParisMs._f || (minuitParisMs._f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }));
    const decalage = (ms) => {
      const o = {};
      for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
      return Date.UTC(Number(o.year), Number(o.month) - 1, Number(o.day), Number(o.hour) % 24, Number(o.minute)) - ms;
    };
    return base - decalage(base - decalage(base));
  };
  var montantPeriodeUrssaf = (due, ligne, taux) => {
    if (!due || !ligne || !Array.isArray(ligne.mois)) return { ca: null, apayer: null, partiel: false };
    const yms = moisPeriodeUrssaf(due);
    const ca = Math.round(ligne.mois.reduce((s, m) => m && yms.includes(m.ym) ? s + (Number(m.ca) || 0) : s, 0) * 100) / 100;
    const atPub = typeof ligne.at === "number" ? ligne.at : Date.parse(ligne.at || "");
    const debutPeriode2 = minuitParisMs(due.periodStart.getFullYear(), due.periodStart.getMonth(), due.periodStart.getDate());
    const finPeriode = minuitParisMs(due.periodEnd.getFullYear(), due.periodEnd.getMonth(), due.periodEnd.getDate() + 1);
    const sourcePasSu = !!(ligne.sources && typeof ligne.sources === "object" && Object.values(ligne.sources).some((e) => e === "pasSu"));
    const ncMois = ligne.nonComptees && ligne.nonComptees.mois && typeof ligne.nonComptees.mois === "object" ? ligne.nonComptees.mois : null;
    const ncIci = ncMois ? Object.keys(ncMois).reduce((t2, ym) => t2 + (ym === "" || yms.includes(ym) ? Object.values(ncMois[ym] && ncMois[ym].par || {}).reduce((a, b) => a + (Number(b) || 0), 0) : 0), 0) : Number(ligne.nonComptees && ligne.nonComptees.n) || 0;
    const partiel = !!(ligne.aDater && Number(ligne.aDater.n) > 0) || ncIci > 0 || sourcePasSu || !(atPub >= finPeriode);
    const porte = ligne.mois.some((m) => m && yms.includes(m.ym));
    if (atPub < debutPeriode2 || !porte && partiel) return { ca: null, apayer: null, partiel: false };
    const t = typeof taux === "function" ? taux(yms[0]) : taux;
    return { ca, apayer: aPayerUrssaf(ca, t), partiel, taux: t };
  };
  var periodesUrssaf = (freq, now = /* @__PURE__ */ new Date()) => {
    const out = [];
    const Y = now.getFullYear(), M = now.getMonth();
    if (freq === "mensuel") {
      for (let k = 11; k >= 0; k--) {
        const ps = new Date(Y, M - k, 1), pe = new Date(ps.getFullYear(), ps.getMonth() + 1, 0);
        out.push({ periodStart: ps, periodEnd: pe, dueDate: new Date(ps.getFullYear(), ps.getMonth() + 2, 0), label: `${MOIS_NOMS_FR[ps.getMonth()]} ${ps.getFullYear()}` });
      }
    } else {
      const q0 = Math.floor(M / 3);
      for (let k = 4; k >= 0; k--) {
        const qi = q0 - k, y = Y + Math.floor(qi / 4), q = (qi % 4 + 4) % 4;
        const ps = new Date(y, q * 3, 1), pe = new Date(y, q * 3 + 3, 0);
        out.push({ periodStart: ps, periodEnd: pe, dueDate: new Date(y, q * 3 + 4, 0), label: `T${q + 1} ${y}` });
      }
    }
    return out;
  };
  var caDeclareDe = (d) => d && d.montant != null && isFinite(Number(d.montant)) ? Number(d.montant) : d ? montantAComparer(d) || 0 : 0;
  var precompteNoteC = (d) => d && d.precompte && typeof d.precompte === "object" ? Math.round((Number(d.precompte.couvert) || 0) * 100) + Math.round((Number(d.precompte.aVerifier) || 0) * 100) : 0;
  var payeDe = (d) => d && d.paye != null && isFinite(Number(d.paye)) ? Number(d.paye) : null;
  var suiviUrssaf = ({ freq, now = /* @__PURE__ */ new Date(), declare, ligne, taux = tauxUrssaf(), precompte = null } = {}) => {
    if (!declare || typeof declare !== "object" || Array.isArray(declare)) return null;
    const aujourdhui = _startOfDay(now);
    const r22 = (x) => Math.round(x * 100) / 100;
    const lignes = [];
    for (const p of periodesUrssaf(freq, now)) {
      const yms = moisPeriodeUrssaf(p);
      const notes = yms.filter((ym) => moisDeclare(declare, ym));
      const finie = aujourdhui > _startOfDay(p.periodEnd);
      const etat = notes.length === yms.length ? "declaree" : !finie ? "en_cours" : aujourdhui > _startOfDay(p.dueDate) ? "en_retard" : "a_declarer";
      const joursRestants = Math.round((_startOfDay(p.dueDate) - aujourdhui) / 864e5);
      const plein = montantPeriodeUrssaf(p, ligne, taux);
      const calc = montantHorsPrecompte({ montant: plein, precompte: precompte ? precompte(yms) : null, payer: aPayerUrssaf, taux: typeof taux === "function" ? taux(yms[0]) : taux });
      let caDecl = null, caTape = false, paye = null, aPayerDecl = null, at = 0, regle = null;
      const aCompleter = [];
      if (notes.length) {
        caDecl = r22(notes.reduce((t, ym) => t + caDeclareDe(declare[ym]), 0));
        caTape = notes.every((ym) => declare[ym].montant != null && isFinite(Number(declare[ym].montant)));
        const ps = notes.map((ym) => payeDe(declare[ym]));
        paye = ps.every((x) => x != null) ? r22(ps.reduce((t, x) => t + x, 0)) : null;
        aPayerDecl = aPayerUrssaf(caDecl, taux);
        at = Math.max(...notes.map((ym) => Number(declare[ym].at) || 0));
        regle = notes.map((ym) => declare[ym].regle).includes("vente") ? "vente" : "versement";
        for (const ym of notes) if (declare[ym].montant == null || payeDe(declare[ym]) == null) aCompleter.push(ym);
      }
      const precC = Math.max(0, notes.reduce((t, ym) => t + precompteNoteC(declare[ym]), 0) - (plein.ca != null && calc.ca != null ? Math.round((plein.ca - calc.ca) * 100) : 0));
      const brut = etat === "declaree" && calc.ca != null && !calc.partiel ? r22((Math.round(calc.ca * 100) - precC) / 100 - caDecl) : null;
      const ecart = brut == null ? null : Math.abs(brut) >= 1 ? brut : 0;
      if (!notes.length && finie && calc.ca === 0 && !calc.partiel) continue;
      lignes.push({
        label: p.label,
        yms,
        aNoter: yms.filter((ym) => !moisDeclare(declare, ym)),
        aCompleter,
        periodEnd: p.periodEnd,
        dueDate: p.dueDate,
        joursRestants,
        etat,
        urgent: etat === "a_declarer" && joursRestants <= 7,
        caCalc: calc.ca,
        aPayerCalc: calc.apayer,
        partiel: calc.partiel,
        caDecl,
        caTape,
        paye,
        aPayerDecl,
        at,
        regle,
        ecart,
        // Une régularisation (VRM compte PLUS que la déclaration) : ses cotisations.
        aPayerEcart: ecart != null && ecart > 0 ? aPayerUrssaf(ecart, taux) : null
      });
    }
    const annee = String(now.getFullYear());
    let caAnnee2 = 0, payeAnnee = 0, payesConnus = true, nAnnee = 0;
    const periodesAnnee = /* @__PURE__ */ new Set();
    for (const [ym, d] of Object.entries(declare)) {
      if (!d || !Array.isArray(d.ids) || ym.slice(0, 4) !== annee) continue;
      nAnnee++;
      caAnnee2 += caDeclareDe(d);
      periodesAnnee.add(freq === "mensuel" ? ym : `${ym.slice(0, 4)}-T${Math.floor((Number(ym.slice(5, 7)) - 1) / 3)}`);
      const x = payeDe(d);
      if (x != null) payeAnnee += x;
      else payesConnus = false;
    }
    const rev = lignes.reverse();
    return {
      lignes: rev,
      annee: { annee, n: nAnnee, periodes: periodesAnnee.size, ca: r22(caAnnee2), paye: nAnnee && payesConnus ? r22(payeAnnee) : null, estime: nAnnee ? aPayerUrssaf(caAnnee2, taux) : null },
      enRetard: rev.filter((l) => l.etat === "en_retard").length,
      // La prochaine échéance à faire (la plus proche, pas notée, période finie).
      prochaine: rev.filter((l) => l.etat === "a_declarer").sort((a, b) => a.joursRestants - b.joursRestants)[0] || null,
      aRegulariser: r22(rev.reduce((t, l) => t + (l.ecart > 0 ? l.ecart : 0), 0)),
      aCompleter: rev.reduce((t, l) => t + l.aCompleter.length, 0)
    };
  };
  var BENEF_CHAMPS = [
    "n",
    "ca",
    "frais",
    "nCout",
    "cout",
    "caCouvert",
    "fraisCouverts",
    "fraisInconnus",
    "nL",
    "nCoutL",
    "nE",
    "nCoutE",
    "nVc",
    "nCoutVc",
    "nAi",
    "nCoutAi",
    "caL",
    "caCouvL",
    "coutL",
    "fraisCouvL",
    "fiL",
    "caE",
    "caCouvE",
    "coutE",
    "fraisCouvE",
    "fiE",
    "caVc",
    "caCouvVc",
    "coutVc",
    "fraisCouvVc",
    "fiVc",
    "caAi",
    "caCouvAi",
    "coutAi",
    "fraisCouvAi",
    "fiAi"
  ];
  var beneficeVide = () => Object.fromEntries(BENEF_CHAMPS.map((k) => [k, 0]));
  var cumulerBenefice = (acc, b) => {
    if (!b) return acc;
    BENEF_CHAMPS.forEach((k, i) => {
      acc[k] = (acc[k] || 0) + (Number(Array.isArray(b) ? b[i] : b[k]) || 0);
    });
    if (Array.isArray(b) && b.length < BENEF_CHAMPS.length && [8, 10, 12, 14].some((i) => Number(b[i]) > 0)) acc.parInconnu = (acc.parInconnu || 0) + 1;
    return acc;
  };
  var resumeBenefice = (acc) => {
    const brut = acc.caCouvert - acc.cout, fi = acc.fraisInconnus || 0;
    const net = fi > 0 ? null : (brut - acc.fraisCouverts) / 100;
    const nL = acc.nL || 0, nE = acc.nE || 0, nCoutL = acc.nCoutL || 0, nCoutE = acc.nCoutE || 0;
    const nVc = acc.nVc || 0, nCoutVc = acc.nCoutVc || 0, nAi = acc.nAi || 0, nCoutAi = acc.nCoutAi || 0;
    return {
      n: acc.n,
      nCout: acc.nCout,
      ca: acc.ca / 100,
      frais: acc.frais / 100,
      cout: acc.cout / 100,
      caCouvert: acc.caCouvert / 100,
      fraisCouverts: acc.fraisCouverts / 100,
      brut: brut / 100,
      net,
      fraisInconnus: fi,
      par: { Vinted: { n: acc.n - nL - nE - nVc - nAi, nCout: acc.nCout - nCoutL - nCoutE - nCoutVc - nCoutAi }, Leboncoin: { n: nL, nCout: nCoutL }, eBay: { n: nE, nCout: nCoutE }, Vestiaire: { n: nVc, nCout: nCoutVc }, Ailleurs: { n: nAi, nCout: nCoutAi } },
      // (10 déc.) Les euros de chaque site (centimes → euros) ; `parEur` faux ⇔ un jour publié avant n'a pas les siens.
      parEur: !((acc.parInconnu || 0) > 0),
      parEuros: (() => {
        const de = (s) => ({ ca: acc["ca" + s] || 0, caCouvert: acc["caCouv" + s] || 0, cout: acc["cout" + s] || 0, fraisCouverts: acc["fraisCouv" + s] || 0, fraisInconnus: acc["fi" + s] || 0 });
        const o = { Leboncoin: de("L"), eBay: de("E"), Vestiaire: de("Vc"), Ailleurs: de("Ai") };
        const moins = (k, tot) => tot - ["Leboncoin", "eBay", "Vestiaire", "Ailleurs"].reduce((t, p) => t + o[p][k], 0);
        o.Vinted = { ca: moins("ca", acc.ca), caCouvert: moins("caCouvert", acc.caCouvert), cout: moins("cout", acc.cout), fraisCouverts: moins("fraisCouverts", acc.fraisCouverts), fraisInconnus: moins("fraisInconnus", fi) };
        for (const p of Object.keys(o)) for (const k of ["ca", "caCouvert", "cout", "fraisCouverts"]) o[p][k] = o[p][k] / 100;
        return o;
      })()
    };
  };
  var beneficeParSite = (v, taux, urssaf = true) => {
    if (!v || !v.par) return [];
    const E = v.parEur && v.parEuros ? v.parEuros : null;
    return ["Vinted", "Leboncoin", "eBay", "Vestiaire", "Ailleurs"].filter((s) => v.par[s] && v.par[s].n > 0).map((s) => {
      const P = v.par[s], e = E ? E[s] : null;
      const cotis = !e ? null : !urssaf ? 0 : aPayerUrssaf(e.caCouvert, taux);
      const net = e && P.nCout > 0 && !(e.fraisInconnus > 0) && cotis != null ? Math.round((e.caCouvert - e.cout - e.fraisCouverts - cotis) * 100) / 100 : null;
      return { site: s, n: P.n, nCout: P.nCout, ca: e ? e.ca : null, caCouv: e ? e.caCouvert : null, net, complet: P.nCout === P.n };
    });
  };
  var beneficeDesJours = (jours, de, a, enPlus = null) => {
    const acc = beneficeVide();
    if (enPlus) cumulerBenefice(acc, enPlus);
    const k0 = jourClef(de), k1 = jourClef(a);
    for (const [k, b] of Object.entries(jours || {})) if (k >= k0 && k < k1) cumulerBenefice(acc, b);
    return resumeBenefice(acc);
  };
  var moisDeclare = (reg, ym) => !!(reg && typeof reg === "object" && reg[ym] && Array.isArray(reg[ym].ids));
  var jourClef = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  var _comptesEbayLus;
  var _typesVintedLus;
  var depensesEtat = (d) => {
    if (!d || typeof d !== "object") return "jamais";
    if ((d.depenses || []).length || (d.fixes || []).length || (d.packs || []).length || (d.abonnements || []).length) return "notees";
    return d.sansDepenses ? "aucune" : "jamais";
  };
  var ymCourant = (t = Date.now()) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  var echeancesAbonnement = (a, jusqua) => echeancesDe(a, jusqua);
  var chargeAbonnement = (a, filtre, jusqua) => chargeDesEcheances(a, echeancesAbonnement(a, jusqua).filter(filtre));
  var comptaChargesAnnee = (data, annee, maintenant = Date.now()) => {
    const d = data && typeof data === "object" ? data : {};
    const depenses = d.depenses || [], fixes = d.fixes || [], packs = d.packs || [], abonnements = d.abonnements || [];
    const now = new Date(maintenant), thisY = now.getFullYear();
    const mois = annee < thisY ? 12 : annee > thisY ? 0 : now.getMonth() + 1;
    const jusqua = mois ? `${annee}-${String(mois).padStart(2, "0")}` : null;
    const estAnnee = (x) => String(x || "").slice(0, 4) === String(annee);
    const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
    const fixesParMois = sum(fixes, (x) => x.montant);
    const depTotal = sum(depenses.filter((x) => estAnnee(x.date)), (x) => x.montant);
    const packTotal = sum(packs.filter((x) => estAnnee(x.date)), (x) => x.montant);
    const fixesTotal = fixesParMois * mois;
    const aboLignes = abonnements.map((a) => {
      const ech = echeancesAbonnement(a, jusqua).filter(estAnnee);
      return { a, n: ech.length, total: chargeDesEcheances(a, ech) };
    }).filter((x) => x.n > 0);
    const aboTotal = sum(aboLignes, (x) => x.total);
    const ebay = typeof fraisEbayDesMois === "function" ? fraisEbayDesMois(Array.from({ length: mois }, (_, i) => `${annee}-${String(i + 1).padStart(2, "0")}`)) : { etat: "aucun", euros: null, couvert: false };
    const ebayTotal = ebay.etat === "lu" ? ebay.euros : 0;
    return {
      fixesParMois,
      moisComptes: mois,
      fixesTotal,
      depTotal,
      packTotal,
      aboTotal,
      ebay,
      ebayTotal,
      total: fixesTotal + depTotal + packTotal + aboTotal + ebayTotal,
      depLignes: depenses.filter((x) => estAnnee(x.date)),
      packLignes: packs.filter((x) => estAnnee(x.date)),
      aboLignes,
      fixes
    };
  };
  var comptaChargesMois = (data, ym) => {
    const d = data && typeof data === "object" ? data : {};
    const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
    const duMois = (x) => String(x || "").slice(0, 7) === ym;
    const abo = sum(d.abonnements || [], (a) => chargeAbonnement(a, (m) => m === ym, ym));
    const ebay = typeof fraisEbayDuMois === "function" ? fraisEbayDuMois(ym) : { etat: "aucun", euros: null, couvert: false };
    return { abo, ebay, total: sum(d.fixes || [], (x) => x.montant) + sum((d.depenses || []).filter((x) => duMois(x.date)), (x) => x.montant) + sum((d.packs || []).filter((x) => duMois(x.date)), (x) => x.montant) + abo + (ebay.etat === "lu" ? ebay.euros : 0) };
  };
  var comptaDepensesJour = (data, jour) => {
    const d = data && typeof data === "object" ? data : {};
    const L = (Array.isArray(d.depenses) ? d.depenses : []).filter((x) => x && String(x.date || "").slice(0, 10) === jour);
    return { n: L.length, total: Math.round(L.reduce((s, x) => s + (Number(x.montant) || 0), 0) * 100) / 100 };
  };
  var debutPeriode = (t, p) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    if (p === "semaine") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    else if (p === "mois") d.setDate(1);
    else if (p === "trimestre") {
      d.setDate(1);
      d.setMonth(Math.floor(d.getMonth() / 3) * 3);
    } else {
      d.setDate(1);
      d.setMonth(0);
    }
    return d;
  };
  var decalerPeriode = (d, p, k) => {
    const x = new Date(d);
    if (p === "semaine") x.setDate(x.getDate() + 7 * k);
    else if (p === "mois") x.setMonth(x.getMonth() + k);
    else if (p === "trimestre") x.setMonth(x.getMonth() + 3 * k);
    else x.setFullYear(x.getFullYear() + k);
    return x;
  };
  var libellePeriodeCa = (d, p) => p === "semaine" ? `sem. du ${`${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`}` : p === "mois" ? d.toLocaleDateString(localeCourante(), { month: "long", year: "numeric" }) : p === "trimestre" ? `T${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}` : String(d.getFullYear());
  var MOIS_NOMS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var joursAuVersement = (pub) => pub && pub.versees && typeof pub.versees === "object" && !Array.isArray(pub.versees) ? {
    jours: pub.versees,
    comptes: pub.comptesVersees && typeof pub.comptesVersees === "object" ? pub.comptesVersees : null,
    v: pub.v,
    // (27 déc.) La part de l'année sans mois : versees(AAAA) + sansMois[AAAA] = les ventes de l'année du plafond micro.
    sansMois: pub.sansMois && typeof pub.sansMois === "object" ? pub.sansMois : null,
    comptesSansMois: pub.comptesSansMois && typeof pub.comptesSansMois === "object" ? pub.comptesSansMois : null
  } : null;
  var beneficeDuMoisPub = ({ pub: pubBrut, compta, ligneUrssaf, regime }, ym, jusqua = null) => {
    const pub = joursAuVersement(pubBrut);
    if (!pub || !moisCouvertParPublication(ym)) return null;
    return beneficePeriode({ jours: pub.jours, comptes: pub.comptes || null, compta, ligneUrssaf, taux: tauxUrssaf(ym), periode: "mois", maintenant: Math.min(finDuMois(ym), Date.now()), toutes: Number(pub.v) >= 2, urssaf: regime === void 0 || urssafConcerne(regime), jusqua });
  };
  var caVintedDuMois = (m) => {
    const par = m && m.par && typeof m.par === "object" ? m.par : null;
    if (par && Object.keys(par).length) return par.Vinted ? Number(par.Vinted.ca) || 0 : 0;
    return Number(m && m.ca) || 0;
  };
  var caBeneficeDuMois = (m, toutes) => {
    if (!toutes) return caVintedDuMois(m);
    const par = m && m.par && typeof m.par === "object" ? m.par : null;
    if (par && Object.keys(par).length) return ["Vinted", "Leboncoin", "eBay", "Vestiaire"].reduce((t, k) => t + (par[k] ? Number(par[k].ca) || 0 : 0), 0);
    return Number(m && m.ca) || 0;
  };
  var ctxPrecompte = () => {
    const pc = load("__vrm_types_comptes", null);
    return {
      types: pc ? pc.types : typesEbayDuRegistre(_comptesEbayLus),
      typesVinted: pc ? pc.typesVinted : _typesVintedLus,
      releve: lireReleve(load(CLE_RELEVE_PRECOMPTE, null)),
      reglage: load(CLE_RETENUES, null),
      taux: tauxUrssaf
    };
  };
  var tauxCotisations = (yms, ligne, taux) => {
    if (!ligne || !yms.some((ym) => ym >= PREMIER_MOIS_PRECOMPTE)) return taux;
    const t = tauxEffectif({ yms, ligne, ...ctxPrecompte() });
    return t == null ? taux : t;
  };
  var beneficePeriode = ({ jours, compta, ligneUrssaf, taux: tauxDit, periode, maintenant = Date.now(), toutes = false, urssaf = true, jusqua = null, comptes = null, sansMois = null, comptesSansMois = null }) => {
    const auJour = periode === "jour";
    const de = auJour ? (() => {
      const d = new Date(maintenant);
      d.setHours(0, 0, 0, 0);
      return d;
    })() : debutPeriode(maintenant, periode);
    const a = auJour ? new Date(de.getFullYear(), de.getMonth(), de.getDate() + 1) : decalerPeriode(de, periode, 1);
    const finJ = jusqua != null ? (() => {
      const d = new Date(jusqua);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + 1);
      return d;
    })() : null;
    const anP = periode === "annee" && jusqua == null ? String(de.getFullYear()) : "";
    const v = beneficeDesJours(jours, de, finJ && finJ < a ? finJ : a, anP && sansMois && sansMois[anP] || null);
    const yms = [];
    for (let d = new Date(de); d < a && d.getTime() <= maintenant; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) yms.push(ymCourant(d.getTime()));
    const taux = urssaf && typeof tauxCotisations === "function" ? tauxCotisations(yms, ligneUrssaf, tauxDit) : tauxDit;
    const jourCle = auJour ? `${de.getFullYear()}-${String(de.getMonth() + 1).padStart(2, "0")}-${String(de.getDate()).padStart(2, "0")}` : "";
    const depJour = auJour ? comptaDepensesJour(compta, jourCle) : null;
    const charges = auJour ? depJour.total : periode === "annee" ? comptaChargesAnnee(compta, de.getFullYear()).total : yms.reduce((t, ym) => t + comptaChargesMois(compta, ym).total, 0);
    const caDecl = ligneUrssaf && Array.isArray(ligneUrssaf.mois) ? Math.round(ligneUrssaf.mois.filter((m) => yms.includes(String(m.ym))).reduce((t, m) => t + caBeneficeDuMois(m, toutes), 0) * 100) / 100 : null;
    const cotis = !urssaf ? 0 : aPayerUrssaf(v.ca, taux);
    const complet = v.nCout === v.n;
    const rien = v.n === 0 && !(Math.round(charges * 100) > 0);
    const netFinal = complet && v.net != null && cotis != null && !rien ? Math.round((v.net - charges - cotis) * 100) / 100 : null;
    const raison = !complet ? "achats" : v.net == null ? "frais" : cotis == null ? "cotisations" : rien ? "rien" : "";
    const cotisConnu = !urssaf ? 0 : aPayerUrssaf(v.caCouvert, taux);
    const netConnu = v.nCout > 0 && v.net != null && cotisConnu != null && !rien ? Math.round((v.net - charges - cotisConnu) * 100) / 100 : null;
    const parCompte = !comptes || typeof comptes !== "object" || auJour || jusqua != null || !(periode === "mois" || periode === "annee") ? null : (() => {
      const accs = {};
      for (const ym of yms) for (const [cle, t] of Object.entries(comptes[ym] || {})) cumulerBenefice(accs[cle] || (accs[cle] = beneficeVide()), t);
      for (const [cle, t] of Object.entries(anP && comptesSansMois && comptesSansMois[anP] || {})) cumulerBenefice(accs[cle] || (accs[cle] = beneficeVide()), t);
      return Object.entries(accs).map(([cle, acc]) => {
        const r = resumeBenefice(acc), i = cle.indexOf("|");
        const cot = !urssaf ? 0 : aPayerUrssaf(r.caCouvert, taux);
        const net = r.nCout > 0 && r.net != null && cot != null ? Math.round((r.net - cot) * 100) / 100 : null;
        return { cle, site: i < 0 ? "Vinted" : cle.slice(0, i), compte: i < 0 ? cle : cle.slice(i + 1), n: r.n, nCout: r.nCout, ca: r.ca, caCouv: r.caCouvert, net, complet: r.nCout === r.n };
      }).filter((x) => x.n > 0).sort((a2, b2) => b2.ca - a2.ca || String(a2.cle).localeCompare(String(b2.cle)));
    })();
    return { ...v, parSite: beneficeParSite(v, taux, urssaf), parCompte, libelle: auJour ? "aujourd’hui" : libellePeriodeCa(de, periode), charges: Math.round(charges * 100) / 100, caDecl, cotis, netFinal, netConnu, raison, toutes, depenses: depensesEtat(compta), sansCotis: !urssaf, ...taux !== tauxDit ? { tauxCotis: Math.round(taux * 10) / 10 } : {}, chargesAuMois: auJour && !(depJour && depJour.n > 0), depensesJour: depJour ? depJour.n : null };
  };
  var beneficeDe = ({ pub: pubBrut, compta, ligneUrssaf, regime }, periode) => {
    const pub = joursAuVersement(pubBrut);
    return pub ? beneficePeriode({ jours: pub.jours, comptes: pub.comptes || null, sansMois: pub.sansMois, comptesSansMois: pub.comptesSansMois, compta, ligneUrssaf, taux: tauxUrssaf(), periode, toutes: Number(pub.v) >= 2, urssaf: regime === void 0 || urssafConcerne(regime) }) : null;
  };

  // src/previsionUrssaf.js
  var RYTHMES = ["mensuel", "trimestriel"];
  var ligneSansMois = (ligne, retires) => !ligne || !retires.length ? ligne : { ...ligne, mois: (ligne.mois || []).filter((m) => !(m && retires.includes(m.ym))) };
  var previsionUrssaf = ({ regime, rythme, now = /* @__PURE__ */ new Date(), ligne = null, declare, taux, regle, precompte = null } = {}) => {
    if (regime === void 0) return { etat: "encours" };
    if (regime === null) return { etat: "statut" };
    if (regime !== "micro") return { etat: "horsMicro" };
    if (!RYTHMES.includes(rythme)) return { etat: "rythme" };
    if (declare === void 0 || declare === null) return { etat: "encours", rythme };
    const { nextUrssafDeadline: nextUrssafDeadline2, moisPeriodeUrssaf: moisPeriodeUrssaf2, montantPeriodeUrssaf: montantPeriodeUrssaf2, moisDeclare: moisDeclare2 } = regle;
    let due = nextUrssafDeadline2(rythme, now), sautees = [];
    for (let i = 0; due && i < 3; i++) {
      const yms2 = moisPeriodeUrssaf2(due);
      if (!(yms2.length && yms2.every((ym) => moisDeclare2(declare, ym)))) break;
      sautees.push(due.label);
      const lendemain = new Date(due.dueDate);
      lendemain.setDate(lendemain.getDate() + 1);
      const suiv = nextUrssafDeadline2(rythme, lendemain);
      due = suiv ? { ...suiv, daysLeft: Math.round((new Date(suiv.dueDate).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5) } : null;
    }
    if (!due) return { etat: "aucune", rythme };
    const yms = moisPeriodeUrssaf2(due);
    const declares = yms.filter((ym) => moisDeclare2(declare, ym));
    let { ca, apayer, partiel } = montantPeriodeUrssaf2(due, ligneSansMois(ligne, declares), taux);
    const partielVentes = !!partiel;
    const pc = typeof precompte === "function" ? precompte(yms.filter((ym) => !declares.includes(ym))) : null;
    const pcIci = pc && pc.concerne ? pc : null;
    if (pcIci && ca != null) {
      if (pcIci.etat === "encours" || pcIci.etat === "incoherent" || typeof regle.aPayerUrssaf !== "function") {
        ca = null;
        apayer = null;
        partiel = false;
      } else {
        const resteC = Math.round(ca * 100) - pcIci.couvertC - pcIci.aVerifierC;
        ca = Math.max(0, resteC) / 100;
        apayer = regle.aPayerUrssaf(ca, typeof taux === "function" ? taux(yms[0]) : taux);
        partiel = partiel || pcIci.aVerifierC > 0;
      }
    }
    const fin = new Date(due.periodEnd);
    fin.setHours(0, 0, 0, 0);
    const auj = new Date(now);
    auj.setHours(0, 0, 0, 0);
    const enCours = auj <= fin;
    const aDater = ligne && ligne.aDater && Number(ligne.aDater.n) > 0 ? Number(ligne.aDater.n) : 0;
    const base = { precompte: pcIci, rythme, label: due.label, dueDate: due.dueDate, daysLeft: due.daysLeft, periodStart: due.periodStart, periodEnd: due.periodEnd, mois: yms, declares, sautees, enCours };
    if (ca == null) return { etat: "passu", ...base, ca: null, apayer: null, partiel: false, aDater };
    return { etat: "lu", ...base, ca, apayer, partiel, partielVentes, aDater: partiel ? aDater : 0, taux: typeof taux === "function" ? taux(yms[0]) : taux };
  };

  // src/seuilsAnnee.js
  var DAC72 = { ventes: 30, centimes: 2e5 };
  var PLATEFORMES = ["Vinted", "Leboncoin", "eBay", "Vestiaire"];
  var cts = (x) => Math.round(Number(x) * 100);
  var atteintDac7 = (n, c) => n >= DAC72.ventes || c > DAC72.centimes;
  var atteint = atteintDac7;
  var verdictDac7 = ({ n = 0, centimes: centimes2 = 0, nAd = 0, ctsAd = 0, manque = false } = {}) => {
    const verdict = atteint(n, centimes2) ? "atteint" : nAd > 0 && atteint(n + nAd, centimes2 + ctsAd) ? "atteintSi" : manque ? null : "sous";
    const reste = verdict === "atteint" ? null : { n: Math.max(0, DAC72.ventes - n), centimes: Math.max(0, DAC72.centimes + 1 - centimes2) };
    return { verdict, reste };
  };
  var dac7ParPlateforme = ({ ligne, annee } = {}) => {
    if (!ligne || !Array.isArray(ligne.mois)) return null;
    const src = ligne.sources || {};
    const acc = {};
    const de = (p) => acc[p] || (acc[p] = { plateforme: p, n: 0, centimes: 0 });
    for (const m of ligne.mois) {
      if (!m || typeof m.ym !== "string" || m.ym.slice(0, 4) !== String(annee)) continue;
      for (const [p, v] of Object.entries(m.par || {})) {
        if (!v) continue;
        const c = cts(v.ca);
        if (!isFinite(c)) continue;
        const q = de(p);
        q.n += Number(v.n) || 0;
        q.centimes += c;
      }
    }
    const sur = aDaterSurDansAnnee(ligne, annee);
    if (sur) for (const [p, v] of Object.entries(sur.par)) {
      const c = cts(v && v.ca);
      if (!v || !isFinite(c)) continue;
      const q = de(p);
      q.n += Number(v.n) || 0;
      q.centimes += c;
    }
    const ad0 = ligne.aDater || {}, fin = !!(ad0.peut && typeof ad0.peut === "object"), adPar = fin ? (ad0.peut[String(annee)] || {}).par || {} : ad0.par || {};
    const ncPar = nonCompteesAnnee(ligne, annee).par;
    const noms = [.../* @__PURE__ */ new Set([...PLATEFORMES.filter((p) => p in src || acc[p]), ...Object.keys(acc)])];
    const liste = noms.map((p) => {
      const q = acc[p] || { plateforme: p, n: 0, centimes: 0 };
      if (src[p] === "pasSu") return { plateforme: p, etat: "passu", n: null, centimes: null, nAd: 0, ctsAd: 0, nNc: 0, verdict: null, reste: null };
      const ad = adPar[p] || {};
      const sp = fin ? {} : sur && sur.par[p] || {};
      const nAd = Math.max(0, (Number(ad.n) || 0) - (Number(sp.n) || 0)), ctsAd = nAd ? Math.max(0, (cts(ad.ca) || 0) - (cts(sp.ca) || 0)) : 0;
      let nNc = 0;
      for (const [k, v] of Object.entries(ncPar)) if (k.split("|")[0] === p) nNc += Number(v) || 0;
      const manque = nAd > 0 || nNc > 0;
      const { verdict, reste } = verdictDac7({ n: q.n, centimes: q.centimes, nAd, ctsAd, manque });
      return { plateforme: p, etat: "lu", n: q.n, centimes: q.centimes, nAd, ctsAd, nNc, partiel: manque, verdict, reste };
    });
    return { annee, plateformes: liste };
  };

  // src/versementRaisons.js
  var VERSEMENTS_PAR_HEURE = 18;
  var heuresPourDater = (n) => Number.isFinite(Number(n)) && Number(n) > 0 ? Math.max(1, Math.ceil(Number(n) / VERSEMENTS_PAR_HEURE)) : 0;
  function ligneDatesVersement(ad) {
    const n = ad && typeof ad === "object" && Number.isInteger(Number(ad.n)) ? Number(ad.n) : 0;
    if (!(n > 0)) return null;
    const raisons = Array.isArray(ad.raisons) ? ad.raisons.filter((r) => r && Number(r.n) > 0) : [];
    const lues = raisons.length ? raisons.filter((r) => r.cle === "vinted-detail").reduce((t, r) => t + Number(r.n), 0) : n;
    const total = Number.isInteger(Number(ad.total)) && Number(ad.total) > n ? Number(ad.total) : null;
    return { n, heures: heuresPourDater(lues), ...total ? { total, faites: total - n } : {} };
  }

  // src/profilVendeur.js
  var CATEGORIES_VENDS = [
    { v: "sneakers", titre: "Sneakers" },
    { v: "vetements", titre: "Vêtements" },
    { v: "luxe", titre: "Luxe & créateurs" },
    { v: "sacs", titre: "Sacs & maroquinerie" },
    { v: "montres", titre: "Montres & bijoux" },
    { v: "lunettes", titre: "Lunettes" },
    // (11 nov., lot DJ2) « il y a des personnes qui vendent des lunettes »
    { v: "accessoires", titre: "Accessoires" },
    { v: "vintage", titre: "Vintage" },
    { v: "enfants", titre: "Enfants & puériculture" },
    { v: "livres", titre: "Livres & BD" },
    { v: "jeux", titre: "Jeux vidéo & consoles" },
    { v: "hightech", titre: "High-tech" },
    { v: "cartes", titre: "Cartes à collectionner" },
    { v: "jouets", titre: "Jouets & figurines" },
    { v: "maison", titre: "Maison & déco" },
    { v: "sport", titre: "Sport & outdoor" },
    { v: "beaute", titre: "Beauté" },
    { v: "musique", titre: "Vinyles & musique" },
    { v: "autre", titre: "Autre chose" }
  ];
  var IDS_CATEGORIES = CATEGORIES_VENDS.map((c) => c.v);

  // src/celluleCsv.js
  var NOMBRE = /^(?:[-+]?\d[\d\s\u00a0\u202f.,]*\s?%?|[-+])$/;
  var sansFormule = (v) => {
    const s = String(v == null ? "" : v);
    return /^[=+\-@\t\r]/.test(s) && !NOMBRE.test(s) ? "'" + s : s;
  };

  // src/modePaiement.js
  var MODES_PAIEMENT = Object.freeze(["especes", "carte", "virement", "cheque", "autre"]);
  var LIBELLE_PAIEMENT = Object.freeze({ especes: "Espèces", carte: "Carte", virement: "Virement", cheque: "Chèque", autre: "Autre" });

  // src/dateParis.js
  var _fmt = null;
  var fmt = () => {
    if (_fmt === null) {
      try {
        _fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
      } catch (_) {
        _fmt = false;
      }
    }
    return _fmt;
  };
  var instant = (t) => {
    if (t == null || t === "") return null;
    const d = t instanceof Date ? t : new Date(typeof t === "number" ? t : /^\d+$/.test(String(t)) ? Number(t) : String(t));
    return Number.isFinite(d.getTime()) ? d : null;
  };
  var dernierDimanche = (an, mois) => {
    const d = new Date(Date.UTC(an, mois + 1, 0));
    return Date.UTC(an, mois, d.getUTCDate() - d.getUTCDay(), 1);
  };
  var decalageParis = (ms) => {
    const an = new Date(ms).getUTCFullYear();
    return ms >= dernierDimanche(an, 2) && ms < dernierDimanche(an, 9) ? 120 : 60;
  };
  var jourParis = (t = Date.now()) => {
    const d = instant(t);
    if (!d) return "";
    const f = fmt();
    if (f) {
      try {
        const s = f.format(d);
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      } catch (_) {
      }
    }
    return new Date(d.getTime() + decalageParis(d.getTime()) * 6e4).toISOString().slice(0, 10);
  };
  var moisParis = (t = Date.now()) => jourParis(t).slice(0, 7);

  // src/registres.js
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var PERIODE_OK = /^\d{4}(-(0[1-9]|1[0-2]|T[1-4]))?$/;
  var TRIM = /^(\d{4})-T([1-4])$/;
  var libellePeriode = (p) => {
    const s = String(p || "");
    if (/^\d{4}$/.test(s)) return `année ${s}`;
    const t = TRIM.exec(s);
    if (t) return `${t[2] === "1" ? "1er" : t[2] + "e"} trimestre ${t[1]}`;
    const [y, m] = s.split("-").map(Number);
    return y && m ? `${MOIS[m - 1]} ${y}` : s;
  };
  var moisDePeriode = (periode) => {
    const s = String(periode || "");
    if (!PERIODE_OK.test(s)) return [];
    const y = s.slice(0, 4);
    const t = TRIM.exec(s);
    const de = t ? (Number(t[2]) - 1) * 3 + 1 : s.length === 4 ? 1 : Number(s.slice(5, 7));
    const a = t ? de + 2 : s.length === 4 ? 12 : de;
    const out = [];
    for (let m = de; m <= a; m++) out.push(`${y}-${String(m).padStart(2, "0")}`);
    return out;
  };
  var dansPeriode = (ym, periode) => !!ym && !!periode && moisDePeriode(periode).includes(String(ym));
  var ymLocal = (t) => moisParis(t);
  var jourFr = (t) => {
    const j = t == null ? "" : jourParis(t);
    return j ? `${j.slice(8, 10)}/${j.slice(5, 7)}/${j.slice(0, 4)}` : "";
  };
  var cts2 = (x) => x == null || x === "" || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100);
  var referenceDe = (id) => String(id || "").replace(/^(vinted|lbc|ebay|vestiaire):/, "");
  var DATEE_AU_VERSEMENT = /* @__PURE__ */ new Set(["Vinted", "Vestiaire"]);
  var triChrono = (a, b) => (a.ts == null ? Infinity : a.ts) - (b.ts == null ? Infinity : b.ts) || String(a.id).localeCompare(String(b.id));
  var caDe = (l) => l && l.ca != null && Number.isFinite(Number(l.ca)) ? Number(l.ca) : Number(l && l.eur);
  function livreDesRecettes({ decl, periode, numDe = () => "", compteDe = () => "", manque = [] } = {}) {
    if (!decl || !Array.isArray(decl.lignes) || !PERIODE_OK.test(String(periode || ""))) return null;
    const ligne = (l, montant2, raison) => ({
      id: String(l.id),
      ts: l.ts == null ? null : l.ts,
      date: jourFr(l.ts),
      montant: montant2,
      plateforme: l.plateforme,
      // (11 nov.) Les frais de la plateforme quand ils sont LUS (eBay) ; sinon null (« pas su », jamais 0).
      frais: Number.isFinite(l.frais) ? l.frais : null,
      reglement: `Versement ${l.plateforme}`,
      reference: referenceDe(l.id),
      num: String(numDe(String(l.id)) || ""),
      compte: String(compteDe(String(l.id)) || ""),
      titre: String(l.titre || ""),
      raison: raison || "",
      // (11 nov., lot livre-registre) Le mois que la règle donne (`l.ym`) et le compte Vinted (uid) : par identité.
      ym: String(l.ym || ""),
      uid: l.o && l.o._acc && l.o._acc.vinted_user_id != null ? String(l.o._acc.vinted_user_id) : "",
      // (27 nov., lot compta-export) Ce que le registre « J'ai déclaré » dit de la vente (posé par `ventesDeclarables`
      // quand il lui est passé) : déclarée (son mois = celui de la déclaration ; `ymVers` = celui du versement) ou
      // `apres` (dans un mois déjà déclaré sans y figurer : à régulariser). Rien ici ne le recalcule.
      declaree: !!l.declaree,
      ymVers: String(l.ymVers || ""),
      apres: !!l.apres,
      // (9 nov.) Ce que la date de la ligne EST, selon la règle de `ventesDeclarables` :
      // le versement (Vinted, Vestiaire) ; la vente (Leboncoin) ; la commande (eBay).
      // La date de vente d'une ligne Vinted est celle de SA commande (`dateVente`).
      tsVersement: DATEE_AU_VERSEMENT.has(l.plateforme) ? l.ts == null ? null : l.ts : null,
      tsVente: DATEE_AU_VERSEMENT.has(l.plateforme) ? Number.isFinite(Date.parse(l.dateVente || "")) ? Date.parse(l.dateVente) : null : l.plateforme === "eBay" && Number.isFinite(l.tsVente) ? l.tsVente : l.ts == null ? null : l.ts
    });
    const lignes = [], horsPeriode = [];
    for (const l of decl.lignes) {
      if (!l || !dansPeriode(l.ym, periode)) continue;
      lignes.push(ligne(l, caDe(l), ""));
    }
    for (const x of decl.ecartees || []) {
      if (!x || !x.manque) continue;
      if (x.ts != null && Number.isFinite(x.ts)) {
        if (dansPeriode(ymLocal(x.ts), periode)) lignes.push(ligne(x, null, x.raison || "montant pas lu"));
      } else horsPeriode.push({ ...ligne(x, null, x.raison || "montant pas lu"), date: "" });
    }
    for (const a of decl.aDater || []) if (a) horsPeriode.push({ ...ligne({ ...a, ts: null }, caDe(a), "à dater"), date: "" });
    lignes.sort(triChrono);
    horsPeriode.sort((a, b) => String(a.plateforme).localeCompare(String(b.plateforme)) || String(a.id).localeCompare(String(b.id)));
    const total = lignes.reduce((s, l) => s + (l.montant == null ? 0 : Math.round(l.montant * 100)), 0) / 100;
    const sansMontant = lignes.filter((l) => l.montant == null).length;
    const manques = (Array.isArray(manque) ? manque : []).filter(Boolean).map(String);
    return { type: "recettes", periode: String(periode), lignes, n: lignes.length, total, sansMontant, horsPeriode, manque: manques, complet: !sansMontant && !manques.length };
  }
  var eurosTexte = (x) => {
    const c = cts2(x);
    if (c == null) return "—";
    const n = Math.abs(c);
    return (c < 0 ? "−" : "") + String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + String(n % 100).padStart(2, "0") + " €";
  };

  // src/argent/reste.js
  function cascadeDe(B, base = null) {
    if (!B || !(B.n > 0 || B.charges > 0 || base && base.n > 0)) return null;
    const c = (x) => Math.round(Number(x) * 100);
    const recu = base && base.ca != null ? base.ca : B.ca, n = base && base.n != null ? base.n : B.n, memes = Number(B.n) === Number(n);
    const manque = Math.max(0, n - B.nCout, (Number(B.n) || 0) - B.nCout);
    const frais = B.net == null || B.nCout === 0 ? null : (c(B.caCouvert) - c(B.cout) - c(B.net)) / 100;
    const cotis = B.sansCotis ? null : base ? base.cotis == null ? null : base.cotis : B.cotis;
    const complet = manque === 0 && memes && B.nCout > 0 && B.net != null && (B.sansCotis || cotis != null);
    const reste = complet ? (c(recu) - c(B.cout) - c(frais || 0) - c(B.charges) - c(cotis || 0)) / 100 : null;
    return {
      recu,
      n,
      manque,
      achats: B.nCout ? B.cout : null,
      frais,
      charges: B.charges,
      cotisations: cotis,
      sansCotis: !!B.sansCotis,
      reste,
      complet,
      connus: B.nCout,
      nBenef: Number(B.n) || 0,
      sur: B.netConnu == null ? null : { n: B.nCout, v: B.netConnu },
      raison: complet ? "" : manque ? "achats" : !memes ? "ventes" : B.net == null ? "frais" : "cotisations",
      memes,
      fraisInconnus: Number(B.fraisInconnus) || 0
    };
  }

  // src/porteMonnaie.js
  var PM_FRAIS_MS = 24 * 60 * 60 * 1e3;
  var PM_ANCIEN_J = 7;
  var estRecent = (x, maintenant) => Number.isFinite(x.jours) ? x.jours < PM_ANCIEN_J : !!(Number(x.at) > 0 && maintenant - Number(x.at) < PM_ANCIEN_J * 864e5);
  var total0 = (v, partiel) => v === 0 && partiel ? null : v;
  var montant = (x) => {
    const v = x && typeof x === "object" ? x.amount : x;
    if (v == null || v === "") return null;
    const f = parseFloat(String(v).replace(",", "."));
    return isFinite(f) ? f : null;
  };
  var deviseAutre = (x) => {
    const c = x && typeof x === "object" ? x.currency_code || x.currency : null;
    return c && String(c).toUpperCase() !== "EUR" ? String(c).toUpperCase() : null;
  };
  var uidDe = (id, re) => {
    const m = re.exec(String(id || ""));
    return m ? m[1] : "";
  };
  function porteMonnaieParCompte({ billing, releves, comptes = [], ecarte = () => false, maintenant = Date.now() } = {}) {
    if (billing === void 0) return { etat: "encours" };
    if (billing === null) return { etat: "passu" };
    const parUid = {};
    for (const r of billing) {
      const uid = uidDe(r && r.id, /^harvest_(\d+)_billing$/);
      if (!uid) continue;
      const dispo = montant(r.main) != null ? montant(r.main) : montant(r.balance);
      const attente = montant(r.escrow) != null ? montant(r.escrow) : montant(r.pending);
      if (dispo == null && attente == null) continue;
      const at = Date.parse(r.cap || "") || null;
      const devise = deviseAutre(r.main) || deviseAutre(r.balance) || deviseAutre(r.escrow) || deviseAutre(r.pending);
      parUid[uid] = devise ? { dispo: null, attente: null, at, devise, lignesMois: [] } : { dispo, attente, at, lignesMois: Array.isArray(r.lignes) ? r.lignes : [] };
    }
    const lignes = comptes.map((c) => {
      const uid = String(c.uid);
      const p = parUid[uid];
      const exclu = !!ecarte(uid);
      if (!p) return { uid, nom: c.nom || uid, dispo: null, attente: null, at: null, vieux: false, jamais: true, exclu };
      return { uid, nom: c.nom || uid, dispo: p.dispo, attente: p.attente, at: p.at, vieux: !(p.at && maintenant - p.at <= PM_FRAIS_MS), jamais: false, exclu, ...p.devise ? { devise: p.devise } : {} };
    });
    const dedans = lignes.filter((l) => !l.exclu && !l.devise);
    const lusTous = dedans.filter((l) => !l.jamais), lus = lusTous.filter((l) => estRecent(l, maintenant)), incomplet = lus.length < dedans.length;
    for (const l of lusTous) if (!lus.includes(l)) l.ancien = true;
    const somme2 = (k) => lus.some((l) => l[k] != null) ? Math.round(lus.reduce((s, l) => s + (l[k] || 0), 0) * 100) / 100 : null;
    const total = {
      dispo: total0(somme2("dispo"), incomplet),
      attente: total0(somme2("attente"), incomplet),
      anciens: lusTous.filter((l) => l.ancien).map((l) => l.nom),
      lus: lus.length,
      sur: dedans.length,
      manque: dedans.filter((l) => l.jamais).map((l) => l.nom),
      vieux: lusTous.filter((l) => l.vieux).map((l) => l.nom),
      exclus: lignes.filter((l) => l.exclu).map((l) => l.nom),
      autreDevise: lignes.filter((l) => !l.exclu && l.devise).map((l) => `${l.nom} (${l.devise})`)
    };
    const nomDe = Object.fromEntries(comptes.map((c) => [String(c.uid), c.nom || String(c.uid)]));
    const vus = /* @__PURE__ */ new Set(), virements = [];
    const ajouter = (uid, l, quoi) => {
      if (!l || typeof l !== "object" || !(uid in nomDe)) return;
      const estVirement = quoi === "releve" ? l.quoi === "payout" : l.entity_type === "payout";
      if (!estVirement) return;
      const m = quoi === "releve" ? typeof l.montant === "number" ? l.montant : null : deviseAutre(l.amount) ? null : montant(l.amount);
      const d = Date.parse(l.date || "");
      if (m == null || !isFinite(d)) return;
      const k = uid + "|" + (l.id != null ? String(l.id) : d + "|" + m);
      if (vus.has(k)) return;
      vus.add(k);
      virements.push({ uid, nom: nomDe[uid], date: d, montant: Math.abs(m), enCours: quoi === "releve" ? l.attente === true : l.pending === true, exclu: !!ecarte(uid) });
    };
    for (const r of Array.isArray(releves) ? releves : []) {
      const uid = uidDe(r && r.id, /^harvest_(\d+)_releve_/);
      for (const l of Array.isArray(r && r.lignes) ? r.lignes : []) ajouter(uid, l, "releve");
    }
    for (const uid of Object.keys(parUid)) for (const l of parUid[uid].lignesMois) ajouter(uid, l, "mois");
    virements.sort((a, b) => b.date - a.date);
    return { etat: "lu", lignes, total, virements, virementsPasSu: releves === null };
  }

  // src/periodeLue.js
  var _f = null;
  var moisLu = (t) => {
    const n = Number(t);
    if (!(n > 0)) return "";
    try {
      return (_f || (_f = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }))).format(new Date(n)).slice(0, 7);
    } catch (_) {
      return "";
    }
  };
  var zeroPasSuPeriode = (valeur, luDepuis, periode) => Number(valeur) === 0 && /^\d{4}-\d{2}$/.test(String(luDepuis || "")) && String(luDepuis).slice(0, String(periode).length) < String(periode);

  // src/rolesComptes.js
  var CLE_ROLES_COMPTES = "vrm_roles_comptes";
  var ROLES_COMPTE = Object.freeze(["vente", "achats", "perso"]);
  function comptesPersonnels(regle) {
    const o = regle && typeof regle === "object" && !Array.isArray(regle) ? regle : {};
    return new Set(Object.keys(o).filter((u) => /^\d{1,20}$/.test(u) && o[u] === "perso"));
  }
  function comptesHorsTotaux(caches, regle) {
    const s = new Set([...caches || []].map(String));
    for (const u of comptesPersonnels(regle)) s.add(u);
    return s;
  }
  var CLES_HORS_TOTAUX = Object.freeze(["vinted_accounts_hidden", CLE_ROLES_COMPTES]);

  // src/ventesJours.js
  var jourVente = (t) => {
    if (t == null || t === "") return "";
    if (typeof t === "number" && !(Number.isFinite(t) && t > 0)) return "";
    return jourParis(t);
  };

  // src/factureAchat.js
  var MAX_OCTETS = 4 * 1024 * 1024;
  var MAX_DATAURL = 3 * 1024 * 1024;
  var propre = (x) => String(x == null ? "" : x).replace(/[^\w-]/g, "").slice(0, 64);
  function cleFacture(genre, id) {
    const g = genre === "hors" ? "hors" : genre === "tx" ? "tx" : "";
    const i = propre(id);
    return g && i ? `${g}_${i}` : "";
  }
  function cleFactureLigne(ligne) {
    if (!ligne) return "";
    const id = String(ligne.id || "");
    return id.startsWith("hors:") ? cleFacture("hors", id.slice(5)) : cleFacture("tx", ligne.reference || "");
  }
  function mentionFacture(ligne, factures) {
    if (!ligne || !factures) return "";
    const cle = cleFactureLigne(ligne);
    const f = cle ? factures[cle] : null;
    return f ? `facture jointe${f.nom ? ` (${f.nom})` : ""}` : "";
  }

  // src/statsVentes.js
  var J = 864e5;
  var arrondi2 = (x) => Math.round(x * 100) / 100;
  var valide = (l) => l && isFinite(l.ts) && l.ts > 0 && isFinite(Number(l.eur));
  var margesPar = (lignes, cle) => {
    if (!Array.isArray(lignes)) return null;
    const par = {};
    let n = 0, nCout = 0, sansCle = 0;
    for (const l of lignes) {
      if (!valide(l)) continue;
      const k = String(cle(l) || "").trim();
      n += 1;
      const connu = l.achat != null && isFinite(Number(l.achat));
      if (connu) nCout += 1;
      if (!k) {
        sansCle += 1;
        continue;
      }
      const g = par[k] || (par[k] = { k, n: 0, ca: 0, nCout: 0, caCouvert: 0, cout: 0, frais: 0, fraisInconnus: 0 });
      const v = Math.round(Number(l.eur) * 100);
      g.n += 1;
      g.ca += v;
      if (connu) {
        g.nCout += 1;
        g.caCouvert += v;
        g.cout += Math.round(Number(l.achat) * 100);
        if (l.frais == null || !isFinite(Number(l.frais))) g.fraisInconnus += 1;
        else g.frais += Math.round(Number(l.frais) * 100);
      }
    }
    const groupes = Object.values(par).map((g) => {
      const brut = g.nCout ? (g.caCouvert - g.cout) / 100 : null;
      return {
        k: g.k,
        n: g.n,
        ca: g.ca / 100,
        nCout: g.nCout,
        caCouvert: g.caCouvert / 100,
        cout: g.cout / 100,
        brut,
        net: brut == null || g.fraisInconnus ? null : (g.caCouvert - g.cout - g.frais) / 100,
        marge: brut == null || !g.caCouvert ? null : Math.round(brut / (g.caCouvert / 100) * 1e3) / 10,
        parPaire: brut == null ? null : arrondi2(brut / g.nCout)
      };
    }).sort((a, b) => b.n - a.n || b.ca - a.ca || (a.k < b.k ? -1 : 1));
    return { n, nCout, sansCle, groupes };
  };
  var resumeJours = (js) => {
    if (!js.length) return { nDelai: 0, moyenne: null, mediane: null };
    const s = js.slice().sort((a, b) => a - b);
    const med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    return { nDelai: s.length, moyenne: Math.round(s.reduce((a, b) => a + b, 0) / s.length * 10) / 10, mediane: Math.round(med * 10) / 10 };
  };
  var delaisPar = (lignes, cle) => {
    if (!Array.isArray(lignes)) return null;
    const par = {}, tous = [];
    let n = 0;
    for (const l of lignes) {
      if (!l || !isFinite(l.ts)) continue;
      n += 1;
      const k = String(cle(l) || "").trim();
      const g = k ? par[k] || (par[k] = { k, n: 0, js: [] }) : null;
      if (g) g.n += 1;
      const e = Number(l.enLigne);
      if (l.enLigne == null || !isFinite(e) || e <= 0 || l.ts < e) continue;
      const j = (l.ts - e) / J;
      tous.push(j);
      if (g) g.js.push(j);
    }
    const groupes = Object.values(par).map((g) => ({ k: g.k, n: g.n, ...resumeJours(g.js) })).sort((a, b) => b.nDelai - a.nDelai || b.n - a.n || (a.k < b.k ? -1 : 1));
    return { n, ...resumeJours(tous), groupes };
  };

  // src/vraiBenefice.js
  var nombreOuNull = (x) => x == null || x === "" || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100) / 100;
  function beneficeReleve(r) {
    if (!Array.isArray(r)) return null;
    const eur = nombreOuNull(r[4]);
    if (eur == null) return null;
    const achat = nombreOuNull(r[5]);
    const frais = r[6] === null ? null : nombreOuNull(r[6]);
    const g = margesPar([{ ts: Number(r[3]) || 1, eur, achat, frais }], () => "v");
    return g && g.groupes[0] && g.groupes[0].net != null ? g.groupes[0].net : null;
  }

  // src/exportComptable.js
  var dit = (cle, fr, v) => {
    const f = typeof globalThis !== "undefined" ? globalThis.__vrmTrOu : null;
    return typeof f === "function" ? f(cle, fr, v) : v ? String(fr).replace(/\{(\w+)\}/g, (m, k) => k in v ? String(v[k]) : m) : fr;
  };
  function bornesPeriode(periode) {
    const yms = moisDePeriode(periode);
    if (!yms.length) return null;
    const [y0, m0] = yms[0].split("-").map(Number), [y1, m1] = yms[yms.length - 1].split("-").map(Number);
    return { periodStart: new Date(y0, m0 - 1, 1), periodEnd: new Date(y1, m1, 0), yms };
  }
  var nomFichierExport = (periode, ext) => `Export-comptable-${periode}.${ext}`;
  var DATE_PAS_LUE = { Leboncoin: "pas captée (datée à la vente)", eBay: "non transmise (datée à la commande)" };
  var RAISON_URSSAF = {
    particulier: "URSSAF non calculée : un particulier n’a rien à déclarer à l’URSSAF",
    societe: "URSSAF non calculée : en société, cotisations et impôts ne se calculent pas sur le chiffre d’affaires",
    marge: "URSSAF non calculée : au régime de la marge, VRM ne calcule pas de cotisation",
    null: "URSSAF non calculée : choisis ton statut (la question est en haut de Comptabilité)"
  };
  var raisonUrssaf = (regime) => regime === "micro" ? "" : RAISON_URSSAF[regime] || RAISON_URSSAF.null;
  var cleReleve = (l) => Array.isArray(l) && l[2] != null && String(l[2]) !== "" ? l[0] === "Vinted" ? "vinted:" + l[2] : String(l[2]) : "";
  function indexReleve(lignes) {
    if (!Array.isArray(lignes)) return null;
    const m = /* @__PURE__ */ new Map();
    for (const l of lignes) {
      const k = cleReleve(l);
      if (!k) continue;
      m.set(k, m.has(k) ? null : l);
    }
    return m;
  }
  var nombreOuNull2 = (x) => x == null || x === "" || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100) / 100;
  function detailVenteReleve(r, plateforme) {
    if (!Array.isArray(r)) return { prixVente: null, achat: null, fraisNotes: null, port: null, benefice: null };
    const det = Array.isArray(r[11]) && r[11].length === 4 ? r[11] : null;
    const fraisNotes = r[6] === null ? null : nombreOuNull2(r[6]);
    const achat = nombreOuNull2(r[5]);
    const prixVente = plateforme === "eBay" ? null : nombreOuNull2(r[4]);
    const benefice = beneficeReleve(r);
    const port = det && Number.isSafeInteger(det[1]) ? det[1] / 100 : null;
    return { prixVente, achat, fraisNotes, port, benefice };
  }
  var cleN = (n) => {
    const s = String(n == null ? "" : n).trim().toUpperCase().replace(/[\s\-_.]/g, "");
    return /^\d+$/.test(s) ? String(parseInt(s, 10)) : s.replace(/^([A-Z]+)0+(?=\d+$)/, "$1");
  };
  function indexAchatsParNum(lignes) {
    if (!Array.isArray(lignes)) return null;
    const m = /* @__PURE__ */ new Map();
    for (const a of lignes) {
      if (!a || !a.num) continue;
      for (const n of String(a.num).split("+").map(cleN).filter(Boolean)) m.set(n, m.has(n) && m.get(n) !== a ? null : a);
    }
    return m;
  }
  function achatDeVente(num, idx) {
    const k = cleN(num);
    if (!k || !idx) return null;
    const a = idx.get(k);
    if (!a || a.plateforme !== "Vinted" || !a.reference) return null;
    return { reference: String(a.reference), recu: a.source === "recu" };
  }
  var HORS_EURO = /^(devise|autre devise)\b/i;
  function preleveDit(precompte, aPayer, taux) {
    if (!precompte || !precompte.concerne || !(precompte.couvertC > 0) || precompte.etat === "encours" || precompte.etat === "incoherent" || typeof aPayer !== "function") return null;
    return { lu: precompte.dejaPayeC == null ? null : precompte.dejaPayeC / 100, estime: precompte.estimeC == null ? null : precompte.estimeC / 100, reste: aPayer(precompte.resteC / 100, taux), auMoins: precompte.aVerifierC > 0 };
  }
  function lignesPreleve(p) {
    if (!p) return [];
    const L = [];
    if (p.lu != null) L.push([dit("t7.exp.preleve", "Déjà prélevé par les plateformes"), eurosTexte(p.lu), "preleve"]);
    if (p.estime == null || p.estime > 0) L.push([dit("t7.exp.preleveEst", "Déjà prélevé par les plateformes (estimé)"), p.estime == null ? "—" : eurosTexte(p.estime), "preleve-estime"]);
    L.push([dit("t7.exp.resteAPayer", "Reste à payer toi-même (estimé)"), `${p.auMoins ? "au moins " : ""}${eurosTexte(p.reste)}`, "reste-a-payer"]);
    return L;
  }
  function donneesExportComptable({ periode, recettes = null, achats = null, ligne = null, regime = null, taux = null, montantPeriode, aPayer, libelleRegime = (r) => String(r || ""), entreprise = null, maintenant = Date.now(), factures = null, compta, releve, achatsRef = null, precompte = null } = {}) {
    if (!PERIODE_OK.test(String(periode || ""))) return null;
    const bornes = bornesPeriode(periode);
    const ymNow = moisParis(maintenant);
    const micro = regime === "micro";
    const lu = ligne && Array.isArray(ligne.mois);
    const caParMois = lu ? bornes.yms.filter((ym) => ym <= ymNow).map((ym) => {
      const m = ligne.mois.find((x) => x && x.ym === ym);
      const ca = m ? valeurSue(m.ca) : 0;
      return { ym, mois: libellePeriode(ym), n: m ? Number(m.n != null ? m.n : m.count) || 0 : 0, ca, urssaf: ca != null && micro && typeof aPayer === "function" ? aPayer(ca, taux) : null, declare: !!(m && m.declare) };
    }) : null;
    const tot = lu && typeof montantPeriode === "function" ? montantPeriode(bornes, ligne, taux) : { ca: null, apayer: null, partiel: false };
    const caDeclare = tot && tot.ca != null ? tot.ca : null;
    const partielCa = !!(tot && tot.partiel);
    const urssaf = micro && caDeclare != null ? tot.apayer != null ? tot.apayer : typeof aPayer === "function" ? aPayer(caDeclare, taux) : null : null;
    const idxR = releve === void 0 ? void 0 : indexReleve(releve);
    const idxA = indexAchatsParNum(achatsRef);
    const detail = (l) => {
      if (idxR === void 0) return {};
      const d = detailVenteReleve(idxR ? idxR.get(String(l.id)) : null, l.plateforme);
      const a = achatDeVente(l.num, idxA);
      if (!l.num && d.achat == null) {
        d.fraisNotes = null;
        d.port = null;
      }
      return { ...d, refAchat: a ? a.reference : "", recuAchat: !!(a && a.recu) };
    };
    const estHorsEuro = (l) => HORS_EURO.test(String(l.raison || ""));
    const horsEuroL = recettes ? [...recettes.lignes, ...recettes.horsPeriode].filter(estHorsEuro) : null;
    const ventes = recettes ? recettes.lignes.filter((l) => !estHorsEuro(l)).map((l) => ({
      id: l.id,
      dateVente: l.tsVente != null ? jourFr(l.tsVente) : "",
      dateVersement: l.tsVersement != null ? jourFr(l.tsVersement) : DATE_PAS_LUE[l.plateforme] || "",
      plateforme: l.plateforme,
      compte: l.compte,
      num: l.num,
      reference: l.reference,
      titre: l.titre,
      montant: l.montant,
      note: l.raison || "",
      // (11 nov.) Les frais LUS de la plateforme (eBay) ; null = pas su (jamais 0).
      frais: Number.isFinite(l.frais) ? l.frais : null,
      // (27 nov.) Le mois où elle COMPTE (sa déclaration s'il y en a une) et ce que le registre dit d'elle.
      ym: l.ym || "",
      declaree: !!l.declaree,
      ymVers: l.ymVers || "",
      apres: !!l.apres,
      dateCompte: l.date || "",
      ...detail(l)
    })) : null;
    const aDater = recettes ? recettes.horsPeriode.filter((l) => !estHorsEuro(l)).map((l) => ({
      id: l.id,
      dateVente: l.tsVente != null ? jourFr(l.tsVente) : "",
      plateforme: l.plateforme,
      compte: l.compte,
      num: l.num,
      reference: l.reference,
      titre: l.titre,
      montant: l.montant,
      note: l.raison || "à dater"
    })) : null;
    const horsEuro = horsEuroL ? horsEuroL.map((l) => ({ id: l.id, dateVente: l.tsVente != null ? jourFr(l.tsVente) : "", plateforme: l.plateforme, compte: l.compte, num: l.num, reference: l.reference, titre: l.titre, devise: String(l.raison || "").replace(/^(autre )?devise\s*/i, "") || "autre devise" })) : null;
    const avecBenef = ventes && idxR !== void 0 ? ventes.filter((v) => v.benefice != null) : null;
    const beneficeVentes = avecBenef && avecBenef.length ? Math.round(avecBenef.reduce((t, v) => t + Math.round(v.benefice * 100), 0)) / 100 : null;
    const achatsL = achats ? achats.lignes.map((l) => ({
      id: l.id,
      date: l.date,
      plateforme: l.plateforme,
      fournisseur: l.compte || l.fournisseur || "",
      reference: l.reference,
      num: l.num,
      titre: l.titre,
      saisi: l.saisi == null ? null : l.saisi,
      lu: l.source === "saisi" ? null : l.montant,
      sourceLue: l.source === "recu" ? "reçu Vinted" : l.source === "article" ? "article seul (sans port ni frais)" : l.source === "site" ? "total payé lu sur " + (l.plateforme || "le site") : "",
      note: l.raison || "",
      facture: mentionFacture(l, factures),
      // (11 nov.) La clé de SA facture jointe (le zip la range) ; '' = aucune.
      factureCle: factures && cleFactureLigne(l) && factures[cleFactureLigne(l)] ? cleFactureLigne(l) : ""
    })) : null;
    const sansCout = achatsL ? achatsL.filter((l) => l.saisi == null).length : null;
    const coutSaisi = !achatsL || achatsL.length && sansCout === achatsL.length ? null : Math.round(achatsL.reduce((t, l) => t + (l.saisi == null ? 0 : Math.round(l.saisi * 100)), 0)) / 100;
    const nonComptees = lu && ligne.nonComptees && Number(ligne.nonComptees.n) > 0 ? Number(ligne.nonComptees.n) : 0;
    const dep = depensesPeriode(compta, bornes);
    const parPlateforme = recuParPlateforme(ventes);
    return {
      periode: String(periode),
      libelle: libellePeriode(periode),
      etabliLe: jourFr(maintenant),
      entreprise: entreprise && String(entreprise.nom || "").trim() ? { nom: String(entreprise.nom).trim(), siret: String(entreprise.siret || "").trim() } : null,
      regime: regime == null ? null : regime,
      regimeTexte: libelleRegime(regime),
      taux: micro ? taux : null,
      raisonUrssaf: raisonUrssaf(regime),
      caParMois,
      caDeclare,
      partielCa,
      urssaf,
      ligneLue: !!lu,
      preleve: micro ? preleveDit(precompte, aPayer, taux) : null,
      ventes,
      nVentes: ventes ? ventes.length : null,
      totalVentes: recettes ? recettes.total : null,
      ventesCompletes: recettes ? recettes.complet : false,
      manqueVentes: recettes ? recettes.manque : [],
      sansMontantVentes: recettes ? recettes.sansMontant - recettes.lignes.filter(estHorsEuro).length : 0,
      horsEuro,
      nHorsEuro: horsEuro ? horsEuro.length : null,
      detaille: idxR !== void 0,
      releveLu: !!idxR,
      beneficeVentes,
      nBenefice: avecBenef ? avecBenef.length : null,
      aDater,
      nADater: aDater ? aDater.length : null,
      achats: achatsL,
      nAchats: achatsL ? achatsL.length : null,
      sansCout,
      coutSaisi,
      manqueAchats: achats ? achats.manque : [],
      nonComptees,
      depenses: dep ? dep.lignes : null,
      nDepenses: dep ? dep.lignes.length : null,
      totalDepenses: dep ? dep.total : null,
      fixesNonDetailles: dep ? dep.fixes : 0,
      aboTarifActuel: dep ? dep.aboTarifActuel : 0,
      parPlateforme
    };
  }
  var DANS = (iso2, b) => /^\d{4}-\d{2}-\d{2}/.test(String(iso2 || "")) && Array.isArray(b.yms) && b.yms.includes(String(iso2).slice(0, 7));
  function depensesPeriode(compta, bornes) {
    if (!compta || typeof compta !== "object" || Array.isArray(compta) || !bornes) return null;
    const lignes = [];
    let illisibles = 0;
    const prendre = (x, sorte) => {
      if (!x || typeof x !== "object" || !DANS(x.date, bornes)) return;
      const m = Number(x.montant);
      if (!Number.isFinite(m) || m <= 0) {
        illisibles++;
        return;
      }
      lignes.push({ date: jourFr(Date.parse(String(x.date).slice(0, 10) + "T12:00:00")), iso: String(x.date).slice(0, 10), sorte, categorie: String(x.cat || ""), libelle: String(x.libelle || x.nom || "").trim(), montant: Math.round(m * 100) / 100, ticket: !!x.ticket });
    };
    for (const x of Array.isArray(compta.depenses) ? compta.depenses : []) prendre(x, "depense");
    for (const x of Array.isArray(compta.packs) ? compta.packs : []) prendre(x, "pack");
    let aboTarifActuel = 0, aboSansDebut = 0;
    const yms = Array.isArray(bornes.yms) ? bornes.yms.slice().sort() : [];
    for (const a of Array.isArray(compta.abonnements) ? compta.abonnements : []) {
      if (!a || typeof a !== "object") continue;
      if (!/^\d{4}-\d{2}/.test(String(a.debut || ""))) {
        aboSansDebut++;
        continue;
      }
      const dans = yms.length ? echeancesDe(a, yms[yms.length - 1]).filter((ym) => yms.includes(ym)) : [];
      if (!dans.length) continue;
      const date = !historiqueConnu(a);
      let pris = false;
      for (const ym of dans) {
        const m = montantDuMois(a, ym);
        if (m == null || !(m > 0)) {
          illisibles++;
          continue;
        }
        pris = true;
        lignes.push({ date: jourFr(Date.parse(ym + "-01T12:00:00")), iso: ym + "-01", sorte: "abonnement", categorie: a.periode === "an" ? "annuel" : "mensuel", libelle: String(a.libelle || a.nom || "").trim() + (date ? " (tarif actuel)" : ""), montant: m, ticket: false });
      }
      if (pris && date) aboTarifActuel++;
    }
    lignes.sort((a, b) => a.iso.localeCompare(b.iso));
    const total = Math.round(lignes.reduce((t, l) => t + Math.round(l.montant * 100), 0)) / 100;
    const fixes = (Array.isArray(compta.fixes) ? compta.fixes.length : 0) + aboSansDebut;
    return { lignes, total, fixes, illisibles, aboTarifActuel };
  }
  function recuParPlateforme(ventes) {
    if (!Array.isArray(ventes)) return null;
    const G = /* @__PURE__ */ new Map();
    for (const v of ventes) {
      const k = String(v.plateforme || "") || "—";
      const g = G.get(k) || { plateforme: k, n: 0, montant: 0, sansMontant: 0, frais: 0, fraisLus: 0 };
      g.n++;
      if (v.montant == null || !Number.isFinite(Number(v.montant))) g.sansMontant++;
      else g.montant = Math.round((g.montant + Number(v.montant)) * 100) / 100;
      if (Number.isFinite(v.frais)) {
        g.frais = Math.round((g.frais + v.frais) * 100) / 100;
        g.fraisLus++;
      }
      G.set(k, g);
    }
    for (const g of G.values()) if (g.sansMontant === g.n) g.montant = null;
    return [...G.values()].sort((a, b) => (b.montant || 0) - (a.montant || 0) || a.plateforme.localeCompare(b.plateforme));
  }
  function resumeExport(d) {
    const L = [];
    L.push(["Statut", d.regimeTexte || "—", "statut"]);
    L.push(["Ventes reçues sur la période", d.nVentes == null ? "—" : String(d.nVentes), "n-ventes"]);
    L.push(["Montant reçu de ces ventes", d.totalVentes == null ? "—" : `${d.ventesCompletes ? "" : "au moins "}${eurosTexte(d.totalVentes)}`, "total-ventes"]);
    L.push(["CA déclaré (au jour où l’argent est reçu)", d.caDeclare == null ? "—" : `${d.partielCa ? "au moins " : ""}${eurosTexte(d.caDeclare)}`, "ca"]);
    if (d.regime === "micro") L.push([`URSSAF à payer (${String(d.taux).replace(".", ",")} %)`, d.urssaf == null ? "—" : `${d.partielCa ? "au moins " : ""}${eurosTexte(d.urssaf)}`, "urssaf"], ...lignesPreleve(d.preleve));
    else L.push(["URSSAF", "non calculée", "urssaf"]);
    if (d.detaille) L.push(["Bénéfice de ces ventes (avant URSSAF et dépenses)", d.beneficeVentes == null ? "—" : `${eurosTexte(d.beneficeVentes)}${d.nBenefice < d.nVentes ? ` · ${d.nBenefice} sur ${d.nVentes}` : ""}`, "benefice"]);
    L.push(["Achats de la période", d.nAchats == null ? "—" : String(d.nAchats), "n-achats"]);
    if (d.nDepenses !== void 0) L.push(["Dépenses notées et abonnements", d.totalDepenses == null ? "—" : `${eurosTexte(d.totalDepenses)} · ${d.nDepenses} ligne${d.nDepenses > 1 ? "s" : ""}`, "depenses"]);
    L.push(["Coût d’achat saisi", d.coutSaisi == null ? "—" : `${d.sansCout ? "au moins " : ""}${eurosTexte(d.coutSaisi)}${d.sansCout ? ` · ${d.nAchats - d.sansCout} sur ${d.nAchats}` : ""}`, "cout"]);
    return L;
  }
  function couvertureExport(d) {
    const L = [];
    if (d.sansCout) L.push(`${d.sansCout} achat${d.sansCout > 1 ? "s" : ""} sans coût saisi`);
    if (d.nADater) L.push(`${d.nADater} vente${d.nADater > 1 ? "s" : ""} à dater (sans date de réception : dans aucun mois)`);
    if (d.nHorsEuro) L.push(`${d.nHorsEuro} vente${d.nHorsEuro > 1 ? "s" : ""} dans une autre devise : écartée${d.nHorsEuro > 1 ? "s" : ""}, jamais convertie${d.nHorsEuro > 1 ? "s" : ""} (listée${d.nHorsEuro > 1 ? "s" : ""} à part)`);
    if (d.detaille && d.nVentes && d.nBenefice < d.nVentes) L.push(`${d.nVentes - d.nBenefice} vente${d.nVentes - d.nBenefice > 1 ? "s" : ""} sans bénéfice calculé (prix d’achat ou frais pas sus)`);
    if (d.detaille && !d.releveLu) L.push("détail des ventes pas lu (prix d’achat, frais) : ouvre Ventes une fois");
    if (d.sansMontantVentes) L.push(`${d.sansMontantVentes} vente${d.sansMontantVentes > 1 ? "s" : ""} au montant pas lu`);
    if (d.nonComptees) L.push(`${d.nonComptees} vente${d.nonComptees > 1 ? "s" : ""} comptée${d.nonComptees > 1 ? "s" : ""} nulle part (montant pas lu)`);
    if (!d.ligneLue) L.push("CA déclaré pas encore calculé : ouvre Ventes une fois");
    for (const m of [...d.manqueVentes || [], ...d.manqueAchats || []]) L.push(`pas lu : ${m}`);
    if (d.nDepenses === null) L.push("dépenses notées pas lues (Comptabilité)");
    if (d.fixesNonDetailles) L.push(d.fixesNonDetailles > 1 ? dit("t7.exp.fixes.n", "{n} coûts fixes sans date : pas détaillés ici (historique pas connu, voir Comptabilité)", { n: d.fixesNonDetailles }) : dit("t7.exp.fixes.1", "{n} coût fixe sans date : pas détaillé ici (historique pas connu, voir Comptabilité)", { n: d.fixesNonDetailles }));
    if (d.aboTarifActuel) L.push(d.aboTarifActuel > 1 ? dit("t7.exp.abo.n", "{n} abonnements au tarif actuel : aucun nouveau prix noté (Comptabilité → Abonnements)", { n: d.aboTarifActuel }) : dit("t7.exp.abo.1", "{n} abonnement au tarif actuel : aucun nouveau prix noté (Comptabilité → Abonnements)", { n: d.aboTarifActuel }));
    for (const g of d.parPlateforme || []) if (g.sansMontant) L.push(`${g.plateforme} : ${g.sansMontant} vente${g.sansMontant > 1 ? "s" : ""} reçue${g.sansMontant > 1 ? "s" : ""} au montant pas lu`);
    if (d.raisonUrssaf) L.push(d.raisonUrssaf);
    if (d.totalVentes != null && d.caDeclare != null && Math.round(d.totalVentes * 100) !== Math.round(d.caDeclare * 100)) L.push("Ventes listées et CA déclaré diffèrent (vente déclarée dans un autre mois, ou Ventes relu depuis)");
    return L;
  }
  var refAchatTexte = (v) => v.refAchat ? `${v.refAchat}${v.recuAchat ? " (reçu Vinted)" : ""}` : "";
  var noteVente = (v) => [v.note, v.declaree && v.ymVers && v.ymVers !== v.ym ? `déclarée en ${libellePeriode(v.ym)}` : "", v.apres ? "à régulariser (mois déjà déclaré)" : ""].filter(Boolean).join(" · ");
  var nbT = (x) => x == null || !Number.isFinite(Number(x)) ? "" : (Math.round(Number(x) * 100) / 100).toFixed(2).replace(".", ",");
  var cel = (v) => {
    const s = sansFormule(String(v == null ? "" : v).replace(/[  ]/g, " "));
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  function csvExportComptable(d) {
    const L = [];
    L.push([`Export comptable — ${d.libelle}`]);
    if (d.entreprise) {
      L.push([d.entreprise.nom]);
      if (d.entreprise.siret) L.push([`SIRET ${d.entreprise.siret}`]);
    }
    L.push([`Établi le ${d.etabliLe} par VRM`]);
    L.push([]);
    L.push(["RÉSUMÉ"]);
    for (const [k, v] of resumeExport(d)) L.push([k, v]);
    const cv = couvertureExport(d);
    if (cv.length) {
      L.push([]);
      L.push(["CE QUI MANQUE"]);
      for (const c of cv) L.push([c]);
    }
    L.push([]);
    L.push(["CA DÉCLARÉ PAR MOIS (au jour où l’argent est reçu)"]);
    L.push(["Mois", "Ventes", "CA déclaré (€)", d.regime === "micro" ? "URSSAF à payer (€)" : "URSSAF", "Noté déclaré"]);
    if (d.caParMois) for (const m of d.caParMois) L.push([m.mois, String(m.n), nbT(m.ca), d.regime === "micro" ? nbT(m.urssaf) : "non calculée", m.declare ? "oui" : ""]);
    else L.push(["—", "CA déclaré pas encore calculé : ouvre Ventes une fois"]);
    L.push(["Total", "", nbT(d.caDeclare), d.regime === "micro" ? nbT(d.urssaf) : "", ""]);
    L.push([]);
    L.push(["VENTES REÇUES SUR LA PÉRIODE"]);
    L.push(["Date de vente", "Date de réception", "Plateforme", "Compte", "N°", "Référence", "Titre", "Prix de vente (€)", "Montant reçu (€)", "Frais lus (€)", "Frais notés (€)", "Prix d’achat (€)", "dont port (€)", "Bénéfice (€)", "Réf. achat", "Note"]);
    if (d.ventes) {
      for (const v of d.ventes) L.push([v.dateVente, v.dateVersement, v.plateforme, v.compte, v.num, v.reference, v.titre, nbT(v.prixVente), nbT(v.montant), nbT(v.frais), nbT(v.fraisNotes), nbT(v.achat), nbT(v.port), nbT(v.benefice), refAchatTexte(v), noteVente(v)]);
      L.push(["", "", "", "", "", "", "Total", "", nbT(d.totalVentes), "", "", "", "", nbT(d.beneficeVentes), "", [d.ventesCompletes ? "" : "au moins", d.detaille && d.nBenefice != null && d.nBenefice < d.nVentes ? `bénéfice sur ${d.nBenefice} vente${d.nBenefice > 1 ? "s" : ""} sur ${d.nVentes}` : ""].filter(Boolean).join(" · ")]);
    } else L.push(["—", "ventes pas lues"]);
    L.push([]);
    L.push(["REÇU PAR PLATEFORME (ventes reçues sur la période)"]);
    L.push(["Plateforme", "Ventes reçues", "Montant reçu (€)", "Frais lus (€)", "Note"]);
    if (d.parPlateforme) for (const g of d.parPlateforme) L.push([g.plateforme, String(g.n), nbT(g.montant), g.fraisLus ? nbT(g.frais) : "", [g.sansMontant ? `au moins (${g.sansMontant} montant${g.sansMontant > 1 ? "s" : ""} pas lu${g.sansMontant > 1 ? "s" : ""})` : "", g.fraisLus && g.fraisLus < g.n ? `frais lus sur ${g.fraisLus} vente${g.fraisLus > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ")]);
    else L.push(["—", "ventes pas lues"]);
    L.push([]);
    L.push(["VENTES À DATER (sans date de réception : dans aucun mois)"]);
    L.push(["Date de vente", "Plateforme", "Compte", "N°", "Référence", "Titre", "Montant reçu (€)", "Note"]);
    if (d.aDater) for (const v of d.aDater) L.push([v.dateVente, v.plateforme, v.compte, v.num, v.reference, v.titre, nbT(v.montant), v.note]);
    else L.push(["—"]);
    L.push([]);
    L.push(["VENTES DANS UNE AUTRE DEVISE (écartées, jamais converties)"]);
    L.push(["Date de vente", "Plateforme", "Compte", "N°", "Référence", "Titre", "Devise"]);
    if (d.horsEuro && d.horsEuro.length) for (const v of d.horsEuro) L.push([v.dateVente, v.plateforme, v.compte, v.num, v.reference, v.titre, v.devise]);
    else L.push([d.horsEuro ? "aucune" : "—"]);
    L.push([]);
    L.push(["ACHATS DE LA PÉRIODE"]);
    L.push(["Date", "Plateforme", "Compte ou fournisseur", "Référence", "N°", "Article", "Coût saisi (€)", "Montant lu (€)", "Montant lu sur", "Note"]);
    if (d.achats) {
      for (const a of d.achats) L.push([a.date, a.plateforme, a.fournisseur, a.reference, a.num, a.titre, nbT(a.saisi), nbT(a.lu), a.sourceLue, [a.saisi == null ? a.note || "coût pas saisi" : a.note, a.facture].filter(Boolean).join(" · ")]);
      L.push(["", "", "", "", "", "Total saisi", nbT(d.coutSaisi), "", "", d.sansCout ? `${d.sansCout} sans coût` : ""]);
    } else L.push(["—", "achats pas lus"]);
    if (d.nDepenses !== void 0) {
      L.push([]);
      L.push(["DÉPENSES NOTÉES ET ABONNEMENTS DE LA PÉRIODE (Comptabilité)"]);
      L.push(["Date", "Sorte", "Catégorie", "Libellé", "Montant (€)", "Ticket joint"]);
      if (d.depenses) {
        for (const x of d.depenses) L.push([x.date, x.sorte === "pack" ? "pack" : x.sorte === "abonnement" ? "abonnement" : "dépense", x.categorie, x.libelle, nbT(x.montant), x.ticket ? "oui" : ""]);
        L.push(["", "", "", "Total", nbT(d.totalDepenses), ""]);
      } else L.push(["—", "dépenses pas lues"]);
    }
    return "\uFEFF" + L.map((r) => r.map(cel).join(";")).join("\r\n") + "\r\n";
  }
  var nomFichierImport = (periode) => `Ventes-${periode}-import.csv`;
  var ENTETE_IMPORT = ["Date", "Date de vente", "Pièce", "Libellé", "Plateforme", "Compte", "N°", "Prix de vente", "Montant reçu", "Frais plateforme", "Frais notés", "Prix d’achat", "Port", "Bénéfice", "Réf. achat", "Devise"];
  function lignesImport(d) {
    return (d && d.ventes ? d.ventes : []).filter((v) => v.montant != null && /^\d{2}\/\d{2}\/\d{4}$/.test(v.dateCompte || ""));
  }
  function csvImportComptable(d) {
    const L = [ENTETE_IMPORT];
    for (const v of lignesImport(d)) {
      const lib = [`Vente ${v.plateforme}`, v.num ? `N°${v.num}` : "", v.titre].filter(Boolean).join(" · ");
      L.push([v.dateCompte, v.dateVente, v.reference, lib, v.plateforme, v.compte, v.num, nbT(v.prixVente), nbT(v.montant), nbT(v.frais), nbT(v.fraisNotes), nbT(v.achat), nbT(v.port), nbT(v.benefice), v.refAchat || "", "EUR"]);
    }
    return "\uFEFF" + L.map((r) => r.map(cel).join(";")).join("\r\n") + "\r\n";
  }

  // src/statsMinCas.js
  var MIN_CAS = 3;

  // src/statsVendeur.js
  var un = (x) => Math.round(x * 10) / 10;
  var PALIERS_FAVORIS = [[0, 0, "f0"], [1, 2, "f1"], [3, 5, "f3"], [6, Infinity, "f6"]];
  function favorisEtVente(arts) {
    if (!Array.isArray(arts)) return null;
    const V = arts.filter((a) => a.plateforme === "Vinted");
    const L = V.filter((a) => a.favoris != null);
    const paliers = PALIERS_FAVORIS.map(([x, y, k]) => {
      const G = L.filter((a) => a.favoris >= x && a.favoris <= y);
      const D = delaisPar(G, () => "");
      return { k, n: G.length, mediane: D.nDelai >= MIN_CAS ? D.mediane : null, nDelai: D.nDelai };
    });
    return { n: V.length, k: L.length, moyenne: L.length >= MIN_CAS ? un(L.reduce((s, a) => s + a.favoris, 0) / L.length) : null, paliers };
  }

  // src/gestionExt/deltas.js
  var CLE_LU = "vrm_gestion_ext_lu";
  var REGLAGES_EXT = { vinted_regime: ["particulier", "micro", "societe", "marge"], vinted_urssaf_freq: ["mensuel", "trimestriel"] };
  var objet2 = (x) => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  var RE_YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  var declOk = (r) => r === null || !!r && Array.isArray(r.ids) && Number.isFinite(Number(r.ca));
  function gestesARependre(main, ext) {
    const m = objet2(main), e = objet2(ext), lu = Number(m[CLE_LU]) || 0, cles = {};
    let at = lu;
    let reg = null;
    for (const [ym, x] of Object.entries(objet2(e.d))) {
      if (!RE_YM.test(ym) || !x || !(Number(x.at) > lu) || !declOk(x.r)) continue;
      if (!reg) reg = { ...objet2(m.vrm_urssaf_declare) };
      if (x.r === null) delete reg[ym];
      else reg[ym] = x.r;
      at = Math.max(at, Number(x.at));
    }
    if (reg) cles.vrm_urssaf_declare = reg;
    for (const [k, permis] of Object.entries(REGLAGES_EXT)) {
      const x = objet2(e.g)[k];
      if (x && Number(x.at) > lu && permis.includes(x.v)) {
        cles[k] = x.v;
        at = Math.max(at, Number(x.at));
      }
    }
    return { cles, at };
  }
  function statsDuCompte(s, cible) {
    if (!s || !Array.isArray(s.v) || !s.d || !cible || !cible.site) return null;
    const noms = (cible.noms || []).map(String).filter(Boolean), vinted = cible.site === "Vinted";
    if (vinted && !noms.length) return null;
    const iS = (s.d.site || []).indexOf(cible.site), aLui = (c) => !vinted || noms.includes(String(c || ""));
    const v = iS < 0 ? [] : s.v.filter((t) => t[2] === iS && aLui((s.d.cpt || [])[t[3]])).map((t) => {
      const x = t.slice();
      x[2] = 0;
      x[3] = 0;
      return x;
    });
    const rj = {};
    for (const [k, J3] of Object.entries(objet2(s.rj))) {
      const i = k.indexOf("|");
      if (k.slice(0, i) === cible.site && aLui(k.slice(i + 1))) for (const [j, x] of Object.entries(objet2(J3))) {
        const y = rj[j] || (rj[j] = [0, 0]);
        y[0] += Number(x[0]) || 0;
        y[1] += Number(x[1]) || 0;
      }
    }
    return { d: { ...s.d, site: [cible.site], cpt: [vinted ? noms[0] : ""] }, v, coupe: s.coupe || 0, top: (Array.isArray(s.top) ? s.top : []).filter((t) => t[5] === cible.site && (!vinted || t[7] != null && aLui(t[7]))), pts: null, stock: null, tr: null, env: null, off: null, rj: s.rj ? rj : null, seul: { site: cible.site, nom: vinted ? noms[0] : "" } };
  }
  var superposerDeltas = (main, ext) => ({ ...objet2(main), ...gestesARependre(main, ext).cles });

  // src/gestionExt/publication.js
  var cleMois = (ym) => "m" + String(ym).replace("-", "_");
  var SITES = ["Vinted", "Leboncoin", "eBay", "Vestiaire", "Ailleurs"];
  var siteDe = (i) => typeof i === "number" ? SITES[i] : String(i || "");
  var deplier = (t, ym) => ({ id: t[0], plateforme: typeof t[1] === "number" ? SITES[t[1]] : t[1], ts: t[2], ym, eur: t[3], ...t[4] == null ? {} : { ca: t[4] }, frais: t[5] == null ? void 0 : t[5], dateVente: t[6] ? new Date(t[6]).toISOString() : "", declaree: String(t[7]).includes("d"), apres: String(t[7]).includes("a"), ymVers: t[8] || "", titre: t[10] || "" });
  function declDuMois(pub, ym) {
    if (!pub || !pub.m) return null;
    const x = pub.m[cleMois(ym)];
    if (x === null) return null;
    const d = x && Array.isArray(x.d) ? x.d : [];
    return { lignes: d.map((t) => deplier(t, ym)), aDater: [], ecartees: [], comptes: Object.fromEntries(d.filter((t) => t[9]).map((t) => [t[0], t[9]])) };
  }
  var relevesDuMois = (pub, ym) => {
    const x = pub && pub.m ? pub.m[cleMois(ym)] : null;
    return x && Array.isArray(x.r) ? x.r : null;
  };
  var MAX_TOP = 10;
  var triMarge = (X) => X.filter((t) => t[4] != null).sort((a, b) => b[4] - a[4] || b[0] - a[0]).slice(0, MAX_TOP);
  var triTop = (X) => X.slice().sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, MAX_TOP);
  function ventesDeStats(s) {
    if (!s || !Array.isArray(s.v) || !s.d) return null;
    const D = s.d, e = (x) => x == null ? null : x / 100;
    return s.v.map((t) => ({ ts: t[0] * 1e3, eur: t[1] / 100, plateforme: D.site[t[2]], compte: D.cpt[t[3]], heureLue: t[4] !== 0, marque: D.mq[t[5]] || "", taille: D.tl[t[6]] || "", cat: D.cat[t[7]] || "", pays: D.pays[t[8]] || "", enLigne: t[9] ? t[9] * 1e3 : null, achat: e(t[10]), frais: e(t[11]), favoris: t[12] >= 0 ? t[12] : null, vues: t[13] >= 0 ? t[13] : null, acheteur: t[14] >= 0 ? t[14] : null }));
  }

  // src/achats/statsAchatsLigne.js
  var PERIODES_ACHATS = Object.freeze(["j7", "j30", "m12", "tout", "jour", "semaine", "mois"]);
  var PERIODES_JOURNEE = Object.freeze(["jour", "semaine", "mois"]);
  var SITES_ACHATS = Object.freeze(["vinted", "leboncoin", "ebay", "vestiaire", "hors"]);
  var ETATS_ACHAT_LIGNE = Object.freeze({ route: "r", retirer: "p", arrive: "a", paye: "y" });

  // src/achats/statsAchats.js
  var str = (v) => String(v == null ? "" : v).trim();
  function lireLigne(r) {
    if (!Array.isArray(r)) return null;
    const [t, site, compte, c, devise, marque, annule, lue, seul, etat, articles] = r;
    if (!Number.isFinite(Number(t)) || Number(t) <= 0 || !SITES_ACHATS.includes(site)) return null;
    const cent = c == null || c === "" || !Number.isFinite(Number(c)) || Number(c) < 0 ? null : Math.round(Number(c));
    return {
      t: Number(t),
      site,
      compte: str(compte),
      cent,
      devise: str(devise).toUpperCase(),
      marque: str(marque),
      annule: !!annule,
      marqueLue: lue === 1 && !!str(marque),
      articleSeul: seul === 1 && cent != null,
      etat: ["r", "p", "a", "y"].includes(etat) ? etat : "",
      articles: Number.isInteger(articles) && articles >= 1 ? articles : 1
    };
  }
  var autreDeviseDe = (l) => !!(l.devise && l.devise !== "EUR" && l.cent != null);
  function achatsComptes(pub, de, a) {
    if (!pub || !Array.isArray(pub.L)) return null;
    const lues = pub.L.map(lireLigne);
    const per = lues.filter((l) => l && l.t >= de && l.t < a);
    const vivants = per.filter((l) => !l.annule);
    return { comptes: vivants.filter((l) => !autreDeviseDe(l)), annules: per.length - vivants.length, autreDevise: vivants.filter(autreDeviseDe).length, abimees: lues.filter((l) => !l).length };
  }
  var JOURS_PAR_UNITE = Object.freeze({ jour: 1, semaine: 7, mois: 365.25 / 12 });
  var SITES_HEURE_LUE = Object.freeze(["vinted", "leboncoin", "ebay"]);
  var BATONS_ACHATS = Object.freeze({ jour: 7, semaine: 8, mois: 6 });

  // src/statsComparees.js
  var PAS_COMPARES = Object.freeze(["jour", "semaine", "mois"]);
  var NB_CASES = Object.freeze({ jour: { large: 14, tel: 7 }, semaine: { large: 12, tel: 8 }, mois: { large: 12, tel: 6 } });
  function enPourcents(parts2) {
    const t = parts2.reduce((s, p) => s + p.v, 0);
    let c = 0;
    return parts2.map((p, k) => {
      const x = t > 0 ? k === parts2.length - 1 ? Math.max(0, 100 - c) : Math.round(p.v / t * 100) : 0;
      c += x;
      return { ...p, pct: x };
    });
  }

  // src/graphes/calculs.js
  var J2 = 864e5;
  var MIN_PHRASE = 5;
  var cents = (e) => Math.round(Number(e) * 100);
  var valide2 = (l) => !!l && Number.isFinite(Number(l.ts)) && Number(l.ts) > 0 && l.eur != null && Number.isFinite(Number(l.eur));
  var minuit = (ts, k = 0) => {
    const d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime();
  };
  var ventesValides = (V, site = "") => Array.isArray(V) ? V.filter((l) => valide2(l) && (!site || l.plateforme === site)) : null;
  var premiereVente = (V) => {
    let m = null;
    for (const l of V || []) if (valide2(l) && (m == null || l.ts < m)) m = Number(l.ts);
    return m;
  };
  var derniere = (V) => {
    let m = null;
    for (const l of V || []) if (valide2(l) && (m == null || l.ts > m)) m = Number(l.ts);
    return m;
  };
  function bornesG(P, V, maintenant = Date.now()) {
    const d = new Date(maintenant);
    if (P && P.type === "plage" && Number.isFinite(P.de) && Number.isFinite(P.a) && P.a > P.de) return { type: "plage", de: P.de, a: P.a, enCours: maintenant >= P.de && maintenant < P.a };
    if (P && P.type === "mois") {
      const de = new Date(P.annee, P.mois, 1).getTime(), a = new Date(P.annee, P.mois + 1, 1).getTime();
      return { type: "mois", de, a, enCours: maintenant >= de && maintenant < a };
    }
    if (P && P.type === "annee") {
      const de = new Date(P.annee, 0, 1).getTime(), a = new Date(P.annee + 1, 0, 1).getTime();
      return { type: "annee", de, a, enCours: maintenant >= de && maintenant < a };
    }
    const p = premiereVente(V), p0 = new Date(p == null ? maintenant : p);
    return { type: "tout", de: new Date(p0.getFullYear(), p0.getMonth(), 1).getTime(), a: Math.max(minuit(maintenant, 1), (derniere(V) || 0) + 1), enCours: true, annee: d.getFullYear() };
  }
  var dansG = (L, b) => Array.isArray(L) ? L.filter((l) => l.ts >= b.de && l.ts < b.a) : L;
  var somme = (L) => {
    let n = 0, c = 0;
    for (const l of L || []) if (valide2(l)) {
      n += 1;
      c += cents(l.eur);
    }
    return { n, c };
  };
  function voisine(P, sens, V, maintenant = Date.now()) {
    if (!P || P.type === "tout" || P.type === "plage") return null;
    const n = P.type === "annee" ? { type: "annee", annee: P.annee + sens } : (() => {
      const d = new Date(P.annee, P.mois + sens, 1);
      return { type: "mois", annee: d.getFullYear(), mois: d.getMonth() };
    })();
    const b = bornesG(n, V, maintenant), p = premiereVente(V);
    return b.de > maintenant || p == null || b.a <= p ? null : n;
  }
  function cumulDe(L, de, fin, pas) {
    const T = [...L].filter(valide2).sort((x, y) => x.ts - y.ts);
    const pts = [];
    let i = 0, c = 0, n = 0;
    for (let k = 1, t = de; t < fin; k += 1) {
      const s = Math.min(minuit(de, k * pas), fin);
      while (i < T.length && T[i].ts < s) {
        c += cents(T[i].eur);
        n += 1;
        i += 1;
      }
      pts.push({ de: t, t: s, c, n });
      t = s;
    }
    return pts;
  }
  function cumul(V, P, maintenant = Date.now()) {
    if (!Array.isArray(V)) return null;
    const b = bornesG(P, V, maintenant), L = dansG(V, b);
    const fin = b.type !== "tout" && b.enCours ? Math.min(b.a, Math.max(minuit(maintenant, 1), (derniere(L) || 0) + 1)) : b.a;
    const jours = Math.round((b.a - b.de) / J2), pas = (b.type === "tout" || b.type === "plage") && jours > 400 ? 7 : 1;
    const pts = cumulDe(L, b.de, fin, pas);
    let avant = null;
    if (b.type === "mois" || b.type === "annee") {
      const Pa = b.type === "annee" ? { type: "annee", annee: P.annee - 1 } : (() => {
        const d = new Date(P.annee, P.mois - 1, 1);
        return { type: "mois", annee: d.getFullYear(), mois: d.getMonth() };
      })();
      const ba = bornesG(Pa, V, maintenant), La = dansG(V, ba);
      if (La.length) avant = { P: Pa, pts: cumulDe(La, ba.de, ba.a, 1) };
    }
    return { b, pts, avant, pas, total: somme(L), nPas: Math.max(Math.round(jours / pas), pts.length, avant ? avant.pts.length : 0) };
  }
  var annees = (V, maintenant = Date.now()) => {
    const p = premiereVente(V);
    if (p == null) return [];
    const y0 = new Date(p).getFullYear(), y1 = Math.max(new Date(maintenant).getFullYear(), new Date(derniere(V)).getFullYear());
    return Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  };
  function moisDe(V, annee, maintenant = Date.now()) {
    const p = premiereVente(V);
    const out = Array.from({ length: 12 }, (_, m) => {
      const de = new Date(annee, m, 1).getTime(), a = new Date(annee, m + 1, 1).getTime();
      return { m, de, a, c: 0, n: 0, futur: de > maintenant, avant: p == null || a <= p, courant: maintenant >= de && maintenant < a, sites: {} };
    });
    for (const l of V || []) {
      if (!valide2(l)) continue;
      const d = new Date(l.ts);
      if (d.getFullYear() !== annee) continue;
      const x = out[d.getMonth()], c = cents(l.eur);
      x.c += c;
      x.n += 1;
      x.futur = false;
      x.sites[l.plateforme] = (x.sites[l.plateforme] || 0) + c;
    }
    return out;
  }
  function colonnesPeriode(V, P, maintenant = Date.now()) {
    if (!Array.isArray(V)) return null;
    const b = bornesG(P, V, maintenant), out = [];
    if (b.type === "mois" || b.type === "plage" && b.a - b.de <= 62 * J2) {
      for (let k = 0, t = b.de; t < b.a; k += 1) {
        const s = minuit(b.de, k + 1);
        out.push({ de: t, a: s });
        t = s;
      }
    } else for (let d = new Date(b.de); d.getTime() < b.a; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push({ de: d.getTime(), a: Math.min(b.a, new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()) });
    const p0 = premiereVente(V), C = out.map((x) => ({ ...x, c: 0, n: 0, sites: {}, futur: x.de > maintenant, avant: p0 == null || x.a <= p0, courant: maintenant >= x.de && maintenant < x.a }));
    for (const l of dansG(V, b)) {
      if (!valide2(l)) continue;
      const x = C.find((y) => l.ts >= y.de && l.ts < y.a);
      if (!x) continue;
      const c = cents(l.eur);
      x.c += c;
      x.n += 1;
      x.sites[l.plateforme] = (x.sites[l.plateforme] || 0) + c;
    }
    const T = C.filter((x) => x.c > 0).sort((x, y) => y.c - x.c);
    return { grain: b.type === "mois" || b.type === "plage" && b.a - b.de <= 62 * J2 ? "jour" : "mois", C, fort: T.length >= 2 && T[0].c > T[1].c ? T[0] : null };
  }
  function comparerAnnees(V, annee, maintenant = Date.now()) {
    if (!Array.isArray(V)) return null;
    const cur = moisDe(V, annee, maintenant), prev = moisDe(V, annee - 1, maintenant);
    const p = premiereVente(V), enCours = new Date(maintenant).getFullYear() === annee;
    const d = new Date(maintenant);
    const finC = enCours ? maintenant + 1 : new Date(annee + 1, 0, 1).getTime();
    const dernierJour2 = new Date(annee - 1, d.getMonth() + 1, 0).getDate();
    const finP = enCours ? new Date(annee - 1, d.getMonth(), Math.min(d.getDate(), dernierJour2), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()).getTime() + 1 : new Date(annee, 0, 1).getTime();
    const c1 = somme(V.filter((l) => l.ts >= new Date(annee, 0, 1).getTime() && l.ts < finC)), c0 = somme(V.filter((l) => l.ts >= new Date(annee - 1, 0, 1).getTime() && l.ts < finP));
    const entiere = p != null && p < new Date(annee - 1, 1, 1).getTime();
    const ecart = entiere && c0.c > 0 ? Math.round((c1.c - c0.c) / c0.c * 100) : null;
    return { annee, cur, prev, c1, c0, enCours, ecart, debut: !entiere && p != null && new Date(p).getFullYear() === annee - 1 ? p : null, sansAvant: !prev.some((x) => x.n > 0) };
  }
  function parts(V, cle, max = 5) {
    if (!Array.isArray(V)) return null;
    const m = /* @__PURE__ */ new Map();
    let sans = 0, sansC = 0;
    for (const l of V) {
      if (!valide2(l)) continue;
      const k = String(cle(l) || "");
      const c = cents(l.eur);
      if (!k) {
        sans += 1;
        sansC += c;
        continue;
      }
      const g = m.get(k) || { k, n: 0, c: 0 };
      g.n += 1;
      g.c += c;
      m.set(k, g);
    }
    const L = [...m.values()].sort((x, y) => y.c - x.c || y.n - x.n || (x.k < y.k ? -1 : 1));
    const tete = L.length <= max + 1 ? L : L.slice(0, max), reste = L.length <= max + 1 ? [] : L.slice(max);
    const out = tete.slice();
    if (reste.length) out.push({ k: "_autres", autres: reste.length, n: reste.reduce((s, x) => s + x.n, 0), c: reste.reduce((s, x) => s + x.c, 0) });
    if (sans) out.push({ k: "_sans", n: sans, c: sansC });
    const P = enPourcents(out.map((x) => ({ ...x, v: x.c })));
    return { parts: P, c: P.reduce((s, x) => s + x.c, 0), n: P.reduce((s, x) => s + x.n, 0), groupes: L.length };
  }
  var MOMENTS = ["nuit", "matin", "apres", "soir"];
  function chaleur(V) {
    if (!Array.isArray(V)) return null;
    const G = Array.from({ length: 7 }, () => Array(8).fill(0)), M = Array.from({ length: 7 }, () => Array(4).fill(0));
    let n = 0, sansHeure = 0;
    for (const l of V) {
      if (!valide2(l)) continue;
      const d = new Date(l.ts);
      if (l.heureLue === false || d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0) {
        sansHeure += 1;
        continue;
      }
      const j = (d.getDay() + 6) % 7;
      G[j][Math.floor(d.getHours() / 3)] += 1;
      M[j][Math.floor(d.getHours() / 6)] += 1;
      n += 1;
    }
    const C = M.flatMap((r, j) => r.map((v, k) => ({ j, k, v }))).sort((x, y) => y.v - x.v);
    const fort = n >= MIN_PHRASE && C[0].v > C[1].v ? { jour: C[0].j, moment: MOMENTS[C[0].k], n: C[0].v } : null;
    return { grille: G, n, sansHeure, max: Math.max(0, ...G.flat()), fort };
  }
  function semaineVentes(V) {
    if (!Array.isArray(V)) return null;
    const jours = Array.from({ length: 7 }, (_, j) => ({ j, n: 0, c: 0 }));
    let n = 0;
    for (const l of V) {
      if (!valide2(l)) continue;
      const d = jours[(new Date(l.ts).getDay() + 6) % 7];
      d.n += 1;
      d.c += cents(l.eur);
      n += 1;
    }
    const T = jours.slice().sort((x, y) => y.n - x.n);
    return { jours, n, fort: n >= MIN_PHRASE && T[0].n > T[1].n ? T[0] : null };
  }
  var BORNES_PRIX = [0, 10, 20, 30, 40, 50, 75, 100, 150, 200, Infinity];
  var BORNES_DELAI = [0, 1, 3, 7, 14, 30, 60, 90, Infinity];
  var classes = (B) => B.slice(0, -1).map((de, i) => ({ de, a: B[i + 1], n: 0 }));
  var ranger = (C, v) => {
    const k = C.findIndex((c) => v >= c.de && v < c.a);
    if (k >= 0) C[k].n += 1;
    return k;
  };
  var seulPlusFort = (C, n) => {
    const L = C.slice().sort((x, y) => y.n - x.n);
    return n >= MIN_PHRASE && L[0].n > (L[1] ? L[1].n : 0) ? L[0] : null;
  };
  var sansQueue = (C) => {
    let k = C.length;
    while (k > 1 && C[k - 1].n === 0) k -= 1;
    return C.slice(0, k);
  };
  function prixClasses(V) {
    if (!Array.isArray(V)) return null;
    const C = classes(BORNES_PRIX);
    let n = 0, c = 0;
    for (const l of V) {
      if (!valide2(l) || Number(l.eur) < 0) continue;
      ranger(C, Number(l.eur));
      n += 1;
      c += cents(l.eur);
    }
    return { classes: sansQueue(C), n, moyen: n ? Math.round(c / n) : null, fort: seulPlusFort(C, n) };
  }
  function delaisClasses(A) {
    if (!Array.isArray(A)) return null;
    const C = classes(BORNES_DELAI);
    let k = 0;
    for (const a of A) {
      const e = Number(a.enLigne);
      if (a.enLigne == null || !Number.isFinite(e) || e <= 0 || a.ts < e) continue;
      ranger(C, (a.ts - e) / J2);
      k += 1;
    }
    const D = delaisPar(A, () => "");
    return { classes: sansQueue(C), k, n: A.length, mediane: D && k >= MIN_PHRASE ? D.mediane : null };
  }
  function rangs(A, cle, max = 8) {
    if (!Array.isArray(A)) return null;
    const m = /* @__PURE__ */ new Map();
    let sans = 0;
    for (const a of A) {
      const k = String(cle(a) || "").trim();
      if (!k) {
        sans += 1;
        continue;
      }
      const g = m.get(k) || { k, n: 0, c: 0, lus: 0 };
      g.n += 1;
      if (a.eur != null) {
        g.c += cents(a.eur);
        g.lus += 1;
      }
      m.set(k, g);
    }
    const L = [...m.values()].sort((x, y) => y.n - x.n || y.c - x.c || (x.k < y.k ? -1 : 1));
    const tete = L.slice(0, max), reste = L.slice(max);
    return { L: tete, autres: reste.length ? { groupes: reste.length, n: reste.reduce((s, x) => s + x.n, 0), c: reste.reduce((s, x) => s + x.c, 0), lus: reste.reduce((s, x) => s + x.lus, 0) } : null, sans, n: A.length, fort: A.length - sans >= MIN_PHRASE && L.length && (L.length === 1 || L[0].n > L[1].n) ? L[0] : null };
  }
  function cascade(A) {
    if (!Array.isArray(A)) return null;
    const P = A.filter((a) => a.eur != null && a.achat != null), L = P.filter((a) => a.frais != null);
    let v = 0, h = 0, f = 0;
    for (const a of L) {
      v += cents(a.eur);
      h += cents(a.achat);
      f += cents(a.frais);
    }
    return { k: L.length, n: A.length, vente: v, achat: h, frais: f, fraisInconnus: P.length - L.length, reste: v - h - f, sur100: v > 0 ? Math.round((v - h - f) / v * 100) : null };
  }
  var brutC = (a) => a.eur == null || a.achat == null || a.frais == null ? null : cents(a.eur) - cents(a.achat) - cents(a.frais);
  var BORNES_ACHAT = [0, 10, 20, 30, 50, 80, Infinity];
  var MIN_MARGE = 3;
  function margeParAchat(A) {
    if (!Array.isArray(A)) return null;
    const C = classes(BORNES_ACHAT).map((c) => ({ ...c, vente: 0, brut: 0 }));
    let k = 0;
    for (const a of A) {
      const b = brutC(a);
      if (b == null || a.achat < 0) continue;
      const i = C.findIndex((c) => a.achat >= c.de && a.achat < c.a);
      if (i < 0) continue;
      C[i].n += 1;
      C[i].vente += cents(a.eur);
      C[i].brut += b;
      k += 1;
    }
    const T = C.map((c) => ({ ...c, marge: c.n >= MIN_MARGE && c.vente > 0 ? Math.round(c.brut / c.vente * 100) : null })), S = T.filter((c) => c.marge != null).sort((x, y) => y.marge - x.marge);
    return { classes: sansQueue(T), k, n: A.length, fort: S.length >= 2 && S[0].marge > S[1].marge ? S[0] : null };
  }
  function margeParMarque(A, max = 8) {
    if (!Array.isArray(A)) return null;
    const m = /* @__PURE__ */ new Map();
    let k = 0, sans = 0;
    for (const a of A) {
      const b = brutC(a);
      if (b == null) continue;
      k += 1;
      const q = String(a.marque || "").trim();
      if (!q) {
        sans += 1;
        continue;
      }
      const g = m.get(q) || { k: q, n: 0, vente: 0, brut: 0 };
      g.n += 1;
      g.vente += cents(a.eur);
      g.brut += b;
      m.set(q, g);
    }
    const L = [...m.values()].map((g) => ({ ...g, marge: g.n >= MIN_MARGE && g.vente > 0 ? Math.round(g.brut / g.vente * 100) : null })).sort((x, y) => y.brut - x.brut || y.n - x.n);
    return { L: L.slice(0, max), reste: L.length - Math.min(L.length, max), k, n: A.length, sans };
  }
  function gradues(max) {
    if (!(max > 0)) return [0, 1];
    const e = 10 ** Math.floor(Math.log10(max / 4));
    const p = [1, 2, 2.5, 5, 10].map((x) => x * e).find((x) => x * 5 >= max) || e * 10;
    const out = [];
    for (let v = 0; v < max + p * 0.999; v += p) out.push(Math.round(v * 100) / 100);
    return out;
  }
  function partsDeRangs(R) {
    if (!R || !R.L.length) return null;
    const L = [...R.L.map((g) => ({ k: g.k, n: g.n, c: g.c, lus: g.lus })), ...R.autres ? [{ k: "_autres", autres: R.autres.groupes, n: R.autres.n, c: R.autres.c || 0, lus: R.autres.lus || 0 }] : []];
    const P = enPourcents(L.map((x) => ({ ...x, v: x.n })));
    return { parts: P, n: P.reduce((s, x) => s + x.n, 0), c: P.reduce((s, x) => s + x.c, 0), sans: R.sans, sur: R.n };
  }
  var serieCases = (C, partiel = false) => C.map((x) => x.futur || x.avant || partiel && !x.c ? null : x.c);
  function chiffresMarque(E, A, marque) {
    if (!Array.isArray(E) || !marque) return null;
    const k = String(marque).trim(), de = (a) => String(a && a.marque || "").trim() === k;
    const V = E.filter(de);
    let c = 0, lus = 0;
    for (const a of V) if (a.eur != null && Number.isFinite(Number(a.eur))) {
      c += cents(a.eur);
      lus += 1;
    }
    const R = Array.isArray(A) ? A.filter(de) : null;
    let brut = 0, kb = 0;
    if (R) for (const a of R) {
      const b = brutC(a);
      if (b != null) {
        brut += b;
        kb += 1;
      }
    }
    return { k, n: V.length, c, lus, moyen: lus ? Math.round(c / lus) : null, brut: R && kb ? brut : null, kb, nReleve: R ? R.length : null };
  }
  var RACCOURCIS_DATES = ["7j", "30j", "ceMois", "moisDernier", "cetteAnnee", "anneeDerniere", "tout"];
  function plageDe(k, maintenant = Date.now()) {
    const d = new Date(maintenant), y = d.getFullYear(), m = d.getMonth(), demain = minuit(maintenant, 1);
    if (k === "7j") return { type: "plage", de: minuit(maintenant, -6), a: demain };
    if (k === "30j") return { type: "plage", de: minuit(maintenant, -29), a: demain };
    if (k === "ceMois") return { type: "plage", de: new Date(y, m, 1).getTime(), a: new Date(y, m + 1, 1).getTime() };
    if (k === "moisDernier") return { type: "plage", de: new Date(y, m - 1, 1).getTime(), a: new Date(y, m, 1).getTime() };
    if (k === "cetteAnnee") return { type: "plage", de: new Date(y, 0, 1).getTime(), a: new Date(y + 1, 0, 1).getTime() };
    if (k === "anneeDerniere") return { type: "plage", de: new Date(y - 1, 0, 1).getTime(), a: new Date(y, 0, 1).getTime() };
    if (k === "tout") return { type: "tout" };
    return null;
  }

  // src/argentAVenirPart.js
  function aVenirPour(A, { plateforme = null, login = "" } = {}) {
    if (!A) return { valeur: null, partiel: false, manque: [], n: 0, raison: "pasSu" };
    if (A.enCours) return { valeur: null, partiel: false, manque: [], n: 0, raison: "encours" };
    const AUTRES = ["Leboncoin", "eBay", "Vestiaire"];
    const dans = (x) => (!plateforme || x.plateforme === plateforme) && (!login || x.plateforme === "Vinted" && String(x.compte || "") === login);
    const lignesP = A.lignes.filter(dans);
    const lignes = lignesP.filter((l) => !l.estime);
    const estimes = lignesP.filter((l) => l.estime);
    const manque = A.manque.filter((m) => {
      if (login) return m === login || m === "Vinted";
      if (!plateforme) return true;
      if (plateforme === "Vinted") return !AUTRES.includes(m);
      return m === plateforme;
    });
    const nc = A.nonComptees.filter(dans);
    const tous = [.../* @__PURE__ */ new Set([...manque, ...nc.map((x) => x.plateforme), ...estimes.map((x) => x.plateforme)])];
    const valeur = Math.round(lignes.reduce((t, l) => t + Math.round(l.eur * 100), 0)) / 100;
    const partiel = tous.length > 0;
    if (partiel && !(valeur > 0)) return { valeur: null, partiel: true, manque: tous, n: lignes.length, raison: "partiel" };
    return { valeur, partiel, manque: tous, n: lignes.length, raison: "" };
  }

  // src/coupDoeil.js
  var TUILES_COUP_DOEIL = Object.freeze(["recupere", "retirer", "route", "aVenir", "stock", "achats"]);
  var SITE_DE_PLATEFORME = { Vinted: "vinted", Leboncoin: "leboncoin", eBay: "ebay", Vestiaire: "vestiaire" };
  var str2 = (v) => String(v == null ? "" : v).trim();
  var autreDevise = (l) => !!(l.devise && l.devise !== "EUR" && l.cent != null);
  function agreger(L, { articles = false } = {}) {
    const par = /* @__PURE__ */ new Map();
    let n = 0, k = 0, c = 0;
    for (const l of L) {
      const q = articles ? l.articles || 1 : 1, cle = l.site + "|" + l.compte;
      const g = par.get(cle) || { cle, site: l.site, compte: l.compte, n: 0, m: 0, k: 0, c: 0 };
      g.n += q;
      g.m += 1;
      n += q;
      if (l.cent != null) {
        g.k += 1;
        g.c += l.cent;
        k += 1;
        c += l.cent;
      }
      par.set(cle, g);
    }
    const parts2 = [...par.values()].map((g) => ({ ...g, c: g.k ? g.c : null, auMoins: g.k > 0 && g.k < g.m })).sort((a, b) => (b.c || 0) - (a.c || 0) || b.n - a.n || (a.cle < b.cle ? -1 : 1));
    return { n, m: L.length, k, c: k ? c : null, auMoins: k > 0 && k < L.length, parts: parts2 };
  }
  var passu = (k, raison) => ({ cle: k, etat: "passu", raison, n: null, c: null, parts: null });
  function colisRetirer(retirer, nRet, comptes) {
    const L = retirer && Array.isArray(retirer.colis) ? retirer.colis : null;
    if (!L || L.length !== nRet) return null;
    const login = new Map((Array.isArray(comptes) ? comptes : []).filter((x) => x && x.uid != null).map((x) => [str2(x.uid), str2(x.login || x.uid)]));
    return L.map((x) => Array.isArray(x) && Array.isArray(x[9]) ? x[9] : null).filter(Boolean).map((x) => {
      const p = Number(x[2]);
      return { site: "vinted", compte: login.get(str2(x[0])) || str2(x[0]), articles: 1, cent: Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null };
    });
  }
  function coupDoeil({ achats, retirer, aVenir, stock, de, a, garde = () => true, comptes = [] } = {}) {
    const T = {};
    const gardeL = (l) => !!l && garde(l.site, l.compte);
    if (achats === void 0) for (const k of ["recupere", "route", "achats"]) T[k] = passu(k, "enCours");
    else if (!achats || !Array.isArray(achats.L)) for (const k of ["recupere", "route", "achats"]) T[k] = passu(k, "achatsPasLus");
    else {
      const P = achatsComptes(achats, de, a), dansP = P.comptes.filter(gardeL);
      const vivants = achats.L.map(lireLigne).filter((l) => gardeL(l) && !l.annule && !autreDevise(l));
      const etatsLus = vivants.some((l) => l.etat);
      T.achats = { cle: "achats", etat: "lu", ...agreger(dansP), articles: dansP.reduce((t, l) => t + (l.articles || 1), 0), annules: P.annules, autreDevise: P.autreDevise };
      if (!etatsLus && vivants.length) {
        T.recupere = passu("recupere", "aucuneEtape");
        T.route = passu("route", "aucuneEtape");
      } else {
        T.recupere = { cle: "recupere", etat: "lu", ...agreger(dansP.filter((l) => l.etat === "a"), { articles: true }), sansEtape: dansP.filter((l) => !l.etat).length };
        T.route = { cle: "route", etat: "lu", ...agreger(vivants.filter((l) => l.etat === "r" || l.etat === "y"), { articles: true }), sansEtape: vivants.filter((l) => !l.etat).length };
      }
      T._retirerAchats = etatsLus || !vivants.length ? vivants.filter((l) => l.etat === "p") : null;
    }
    const nRet = retirer && Number.isFinite(Number(retirer.total)) ? Number(retirer.total) : null;
    if (retirer === void 0) T.retirer = passu("retirer", "enCours");
    else if (nRet == null) T.retirer = passu("retirer", "retirerPasLu");
    else {
      const colis = colisRetirer(retirer, nRet, comptes);
      const R0 = colis ? agreger(colis) : T._retirerAchats ? agreger(T._retirerAchats) : null;
      const R = R0 && R0.m > nRet ? null : R0;
      const sans = R ? Math.max(0, nRet - R.m) : nRet;
      const parts2 = R && R.m <= nRet ? [...R.parts, ...sans ? [{ cle: "_sans", site: "", compte: "", n: sans, m: sans, k: 0, c: null, auMoins: false }] : []] : null;
      const k = R ? Math.min(R.k, nRet) : 0;
      T.retirer = { cle: "retirer", etat: "lu", n: nRet, m: nRet, k, c: R && R.c != null && nRet > 0 ? R.c : null, auMoins: k > 0 && k < nRet, sansAchat: sans, parts: parts2, raisonCout: R0 ? "" : "achatsPasLus" };
    }
    delete T._retirerAchats;
    if (aVenir === void 0 || aVenir && aVenir.enCours) T.aVenir = passu("aVenir", "enCours");
    else if (!aVenir || !Array.isArray(aVenir.lignes)) T.aVenir = passu("aVenir", "aVenirPasLu");
    else {
      const v = aVenirPour(aVenir), parts2 = [];
      for (const g of aVenir.parCompte || []) {
        const site = SITE_DE_PLATEFORME[g.plateforme] || str2(g.plateforme).toLowerCase();
        if (!garde(site, str2(g.compte))) continue;
        parts2.push({ cle: site + "|" + str2(g.compte), site, compte: str2(g.compte), n: g.n, m: g.n, k: g.n, c: Math.round(Number(g.eur) * 100), auMoins: false });
      }
      const c = parts2.reduce((t, p) => t + p.c, 0), n = parts2.reduce((t, p) => t + p.n, 0);
      T.aVenir = {
        cle: "aVenir",
        etat: "lu",
        n,
        m: n,
        k: n,
        c: n ? c : v.partiel ? null : 0,
        auMoins: !!v.partiel && n > 0,
        manque: v.manque || [],
        parts: parts2,
        bloquees: aVenir.bloquees ? aVenir.bloquees.n || 0 : 0
      };
      if (v.partiel && !n) T.aVenir = { ...passu("aVenir", "partiel"), manque: v.manque || [] };
    }
    const E = stock && stock.enVente;
    if (stock === void 0) T.stock = passu("stock", "enCours");
    else if (!stock) T.stock = passu("stock", "stockPasLu");
    else if (!E || !Number.isFinite(Number(E.n))) T.stock = passu("stock", "stockAncien");
    else {
      const parts2 = Object.entries(E.parCompte || {}).filter(([compte]) => garde("vinted", compte)).map(([compte, g]) => ({
        cle: "vinted|" + compte,
        site: "vinted",
        compte,
        n: g[0],
        m: g[0],
        k: g[4],
        c: g[4] ? g[3] : null,
        prix: g[2] ? g[1] : null,
        kPrix: g[2],
        auMoins: g[4] > 0 && g[4] < g[0]
      })).sort((x, y) => y.n - x.n || (x.cle < y.cle ? -1 : 1));
      const n = parts2.reduce((t, p) => t + p.n, 0), k = parts2.reduce((t, p) => t + p.k, 0), kPrix = parts2.reduce((t, p) => t + p.kPrix, 0);
      T.stock = {
        cle: "stock",
        etat: "lu",
        n,
        m: n,
        k,
        c: k ? parts2.reduce((t, p) => t + (p.c || 0), 0) : null,
        auMoins: k > 0 && k < n,
        prix: kPrix ? parts2.reduce((t, p) => t + (p.prix || 0), 0) : null,
        kPrix,
        prixAuMoins: kPrix > 0 && kPrix < n,
        parts: parts2
      };
    }
    const vus = (Array.isArray(comptes) ? comptes : []).filter((x) => x && garde(x.site || "vinted", str2(x.login || x.uid)));
    return { de, a, comptes: vus, tuiles: TUILES_COUP_DOEIL.map((k) => T[k]) };
  }

  // src/graphes/lignePoints.js
  function echellePoints(max) {
    if (!(max > 0)) return [0, 1];
    const brut = max / 4, e = 10 ** Math.floor(Math.log10(brut));
    const p = [1, 2, 2.5, 5, 10].map((x) => x * e).find((x) => x * 5 >= max) || e * 10;
    const out = [];
    for (let v = 0; v < max + p * 0.999; v += p) out.push(Math.round(v * 100) / 100);
    return out;
  }
  function morceaux(v) {
    const out = [];
    let m = null;
    for (let i = 0; i < v.length; i += 1) {
      if (v[i] == null || !Number.isFinite(v[i])) {
        m = null;
        continue;
      }
      if (!m) {
        m = [];
        out.push(m);
      }
      m.push(i);
    }
    return out;
  }
  var sommePoints = (v) => Array.isArray(v) ? v.reduce((t, x) => t + (x == null || !Number.isFinite(x) ? 0 : x), 0) : 0;
  function geometrie({ n, series, l, h, m = { g: 52, d: 14, h: 14, b: 26 } }) {
    const vals = series.flatMap((s) => s.v).filter((x) => x != null && Number.isFinite(x));
    const hi = Math.max(0, ...vals) / 100, lo = Math.min(0, ...vals) / 100, G0 = echellePoints(hi - lo), p = G0.length > 1 ? G0[1] : 1;
    const G = lo < 0 ? (() => {
      const out = [];
      for (let v = Math.floor(lo / p) * p; v < hi + p * 0.999; v += p) out.push(Math.round(v * 100) / 100);
      return out;
    })() : G0;
    const bas = G[0], top = G[G.length - 1] > bas ? G[G.length - 1] : bas + 1;
    const pas = n > 1 ? (l - m.g - m.d) / (n - 1) : 0;
    const X = (i) => n > 1 ? m.g + i * pas : m.g + (l - m.g - m.d) / 2, Y = (c) => m.h + (1 - (c / 100 - bas) / (top - bas)) * (h - m.h - m.b);
    return { n, l, h, m, G, bas, top, pas, X, Y };
  }
  var chemin = (idx, v, X, Y) => idx.map((i, k) => `${k ? "L" : "M"}${X(i).toFixed(1)},${Y(v[i]).toFixed(1)}`).join("");
  var PAS_X = [1, 2, 3, 4, 5, 6, 7, 10, 12, 14, 15, 20, 24, 25, 30, 50, 60, 100, 200, 500];
  function reperesX(n, X, largeurDe, ecart = 14) {
    if (n <= 0) return [];
    const max = n <= 12 ? 12 : 8, tient = (L) => L.every((i, k) => !k || X(i) - X(L[k - 1]) >= (largeurDe(L[k - 1]) + largeurDe(i)) / 2 + ecart);
    for (const p of PAS_X) {
      const L = [];
      for (let i = 0; i < n; i += p) L.push(i);
      if (L.length > max || !tient(L)) continue;
      const fin = n - 1;
      if (L[L.length - 1] !== fin && tient([...L, fin]) && L.length < max) L.push(fin);
      return L;
    }
    return [0];
  }
  var pointsVisibles = (pas) => pas >= 7;
  var echap = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function svgPoints({ series, libs, l, h, court, choisi = -1, aria = "", m }) {
    const n = libs.length, geo = geometrie({ n, series, l, h, m }), { X, Y, G } = geo, vis = pointsVisibles(geo.pas), larg = (i) => String(libs[i] || "").length * 7 + 4;
    const axe = G.map((g) => `<line x1="${geo.m.g}" x2="${l - geo.m.d}" y1="${Y(g * 100).toFixed(1)}" y2="${Y(g * 100).toFixed(1)}" class="lp-trait${g === 0 ? " lp-base" : ""}"/><text x="${geo.m.g - 8}" y="${(Y(g * 100) + 4).toFixed(1)}" text-anchor="end" class="lp-axe">${echap(court(g))}</text>`).join("");
    const bas = reperesX(n, X, larg).map((i) => `<text x="${X(i).toFixed(1)}" y="${h - 7}" text-anchor="${n > 1 && i === 0 ? "start" : n > 1 && i === n - 1 ? "end" : "middle"}" class="lp-axe">${echap(libs[i])}</text>`).join("");
    const traits = series.map((s) => morceaux(s.v).map((idx) => idx.length > 1 ? `<path d="${chemin(idx, s.v, X, Y)}" class="lp-ligne${s.classe ? " lp-" + s.classe : ""}"/>` : "").join("")).join("");
    const ronds = series.map((s) => morceaux(s.v).map((idx) => idx.filter((i, k) => vis || k === idx.length - 1).map((i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(s.v[i]).toFixed(1)}" r="${s.classe ? 2.5 : 3.5}" class="lp-point${s.classe ? " lp-" + s.classe : ""}"/>`).join("")).join("")).join("");
    const sel = choisi >= 0 && choisi < n ? `<line x1="${X(choisi).toFixed(1)}" x2="${X(choisi).toFixed(1)}" y1="${geo.m.h}" y2="${h - geo.m.b}" class="lp-viseur"/>${series.map((s) => s.v[choisi] == null ? "" : `<circle cx="${X(choisi).toFixed(1)}" cy="${Y(s.v[choisi]).toFixed(1)}" r="5.5" class="lp-point lp-choisi${s.classe ? " lp-" + s.classe : ""}"/>`).join("")}` : "";
    return `<svg width="${l}" height="${h}" viewBox="0 0 ${l} ${h}" role="img" aria-label="${echap(aria)}" data-lp-n="${n}" data-lp-series="${echap(series.map((s) => s.v.map((x) => x == null ? "" : x).join(",")).join("|"))}">${axe}${bas}${traits}${ronds}${sel}</svg>`;
  }
  function svgAnneau({ parts: parts2, taille = 150, centre = "", sous = "", aria = "" }) {
    const vus = parts2.filter((p) => p.v > 0), total = vus.reduce((t, p) => t + p.v, 0), R = 42, T = 2 * Math.PI * R, ecart = vus.length > 1 ? 1.4 : 0;
    let d = 0;
    const arcs = total > 0 ? vus.map((p) => {
      const l = p.v / total * T, a = `<circle cx="50" cy="50" r="${R}" fill="none" stroke-width="12" style="stroke:${echap(p.couleur)}" stroke-dasharray="${Math.max(0.6, l - ecart).toFixed(2)} ${(T - Math.max(0.6, l - ecart)).toFixed(2)}" stroke-dashoffset="${(-d).toFixed(2)}" transform="rotate(-90 50 50)" data-lp-part="${echap(p.k)}:${p.v}"><title>${echap(p.nom || p.k)}</title></circle>`;
      d += l;
      return a;
    }).join("") : "";
    return `<svg width="${taille}" height="${taille}" viewBox="0 0 100 100" role="img" aria-label="${echap(aria)}" data-lp-total="${total}">${arcs}<text x="50" y="${sous ? 50 : 54}" text-anchor="middle" class="lp-centre">${echap(centre)}</text>${sous ? `<text x="50" y="62" text-anchor="middle" class="lp-sous">${echap(sous)}</text>` : ""}</svg>`;
  }

  // src/gestionExt/modele.js
  var deuxChiffres = (n) => String(n).padStart(2, "0");
  var nombre2 = (x) => x == null || !Number.isFinite(Number(x)) ? null : Number(x);
  var fin23 = (annee) => new Date(annee, 11, 31, 23, 59, 59).getTime();
  var REGLE = { nextUrssafDeadline, moisPeriodeUrssaf, montantPeriodeUrssaf, moisDeclare, aPayerUrssaf };
  function preparer({ main, pub, ext } = {}) {
    const m = superposerDeltas(main || {}, ext);
    const p = pub && typeof pub === "object" ? pub : null;
    poserDonnees({ ...m, __vrm_types_comptes: p && p.pc ? p.pc : {}, [CLE_PAYS]: p && p.pays ? p.pays : m[CLE_PAYS] });
    const fe = p && p.fe && Array.isArray(p.fe.lus) ? p.fe : null;
    poserFraisHorsVente(fe ? fe.lus.map((x) => x ? { ligne: { m: x.mois } } : null) : []);
    return m;
  }
  function quatreCarres({ main, pub, ext, s = null, pm = null, periode, maintenant = Date.now() } = {}) {
    const m = preparer({ main, pub, ext }), ligne = ligneDe(m), p = String(periode), an = p.length === 4, T = ventesDeStats(s), dans = (l) => jourVente(l.ts).slice(0, p.length) === p;
    const V = T ? T.filter(dans) : null, hors = comptesHorsTotaux(Array.isArray(m.vinted_accounts_hidden) ? m.vinted_accounts_hidden : [], m.vrm_roles_comptes);
    const A = an ? caAnnee(ligne, Number(p)) : null, x = !an && ligne ? ligne.mois.find((q) => q && q.ym === p) : null, r0 = !ligne ? null : an ? A ? A.ca : null : ligne.recu && ligne.recu[p] != null ? nombre2(ligne.recu[p]) : 0;
    const avant = (t2) => Number(t2) > 0 && moisLu(t2).slice(0, p.length) < p, luDepuis = ligne && ligne.luDepuis;
    const rj = s && s.seul ? s.rj || null : void 0, recuSeul = !rj ? null : Object.entries(rj).filter(([j]) => j.slice(0, p.length) === p).reduce((q, [, e]) => ({ c: q.c + e[0], n: q.n + e[1] }), { c: 0, n: 0 });
    const r = rj !== void 0 ? !recuSeul || !recuSeul.n && (avant(pub && pub.at) || zeroPasSuPeriode(0, luDepuis, p)) ? null : recuSeul.c / 100 : r0 === 0 && ligne && (avant(ligne.at) || zeroPasSuPeriode(0, luDepuis, p)) ? null : r0;
    const v0 = V && !V.length && (avant(pub && pub.at) || zeroPasSuPeriode(0, luDepuis, p));
    const P = pm && Array.isArray(pm.lignes) ? porteMonnaieParCompte({ billing: pm.lignes, releves: [], comptes: (pm.comptes || []).map((c) => ({ uid: c.uid, nom: c.login })), ecarte: (u) => hors.has(String(u)), maintenant }) : null, t = P && P.etat === "lu" ? P.total : null;
    const ats = P && P.lignes ? P.lignes.filter((l) => !l.exclu && !l.jamais && l.at).map((l) => l.at) : [];
    const J3 = an ? null : Array.from({ length: new Date(Number(p.slice(0, 4)), Number(p.slice(5)), 0).getDate() }, (_, i) => {
      const j = `${p}-${deuxChiffres(i + 1)}`;
      return { j, v: V ? V.filter((l) => jourVente(l.ts) === j).reduce((q, l) => q + Math.round(l.eur * 100), 0) : null, r: rj !== void 0 ? rj ? (rj[j] || [0])[0] : null : ligne && ligne.recuJours ? Math.round((Number(ligne.recuJours[j]) || 0) * 100) : null, futur: j > jourVente(maintenant) };
    });
    return {
      periode: p,
      vendu: V && !v0 ? { v: V.reduce((q, l) => q + Math.round(l.eur * 100), 0) / 100, n: V.length, L: V.slice().sort((a, b) => b.ts - a.ts) } : null,
      recu: r == null ? null : { v: r, n: recuSeul ? recuSeul.n : an ? A.n : x ? Number(x.n) || 0 : 0, partiel: an ? !!(A && A.partiel) : !!(ligne && ligne.aDater && ligne.aDater.parMois && ligne.aDater.parMois[p]) },
      attente: t && t.attente != null ? { v: t.attente } : null,
      dispo: t && t.dispo != null ? { v: t.dispo } : null,
      pm: t ? { lus: t.lus, sur: t.sur, at: ats.length ? Math.min(...ats) : null, L: P.lignes.filter((l) => !l.exclu && !l.jamais) } : null,
      jours: J3
    };
  }
  var ligneDe = (m) => m.vinted_urssaf_mois && Array.isArray(m.vinted_urssaf_mois.mois) ? m.vinted_urssaf_mois : null;
  var benefDe = (m) => m.vrm_benefice_jours && m.vrm_benefice_jours.jours ? m.vrm_benefice_jours : null;
  function modeleCompta({ main, pub, ext, maintenant = Date.now(), annee = null } = {}) {
    const m = preparer({ main, pub, ext }), now = new Date(maintenant), ligne = ligneDe(m);
    const regime = regimeFiscal(), rythmeBrut = m.vinted_urssaf_freq, rythme = rythmeBrut === "mensuel" || rythmeBrut === "trimestriel" ? rythmeBrut : null;
    const declare = m.vrm_urssaf_declare && typeof m.vrm_urssaf_declare === "object" && !Array.isArray(m.vrm_urssaf_declare) ? m.vrm_urssaf_declare : {};
    const pc = pub && pub.pc ? pub.pc : {}, an = Number(annee) || now.getFullYear(), micro = urssafConcerne(regime);
    const precompte = precomptePour({ ligne, types: pc.types, typesVinted: pc.typesVinted, releve: lireReleve(m.vrm_urssaf_precompte || null), reglage: m[CLE_RETENUES] || null, taux: tauxUrssaf });
    const prev = previsionUrssaf({ regime, rythme, now, ligne, declare, taux: tauxUrssaf, regle: REGLE, precompte });
    const suivi = micro && rythme ? suiviUrssaf({ freq: rythme, now, declare, ligne, taux: tauxUrssaf, precompte }) : null;
    const ad = ligne && ligne.aDater ? ligne.aDater : null, courant = `${now.getFullYear()}-${deuxChiffres(now.getMonth() + 1)}`;
    const min = !!(ligne && (ligne.nonComptees && Number(ligne.nonComptees.n) > 0 || Object.values(ligne.sources || {}).some((x) => x === "pasSu")));
    const mois = (y) => Array.from({ length: 12 }, (_, i) => {
      const ym = `${y}-${deuxChiffres(i + 1)}`, x = ligne ? ligne.mois.find((q) => q && q.ym === ym) : null, futur = ym > courant;
      const nAd = ad && ad.parMois ? Number(ad.parMois[ym]) || 0 : 0, partiel = !futur && (min || nAd > 0 || ym === courant), ca = x ? nombre2(x.ca) : null;
      return {
        ym,
        futur,
        courant: ym === courant,
        n: x ? Number(x.n) || 0 : ca == null && partiel ? null : futur ? null : ligne ? 0 : null,
        ca: ca != null && !(partiel && !(ca > 0)) ? ca : futur || !ligne || partiel ? null : 0,
        partiel,
        aDater: nAd,
        declare: moisDeclare(declare, ym),
        cotis: micro && ca != null ? aPayerUrssaf(ca, tauxUrssaf(ym)) : null
      };
    });
    const tot = caAnnee(ligne, an), totAvant = caAnnee(ligne, an - 1);
    const B = benefDe(m), enCours = an === now.getFullYear();
    const pubV = joursAuVersement(B);
    const bAn = !pubV ? null : enCours ? beneficeDe({ pub: B, compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, "annee") : beneficePeriode({ jours: pubV.jours, comptes: pubV.comptes, sansMois: pubV.sansMois, compta: m.vrm_compta || null, ligneUrssaf: ligne, taux: tauxUrssaf(`${an}-12`), periode: "annee", maintenant: fin23(an), toutes: Number(pubV.v) >= 2, urssaf: micro });
    const J3 = regime === "micro" ? jaugeSeuils({ ligne, now, activite: m.vrm_micro_options && m.vrm_micro_options.activite === "services" ? "services" : "vente", debut: m.vrm_debut_activite || null }) : null;
    const D = dac7ParPlateforme({ ligne, annee: now.getFullYear() });
    const cadences = ligneDatesVersement(ad ? { ...ad, total: ad.datees && Number.isInteger(ad.datees.n) ? ad.datees.n + Number(ad.n) : void 0 } : null);
    const cot = micro ? cotisationsAnnee({ ligne, annee: an, taux: tauxUrssaf, payer: aPayerUrssaf }) : null;
    const ch = m.vrm_compta && an <= now.getFullYear() ? comptaChargesAnnee(m.vrm_compta, an, maintenant) : null, dep = /* @__PURE__ */ new Map(), aj = (k, v) => {
      if (v > 0) dep.set(k, Math.round(((dep.get(k) || 0) + v) * 100) / 100);
    };
    if (ch) {
      for (const x of ch.depLignes) aj("=" + (String(x.cat || "").trim() || "?"), Number(x.montant) || 0);
      aj("packs", ch.packTotal);
      aj("abos", ch.aboTotal);
      aj("fixes", ch.fixesTotal);
      aj("ebay", ch.ebayTotal);
    }
    const at = ligne ? typeof ligne.at === "number" ? ligne.at : Date.parse(ligne.at || "") || null : null;
    return {
      lu: !!ligne,
      at,
      annee: an,
      annees: ligne ? [.../* @__PURE__ */ new Set([now.getFullYear(), ...ligne.mois.map((x) => Number(String(x && x.ym).slice(0, 4)))])].filter((y) => y > 2e3).sort((a, b) => b - a) : [now.getFullYear()],
      regime,
      rythme,
      micro,
      taux: micro ? tauxUrssaf() : null,
      prevision: prev,
      suivi,
      mois: mois(an),
      avant: ligne && ligne.mois.some((x) => x && String(x.ym).startsWith(String(an - 1))) ? mois(an - 1) : null,
      total: tot,
      totalAvant: totAvant && totAvant.mois ? totAvant : null,
      cotis: cot,
      cascade: cascadeDe(bAn, tot ? { ca: tot.ca, n: tot.n, cotis: cot ? cot.total : null } : null),
      cascadeRaison: !B ? "publication" : !pubV ? "versements" : "",
      depenses: ch ? { total: Math.round(ch.total * 100) / 100, L: [...dep].map(([k, v]) => ({ k, v })).sort((x, y) => y.v - x.v) } : null,
      seuils: J3,
      dac7: D ? { ventes: DAC72.ventes, centimes: DAC72.centimes, L: D.plateformes } : null,
      aDater: ad && Number(ad.n) > 0 ? { n: Number(ad.n), ca: nombre2(ad.ca), ligne: cadences } : null,
      // Les ventes de l'année sans mois connu (comptées dans l'année) et celles qui peuvent être de cette année (jamais comptées).
      sansMois: tot && tot.aDaterSur ? tot.aDaterSur : null,
      peut: tot && tot.peut ? tot.peut : null
    };
  }
  function modeleMois({ main, pub, ext, ym, maintenant = Date.now() } = {}) {
    const m = preparer({ main, pub, ext }), ligne = ligneDe(m), regime = regimeFiscal(), x = ligne ? ligne.mois.find((q) => q && q.ym === ym) : null;
    const decl = declDuMois(pub, ym), livre = decl ? livreDesRecettes(entreeLivre(pub, decl, ym)) : null;
    const B = benefDe(m) ? beneficeDuMoisPub({ pub: benefDe(m), compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, ym, finDuMois(ym) > maintenant ? maintenant : null) : null;
    const d = m.vrm_urssaf_declare && moisDeclare(m.vrm_urssaf_declare, ym) ? m.vrm_urssaf_declare[ym] : null;
    const somme2 = livre ? livre.total : null;
    return {
      ym,
      ca: x ? nombre2(x.ca) : null,
      n: x ? Number(x.n) || 0 : null,
      cotis: urssafConcerne(regime) && x && nombre2(x.ca) != null ? aPayerUrssaf(nombre2(x.ca), tauxUrssaf(ym)) : null,
      cascade: cascadeDe(B, x && nombre2(x.ca) != null ? { ca: nombre2(x.ca), n: Number(x.n) || 0, cotis: urssafConcerne(regime) ? aPayerUrssaf(nombre2(x.ca), tauxUrssaf(ym)) : null } : null),
      declare: d ? { ca: d.ca, montant: d.montant == null ? null : d.montant, at: d.at || null } : null,
      ventes: livre ? donneesExportComptable({ ...entreeExport(m, pub, ligne, regime, livre, ym, maintenant), periode: ym }).ventes : null,
      somme: somme2,
      // Le détail et le total publié parlent-ils des mêmes ventes ? Sinon rien n'est noté « déclaré » depuis le panneau.
      coherent: somme2 != null && x && nombre2(x.ca) != null ? Math.round(somme2 * 100) === Math.round(Number(x.ca) * 100) : false
    };
  }
  var entreeLivre = (pub, decl, periode) => {
    const R = /* @__PURE__ */ new Map();
    for (const ym of bornesPeriode(periode).yms) for (const l of relevesDuMois(pub, ym) || []) R.set(l[0] === "Vinted" ? "vinted:" + l[2] : String(l[2]), l);
    return { decl, periode, numDe: (id) => {
      const r = R.get(id);
      return r && r[8] || "";
    }, compteDe: (id) => {
      const r = R.get(id);
      return r && r[1] || decl.comptes && decl.comptes[id] || "";
    } };
  };
  var entreeExport = (m, pub, ligne, regime, livre, periode, maintenant) => ({
    recettes: livre,
    ligne,
    regime,
    taux: tauxUrssaf(),
    montantPeriode: montantPeriodeUrssaf,
    aPayer: aPayerUrssaf,
    libelleRegime: (r) => r == null ? "" : { micro: "Micro-entrepreneur", particulier: "Particulier", societe: "Société", marge: "Régime de la marge" }[r] || String(r),
    maintenant,
    compta: m.vrm_compta || null,
    releve: bornesPeriode(periode).yms.flatMap((ym) => relevesDuMois(pub, ym) || [])
  });
  function exporter({ main, pub, ext, periode, maintenant = Date.now() } = {}) {
    const m = preparer({ main, pub, ext }), ligne = ligneDe(m), b = bornesPeriode(periode);
    if (!b) return null;
    const L = b.yms.map((ym) => declDuMois(pub, ym));
    if (L.some((x) => !x)) return null;
    const decl = { lignes: L.flatMap((x) => x.lignes), aDater: [], ecartees: [], comptes: Object.assign({}, ...L.map((x) => x.comptes)) };
    const livre = livreDesRecettes(entreeLivre(pub, decl, periode)), d = donneesExportComptable({ ...entreeExport(m, pub, ligne, regimeFiscal(), livre, periode, maintenant), periode });
    return { nom: nomFichierImport(periode), csv: csvImportComptable(d), n: d.nVentes, complet: { nom: nomFichierExport(periode, "csv"), csv: csvExportComptable(d) } };
  }
  function noterDeclares({ main, pub, ext, mois, maintenant = Date.now() } = {}) {
    const m = preparer({ main, pub, ext }), ligne = ligneDe(m), out = {};
    if (!ligne) return { ok: false, code: "pas-lu" };
    if (Object.values(ligne.sources || {}).some((x) => x === "pasSu")) return { ok: false, code: "incomplet" };
    for (const ym of mois) {
      if (moisDeclare(m.vrm_urssaf_declare, ym)) continue;
      const fin = finDuMois(ym) + 1, at = typeof ligne.at === "number" ? ligne.at : Date.parse(ligne.at || "");
      if (!(maintenant >= fin)) return { ok: false, code: "pas-fini" };
      if (!(at >= fin)) return { ok: false, code: "vieux" };
      const x = modeleMois({ main, pub, ext, ym, maintenant }), vide = !ligne.mois.some((q) => q && q.ym === ym);
      if (!vide && !x.coherent) return { ok: false, code: "detail" };
      const D = declDuMois(pub, ym), ids = vide ? [] : D.lignes.map((l) => String(l.id));
      out[ym] = { ids, n: ids.length, ca: vide ? 0 : Math.round(x.ca * 100) / 100, montant: null, paye: null, regle: "versement", at: maintenant };
    }
    const pcpDe = precomptePour({ ligne, types: pub && pub.pc ? pub.pc.types : void 0, typesVinted: pub && pub.pc ? pub.pc.typesVinted : void 0, releve: lireReleve(m.vrm_urssaf_precompte || null), reglage: m[CLE_RETENUES] || null, taux: tauxUrssaf }), pcp = pcpDe(Object.keys(out));
    if (pcp && pcp.concerne) {
      if (pcp.etat !== "lu") return { ok: false, code: "precompte" };
      for (const ym of Object.keys(out)) {
        const p = precompteDeDeclaration(pcpDe([ym]));
        if (p) out[ym].precompte = p;
      }
    }
    return { ok: true, declare: out };
  }
  function modeleStats({ s, P, site = "", main = null, ext = null, pub = null, maintenant = Date.now() } = {}) {
    const T = ventesDeStats(s);
    if (!T) return null;
    const V = ventesValides(T, site), b = bornesG(P, V, maintenant), L = dansG(V, b), A = L.map((l) => ({ ...l }));
    const ch = chaleur(L);
    const Y = annees(V, maintenant), an = P.type === "tout" ? Y[Y.length - 1] : P.type === "plage" ? new Date(b.a - 1).getFullYear() : P.annee, som = somme(L), pr = prixClasses(L), dl = delaisClasses(A), cas = cascade(A);
    const TP = Array.isArray(s.top) ? s.top.filter((t) => t[0] >= b.de && t[0] < b.a && (!site || t[5] === site)) : null, D = delaisPar(L, (a) => a.marque), vues = L.map((l) => l.vues).filter((x) => x != null).sort((x, y) => x - y);
    const parAch = /* @__PURE__ */ new Map();
    for (const l of L) if (l.acheteur != null) parAch.set(l.acheteur, (parAch.get(l.acheteur) || 0) + 1);
    const fois = [...parAch.values()], ymsP = moisDeBornes(b, maintenant), off = s.off ? ymsP.map((ym) => s.off[ym]).filter(Boolean) : [], so = (i) => off.reduce((t, x) => t + (Number(x[i]) || 0), 0);
    const m = main ? preparer({ main, pub, ext }) : null, ligne = m ? ligneDe(m) : null, regime = m ? regimeFiscal() : null, ann = m && benefDe(m) ? m.vrm_benefice_jours.annulees || null : null;
    const benef = s.seul ? ymsP.map((ym) => {
      const k = cascade(A.filter((l) => jourVente(l.ts).slice(0, 7) === ym));
      return { ym, v: k && k.k ? k.reste / 100 : null, k: k ? k.k : 0, n: k ? k.n : 0 };
    }) : m && benefDe(m) && !site ? ymsP.map((ym) => {
      const B = beneficeDuMoisPub({ pub: benefDe(m), compta: m.vrm_compta || null, ligneUrssaf: ligne, regime }, ym, finDuMois(ym) > maintenant ? maintenant : null);
      return { ym, v: B ? B.netFinal != null ? B.netFinal : B.netConnu : null, k: B ? B.nCout : 0, n: B ? B.n : 0 };
    }) : null;
    return {
      n: som.n,
      c: som.c,
      b,
      sites: s.d.site.slice(),
      periode: P,
      precedente: voisine(P, -1, V, maintenant),
      suivante: voisine(P, 1, V, maintenant),
      annees: Y,
      depuis: premiereVente(V),
      cumul: V.length ? cumul(V, P, maintenant) : null,
      colonnes: V.length ? colonnesPeriode(V, P, maintenant) : null,
      comparer: an ? comparerAnnees(V, an, maintenant) : null,
      heures: ch ? { n: ch.n, sansHeure: ch.sansHeure, C: Array.from({ length: 8 }, (_, k) => ch.grille.reduce((t, l) => t + l[k], 0)) } : null,
      semaine: semaineVentes(L).jours.map((x) => x.n),
      prix: pr,
      delai: dl,
      marque: rangs(A, (a) => a.marque, 5),
      fichesMarque: (rangs(A, (a) => a.marque, 5) || { L: [] }).L.map((g) => chiffresMarque(A, A, g.k)),
      categorie: rangs(A, (a) => a.cat, 5),
      taille: rangs(A, (a) => a.taille, 6),
      pays: rangs(A, (a) => a.pays, 5),
      comptes: parts(L, (l) => l.compte ? l.plateforme + "|" + l.compte : "", 6),
      cascade: cas,
      top: TP ? triTop(TP) : null,
      topMarge: TP ? triMarge(TP) : null,
      points: s.pts || null,
      transporteurs: s.tr || null,
      envoi: s.env || null,
      margeMarque: margeParMarque(A, 6),
      margeAchat: margeParAchat(A),
      delaiMarque: D ? D.groupes.filter((g) => g.k && g.mediane != null && g.nDelai >= 3).sort((x, y) => x.mediane - y.mediane).slice(0, 6) : [],
      favoris: favorisEtVente(L),
      vues: vues.length ? { n: vues.length, mediane: vues.length % 2 ? vues[(vues.length - 1) / 2] : (vues[vues.length / 2 - 1] + vues[vues.length / 2]) / 2 } : null,
      acheteurs: { lus: fois.reduce((x, y) => x + y, 0), gens: fois.length, reviennent: fois.filter((x) => x > 1).length, C: [1, 2, 3, 4].map((n) => fois.filter((x) => n === 4 ? x >= 4 : x === n).length) },
      offres: off.length ? { recues: so(0), acceptees: so(1), parOffre: so(2), cout: so(3) } : null,
      benefice: benef,
      annulations: !s.seul && ann && (!site || site === "Vinted") ? ymsP.map((ym) => ({ ym, n: Array.isArray(ann[ym]) ? Number(ann[ym][0]) || 0 : 0 })) : null
    };
  }
  var moisDeBornes = (b, maintenant) => {
    const out = [];
    for (let d = new Date(b.de); d.getTime() < b.a && d.getTime() <= maintenant; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(`${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}`);
    return out.slice(-24);
  };
  var echelle = gradues;
  function coupDoeilPanneau({ cg, P, maintenant = Date.now() } = {}) {
    if (!cg || typeof cg !== "object") return null;
    const b = !P || P.type === "tout" ? { de: 0, a: maintenant + 864e5 } : bornesG(P, [], maintenant);
    if (!b || !Number.isFinite(b.de) || !Number.isFinite(b.a)) return null;
    return { ...coupDoeil({ achats: cg.achats || null, retirer: cg.retirer || null, aVenir: cg.aVenir || null, stock: cg.stock || null, de: b.de, a: b.a, comptes: cg.comptes || [] }), at: Number(cg.at) || null };
  }
  return __toCommonJS(modele_exports);
})();
globalThis.__vrmGestionRegles = __vrmGestionRegles;
