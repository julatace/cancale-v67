// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR DES BORDEREAUX DE L'APP, RECOPIÉ — ⚠️ NE PAS MODIFIER À LA MAIN.
//  Fabriqué par scripts/recopier-moteur-bordereaux.cjs depuis le code de l'app (117 déclarations d'App.jsx et de ses
//  écrans : composerBordereaux, poserBordereau, tamponnerBordereau, choisirTampon…, et les modules qu'elles importent).
//  Julien (29 déc.) : « le tamponnage des bordereaux et l'impression des bordereaux exactement pareils dans l'extension
//  que dans l'application ». Le fond de l'extension pose les réglages lus (poserContexte), la réponse brute de l'abonnement
//  (poserAbonnement) et la langue (poserLangue), puis appelle composerBordereaux comme l'app. Pour changer une règle :
//  la changer dans l'app, puis relancer le script (`--verifie` rougit sinon).
//  Modules empaquetés : 22 (dont 3 adaptateurs de l'extension).
// ════════════════════════════════════════════════════════════════════════════
var __vrmBordereauxAppLib = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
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
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // scripts/moteur-bordereaux/pdf-lib.cjs
  var require_pdf_lib = __commonJS({
    "scripts/moteur-bordereaux/pdf-lib.cjs"(exports, module) {
      module.exports = globalThis.PDFLib;
    }
  });

  // src/impression/planche4.js
  var planche4_exports = {};
  __export(planche4_exports, {
    A4: () => A4,
    ECHELLE_MIN: () => ECHELLE_MIN,
    GOUTTIERE_MM: () => GOUTTIERE_MM,
    MARGE_MM: () => MARGE_MM,
    MM: () => MM2,
    PAR_FEUILLE: () => PAR_FEUILLE,
    caseA4: () => caseA4,
    echelleDans: () => echelleDans,
    imposerPlanche: () => imposerPlanche,
    planDePlanche: () => planDePlanche
  });
  function caseA4(k, { marge = MARGE_MM * MM2, gouttiere = GOUTTIERE_MM * MM2 } = {}) {
    const col = k % 2, lig = k < 2 ? 0 : 1;
    const W = A4.w / 2, H = A4.h / 2;
    const x = col === 0 ? marge : W + gouttiere;
    const w = W - marge - gouttiere;
    const yHaut = A4.h - (lig === 0 ? marge : H + gouttiere);
    const h = H - marge - gouttiere;
    return { x, y: yHaut - h, w, h };
  }
  function echelleDans(p, boite) {
    const droit = Math.min(boite.w / p.w, boite.h / p.h, 1);
    const tourne = Math.min(boite.w / p.h, boite.h / p.w, 1);
    return tourne > droit + 1e-6 ? { echelle: tourne, tourne: true } : { echelle: droit, tourne: false };
  }
  function planDePlanche(pages) {
    const P = Array.isArray(pages) ? pages : [];
    const b0 = caseA4(0);
    const info = P.map((p) => p && p.w > 0 && p.h > 0 ? echelleDans(p, b0) : { echelle: 0, tourne: false });
    const estEtiquette = info.map((x) => x.echelle >= ECHELLE_MIN);
    const echelles = info.filter((x, i) => estEtiquette[i]).map((x) => x.echelle);
    const echelle = echelles.length ? Math.min(...echelles) : 1;
    const feuilles = [];
    let cur = null;
    P.forEach((p, i) => {
      if (!estEtiquette[i]) {
        cur = null;
        feuilles.push({ type: "entiere", index: i });
        return;
      }
      if (!cur || cur.cases.length >= PAR_FEUILLE) {
        cur = { type: "planche", cases: [] };
        feuilles.push(cur);
      }
      cur.cases.push({ index: i, k: cur.cases.length, tourne: info[i].tourne });
    });
    return { feuilles, echelle, etiquettes: estEtiquette.filter(Boolean).length, entieres: estEtiquette.filter((x) => !x).length };
  }
  async function imposerPlanche(PL, src) {
    const { PDFDocument, rgb, degrees } = PL;
    const pagesSrc = src.getPages();
    const plan = planDePlanche(pagesSrc.map((p) => {
      const s = p.getSize();
      return { w: s.width, h: s.height };
    }));
    const out = await PDFDocument.create();
    for (const f of plan.feuilles) {
      if (f.type === "entiere") {
        const [cp] = await out.copyPages(src, [f.index]);
        out.addPage(cp);
        continue;
      }
      const feuille = out.addPage([A4.w, A4.h]);
      const emb = await out.embedPages(f.cases.map((c) => pagesSrc[c.index]));
      f.cases.forEach((c, j) => {
        const b = caseA4(c.k), e = emb[j], s = plan.echelle;
        const w = (c.tourne ? e.height : e.width) * s, h = (c.tourne ? e.width : e.height) * s;
        const x0 = b.x + (b.w - w) / 2, y0 = b.y + (b.h - h) / 2;
        if (c.tourne) feuille.drawPage(e, { x: x0 + w, y: y0, xScale: s, yScale: s, rotate: degrees(90) });
        else feuille.drawPage(e, { x: x0, y: y0, xScale: s, yScale: s });
      });
      const gris = rgb(0.6, 0.6, 0.6), n = f.cases.length;
      const tirets = { dashArray: [4, 4], thickness: 0.5, color: gris };
      if (n > 1) feuille.drawLine({ start: { x: A4.w / 2, y: n > 2 ? MARGE_MM * MM2 : A4.h / 2 }, end: { x: A4.w / 2, y: A4.h - MARGE_MM * MM2 }, ...tirets });
      if (n > 2) feuille.drawLine({ start: { x: MARGE_MM * MM2, y: A4.h / 2 }, end: { x: A4.w - MARGE_MM * MM2, y: A4.h / 2 }, ...tirets });
    }
    return { doc: out, plan };
  }
  var MM2, A4, MARGE_MM, GOUTTIERE_MM, ECHELLE_MIN, PAR_FEUILLE;
  var init_planche4 = __esm({
    "src/impression/planche4.js"() {
      MM2 = 72 / 25.4;
      A4 = { w: 210 * MM2, h: 297 * MM2 };
      MARGE_MM = 5;
      GOUTTIERE_MM = 1;
      ECHELLE_MIN = 0.85;
      PAR_FEUILLE = 4;
    }
  });

  // src/moteur-bordereaux-app.js
  var moteur_bordereaux_app_exports = {};
  __export(moteur_bordereaux_app_exports, {
    choisirTampon: () => choisirTampon,
    composerBordereaux: () => composerBordereaux,
    ditsDuContexte: () => ditsDuContexte,
    etatAbonnement: () => etatAbonnement2,
    imprimerPourExtension: () => imprimerPourExtension,
    lectureSeuleActive: () => lectureSeuleActive,
    poserAbonnement: () => poserAbonnement,
    poserContexte: () => poserContexte,
    poserLangue: () => poserLangue,
    reglageTamponsChoisi: () => reglageTamponsChoisi
  });

  // scripts/moteur-bordereaux/app.js
  var CTX = { donnees: {}, dits: [] };
  var poserContexte = (c) => {
    CTX = { donnees: c && c.donnees || {}, dits: [] };
  };
  var ditsDuContexte = () => CTX.dits.slice();
  var copie = (v) => v == null ? v : JSON.parse(JSON.stringify(v));
  var load = (k, d) => Object.prototype.hasOwnProperty.call(CTX.donnees, k) && CTX.donnees[k] != null ? copie(CTX.donnees[k]) : d;
  var toast = (m) => {
    CTX.dits.push(String(m == null ? "" : m));
  };
  var libererOngletPdf = () => {
  };
  var demanderPlacementTampon = async () => null;
  var memoriserPositionTampon = () => {
  };
  var chargerPdfjs = async () => {
    const L = globalThis.pdfjsLib;
    if (!L) throw new Error("pdf.js");
    return L;
  };

  // mots:i18n
  var MOTS = { "fr": { "impr.offrePasLue": "Offre pas lue : titre seul, sans N°", "impr.retour.pdfBas": "Achat renvoyé · pas une vente", "impr.retour.pdfHaut": "RETOUR", "impr.retour.pdfPied": "Bordereau de retour VRM · tu renvoies un achat", "tampons.apx.numQ": "N° ?", "tampons.apx.titreNumQ": "{titre} · N° ?" }, "en": { "impr.offrePasLue": "Plan not read: title only, no number", "impr.retour.pdfBas": "Purchase sent back · not a sale", "impr.retour.pdfHaut": "RETURN", "impr.retour.pdfPied": "VRM return label · you are sending back a purchase", "tampons.apx.numQ": "No. ?", "tampons.apx.titreNumQ": "{titre} · No. ?" }, "es": { "impr.offrePasLue": "Plan no leído: solo el título, sin número", "impr.retour.pdfBas": "Compra devuelta · no es una venta", "impr.retour.pdfHaut": "DEVOLUCIÓN", "impr.retour.pdfPied": "Etiqueta de devolución VRM · devuelves una compra", "tampons.apx.numQ": "N.º ?", "tampons.apx.titreNumQ": "{titre} · N.º ?" }, "it": { "impr.offrePasLue": "Piano non letto: solo il titolo, senza numero", "impr.retour.pdfBas": "Acquisto rispedito · non una vendita", "impr.retour.pdfHaut": "RESO", "impr.retour.pdfPied": "Etichetta di reso VRM · rispedisci un acquisto", "tampons.apx.numQ": "N° ?", "tampons.apx.titreNumQ": "{titre} · N° ?" }, "de": { "impr.offrePasLue": "Abo nicht gelesen: nur der Titel, ohne Nummer", "impr.retour.pdfBas": "Kauf zurückgeschickt · kein Verkauf", "impr.retour.pdfHaut": "RÜCKSENDUNG", "impr.retour.pdfPied": "VRM-Rücksendeetikett · du schickst einen Kauf zurück", "tampons.apx.numQ": "Nr. ?", "tampons.apx.titreNumQ": "{titre} · Nr. ?" } };
  var langue = "fr";
  var poserLangue = (l) => {
    langue = MOTS[l] ? l : "fr";
  };
  var LOCALES = { fr: "fr-FR", en: "en-GB", es: "es-ES", it: "it-IT", de: "de-DE" };
  var localeCourante = () => LOCALES[langue] || "fr-FR";
  var nombre = (n, opts) => n == null || Number.isNaN(Number(n)) ? "—" : Number(n).toLocaleString(localeCourante(), opts);
  var remplir = (s, vars) => vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in vars)) return m;
    const v = vars[k];
    return typeof v === "number" ? nombre(v) : String(v == null ? "" : v);
  }) : String(s);
  var brut = (k) => {
    const d = MOTS[langue] || MOTS.fr;
    return d[k + ".art"] != null ? d[k + ".art"] : d[k] != null ? d[k] : MOTS.fr[k + ".art"] != null ? MOTS.fr[k + ".art"] : MOTS.fr[k];
  };
  var tr = (k, vars) => {
    const v = brut(k);
    return v == null ? String(k) : remplir(v, vars);
  };

  // src/abonnement/lectureSeule.js
  var lectureSeuleDe = (x) => !!x && typeof x === "object" && !x.proprietaire && x.acces === false && x.lecture === true;

  // src/abonnement/etatAbonnement.js
  var JOUR_MS = 864e5;
  function joursAvant(finIso, maintenant = Date.now()) {
    const t = Date.parse(finIso || "");
    if (!Number.isFinite(t)) return null;
    return Math.max(0, Math.ceil((t - maintenant) / JOUR_MS));
  }
  var dateCourte = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(localeCourante(), { day: "numeric", month: "long", timeZone: "Europe/Paris" });
    } catch (_) {
      return "";
    }
  };
  var STATUTS_TERMINES = /* @__PURE__ */ new Set(["canceled", "incomplete_expired", "incomplete", "paused"]);
  function pauseLue(p) {
    if (!p || typeof p !== "object") return null;
    const ok = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
    if (!ok(p.debut) || !ok(p.reprise) || !ok(p.prelevement) || ![1, 2, 3].includes(p.mois)) return null;
    const m = p.montant && typeof p.montant === "object" && Number.isInteger(p.montant.centimes) && typeof p.montant.devise === "string" && /^[a-z]{3}$/i.test(p.montant.devise) ? { centimes: p.montant.centimes, devise: p.montant.devise.toUpperCase(), remise: Number.isFinite(p.montant.remise) ? p.montant.remise : null } : null;
    return { debut: p.debut, reprise: p.reprise, prelevement: p.prelevement, mois: p.mois, enCours: p.enCours === true, montant: m };
  }
  function etatAbonnement(x, maintenant = Date.now()) {
    if (x === void 0) return { etat: "chargement" };
    if (!x || typeof x !== "object") return { etat: "pas-su" };
    const lectureSeule = lectureSeuleDe(x);
    const prixAbo = x.prixAbonnement && typeof x.prixAbonnement.texte === "string" && x.prixAbonnement.texte.trim() ? x.prixAbonnement.texte.trim() : null;
    const pa = x.prixAbonnement && typeof x.prixAbonnement === "object" ? x.prixAbonnement : null;
    const prixDetail = pa && Number.isFinite(Number(pa.montant)) && pa.montant != null && typeof pa.devise === "string" && /^[a-z]{3}$/i.test(pa.devise) ? { montant: Number(pa.montant), devise: pa.devise.toUpperCase(), intervalle: typeof pa.intervalle === "string" ? pa.intervalle : "", nIntervalles: Number.isInteger(pa.nIntervalles) && pa.nIntervalles > 1 ? pa.nIntervalles : 1 } : null;
    const pause = pauseLue(x.pause);
    const pp = x.pausePossible && typeof x.pausePossible === "object" ? x.pausePossible : null;
    const base = {
      lectureSeule,
      acces: x.acces,
      prixAbonnement: prixAbo,
      prixDetail,
      finPeriode: x.finPeriode || null,
      pause,
      pausePossible: pp ? {
        ok: pp.ok === true,
        raison: typeof pp.raison === "string" ? pp.raison : null,
        prochaine: typeof pp.prochaine === "string" ? pp.prochaine : null,
        propositions: Array.isArray(pp.propositions) ? pp.propositions.map((q) => pauseLue(q)).filter(Boolean) : []
      } : null
    };
    const es = !x.statut && x.essaiServeur && typeof x.essaiServeur === "object" && Date.parse(x.essaiServeur.fin || "") > maintenant ? x.essaiServeur : null;
    if (es) base.essaiSansCarte = { jours: joursAvant(es.fin, maintenant), finLe: dateCourte(es.fin), finIso: es.fin };
    if (x.proprietaire) return { ...base, etat: "proprietaire", lectureSeule: false };
    const statut = String(x.statut || "");
    if (statut === "trialing") {
      const jours = joursAvant(x.finPeriode, maintenant);
      return { ...base, etat: x.annuleFinPeriode ? "essai-resilie" : "essai", jours, finLe: x.finPeriode ? dateCourte(x.finPeriode) : "" };
    }
    if (statut === "en_pause") return { ...base, etat: "pause", finLe: pause ? dateCourte(pause.reprise) : "" };
    if (statut === "active") return { ...base, etat: x.annuleFinPeriode ? "resilie" : "actif", finLe: x.finPeriode ? dateCourte(x.finPeriode) : "" };
    if (statut === "past_due" || statut === "unpaid") return { ...base, etat: x.acces === false ? "expire" : "impaye", impaye: true };
    if (x.acces === false && !statut && !x.peutGerer) return { ...base, etat: "sans", nouveau: true };
    if (x.acces === false) return { ...base, etat: "expire", ancien: STATUTS_TERMINES.has(statut) || !!x.peutGerer };
    if (x.plan === "gratuit" && !statut && !x.peutGerer && !x.finAncien) return { ...base, etat: "sans", nouveau: true };
    if (x.configure === false) return { ...base, etat: "non-branche" };
    return { ...base, etat: "sans" };
  }

  // scripts/moteur-bordereaux/abonnement.js
  var _abo;
  var _ecoutes = /* @__PURE__ */ new Set();
  var poserAbonnement = (x) => {
    _abo = x && typeof x === "object" ? x : void 0;
    _ecoutes.forEach((f) => {
      try {
        f(_abo);
      } catch (_) {
      }
    });
  };
  var abonnementPublie = () => _abo;
  function suivreAbonnement(f) {
    _ecoutes.add(f);
    return () => _ecoutes.delete(f);
  }
  var etatAbonnement2 = etatAbonnement;
  var lectureSeuleActive = () => etatAbonnement(_abo).lectureSeule === true;

  // api/_lib/plateformes-ouvertes.js
  var PLATEFORMES_TOUTES_PO = Object.freeze(["vinted", "leboncoin", "vestiaire", "ebay"]);
  var PLATEFORMES_POUR_TOUS = Object.freeze(["vinted", "ebay"]);
  var NOMS_PO = { vinted: "Vinted", leboncoin: "Leboncoin", vestiaire: "Vestiaire Collective", ebay: "eBay" };
  var enListe = (l) => l.length <= 1 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1];
  function phraseBientot() {
    const fermees = PLATEFORMES_TOUTES_PO.filter((p) => !PLATEFORMES_POUR_TOUS.includes(p)).map((p) => NOMS_PO[p]);
    const ouvertes = PLATEFORMES_TOUTES_PO.filter((p) => PLATEFORMES_POUR_TOUS.includes(p)).map((p) => NOMS_PO[p]);
    if (!fermees.length) return "Cette plateforme n’est pas ouverte à ton compte. Rien n’est parti.";
    return `${enListe(fermees)} ${fermees.length > 1 ? "arrivent" : "arrive"} bientôt dans VRM : pour l’instant, VRM sert ${enListe(ouvertes)}. Rien n’est parti.`;
  }
  var PHRASE_BIENTOT = phraseBientot();

  // api/_lib/plan-offres.js
  var PRIX_EXTENSION_ANNUEL_CENTIMES = 9999;
  var PRIX_PRO_ANNUEL_CENTIMES = 19999;
  var PRIX_ILLIMITE_ANNUEL_CENTIMES = 24999;
  var PRIX_ANNUEL_CENTIMES = Object.freeze({ extension: PRIX_EXTENSION_ANNUEL_CENTIMES, pro: PRIX_PRO_ANNUEL_CENTIMES, illimite: PRIX_ILLIMITE_ANNUEL_CENTIMES });
  var OFFRES_VENDUES = Object.freeze(["gratuit", "extension", "pro", "illimite"]);
  var LIMITES_OFFRES = Object.freeze({
    gratuit: Object.freeze({ comptesVinted: 1, republications: 5, favoris: 10, offresJour: 2, kops: false, crm: false, compta: false, app: "apercu", numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: "vinted", ia: false }),
    // (22 déc., grille) 10 € et 20 € : UNE plateforme choisie (`plateformes: 'une'`, Vinted ou eBay, rangée par le serveur) ;
    // 25 € (`illimite`) : toutes. 20 € = tout VRM sur sa plateforme (Kops, CRM, N° VRM, achats reliés, filigrane, IA).
    // (22 déc. soir, Julien par le coordinateur) 9,99 € = une plateforme au choix, TOUT VRM en illimité SANS IA (Ventes, Annonces,
    // Achats, Argent, compta, N° VRM, achats reliés, filigrane, offres, favoris, republication) ; CRM et Kops restent à 19,99 €
    // (« 20 € … plus le CRM ») ; l'IA à 19,99 et 24,99.
    // ⚠️ (23 déc., 14 h 27, Julien : « c'est à partir de 19,99 la compta… 9,99, c'est toutes les automatisations de VRM sans IA… »,
    // « tu peux voir tes achats et tes ventes, mais pas la somme… ça relève de la comptabilité », « ni les analyses ») :
    // `compta` (totaux, sommes, analyses, statistiques, export, URSSAF) FERMÉE au Gratuit et à 9,99 € ; ouverte dès 19,99 €.
    // Remplace « compta » de la ligne du 22 déc. soir ci-dessus. Le détail (chaque vente, chaque achat avec son montant) reste.
    // ⚠️⚠️ (23 déc., Julien, lot essentiel-leger — remplace la ligne du 22 déc. soir et `plateformes: 'une'`) :
    //   · 9,99 € « Essentiel » (`extension`) : Vinted OU eBay, au choix (la grille est la même pour les deux) ; ses ventes, achats, messages, favoris
    //     et messages aux favoris, colis, bordereaux, codes de retrait, e-mails, automatisations ; SON numéro à lui (sa règle,
    //     src/numeroEcrit.js) ; PAS : la numérotation de VRM (pool, N° donné seul, N° VRM tamponné), les achats reliés et le
    //     bénéfice, le filigrane (« Republier à la main » reste), le Stock, la compta, les statistiques, le CRM, l'IA, les bots ;
    //   · 19,99 € « Tout VRM » (`pro`) : Vinted OU eBay, au choix, tout le reste (IA comprise) ; 24,99 € : les deux.
    //   eBay reste « Bientôt » dans le choix tant qu'api/_lib/plateformes-ouvertes.js ne l'ouvre pas.
    extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false, compta: false, app: "complete", numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: "une", ia: false }),
    pro: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, compta: true, app: "complete", numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: "une", ia: true }),
    illimite: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, compta: true, app: "complete", numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: "toutes", ia: true })
  });
  var NOMS_OFFRES = Object.freeze({ gratuit: "Gratuit", extension: "Starter", solo: "Une plateforme", pro: "Pro", illimite: "Elite" });
  var OFFRES = Object.freeze({
    gratuit: Object.freeze({ nom: NOMS_OFFRES.gratuit, phrase: "1 compte Vinted, 5 republications et 10 messages aux favoris par mois. Tes annonces actuelles, lues quand tu ouvres VRM." }),
    extension: Object.freeze({ nom: NOMS_OFFRES.extension, phrase: "Vinted ou eBay au choix (eBay bientôt), jusqu’à 5 comptes : tes ventes, tes achats, tes messages, tes favoris et les messages aux favoris de Vinted, tes colis, bordereaux et codes de retrait, les automatisations de Vinted sans quota (sur eBay, tout se fait à la main), 10 annonces rédigées par l’IA par mois, pour tester. Ton numéro à toi sur tes bordereaux. Stock, numérotation VRM, achats reliés, compta, statistiques, CRM et le reste de l’IA : à 19,99 €." }),
    solo: Object.freeze({ nom: NOMS_OFFRES.solo, phrase: "Une plateforme, tous tes comptes : tout VRM, sans limite, compta comprise." }),
    pro: Object.freeze({ nom: NOMS_OFFRES.pro, phrase: "Vinted ou eBay au choix (eBay bientôt), comptes illimités : tout VRM — stock et numérotation VRM, achats reliés et bénéfice, compta, statistiques, fiches des acheteurs eBay, lecture de ton bot d’achat et IA." }),
    illimite: Object.freeze({ nom: NOMS_OFFRES.illimite, phrase: "Vinted et eBay ensemble, bientôt : tout VRM, IA comprise, comptes illimités." })
  });
  var IA_EN_LIGNE = Object.freeze({
    // (23 déc., Julien, lot essentiel-leger) 9,99 € : l'IA reste à 19,99 €, MAIS 10 ANNONCES rédigées par l'IA sont OFFERTES par
    // mois civil (heure de Paris), sans report, abonné PAYÉ seulement (jamais pendant l'essai), AUCUNE réponse IA. Une « annonce
    // IA » = la génération COMPLÈTE d'un article (photos ⇒ tous les champs) : relancer ou ajuster le MÊME article (identité
    // vérifiée par le serveur) ne recompte pas (`generationsParCredit` 50 : borné, le budget aussi). Budget : 10 annonces ×
    // ≈ 0,006 € (avec la catégorie cran par cran) ≈ 0,06 €, relances comprises ≈ 0,20 € ; 0,50 € = la marge (~5 % de 9,99 €).
    // Ni l'IA de Chrome ni aucune autre IA à 9,99 € hors de ces 10 (`iaPermise` reste fermée).
    // (26 déc., Julien : « l'offre à 9,99, l'intelligence artificielle, c'est juste un test… c'est 20 annonces test par mois ») 10 ⇒ 20, dites « pour tester ».
    // (26 déc., le soir, Julien : « à 9,99, on peut mettre 10 annonces en fait ; 10 par mois, c'est déjà énorme ») 20 ⇒ 10, budget en proportion. Un
    // compteur déjà au-dessus de 10 ce mois-ci ⇒ « épuisé » (`droitsIa` compare, jamais une soustraction affichée).
    extension: Object.freeze({ annonces: 10, reponses: 0, illimiteAffiche: false, budgetCentimes: 25, offertes: true, generationsParCredit: 50 }),
    pro: Object.freeze({ annonces: 25, reponses: 1e3, illimiteAffiche: false, budgetCentimes: 220 }),
    // (23 déc., correction légale) 24,99 € est PLAFONNÉ : jamais affiché « illimité » (pratique trompeuse) ;
    // le compteur montre le vrai plafond, comme à 19,99 €.
    // (26 déc., Julien : « il faut forcément le baisser, c'est obligé ») À 2 000 / 20 000, un client qui utilisait tout coûtait ≈ 17 € d'IA pour
    // 24,99 € : ramené à 300 annonces et 5 000 réponses par mois, 5 € d'IA au plus (offre pas encore en vente).
    illimite: Object.freeze({ annonces: 300, reponses: 2e3, illimiteAffiche: false, budgetCentimes: 500 })
  });

  // api/_lib/plan-regle.js
  var PLAN_GRATUIT = "gratuit";
  var PLAN_EXTENSION = "extension";
  var PLAN_SOLO = "solo";
  var PLAN_PRO = "pro";
  var PLAN_ILLIMITE = "illimite";
  var ANCIENNES_CLES_SOLO = Object.freeze(["vrm_mensuel"]);
  var ANCIENNES_CLES_PRO = Object.freeze(["vrm_pro_mensuel", "vrm_pro_annuel"]);
  var PLANS_PAYANTS = Object.freeze(OFFRES_VENDUES.filter((p) => p !== PLAN_GRATUIT));
  var PLATEFORMES = Object.freeze(["vinted", "leboncoin", "ebay", "vestiaire"]);
  var PLATEFORMES_SOLO = Object.freeze(["leboncoin", "ebay", "vestiaire"]);
  var NOMS_PLATEFORMES_SOLO = Object.freeze({ vinted: "Vinted", leboncoin: "Leboncoin", ebay: "eBay", vestiaire: "Vestiaire Collective" });
  var plateformeValide = (p) => PLATEFORMES.includes(String(p == null ? "" : p));
  var PLATEFORMES_EXTENSION_CHOIX = Object.freeze(["vinted", "ebay"]);
  var PLATEFORMES_EXTENSION = Object.freeze(PLATEFORMES_EXTENSION_CHOIX.filter((p) => PLATEFORMES_POUR_TOUS.includes(p)));
  var ILLIMITE_PLATEFORMES = Object.freeze(["vinted", "ebay"]);
  var PLANS_UNE_PLATEFORME = Object.freeze(["extension", "pro"]);
  var plateformeExtension = (choix) => PLATEFORMES_EXTENSION_CHOIX.includes(String(choix == null ? "" : choix)) ? String(choix) : PLATEFORMES_EXTENSION[0];
  var OFFRES_PAR_SITE = Object.freeze(PLANS_UNE_PLATEFORME.flatMap((plan) => PLATEFORMES_EXTENSION_CHOIX.map((site) => Object.freeze({ plan, site, cle: plan + ":" + site }))));
  var PLATEFORMES_GRATUIT = Object.freeze(["vinted"]);
  var BOTS_ACHAT = Object.freeze(["kops", "vtools", "souk"]);
  var NOMS_BOTS = Object.freeze({ kops: "Kops", vtools: "V-Tools", souk: "Souk" });
  var SOURCES_VINTED = Object.freeze(["vinted", ...BOTS_ACHAT, "v-tools", "outil"]);
  var PLANS_META = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);
  var LIBRE = Object.freeze({ plan: null, plateforme: null, bride: false });
  var PLANS = Object.freeze([PLAN_GRATUIT, PLAN_EXTENSION, PLAN_SOLO, PLAN_PRO, PLAN_ILLIMITE]);
  var planValide = (p) => PLANS.includes(p);
  function regleVentes(x) {
    if (!x || typeof x !== "object") return LIBRE;
    if (x.proprietaire === true) return Object.freeze({ plan: PLAN_ILLIMITE, plateforme: null, bride: false });
    const plan = planValide(x.plan) ? x.plan : null;
    if (plan === PLAN_GRATUIT) return Object.freeze({ plan, plateforme: PLATEFORMES_GRATUIT[0], bride: true });
    const ps = x.plateformeSolo;
    const cvs = x.comptesVendeurs && typeof x.comptesVendeurs === "object" ? x.comptesVendeurs : null;
    const brut2 = ps && typeof ps === "object" ? ps.id : ps != null ? ps : cvs ? cvs.plateforme : null;
    if (plan === PLAN_EXTENSION || plan === PLAN_PRO) return Object.freeze({ plan, plateforme: plateformeExtension(brut2), bride: true });
    const p = plateformeValide(brut2) ? String(brut2) : null;
    const bride = plan === PLAN_SOLO && !!p;
    return Object.freeze({ plan, plateforme: bride ? p : null, bride });
  }
  var brideAutres = (r) => !!r && r.bride === true && !!r.plateforme;
  var signatureRegle = (r) => r && r.bride === true && r.plateforme ? (r.plan || "solo") + ":" + r.plateforme : "libre";
  var LG = LIMITES_OFFRES.gratuit;
  var QUOTAS_GRATUIT = Object.freeze({
    republication: Object.freeze({ plafond: LG.republications, periode: "mois" }),
    offre: Object.freeze({ plafond: LG.offresJour, periode: "jour" }),
    favori: Object.freeze({ plafond: LG.favoris, periode: "mois" })
  });
  var ACTIONS_QUOTA = Object.freeze(Object.keys(QUOTAS_GRATUIT));
  var RANG_OFFRE = Object.freeze({ gratuit: 0, extension: 1, solo: 2, pro: 2, illimite: 3 });
  var OFFRE_MINIMALE = Object.freeze({
    ia: PLAN_PRO,
    // l'IA (celle de Chrome comme une IA en ligne) — JAMAIS à 10 €
    negociation: PLAN_PRO,
    // (26 déc., Julien) la contre-offre AUTOMATIQUE par paliers : 19,99 € et + ; à la main, toutes les offres
    crm: PLAN_PRO,
    // fiches acheteurs (23 déc., arbitrage n° 3 : relances prédéfinies et évaluation de l'acheteur = automatisations, dès 9,99 €)
    // ⚠️ (23 déc., Julien, lot essentiel-leger) « le stock ne peut plus être juste » sans tout VRM : l'ÉCRAN Stock dès 19,99 €.
    // Les numéros eux-mêmes ne changent jamais (aucune réattribution) ; le N° reste visible sur la fiche, les rangées et le
    // bordereau ; seule la vue du Stock est fermée (src/abonnement/stockOffre.js, `EcranStockFerme`).
    stock: PLAN_PRO,
    compta: PLAN_PRO,
    // (23 déc., Julien : « à partir de 19,99 la compta ») totaux, analyses, statistiques, export, URSSAF
    // (23 déc., essentiel-leger) Relier une vente à son achat (et le bénéfice), la numérotation VRM, le filigrane : Tout VRM.
    achatsRelies: PLAN_PRO,
    emails: PLAN_EXTENSION,
    // (26 déc.) e-mails reliés et triés, dès 9,99 € (app et extension)
    numerosVrm: PLAN_PRO,
    // N° de rangement VRM (pool, N° donné seul, N° VRM tamponné)
    filigrane: PLAN_PRO,
    messagerieIaEbay: PLAN_PRO,
    // l'IA dans la messagerie eBay
    // (23 déc., Julien : « Kops, c'est dans l'option payante » ; « Kops, V-Tools, Souk… tous les bots ») LES BOTS D'ACHAT
    // (`BOTS_ACHAT`) : l'offre qui les ouvre. Paramétrable ICI seulement (app, serveur et extension lisent cette ligne).
    bots: PLAN_PRO,
    // (23 déc., Julien, gratuit et 9,99 € : « tu peux voir le détail, mais pas la somme et les calculs qui vont avec » ; « ni
    // les analyses ») LES SOMMES, CALCULS, STATISTIQUES ET ANALYSES : l'offre qui les ouvre. En dessous, un faux gabarit
    // (src/abonnement/calculsOffre.js), jamais le vrai chiffre ; le détail (chaque vente, chaque achat) reste net.
    calculs: PLAN_PRO,
    plusieursPlateformes: PLAN_ILLIMITE,
    // Vinted ET eBay
    leboncoin: PLAN_ILLIMITE,
    // quand ils ouvriront
    vestiaire: PLAN_ILLIMITE
  });
  function offreOuvre(plan, fonction) {
    if (plan == null) return true;
    const min = OFFRE_MINIMALE[String(fonction || "")];
    if (!min) return false;
    const r = RANG_OFFRE[plan];
    return r != null && r >= RANG_OFFRE[min];
  }
  var limitesDe = (plan) => LIMITES_OFFRES[plan] || (plan === PLAN_SOLO || plan == null ? LIMITES_OFFRES.illimite : LIMITES_OFFRES.pro);
  function droitsDuPlan(plan, site = void 0) {
    const L = limitesDe(plan);
    if (plan === PLAN_EXTENSION) {
      const d2 = droitsDuPlanBase(plan, L);
      const portee = porteeApp(plan, site);
      return Object.freeze({ ...d2, app: portee, appComplete: false, detailApp: portee === PORTEE_EBAY && d2.historique === true, automatismes: portee === PORTEE_EBAY ? false : d2.automatismes });
    }
    const d = droitsDuPlanBase(plan, L);
    return Object.freeze({ ...d, appComplete: d.app === "complete", detailApp: d.historique === true });
  }
  function droitsDuPlanBase(plan, L) {
    const commun = { comptesVinted: L.comptesVinted, kops: plan === PLAN_SOLO ? false : offreOuvre(plan, "bots"), calculs: offreOuvre(plan, "calculs"), negociation: offreOuvre(plan, "negociation"), stock: offreOuvre(plan, "stock"), crm: L.crm, numerosVrm: L.numerosVrm, achatsRelies: L.achatsRelies, filigrane: L.filigrane };
    if (plan === PLAN_GRATUIT) return Object.freeze({ ...commun, app: L.app, compta: false, export: false, statistiques: false, automatismes: false, offresAutoVinted: true, reglagesAutomatismes: true, quotas: QUOTAS_GRATUIT, plateformes: PLATEFORMES_GRATUIT, ia: false, historique: false, captureFond: false, totaux: false, effacementInactif: true });
    const tout = offreOuvre(plan, "compta");
    const unePf = PLANS_UNE_PLATEFORME.includes(plan);
    return Object.freeze({
      ...commun,
      app: tout ? "complete" : L.app,
      compta: tout,
      export: tout,
      statistiques: tout,
      automatismes: true,
      offresAutoVinted: true,
      reglagesAutomatismes: true,
      quotas: null,
      plateformes: unePf ? PLATEFORMES_EXTENSION : null,
      ia: iaPermise(plan),
      historique: true,
      captureFond: true,
      totaux: tout,
      effacementInactif: false
    });
  }
  var PORTEE_COMPLETE = "complete";
  var PORTEE_APERCU = "apercu";
  var PORTEE_EXTENSION = "extension";
  var PORTEE_EBAY = "ebay";
  var PORTEES_APP = Object.freeze([PORTEE_COMPLETE, PORTEE_APERCU, PORTEE_EXTENSION, PORTEE_EBAY]);
  var OFFRE_CIBLE_APP = PLAN_PRO;
  var ECRANS_APP_EXTENSION = Object.freeze(["settings", "menu", "extension", "connexions", "parrainage", "adistance", "emails"]);
  var ECRANS_APP_EBAY = Object.freeze(["settings", "menu", "annonces", "ventes", "messages", "espace_ebay", "ebay", "ebay_annonces", "cat_bord", "messites", "vintedaccounts", "parrainage", "emails"]);
  var REGLAGES_APP_EXTENSION = Object.freeze(["compte", "apparence", "notifications"]);
  var REGLAGES_APP_EBAY = Object.freeze(["compte", "plateformes", "ventes", "apparence", "notifications", "aide", "site-ebay"]);
  var ACTIONS_EBAY_AUTOMATISMES = Object.freeze(["autoregler", "autolancer", "crmregler", "crmpasser"]);
  function porteeApp(plan, site = void 0) {
    if (plan == null || plan === PLAN_PROPRIETAIRE) return PORTEE_COMPLETE;
    if (plan === PLAN_GRATUIT) return PORTEE_APERCU;
    if (plan === PLAN_EXTENSION) return site === "ebay" ? PORTEE_EBAY : PORTEE_EXTENSION;
    return RANG_OFFRE[plan] != null ? PORTEE_COMPLETE : PORTEE_EXTENSION;
  }
  var AVANTAGES_APP = Object.freeze(["stock", "compta", "ia"].filter((k) => OFFRE_MINIMALE[k] === OFFRE_CIBLE_APP));
  var ROUTES_APP = Object.freeze(["widget", "automatismes"]);
  var PLAN_PROPRIETAIRE = "proprietaire";
  var OFFRE_CIBLE_BOTS = OFFRE_MINIMALE.bots;
  var OFFRE_CIBLE_CALCULS = OFFRE_MINIMALE.calculs;
  var OFFRE_CIBLE_STOCK = OFFRE_MINIMALE.stock;
  var OFFRES_SANS_CALCULS = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, "calculs")));
  var CHAMPS_CALCULS_WIDGET = Object.freeze(["moneyMonth", "salesMonth", "moneyAuMoins", "moneyNonComptees", "received", "receivedAuMoins", "receivedManque", "receivedADater", "pending"]);
  var FLUX_HORS_OFFRE = Object.freeze([
    Object.freeze({ nom: "compta", re: /^harvest_[1-9]\d{0,19}_(?:billing|forme_releve|releve_[A-Za-z0-9_-]{1,40}|versement_[A-Za-z0-9_-]{1,40})$/ }),
    Object.freeze({ nom: "sante", re: /^harvest_[1-9]\d{0,19}_avis_laisses$/ })
  ]);
  var PLANS_FLUX_LEGERS = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, "compta")));
  var PLANS_SANS_IA = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, "ia")));
  var iaPermise = (plan) => plan === PLAN_PROPRIETAIRE || typeof plan === "string" && RANG_OFFRE[plan] != null && offreOuvre(plan, "ia");
  var SORTE_QUOTA = Object.freeze({ republier: "republication", favori: "favori", offre: "offre" });
  var SORTES_GESTE = Object.freeze([
    "republier",
    "favori",
    "achat",
    "offre",
    "baisse_prix",
    "bordereau",
    "clic",
    "auto",
    "kops",
    "filigrane",
    "plateforme",
    "negocier",
    // (27 déc.) Les sortes que l'extension demande aussi, et que la route refusait (400) même à un abonné : `message` (réponse, relance,
    // absence automatiques), `modif_annonce` (SON « Enregistrer »), `masquer` (vendue ailleurs), `depot`, `evaluation`.
    // `scripts/audit-v18-annonces.cjs` relève chaque sorte de l'extension et l'exige ici.
    "message",
    "modif_annonce",
    "masquer",
    "depot",
    "evaluation"
  ]);
  var STATUTS_VIVANTS = Object.freeze(["active", "trialing", "past_due"]);
  var IMPAYE_ACCES_MS = 14 * 864e5;
  var PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);
  var ACTIONS_EBAY_EXTENSION = Object.freeze([
    "authurl",
    "apptoken",
    "status",
    "deconnecter",
    "chercher",
    "alertes",
    "vendudirect",
    "sync",
    "relire",
    "limites",
    "parametres",
    "categories",
    "quantiteslire",
    "photosannonce",
    "relancer",
    "relanceverif",
    "recreer",
    "dormantes",
    "rupture",
    "retirer",
    "remettreretrait",
    "offreinfo",
    "offre",
    "autolire",
    "autoregler",
    "autolancer",
    "importannonces"
  ]);
  var IA_SORTES = Object.freeze(["annonce", "reponse"]);
  var IA_DEMANDES_PAR_GENERATION = Object.freeze({ annonce: 2, categorie: 6, prix: 1, reponse: 4, favori: 1, favori_lot: 2 });
  var IA_TARIF = Object.freeze({ entreeMicroParMillion: 3e5, sortieMicroParMillion: 25e5 });
  var IA_BORNES = Object.freeze({
    images: 6,
    octetsImage: 400 * 1024,
    caracteres: 24e3,
    texte: 12e3,
    contexte: 8e3,
    memoire: 4e3,
    schema: 12e3,
    sortieAnnonce: 2048,
    sortieReponse: 400,
    delaiMs: 25e3,
    sortiePrix: 160,
    textePrix: 1600,
    // (24 déc., lot ia-prix-propose) le prix : sortie de 160 jetons, demande de 1 600 caractères au plus
    sortieFavori: 120,
    // (24 déc., favoris-ia) un message à un favori : 1 ou 2 phrases (src/favorisIa.js `FAVORI_IA.sortieJetons`)
    sortieFavoriLot: 4096,
    // (27 déc.) trente messages d'un coup (src/favorisIa.js `FAVORI_LOT.sortieJetons`)
    jetonsParImage: 1290
    // borne haute (une image de 1024×1024 ; VRM envoie 768 px au plus)
  });
  var USAGES_IA_OFFERTE = Object.freeze(["annonce", "categorie"]);

  // src/abonnement/numerosOffre.js
  var numerosVrmPermis = (plan) => plan == null || droitsDuPlan(plan).numerosVrm === true;
  var offreLuePourTampon = (plan, reponse) => plan != null || !!reponse && typeof reponse === "object" && reponse.ok !== false && (reponse.proprietaire === true || reponse.obligatoire === false);
  function numeroDuTampon({ plan, numero = "", moi = false, numeroEcrit = "", offreLue = true } = {}) {
    const n = String(numero == null ? "" : numero).trim();
    if (offreLue === false && plan == null) return { numero: "", sansNumVrm: true, offrePasLue: true };
    if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };
    const sien = String(numeroEcrit == null ? "" : numeroEcrit).trim() || (moi === true ? n : "");
    return { numero: sien, sansNumVrm: true };
  }
  var _lecturesParAnnonce = /* @__PURE__ */ new Map();
  var idAnnonce = (v) => {
    const s = String(v == null ? "" : v).trim();
    return /^\d{1,15}$/.test(s) ? s : "";
  };
  function noterLectureNumero(itemId, lecture) {
    const id = idAnnonce(itemId);
    if (!id || !lecture || typeof lecture !== "object") return;
    _lecturesParAnnonce.set(id, lecture);
  }
  var lectureNumeroDe = (itemId) => {
    const id = idAnnonce(itemId);
    return id ? _lecturesParAnnonce.get(id) || null : null;
  };
  var oublierLecturesNumero = () => _lecturesParAnnonce.clear();

  // src/abonnement/planVentes.js
  var LIBRE2 = regleVentes(null);
  var cle = (uid) => `vrm_plan_regle_${uid}`;
  var _regle = LIBRE2;
  var _uid = "";
  var _ecoutes2 = /* @__PURE__ */ new Set();
  var signatureDe = (r) => signatureRegle(r);
  var reglePlanCourante = () => _regle;
  function poser(r) {
    const avant = signatureDe(_regle);
    _regle = r && brideAutres(r) ? r : r ? { ...LIBRE2, plan: r.plan || null } : LIBRE2;
    if (_uid) {
      try {
        brideAutres(_regle) ? localStorage.setItem(cle(_uid), JSON.stringify({ plan: _regle.plan, plateformeSolo: _regle.plateforme })) : localStorage.removeItem(cle(_uid));
      } catch (_) {
      }
    }
    if (signatureDe(_regle) !== avant) _ecoutes2.forEach((f) => {
      try {
        f(_regle);
      } catch (_) {
      }
    });
  }
  suivreAbonnement((x) => {
    if (x && typeof x === "object" && x.ok !== false) poser(regleVentes(x));
  });
  {
    const x0 = abonnementPublie();
    if (x0 && typeof x0 === "object" && x0.ok !== false) poser(regleVentes(x0));
  }

  // src/numeroEcrit.js
  var CLE_NUMERO_ECRIT = "vrm_numero_ecrit";
  var cleNumero = (v) => {
    let s = String(v == null ? "" : v).trim().toUpperCase().replace(/[\s\-_.]/g, "");
    if (/^\d+$/.test(s)) s = String(parseInt(s, 10));
    else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, "$1");
    return s;
  };
  var NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
  var MARQUE = /(?:^|[^0-9A-Za-zÀ-ÿ])(N\s?[°º]|No\.?(?=\s?[:#]?\s?(?:VRM[-\s]?)?[A-Za-z]{0,3}\d)|R[ée]f\.?|#)/gi;
  var CORPS = /^\s{0,2}:?\s{0,2}(VRM[-\s]?)?([A-Za-z]{1,3})?(\d{1,6})(?![0-9A-Za-z])/i;
  var SUITE_INTERDITE = /^\s?(?:[-/]\s?\d|[.,]\d|€|eur\b|euros?\b|%|cm\b|mm\b|kg\b|g\b|ans?\b|paires?\b|pi[eè]ces?\b|x\s?\d)/i;
  function numerosMarques(texte) {
    const t = String(texte == null ? "" : texte);
    const out = [];
    MARQUE.lastIndex = 0;
    let m;
    while (m = MARQUE.exec(t)) {
      const marque = m[1];
      const debut = m.index + m[0].length;
      const c = CORPS.exec(t.slice(debut));
      if (!c) continue;
      const vrm = !!c[1], lettres = c[2] || "", chiffres = c[3];
      const suite = t.slice(debut + c[0].length);
      if (SUITE_INTERDITE.test(suite)) continue;
      const estRef = /^r/i.test(marque);
      if (lettres) {
        if (chiffres.length > 4) continue;
        if (estRef && !vrm && lettres.length > 1) continue;
      } else if (chiffres.length > 5) continue;
      const cle2 = cleNumero(lettres + chiffres);
      if (!cle2 || !NUM_OK.test(cle2) || cle2 === "0") continue;
      out.push({ cle: cle2, brut: (marque + t.slice(debut, debut + c[0].length)).trim(), index: m.index });
    }
    return out;
  }
  var distinctes = (occ) => [...new Set(occ.map((o) => o.cle))];
  var LETTRE_FIN = /\n\s*\n\s*[a-z]\s*$/i;
  function motifValide(m) {
    if (!m || typeof m !== "object") return null;
    if (m.type === "apresTiret") return { type: "apresTiret" };
    if (m.type === "prefixe" && typeof m.prefixe === "string") {
      const p = m.prefixe.replace(/[\u0000-\u001f]/g, "").trim();
      return p.length >= 1 && p.length <= 12 ? { type: "prefixe", prefixe: p } : null;
    }
    return null;
  }
  var echapper = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var CORPS_MOTIF = /^\s{0,2}:?\s{0,2}(?:VRM[-\s]?)?([A-Za-z]{1,3})?(\d{1,6})(?![0-9A-Za-z])/i;
  function cleMotif(lettres, chiffres, suite) {
    if (SUITE_INTERDITE.test(suite)) return "";
    if (lettres ? chiffres.length > 4 : chiffres.length > 5) return "";
    const cle2 = cleNumero((lettres || "") + chiffres);
    return cle2 && cle2 !== "0" && NUM_OK.test(cle2) ? cle2 : "";
  }
  function lireNumeroMotif(texte, motif) {
    const m = motifValide(motif);
    const t = String(texte == null ? "" : texte);
    if (!m) return null;
    if (!t.trim()) return { etat: "rien", raison: "vide" };
    const occ = [];
    if (m.type === "prefixe") {
      const re = new RegExp(echapper(m.prefixe), "gi");
      let x;
      while (x = re.exec(t)) {
        const debut = x.index + x[0].length;
        const c = CORPS_MOTIF.exec(t.slice(debut));
        if (!c) continue;
        const cle2 = cleMotif(c[1], c[2], t.slice(debut + c[0].length));
        if (cle2) occ.push({ cle: cle2, brut: (x[0] + t.slice(debut, debut + c[0].length)).trim() });
      }
    } else {
      const corps = t.replace(/\s+$/, "");
      const i = corps.lastIndexOf("-");
      if (i >= 0) {
        const fin = corps.slice(i + 1);
        const c = /^\s{0,2}(?:VRM[-\s]?)?([A-Za-z]{1,3})?(\d{1,6})\s*$/i.exec(fin);
        if (c) {
          const cle2 = cleMotif(c[1], c[2], "");
          if (cle2) occ.push({ cle: cle2, brut: fin.trim() });
        }
      }
    }
    if (!occ.length) return { etat: "rien", raison: "aucun N° selon ta règle" };
    const cles = [...new Set(occ.map((o) => o.cle))];
    if (cles.length > 1) return { etat: "ambigu", cles, raison: `deux numéros écrits (${cles.join(" et ")})` };
    return { etat: "lu", cle: cles[0], brut: occ[0].brut.slice(0, 24) };
  }
  function lireNumeroTexte(texte, zone = "description", motif = null) {
    const t = String(texte == null ? "" : texte);
    if (!t.trim()) return { etat: "rien", raison: "vide" };
    if (zone !== "ref" && motifValide(motif)) return lireNumeroMotif(t, motif);
    if (zone === "ref") {
      const v = t.trim();
      const nu = /^(?:VRM[-\s]?)?([A-Za-z]{1,3})?(\d{1,6})$/i.exec(v);
      if (nu) {
        if (nu[2].length > (nu[1] ? 4 : 5)) return { etat: "rien", raison: "pas un numéro de rangement" };
        const cle2 = cleNumero((nu[1] || "") + nu[2]);
        return cle2 && cle2 !== "0" && NUM_OK.test(cle2) ? { etat: "lu", cle: cle2, brut: v } : { etat: "rien", raison: "pas un numéro de rangement" };
      }
      const occ2 = numerosMarques(v);
      if (occ2.length && occ2[0].index === 0 && v.slice(occ2[0].brut.length).trim() === "") return { etat: "lu", cle: occ2[0].cle, brut: v };
      return { etat: "rien", raison: "pas un numéro de rangement" };
    }
    const occ = numerosMarques(t);
    if (!occ.length) return { etat: "rien", raison: "aucun N° écrit" };
    const cles = distinctes(occ);
    if (cles.length > 1) return { etat: "ambigu", cles, raison: `deux numéros écrits (${cles.join(" et ")})` };
    if (zone === "titre") return { etat: "lu", cle: cles[0], brut: occ[0].brut };
    const corps = t.replace(LETTRE_FIN, "").replace(/\s+$/, "");
    const lignes = corps.split("\n");
    let i = lignes.length - 1;
    while (i >= 0 && !lignes[i].trim()) i--;
    const derniere = i >= 0 ? lignes[i] : "";
    const surFin = numerosMarques(derniere);
    if (!surFin.length) return { etat: "rien", raison: "un N° est écrit, mais pas à la fin", ailleurs: cles[0] };
    return { etat: "lu", cle: surFin[0].cle, brut: surFin[0].brut };
  }
  function compacterLecture(l) {
    if (!l || typeof l !== "object") return null;
    if (l.etat === "lu" && typeof l.cle === "string" && NUM_OK.test(l.cle) && l.cle !== "0") return { etat: "lu", cle: l.cle, brut: String(l.brut || "").slice(0, 24) };
    if (l.etat === "ambigu" && Array.isArray(l.cles)) {
      const cles = l.cles.filter((k) => typeof k === "string" && NUM_OK.test(k)).slice(0, 4);
      return cles.length > 1 ? { etat: "ambigu", cles, raison: `deux numéros écrits (${cles.join(" et ")})` } : null;
    }
    if (l.etat === "rien") return { etat: "rien", raison: String(l.raison || "aucun N° écrit").slice(0, 60), ...typeof l.ailleurs === "string" && NUM_OK.test(l.ailleurs) ? { ailleurs: l.ailleurs } : {} };
    return null;
  }
  var lectureRecue = (x) => compacterLecture(x);
  var OU_NUMERO = ["description", "titre", "ref"];
  function lireReglageNumeroEcrit(brut2) {
    const o = brut2 && typeof brut2 === "object" ? brut2 : {};
    const ou = Array.isArray(o.ou) ? OU_NUMERO.filter((k) => o.ou.includes(k)) : [];
    return { actif: o.actif === true, depuis: typeof o.depuis === "string" ? o.depuis : null, ou: ou.length ? ou : OU_NUMERO.slice(), motif: motifValide(o.motif) };
  }
  function lireNumeroEcrit({ ref, description, descriptionLue, descriptionCoupee = false, titre, ou, motif = null } = {}) {
    const veut = (k) => !Array.isArray(ou) || ou.includes(k);
    const sources = [];
    if (veut("ref") && ref != null && String(ref).trim()) sources.push(["ref", lireNumeroTexte(ref, "ref")]);
    let descriptionSue = false;
    const lue = lectureRecue(descriptionLue);
    if (!veut("description")) descriptionSue = true;
    else if (lue) {
      sources.push(["description", lue]);
      descriptionSue = true;
    } else if (typeof description === "string" && !descriptionCoupee) {
      sources.push(["description", lireNumeroTexte(description, "description", motif)]);
      descriptionSue = true;
    }
    if (veut("titre") && titre != null) sources.push(["titre", lireNumeroTexte(titre, "titre", motif)]);
    const amb = sources.find(([, r]) => r.etat === "ambigu");
    if (amb) return { etat: "ambigu", cles: amb[1].cles, raison: `${NOM_SOURCE[amb[0]]} : ${amb[1].raison}`, descriptionSue };
    const lus = sources.filter(([, r]) => r.etat === "lu");
    const cles = [...new Set(lus.map(([, r]) => r.cle))];
    if (cles.length > 1) return { etat: "ambigu", cles, raison: lus.map(([s, r]) => `${NOM_SOURCE[s]} : N°${r.cle}`).join(" · "), descriptionSue };
    if (lus.length) return { etat: "lu", cle: lus[0][1].cle, source: lus[0][0], brut: lus[0][1].brut, descriptionSue };
    const dRien = sources.find(([s, r]) => s === "description" && r.ailleurs);
    return { etat: "rien", raison: dRien ? "un N° est écrit dans la description, mais pas à la fin" : descriptionSue ? "aucun N° écrit" : "desc-pas-encore-lue", descriptionSue };
  }
  var NOM_SOURCE = { ref: "la référence", description: "la fin de la description", titre: "le titre" };

  // src/impression/tampons.js
  var CLE_TAMPONS = "vrm_tampons";
  var TAILLES_TAMPON = Object.freeze({ S: 0.8, M: 1, L: 1.25 });
  var PLACES_N = Object.freeze(["auto", "hg", "hd", "bg", "bd", "haut", "bas"]);
  var PLACES_M = Object.freeze(["qr", "bas", "hg", "hd", "bg", "bd"]);
  var CIBLES = Object.freeze({ hg: [0, 0], hd: [1, 0], bg: [0, 1], bd: [1, 1], haut: [0.5, 0], bas: [0.5, 1] });
  var CONTENUS = Object.freeze(["num", "titre", "taille", "mention", "sku"]);
  var C_A4 = Object.freeze({ num: true, titre: true, taille: false, mention: true, sku: false });
  var C_TH = Object.freeze({ num: true, titre: false, taille: false, mention: true, sku: false });
  var REGLES_SKU = Object.freeze(["titre", "description", "prefixe", "numero", "mots_titre", "mots_desc"]);
  var MOTS_SKU = Object.freeze({ min: 1, max: 8, defaut: 3 });
  var MAX_PREFIXE_SKU = 12;
  var MAX_SKU = 24;
  var ETIQ_ORIGINE = Object.freeze({ regle: "titre", prefixe: "", vu: false, mots: 3 });
  var ORIGINE = Object.freeze({ v: 1, a4: C_A4, th: C_TH, texte: "M", texteMention: "M", place: "auto", placeMention: "qr", types: Object.freeze({}), formes: Object.freeze({}), etiquetage: ETIQ_ORIGINE });
  var FAMILLES = Object.freeze([
    { id: "mondialrelay", mise: "a4-notice", transporteur: "Mondial Relay", service: "Point Relais · 24R" },
    { id: "relaiscolis", mise: "10x15-couchee", transporteur: "Relais Colis", service: "Relais · R12" },
    { id: "chronopost", mise: "a4-colonnes", transporteur: "Chronopost", service: "Shop2Shop" },
    { id: "colissimo", mise: "10x15", transporteur: "Colissimo", service: "Point retrait" },
    { id: "vintedgo", mise: "a4-notice", transporteur: "Vinted Go", service: "Casier · VG12" },
    { id: "ups", mise: "10x15", transporteur: "UPS", service: "Access Point" },
    { id: "dpd", mise: "10x15", transporteur: "DPD", service: "Pickup" },
    { id: "international", mise: "a4-2", transporteur: "Hermes", service: "International" },
    { id: "leboncoin", mise: "a4-notice", transporteur: "Mondial Relay", service: "Point Relais · 24R", site: "leboncoin" },
    { id: "vestiaire", mise: "a4-colonnes", transporteur: "Chronopost", service: "Shop2Shop", site: "vestiaire", rotation: 270 },
    { id: "retour", mise: "a4-notice", transporteur: "Mondial Relay", service: "Retour · 24R", retour: true },
    { id: "ebay", imprime: false }
  ]);
  var IDS_FAMILLES = Object.freeze(FAMILLES.map((f) => f.id));
  var SUPPORTS = Object.freeze(["a4", "planche4", "10x15", "10x10", "10x15m", "dymo4xl", "ql62"]);
  var _objT = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  var _finiT = (x) => typeof x === "number" && Number.isFinite(x);
  var contenuLu = (x, d) => {
    const o = _objT(x) ? x : {};
    const r = {};
    for (const k of CONTENUS) r[k] = typeof o[k] === "boolean" ? o[k] : d[k];
    r.mention = true;
    return r;
  };
  var tailleLue = (x, d) => x in TAILLES_TAMPON ? x : d;
  var etiquetageLu = (x) => {
    const o = _objT(x) ? x : {};
    return { regle: REGLES_SKU.includes(o.regle) ? o.regle : ETIQ_ORIGINE.regle, prefixe: typeof o.prefixe === "string" ? o.prefixe.replace(/[\r\n\t]+/g, " ").slice(0, MAX_PREFIXE_SKU) : "", vu: o.vu === true, mots: Number.isInteger(o.mots) && o.mots >= MOTS_SKU.min && o.mots <= MOTS_SKU.max ? o.mots : MOTS_SKU.defaut };
  };
  function contenuDuMode(mode) {
    if (mode === "rien") return { num: false, titre: false, taille: false, mention: true };
    if (mode === "num") return { num: true, titre: false, taille: false, mention: true };
    if (mode === "num_titre") return { num: true, titre: true, taille: false, mention: true };
    if (mode === "num_titre_taille") return { num: true, titre: true, taille: true, mention: true };
    return null;
  }
  var placeValide = (p) => _objT(p) && [p.vx, p.vy, p.vw].every(_finiT) && p.vw > 0 && p.vw <= 1.0001 && p.vx > -1e-4 && p.vy > -1e-4 && p.vx < 1 && p.vy < 1;
  var VARIANTES_GARDEES = [0, 1, 2, 10, 11];
  var placeLue = (p) => placeValide(p) ? { vx: +p.vx.toFixed(5), vy: +p.vy.toFixed(5), vw: +p.vw.toFixed(5), v: VARIANTES_GARDEES.includes(p.v | 0) ? p.v | 0 : 0 } : null;
  function reglageTampons(brut2, { impression = null, positions = null } = {}) {
    if (!_objT(brut2)) {
      const imp = _objT(impression) ? impression : {};
      const formes2 = {};
      if (_objT(positions)) for (const [cle2, p] of Object.entries(positions)) {
        const n = placeLue(p);
        if (!n) continue;
        formes2[cle2] = { n };
        if (/^chronopost·.*·r\d+/.test(cle2)) {
          const cv = cle2.replace(/^chronopost/, "vestiaire");
          if (!formes2[cv]) formes2[cv] = { n };
        }
      }
      return {
        ...ORIGINE,
        a4: contenuDuMode(imp.tamponA4) || { ...C_A4 },
        th: contenuDuMode(imp.tamponTh) || { ...C_TH },
        types: {},
        formes: formes2,
        etiquetage: { ...ETIQ_ORIGINE },
        migre: true
      };
    }
    const types = {};
    if (_objT(brut2.types)) for (const [id, e] of Object.entries(brut2.types)) {
      if (!IDS_FAMILLES.includes(id) || !_objT(e)) continue;
      const x = {};
      if (_objT(e.contenu)) x.contenu = contenuLu(e.contenu, C_A4);
      if (e.texte in TAILLES_TAMPON) x.texte = e.texte;
      if (PLACES_N.includes(e.place)) x.place = e.place;
      if (Object.keys(x).length) types[id] = x;
    }
    const formes = {};
    if (_objT(brut2.formes)) for (const [cle2, f] of Object.entries(brut2.formes)) {
      if (!_objT(f) || typeof cle2 !== "string" || cle2.length > 120) continue;
      const n = placeLue(f.n);
      if (n) formes[cle2] = { n };
    }
    return {
      v: 1,
      a4: contenuLu(brut2.a4, C_A4),
      th: contenuLu(brut2.th, C_TH),
      texte: tailleLue(brut2.texte, "M"),
      texteMention: "M",
      place: PLACES_N.includes(brut2.place) ? brut2.place : "auto",
      placeMention: "qr",
      types,
      formes,
      etiquetage: etiquetageLu(brut2.etiquetage),
      migre: false
    };
  }
  var aEcrire = (r) => {
    const { migre, ...x } = r;
    return x;
  };
  var _normT = (reg) => reglageTampons(_objT(reg) ? aEcrire(reg) : reg);
  function familleDe({ retour = false, site = "", type = "" } = {}) {
    if (retour) return "retour";
    const s = String(site || "").toLowerCase();
    if (s === "leboncoin" || s === "vestiaire") return s;
    const t = String(type || "");
    return IDS_FAMILLES.includes(t) ? t : "autre";
  }
  function resoudreTampon(reg, { famille = "autre", thermique = false } = {}) {
    const r = reg && reg.v === 1 && "migre" in reg ? reg : _normT(reg);
    const ex = r.types && r.types[famille] || {};
    const contenu = { ...ex.contenu ? ex.contenu : thermique ? r.th : r.a4, mention: true };
    const texte = ex.texte || r.texte, texteMention = "M";
    return {
      famille,
      contenu,
      texte,
      k: TAILLES_TAMPON[texte] || 1,
      texteMention,
      kMention: TAILLES_TAMPON[texteMention] || 1,
      place: ex.place || r.place,
      placeMention: "qr",
      sources: { contenu: ex.contenu ? "type" : "tous", texte: ex.texte ? "type" : "tous", texteMention: "tous", place: ex.place ? "type" : "tous", placeMention: "tous" }
    };
  }
  var placesDeForme = (reg, cle2) => {
    const f = reg && reg.formes && reg.formes[cle2];
    return { n: f && f.n ? f.n : null, m: null };
  };
  function texteDuCartouche(c, { numero = "", titre = "", taille = "", sansNum = "", sku = null } = {}) {
    const r = texteDuCartoucheSansSku(c, { numero, titre, taille, sansNum });
    if (!(c && c.sku)) return r;
    const lu = sku && sku.etat === "lu" && typeof sku.sku === "string" && sku.sku ? sku.sku : "";
    const enGrand = !!lu && !r.numero && !r.sansNum;
    const out = enGrand ? { ...r, grand: lu } : { ...r, titre: [lu, r.titre].filter(Boolean).join(" · ") };
    if (lu) out.sku = lu;
    else out.skuManque = sku && sku.raison || "pasTrouve";
    return out;
  }
  function texteDuCartoucheSansSku(c, { numero = "", titre = "", taille = "", sansNum = "" } = {}) {
    const n = String(numero == null ? "" : numero).trim(), t = String(titre == null ? "" : titre).trim(), tl = String(taille == null ? "" : taille).trim();
    const cc = c || C_A4;
    const sansN = !n;
    const tt = cc.titre ? t : "";
    let titreOut = tt;
    if (cc.taille && tl) {
      const tn = tl.replace(/[^\d.,]/g, "");
      const dejaLa = !!tt && !!tn && new RegExp(`(^|[^\\d])${tn.replace(/[.,]/g, "[.,]")}([^\\d]|$)`).test(tt);
      if (!dejaLa) titreOut = tt ? `${tt} · T ${tl}` : `T ${tl}`;
    }
    const etiquetteSans = sansN && cc.num ? String(sansNum == null ? "" : sansNum).trim() : "";
    if (etiquetteSans) return { numero: "", titre: etiquetteSans, sansNum: true };
    if (sansN) return { numero: cc.num ? "?" : "", titre: titreOut, sansNum: true };
    return { numero: cc.num ? n : "", titre: titreOut };
  }
  var MAX_TITRE_SANS_NUM = 30;
  function titreCourt(titre, max = MAX_TITRE_SANS_NUM) {
    const t = String(titre == null ? "" : titre).replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    const coupe = t.slice(0, max - 1);
    const mot = coupe.lastIndexOf(" ");
    return (mot >= Math.floor(max / 2) ? coupe.slice(0, mot) : coupe).replace(/[\s·,;:\-–—]+$/, "") + "…";
  }
  function etiquetteSansNum(titre, { avec, seul, max = MAX_TITRE_SANS_NUM } = {}) {
    const t = titreCourt(titre, max);
    return t && typeof avec === "function" ? avec(t) : String(seul == null ? "" : seul);
  }
  var _BORD_AVANT = /^[(\[«"'#]+/;
  var _BORD_APRES = /[)\]»"'.,;:!?]+$/;
  function dernierNombreSeul(texte) {
    let dernier = null;
    for (const mot of String(texte == null ? "" : texte).split(/\s+/)) {
      const m = mot.replace(_BORD_AVANT, "").replace(_BORD_APRES, "");
      if (/^\d+(?:[.,]\d+)?$/.test(m)) dernier = m;
    }
    return dernier;
  }
  function codesApresPrefixe(texte, prefixe) {
    const t = String(texte == null ? "" : texte), p = String(prefixe == null ? "" : prefixe).trim();
    const out = [];
    if (!p || !t) return out;
    const bas = t.toLowerCase(), pb = p.toLowerCase(), motDebut = /[\p{L}\p{N}]/u.test(p[0]);
    for (let i = bas.indexOf(pb); i !== -1; i = bas.indexOf(pb, i + 1)) {
      if (motDebut && i > 0 && /[\p{L}\p{N}]/u.test(t[i - 1])) continue;
      const m = /^[ \t]{0,2}[:=]?[ \t]{0,2}([A-Za-z0-9](?:[A-Za-z0-9_\-/.]*[A-Za-z0-9])?)(?![\p{L}\p{N}])/u.exec(t.slice(i + p.length));
      if (!m || !/\d/.test(m[1]) || m[1].length > MAX_SKU) continue;
      out.push(m[1]);
    }
    return out;
  }
  function derniersMots(texte, n = MOTS_SKU.defaut, max = MAX_TITRE_SANS_NUM) {
    const mots = String(texte == null ? "" : texte).split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).slice(-n);
    while (mots.length > 1 && mots.join(" ").length > max) mots.shift();
    return titreCourt(mots.join(" "), max);
  }
  function lireSku(etiquetage, { titre = "", description, numeroVendeur = "" } = {}) {
    const e = etiquetageLu(etiquetage);
    const descSue = typeof description === "string";
    if (e.regle === "numero") {
      const v = String(numeroVendeur == null ? "" : numeroVendeur).trim();
      return v && v.length <= MAX_SKU ? { etat: "lu", sku: v, ou: "vendeur" } : { etat: "rien", raison: "pasTrouve" };
    }
    if (e.regle === "mots_titre" || e.regle === "mots_desc") {
      if (e.regle === "mots_desc" && !descSue) return { etat: "rien", raison: "descriptionPasLue" };
      const m = derniersMots(e.regle === "mots_titre" ? titre : description, e.mots);
      return m ? { etat: "lu", sku: m, ou: e.regle === "mots_titre" ? "titre" : "description" } : { etat: "rien", raison: "pasTrouve" };
    }
    if (e.regle === "titre" || e.regle === "description") {
      if (e.regle === "description" && !descSue) return { etat: "rien", raison: "descriptionPasLue" };
      const n = dernierNombreSeul(e.regle === "titre" ? titre : description);
      return n && n.length <= MAX_SKU ? { etat: "lu", sku: n, ou: e.regle } : { etat: "rien", raison: "pasTrouve" };
    }
    if (!e.prefixe.trim()) return { etat: "rien", raison: "prefixeVide" };
    const enT = codesApresPrefixe(titre, e.prefixe), enD = descSue ? codesApresPrefixe(description, e.prefixe) : [];
    const tous = [.../* @__PURE__ */ new Set([...enT, ...enD])];
    if (tous.length > 1) return { etat: "rien", raison: "ambigu" };
    if (tous.length === 1) return { etat: "lu", sku: tous[0], ou: enT.includes(tous[0]) ? "titre" : "description" };
    return { etat: "rien", raison: descSue ? "pasTrouve" : "descriptionPasLue" };
  }
  function etiquetageDe(reg, contenu, { titre = "", description, numeroVendeur = "" } = {}) {
    if (!(contenu && contenu.sku)) return null;
    const r = reg && _objT(reg.etiquetage) ? reg.etiquetage : null;
    return lireSku(r, { titre, description, numeroVendeur });
  }
  var skuVeutDescription = (reg) => {
    const r = _normT(reg);
    const coche = r.a4.sku || r.th.sku || Object.values(r.types || {}).some((x) => x && x.contenu && x.contenu.sku);
    return !!coche && ["description", "prefixe", "mots_desc"].includes(r.etiquetage.regle);
  };
  var chevauche = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function repousserHorsInterdits(boite, interdits, W, H, pas = 2) {
    const w = Math.min(boite.w, W), h = Math.min(boite.h, H);
    const borne2 = (x, y) => ({ x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(H - h, y)) });
    const libre = (x, y) => !(interdits || []).some((z) => chevauche({ x, y, w, h }, z));
    const b0 = borne2(boite.x, boite.y);
    if (libre(b0.x, b0.y)) return { x: b0.x, y: b0.y, repousse: false };
    let best = null;
    for (let y = 0; y <= H - h + 1e-3; y += pas) for (let x = 0; x <= W - w + 1e-3; x += pas) {
      if (!libre(x, y)) continue;
      const d = (x - b0.x) ** 2 + (y - b0.y) ** 2;
      if (!best || d < best.d) best = { x, y, d };
    }
    return best ? { x: best.x, y: best.y, repousse: true } : null;
  }

  // src/etiquetage/numeroVendeur.js
  var etiquetagePermis = (plan) => {
    if (plan === void 0) return false;
    try {
      return droitsDuPlan(plan).app === "complete";
    } catch (_) {
      return false;
    }
  };
  var CLE_REGLAGE_NUMERO_VENDEUR = "vrm_numero_vendeur";
  var CLE_NUMEROS_VENDEUR = "vrm_numeros_vendeur";
  var PHOTOS_LUES = Object.freeze(["derniere", "toutes", "aucune"]);
  var OU_NUMERO_VENDEUR = Object.freeze(["vrm", "titre", "description"]);
  var FORMATS_NUMERO_VENDEUR = Object.freeze(["diese", "ref", "no"]);
  var IMPRIMER = Object.freeze(["vendeur", "vrm"]);
  var MAX_PREFIXES = 5;
  var MAX_PREFIXE = 12;
  var MAX_VALEUR = 24;
  var estObjet = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  var VALEUR_OK = /^[A-Za-z0-9](?:[A-Za-z0-9_\-/.]{0,22}[A-Za-z0-9])?$/;
  var valeurValide = (v) => typeof v === "string" && v.length <= MAX_VALEUR && VALEUR_OK.test(v) && /\d/.test(v);
  function lireReglageNumeroVendeur(brut2) {
    const o = estObjet(brut2) ? brut2 : {};
    const prefixes = Array.isArray(o.prefixes) ? [...new Set(o.prefixes.map((p) => String(p == null ? "" : p).replace(/[\r\n\t]+/g, " ").trim().slice(0, MAX_PREFIXE)).filter(Boolean))].slice(0, MAX_PREFIXES) : [];
    return {
      actif: o.actif !== false,
      motifsDefaut: o.motifsDefaut !== false,
      prefixes,
      finTitre: o.finTitre === true,
      photo: PHOTOS_LUES.includes(o.photo) ? o.photo : "derniere",
      retirerPhoto: o.retirerPhoto !== false,
      retirerPhotoAccord: typeof o.retirerPhotoAccord === "string" && Number.isFinite(Date.parse(o.retirerPhotoAccord)) ? o.retirerPhotoAccord : null,
      ou: OU_NUMERO_VENDEUR.includes(o.ou) ? o.ou : "vrm",
      format: FORMATS_NUMERO_VENDEUR.includes(o.format) ? o.format : "diese",
      imprimer: IMPRIMER.includes(o.imprimer) ? o.imprimer : "vendeur"
    };
  }
  var cleAnnonceVendeur = (site, id) => ["vinted", "leboncoin", "ebay", "vestiaire"].includes(site) && id != null && /^[\w.-]{1,40}$/.test(String(id)) ? `${site}:${id}` : null;
  function numeroImprime({ choix = "vendeur", numeroVrm = "", numeroVendeur = "", permis = false } = {}) {
    const vrm = String(numeroVrm == null ? "" : numeroVrm).trim();
    const ven = permis && valeurValide(String(numeroVendeur == null ? "" : numeroVendeur).trim()) ? String(numeroVendeur).trim() : "";
    const c = IMPRIMER.includes(choix) ? choix : "vendeur";
    if (c === "vendeur" && ven) return { quoi: "vendeur", valeur: ven };
    if (vrm) return { quoi: "vrm", valeur: vrm };
    if (ven) return { quoi: "vendeur", valeur: ven };
    return { quoi: "aucun", valeur: "" };
  }

  // src/etiquetage/numeroVendeurApp.js
  function planIci() {
    const x = abonnementPublie();
    if (!x || typeof x !== "object") return void 0;
    if (x.proprietaire === true) return null;
    return x.plan === void 0 ? null : x.plan;
  }
  var etiquetagePermisIci = () => etiquetagePermis(planIci());
  var reglageNumeroVendeurChoisi = () => {
    try {
      return lireReglageNumeroVendeur(load(CLE_REGLAGE_NUMERO_VENDEUR, null));
    } catch (_) {
      return lireReglageNumeroVendeur(null);
    }
  };
  var numerosVendeurRanges = () => {
    try {
      const v = load(CLE_NUMEROS_VENDEUR, null);
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (_) {
      return {};
    }
  };
  function numeroVendeurDe(site, id) {
    const k = cleAnnonceVendeur(site, id);
    const e = k ? numerosVendeurRanges()[k] : null;
    return e && valeurValide(String(e.valeur || "")) ? String(e.valeur) : "";
  }

  // src/impression/retoursLot.js
  var str = (x) => x == null ? "" : String(x);
  function motsTamponRetour({ num = "" } = {}, t = null) {
    const T = (k, d, v) => {
      try {
        const r = t ? t(k, v) : "";
        return r && r !== k ? r : d;
      } catch (_) {
        return d;
      }
    };
    const n = str(num).trim();
    return {
      haut: T("impr.retour.pdfHaut", "RETOUR"),
      num: n ? `N° ${n}` : "",
      bas: T("impr.retour.pdfBas", "Achat renvoyé · pas une vente"),
      pied: T("impr.retour.pdfPied", "Bordereau de retour VRM · tu renvoies un achat")
    };
  }

  // src/impression/thermique.js
  var CLE_IMPRESSION = "vrm_impression";
  var MM = 72 / 25.4;
  var FORMATS_THERMIQUES = Object.freeze([
    { id: "10x15", w: 100, h: 150, marge: 2.5, nom: "10 × 15 cm", aide: "4 × 6 in · Zebra, Rollo, Munbyn, Phomemo PM-241" },
    { id: "10x10", w: 100, h: 100, marge: 2.5, nom: "10 × 10 cm", aide: "étiquette carrée" },
    { id: "10x15m", w: 100, h: 150, marge: 5, nom: "100 × 150 avec marge", aide: "tête qui n’imprime pas jusqu’au bord" },
    { id: "dymo4xl", w: 104, h: 159, marge: 3, nom: "Dymo 4XL", aide: "104 × 159 mm" },
    { id: "ql62", w: 62, h: null, marge: 1.5, continu: true, nom: "Brother QL · 62 mm", aide: "rouleau continu" },
    // (9 déc., lot thermique-imprimante) « regarde comment font les autres » : Pirate Ship, ShipStation, Sendcloud
    // proposent le 4 × 6 POUCES exact (101,6 × 152,4 mm, le rouleau américain des Zebra / Rollo), et Sendcloud / Boxtal
    // l'étiquette DHL 103 × 199 mm.
    { id: "4x6", w: 101.6, h: 152.4, marge: 2.5, nom: "4 × 6 pouces", aide: "101,6 × 152,4 mm" },
    { id: "dhl", w: 103, h: 199, marge: 2.5, nom: "DHL 103 × 199", aide: "103 × 199 mm" },
    { id: "autre", w: null, h: null, marge: 2.5, nom: "Autre", aide: "largeur × hauteur en mm" }
  ]);
  var AUTRE_MIN_MM = 25;
  var AUTRE_MAX_MM = 300;
  var MARGE_MAX_MM = 10;
  var TAMPONS = Object.freeze(["num", "num_titre", "num_titre_taille", "rien"]);
  var NOMS_TAMPON = Object.freeze({ num: "N° seul", num_titre: "N° + titre", num_titre_taille: "N° + titre + taille", rien: "Rien" });
  var ENCRES = Object.freeze(["noir", "tel"]);
  var CONTRASTES = Object.freeze({ clair: 110, normal: 150, fonce: 190 });
  var MODULE_MIN_MM = 0.25;
  var DPIS = Object.freeze([203, 300]);
  var DPI_DEFAUT = 203;
  var moduleMinMm = (dpi) => DPIS.includes(dpi) ? Math.round(2 * 2540 / dpi) / 100 : MODULE_MIN_MM;
  var dpiRendu = (dpi) => DPIS.includes(dpi) ? dpi : 300;
  var AGRANDI_MAX = 1.25;
  var BANDE_CONTINU_MM = 12;
  var DEFAUT = Object.freeze({ format: "10x15", l: 100, h: 150, marge: null, encre: "noir", contraste: "normal", tamponA4: "num_titre", tamponTh: "num", fiche: true, dpi: DPI_DEFAUT });
  var nombre2 = (v) => typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(String(v).replace(",", ".")) : NaN;
  var borne = (v, a, b) => Math.max(a, Math.min(b, v));
  function reglageImpression(brut2) {
    const pose = !!(brut2 && typeof brut2 === "object" && !Array.isArray(brut2));
    const r = pose ? brut2 : {};
    const dpiLu = Number(r.dpi);
    const format = FORMATS_THERMIQUES.some((f) => f.id === r.format) ? r.format : DEFAUT.format;
    const l = nombre2(r.l), h = nombre2(r.h), m = nombre2(r.marge);
    return {
      format,
      l: Number.isFinite(l) ? borne(Math.round(l * 10) / 10, AUTRE_MIN_MM, AUTRE_MAX_MM) : DEFAUT.l,
      h: Number.isFinite(h) ? borne(Math.round(h * 10) / 10, AUTRE_MIN_MM, AUTRE_MAX_MM) : DEFAUT.h,
      marge: Number.isFinite(m) ? borne(Math.round(m * 10) / 10, 0, MARGE_MAX_MM) : null,
      encre: ENCRES.includes(r.encre) ? r.encre : DEFAUT.encre,
      contraste: r.contraste in CONTRASTES ? r.contraste : DEFAUT.contraste,
      tamponA4: TAMPONS.includes(r.tamponA4) ? r.tamponA4 : DEFAUT.tamponA4,
      tamponTh: TAMPONS.includes(r.tamponTh) ? r.tamponTh : DEFAUT.tamponTh,
      fiche: r.fiche === false ? false : true,
      // Neuf ⇒ 203 ; posé sans dpi (ou dpi illisible) ⇒ null, le comportement d'avant ; posé avec ⇒ le sien.
      dpi: DPIS.includes(dpiLu) ? dpiLu : pose ? null : DEFAUT.dpi
    };
  }
  function papierThermique(reg) {
    const r = reglageImpression(reg), f = FORMATS_THERMIQUES.find((x) => x.id === r.format);
    const w = f.id === "autre" ? r.l : f.w, h = f.id === "autre" ? r.h : f.h;
    const marge = r.marge != null ? Math.min(r.marge, Math.min(w, h || w) / 2 - 5) : f.marge;
    return { id: f.id, w, h, marge: Math.max(0, marge), continu: !!f.continu, nom: f.id === "autre" ? `${fmtMm(w)} × ${fmtMm(h)} mm` : f.nom };
  }
  var fmtMm = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
  var COURTS = Object.freeze({ "10x15": "10×15", "10x10": "10×10", "10x15m": "10×15", dymo4xl: "Dymo 4XL", ql62: "62 mm", "4x6": "4×6 in", dhl: "DHL 103×199" });
  function placementEtiquette(r, sens, papier, { bande = 0, agrandi = AGRANDI_MAX } = {}) {
    const m = papier.marge * MM, Wp = papier.w * MM;
    const essai = (tourne) => {
      const lw = tourne ? r.h : r.w, lh = tourne ? r.w : r.h;
      const dispoW = Wp - 2 * m;
      if (papier.continu || papier.h == null) return { tourne, lw, lh, s: Math.min(dispoW / lw, agrandi) };
      const dispoH2 = papier.h * MM - 2 * m - bande;
      return { tourne, lw, lh, s: Math.min(dispoW / lw, dispoH2 / lh, agrandi) };
    };
    const droite = essai(false), tournee = essai(true);
    const e = tournee.s > droite.s * 1.0001 ? tournee : droite;
    const dw = e.lw * e.s, dh = e.lh * e.s;
    const W = Wp, H = papier.continu || papier.h == null ? dh + 2 * m + bande : papier.h * MM;
    const dispoH = H - 2 * m - bande;
    const x0 = (W - dw) / 2, y0 = m + bande + (dispoH - dh) / 2;
    const angle = !e.tourne ? 0 : sens === 90 ? 90 : -90;
    const x = angle === 90 ? x0 + dw : x0, y = angle === -90 ? y0 + dh : y0;
    return { W, H, x, y, s: e.s, angle, tourne: e.tourne, boite: { x: x0, y: y0, w: dw, h: dh }, bande };
  }
  var lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  function carteEncre(pixels, w, h, { seuil = 235, k = 3 } = {}) {
    const cw = Math.ceil(w / k), ch = Math.ceil(h / k), n = new Uint8Array(cw * ch);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (lum(pixels, (y * w + x) * 4) < seuil) {
        const c = (y / k | 0) * cw + (x / k | 0);
        if (n[c] < 2) n[c]++;
      }
    }
    for (let i = 0; i < n.length; i++) n[i] = n[i] >= 2 ? 1 : 0;
    return { m: n, cw, ch, k };
  }
  var couvLigne = (c, y, x0, x1) => {
    if (y < 0 || y >= c.ch) return 0;
    let n = 0;
    for (let x = x0; x < x1; x++) n += c.m[y * c.cw + x];
    return n / Math.max(1, x1 - x0);
  };
  var couvColonne = (c, x, y0, y1) => {
    if (x < 0 || x >= c.cw) return 0;
    let n = 0;
    for (let y = y0; y < y1; y++) n += c.m[y * c.cw + x];
    return n / Math.max(1, y1 - y0);
  };
  function estFiletLigne(c, y, x0, x1) {
    return couvLigne(c, y, x0, x1) >= 0.35 && couvLigne(c, y - 3, x0, x1) <= 0.05 && couvLigne(c, y + 3, x0, x1) <= 0.05;
  }
  function estFiletColonne(c, x, y0, y1) {
    return couvColonne(c, x, y0, y1) >= 0.35 && couvColonne(c, x - 3, y0, y1) <= 0.05 && couvColonne(c, x + 3, y0, y1) <= 0.05;
  }
  function sansFilets(c, R, bord) {
    const m = c.m.slice(), { x0, y0, x1, y1 } = R;
    const b = bord == null ? Math.max(2, Math.round(Math.min(x1 - x0, y1 - y0) * 0.06)) : bord;
    const etendueL = (y) => {
      let a = -1, z = -1;
      for (let x = x0; x < x1; x++) if (c.m[y * c.cw + x]) {
        if (a < 0) a = x;
        z = x;
      }
      return [a, z];
    };
    const etendueC = (x) => {
      let a = -1, z = -1;
      for (let y = y0; y < y1; y++) if (c.m[y * c.cw + x]) {
        if (a < 0) a = y;
        z = y;
      }
      return [a, z];
    };
    const lignes = [], cols = [];
    for (let y = y0; y < y1; y++) if (estFiletLigne(c, y, x0, x1)) lignes.push({ p: y, e: etendueL(y) });
    for (let x = x0; x < x1; x++) if (estFiletColonne(c, x, y0, y1)) cols.push({ p: x, e: etendueC(x) });
    const pendant = (f, autres, cote) => autres.some((g) => Math.abs(g.e[0] - f.e[0]) <= cote * 0.03 && Math.abs(g.e[1] - f.e[1]) <= cote * 0.03);
    const trier = (liste, a0, a1, cote, efface) => {
      const debut = liste.filter((f) => f.p - a0 < b), fin = liste.filter((f) => a1 - 1 - f.p < b);
      for (const f of debut) if (!pendant(f, fin, cote)) efface(f.p);
      for (const f of fin) if (!pendant(f, debut, cote)) efface(f.p);
    };
    const retires = { lignes: [], cols: [] };
    trier(lignes, y0, y1, x1 - x0, (y) => {
      retires.lignes.push(y);
      for (let x = x0; x < x1; x++) m[y * c.cw + x] = 0;
    });
    trier(cols, x0, x1, y1 - y0, (x) => {
      retires.cols.push(x);
      for (let y = y0; y < y1; y++) m[y * c.cw + x] = 0;
    });
    m.retires = retires;
    return m;
  }
  function boiteEncre(carte, rect, pad = 0) {
    const k = carte.k, R = { x0: Math.max(0, Math.floor(rect.x / k)), y0: Math.max(0, Math.floor(rect.y / k)), x1: Math.min(carte.cw, Math.ceil((rect.x + rect.w) / k)), y1: Math.min(carte.ch, Math.ceil((rect.y + rect.h) / k)) };
    const m = sansFilets(carte, R);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = R.y0; y < R.y1; y++) for (let x = R.x0; x < R.x1; x++) if (m[y * carte.cw + x]) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    let bx = Math.max(rect.x, x0 * k - pad), by = Math.max(rect.y, y0 * k - pad);
    let bX = Math.min(rect.x + rect.w, (x1 + 1) * k + pad), bY = Math.min(rect.y + rect.h, (y1 + 1) * k + pad);
    const r = m.retires || { lignes: [], cols: [] };
    for (const y of r.lignes) {
      const py = y * k;
      if (py < y0 * k && py + k > by) by = Math.min(y0 * k, py + k);
      if (py >= (y1 + 1) * k && py < bY) bY = Math.max((y1 + 1) * k, py);
    }
    for (const x of r.cols) {
      const px = x * k;
      if (px < x0 * k && px + k > bx) bx = Math.min(x0 * k, px + k);
      if (px >= (x1 + 1) * k && px < bX) bX = Math.max((x1 + 1) * k, px);
    }
    return { x: bx, y: by, w: bX - bx, h: bY - by };
  }
  function coupeMilieu(carte, R, axe, gouttiere) {
    const { k } = carte, m = carte.m;
    const a0 = axe === "x" ? R.x0 : R.y0, a1 = axe === "x" ? R.x1 : R.y1, b0 = axe === "x" ? R.y0 : R.x0, b1 = axe === "x" ? R.y1 : R.x1;
    const L = a1 - a0, lo = a0 + Math.floor(L * 0.35), hi = a0 + Math.ceil(L * 0.65), g = Math.max(1, Math.ceil(gouttiere / k));
    const brut2 = (a) => {
      let n = 0;
      for (let b = b0; b < b1; b++) n += m[axe === "x" ? b * carte.cw + a : a * carte.cw + b];
      return n;
    };
    const vide = (a) => {
      const n = brut2(a), L2 = b1 - b0;
      if (n <= L2 * 0.02) return true;
      if (n < L2 * 0.25) return false;
      const voisinVide = (o) => a + o < a0 || a + o >= a1 || brut2(a + o) <= L2 * 0.02;
      return (voisinVide(-2) || voisinVide(-3)) && (voisinVide(2) || voisinVide(3));
    };
    let best = null, i = lo;
    while (i < hi) {
      if (!vide(i)) {
        i++;
        continue;
      }
      let j = i;
      while (j < a1 && vide(j)) j++;
      let d = i;
      while (d > a0 && vide(d - 1)) d--;
      if (j - d >= g) {
        const c = (d + j) / 2, ecart = Math.abs(c - (a0 + a1) / 2);
        if (!best || ecart < best.ecart) best = { c, ecart };
      }
      i = j + 1;
    }
    return best ? best.c * k : null;
  }
  function decouperFeuille(carte, rect, codes, { minCote, gouttiere }) {
    const k = carte.k;
    const vers = (r) => ({ x0: Math.max(0, Math.floor(r.x / k)), y0: Math.max(0, Math.floor(r.y / k)), x1: Math.min(carte.cw, Math.ceil((r.x + r.w) / k)), y1: Math.min(carte.ch, Math.ceil((r.y + r.h) / k)) });
    const aCode = (r) => (codes || []).some((q) => q.x + q.w / 2 > r.x && q.x + q.w / 2 < r.x + r.w && q.y + q.h / 2 > r.y && q.y + q.h / 2 < r.y + r.h);
    const traverse = (axe, c) => (codes || []).some((q) => axe === "x" ? q.x < c && q.x + q.w > c : q.y < c && q.y + q.h > c);
    const couper = (r, axe) => {
      const c = coupeMilieu(carte, vers(r), axe, gouttiere);
      if (c == null || traverse(axe, c)) return null;
      const a = axe === "x" ? { x: r.x, y: r.y, w: c - r.x, h: r.h } : { x: r.x, y: r.y, w: r.w, h: c - r.y };
      const b = axe === "x" ? { x: c, y: r.y, w: r.x + r.w - c, h: r.h } : { x: r.x, y: c, w: r.w, h: r.y + r.h - c };
      return [a, b];
    };
    let parts = [rect];
    for (const axe of ["x", "y"]) {
      const suite = [];
      let coupe = false;
      for (const r of parts) {
        const p = couper(r, axe);
        if (p && p.every((q) => Math.min(q.w, q.h) >= minCote)) {
          suite.push(...p);
          coupe = true;
        } else suite.push(r);
      }
      if (coupe) parts = suite;
    }
    const etiquettes = parts.filter(aCode);
    if (parts.length < 2 || etiquettes.length < 2) return null;
    const codesDe = (r) => (codes || []).filter((q) => q.x + q.w / 2 > r.x && q.x + q.w / 2 < r.x + r.w && q.y + q.h / 2 > r.y && q.y + q.h / 2 < r.y + r.h).map((q) => ({ cx: (q.x + q.w / 2 - r.x) / r.w, cy: (q.y + q.h / 2 - r.y) / r.h, a: q.w * q.h / (r.w * r.h) })).sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    const ref = etiquettes[0], cr = codesDe(ref);
    const pareil = (r) => {
      if (Math.abs(r.w - ref.w) > ref.w * 0.15 || Math.abs(r.h - ref.h) > ref.h * 0.15) return false;
      const c = codesDe(r);
      if (c.length !== cr.length) return false;
      return c.every((q, i) => Math.abs(q.cx - cr[i].cx) <= 0.12 && Math.abs(q.cy - cr[i].cy) <= 0.12);
    };
    if (!etiquettes.every(pareil)) return null;
    return etiquettes;
  }
  function fusionnerProches(boites, ecart) {
    const b = (boites || []).map((q) => ({ ...q }));
    let change = true;
    while (change) {
      change = false;
      for (let i = 0; i < b.length && !change; i++) for (let j = i + 1; j < b.length && !change; j++) {
        const p = b[i], q = b[j];
        if (p.x - ecart <= q.x + q.w && q.x - ecart <= p.x + p.w && p.y - ecart <= q.y + q.h && q.y - ecart <= p.y + p.h) {
          const x = Math.min(p.x, q.x), y = Math.min(p.y, q.y);
          b[i] = { x, y, w: Math.max(p.x + p.w, q.x + q.w) - x, h: Math.max(p.y + p.h, q.y + q.h) - y };
          b.splice(j, 1);
          change = true;
        }
      }
    }
    return b;
  }
  function moduleDuCode(pixels, w, h, zone, seuil = 128) {
    const noir = (x, y) => lum(pixels, (y * w + x) * 4) < seuil;
    const runs = [];
    const x0 = Math.max(0, Math.round(zone.x)), y0 = Math.max(0, Math.round(zone.y)), x1 = Math.min(w, Math.round(zone.x + zone.w)), y1 = Math.min(h, Math.round(zone.y + zone.h));
    if (x1 - x0 < 4 || y1 - y0 < 4) return null;
    const suivre = (n, at) => {
      let cur = null, len = 0;
      for (let i = 0; i < n; i++) {
        const v2 = at(i);
        if (v2 === cur) len++;
        else {
          if (cur === true && len > 0) runs.push(len);
          cur = v2;
          len = 1;
        }
      }
    };
    for (let t = 1; t <= 7; t++) {
      const y = y0 + Math.floor((y1 - y0) * t / 8);
      suivre(x1 - x0, (i) => noir(x0 + i, y));
    }
    for (let t = 1; t <= 7; t++) {
      const x = x0 + Math.floor((x1 - x0) * t / 8);
      suivre(y1 - y0, (i) => noir(x, y0 + i));
    }
    const v = runs.filter((r) => r >= 1).sort((a, b) => a - b);
    if (v.length < 6) return null;
    return v[Math.floor(v.length * 0.1)];
  }
  var moduleImprimeMm = (modulePt, s) => modulePt * s / MM;
  var codeAssezGros = (mm, dpi = null) => mm == null || mm + 1e-9 >= moduleMinMm(dpi);
  function seuillerNoir(pixels, seuil = CONTRASTES.normal) {
    for (let i = 0; i < pixels.length; i += 4) {
      const v = lum(pixels, i) < seuil ? 0 : 255;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = v;
      pixels[i + 3] = 255;
    }
    return pixels;
  }
  function tramerNoir(pixels, w, h) {
    const g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = lum(pixels, i * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = g[i], n = o < 128 ? 0 : 255, e = o - n;
      g[i] = n;
      if (x + 1 < w) g[i + 1] += e * 7 / 16;
      if (y + 1 < h) {
        if (x > 0) g[i + w - 1] += e * 3 / 16;
        g[i + w] += e * 5 / 16;
        if (x + 1 < w) g[i + w + 1] += e / 16;
      }
    }
    for (let i = 0; i < w * h; i++) {
      const v = g[i] < 128 ? 0 : 255;
      pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = v;
      pixels[i * 4 + 3] = 255;
    }
    return pixels;
  }
  var MOTS_ADRESSE = /destinataire|exp[ée]diteur|adresse|recipient|sender|\bship\s*to\b/i;
  var CODE_POSTAL = /(^|\D)\d{5}(\D|$)|\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b|\b\d{4}\s?[A-Z]{2}\b/;
  function zonesAdresse(textes, { haut = 22 * MM, bas = 6 * MM, cote = 4 * MM } = {}) {
    const out = [];
    for (const o of textes || []) {
      if (!o || !o.s) continue;
      const mot = MOTS_ADRESSE.test(o.s), cp = CODE_POSTAL.test(o.s);
      if (!mot && !cp) continue;
      const larg = Math.max(o.X - o.x, 45 * MM);
      out.push(mot ? { x: o.x - cote, y: o.y - haut - bas, w: larg + 2 * cote, h: o.Y - o.y + haut + 2 * bas } : { x: o.x - cote, y: o.y - bas, w: larg + 2 * cote, h: o.Y - o.y + haut + bas });
    }
    return out;
  }

  // src/impression/uneFace.js
  var posePrefsImpression = (PL, doc) => {
    try {
      const p = doc.catalog.getOrCreateViewerPreferences();
      p.setDuplex(PL.Duplex.Simplex);
      p.setPickTrayByPDFSize(false);
    } catch (_) {
    }
  };

  // src/lisibleParLaPage.js
  var CONNECT_SRC = [
    "https://lgonxzrzjcqthjtbdpzo.supabase.co",
    "wss://lgonxzrzjcqthjtbdpzo.supabase.co",
    "https://tiles.openfreemap.org",
    "https://cdn.jsdelivr.net",
    "https://*.vinted.net",
    "https://api-adresse.data.gouv.fr",
    "https://nominatim.openstreetmap.org"
  ];
  var origineDeLaPage = () => {
    try {
      return window.location.origin;
    } catch (_) {
      return "";
    }
  };
  function lisibleParLaPage(u, page = origineDeLaPage()) {
    const s = String(u || "");
    if (!s) return false;
    if (/^(data:|blob:)/i.test(s)) return true;
    let url;
    try {
      url = new URL(s, page || void 0);
    } catch (_) {
      return false;
    }
    if (page && url.origin === page) return true;
    for (const regle of CONNECT_SRC) {
      const m = /^([a-z]+):\/\/(\*\.)?([^/]+)$/i.exec(regle);
      if (!m || `${m[1]}:` !== url.protocol) continue;
      const hote = url.hostname.toLowerCase(), base = m[3].toLowerCase();
      if (m[2] ? hote.endsWith("." + base) : hote === base) return true;
    }
    return false;
  }

  // src/stockRegles.js
  var arr = (a) => Array.isArray(a) ? a : [];
  var BOITE_H = 0.145;
  var BOITE_JEU = 8e-3;
  var modeCase = (ft) => ft && ft.cases || "colonne";
  var capaciteCase = (ft, it, wallH = 3.4, r) => {
    const m = modeCase(ft);
    if (m === "cintre") return 1;
    if (m !== "pile") return 1;
    if (ft.bacs) return 1;
    if (ft.build === "table" && r >= 1) {
      const nr = Math.max(1, it && it.rows || 1);
      if (nr < 2) return 1;
      const ht2 = Math.max(0.35, ((it && it.h3d) != null ? it.h3d : ft.h3d) * 1.5);
      return Math.max(1, Math.floor((ht2 / (nr - 1) - 0.06) / (BOITE_H + BOITE_JEU)));
    }
    if (ft.build === "table") return Math.max(1, Math.min(12, Math.floor((Math.max(1.2, wallH * 0.7) - (ft.h3d || 0.5) * 1.5) / (BOITE_H + BOITE_JEU))));
    const rows = Math.max(1, it && it.rows || ft.rows || 1);
    const ht = Math.max(0.35, ((it && it.h3d) != null ? it.h3d : ft.h3d) * 1.5);
    const cellH = ht / rows;
    return Math.max(1, Math.floor((cellH - 0.04) / (BOITE_H + BOITE_JEU)));
  };
  var nettoie = (a) => arr(a).map((v) => String(v == null ? "" : v).trim()).filter(Boolean);
  var planchesCases = (planches, cols, rows) => {
    const c = Math.max(1, +cols || 1), r = Math.max(1, +rows || 1), out = /* @__PURE__ */ new Set();
    arr(planches).forEach((x) => {
      if (typeof x === "number" || /^\d+$/.test(String(x))) {
        const n2 = +x;
        if (Number.isInteger(n2) && n2 >= 1 && n2 < r) for (let k2 = 1; k2 <= c; k2++) out.add(n2 + ":" + k2);
        return;
      }
      const mm = /^(\d+):(\d+)$/.exec(String(x));
      if (!mm) return;
      const n = +mm[1], k = +mm[2];
      if (n >= 1 && n < r && k >= 1 && k <= c) out.add(n + ":" + k);
    });
    return out;
  };
  var plateauxReglables = (ft) => !!(ft && (modeCase(ft) === "pile" && (ft.build === "metal" || ft.build === "table") || modeCase(ft) === "cintre" && ft.build === "portant"));
  var plateauxMeuble = (it, ft) => {
    if (!plateauxReglables(ft)) return null;
    const nr = Math.max(1, it && it.rows || ft.rows || 1), nc = Math.max(1, it && it.cols || ft.cols || 1);
    const p = it && Array.isArray(it.planches) ? it.planches : Array.from({ length: nr - 1 }, (_, i) => i + 1);
    const out = planchesCases(p, nc, nr);
    if (ft.build === "table" && nr > 1) for (let c = 1; c <= nc; c++) out.add("1:" + c);
    return out;
  };
  var tasserPlateaux = (slots, nr, nc, cases, cap) => {
    const out = {};
    const s = slots || {};
    for (const k in s) {
      const a = nettoie(s[k]);
      if (a.length) out[k] = a;
    }
    if (!cases) return out;
    const C = (r) => Math.max(1, (typeof cap === "function" ? cap(r) : cap) || 1);
    for (let c = 0; c < nc; c++) {
      const bornes = [0];
      for (let r = 1; r < nr; r++) if (cases.has(r + ":" + (c + 1))) bornes.push(r);
      bornes.push(nr);
      for (let b = 0; b < bornes.length - 1; b++) {
        const haut = bornes[b], bas = bornes[b + 1] - 1;
        if (haut === bas) continue;
        const tout = [];
        for (let r2 = bas; r2 >= haut; r2--) {
          tout.push(...out[r2 + "_" + c] || []);
          delete out[r2 + "_" + c];
        }
        let r = bas;
        while (tout.length && r >= haut) {
          const part = r === haut ? tout.splice(0) : tout.splice(0, C(r));
          out[r + "_" + c] = part;
          r--;
        }
      }
    }
    return out;
  };

  // src/moteur-bordereaux-app.js
  var ficheUniqueDuNumero = (numeros, k) => {
    if (!k) return null;
    const fs = Object.values(numeros || {}).filter((f) => f && f.numero != null && cleNum(f.numero) === k);
    return fs.length === 1 ? fs[0] : null;
  };
  var cleNum = (v) => {
    let s = String(v == null ? "" : v).trim().toUpperCase().replace(/[\s\-_.]/g, "");
    if (/^\d+$/.test(s)) s = String(parseInt(s, 10));
    else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, "$1");
    return s;
  };
  var ouNumeroEcrit = () => {
    try {
      return lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).ou;
    } catch (_) {
      return void 0;
    }
  };
  var lireNumeroEcrit2 = (o) => lireNumeroEcrit({ ou: ouNumeroEcrit(), ...o });
  var TAMPON = { encre: 200, cellule: 3, mx: 14, my: 10, bande: 40, echelle: 1.5 };
  var A4_PT = { w: 595.28, h: 841.89 };
  var CARTOUCHES = [{ tn: 18, tt: 8, l: 190 }, { tn: 15, tt: 7, l: 150 }, { tn: 12, tt: 6.5, l: 112 }];
  var texteEcrivable = (font, s) => {
    let jeu = null;
    try {
      jeu = new Set(font.getCharacterSet());
    } catch (_) {
    }
    return Array.from(String(s == null ? "" : s).replace(/[\r\n\t]+/g, " ")).filter((c) => !jeu || jeu.has(c.codePointAt(0))).join("").replace(/\s+/g, " ").trim();
  };
  var couperLignes = (font, taille, s, l, n) => {
    const larg = (t) => font.widthOfTextAtSize(t, taille);
    const mots = String(s || "").split(" ").filter(Boolean), lignes = [];
    let cur = "";
    const pousse = (m) => {
      while (m && larg(m) > l) {
        let k = m.length;
        while (k > 1 && larg(m.slice(0, k)) > l) k--;
        lignes.push(m.slice(0, k));
        m = m.slice(k);
      }
      return m;
    };
    for (const m of mots) {
      const essai = cur ? cur + " " + m : m;
      if (larg(essai) <= l) {
        cur = essai;
        continue;
      }
      if (cur) lignes.push(cur);
      cur = pousse(m);
    }
    if (cur) lignes.push(cur);
    if (lignes.length <= n) return lignes;
    const out = lignes.slice(0, n);
    let d = out[n - 1];
    while (d && larg(d + "…") > l) d = d.slice(0, -1);
    out[n - 1] = d.replace(/\s+$/, "") + "…";
    return out;
  };
  var TITRE_MIN_K = 0.7;
  var lignesTitreCartouche = (font, taille, t, l) => {
    for (const k of [1, 0.9, 0.8, TITRE_MIN_K]) {
      const tt = taille * k, toutes = couperLignes(font, tt, t, l, 99);
      if (toutes.length <= 2) return { lignes: toutes, taille: tt, coupe: false };
    }
    return { lignes: couperLignes(font, taille * TITRE_MIN_K, t, l, 2), taille: taille * TITRE_MIN_K, coupe: true };
  };
  var ligneGrande = (bold, numero) => {
    if (numero && typeof numero === "object") {
      const g = texteEcrivable(bold, numero.grand);
      return { n: "", grand: g };
    }
    const n = texteEcrivable(bold, numero);
    return { n, grand: n ? `N° ${n}` : "" };
  };
  var cartoucheTampon = (bold, reg, numero, titre, v, retour = false) => {
    const pad = 3, lg = ligneGrande(bold, retour && numero && typeof numero === "object" ? "" : numero), n = lg.n, t = texteEcrivable(reg, titre);
    const lignes = [];
    let h = pad, w = 0;
    if (retour) {
      const m = motsTamponRetour({ num: n }, tr), tr0 = texteEcrivable(bold, m.haut) || "RETOUR", P = 5;
      const tg = v.tn * 1.35, lw = bold.widthOfTextAtSize(tr0, tg);
      if (lw > v.l - 2 * P) return null;
      h = P;
      h += tg * 0.78;
      lignes.push({ texte: tr0, font: bold, taille: tg, y: h });
      h += tg * 0.3;
      w = Math.max(w, lw);
      if (m.num) {
        const tn = v.tn * 0.8, txt = texteEcrivable(bold, m.num), l2 = bold.widthOfTextAtSize(txt, tn);
        if (l2 > v.l - 2 * P) return null;
        h += tn * 0.85;
        lignes.push({ texte: txt, font: bold, taille: tn, y: h });
        h += tn * 0.25;
        w = Math.max(w, l2);
      }
      if (t) for (const l of couperLignes(reg, v.tt, t, v.l - 2 * P, 2)) {
        h += v.tt * 1.05;
        lignes.push({ texte: l, font: reg, taille: v.tt, y: h });
        w = Math.max(w, reg.widthOfTextAtSize(l, v.tt));
      }
      const bas = texteEcrivable(bold, m.bas);
      if (bas) for (const l of couperLignes(bold, v.tt, bas, v.l - 2 * P, 1)) {
        h += v.tt * 1.15;
        lignes.push({ texte: l, font: bold, taille: v.tt, y: h });
        w = Math.max(w, bold.widthOfTextAtSize(l, v.tt));
      }
      return { w: Math.ceil(w + 2 * P), h: Math.ceil(h + P + 1), pad: P, lignes, cadre: true, retour: true };
    }
    if (lg.grand) {
      const txt = lg.grand, lw = bold.widthOfTextAtSize(txt, v.tn);
      if (lw > v.l - 2 * pad) return null;
      h += v.tn * 0.78;
      lignes.push({ texte: txt, font: bold, taille: v.tn, y: h });
      h += v.tn * 0.3;
      w = Math.max(w, lw);
    }
    if (t) {
      const { lignes: lt, taille: tt } = lignesTitreCartouche(reg, v.tt, t, v.l - 2 * pad);
      for (const l of lt) {
        h += tt * 1.05;
        lignes.push({ texte: l, font: reg, taille: tt, y: h });
        w = Math.max(w, reg.widthOfTextAtSize(l, tt));
      }
    }
    if (!lignes.length) return null;
    return { w: Math.ceil(w + 2 * pad), h: Math.ceil(h + pad + 1), pad, lignes };
  };
  var versPdfAffiche = (b, r, x, y) => {
    if (r === 90) return { x: b.x + y, y: b.y + x };
    if (r === 180) return { x: b.x + b.width - x, y: b.y + y };
    if (r === 270) return { x: b.x + b.width - y, y: b.y + b.height - x };
    return { x: b.x + x, y: b.y + b.height - y };
  };
  var rotationPage = (page) => {
    const a = (Math.round(((page.getRotation() || {}).angle || 0) / 90) * 90 % 360 + 360) % 360;
    return a;
  };
  var tailleAffichee = (page) => {
    const b = page.getCropBox(), r = rotationPage(page);
    return r % 180 ? { w: b.height, h: b.width } : { w: b.width, h: b.height };
  };
  var ecrireCartouche = (PL, page, c, x, y, k = 1, fond = false) => {
    const b = page.getCropBox(), r = rotationPage(page);
    page.resetPosition();
    const a = versPdfAffiche(b, r, x, y), z = versPdfAffiche(b, r, x + c.w * k, y + c.h * k);
    if (fond) page.drawRectangle({ x: Math.min(a.x, z.x), y: Math.min(a.y, z.y), width: Math.abs(z.x - a.x), height: Math.abs(z.y - a.y), color: PL.rgb(1, 1, 1) });
    if (c.cadre) page.drawRectangle({ x: Math.min(a.x, z.x), y: Math.min(a.y, z.y), width: Math.abs(z.x - a.x), height: Math.abs(z.y - a.y), borderColor: PL.rgb(0, 0, 0), borderWidth: 2 * k });
    for (const l of c.lignes) {
      const p = versPdfAffiche(b, r, x + c.pad * k, y + l.y * k);
      const g = l.gris || 0;
      page.drawText(l.texte, { x: p.x, y: p.y, size: l.taille * k, font: l.font, color: PL.rgb(g, g, g), rotate: PL.degrees(r) });
    }
  };
  var trouverZoneBlanche = (pixels, width, height, boxW, boxH, marge, opts = {}) => {
    const mx = typeof marge === "number" ? marge : marge.mx, my = typeof marge === "number" ? marge : marge.my;
    const seuil = opts.encre != null ? opts.encre : TAMPON.encre, k = opts.cellule || TAMPON.cellule;
    const cw = Math.ceil(width / k), ch = Math.ceil(height / k), encre = new Uint8Array(cw * ch);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2] < seuil) {
        const c = (y / k | 0) * cw + (x / k | 0);
        if (encre[c] < 2) encre[c]++;
      }
    }
    for (const b of opts.bloques || []) {
      const x0 = Math.max(0, Math.floor(b.x / k)), y0 = Math.max(0, Math.floor(b.y / k)), x1 = Math.min(cw, Math.ceil((b.x + b.w) / k)), y1 = Math.min(ch, Math.ceil((b.y + b.h) / k));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) encre[y * cw + x] = 2;
    }
    const stride = cw + 1, sums = new Uint32Array(stride * (ch + 1));
    for (let y = 0; y < ch; y++) {
      let row = 0;
      for (let x = 0; x < cw; x++) {
        row += encre[y * cw + x] >= 2 ? 1 : 0;
        sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
      }
    }
    const w = Math.ceil((boxW + 2 * mx) / k), h = Math.ceil((boxH + 2 * my) / k);
    const bas = !!opts.depuisBas;
    const vers = opts.vers;
    let best = null;
    for (let j = 0; j + h <= ch; j++) for (let i = 0; i + w <= cw; i++) {
      const y = bas ? ch - h - j : j, x = bas ? cw - w - i : i;
      const n = sums[(y + h) * stride + x + w] - sums[y * stride + x + w] - sums[(y + h) * stride + x] + sums[y * stride + x];
      if (n !== 0) continue;
      if (!vers) return { x: x * k + mx, y: y * k + my };
      const d = ((x + w / 2) * k - vers.x) ** 2 + ((y + h / 2) * k - vers.y) ** 2;
      if (!best || d < best.d) best = { x: x * k + mx, y: y * k + my, d };
    }
    return best ? { x: best.x, y: best.y } : null;
  };
  var rendrePremierePage = async (pdf, echelle = TAMPON.echelle) => {
    const L = await chargerPdfjs();
    const d = await L.getDocument({ data: await pdf.save(), isEvalSupported: false }).promise;
    try {
      const page = await d.getPage(1), s = echelle, v = page.getViewport({ scale: s });
      const w = Math.ceil(v.width), h = Math.ceil(v.height);
      if (w * h > 12e6) throw Error("page trop grande");
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      await page.render({ canvasContext: ctx, viewport: v }).promise;
      let textes = [], boitesTexte = [];
      try {
        const m0 = v.transform, mul = (b) => [m0[0] * b[0] + m0[2] * b[1], m0[1] * b[0] + m0[3] * b[1], m0[0] * b[4] + m0[2] * b[5] + m0[4], m0[1] * b[4] + m0[3] * b[5] + m0[5]];
        const lus = (await page.getTextContent()).items.filter((it) => it && it.str && it.str.trim() && it.transform);
        textes = lus.map((it) => {
          const m = mul(it.transform), n = Math.hypot(m[0], m[1]) || 1;
          return { x: m[2] / s, y: m[3] / s, dx: m[0] / n, dy: m[1] / n, n: it.str.trim().length };
        });
        boitesTexte = lus.map((it) => {
          const t = it.transform, ux = Math.hypot(t[0], t[1]) || 1, uy = Math.hypot(t[2], t[3]) || 1, em = it.height || uy;
          const dx = t[0] / ux, dy = t[1] / ux, nx = t[2] / uy, ny = t[3] / uy, L2 = Math.max(it.width || 0, em * 0.3);
          const pts = [[0, -0.3], [L2, -0.3], [0, 1.05], [L2, 1.05]].map(([a, b]) => {
            const X = t[4] + dx * a + nx * b * em, Y = t[5] + dy * a + ny * b * em;
            return [(m0[0] * X + m0[2] * Y + m0[4]) / s, (m0[1] * X + m0[3] * Y + m0[5]) / s];
          });
          const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
          return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
        }).filter((b) => b.w > 0 && b.h > 0 && b.w * b.h < v.width / s * (v.height / s) * 0.5);
      } catch (_) {
        textes = [];
        boitesTexte = [];
      }
      return { pixels: ctx.getImageData(0, 0, w, h).data, w, h, s, textes, boitesTexte };
    } finally {
      try {
        await d.destroy();
      } catch (_) {
      }
    }
  };
  var varianteTampon = (v, k) => k && k !== 1 ? { tn: v.tn * k, tt: v.tt * k, l: v.l * k } : v;
  var CARTOUCHES_LISIBLES = [{ tn: 50, tt: 12, l: 340 }, { tn: 50, tt: 11, l: 520 }];
  var varianteLisible = (v, k) => k && k > 1 ? varianteTampon(v, k) : v;
  var TAMPON_STRICT = 235;
  var boiteEncreDans = (rendu, z) => {
    if (!rendu || !z) return null;
    const { pixels: d, w, h, s } = rendu, x0 = Math.max(0, Math.floor(z.x * s)), y0 = Math.max(0, Math.floor(z.y * s)), x1 = Math.min(w, Math.ceil((z.x + z.w) * s)), y1 = Math.min(h, Math.ceil((z.y + z.h) * s));
    const cols = new Uint16Array(x1), rangs = new Uint16Array(y1);
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      const i = (y * w + x) * 4;
      if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < TAMPON_STRICT) {
        cols[x]++;
        rangs[y]++;
      }
    }
    let a = -1, b = -1, c = -1, e = -1;
    for (let x = x0; x < x1; x++) if (cols[x] >= 3) {
      if (a < 0) a = x;
      b = x;
    }
    for (let y = y0; y < y1; y++) if (rangs[y] >= 3) {
      if (c < 0) c = y;
      e = y;
    }
    return b < 0 || e < 0 ? null : { x: a / s, y: c / s, w: (b - a + 2) / s, h: (e - c + 2) / s };
  };
  var chercherPlaceTampon = async (pdf, bold, reg, numero, titre, rendu = null, bloques = [], o = {}) => {
    rendu = rendu || await rendrePremierePage(pdf);
    const s = rendu.s;
    const marge = o.marge ? { mx: Math.round(o.marge * s), my: Math.round(o.marge * s) } : { mx: Math.round(TAMPON.mx * s), my: Math.round(TAMPON.my * s) };
    const textes = (rendu.boitesTexte || []).map((z) => elargir(z, 1.5));
    const bl = [...bloques || [], ...textes].map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s }));
    const cible = CIBLES[o.place];
    const W = rendu.w / s, H = rendu.h / s, e = o.cadre;
    const horsCadre = e ? [{ x: 0, y: 0, w: W, h: e.y }, { x: 0, y: e.y + e.h, w: W, h: H }, { x: 0, y: 0, w: e.x, h: H }, { x: e.x + e.w, y: 0, w: W, h: H }].filter((z) => z.w > 0 && z.h > 0).map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s })) : [];
    const strict = (rendu.boitesTexte || []).length ? TAMPON_STRICT : TAMPON.encre;
    const VARS = o.lisible ? CARTOUCHES_LISIBLES : CARTOUCHES;
    const passes = [];
    if (e && !cible && !o.seulementCadre) passes.push({ zone: "etiquette", encre: strict, hors: horsCadre });
    if (o.seulementCadre) passes.push({ zone: "etiquette", encre: TAMPON.encre, hors: horsCadre });
    else passes.push({ zone: "page", encre: strict, hors: [] }, { zone: "page", encre: TAMPON.encre, hors: [] });
    for (const ps of passes) {
      for (let v = 0; v < VARS.length; v++) {
        const c = cartoucheTampon(bold, reg, numero, titre, o.lisible ? varianteLisible(VARS[v], o.k) : varianteTampon(VARS[v], o.k), !!o.retour);
        if (!c) continue;
        const bw = Math.ceil(c.w * s), bh = Math.ceil(c.h * s);
        const vers = cible ? { x: cible[0] * rendu.w, y: cible[1] * rendu.h } : (ps.zone === "etiquette" || o.versCadre) && e ? { x: (e.x + e.w / 2) * s, y: (e.y + e.h / 2) * s } : null;
        const p = trouverZoneBlanche(rendu.pixels, rendu.w, rendu.h, bw, bh, marge, { bloques: [...bl, ...ps.hors], vers, encre: ps.encre });
        if (p) return { x: p.x / s, y: p.y / s, c, v, zone: ps.zone, lisible: !!o.lisible };
      }
    }
    return null;
  };
  var MENTION = { texte: "Créé par vrm.center", taille: 6.5, gris: 0.62, ecart: 25 * 72 / 25.4, etiquette: 4 * 72 / 25.4, codes: 5 * 72 / 25.4, bord: 6 * 72 / 25.4 };
  var versAffiche = (b, r, X, Y) => {
    if (r === 90) return { x: Y - b.y, y: X - b.x };
    if (r === 180) return { x: b.x + b.width - X, y: Y - b.y };
    if (r === 270) return { x: b.y + b.height - Y, y: b.x + b.width - X };
    return { x: X - b.x, y: b.y + b.height - Y };
  };
  var elargir = (z, m) => ({ x: z.x - m, y: z.y - m, w: z.w + 2 * m, h: z.h + 2 * m });
  var MM_M = 72 / 25.4;
  var MENTION2 = { gris: 0.42, tailleTh: 5.5, marge: 1.2 * MM_M, gardeQrMin: 3 * MM_M, glisse: 8 * MM_M, pas: 0.5 * MM_M };
  var encreDans = (rendu, b) => {
    const { pixels: d, w, h, s } = rendu;
    let n = 0;
    const k = TAMPON.cellule;
    const x0 = Math.max(0, Math.floor(b.x * s)), y0 = Math.max(0, Math.floor(b.y * s)), x1 = Math.min(w, Math.ceil((b.x + b.w) * s)), y1 = Math.min(h, Math.ceil((b.y + b.h) * s));
    if (x1 <= x0 || y1 <= y0) return 1e9;
    for (let cy = y0; cy < y1; cy += k) for (let cx = x0; cx < x1; cx += k) {
      let m = 0;
      for (let y = cy; y < Math.min(y1, cy + k) && m < 2; y++) for (let x = cx; x < Math.min(x1, cx + k) && m < 2; x++) {
        const i = (y * w + x) * 4;
        if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 200) m++;
      }
      if (m >= 2) n++;
    }
    return n;
  };
  var estCarreCode = (q) => q.w / q.h >= 0.7 && q.w / q.h <= 1.43 && Math.min(q.w, q.h) >= 8 * MM_M;
  var alterneDeuxSens = (rendu, q) => {
    const { pixels: d, w, h, s } = rendu;
    const x0 = Math.max(0, Math.round(q.x * s)), y0 = Math.max(0, Math.round(q.y * s)), x1 = Math.min(w - 1, Math.round((q.x + q.w) * s)), y1 = Math.min(h - 1, Math.round((q.y + q.h) * s));
    const noir = (x, y) => {
      const i = (y * w + x) * 4;
      return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128;
    };
    let th = 0, tv = 0;
    for (let t = 1; t <= 5; t++) {
      const y = y0 + Math.floor((y1 - y0) * t / 6), x = x0 + Math.floor((x1 - x0) * t / 6);
      for (let i = x0 + 1; i <= x1; i++) if (noir(i, y) !== noir(i - 1, y)) th++;
      for (let j = y0 + 1; j <= y1; j++) if (noir(x, j) !== noir(x, j - 1)) tv++;
    }
    return th >= 20 && tv >= 20 && tv >= th * 0.25;
  };
  var affinerCode = (rendu, q, autour = 8) => {
    const { pixels: d, w, h, s } = rendu;
    const x0 = Math.max(0, Math.floor((q.x - autour) * s)), y0 = Math.max(0, Math.floor((q.y - autour) * s)), x1 = Math.min(w, Math.ceil((q.x + q.w + autour) * s)), y1 = Math.min(h, Math.ceil((q.y + q.h + autour) * s));
    const qx0 = q.x * s, qy0 = q.y * s, qx1 = (q.x + q.w) * s, qy1 = (q.y + q.h) * s;
    let X0 = qx0, Y0 = qy0, X1 = qx1, Y1 = qy1;
    const noirLigne = (y, a, b2) => {
      for (let x = a; x < b2; x++) {
        const i = (y * w + x) * 4;
        if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) return true;
      }
      return false;
    };
    const noirCol = (x, a, b2) => {
      for (let y = a; y < b2; y++) {
        const i = (y * w + x) * 4;
        if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) return true;
      }
      return false;
    };
    const vide = Math.max(2, Math.round(2 * s));
    let k = 0;
    for (let y = Math.floor(qy0) - 1; y >= y0 && k < vide; y--) {
      if (noirLigne(y, Math.floor(X0), Math.ceil(X1))) {
        Y0 = y;
        k = 0;
      } else k++;
    }
    k = 0;
    for (let y = Math.ceil(qy1); y < y1 && k < vide; y++) {
      if (noirLigne(y, Math.floor(X0), Math.ceil(X1))) {
        Y1 = y + 1;
        k = 0;
      } else k++;
    }
    k = 0;
    for (let x = Math.floor(qx0) - 1; x >= x0 && k < vide; x--) {
      if (noirCol(x, Math.floor(Y0), Math.ceil(Y1))) {
        X0 = x;
        k = 0;
      } else k++;
    }
    k = 0;
    for (let x = Math.ceil(qx1); x < x1 && k < vide; x++) {
      if (noirCol(x, Math.floor(Y0), Math.ceil(Y1))) {
        X1 = x + 1;
        k = 0;
      } else k++;
    }
    return { x: X0 / s, y: Y0 / s, w: (X1 - X0) / s, h: (Y1 - Y0) / s };
  };
  var gardeQr = (rendu, q) => {
    let mod = null;
    try {
      const s = rendu.s;
      const m = moduleDuCode(rendu.pixels, rendu.w, rendu.h, { x: q.x * s, y: q.y * s, w: q.w * s, h: q.h * s });
      mod = m != null ? m / s : null;
    } catch (_) {
      mod = null;
    }
    return Math.max(MENTION2.gardeQrMin, mod != null ? 4.5 * mod : q.w * 0.16);
  };
  var estUnCode = (rendu, q) => {
    const { pixels: d, w, h, s } = rendu;
    const X0 = Math.max(0, Math.floor(q.x * s)), Y0 = Math.max(0, Math.floor(q.y * s)), X1 = Math.min(w, Math.ceil((q.x + q.w) * s)), Y1 = Math.min(h, Math.ceil((q.y + q.h) * s));
    const noir = (x, y) => {
      const i = (y * w + x) * 4;
      return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128;
    };
    let a = 1e9, b = -1, c = 1e9, e = -1;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (noir(x, y)) {
      if (y < a) a = y;
      if (y > b) b = y;
      if (x < c) c = x;
      if (x > e) e = x;
    }
    if (b < 0 || b - a < 4 || e - c < 4) return true;
    const H = b - a + 1;
    let encrees = 0, pleines = 0, cv = 0;
    for (let x = c; x <= e; x++) {
      let run = 0, best = 0, vu = false;
      for (let y = a; y <= b; y++) {
        if (noir(x, y)) {
          run++;
          vu = true;
          if (run > best) best = run;
        } else run = 0;
      }
      if (!vu) {
        cv++;
        continue;
      }
      encrees++;
      if (best >= 0.6 * H) pleines++;
    }
    if (encrees && pleines / encrees >= 0.7) return true;
    const L = e - c + 1;
    let encR = 0, pleinesR = 0, rv = 0;
    for (let y = a; y <= b; y++) {
      let run = 0, best = 0, vu = false;
      for (let x = c; x <= e; x++) {
        if (noir(x, y)) {
          run++;
          vu = true;
          if (run > best) best = run;
        } else run = 0;
      }
      if (!vu) {
        rv++;
        continue;
      }
      encR++;
      if (best >= 0.6 * L) pleinesR++;
    }
    if (encR && pleinesR / encR >= 0.7) return true;
    return rv / H < 0.05 && cv / (e - c + 1) < 0.05 && alterneDeuxSens(rendu, { x: c / s, y: a / s, w: (e - c + 1) / s, h: H / s });
  };
  var zonesInterditesTampon = (rendu, adresses = []) => {
    const codes = zonesCodesTampon(rendu).filter((q) => !(q.w > 75 * MM_M && q.h > 75 * MM_M) && estUnCode(rendu, q)).map((q) => estCarreCode(q) && alterneDeuxSens(rendu, q) ? { ...affinerCode(rendu, q), qr: true } : { ...q, qr: false });
    const gardes = codes.map((q) => q.qr ? gardeQr(rendu, q) : MENTION.codes);
    const interdits = codes.map((q, i) => ({ ...elargir(q, Math.max(gardes[i], MENTION.codes)), quoi: q.qr ? "qr" : "code" }));
    const interditsMention = codes.map((q, i) => ({ ...elargir(q, gardes[i]), quoi: q.qr ? "qr" : "code" }));
    for (const a of adresses || []) {
      interdits.push({ ...a, quoi: "adresse" });
      interditsMention.push({ ...a, quoi: "adresse" });
    }
    return { codes, interdits, interditsMention };
  };
  var MENTION3 = { ecarts: [3, 3.5, 2.5, 4, 2.25].map((x) => x * MM_M), tailleMin: 4.5, pas: 0.5, haut: 0.8, bas: 0.22, marge: 0.5 * MM_M, decoratif: 0.12, autour: 45 * MM_M };
  var sensDuTexte = (textes, z) => {
    const score = [0, 0, 0, 0];
    for (const t of textes || []) {
      if (z && (t.x < z.x || t.x > z.x + z.w || t.y < z.y || t.y > z.y + z.h)) continue;
      const k2 = (Math.round(Math.atan2(t.dy, t.dx) * 2 / Math.PI) % 4 + 4) % 4;
      score[k2] += t.n || 1;
    }
    let k = 0;
    for (let i = 1; i < 4; i++) if (score[i] > score[k]) k = i;
    return score[k] > 0 ? k * 90 : null;
  };
  var repereEtiquette = (a, W, H) => {
    if (a === 90) return { vers: (x, y) => [y, W - x], depuis: (u, v) => [W - v, u] };
    if (a === 180) return { vers: (x, y) => [W - x, H - y], depuis: (u, v) => [W - u, H - v] };
    if (a === 270) return { vers: (x, y) => [H - y, x], depuis: (u, v) => [v, H - u] };
    return { vers: (x, y) => [x, y], depuis: (u, v) => [u, v] };
  };
  var boiteEntiereCode = (rendu, q) => {
    const { pixels: d, w, h, s } = rendu, k = Math.max(1, Math.round(0.25 * MM_M * s));
    const lim = elargir(q, 60 * MM_M), X0 = Math.max(0, Math.floor(lim.x * s)), Y0 = Math.max(0, Math.floor(lim.y * s));
    const X1 = Math.min(w, Math.ceil((lim.x + lim.w) * s)), Y1 = Math.min(h, Math.ceil((lim.y + lim.h) * s));
    const cw = Math.ceil((X1 - X0) / k), ch = Math.ceil((Y1 - Y0) / k);
    if (cw < 1 || ch < 1) return q;
    const encre = new Uint8Array(cw * ch);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const i = (y * w + x) * 4;
      if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) encre[((y - Y0) / k | 0) * cw + ((x - X0) / k | 0)] = 1;
    }
    const rx = Math.max(1, Math.round(0.8 * MM_M * s / k)), ry = Math.max(1, Math.round(0.4 * MM_M * s / k));
    const st = cw + 1, sm = new Uint32Array(st * (ch + 1));
    for (let y = 0; y < ch; y++) {
      let r = 0;
      for (let x = 0; x < cw; x++) {
        r += encre[y * cw + x];
        sm[(y + 1) * st + x + 1] = sm[y * st + x + 1] + r;
      }
    }
    const plein = (x, y) => {
      const a = Math.max(0, x - rx), b2 = Math.max(0, y - ry), c = Math.min(cw, x + rx + 1), e = Math.min(ch, y + ry + 1);
      return sm[e * st + c] - sm[b2 * st + c] - sm[e * st + a] + sm[b2 * st + a] > 0;
    };
    const vu = new Uint8Array(cw * ch), pile = [];
    const qx0 = Math.max(0, Math.floor((q.x * s - X0) / k)), qy0 = Math.max(0, Math.floor((q.y * s - Y0) / k)), qx1 = Math.min(cw - 1, Math.floor(((q.x + q.w) * s - X0) / k)), qy1 = Math.min(ch - 1, Math.floor(((q.y + q.h) * s - Y0) / k));
    for (let y = qy0; y <= qy1; y++) for (let x = qx0; x <= qx1; x++) if (encre[y * cw + x]) {
      vu[y * cw + x] = 1;
      pile.push(y * cw + x);
    }
    let a0 = 1e9, b0 = 1e9, a1 = -1, b1 = -1;
    while (pile.length) {
      const j = pile.pop(), x = j % cw, y = j / cw | 0;
      if (encre[j]) {
        if (x < a0) a0 = x;
        if (x > a1) a1 = x;
        if (y < b0) b0 = y;
        if (y > b1) b1 = y;
      }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
        const m = Y * cw + X;
        if (!vu[m] && plein(X, Y)) {
          vu[m] = 1;
          pile.push(m);
        }
      }
    }
    if (a1 < 0) return q;
    const b = { x: (X0 + a0 * k) / s, y: (Y0 + b0 * k) / s, w: (a1 - a0 + 1) * k / s, h: (b1 - b0 + 1) * k / s };
    return b.w > 90 * MM_M || b.h > 90 * MM_M || b.w * b.h > Math.max(4 * q.w * q.h, 60 * 60 * MM_M * MM_M) ? q : b;
  };
  var codes2DEpars = (rendu, connus) => {
    const { pixels: d, w, h, s } = rendu, t = Math.max(4, Math.round(6 * s)), cw = Math.floor(w / t), ch = Math.floor(h / t);
    const noir = (x, y) => {
      const i = (y * w + x) * 4;
      return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128;
    };
    const c = new Uint8Array(cw * ch);
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      let n = 0, th = 0, tv = 0;
      for (let y = cy * t; y < cy * t + t; y++) for (let x = cx * t; x < cx * t + t; x++) {
        const a = noir(x, y);
        if (a) n++;
        if (x > cx * t && a !== noir(x - 1, y)) th++;
        if (y > cy * t && a !== noir(x, y - 1)) tv++;
      }
      const part = n / (t * t), f = t * (t / s);
      if (part >= 0.12 && part <= 0.85 && th / f >= 0.1 && tv / f >= 0.1) c[cy * cw + cx] = 1;
    }
    const vu = new Uint8Array(cw * ch), out = [];
    for (let i = 0; i < c.length; i++) {
      if (!c[i] || vu[i]) continue;
      const pile = [i];
      vu[i] = 1;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      while (pile.length) {
        const j = pile.pop(), x = j % cw, y = j / cw | 0;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, k = Y * cw + X;
          if (X >= 0 && Y >= 0 && X < cw && Y < ch && c[k] && !vu[k]) {
            vu[k] = 1;
            pile.push(k);
          }
        }
      }
      const q = { x: x0 * t / s, y: y0 * t / s, w: (x1 - x0 + 1) * t / s, h: (y1 - y0 + 1) * t / s };
      if (!estCarreCode(q) || Math.max(q.w, q.h) > 75 * MM_M) continue;
      if ((connus || []).some((k) => q.x < k.x + k.w && q.x + q.w > k.x && q.y < k.y + k.h && q.y + q.h > k.y)) continue;
      try {
        if (estUnCode(rendu, q) && alterneDeuxSens(rendu, q)) out.push({ ...q, qr: true });
      } catch (_) {
      }
    }
    return out;
  };
  var boiteRepere = (f, b) => {
    const p = f(b.x, b.y), q = f(b.x + b.w, b.y + b.h);
    return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(q[0] - p[0]), h: Math.abs(q[1] - p[1]) };
  };
  var seCroisent = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  var placerMentionSurCode = (rendu, largeur, o = {}) => {
    const s = rendu.s, W = rendu.w / s, H = rendu.h / s, B = o.bord != null ? o.bord : MENTION.bord;
    const page = { x: B, y: B, w: W - 2 * B, h: H - 2 * B };
    const C = o.cadre ? { x: Math.max(page.x, o.cadre.x), y: Math.max(page.y, o.cadre.y), w: 0, h: 0 } : { ...page };
    if (o.cadre) {
      C.w = Math.min(page.x + page.w, o.cadre.x + o.cadre.w) - C.x;
      C.h = Math.min(page.y + page.h, o.cadre.y + o.cadre.h) - C.y;
    }
    if (!(C.w > 0 && C.h > 0)) return null;
    const centreDans = (q, z) => q.x + q.w / 2 > z.x && q.x + q.w / 2 < z.x + z.w && q.y + q.h / 2 > z.y && q.y + q.h / 2 < z.y + z.h;
    const bruts = [...o.codes || [], ...codes2DEpars(rendu, o.codes || [])].filter((q) => !o.cadre || centreDans(q, o.cadre));
    const codes = fusionnerProches(bruts.map((q) => boiteEntiereCode(rendu, q)), 1 * MM_M).map((g) => {
      const qr = bruts.some((q) => q.qr && centreDans(q, g)) || estCarreCode(g) && alterneDeuxSens(rendu, g);
      return { x: g.x, y: g.y, w: g.w, h: g.h, qr };
    });
    const ref = Math.min(C.w, C.h), aire = (q) => q.w * q.h;
    const deuxD = codes.filter((q) => q.qr && Math.min(q.w, q.h) >= MENTION3.decoratif * ref).sort((a, b) => aire(b) - aire(a));
    const barres = codes.filter((q) => !q.qr).sort((a, b) => aire(b) - aire(a));
    const cands = deuxD.length ? deuxD.filter((c) => aire(c) >= 0.6 * aire(deuxD[0])) : barres.slice(0, 1);
    if (!cands.length) return null;
    let premier = null;
    for (const q of cands) {
      const r = placerAuDessusDe(rendu, largeur, o, q, C, centreDans);
      if (r.via !== "aucune-place") return r;
      premier = premier || r;
    }
    return premier;
  };
  var placerAuDessusDe = (rendu, largeur, o, q, C, centreDans) => {
    const s = rendu.s, W = rendu.w / s, H = rendu.h / s;
    const autour = elargir(q, MENTION3.autour);
    let a = sensDuTexte(rendu.textes, o.cadre ? { x: Math.max(autour.x, o.cadre.x), y: Math.max(autour.y, o.cadre.y), w: Math.min(autour.x + autour.w, o.cadre.x + o.cadre.w) - Math.max(autour.x, o.cadre.x), h: Math.min(autour.y + autour.h, o.cadre.y + o.cadre.h) - Math.max(autour.y, o.cadre.y) } : autour);
    if (a == null) a = sensDuTexte(rendu.textes, o.cadre || null);
    if (a == null) a = [0, 90, 180, 270].includes(o.sens) ? o.sens : 0;
    const R = repereEtiquette(a, W, H), versR = (b) => boiteRepere(R.vers, b), depuisR = (b) => boiteRepere(R.depuis, b);
    const qf = versR(q), Cf = versR(C);
    const interdits = (o.interdits || []).filter((z) => !((z.quoi === "qr" || z.quoi === "code") && (centreDans(q, z) || centreDans(z, elargir(q, MM_M)))));
    const T0 = o.T || MENTION.taille, Tmin = Math.min(T0, MENTION3.tailleMin), M = MENTION3.marge;
    for (let T = T0; T >= Tmin - 1e-6; T -= MENTION3.pas) {
      const l = largeur(T);
      if (!(l > 0)) return { via: "aucune-place", code: q, a };
      for (const g of MENTION3.ecarts) {
        let u0 = qf.x + qf.w / 2 - l / 2, vb = qf.y - g - MENTION3.bas * T;
        const lf = { x: u0, y: vb - MENTION3.haut * T, w: l, h: (MENTION3.haut + MENTION3.bas) * T };
        if (lf.x < Cf.x || lf.y < Cf.y || lf.x + lf.w > Cf.x + Cf.w || lf.y + lf.h > Cf.y + Cf.h) continue;
        const lettres = depuisR(lf), garde = depuisR({ x: lf.x - M, y: lf.y - M, w: lf.w + 2 * M, h: lf.h + 2 * M });
        if (interdits.some((z) => seCroisent(lettres, z))) continue;
        if (encreDans(rendu, garde) !== 0) continue;
        return { via: q.qr ? "qr-dessus" : "code-dessus", code: q, a, T, debut: R.depuis(u0, vb), boite: lettres };
      }
    }
    return { via: "aucune-place", code: q, a };
  };
  var placerMentionDefaut = (rendu, bw, bh, o = {}) => {
    const s = rendu.s, W = rendu.w / s, H = rendu.h / s, B = o.bord != null ? o.bord : MENTION.bord, M = MENTION2.marge;
    const interdits = o.interdits || [];
    const libre = (x2, y) => x2 >= B && y >= B && x2 + bw <= W - B && y + bh <= H - B && !interdits.some((z) => x2 < z.x + z.w && x2 + bw > z.x && y < z.y + z.h && y + bh > z.y) && encreDans(rendu, { x: x2 - M, y: y - M, w: bw + 2 * M, h: bh + 2 * M }) === 0;
    const C = o.cadre || { x: 0, y: 0, w: W, h: H }, x = C.x + C.w / 2 - bw / 2, M2 = 3 * MM_M;
    const libre2 = (xx, y) => libre(xx, y) && encreDans(rendu, { x: xx - M2, y: y - M2, w: bw + 2 * M2, h: bh + 2 * M2 }) === 0;
    const ad = (o.adresses || []).filter((z) => z.x < C.x + C.w && z.x + z.w > C.x && z.y < C.y + C.h && z.y + z.h > C.y);
    const y0 = ad.length ? Math.max(...ad.map((z) => z.y + z.h)) + M2 : C.y + C.h / 2;
    for (let y = y0; y + bh <= H - B; y += MENTION2.pas) if (libre2(x, y)) return { x, y, via: ad.length ? "adresse" : "milieu", qr: null };
    return null;
  };
  var poserMentionVrm = (PL, pdf, reg, rendu, o = {}) => {
    try {
      if (!rendu) return null;
      const page = pdf.getPages()[0], s = rendu.s, W = rendu.w / s, H = rendu.h / s;
      const T = (o.th ? MENTION2.tailleTh : MENTION.taille) * (o.k || 1), gris = o.th ? 0 : MENTION2.gris;
      const txt = texteEcrivable(reg, MENTION.texte);
      if (!txt) return null;
      const c = { w: Math.ceil(reg.widthOfTextAtSize(txt, T) + 2), h: Math.ceil(T * 1.1 + 2), pad: 1, lignes: [{ texte: txt, font: reg, taille: T, y: 1 + T * 0.8, gris }] };
      const B = o.th ? Math.max(1.5 * MM_M, o.marge || 0) : MENTION.bord;
      const interdits = [...o.interdits || []];
      if (o.evite) interdits.push(elargir(o.evite, 3 * MM_M));
      if (o.libre && Number.isFinite(o.libre.vx) && Number.isFinite(o.libre.vy)) {
        const p2 = repousserHorsInterdits({ x: o.libre.vx * W, y: o.libre.vy * H, w: c.w, h: c.h }, interdits, W, H);
        if (!p2) return null;
        ecrireCartouche(PL, page, c, p2.x, p2.y, 1, true);
        return { x: p2.x, y: p2.y, w: c.w, h: c.h, via: "libre", repousse: p2.repousse };
      }
      let p = null;
      if (!o.place || o.place === "qr") {
        const sur = placerMentionSurCode(rendu, (t) => reg.widthOfTextAtSize(txt, t), { codes: o.codes, interdits, cadre: o.cadre, bord: B, T, sens: o.sens });
        if (sur && sur.via === "aucune-place") return null;
        if (sur) {
          const b = page.getCropBox(), r = rotationPage(page), d0 = versPdfAffiche(b, r, sur.debut[0], sur.debut[1]);
          page.resetPosition();
          page.drawText(txt, { x: d0.x, y: d0.y, size: sur.T, font: reg, color: PL.rgb(gris, gris, gris), rotate: PL.degrees(r - sur.a) });
          return { ...sur.boite, via: sur.via, repousse: false, a: sur.a, taille: sur.T };
        }
        p = placerMentionDefaut(rendu, c.w, c.h, { interdits, cadre: o.cadre, adresses: o.adresses, bord: B });
      } else {
        const cible = CIBLES[o.place];
        const zones = [...interdits, { x: 0, y: 0, w: W, h: B }, { x: 0, y: H - B, w: W, h: B }, { x: 0, y: 0, w: B, h: H }, { x: W - B, y: 0, w: B, h: H }];
        const bloques = zones.map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s }));
        const q = trouverZoneBlanche(rendu.pixels, rendu.w, rendu.h, Math.ceil(c.w * s), Math.ceil(c.h * s), { mx: Math.round(MENTION2.marge * s), my: Math.round(MENTION2.marge * s) }, { bloques, vers: cible ? { x: cible[0] * rendu.w, y: cible[1] * rendu.h } : null });
        if (q) p = { x: q.x / s, y: q.y / s, via: o.place };
      }
      if (!p) return null;
      ecrireCartouche(PL, page, c, p.x, p.y);
      return { x: p.x, y: p.y, w: c.w, h: c.h, via: p.via, repousse: false };
    } catch (_) {
      return null;
    }
  };
  var TAMPON_MIN = { n: 9, t: 5 };
  var choixTamponValide = (c) => !!c && [c.vx, c.vy, c.vw].every((x) => Number.isFinite(x)) && c.vw > 0 && c.vw <= 1.0001 && c.vx > -1e-4 && c.vy > -1e-4;
  var echelleMiniTampon = (v) => Math.max(TAMPON_MIN.n / v.tn, TAMPON_MIN.t / v.tt);
  var varianteLibre = (vi) => (vi | 0) >= 10 ? CARTOUCHES_LISIBLES[Math.min(CARTOUCHES_LISIBLES.length - 1, (vi | 0) - 10)] : CARTOUCHES[Math.max(0, Math.min(CARTOUCHES.length - 1, vi | 0))];
  var cartoucheLibre = (bold, reg, n, t, vi, retour = false) => {
    const v = varianteLibre(vi);
    return cartoucheTampon(bold, reg, n, t, v, retour) || cartoucheTampon(bold, reg, n, t, { ...v, l: 600 }, retour);
  };
  var placeLibreTampon = (page, bold, reg, n, t, choix, retour = false) => {
    const { w: W, h: H } = tailleAffichee(page), vi = (choix.v | 0) >= 10 ? choix.v | 0 : Math.max(0, Math.min(CARTOUCHES.length - 1, choix.v | 0));
    const c = cartoucheLibre(bold, reg, n, t, vi, retour);
    if (!c) return null;
    const kMax = Math.min(W / c.w, H / c.h), kMin = Math.min(echelleMiniTampon(varianteLibre(vi)), kMax);
    const k = Math.max(kMin, Math.min(kMax, choix.vw * W / c.w));
    const x = Math.max(0, Math.min(W - c.w * k, choix.vx * W)), y = Math.max(0, Math.min(H - c.h * k, choix.vy * H));
    return { x, y, k, c };
  };
  var formeTampon = (type, page, isole = false) => {
    const { w, h } = tailleAffichee(page), r = rotationPage(page), a = Math.min(w, h), b = Math.max(w, h);
    const pres = (x, y, e) => Math.abs(a - x) <= e && Math.abs(b - y) <= e;
    const format = pres(595.28, 841.89, 8) ? "A4" : pres(283.46, 425.2, 10) ? "10x15" : pres(419.53, 595.28, 8) ? "A5" : `${Math.round(a / MM_PT)}x${Math.round(b / MM_PT)}mm`;
    const sens = w > h ? "paysage" : "portrait";
    const t = String(type || "autre");
    const nomT = { mondialrelay: "Mondial Relay", international: "Mondial Relay international", chronopost: "Chronopost", colissimo: "Colissimo", vintedgo: "Vinted Go", relaiscolis: "Relais Colis", ups: "UPS", dpd: "DPD", leboncoin: "Leboncoin", vestiaire: "Vestiaire Collective", retour: "Retour" }[t] || "Bordereau";
    return {
      cle: `${t}·${format}·${sens}${r ? "·r" + r : ""}${isole ? "·th" : ""}`,
      nom: `${nomT} ${format.replace("x", "×")}${isole ? " thermique" : ""}${sens === "paysage" ? " paysage" : ""}${r ? " tourné" : ""}`
    };
  };
  var TAMPON_POSITIONS = "vrm_tampon_positions";
  var _tamponsEcrits = null;
  var brutTampons = () => _tamponsEcrits && Date.now() - _tamponsEcrits.t < 2e3 ? _tamponsEcrits.x : load(CLE_TAMPONS, null);
  var reglageTamponsChoisi = () => {
    try {
      return reglageTampons(brutTampons(), { impression: load(CLE_IMPRESSION, null), positions: load(TAMPON_POSITIONS, null) });
    } catch (_) {
      return reglageTampons(null);
    }
  };
  var positionTampon = (forme) => {
    const p = placesDeForme(reglageTamponsChoisi(), forme && forme.cle != null ? forme.cle : forme).n;
    return choixTamponValide(p) ? { vx: p.vx, vy: p.vy, vw: p.vw, v: p.v | 0 } : null;
  };
  var zonesCodesTampon = (rendu) => {
    const { pixels: d, w, h, s } = rendu, t = Math.max(4, Math.round(6 * s)), cw = Math.floor(w / t), ch = Math.floor(h / t);
    const noir = (x, y) => {
      const i = (y * w + x) * 4;
      return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128;
    };
    const code = new Uint8Array(cw * ch);
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      let n = 0, th = 0, tv = 0;
      for (let y = cy * t; y < cy * t + t; y++) for (let x = cx * t; x < cx * t + t; x++) {
        const a = noir(x, y);
        if (a) n++;
        if (x > cx * t && a !== noir(x - 1, y)) th++;
        if (y > cy * t && a !== noir(x, y - 1)) tv++;
      }
      const part = n / (t * t), parPt = (th + tv) / t / (t / s);
      if (part >= 0.28 && part <= 0.8 && parPt >= 0.25) code[cy * cw + cx] = 1;
    }
    const vu = new Uint8Array(cw * ch), out = [];
    for (let i = 0; i < code.length; i++) {
      if (!code[i] || vu[i]) continue;
      const pile = [i];
      vu[i] = 1;
      let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      while (pile.length) {
        const j = pile.pop(), x = j % cw, y = j / cw | 0;
        n++;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const X = x + dx, Y = y + dy, k = Y * cw + X;
          if (X >= 0 && Y >= 0 && X < cw && Y < ch && code[k] && !vu[k]) {
            vu[k] = 1;
            pile.push(k);
          }
        }
      }
      const bw = (x1 - x0 + 1) * t / s, bh = (y1 - y0 + 1) * t / s;
      if (n >= 8 && Math.max(bw, bh) >= 24 && Math.min(bw, bh) >= 12) out.push({ x: x0 * t / s, y: y0 * t / s, w: bw, h: bh });
    }
    return out;
  };
  var pageAvecBande = async (PL, pdf, bold, reg, numero, titre) => {
    const page = pdf.getPages()[0], b = page.getCropBox(), r = rotationPage(page), { w, h } = tailleAffichee(page);
    const B = TAMPON.bande;
    const emb = await pdf.embedPage(page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height });
    const neuve = pdf.insertPage(0, [w, h + B]);
    const pose = r === 90 ? { x: 0, y: B + b.width, a: -90 } : r === 180 ? { x: b.width, y: B + b.height, a: 180 } : r === 270 ? { x: b.height, y: B, a: 90 } : { x: 0, y: B, a: 0 };
    neuve.drawPage(emb, { x: pose.x, y: pose.y, rotate: PL.degrees(pose.a) });
    pdf.removePage(1);
    for (const v of CARTOUCHES) {
      const c = cartoucheTampon(bold, reg, numero, titre, { ...v, l: Math.min(v.l, w - 16) });
      if (c && c.h <= B - 4) {
        ecrireCartouche(PL, neuve, c, 8, h + (B - c.h) / 2);
        return true;
      }
    }
    return false;
  };
  var ajouterFicheColis = (PL, pdf, bold, reg, numero, titre, retour = false) => {
    const W = 100 * MM_PT, H = 150 * MM_PT, m = 8 * MM_PT;
    const p = pdf.insertPage(1, [W, H]);
    const lg = ligneGrande(bold, retour && numero && typeof numero === "object" ? "" : numero), n = lg.n, t = texteEcrivable(reg, titre);
    let y = H - m;
    if (retour) {
      const mr = motsTamponRetour({ num: n }, tr), haut = texteEcrivable(bold, mr.haut) || "RETOUR";
      let tg = 72;
      while (tg > 16 && bold.widthOfTextAtSize(haut, tg) > W - 2 * m - 12) tg--;
      p.drawRectangle({ x: m, y: y - tg - 8, width: W - 2 * m, height: tg + 8, borderColor: PL.rgb(0, 0, 0), borderWidth: 3 });
      y -= tg * 0.8 + 4;
      p.drawText(haut, { x: m + 6, y, size: tg, font: bold, color: PL.rgb(0, 0, 0) });
      y -= tg * 0.3 + 10;
      if (mr.num) {
        const txt = texteEcrivable(bold, mr.num);
        let tn = 40;
        while (tn > 12 && bold.widthOfTextAtSize(txt, tn) > W - 2 * m) tn--;
        y -= tn * 0.8;
        p.drawText(txt, { x: m, y, size: tn, font: bold, color: PL.rgb(0, 0, 0) });
        y -= tn * 0.45;
      }
      for (const l of couperLignes(reg, 14, t, W - 2 * m, 4)) {
        y -= 17;
        p.drawText(l, { x: m, y, size: 14, font: reg, color: PL.rgb(0, 0, 0) });
      }
      for (const l of couperLignes(bold, 12, texteEcrivable(bold, mr.bas), W - 2 * m, 2)) {
        y -= 16;
        p.drawText(l, { x: m, y, size: 12, font: bold, color: PL.rgb(0, 0, 0) });
      }
      p.drawText(texteEcrivable(reg, mr.pied), { x: m, y: m, size: 7.5, font: reg, color: PL.rgb(0.35, 0.35, 0.35) });
      return;
    }
    if (lg.grand) {
      const txt = lg.grand;
      let tn = 64;
      while (tn > 12 && bold.widthOfTextAtSize(txt, tn) > W - 2 * m) tn--;
      y -= tn * 0.8;
      p.drawText(txt, { x: m, y, size: tn, font: bold, color: PL.rgb(0, 0, 0) });
      y -= tn * 0.45;
    }
    for (const l of couperLignes(reg, 15, t, W - 2 * m, 6)) {
      y -= 18;
      p.drawText(l, { x: m, y, size: 15, font: reg, color: PL.rgb(0, 0, 0) });
    }
    p.drawText(texteEcrivable(reg, "Fiche colis VRM — pas une étiquette de transport"), { x: m, y: m, size: 7.5, font: reg, color: PL.rgb(0.35, 0.35, 0.35) });
  };
  var ajouterFichePreparation = async (PL, pdf, bold, reg, { numero = "", titre = "", taille = "", photo = null, emplacement = "", W, H, retour = false }) => {
    const p = pdf.insertPage(1, [W, H]), m = Math.max(3 * MM_PT, Math.min(W, H) * 0.04), noir = PL.rgb(0, 0, 0), L = W - 2 * m;
    let y = H - m;
    const ligne = (t, f, taille2) => {
      y -= taille2 * 1.05;
      if (y < m) return false;
      p.drawText(t, { x: m, y, size: taille2, font: f, color: noir });
      y -= taille2 * 0.25;
      return true;
    };
    const tt = Math.max(6, Math.min(9, W / 32));
    if (retour) {
      const mr = motsTamponRetour({ num: typeof numero === "object" ? "" : numero }, tr), haut = texteEcrivable(bold, mr.haut) || "RETOUR";
      let tg = Math.min(64, H * 0.16);
      while (tg > 10 && bold.widthOfTextAtSize(haut, tg) > L - 8) tg--;
      p.drawRectangle({ x: m, y: y - tg - 6, width: L, height: tg + 6, borderColor: noir, borderWidth: 2.5 });
      ligne(haut, bold, tg);
      y -= 4;
      for (const l of couperLignes(bold, tt, texteEcrivable(bold, mr.bas), L, 2)) ligne(l, bold, tt);
    } else
      for (const l of couperLignes(bold, tt, texteEcrivable(bold, "Fiche de préparation · à mettre DANS le colis, pas dessus"), L, 2)) ligne(l, bold, tt);
    p.drawLine({ start: { x: m, y: y - 1 }, end: { x: W - m, y: y - 1 }, thickness: 0.8, color: noir });
    y -= 3;
    const lg = ligneGrande(bold, numero);
    if (lg.grand) {
      const txt = lg.grand;
      let tn = Math.min(64, H * 0.16);
      while (tn > 10 && bold.widthOfTextAtSize(txt, tn) > L) tn--;
      ligne(txt, bold, tn);
    }
    if (typeof photo === "function") {
      try {
        photo = await photo();
      } catch (_) {
        photo = null;
      }
    }
    if (photo) {
      try {
        const img = await pdf.embedPng(photo), hMax = Math.max(0, Math.min(H * 0.34, y - m - 40)), k = Math.min(L / img.width, hMax / img.height);
        if (k > 0 && img.height * k > 20) {
          const iw = img.width * k, ih = img.height * k;
          y -= ih;
          p.drawImage(img, { x: m + (L - iw) / 2, y, width: iw, height: ih });
          y -= 4;
        }
      } catch (_) {
      }
    }
    const tl = Math.max(7, Math.min(13, W / 22));
    for (const l of couperLignes(reg, tl, texteEcrivable(reg, titre), L, 4)) if (!ligne(l, reg, tl)) break;
    const t2 = String(taille || "").trim();
    if (t2) ligne(texteEcrivable(bold, `Taille ${t2}`), bold, tl);
    const e = String(emplacement || "").trim();
    if (e) {
      for (const l of couperLignes(reg, tl * 0.9, texteEcrivable(reg, `Rangé : ${e}`), L, 2)) if (!ligne(l, reg, tl * 0.9)) break;
    }
    return true;
  };
  var tamponnerBordereau = async (PL, pdf, { numero, titre, grand = "", thermique = false, choix = null, bloques = [], fiche = null, th = null, tampon = null, retour = false } = {}) => {
    const n0 = String(numero == null ? "" : numero).trim(), t = String(titre == null ? "" : titre).trim();
    const g = !n0 && !retour ? String(grand == null ? "" : grand).trim() : "";
    const n = g ? { grand: g } : n0;
    const T = tampon || {}, veutMention = true;
    if (!n && !t && !veutMention && !retour) return { mode: "rien", raison: "" };
    const bold = await pdf.embedFont(PL.StandardFonts.HelveticaBold), reg = await pdf.embedFont(PL.StandardFonts.Helvetica);
    const page = pdf.getPages()[0], { w: W0, h: H0 } = tailleAffichee(page);
    let rendu = null, renduErr = null;
    try {
      rendu = await rendrePremierePage(pdf);
    } catch (e) {
      renduErr = e;
    }
    if (rendu && !(rendu.textes || []).length && th && th.textes) rendu.textes = th.textes;
    const adresses = [...th && th.adresses || [], ...T.adresses || []];
    const zi = rendu ? zonesInterditesTampon(rendu, adresses) : { codes: [], interdits: adresses.map((a) => ({ ...a, quoi: "adresse" })), interditsMention: adresses.map((a) => ({ ...a, quoi: "adresse" })) };
    const bloquesVrais = (bloques || []).filter((z) => z.quoi !== "code" || !rendu || estUnCode(rendu, { x: z.x + MENTION.codes, y: z.y + MENTION.codes, w: Math.max(1, z.w - 2 * MENTION.codes), h: Math.max(1, z.h - 2 * MENTION.codes) }));
    const interdits = [...zi.interdits, ...bloquesVrais.map((z) => ({ ...z, quoi: z.quoi || "bloque" }))];
    const cadre = th && th.boite || T.cadre || null;
    const interditsM = [...zi.interditsMention, ...bloquesVrais.filter((z) => z.quoi !== "code")];
    const mentionO = { th: !!th || !!thermique, marge: th && th.marge, sens: th ? th.sens : null, k: 1, place: "qr", libre: null, codes: zi.codes, interdits: interditsM, cadre, adresses };
    const encreEtiquette = cadre && rendu ? boiteEncreDans(rendu, cadre) : null;
    const fin = (r, mb2) => ({ ...r, mention: !!mb2, mentionBoite: mb2 || null, interdits, interditsMention: interditsM, codes: zi.codes, etiquette: encreEtiquette || cadre || null });
    if ((n || t || retour) && choixTamponValide(choix)) {
      const pl = placeLibreTampon(page, bold, reg, n, t, choix, retour);
      if (pl) {
        const w2 = pl.c.w * pl.k, h2 = pl.c.h * pl.k, p = repousserHorsInterdits({ x: pl.x, y: pl.y, w: w2, h: h2 }, interdits, W0, H0);
        if (p) {
          const place = { x: p.x, y: p.y, w: w2, h: h2, v: choix.v | 0 };
          ecrireCartouche(PL, page, pl.c, p.x, p.y, pl.k, true);
          const mb2 = veutMention ? poserMentionVrm(PL, pdf, reg, rendu, { ...mentionO, evite: place }) : null;
          return fin({ mode: "libre", raison: "", place, repousse: p.repousse }, mb2);
        }
      }
    }
    const mb = veutMention ? poserMentionVrm(PL, pdf, reg, rendu, mentionO) : null;
    if (!n && !t && !retour) return fin({ mode: "rien", raison: "" }, mb);
    let raison = "";
    try {
      if (!rendu) throw renduErr || Error("rendu");
      const bl = [...interdits, ...mb ? [elargir(mb, 4 * MM_M)] : []];
      const lis = !!T.lisible && !thermique;
      const place = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, place: T.place, retour, cadre, lisible: lis, versCadre: !!T.versCadre });
      if (place) {
        const boite = { x: place.x, y: place.y, w: place.c.w, h: place.c.h, v: place.lisible ? 10 + place.v : place.v };
        ecrireCartouche(PL, page, place.c, place.x, place.y);
        return fin({ mode: "blanc", raison: "", place: boite, zone: place.zone }, mb);
      }
      if (cadre && !thermique) {
        const pm = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, retour, cadre, seulementCadre: true, marge: 1.5 * MM_M, lisible: lis });
        if (pm) {
          const boite = { x: pm.x, y: pm.y, w: pm.c.w, h: pm.c.h, v: pm.lisible ? 10 + pm.v : pm.v };
          ecrireCartouche(PL, page, pm.c, pm.x, pm.y);
          return fin({ mode: "marge", raison: "marge de l’étiquette", place: boite, zone: "etiquette" }, mb);
        }
      }
      if (lis) {
        const pp = await chercherPlaceTampon(pdf, bold, reg, n, t, rendu, bl, { k: T.k, place: T.place, retour, cadre, versCadre: !!T.versCadre });
        if (pp) {
          const boite = { x: pp.x, y: pp.y, w: pp.c.w, h: pp.c.h, v: pp.v };
          ecrireCartouche(PL, page, pp.c, pp.x, pp.y);
          return fin({ mode: "blanc", raison: "", place: boite, zone: pp.zone, petit: true }, mb);
        }
      }
      raison = (bloques || []).length ? "aucune place sûre (hors codes et adresses)" : "aucun espace libre sur la page";
    } catch (e) {
      raison = "aperçu du PDF indisponible (" + String(e && e.message || e).slice(0, 60) + ")";
    }
    const { w, h } = { w: W0, h: H0 };
    const BANDE_PERMISE = false;
    const tientA4 = (a, b) => a <= A4_PT.w + 1 && b <= A4_PT.h + 1 || a <= A4_PT.h + 1 && b <= A4_PT.w + 1;
    if (BANDE_PERMISE && !retour && !thermique && tientA4(w, h + TAMPON.bande)) {
      try {
        if (await pageAvecBande(PL, pdf, bold, reg, n, t)) return fin({ mode: "bande", raison }, mb);
      } catch (_) {
      }
    }
    if (thermique && fiche) {
      if (!fiche.actif && !retour) return fin({ mode: "aucun", raison }, mb);
      await ajouterFichePreparation(PL, pdf, bold, reg, { numero: n, titre: fiche.titre != null ? fiche.titre : t, taille: fiche.taille, photo: fiche.photo, emplacement: fiche.emplacement, W: fiche.W, H: fiche.H, retour });
      return fin({ mode: "fiche", raison }, mb);
    }
    ajouterFicheColis(PL, pdf, bold, reg, n, t, retour);
    return fin({ mode: "fiche", raison }, mb);
  };
  var IMPR_MODES = ["normale", "thermique", "planche4"];
  var imprMode = (v) => IMPR_MODES.includes(String(v)) ? String(v) : "normale";
  var PAS_L_ETIQUETTE = /fiche\s*destinatair|glisser\s*[àa]\s*l|mettre\s*[àa]\s*l.int[ée]rieur|int[ée]rieur\s*du\s*colis|aide[- ]m[ée]moire|points?\s*de\s*proximit|dimensions\s*max|en\s*savoir\s*plus|inpost|horaires|ciseaux|d[ée]coup\w*\s+(?:votre\s+|l.\s*)?[ée]tiquette|comment\s+utiliser|preuve\s+de\s+d[ée]p[ôo]t|conditions\s+g[ée]n[ée]rales|imprimez\s*cette\s*page|collez[- ]la|on\s*emballe|on\s*colle|on\s*imprime/i;
  var _mulM = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  var _apM = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  var relevePage = (PL, ctx, flux, ressources, ctm, out, prof) => {
    if (prof > 5 || !flux) return;
    const fluxDe = (ref) => {
      try {
        const o = ctx.lookup(ref);
        if (!o) return "";
        if (o instanceof PL.PDFRawStream) return new TextDecoder("latin1").decode(PL.decodePDFRawStream(o).decode());
        if (o.asArray) return o.asArray().map((r) => fluxDe(r)).join("\n");
        return "";
      } catch (_) {
        return "";
      }
    };
    const xo = {};
    try {
      const x = ressources && ctx.lookup(ressources.get(PL.PDFName.of("XObject")));
      if (x && x.entries) for (const [k, v] of x.entries()) xo[k.asString().slice(1)] = v;
    } catch (_) {
    }
    const pile = [];
    let cur = ctm.slice(), tm = null, tlm = null, taille = 10;
    let sous = [], enCours = null;
    const ouvrir = (x, y) => {
      if (enCours) sous.push(enCours);
      const p = _apM(cur, x, y);
      enCours = { x: p[0], y: p[1], X: p[0], Y: p[1] };
    };
    const pointChemin = (x, y) => {
      const p = _apM(cur, x, y);
      if (!enCours) {
        enCours = { x: p[0], y: p[1], X: p[0], Y: p[1] };
        return;
      }
      enCours.x = Math.min(enCours.x, p[0]);
      enCours.y = Math.min(enCours.y, p[1]);
      enCours.X = Math.max(enCours.X, p[0]);
      enCours.Y = Math.max(enCours.Y, p[1]);
    };
    const peindre = (op) => {
      if (enCours) {
        sous.push(enCours);
        enCours = null;
      }
      const cadre = /[SsBb]/.test(op);
      for (const c of sous) out.push({ x: c.x, y: c.y, X: c.X, Y: c.Y, s: "", cadre });
      sous = [];
    };
    const RE = /([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+cm|\bq\b|\bQ\b|\bBT\b|([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+Td|\(((?:\\.|[^()\\])*)\)\s*(?:Tj|'|")|\[((?:[^\[\]]|\\.)*)\]\s*TJ|([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+re|\/([A-Za-z0-9#_.-]+)\s+Do|\/[A-Za-z0-9#_.-]+\s+([-\d.]+)\s+Tf|<([0-9A-Fa-f\s]+)>\s*(?:Tj|'|")|([-\d.]+)\s+([-\d.]+)\s+(m|l)\b|([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+c\b|\b([SsfFbB])\*?\b/g;
    let m;
    while (m = RE.exec(flux)) {
      const t = m[0];
      if (m[1] !== void 0) cur = _mulM([+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]], cur);
      else if (t === "q") pile.push(cur.slice());
      else if (t === "Q") cur = pile.pop() || cur;
      else if (t === "BT") {
        tm = [1, 0, 0, 1, 0, 0];
        tlm = tm.slice();
      } else if (m[7] !== void 0) {
        tm = [+m[7], +m[8], +m[9], +m[10], +m[11], +m[12]];
        tlm = tm.slice();
      } else if (m[13] !== void 0) {
        tlm = _mulM([1, 0, 0, 1, +m[13], +m[14]], tlm || [1, 0, 0, 1, 0, 0]);
        tm = tlm.slice();
      } else if (m[15] !== void 0 || m[16] !== void 0 || m[23] !== void 0) {
        const hex = (h) => {
          const c = String(h).replace(/\s+/g, "");
          let r = "";
          for (let i = 0; i + 1 < c.length; i += 2) r += String.fromCharCode(parseInt(c.slice(i, i + 2), 16));
          return r;
        };
        const txt = m[23] !== void 0 ? hex(m[23]) : m[15] !== void 0 ? m[15] : [...m[16].matchAll(/\(((?:\\.|[^()\\])*)\)/g)].map((z) => z[1]).join("");
        if (txt && tm) {
          const g = _mulM(tm, cur), larg = 0.5 * taille * txt.length;
          const p = [_apM(g, 0, -taille * 0.25), _apM(g, larg, -taille * 0.25), _apM(g, 0, taille * 0.85), _apM(g, larg, taille * 0.85)];
          const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
          out.push({
            x: Math.min(...xs),
            y: Math.min(...ys),
            X: Math.max(...xs),
            Y: Math.max(...ys),
            d: [g[0], g[1]],
            s: txt.replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, "$1")
          });
        }
      } else if (m[22] !== void 0) {
        taille = Math.abs(+m[22]) || 10;
      } else if (m[17] !== void 0) {
        const a = _apM(cur, +m[17], +m[18]), b = _apM(cur, +m[17] + +m[19], +m[18] + +m[20]);
        const cadre = /^\s*(?:[Ss]\b|[Bb]\b)/.test(flux.slice(RE.lastIndex, RE.lastIndex + 24));
        out.push({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), X: Math.max(a[0], b[0]), Y: Math.max(a[1], b[1]), s: "", cadre });
      } else if (m[24] !== void 0) {
        if (m[26] === "m") ouvrir(+m[24], +m[25]);
        else pointChemin(+m[24], +m[25]);
      } else if (m[27] !== void 0) {
        pointChemin(+m[27], +m[28]);
        pointChemin(+m[29], +m[30]);
        pointChemin(+m[31], +m[32]);
      } else if (m[33] !== void 0) {
        peindre(m[33]);
      } else if (m[21] !== void 0) {
        const ref = xo[m[21]];
        if (!ref) continue;
        let o;
        try {
          o = ctx.lookup(ref);
        } catch (_) {
          continue;
        }
        if (!o) continue;
        let sub = null;
        try {
          sub = o.dict && o.dict.get(PL.PDFName.of("Subtype"));
        } catch (_) {
        }
        if (sub && sub.asString && sub.asString() === "/Image") {
          const p = [_apM(cur, 0, 0), _apM(cur, 1, 0), _apM(cur, 0, 1), _apM(cur, 1, 1)];
          out.push({ x: Math.min(...p.map((q) => q[0])), y: Math.min(...p.map((q) => q[1])), X: Math.max(...p.map((q) => q[0])), Y: Math.max(...p.map((q) => q[1])), s: "", img: true });
        } else {
          let mm = [1, 0, 0, 1, 0, 0];
          try {
            const ma = o.dict.get(PL.PDFName.of("Matrix"));
            if (ma && ma.asArray) mm = ma.asArray().map((n) => n.asNumber());
          } catch (_) {
          }
          try {
            const bb = o.dict.get(PL.PDFName.of("BBox"));
            if (bb && bb.asArray) {
              const v = bb.asArray().map((n) => n.asNumber());
              const g2 = _mulM(mm, cur);
              const q = [_apM(g2, v[0], v[1]), _apM(g2, v[2], v[1]), _apM(g2, v[0], v[3]), _apM(g2, v[2], v[3])];
              (out.formes || (out.formes = [])).push({ x: Math.min(...q.map((z) => z[0])), y: Math.min(...q.map((z) => z[1])), X: Math.max(...q.map((z) => z[0])), Y: Math.max(...q.map((z) => z[1])) });
            }
          } catch (_) {
          }
          let res2 = null;
          try {
            res2 = ctx.lookup(o.dict.get(PL.PDFName.of("Resources")));
          } catch (_) {
          }
          relevePage(PL, ctx, fluxDe(ref), res2 || ressources, _mulM(mm, cur), out, prof + 1);
        }
      }
    }
  };
  var _couperSelon = (dans, W, H, axe) => {
    const L = axe === "x" ? W : H, pas = 4, n = Math.ceil(L / pas), occ = new Array(n).fill(false);
    const util = dans.filter((o) => (axe === "x" ? o.X - o.x : o.Y - o.y) <= L * 0.85);
    for (const o of util) {
      const a = Math.max(0, Math.floor((axe === "x" ? o.x : o.y) / pas));
      const b = Math.min(n - 1, Math.ceil((axe === "x" ? o.X : o.Y) / pas));
      for (let i2 = a; i2 <= b; i2++) occ[i2] = true;
    }
    let best = null, i = 0;
    while (i < n) {
      if (occ[i]) {
        i++;
        continue;
      }
      let j = i;
      while (j < n && !occ[j]) j++;
      const d = (j - i) * pas, c = (i + j) / 2 * pas;
      if (c > L * 0.15 && c < L * 0.85 && (!best || d > best.d)) best = { d, c };
      i = j;
    }
    if (!best || best.d < 10) return null;
    let avant = 0, apres = 0;
    for (const o of dans) {
      if (!o.s || !PAS_L_ETIQUETTE.test(o.s)) continue;
      if ((axe === "x" ? o.x : o.y) < best.c) avant++;
      else apres++;
    }
    if (!avant && !apres) return { echec: "aucune mention de fiche ou de notice repérée" };
    if (avant && apres) return { echec: "la fiche destinataire apparaît des deux côtés" };
    const garde = avant ? "apres" : "avant";
    const dOuEst = (o) => axe === "x" ? o.x : o.y;
    const aplat = (o) => !o.cadre && !o.s ? (o.X - o.x) * (o.Y - o.y) : 0;
    let plusGrosAvant = 0, plusGrosApres = 0;
    for (const o of util) {
      const a = aplat(o);
      if (!a) continue;
      if (dOuEst(o) < best.c) plusGrosAvant = Math.max(plusGrosAvant, a);
      else plusGrosApres = Math.max(plusGrosApres, a);
    }
    const gardeAvant = garde === "avant";
    const gros = gardeAvant ? plusGrosAvant : plusGrosApres, autre = gardeAvant ? plusGrosApres : plusGrosAvant;
    if (autre > gros * 1.5) return { echec: "le code-barres n’est pas du côté annoncé par le texte" };
    const cote = util.filter((o) => garde === "avant" ? (axe === "x" ? o.X : o.Y) <= best.c : (axe === "x" ? o.x : o.y) >= best.c);
    if (!cote.length) return { echec: "le côté étiquette est vide" };
    const M = 6;
    const x = Math.max(0, Math.min(...cote.map((o) => o.x)) - M), X = Math.min(W, Math.max(...cote.map((o) => o.X)) + M);
    const y = Math.max(0, Math.min(...cote.map((o) => o.y)) - M), Y = Math.min(H, Math.max(...cote.map((o) => o.Y)) + M);
    if (X - x < 80 || Y - y < 80) return { echec: "étiquette trop petite pour être vraie" };
    if ((X - x) * (Y - y) > W * H * 0.92) return { echec: "rien n’a pu être retiré" };
    return { ok: true, x, y, w: X - x, h: Y - y, part: (X - x) * (Y - y) / (W * H) };
  };
  var MM_PT = 72 / 25.4;
  var TAILLES_ETIQUETTE = [[100, 150], [101.6, 152.4]];
  var estTailleEtiquette = (w, h) => {
    const a = Math.min(w, h) / MM_PT, b = Math.max(w, h) / MM_PT;
    return TAILLES_ETIQUETTE.some(([x, y]) => Math.abs(a - x) <= x * 0.04 && Math.abs(b - y) <= y * 0.04);
  };
  var avecSens = (z, dans) => {
    if (!z || !z.ok || z.w <= z.h) return z ? { ...z, sens: null } : z;
    let monte = 0, descend = 0;
    for (const o of dans || []) {
      if (!o.d || o.X < z.x || o.x > z.x + z.w || o.Y < z.y || o.y > z.y + z.h) continue;
      const [dx, dy] = o.d, n = Math.hypot(dx, dy) || 1;
      if (dy / n > 0.7) monte++;
      else if (dy / n < -0.7) descend++;
    }
    return { ...z, sens: descend > monte ? 90 : -90 };
  };
  var zoneEtiquette = (PL, page) => {
    try {
      const ctx = page.doc.context, out = [];
      let res = null;
      try {
        res = ctx.lookup(page.node.get(PL.PDFName.of("Resources")));
      } catch (_) {
      }
      const c = page.node.get(PL.PDFName.of("Contents"));
      const fluxDe = (ref) => {
        try {
          const o = ctx.lookup(ref);
          if (!o) return "";
          if (o instanceof PL.PDFRawStream) return new TextDecoder("latin1").decode(PL.decodePDFRawStream(o).decode());
          if (o.asArray) return o.asArray().map((r) => fluxDe(r)).join("\n");
          return "";
        } catch (_) {
          return "";
        }
      };
      const { width: W, height: H } = page.getSize();
      if (estTailleEtiquette(W, H)) return { ok: true, x: 0, y: 0, w: W, h: H, part: 1, via: "page", sens: null };
      relevePage(PL, ctx, fluxDe(c), res, [1, 0, 0, 1, 0, 0], out, 0);
      const dans = out.filter((o) => o.X >= -2 && o.x <= W + 2 && o.Y >= -2 && o.y <= H + 2).filter((o) => (o.X - o.x) * (o.Y - o.y) <= W * H * 0.5);
      const parObjets = () => {
        const objets = [...dans.filter((o) => o.img), ...(out.formes || []).filter((o) => o.X >= -2 && o.x <= W + 2 && o.Y >= -2 && o.y <= H + 2)].filter((o) => estTailleEtiquette(o.X - o.x, o.Y - o.y) && o.x >= -2 && o.y >= -2 && o.X <= W + 2 && o.Y <= H + 2);
        const etiquettes = [];
        for (const o of objets) {
          const r = { x: Math.max(0, o.x), y: Math.max(0, o.y), w: Math.min(W, o.X) - Math.max(0, o.x), h: Math.min(H, o.Y) - Math.max(0, o.y) };
          const doublon = etiquettes.find((e) => Math.abs(e.x - r.x) < 3 && Math.abs(e.y - r.y) < 3 && Math.abs(e.w - r.w) < 3 && Math.abs(e.h - r.h) < 3);
          if (doublon) continue;
          if (etiquettes.some((e) => r.x < e.x + e.w - 2 && e.x < r.x + r.w - 2 && r.y < e.y + e.h - 2 && e.y < r.y + r.h - 2)) {
            etiquettes.length = 0;
            break;
          }
          etiquettes.push(r);
        }
        if (!etiquettes.length) return null;
        etiquettes.sort((a, b) => b.y - a.y || a.x - b.x);
        const liste = etiquettes.map((e) => avecSens({ ok: true, ...e, part: e.w * e.h / (W * H) }, dans));
        return { ...liste[0], via: "objet", etiquettes: liste };
      };
      if (dans.length < 10) return parObjets() || { ok: false, raison: "ce PDF ne contient aucun texte lisible" };
      const cand = [_couperSelon(dans, W, H, "x"), _couperSelon(dans, W, H, "y")].filter(Boolean);
      const bons = cand.filter((z) => z.ok);
      if (bons.length) {
        bons.sort((a, b) => a.part - b.part);
        return avecSens(bons[0], dans);
      }
      const dedans = (r, o) => o.x >= r.x - 2 && o.X <= r.x + r.w + 2 && o.y >= r.y - 2 && o.Y <= r.y + r.h + 2;
      const cadres = dans.filter((o) => o.cadre).map((o) => ({ x: o.x, y: o.y, w: o.X - o.x, h: o.Y - o.y })).filter((r) => {
        const a = r.w * r.h;
        return a >= W * H * 0.08 && a <= W * H * 0.62 && r.w >= 100 && r.h >= 100;
      }).filter((r) => !dans.some((o) => o.s && PAS_L_ETIQUETTE.test(o.s) && dedans(r, o))).map((r) => {
        let gros = 0;
        for (const o of dans) {
          if (o.cadre || o.s || !dedans(r, o)) continue;
          gros = Math.max(gros, (o.X - o.x) * (o.Y - o.y));
        }
        return { ...r, gros };
      }).sort((a, b) => b.gros - a.gros || b.w * b.h - a.w * a.h);
      if (cadres.length && cadres[0].gros > 0) {
        const r = cadres[0], M = 4;
        let x = r.x, y = r.y, X = r.x + r.w, Y = r.y + r.h;
        for (const o of dans) {
          if (o.X < r.x - 1 || o.x > r.x + r.w + 1 || o.Y < r.y - 1 || o.y > r.y + r.h + 1) continue;
          x = Math.min(x, o.x);
          y = Math.min(y, o.y);
          X = Math.max(X, o.X);
          Y = Math.max(Y, o.Y);
        }
        x = Math.max(0, x - M);
        y = Math.max(0, y - M);
        X = Math.min(W, X + M);
        Y = Math.min(H, Y + M);
        if ((X - x) * (Y - y) <= W * H * 0.92) return avecSens({ ok: true, x, y, w: X - x, h: Y - y, part: (X - x) * (Y - y) / (W * H) }, dans);
      }
      const o2 = parObjets();
      if (o2) return o2;
      return { ok: false, raison: cand[0] && cand[0].echec || "aucune séparation nette entre l’étiquette et la fiche" };
    } catch (_) {
      return { ok: false, raison: "ce bordereau n’a pas pu être analysé" };
    }
  };
  var reglageImpressionChoisi = () => {
    try {
      return reglageImpression(load(CLE_IMPRESSION, null));
    } catch (_) {
      return reglageImpression(null);
    }
  };
  var TH_RENDU = 4;
  var textesDePage = (PL, page) => {
    const ctx = page.doc.context, out = [];
    let res = null;
    try {
      res = ctx.lookup(page.node.get(PL.PDFName.of("Resources")));
    } catch (_) {
    }
    const fluxDe = (ref) => {
      try {
        const o = ctx.lookup(ref);
        if (!o) return "";
        if (o instanceof PL.PDFRawStream) return new TextDecoder("latin1").decode(PL.decodePDFRawStream(o).decode());
        if (o.asArray) return o.asArray().map((r) => fluxDe(r)).join("\n");
        return "";
      } catch (_) {
        return "";
      }
    };
    relevePage(PL, ctx, fluxDe(page.node.get(PL.PDFName.of("Contents"))), res, [1, 0, 0, 1, 0, 0], out, 0);
    return out;
  };
  var isolerZone = async (PL, page, r) => {
    const d = await PL.PDFDocument.create();
    const e = await d.embedPage(page, { left: r.x, bottom: r.y, right: r.x + r.w, top: r.y + r.h });
    d.addPage([r.w, r.h]).drawPage(e, { x: 0, y: 0 });
    return d;
  };
  var analyserZone = async (PL, page, r, { decouper = false } = {}) => {
    const d = await isolerZone(PL, page, r), rendu = await rendrePremierePage(d, TH_RENDU), S = rendu.s;
    const carte = carteEncre(rendu.pixels, rendu.w, rendu.h, { seuil: 235, k: 3 });
    const codesPx = fusionnerProches(zonesCodesTampon(rendu), 3 * MM_PT).filter((q) => Math.min(q.w, q.h) >= 8 * MM_PT && Math.max(q.w, q.h) >= 15 * MM_PT).map((q) => ({ x: q.x * S, y: q.y * S, w: q.w * S, h: q.h * S }));
    const parts = decouper ? decouperFeuille(carte, { x: 0, y: 0, w: rendu.w, h: rendu.h }, codesPx, { minCote: 80 * MM_PT * S, gouttiere: 4 * MM_PT * S }) : null;
    const versPdf = (b) => ({ x: r.x + b.x / S, y: r.y + (rendu.h - b.y - b.h) / S, w: b.w / S, h: b.h / S });
    const etiquettes = (parts || [{ x: 0, y: 0, w: rendu.w, h: rendu.h }]).map((z) => {
      const b = boiteEncre(carte, z, Math.round(3 * MM_PT * S)) || z;
      const codes = codesPx.filter((q) => q.x + q.w / 2 > b.x && q.x + q.w / 2 < b.x + b.w && q.y + q.h / 2 > b.y && q.y + q.h / 2 < b.y + b.h).map((q) => {
        const mod = moduleDuCode(rendu.pixels, rendu.w, rendu.h, q);
        return { ...versPdf(q), modulePt: mod != null ? mod / S : null };
      });
      return { ...versPdf(b), codes, analysee: true };
    });
    return { etiquettes, coupe: !!parts };
  };
  var versPapier = (e, pl, q) => {
    const b = pl.boite;
    const pts = [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].map(([X, Y]) => {
      const u = (X - e.x) * pl.s, v = (Y - e.y) * pl.s;
      if (pl.angle === 90) return [b.x + b.w - v, b.y + u];
      if (pl.angle === -90) return [b.x + v, b.y + b.h - u];
      return [b.x + u, b.y + v];
    });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: Math.min(...xs), y: pl.H - Math.max(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };
  var recouvrementBoites = (a, b) => {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h / Math.max(1, Math.min(a.w * a.h, b.w * b.h)) : 0;
  };
  var composerEtiquette = async (PL, page, e, sens, papier, bande) => {
    const pl = placementEtiquette(e, sens, papier, { bande });
    const d = await PL.PDFDocument.create();
    const emb = await d.embedPage(page, { left: e.x, bottom: e.y, right: e.x + e.w, top: e.y + e.h });
    d.addPage([pl.W, pl.H]).drawPage(emb, { x: pl.x, y: pl.y, xScale: pl.s, yScale: pl.s, rotate: PL.degrees(pl.angle) });
    return { d, pl };
  };
  var noircirPage = async (PL, d, W, H, seuil, dpiTete = null) => {
    const dpi = Math.min(dpiRendu(dpiTete), Math.sqrt(1e7 / Math.max(1, W / 72 * (H / 72))));
    const rendu = await rendrePremierePage(d, dpi / 72);
    seuillerNoir(rendu.pixels, seuil);
    const c = document.createElement("canvas");
    c.width = rendu.w;
    c.height = rendu.h;
    c.getContext("2d").putImageData(new ImageData(rendu.pixels, rendu.w, rendu.h), 0, 0);
    const png = await new Promise((ok, ko) => c.toBlob((b) => b ? b.arrayBuffer().then((x) => ok(new Uint8Array(x)), ko) : ko(Error("png")), "image/png"));
    const n = await PL.PDFDocument.create(), img = await n.embedPng(png);
    n.addPage([W, H]).drawImage(img, { x: 0, y: 0, width: W, height: H });
    return { d: n, rendu };
  };
  var photoNoirePourFiche = async (url) => {
    try {
      if (!url || typeof document === "undefined" || !lisibleParLaPage(url)) return null;
      const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const t = setTimeout(() => {
        try {
          ctl && ctl.abort();
        } catch (_) {
        }
      }, 5e3);
      const rep = await fetch(url, { mode: "cors", signal: ctl ? ctl.signal : void 0 }).finally(() => clearTimeout(t));
      if (!rep.ok) return null;
      const bmp = await globalThis.createImageBitmap(await rep.blob());
      const k = Math.min(1, 480 / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff";
      x.fillRect(0, 0, w, h);
      x.drawImage(bmp, 0, 0, w, h);
      const im = x.getImageData(0, 0, w, h);
      tramerNoir(im.data, w, h);
      x.putImageData(im, 0, 0);
      return await new Promise((ok) => c.toBlob((b) => b ? b.arrayBuffer().then((a) => ok(new Uint8Array(a)), () => ok(null)) : ok(null), "image/png"));
    } catch (_) {
      return null;
    }
  };
  var emplacementDuNumero = (num) => {
    try {
      if (!num) return "";
      const p0 = load("vrm_room_plan", null);
      const plan = p0 ? normalizePlan(p0) : null;
      const place = plan ? ouEstNumero(plan, num) : null;
      return place ? [place.roomName, place.itemName, place.nom].filter(Boolean).join(" · ") : "";
    } catch (_) {
      return "";
    }
  };
  var extrasImpression = (numero, title, extra = {}) => {
    let f = null;
    try {
      const k = cleNum(numero || "");
      f = k ? ficheUniqueDuNumero(load("vinted_annonce_numeros", {}) || {}, k) : null;
    } catch (_) {
      f = null;
    }
    const tl = [extra.taille, f && f.size, extractSize(title || "")].find((x) => typeof x === "string" && x.trim() || typeof x === "number");
    const url = extra.photo || f && f.photo || null;
    return { taille: tl != null ? String(tl) : "", photo: url ? () => photoNoirePourFiche(url) : null, emplacement: extra.emplacement != null ? extra.emplacement : emplacementDuNumero(numero) };
  };
  var bilanThermique = (details) => {
    const d = details || [];
    return {
      codesFins: d.filter((x) => x.fins > 0).length,
      moduleMin: d.reduce((m, x) => x.moduleMm != null && (m == null || x.moduleMm < m) ? x.moduleMm : m, null),
      codesPerdus: d.filter((x) => x.retrouves != null && x.retrouves < x.codes).length,
      sansTampon: d.filter((x) => x.mode === "aucun").length,
      fichesPrep: d.filter((x) => x.mode === "fiche").length
    };
  };
  var poserEtiquettesThermiques = async (PL, out, page, z, numero, bold, titre = "", choisir = null, imp = null) => {
    const reg = imp && imp.reg || reglageImpressionChoisi(), papier = papierThermique(reg);
    const n = numero != null ? String(numero).trim() : "";
    const modes = [], details = [];
    const rects = (z.etiquettes && z.etiquettes.length ? z.etiquettes : [z]).map((r) => ({ ...r, sens: r.sens != null ? r.sens : z.sens }));
    let textes = [];
    try {
      textes = textesDePage(PL, page);
    } catch (_) {
      textes = [];
    }
    const etiquettes = [];
    for (const r of rects) {
      if (r.analysee) {
        etiquettes.push(r);
        continue;
      }
      let a = null;
      try {
        a = await analyserZone(PL, page, r, { decouper: rects.length === 1 && Math.max(r.w, r.h) >= 160 * MM_PT });
      } catch (_) {
        a = null;
      }
      if (!a) {
        etiquettes.push({ x: r.x, y: r.y, w: r.w, h: r.h, sens: r.sens, codes: null });
        continue;
      }
      for (const e of a.etiquettes) etiquettes.push({ ...e, sens: a.coupe ? avecSens({ ok: true, ...e }, textes).sens : r.sens });
    }
    let k = 0;
    const poses = [];
    const ts = imp && imp.ts || resoudreTampon(reglageTamponsChoisi(), { famille: imp && imp.famille || "autre", thermique: true });
    for (const e of etiquettes) {
      const contenu = imp && imp.retour ? { numero: n, titre } : texteDuCartouche(ts.contenu, { numero: n, titre, taille: imp && imp.taille, sansNum: sansNumTampon(imp && imp.site, titre), sku: imp && imp.etiq });
      const bande = papier.continu && (contenu.numero || contenu.titre || imp && imp.retour) ? BANDE_CONTINU_MM * MM_PT : 0;
      let { d, pl } = await composerEtiquette(PL, page, e, e.sens, papier, bande);
      let rendu = null, noir = false;
      if (reg.encre === "noir") {
        try {
          const nn = await noircirPage(PL, d, pl.W, pl.H, CONTRASTES[reg.contraste], reg.dpi);
          d = nn.d;
          rendu = nn.rendu;
          noir = true;
        } catch (_) {
          rendu = null;
        }
      }
      const codes = (e.codes || []).map((q) => ({ mm: q.modulePt != null ? moduleImprimeMm(q.modulePt, pl.s) : null, boite: versPapier(e, pl, q) }));
      let retrouves = null;
      if (codes.length) {
        try {
          rendu = rendu || await rendrePremierePage(d, TH_RENDU);
          const vus = zonesCodesTampon(rendu);
          retrouves = codes.filter((c) => vus.some((v) => recouvrementBoites(v, c.boite) >= 0.5)).length;
        } catch (_) {
          retrouves = null;
        }
      }
      const dansE = (o) => {
        const cx = (o.x + o.X) / 2, cy = (o.y + o.Y) / 2;
        return cx > e.x && cx < e.x + e.w && cy > e.y && cy < e.y + e.h;
      };
      const clip = (q) => {
        const x = Math.max(e.x, q.x), y = Math.max(e.y, q.y), X = Math.min(e.x + e.w, q.x + q.w), Y = Math.min(e.y + e.h, q.y + q.h);
        return X > x && Y > y ? { x, y, w: X - x, h: Y - y } : null;
      };
      const adresses = zonesAdresse(textes.filter(dansE)).map(clip).filter(Boolean).map((q) => versPapier(e, pl, q));
      const bloques = [...codes.map((c) => ({ ...elargir(c.boite, MENTION.codes), quoi: "code" })), ...adresses.map((a) => ({ ...a, quoi: "adresse" }))];
      const boiteAff = { x: pl.boite.x, y: pl.H - pl.boite.y - pl.boite.h, w: pl.boite.w, h: pl.boite.h };
      const td = tamponDePage({ ...imp || {}, ts }, d.getPages()[0], true);
      const choix = imp && imp.places && imp.places.n !== void 0 ? td.libreN : choisir ? await choisir(d, { isole: true, k }) : td.libreN;
      const fiche = { actif: reg.fiche, W: pl.W, H: papier.continu ? Math.max(pl.W * 1.45, 60 * MM_PT) : pl.H, titre, taille: imp && imp.taille, photo: imp && imp.photo, emplacement: imp && imp.emplacement };
      const sensPose = pl.angle === 90 ? 270 : pl.angle === -90 ? 90 : 0;
      const textesV = rendu && rendu.textes && rendu.textes.length ? rendu.textes : null;
      const t = await tamponnerBordereau(PL, d, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique: true, choix, bloques, fiche, th: { boite: boiteAff, bloques, adresses, marge: papier.marge * MM_PT, sens: sensPose, textes: textesV }, tampon: td.tampon, retour: !!(imp && imp.retour) });
      modes.push(t.mode);
      const mms = codes.map((c) => c.mm).filter((x) => x != null);
      details.push({
        mode: t.mode,
        raison: t.raison || "",
        echelle: pl.s,
        tourne: pl.tourne,
        noir,
        W: pl.W,
        H: pl.H,
        codes: codes.length,
        retrouves,
        moduleMm: mms.length ? Math.min(...mms) : null,
        fins: codes.filter((c) => !codeAssezGros(c.mm, reg.dpi)).length,
        dpi: dpiRendu(reg.dpi),
        rendu: noir && rendu ? { w: rendu.w, h: rendu.h } : null,
        mention: !!t.mention,
        place: t.place || null,
        boite: boiteAff,
        bloques
      });
      poses.push({ page: out.getPageCount(), cle: td.cle, W: pl.W, H: pl.H, mode: t.mode, place: t.place || null, mentionBoite: t.mentionBoite, interdits: t.interdits, interditsMention: t.interditsMention, codes: t.codes, repousse: !!t.repousse, libre: !!choix });
      (await out.copyPages(d, d.getPageIndices())).forEach((p) => out.addPage(p));
      k++;
    }
    return { k, modes, details, poses };
  };
  var tamponDePage = (imp, page, isole) => {
    const ts = imp.ts, cle2 = formeTampon(ts.famille, page, isole).cle, pf = placesDeForme(imp.tampons || reglageTamponsChoisi(), cle2);
    const pi = imp.places || {}, pl = { n: pi.n !== void 0 ? pi.n : pf.n, m: pi.m !== void 0 ? pi.m : pf.m };
    return {
      cle: cle2,
      libreN: choixTamponValide(pl.n) ? pl.n : null,
      tampon: { k: ts.k, place: ts.place, mention: true, kMention: 1, placeMention: "qr", libreMention: null }
    };
  };
  var geoPageA4 = (PL, page) => {
    const b = page.getCropBox(), r = rotationPage(page);
    const aff = (q) => {
      const a = versAffiche(b, r, q.x, q.y), c = versAffiche(b, r, q.x + q.w, q.y + q.h);
      return { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), w: Math.abs(c.x - a.x), h: Math.abs(c.y - a.y) };
    };
    let adresses = [], cadre = null;
    try {
      adresses = zonesAdresse(textesDePage(PL, page)).map(aff);
    } catch (_) {
      adresses = [];
    }
    try {
      const z = zoneEtiquette(PL, page);
      if (z && z.ok && z.via !== "page") cadre = aff(z);
    } catch (_) {
      cadre = null;
    }
    if (cadre) adresses = adresses.filter((a) => a.x < cadre.x + cadre.w && a.x + a.w > cadre.x && a.y < cadre.y + cadre.h && a.y + a.h > cadre.y);
    return { adresses, cadre };
  };
  var typeBordereau = (PL, doc) => {
    try {
      const page = doc.getPages()[0], ctx = doc.context, out = [];
      let res = null;
      try {
        res = ctx.lookup(page.node.get(PL.PDFName.of("Resources")));
      } catch (_) {
      }
      const fluxDe = (ref) => {
        try {
          const o = ctx.lookup(ref);
          if (!o) return "";
          if (o instanceof PL.PDFRawStream) return new TextDecoder("latin1").decode(PL.decodePDFRawStream(o).decode());
          if (o.asArray) return o.asArray().map((r) => fluxDe(r)).join("\n");
          return "";
        } catch (_) {
          return "";
        }
      };
      relevePage(PL, ctx, fluxDe(page.node.get(PL.PDFName.of("Contents"))), res, [1, 0, 0, 1, 0, 0], out, 0);
      const mots = out.filter((o) => o.s).map((o) => o.s).join(" ").toLowerCase();
      let createur = "";
      try {
        createur = String(doc.getCreator() || "") + " " + String(doc.getProducer() || "");
      } catch (_) {
      }
      const { width: W, height: H } = page.getSize();
      const sens = W > H ? "paysage" : "portrait";
      const objetEtiquette = [...out.filter((o) => o.img), ...out.formes || []].some((o) => estTailleEtiquette(o.X - o.x, o.Y - o.y));
      let t = "";
      if (/chronopost|shop2shop/.test(mots)) t = "chronopost";
      else if (/colissimo/.test(mots)) t = "colissimo";
      else if (/vinted\s*go/.test(mots)) t = "vintedgo";
      else if (/relais\s*colis/.test(mots)) t = "relaiscolis";
      else if (/\bups\b/.test(mots)) t = "ups";
      else if (/\bdpd\b/.test(mots)) t = "dpd";
      else if (/hermes|an\s*post|\bgls\b/.test(mots)) t = "international";
      else if (/mondial\s*relay|inpost/.test(mots) || /mondialrelay/i.test(createur)) t = "mondialrelay";
      else if (objetEtiquette) t = "international";
      return { type: t || "autre", cle: `${t || "autre"}·${sens}`, sens, W, H };
    } catch (_) {
      return { type: "autre", cle: "autre·?", sens: "?", W: 0, H: 0 };
    }
  };
  var A4_POSE = { mx: 12 * MM_PT, my: 12 * MM_PT, coupe: 4 * MM_PT };
  var estPageEtiquette = (page) => {
    const { w, h } = tailleAffichee(page), a = Math.min(w, h) / MM_PT, b = Math.max(w, h) / MM_PT;
    return a >= 60 && a <= 130 && b <= 185;
  };
  var poserEtiquetteSurA4 = async (PL, dest, page) => {
    const b = page.getCropBox(), r = rotationPage(page), { w, h } = tailleAffichee(page);
    const emb = await dest.embedPage(page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height });
    const neuve = dest.addPage([A4_PT.w, A4_PT.h]);
    const x0 = A4_POSE.mx, y0 = A4_PT.h - A4_POSE.my - h;
    const pose = r === 90 ? { x: x0, y: y0 + b.width, a: -90 } : r === 180 ? { x: x0 + b.width, y: y0 + b.height, a: 180 } : r === 270 ? { x: x0 + b.height, y: y0, a: 90 } : { x: x0, y: y0, a: 0 };
    neuve.drawPage(emb, { x: pose.x, y: pose.y, rotate: PL.degrees(pose.a) });
    const c = A4_POSE.coupe, gris = PL.rgb(0.45, 0.45, 0.45);
    neuve.drawRectangle({ x: x0 - c, y: y0 - c, width: w + 2 * c, height: h + 2 * c, borderColor: gris, borderWidth: 0.6, borderDashArray: [4, 3] });
    try {
      const z = dest.__vrmZapf || (dest.__vrmZapf = await dest.embedFont(PL.StandardFonts.ZapfDingbats));
      neuve.drawText("✂", { x: x0 + 6, y: y0 + h + c - 3.2, size: 9, font: z, color: gris });
    } catch (_) {
    }
    return { x: A4_POSE.mx, y: A4_POSE.my, w, h };
  };
  var imprimanteChoisie = () => imprMode(load("vrm_imprimante", "normale"));
  var sansNumTampon = (site, titre = "") => etiquetteSansNum(titre, { avec: (t) => tr("tampons.apx.titreNumQ", { titre: t }), seul: tr("tampons.apx.numQ") });
  var numeroEcritMoi = () => {
    try {
      return lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null)).actif === true;
    } catch (_) {
      return false;
    }
  };
  var poserBordereau = async (PL, out, src, { numero: numeroVrm, title, pos, thermique, choisir = null, impression = null }) => {
    const { StandardFonts } = PL;
    const planT = (reglePlanCourante() || {}).plan, offreLue = offreLuePourTampon(planT, abonnementPublie());
    const nt = numeroDuTampon({
      plan: planT,
      offreLue,
      numero: numeroVrm,
      moi: numeroEcritMoi(),
      // (23 déc., essentiel-leger) SON numéro : SA règle (`motif`, ses sources cochées), le titre ET la description — la lecture
      // rangée par l'extension pour CETTE annonce (item_id, jamais le titre), sinon le texte passé. Deux sources contraires ⇒ rien.
      numeroEcrit: (() => {
        try {
          const rg = lireReglageNumeroEcrit(load(CLE_NUMERO_ECRIT, null));
          const imp0 = impression || {};
          const l = lireNumeroEcrit2({ titre: title || "", descriptionLue: lectureNumeroDe(imp0.itemId), description: typeof imp0.description === "string" ? imp0.description : void 0, ou: rg.ou, motif: rg.motif });
          return l.etat === "lu" ? l.cle : "";
        } catch (_) {
          return "";
        }
      })()
    });
    const numero = nt.numero;
    const reg = impression && impression.reg || reglageImpressionChoisi(), imp = { ...impression || {}, reg };
    const first = src.getPages()[0];
    imp.tampons = impression && impression.tampons || reglageTamponsChoisi();
    if (!imp.famille) {
      let ty = "autre";
      try {
        ty = typeBordereau(PL, src).type;
      } catch (_) {
      }
      imp.famille = familleDe({ retour: !!imp.retour, site: imp.site, type: ty });
    }
    imp.ts = resoudreTampon(imp.tampons, { famille: imp.famille, thermique: !!thermique });
    {
      const c = imp.tampon ? contenuDuMode(imp.tampon) : null;
      if (c) imp.ts = { ...imp.ts, contenu: c };
    }
    if (imp.retour) imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, num: true, titre: true } };
    if (nt.sansNumVrm && !numero && !imp.retour) imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, num: false, titre: true } };
    imp.etiq = imp.retour ? null : etiquetageDe(imp.tampons, imp.ts.contenu, { titre: title, description: imp.description, numeroVendeur: imp.numeroVendeur });
    if (!imp.retour) {
      const nv = numeroImprime({ choix: reglageNumeroVendeurChoisi().imprimer, numeroVrm: numero, numeroVendeur: imp.numeroVendeur, permis: etiquetagePermisIci() });
      const sesMots = !!(imp.etiq && imp.ts.contenu.sku && /^mots_/.test(String(imp.tampons && imp.tampons.etiquetage && imp.tampons.etiquetage.regle)));
      if (nv.quoi === "vendeur") {
        if (!sesMots) {
          imp.etiq = { etat: "lu", sku: nv.valeur, ou: "vendeur" };
          imp.ts = { ...imp.ts, contenu: { ...imp.ts.contenu, sku: true, num: false } };
          imp.numeroImprime = nv;
        }
      }
    }
    const etiquetage = imp.etiq ? { sku: imp.etiq.etat, texte: imp.etiq.sku || "", raison: imp.etiq.raison || "" } : null;
    const contenu = texteDuCartouche(imp.ts.contenu, { numero, titre: title, taille: imp.taille, sansNum: sansNumTampon(imp.site, title), sku: imp.etiq });
    const cartouche = imp.retour ? null : { numero: contenu.numero || "", titre: contenu.titre || "", grand: contenu.grand || "" };
    let z = thermique ? zoneEtiquette(PL, first) : { ok: false };
    if (thermique && (!z.ok || z.via !== "page" && z.part != null && z.part < 0.4 && !(z.etiquettes && z.etiquettes.length > 1))) {
      try {
        const { width: W, height: H } = first.getSize();
        const a = await analyserZone(PL, first, { x: 0, y: 0, w: W, h: H }, { decouper: true });
        if (a && a.coupe) {
          const tx = textesDePage(PL, first);
          z = { ok: true, x: 0, y: 0, w: W, h: H, via: "encre", etiquettes: a.etiquettes.map((e) => ({ ...e, sens: avecSens({ ok: true, ...e }, tx).sens })) };
        }
      } catch (_) {
      }
    }
    if (thermique && z.ok) {
      if (!out.__vrmGras) out.__vrmGras = await out.embedFont(StandardFonts.HelveticaBold);
      const { k: n, modes, details, poses } = await poserEtiquettesThermiques(PL, out, first, z, numero, out.__vrmGras, title, choisir, imp);
      const reste = src.getPageIndices().slice(1);
      if (reste.length) (await out.copyPages(src, reste)).forEach((p) => out.addPage(p));
      return { isole: true, etiquettes: n, raison: "", tampons: modes, details, poses, famille: imp.famille, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
    }
    if (!thermique && estPageEtiquette(first)) {
      const a4 = await PL.PDFDocument.create();
      const cadre = await poserEtiquetteSurA4(PL, a4, first);
      let adresses = [];
      try {
        adresses = geoPageA4(PL, first).adresses.map((q) => ({ ...q, x: q.x + cadre.x, y: q.y + cadre.y }));
      } catch (_) {
        adresses = [];
      }
      const page0 = a4.getPages()[0], td2 = tamponDePage(imp, page0, false);
      const choix2 = imp.places && imp.places.n !== void 0 ? td2.libreN : choisir ? await choisir(a4, { isole: false, k: 0 }) : td2.libreN;
      const t2 = await tamponnerBordereau(PL, a4, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique: false, choix: choix2, tampon: { ...td2.tampon, adresses, cadre, lisible: true, versCadre: true }, retour: !!imp.retour });
      const pose2 = { page: out.getPageCount(), cle: td2.cle, W: A4_PT.w, H: A4_PT.h, mode: t2.mode, place: t2.place || null, mentionBoite: t2.mentionBoite || null, interdits: t2.interdits || [], interditsMention: t2.interditsMention || t2.interdits || [], codes: t2.codes || [], repousse: !!t2.repousse, libre: !!choix2, etiquette: cadre, zone: t2.zone || "", format: "a4", surA4: true };
      (await out.copyPages(a4, a4.getPageIndices())).forEach((p) => out.addPage(p));
      for (const i of src.getPageIndices().slice(1)) {
        const p = src.getPages()[i];
        if (estPageEtiquette(p)) {
          const d = await PL.PDFDocument.create();
          await poserEtiquetteSurA4(PL, d, p);
          (await out.copyPages(d, [0])).forEach((q) => out.addPage(q));
        } else (await out.copyPages(src, [i])).forEach((q) => out.addPage(q));
      }
      return { isole: false, etiquettes: 0, raison: "", tampons: [t2.mode], details: [], poses: [pose2], famille: imp.famille, surA4: true, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
    }
    const td = tamponDePage(imp, first, false), geo = geoPageA4(PL, first);
    const choix = pos || (imp.places && imp.places.n !== void 0 ? td.libreN : choisir ? await choisir(src, { isole: false, k: 0 }) : td.libreN);
    const t = await tamponnerBordereau(PL, src, { numero: contenu.numero, titre: contenu.titre, grand: contenu.grand, thermique, choix, tampon: { ...td.tampon, adresses: geo.adresses, cadre: geo.cadre, lisible: !thermique, versCadre: !thermique && !!geo.cadre }, retour: !!imp.retour });
    const { w: Wa, h: Ha } = tailleAffichee(src.getPages()[0]);
    const pose = { page: out.getPageCount(), cle: td.cle, W: Wa, H: Ha, mode: t.mode, place: t.place || null, mentionBoite: t.mentionBoite || null, interdits: t.interdits || [], interditsMention: t.interditsMention || t.interdits || [], codes: t.codes || [], repousse: !!t.repousse, libre: !!choix, etiquette: t.etiquette || geo.cadre || null, zone: t.zone || "", format: thermique ? "thermique" : "a4" };
    (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
    return { isole: false, etiquettes: 0, raison: thermique ? z.raison || "mise en page inconnue" : "", tampons: [t.mode], details: [], poses: [pose], famille: imp.famille, etiquetage, cartouche, offrePasLue: !!nt.offrePasLue };
  };
  var TAMPON_ANNULE = "Impression annulée.";
  var estTamponAnnule = (e) => !!(e && (e.tamponAnnule || e.message === TAMPON_ANNULE));
  var _placeurTampon = null;
  var choisirTampon = ({ PL, src, numero, titre, apercu = true, deja = {}, thermique = false, site = "", retour = false }) => {
    let type = "autre";
    try {
      type = typeBordereau(PL, src).type;
    } catch (_) {
    }
    const famille = familleDe({ retour, site, type });
    return async (doc, info = {}) => {
      const forme = formeTampon(famille, doc.getPages()[0], !!info.isole);
      if (forme.cle in deja) return deja[forme.cle];
      let choix = positionTampon(forme.cle);
      const regT = reglageTamponsChoisi(), ts = resoudreTampon(regT, { famille, thermique }), ct = texteDuCartouche(ts.contenu, { numero, titre, sansNum: sansNumTampon(site, titre), sku: etiquetageDe(regT, ts.contenu, { titre }) });
      const n = String(ct.numero == null ? "" : ct.numero).trim(), t = String(ct.titre == null ? "" : ct.titre).trim();
      if ((n || t) && (apercu === "force" || apercu && !choix) && _placeurTampon) {
        libererOngletPdf();
        const r = await demanderPlacementTampon({ octets: await doc.save(), forme, numero: n, titre: t, choix });
        if (!r) throw Object.assign(Error(TAMPON_ANNULE), { tamponAnnule: true });
        if (r.toujours) memoriserPositionTampon(forme.cle, r.choix);
        choix = r.choix || null;
      }
      deja[forme.cle] = choix;
      return choix;
    };
  };
  var composerBordereaux = async (items, resolvePos, opts = {}) => {
    const PL = await Promise.resolve().then(() => __toESM(require_pdf_lib()));
    const { PDFDocument } = PL;
    const modeLot = imprMode(opts.imprimante || imprimanteChoisie());
    const planche = modeLot === "planche4";
    const thermique = modeLot === "thermique" || planche;
    const out = await PDFDocument.create();
    let count = 0, nInv = 0, isoles = 0, nEtiquettes = 0, fiches = 0, bandes = 0;
    const entiers = [];
    const details = [];
    const reussis = [], rates = [], plages = [];
    let offrePasLue = 0;
    const dejaLot = {};
    for (const [index, it] of items.entries()) {
      const debut = out.getPageCount();
      try {
        const src = await PDFDocument.load(it.pdfBuf);
        const { width, height } = src.getPages()[0].getSize();
        const pos = resolvePos ? resolvePos(width, height) : null;
        const impIt = extrasImpression(it.numero, it.title, { photo: it.photo || it.ligne && it.ligne.photo || null });
        if (it.retour) {
          impIt.retour = true;
          impIt.emplacement = "";
        } else if (it.tampon && TAMPONS.includes(it.tampon)) impIt.tampon = it.tampon;
        impIt.site = it.site || "";
        {
          const iid = it.itemId || it.item_id || it.ligne && (it.ligne.itemId || it.ligne.item_id);
          if (iid != null) impIt.itemId = String(iid);
        }
        if (typeof it.description === "string") impIt.description = it.description;
        if (typeof it.numeroVendeur === "string" && it.numeroVendeur) impIt.numeroVendeur = it.numeroVendeur;
        if (it.places) impIt.places = it.places;
        const r1 = await poserBordereau(PL, out, src, { numero: it.numero, title: it.title, pos, thermique, impression: impIt, choisir: it.retour ? null : it.tampon === "rien" ? null : choisirTampon({ PL, src, numero: it.numero, titre: it.title, apercu: opts.apercu === void 0 ? false : opts.apercu, deja: dejaLot, thermique, site: it.site || "" }) });
        for (const t of r1.tampons || []) {
          if (t === "fiche") fiches++;
          else if (t === "bande") bandes++;
        }
        details.push(...r1.details || []);
        if (r1.offrePasLue) offrePasLue++;
        if (r1.isole) {
          isoles++;
          nEtiquettes += r1.etiquettes;
        } else if (thermique) entiers.push({ titre: it.title || "", raison: r1.raison });
        count++;
        reussis.push(index);
        if (it.invBytes) {
          try {
            const isrc = await PDFDocument.load(it.invBytes);
            (await out.copyPages(isrc, isrc.getPageIndices())).forEach((p) => out.addPage(p));
            nInv++;
          } catch (_) {
          }
        }
        plages.push({ index, cle: it.cle != null ? String(it.cle) : String(index), debut, n: out.getPageCount() - debut, poses: r1.poses || [], famille: r1.famille || "", etiquetage: r1.etiquetage || null, cartouche: r1.cartouche || null, ...it.retour ? { retour: true } : {} });
        if (opts.etape) {
          try {
            opts.etape({ cle: it.cle != null ? String(it.cle) : String(index), ok: true, mode: (r1.tampons || [])[0] || "" });
          } catch (_) {
          }
        }
      } catch (e) {
        if (estTamponAnnule(e)) throw e;
        try {
          while (out.getPageCount() > debut) out.removePage(out.getPageCount() - 1);
        } catch (_) {
        }
        rates.push(index);
        if (opts.etape) {
          try {
            opts.etape({ cle: it.cle != null ? String(it.cle) : String(index), ok: false, raison: it.retour ? "retourIllisible" : "illisible" });
          } catch (_) {
          }
        }
      }
    }
    if (!count) throw new Error("Aucun bordereau exploitable.");
    let docFinal = out, infoPlanche = null, unitBytes = null;
    if (planche) {
      unitBytes = await out.save();
      const { imposerPlanche: imposerPlanche2 } = await Promise.resolve().then(() => (init_planche4(), planche4_exports));
      const { doc, plan } = await imposerPlanche2(PL, out);
      docFinal = doc;
      infoPlanche = { feuilles: doc.getPageCount(), etiquettes: plan.etiquettes, entieres: plan.entieres, echelle: Math.round(plan.echelle * 100) };
    }
    posePrefsImpression(PL, docFinal);
    const bytes = await docFinal.save();
    const filename = `bordereaux-${count}${nInv ? "-" + nInv + "factures" : ""}${planche ? "-4-par-page" : thermique ? "-thermique" : ""}-a-la-suite.pdf`;
    if (offrePasLue) {
      try {
        toast(tr("impr.offrePasLue"));
      } catch (_) {
      }
    }
    const base = { bytes, unitBytes: unitBytes || bytes, plages, filename, count, nInv, isoles, etiquettes: nEtiquettes, reussis, rates, fiches, bandes, mode: modeLot, offrePasLue };
    if (planche) return { ...base, thermique: false, planche: infoPlanche, entiers: [] };
    return { ...base, thermique, entiers, ...bilanThermique(details) };
  };
  function extractSize(text) {
    if (!text) return null;
    const t = String(text).toLowerCase().replace(",", ".");
    const grab = (m2) => m2 ? m2[1] + (/\.5/.test(m2[0]) ? ".5" : "") : null;
    let m = t.match(/(?:taille|pointure|t|eu|fr)\s*\.?\s*(3[4-9]|4[0-9]|5[0-2])(?:\.5)?/);
    if (m) return grab(m);
    m = t.match(/(?:^|[^0-9.])(3[4-9]|4[0-9]|5[0-2])(?:\.5)?(?:[^0-9]|$)/);
    return grab(m);
  }
  var FURN_TYPES = {
    metal: { label: "Étagère métal", emoji: "🗄️", w: 1.2, h: 0.5, rows: 5, cols: 2, color: "#AEAEB2", h3d: 1.25, build: "metal", cases: "pile" },
    bois: { label: "Étagère bois", emoji: "📚", w: 1.2, h: 0.45, rows: 4, cols: 2, color: "#b08a5f", h3d: 1.2, build: "metal", bois: true, cases: "pile" },
    bacs: { label: "Étagère à bacs", emoji: "🧺", w: 1.2, h: 0.45, rows: 4, cols: 3, color: "#AEAEB2", h3d: 1.25, build: "metal", bacs: true, cases: "pile" },
    cintres: { label: "Portant à cintres", emoji: "👕", w: 1.5, h: 0.5, rows: 1, cols: 8, color: "#8E8E93", h3d: 1.1, build: "portant", cases: "cintre" },
    table: { label: "Table", emoji: "🪵", w: 2, h: 1, rows: 1, cols: 3, color: "#8E8E93", h3d: 0.5, build: "table", cases: "pile" },
    pile: { label: "Boîtes au sol", emoji: "📦", w: 0.5, h: 0.5, rows: 5, cols: 1, cell: 0.5, start: 1, color: "#c9a24b", h3d: 0.34, build: "pile", pile: true },
    porte: { label: "Porte", emoji: "🚪", w: 1, h: 0.35, rows: 1, cols: 1, color: "#8E8E93", h3d: 1.4, build: "porte", deco: true, structure: true },
    fenetre: { label: "Fenêtre", emoji: "🪟", w: 1.6, h: 0.35, rows: 1, cols: 1, color: "#E5E5EA", h3d: 1, build: "fenetre", deco: true, structure: true },
    // ── ANCIENS TYPES (cachés de la palette, gardés pour les pièces existantes) ──
    commode: { label: "Commode", emoji: "🗄️", w: 2, h: 1, rows: 3, cols: 1, color: "#c8935f", h3d: 1, build: "commode", hidden: true },
    etagere: { label: "Étagère", emoji: "📚", w: 3, h: 1, rows: 4, cols: 3, color: "#8E8E93", h3d: 1.8, build: "etagere", hidden: true },
    casier: { label: "Casiers", emoji: "🔲", w: 2, h: 1, rows: 3, cols: 3, color: "#8E8E93", h3d: 1.6, build: "etagere", hidden: true },
    grille: { label: "Grille de boîtes", emoji: "🔳", w: 2, h: 0.5, rows: 3, cols: 4, cell: 0.5, color: "#c9a24b", h3d: 1.5, build: "grille", hidden: true },
    armoire: { label: "Armoire", emoji: "🚪", w: 2, h: 1, rows: 2, cols: 2, color: "#b08a5f", h3d: 1.9, build: "armoire", hidden: true },
    penderie: { label: "Penderie", emoji: "👕", w: 2, h: 1, rows: 1, cols: 4, color: "#8E8E93", h3d: 1.6, build: "penderie", hidden: true },
    portant: { label: "Portant", emoji: "👗", w: 2, h: 1, rows: 1, cols: 5, color: "#8E8E93", h3d: 1.6, build: "penderie", hidden: true },
    carton: { label: "Boîte à empiler", emoji: "📦", w: 0.5, h: 0.5, rows: 1, cols: 1, color: "#c9a24b", h3d: 0.34, build: "carton", box: true, hidden: true },
    boites: { label: "Boîtes", emoji: "📦", w: 1, h: 1, rows: 2, cols: 2, color: "#c9a24b", h3d: 0.5, build: "boites", hidden: true },
    bac: { label: "Bac", emoji: "🧺", w: 1, h: 1, rows: 1, cols: 2, color: "#5fb0a3", h3d: 0.5, build: "crate", hidden: true },
    malle: { label: "Malle", emoji: "🧳", w: 2, h: 1, rows: 1, cols: 2, color: "#6E6E73", h3d: 0.6, build: "malle", hidden: true },
    autre: { label: "Autre", emoji: "🪑", w: 1, h: 1, rows: 2, cols: 2, color: "#8E8E93", h3d: 1, build: "generic", hidden: true },
    // ── DÉCOR ────────────────────────────────────────────────────────────────
    // Julien : « je veux un vrai jeu vidéo, je veux pouvoir tout créer dedans ».
    // Ces objets ne rangent RIEN (`deco: true`) : ils ne portent pas de case, ne
    // reçoivent pas de numéro et ne comptent dans aucun inventaire. Ils servent à
    // ce que la pièce ressemble à sa pièce — c'est ça qui fait qu'on s'y repère.
    chaise: { label: "Chaise", emoji: "🪑", w: 0.6, h: 0.6, rows: 1, cols: 1, color: "#6E6E73", h3d: 0.95, build: "chaise", deco: true },
    bureau: { label: "Bureau", emoji: "🖥️", w: 1.6, h: 0.8, rows: 1, cols: 1, color: "#8E8E93", h3d: 0.76, build: "bureau", deco: true },
    canape: { label: "Canapé", emoji: "🛋️", w: 2.2, h: 1, rows: 1, cols: 1, color: "#6E6E73", h3d: 0.85, build: "canape", deco: true },
    lit: { label: "Lit", emoji: "🛏️", w: 2, h: 1.6, rows: 1, cols: 1, color: "#8E8E93", h3d: 0.6, build: "lit", deco: true },
    tapis: { label: "Tapis", emoji: "🟫", w: 2.4, h: 1.6, rows: 1, cols: 1, color: "#a8564f", h3d: 0.03, build: "tapis", deco: true },
    plante: { label: "Plante", emoji: "🪴", w: 0.6, h: 0.6, rows: 1, cols: 1, color: "#3f7d4f", h3d: 1.3, build: "plante", deco: true },
    lampe: { label: "Lampadaire", emoji: "💡", w: 0.5, h: 0.5, rows: 1, cols: 1, color: "#d8c48a", h3d: 1.7, build: "lampe", deco: true },
    miroir: { label: "Miroir", emoji: "🪞", w: 0.9, h: 0.3, rows: 1, cols: 1, color: "#D1D1D6", h3d: 1.6, build: "miroir", deco: true },
    cadre: { label: "Cadre", emoji: "🖼️", w: 0.8, h: 0.2, rows: 1, cols: 1, color: "#6E6E73", h3d: 0.6, build: "cadre", deco: true },
    poubelle: { label: "Poubelle", emoji: "🗑️", w: 0.5, h: 0.5, rows: 1, cols: 1, color: "#6E6E73", h3d: 0.7, build: "poubelle", deco: true },
    escabeau: { label: "Escabeau", emoji: "🪜", w: 0.7, h: 0.7, rows: 1, cols: 1, color: "#8E8E93", h3d: 1.2, build: "escabeau", deco: true },
    radiateur: { label: "Radiateur", emoji: "♨️", w: 1.2, h: 0.3, rows: 1, cols: 1, color: "#E5E5EA", h3d: 0.6, build: "radiateur", deco: true },
    velo: { label: "Vélo", emoji: "🚲", w: 1.7, h: 0.6, rows: 1, cols: 1, color: "#48484A", h3d: 1, build: "velo", deco: true },
    etabli: { label: "Établi", emoji: "🛠️", w: 1.8, h: 0.8, rows: 1, cols: 1, color: "#6E6E73", h3d: 0.9, build: "etabli", deco: true }
  };
  var ROOM_DEFAULT = { w: 10, h: 8, wallH: 3.4, wallColor: "#E5E5EA" };
  function normalizePlan(p) {
    const migre = (it) => it && it.type === "table" && !Object.keys(it.slots || {}).length && !(it.cols > 1) ? { ...it, rows: 1, cols: Math.max(1, Math.floor((Number(it.w) || 2) * 0.92 / 0.56)) } : it;
    const mk = (r) => ({ id: r.id || "r" + Math.random().toString(36).slice(2, 8), name: r.name || "Pièce", room: { ...ROOM_DEFAULT, ...r.room || {} }, items: Array.isArray(r.items) ? r.items.map(migre) : [] });
    if (p && Array.isArray(p.rooms) && p.rooms.length) {
      const rooms = p.rooms.map(mk);
      const active = p.active && rooms.some((r) => r.id === p.active) ? p.active : rooms[0].id;
      return p.numerotation != null ? { rooms, active, numerotation: p.numerotation } : { rooms, active };
    }
    const only = mk({ id: "r1", name: "Ma pièce", room: p && p.room || ROOM_DEFAULT, items: p && p.items || [] });
    return { rooms: [only], active: only.id };
  }
  var meubleACases = (it) => {
    const ft = FURN_TYPES[it && it.type];
    return !!ft && !ft.deco && !ft.pile && !ft.box;
  };
  var dimsMeuble = (it) => ({ nr: Math.max(1, it && it.rows || 1), nc: Math.max(1, it && it.cols || 1) });
  var numsCase = (a) => (Array.isArray(a) ? a : []).map((v) => String(v == null ? "" : v).trim()).filter(Boolean);
  var casesDe = (it, wallH) => {
    const ft = FURN_TYPES[it && it.type] || {};
    return { mode: modeCase(ft), cap: capaciteCase(ft, it, wallH || 3.4), capCase: (k) => capaciteCase(ft, it, wallH || 3.4, Number(String(k || "0_0").split("_")[0])) };
  };
  var graviteCases = (slots, nr, nc, mode, it, wallH) => {
    const out = {};
    if ((mode === "pile" || mode === "cintre") && it) {
      const ft = FURN_TYPES[it.type] || {};
      const pl = plateauxMeuble(it, ft);
      if (pl) return tasserPlateaux(slots, nr, nc, pl, (r) => capaciteCase(ft, it, wallH || 3.4, r));
    }
    if (mode === "pile" || mode === "cintre") {
      for (const k in slots || {}) {
        const a = numsCase(slots[k]);
        if (a.length) out[k] = a;
      }
      return out;
    }
    for (let c = 0; c < nc; c++) {
      const pleins = [];
      for (let r2 = 0; r2 < nr; r2++) {
        const a = numsCase((slots || {})[r2 + "_" + c]);
        if (a.length) pleins.push(a);
      }
      let r = nr - 1;
      for (let i = pleins.length - 1; i >= 0 && r >= 0; i--) {
        out[r + "_" + c] = pleins[i];
        r--;
      }
    }
    return out;
  };
  var nomCase = (nr, key, mode, it) => {
    const p = String(key).split("_");
    const r = +p[0], c = +p[1];
    const rang = nr - r;
    const ft = FURN_TYPES[it && it.type] || {};
    if (mode === "cintre") return nr > 1 ? `${r === 0 ? "barre du haut" : rang === 1 ? "barre du bas" : r + 1 + "ᵉ barre depuis le haut"} · cintre ${c + 1}` : `cintre ${c + 1}`;
    if (mode === "pile" && ft.build === "table") return r === 0 ? `plateau · place ${c + 1}` : `sous la table, ${rang === 1 ? "au sol" : (rang === 2 ? "1ᵉʳ" : rang - 1 + "ᵉ") + " plateau depuis le bas"} · place ${c + 1}`;
    if (mode === "pile") return `${rang === 1 ? "1ᵉʳ" : rang + "ᵉ"} plateau depuis le bas · case ${c + 1}`;
    return `colonne ${c + 1} · ${rang === 1 ? "1ʳᵉ" : rang + "ᵉ"} depuis le bas`;
  };
  var ouEstNumero = (plan, num) => {
    const t = cleNum(num);
    if (!t) return null;
    for (const rm of plan && plan.rooms || []) for (const it of rm.items || []) {
      if (meubleACases(it)) {
        const { nr, nc } = dimsMeuble(it);
        const { mode } = casesDe(it);
        const vue = graviteCases(it.slots, nr, nc, mode, it, rm.room && rm.room.wallH);
        for (const k in vue) if (vue[k].some((v) => cleNum(v) === t)) return { roomId: rm.id, roomName: rm.name, itemId: it.id, itemName: it.name, key: k, nom: nomCase(nr, k, mode, it) };
      }
      if (Array.isArray(it.nums) && it.nums.some((v) => cleNum(v) === t)) return { roomId: rm.id, roomName: rm.name, itemId: it.id, itemName: it.name, key: null, nom: "dans la pile", pileIdx: it.nums.findIndex((v) => cleNum(v) === t) };
      if (it.num != null && cleNum(it.num) === t) return { roomId: rm.id, roomName: rm.name, itemId: it.id, itemName: it.name, key: null, nom: "boîte seule" };
    }
    return null;
  };
  var __octets = (b64) => {
    const bin = atob(String(b64 || ""));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  };
  async function imprimerPourExtension(moteur, pdfs) {
    const M = moteur || {};
    poserContexte({ donnees: M.donnees || {} });
    poserAbonnement(M.abonnement || void 0);
    poserLangue(M.langue || "fr");
    if (lectureSeuleActive()) return { ok: false, code: "abonnement", illisibles: [] };
    oublierLecturesNumero();
    const parTx = new Map((M.items || []).map((it) => [String(it.tx), it]));
    let sku = false;
    try {
      sku = !!skuVeutDescription(reglageTamponsChoisi());
    } catch (_) {
      sku = false;
    }
    const items = [], illisibles = [];
    for (const p of pdfs || []) {
      const it = parTx.get(String(p && p.tx)) || {};
      let pdfBuf = null;
      try {
        pdfBuf = __octets(p.b64);
      } catch (_) {
        pdfBuf = null;
      }
      if (!pdfBuf) {
        illisibles.push(String(p && p.tx));
        continue;
      }
      if (it.lecture && it.itemId) noterLectureNumero(it.itemId, it.lecture);
      let nv = "";
      try {
        nv = !it.retour && it.itemId ? numeroVendeurDe("vinted", it.itemId) : "";
      } catch (_) {
        nv = "";
      }
      items.push({
        numero: it.numero || "",
        title: it.title || "",
        ...nv ? { numeroVendeur: nv } : {},
        ...sku && typeof it.description === "string" ? { description: it.description } : {},
        pdfBuf,
        cle: String(p.tx),
        site: it.site || "vinted",
        ...it.itemId ? { itemId: String(it.itemId) } : {},
        retour: !!it.retour
      });
    }
    if (!items.length) return { ok: false, code: "illisibles", illisibles };
    let r;
    try {
      r = await composerBordereaux(items, () => null, { apercu: false });
    } catch (e) {
      return { ok: false, code: "illisibles", illisibles: [...illisibles, ...items.map((x) => x.cle)], erreur: String(e && e.message || e).slice(0, 200) };
    }
    const pages = r.planche ? r.planche.feuilles : (r.plages || []).reduce((n, x) => n + (Number(x.n) || 0), 0);
    return {
      ok: true,
      octets: r.bytes,
      nom: r.filename,
      pages,
      mode: r.mode,
      inclus: (r.reussis || []).map((i) => ({ tx: items[i].cle, pages: (r.plages || []).find((x) => x.index === i)?.n || 0 })),
      illisibles: [...illisibles, ...(r.rates || []).map((i) => items[i].cle)],
      offrePasLue: r.offrePasLue || 0,
      fiches: r.fiches || 0,
      dits: ditsDuContexte()
    };
  }
  return __toCommonJS(moteur_bordereaux_app_exports);
})();

;(() => { try { if (typeof __vrmBordereauxAppLib === 'object' && __vrmBordereauxAppLib) { globalThis.__vrmBordereauxApp = __vrmBordereauxAppLib; globalThis.__vrmBordereauxAppV = 1; } } catch (_) {} })();
