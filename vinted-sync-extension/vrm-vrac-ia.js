// vrm-vrac-ia.js — RECOPIÉ par scripts/recopier-vrac-extension.cjs depuis l'app (src/) : jamais à la main.
(() => {
var __VRM_VRAC_IA = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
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
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/iaEnLigne.js
  async function appeler(corps, { fetcher, entetes }) {
    const f = fetcher || (typeof fetch === "function" ? fetch : null);
    if (!f) return { ok: false, raison: "pas-su" };
    try {
      const r = await f(ROUTE_EN_LIGNE, { method: "POST", cache: "no-store", headers: { ...typeof entetes === "function" ? entetes() : entetes || {}, "Content-Type": "application/json" }, body: JSON.stringify(corps) });
      const j = r ? await r.json().catch(() => null) : null;
      if (j && typeof j === "object") return j;
      return { ok: false, raison: "pas-su" };
    } catch (_) {
      return { ok: false, raison: "pas-su" };
    }
  }
  async function etatEnLigne({ fetcher, entetes } = {}) {
    const j = await appeler({ action: "etat" }, { fetcher, entetes });
    return j && j.ok === true ? j : null;
  }
  function nouvelleGeneration() {
    const a = new Uint8Array(12);
    try {
      (globalThis.crypto || {}).getRandomValues(a);
    } catch (_) {
      for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function versBase64(image, { cote = 768 } = {}) {
    if (typeof image === "string") return image.replace(/^data:image\/[a-z]+;base64,/i, "");
    if (typeof createImageBitmap !== "function" || typeof document === "undefined") return null;
    try {
      const bm = image && typeof image.width === "number" && typeof image.close === "function" ? image : await createImageBitmap(image);
      const k = Math.min(1, cote / Math.max(bm.width, bm.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bm.width * k);
      c.height = Math.round(bm.height * k);
      c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.82).replace(/^data:image\/jpeg;base64,/, "");
    } catch (_) {
      return null;
    }
  }
  async function aplatir(entree) {
    if (typeof entree === "string") return { texte: entree, images: [] };
    const l = Array.isArray(entree) ? entree : [];
    const textes = [], images = [];
    for (const m of l) for (const c of m && Array.isArray(m.content) ? m.content : []) {
      if (c && c.type === "text") textes.push(String(c.value || ""));
      else if (c && c.type === "image" && images.length < 6) {
        const b = await versBase64(c.value);
        if (b) images.push(b);
      }
    }
    return { texte: textes.join("\n"), images };
  }
  function identiteArticle({ numero = null, annonce = null, conversation = null, brouillon = null } = {}) {
    const n = court(numero, 20).toUpperCase().replace(/[\s\-_.]/g, "");
    if (n && /^[A-Z]{0,3}\d{1,7}$/.test(n)) return "num:" + n;
    const a = court(annonce, 20);
    if (/^\d{1,15}$/.test(a)) return "annonce:" + a;
    const c = court(conversation, 40).toLowerCase();
    if (RE_CONVERSATION.test(c)) return "conv:" + c;
    const b = court(brouillon, 40);
    if (/^[a-z0-9_-]{8,40}$/i.test(b)) return "brouillon:" + b;
    return "";
  }
  function apiEnLigne({ sorte = "annonce", article, contexte = null, memoire = null, fetcher, entetes, surRefus = null, generation: donnee = null, etatMode = "normal" } = {}) {
    const id = court(article, 120);
    const s5 = SORTES_EN_LIGNE.includes(sorte) ? sorte : "annonce";
    return {
      availability: async () => "available",
      async create() {
        const generation = donnee || nouvelleGeneration();
        return {
          vrmTemoin: true,
          // (27 déc.) notée au journal de l'IA par le SERVEUR (ia-journal.js) : le navigateur ne la redit pas
          async prompt(entree, { responseConstraint = null } = {}) {
            const { texte: texte2, images } = await aplatir(entree);
            const j = await appeler({ action: "demande", sorte: s5, article: id, generation, texte: texte2, images: s5 !== "reponse" ? images : [], schema: responseConstraint || null, contexte, memoire, ...s5 === "annonce" && etatMode !== "normal" ? { etatMode } : {} }, { fetcher, entetes });
            if (!j || j.ok !== true || typeof j.texte !== "string") {
              if (surRefus) {
                try {
                  surRefus(j);
                } catch (_) {
                }
              }
              throw new Error(j && j.raison || "pas-su");
            }
            return j.texte;
          },
          destroy() {
          }
        };
      }
    };
  }
  var ROUTE_EN_LIGNE, court, RE_CONVERSATION, SORTES_EN_LIGNE;
  var init_iaEnLigne = __esm({
    "src/iaEnLigne.js"() {
      ROUTE_EN_LIGNE = "/api/ai?mode=en-ligne";
      court = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
      RE_CONVERSATION = /^(?:\d{1,15}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
      SORTES_EN_LIGNE = Object.freeze(["annonce", "categorie", "prix", "reponse"]);
    }
  });

  // src/iaNavigateur.js
  var iaNavigateur_exports = {};
  __export(iaNavigateur_exports, {
    apiAvecRepli: () => apiAvecRepli,
    apiModele: () => apiModele,
    choisirMoteur: () => choisirMoteur,
    chromePermisIci: () => chromePermisIci,
    demanderJSON: () => demanderJSON,
    demanderJSONImage: () => demanderJSONImage,
    direTemoin: () => direTemoin,
    etatChromeCourt: () => etatChromeCourt,
    etatIaEnLigne: () => etatIaEnLigne,
    etatModele: () => etatModele,
    etatMoteurs: () => etatMoteurs,
    extraireJson: () => extraireJson,
    fermerSession: () => fermerSession,
    iaPermiseParOffre: () => iaPermiseParOffre,
    imageDisponible: () => imageDisponible,
    marquerSession: () => marquerSession,
    ouvrirSession: () => ouvrirSession,
    ouvrirSessionImage: () => ouvrirSessionImage,
    poserPorteIA: () => poserPorteIA,
    poserTemoinIA: () => poserTemoinIA
  });
  function poserPorteIA(f) {
    if (typeof f === "function") _porteIA = f;
  }
  function poserTemoinIA(f) {
    _temoin = typeof f === "function" ? f : null;
  }
  function marquerSession(s5, dit) {
    try {
      if (s5 && typeof s5 === "object") s5.vrmDit = dit;
    } catch (_) {
    }
    return s5;
  }
  function direTemoin(entree, sortie, plus = null) {
    try {
      if (_temoin && typeof sortie === "string" && sortie) _temoin({ donnees: texteEntree(entree), images: imagesEntree(entree), sortie, ...plus || {} });
    } catch (_) {
    }
  }
  function apiModele(w = typeof window !== "undefined" ? window : null, porte = iaPermiseParOffre) {
    try {
      if (!porte()) return null;
      if (!w) return null;
      if (w.LanguageModel && typeof w.LanguageModel.create === "function") return w.LanguageModel;
      const anc = w.ai && w.ai.languageModel;
      if (anc && typeof anc.create === "function") return anc;
    } catch (_) {
    }
    return null;
  }
  async function etatModele({ langue = "fr", w, n, porte } = {}) {
    if (!chromePermisIci(n)) return "absente";
    const api = porte ? apiModele(w, porte) : apiModele(w);
    if (!api) return "absente";
    try {
      if (typeof api.availability === "function") {
        let a = await api.availability(optionsLangue(langue));
        if (a === "unavailable" || a === "no") a = await api.availability();
        return ETATS[a] || "absente";
      }
      if (typeof api.capabilities === "function") {
        const c = await api.capabilities();
        return ETATS[c && c.available] || "absente";
      }
    } catch (_) {
    }
    return "absente";
  }
  async function ouvrirSession({ systeme = "", langue = "fr", surProgres = null, signal, w } = {}) {
    const api = apiModele(w);
    if (!api) return null;
    const monitor = (m) => {
      try {
        m.addEventListener("downloadprogress", (e) => {
          if (surProgres) surProgres(Math.max(0, Math.min(1, Number(e.loaded) || 0)));
        });
      } catch (_) {
      }
    };
    const base = { initialPrompts: systeme ? [{ role: "system", content: systeme }] : [], monitor, ...signal ? { signal } : {} };
    try {
      return await api.create({ ...base, ...optionsLangue(langue) });
    } catch (_) {
      try {
        return await api.create(base);
      } catch (_e) {
        return null;
      }
    }
  }
  function extraireJson(texte2) {
    const t = String(texte2 == null ? "" : texte2);
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a || b - a > 4e4) return null;
    try {
      const o = JSON.parse(t.slice(a, b + 1));
      return o && typeof o === "object" && !Array.isArray(o) ? o : null;
    } catch (_) {
      return null;
    }
  }
  async function demanderJSON(session, texte2, schema, { signal } = {}) {
    if (!session || typeof session.prompt !== "function") return { ok: false, raison: "panne" };
    let sortie;
    try {
      sortie = await session.prompt(String(texte2 || ""), { ...schema ? { responseConstraint: schema } : {}, ...signal ? { signal } : {} });
    } catch (_) {
      return { ok: false, raison: "panne" };
    }
    if (!session.vrmTemoin) direTemoin(texte2, sortie, session.vrmDit || null);
    const o = extraireJson(sortie);
    return o ? { ok: true, objet: o } : { ok: false, raison: "forme" };
  }
  function fermerSession(session) {
    try {
      if (session && typeof session.destroy === "function") session.destroy();
    } catch (_) {
    }
  }
  async function imageDisponible({ w, porte } = {}) {
    const api = porte ? apiModele(w, porte) : apiModele(w);
    if (!api || typeof api.availability !== "function") return false;
    try {
      const a = await api.availability({ expectedInputs: [{ type: "text" }, { type: "image" }] });
      return a === "available" || a === "downloadable" || a === "downloading";
    } catch (_) {
      return false;
    }
  }
  async function ouvrirSessionImage({ systeme = "", surProgres = null, w } = {}) {
    const api = apiModele(w);
    if (!api) return null;
    const monitor = (m) => {
      try {
        m.addEventListener("downloadprogress", (e) => {
          if (surProgres) surProgres(Math.max(0, Math.min(1, Number(e.loaded) || 0)));
        });
      } catch (_) {
      }
    };
    try {
      return await api.create({ initialPrompts: systeme ? [{ role: "system", content: systeme }] : [], monitor, expectedInputs: [{ type: "text" }, { type: "image" }] });
    } catch (_) {
      return null;
    }
  }
  async function demanderJSONImage(session, texte2, images, schema) {
    if (!session || typeof session.prompt !== "function") return { ok: false, raison: "panne" };
    const contenu = [{ type: "text", value: String(texte2 || "") }, ...(Array.isArray(images) ? images : []).slice(0, 3).map((b) => ({ type: "image", value: b }))];
    let sortie;
    try {
      sortie = await session.prompt([{ role: "user", content: contenu }], schema ? { responseConstraint: schema } : {});
    } catch (_) {
      return { ok: false, raison: "panne" };
    }
    if (!session.vrmTemoin) direTemoin([{ role: "user", content: contenu }], sortie, session.vrmDit || null);
    const o = extraireJson(sortie);
    return o ? { ok: true, objet: o } : { ok: false, raison: "forme" };
  }
  function etatIaEnLigne(etat, sorte = "annonce") {
    if (etat == null || typeof etat !== "object" || etat.ok !== true) return "pas-su";
    if (etat.actif !== true) return "pas-abonne";
    if (etat.branche !== true) return "pas-branchee";
    if (etat.illimite === true) return "credit";
    const c = sorte === "reponse" ? etat.reponses : etat.annonces;
    if (!c || !Number.isFinite(Number(c.total)) || !Number.isFinite(Number(c.utilise))) return "pas-su";
    return Number(c.utilise) < Number(c.total) ? "credit" : "epuise";
  }
  function choisirMoteur({ etatChrome = "absente", enLigne = null, sorte = "annonce" } = {}) {
    if (etatChromeCourt(etatChrome) === "pret") return "chrome";
    const e = enLigne === true ? "credit" : typeof enLigne === "string" ? enLigne : etatIaEnLigne(enLigne, sorte);
    if (e === "credit") return "en-ligne";
    return "regles";
  }
  function chromePermisIci(n = typeof navigator !== "undefined" ? navigator : null) {
    try {
      if (!n) return true;
      if (n.userAgentData && n.userAgentData.mobile === true) return false;
      const ua = String(n.userAgent || "");
      if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return false;
      if (/Macintosh/.test(ua) && Number(n.maxTouchPoints) > 1) return false;
      return true;
    } catch (_) {
      return true;
    }
  }
  async function etatMoteurs({ sorte = "annonce", langue = "fr", w, n, entetes, fetcher, lireEnLigne } = {}) {
    const lire = lireEnLigne || ((o) => etatEnLigne(o));
    const [brut, enLigneBrut] = await Promise.all([
      etatModele({ langue, w, n }).catch(() => "absente"),
      Promise.resolve().then(() => lire({ entetes, fetcher })).catch(() => null)
    ]);
    const chrome = etatChromeCourt(brut);
    const enLigne = etatIaEnLigne(enLigneBrut, sorte);
    return { chrome, enLigne, moteur: choisirMoteur({ etatChrome: chrome, enLigne, sorte }), etatEnLigne: enLigneBrut == null ? null : enLigneBrut };
  }
  function apiAvecRepli({ apiChrome = apiModele(), fabriqueEnLigne = null, enLignePermise = false, surRepli = null, temoin = null } = {}) {
    const repliOk = enLignePermise === true && typeof fabriqueEnLigne === "function";
    return {
      availability: async (o) => {
        try {
          if (apiChrome && typeof apiChrome.availability === "function") {
            const a = await apiChrome.availability(o);
            if (a === "available") return a;
          }
        } catch (_) {
        }
        return repliOk ? "available" : "unavailable";
      },
      async create(opts = {}) {
        let sc = null;
        try {
          sc = apiChrome ? await apiChrome.create(opts) : null;
        } catch (_) {
          sc = null;
        }
        let se = null, passe = !sc;
        const enLigne = async () => {
          if (!repliOk) return null;
          if (!se) {
            se = await fabriqueEnLigne().create(opts);
            if (surRepli) {
              try {
                surRepli();
              } catch (_) {
              }
            }
          }
          return se;
        };
        if (!sc && !repliOk) throw new Error("aucun-moteur");
        return {
          vrmTemoin: true,
          // cette session dit elle-même ce que Chrome a écrit (demanderJSON ne le redit pas)
          async prompt(entree, o = {}) {
            if (sc && !passe) {
              try {
                const s1 = await sc.prompt(entree, o);
                direTemoin(entree, s1, temoin);
                return s1;
              } catch (e) {
                if (!repliOk || estAbandon(e, o)) throw e;
                passe = true;
              }
            }
            if (estAbandon(null, o)) {
              const e = new Error("abandon");
              e.name = "AbortError";
              throw e;
            }
            const s22 = await enLigne();
            if (!s22) throw new Error("aucun-moteur");
            return s22.prompt(entree, o);
          },
          destroy() {
            try {
              if (sc && sc.destroy) sc.destroy();
            } catch (_) {
            }
            try {
              if (se && se.destroy) se.destroy();
            } catch (_) {
            }
          }
        };
      }
    };
  }
  var _porteIA, iaPermiseParOffre, _temoin, texteEntree, imagesEntree, LANGUES_MODELE, optionsLangue, ETATS, CHROME_DE, etatChromeCourt, estAbandon;
  var init_iaNavigateur = __esm({
    "src/iaNavigateur.js"() {
      init_iaEnLigne();
      _porteIA = () => false;
      iaPermiseParOffre = () => {
        try {
          return _porteIA() === true;
        } catch (_) {
          return false;
        }
      };
      _temoin = null;
      texteEntree = (e) => typeof e === "string" ? e : (Array.isArray(e) ? e : []).flatMap((m) => m && Array.isArray(m.content) ? m.content.filter((c) => c && c.type === "text").map((c) => c.value) : [m && m.content]).filter((x) => typeof x === "string").join("\n");
      imagesEntree = (e) => (Array.isArray(e) ? e : []).reduce((n, m) => n + (m && Array.isArray(m.content) ? m.content.filter((c) => c && c.type === "image").length : 0), 0);
      LANGUES_MODELE = ["en", "es", "ja", "fr", "de", "it"];
      optionsLangue = (langue) => {
        const l = LANGUES_MODELE.includes(langue) ? langue : "en";
        return { expectedInputs: [{ type: "text", languages: [l] }], expectedOutputs: [{ type: "text", languages: [l] }] };
      };
      ETATS = { available: "disponible", readily: "disponible", downloadable: "telechargeable", "after-download": "telechargeable", downloading: "telechargement" };
      CHROME_DE = { disponible: "pret", telechargeable: "telechargeable", telechargement: "telechargement", absente: "absent" };
      etatChromeCourt = (etat) => CHROME_DE[etat] || (["pret", "absent"].includes(etat) ? etat : "absent");
      estAbandon = (e, o) => !!(o && o.signal && o.signal.aborted || e && (e.name === "AbortError" || e.name === "TimeoutError"));
    }
  });

  // r:i18n-reduit
  var D, tr;
  var init_i18n_reduit = __esm({
    "r:i18n-reduit"() {
      D = { "av.etat.retourneLe": "Renvoyé à l’expéditeur · {date}", "ap.verif.titre": "À vérifier avant la date limite", "ap.verif.avant": "À valider avant le {date}", "ap.verif.pied": "Livré : Vinted laisse 48 h pour signaler un problème, puis valide seul.", "ap.verif.signaler": "Signaler un problème", "ap.verif.ouvrir": "Ouvrir sur Vinted", "ap.just.titre": "Justificatifs d’achat du mois", "ap.just.sous": "Un PDF : un reçu par achat, ce qui manque nommé.", "ap.just.bouton": "PDF des justificatifs", "ap.just.couverture": "{n} reçus sur {m} achats du mois", "ap.just.manque": "Sans reçu : {x}", "ap.just.aucun": "Aucun achat ce mois-là.", "ap.just.lecture": "Lecture des achats…", "ap.just.pasLu": "Achats ou reçus pas lus : réessaie dans un instant.", "av.auMoins": "au moins {montant}", "av.trier": "Trier les achats", "av.p.retirer": "À retirer", "av.p.route": "En route", "av.p.relier": "À relier", "av.etat.avant": "retirer avant le {date}", "av.etat.auPoint": "au point relais", "av.etat.aConfirmer": "arrivée à confirmer", "av.etat.route": "en route", "av.etat.relier": "à relier à une vente", "av.etat.arrive": "arrivé", "av.etat.annule": "annulé", "av.etat.renvoyer": "en retour", "av.etat.paye": "payé", "av.etat.expedie": "expédié", "av.etat.aPayer": "à payer", "av.code": "code {code}", "av.sansTitre": "Sans titre", "av.voirCode": "Voir le code de retrait", "av.codeRetrait": "Code de retrait", "av.codePasLu": "Code pas encore lu", "av.pointRelais": "Point relais", "av.pointPasConnu": "Ni Vinted ni le transporteur n’ont encore donné le point de ce colis : il s’affiche dès qu’il est lu, jamais deviné.", "av.pointPasConnuCourt": "Pas encore connu", "av.rienIci": "Rien ici pour l’instant.", "av.aucunAchat": "Aucun achat pour l’instant.", "av.voirPlus": "Voir {n} de plus", "av.tableau": "Tableau détaillé", "av.vitrine": "Revenir aux photos", "av.vue.libelle": "Affichage des achats", "av.vue.photos": "Photos", "av.vue.liste": "Liste", "av.chercher": "Chercher un achat, un N°, un code", "av.chercherCourt": "Chercher", "av.avantLe": "avant le {date}", "av.trierPar": "Trier par", "av.tri.recent": "Priorité", "av.tri.achat": "Date d’achat", "av.tri.finalise": "Finalisés récents", "av.tri.arrive": "Arrivés récemment", "av.tri.ancien": "Plus anciens", "av.tri.prixHaut": "Plus chers", "av.tri.prixBas": "Moins chers", "av.titre.taille": "taille {t}", "av.titre.tailleCourt": "T{t}", "av.d.ouverture": "{quoi}.", "av.d.ouvertureCouleur": "{quoi}, coloris {c}.", "av.d.et": " et ", "av.d.taille": "Taille : {t}.", "av.d.etat": "État : {e}.", "av.d.defauts": "Défauts visibles : {d}, voir photos.", "av.d.matiere": "Matière : {m}.", "av.d.mesures": "Mesures : {m}.", "av.d.envoi": "Emballage soigné pour l’envoi.", "av.d.question": "Une question ? Écris-moi.", "av.pourquoi": "VRM remplit ta fiche pour toi. Chaque valeur vient des listes de Vinted, rien de ce que tu as tapé n’est remplacé, et le prix reste le tien.", "av.pourquoiSans": "L’IA marche sur Chrome pour ordinateur. Ici, VRM remplit par règles, avec les listes de Vinted.", "av.prix.vu": "Vu sur VRM : {min} à {max} €", "av.prix.tien": "Le prix reste le tien.", "av.marque.aConfirmer": "Marque à confirmer : {m} ?", "av.marque.oui": "Oui, c’est {m}", "ap.auMoins": "au moins", "ap.comment": "Comment c’est calculé", "ap.lecture": "Lecture…", "ap.moins": "Moins", "ap.arreter": "Arrêter", "ap.fermer": "Fermer", "ap.ret.aucun": "Aucun retour ni litige prouvé sur ces ventes", "ap.ret.titre": "Retours et litiges par modèle", "ap.ret.taux": "Retours {r} · Litiges {l}", "ap.off.titre": "Offres acceptées et payées", "ap.off.aucune": "Aucune offre reçue sur la période.", "ap.off.pasLues": "Tes conversations ne sont pas encore lues.", "ap.off.recues": "reçues", "ap.off.acceptees": "acceptées ({n})", "ap.off.payees": "payées ({n})", "ap.off.ligne": "{r} reçues · {a} acceptées · {p} payées", "ap.off.payeesCourt": "{p} payées", "ap.off.comment": "Acceptées sur reçues, par la date de l’offre. Payée : la transaction de la conversation est une vente prouvée. Une offre acceptée depuis moins de 48 h n’est pas encore jugée ; une conversation sans transaction ne compte ni pour ni contre.", "ap.pv.titre": "Le prix à afficher", "ap.pv.couv": "Ce que tu veux toucher, frais du site compris.", "ap.pv.jeVeux": "Je veux toucher", "ap.pv.illisible": "Tape un montant, par exemple 80 ou 80,50.", "ap.pv.r.pasLu": "Ventes pas encore récupérées", "ap.pv.r.fraisPasLus": "Frais eBay inconnus", "ap.pv.r.commissionPasLue": "Commission Vestiaire inconnue", "ap.pv.exact": "Aucune commission au vendeur", "ap.pv.exactEbay": "Aucune commission", "ap.pv.auCentime": "{p} au centime", "ap.pv.comment": "C’est ton prix, pas un conseil : VRM inverse les frais que tu paies déjà. Vinted et Leboncoin ne prennent rien au vendeur. eBay et Vestiaire : la part des frais lus sur tes propres ventes. Le prix est arrondi à l’euro au-dessus ; à côté, ce que tu touches à ce prix. Les boosts et options ne sont pas comptés.", "ap.ec.titre": "Prix d’un site à l’autre", "ap.ec.porte": "La même paire, à un prix différent selon le site.", "ap.ec.porte.art": "Le même article, à un prix différent selon le site.", "ap.ec.verifier": "Vérifier mes prix", "ap.ec.voulu": "Selon ton réglage de prix par site", "ap.ec.ecart": "{e} d’écart", "ap.ec.changer": "Changer le prix", "ap.ec.aucun": "Même prix partout.", "ap.ec.manques": "Inconnu : {x}", "ap.ec.comment": "Une paire = un N° : la fiche Vinted, le SKU VRM eBay, le lien posé ou la référence Leboncoin, le N° Vestiaire. Jamais le titre. Un écart prévu par ton réglage « Publier partout » est rangé à part. Rien n’est changé : « Changer le prix » ouvre la feuille habituelle.", "ap.ec.comment.art": "Un article = un N° : la fiche Vinted, le SKU VRM eBay, le lien posé ou la référence Leboncoin, le N° Vestiaire. Jamais le titre. Un écart prévu par ton réglage « Publier partout » est rangé à part. Rien n’est changé : « Changer le prix » ouvre la feuille habituelle.", "ap.rev.titre": "Révision du mois", "ap.rev.ouvreVentes": "VRM calcule, ça arrive ici.", "ap.rev.mois": "Mois", "ap.rev.achat": "prix d’achat", "ap.rev.versement": "dates de réception", "ap.rev.relier": "pas reliées", "ap.rev.m.achat": "prix d’achat", "ap.rev.m.versement": "date de réception inconnue", "ap.rev.m.relier": "pas reliée", "ap.rev.plus": "+ {n}", "ap.rev.comment": "Les ventes finalisées du mois, par leur date de vente. Prix d’achat : pas saisi. Date de réception : pas lue, la vente n’est dans aucun mois déclaré. Pas reliée : aucun N°, donc aucun prix d’achat possible. Chaque ligne ouvre la saisie habituelle.", "ap.lc.titre": "Lien pour ton comptable", "ap.lc.couv": "Lecture seule : la compta, sans nom d’acheteur.", "ap.lc.passu": "Le lien n’a pas pu être lu. Réessaie plus tard.", "ap.lc.duree": "Durée du lien", "ap.lc.creer": "Créer le lien", "ap.lc.expire": "Valable jusqu’au {date}", "ap.lc.periodes": "Périodes : {x}", "ap.lc.copier": "Copier le lien", "ap.lc.copie": "Copié", "ap.lc.mettreAJour": "Mettre à jour {p}", "ap.lc.ajouter": "Ajouter {p}", "ap.lc.couper": "Couper le lien", "ap.lc.accesPasLus": "Accès inconnus", "ap.lc.aucunAcces": "Pas encore ouvert.", "ap.lc.erreur": "Rien n’a changé. Réessaie dans un instant.", "ap.solde.combien": "Durée de la baisse", "ap.solde.toujours": "Pour toujours", "ap.solde.jusqua": "Jusqu’au…", "ap.solde.fin": "Dernier jour du solde", "ap.solde.note": "Le {date}, « Aujourd’hui » te propose de remettre les prix d’origine.", "ap.solde.depuis": "Depuis le {date}", "ap.solde.remettre": "Remettre les prix", "ap.solde.titreFeuille": "Remettre les prix", "ap.solde.a.absente": "plus en ligne : rien à faire", "ap.solde.a.deja": "déjà à {o}", "ap.solde.a.change": "tu l’as mis à {p} : on n’y touche pas", "ap.solde.a.passu": "annonces pas lues : rien ne part", "ap.solde.e.fait": "relu à {p}", "ap.solde.e.ecart": "le site montre {p}", "ap.solde.e.incertain": "pas relu", "ap.solde.e.refus": "pas remis", "ap.solde.garder": "Garder les prix soldés", "ap.solde.enCours": "Une annonce à la fois…", "ap.solde.comment": "Le prix d’origine est celui que l’extension a lu juste avant la baisse. VRM ne remet jamais un prix seul : rien ne part avant ton clic. Une annonce dont tu as changé le prix pendant le solde n’est pas touchée. Une annonce à la fois, dans les 45 actions par heure, puis le prix est relu.", "ap.vc.titre": "Comptabilité", "ap.vc.lienMort": "Ce lien n’est plus valable. Demande-en un nouveau.", "ap.vc.panne": "La comptabilité n’a pas pu être lue. Réessaie dans un instant.", "ap.vc.rien": "Aucune période n’a encore été partagée.", "ap.vc.sous": "Établi le {date} par VRM · lecture seule", "ap.vc.periodes": "Périodes", "ap.vc.caDeclare": "CA déclaré, au jour de l’argent reçu", "ap.vc.urssaf": "URSSAF {m} ({t} %)", "ap.vc.parMois": "Par mois", "ap.vc.mois": "Mois", "ap.vc.ventes": "Ventes", "ap.vc.ca": "CA déclaré", "ap.vc.declare": "Déclaré", "ap.vc.oui": "oui", "ap.vc.recettes": "Livre des recettes · {n}", "ap.vc.total": "Montant reçu : {m}", "ap.vc.dateVente": "Vente", "ap.vc.dateVersement": "Argent reçu le", "ap.vc.plateforme": "Plateforme", "ap.vc.reference": "Référence", "ap.vc.article": "Article", "ap.vc.montant": "Montant", "ap.vc.frais": "Frais lus", "ap.vc.aDater": "Ventes sans date de réception · {n}", "ap.vc.achats": "Registre des achats · {n}", "ap.vc.coutSaisi": "Coût d’achat saisi : {m}", "ap.vc.date": "Date", "ap.vc.saisi": "Coût saisi", "ap.vc.lu": "Montant lu", "ap.vc.pied": "Lien valable jusqu’au {date}. Aucun nom d’acheteur ni de vendeur n’y figure.", "ap.titre": "Avant de publier", "ap.achat.titre": "Relier à un achat", "ap.achat.aucun": "Aucun achat relié", "ap.achat.recu": "Acheté {prix} (reçu)", "ap.achat.saisi": "Acheté {prix}", "ap.achat.lot": "Lot : prix d’achat à saisir", "ap.achat.aSaisir": "Prix d’achat à saisir", "ap.achat.relie": "Achat relié", "ap.mini.titre": "Prix mini accepté", "ap.mini.vide": "Rien d’automatique", "ap.mini.ok": "OK", "ap.mini.fait": "Prix mini : {prix}", "ap.mini.efface": "Prix mini effacé", "ap.mini.range": "Prix mini rangé", "ap.mini.pasEcrit": "Rien n’a été écrit : réessaie.", "ap.mini.illisible": "Un montant en euros, par exemple 45 ou 45,50.", "ap.mini.zero": "Un prix mini doit être au-dessus de 0 €.", "ap.mini.auDessus": "Le prix mini est au-dessus du prix de l’annonce.", "ap.mini.frappe": "Dix fois moins (ou plus) que le prix ({prix}) : une faute de frappe ?", "ap.mini.sousAchat": "Sous ton prix d’achat ({achat}) : tu perdrais de l’argent.", "ap.mini.confirmerTitre": "Garder {prix} comme prix mini ?", "ap.mini.confirmerOk": "Oui, {prix}", "ap.mini.pourquoi": "Ce prix est le plus bas que VRM accepte pour toi : le moteur des offres, la contre-offre, l’Agent VRM, les offres aux favoris et la baisse de prix ne descendent jamais dessous. Vide : rien d’automatique ne vend ni ne contre-offre.", "ap.offres.sansMini": "Offres : rien d’automatique sans prix mini", "ap.offres.contre": "Offres : contre-offre auto jusqu’à {prix}", "ap.offres.contreEtAccepte": "Offres : acceptée dès {min}, contre-offre jusqu’à {prix}", "ap.offres.contreEtAccepteMin": "Offres : acceptée dès {prix}, contre-offre en dessous", "ap.offres.accepte": "Offres : acceptée dès {prix}", "ap.offres.eteint": "Offres : prix mini {prix}, automatisations éteintes", "ap.feuille.titre": "Relier à un achat", "ap.feuille.chercher": "Chercher un achat", "ap.feuille.lecture": "Je lis tes achats…", "ap.feuille.pasSu": "Tes achats n’ont pas pu être lus : rien n’est relié.", "ap.feuille.suggestions": "Ça lui ressemble", "ap.feuille.suggestionsPied": "Une ressemblance, jamais une preuve : c’est toi qui choisis.", "ap.feuille.tous": "Tous tes achats pas reliés · {n}", "ap.feuille.aucun": "Aucun achat à relier", "ap.feuille.choisis": "Choisis un achat", "ap.feuille.relier": "Relier", "av.arriveA": "Arrive à {point}", "av.dest.consigne": "consigne", "av.dest.relais": "point relais", "av.dest.domicile": "À domicile" };
      tr = (k, v) => {
        let t = D[k] || "";
        for (const [a, b] of Object.entries(v || {})) t = t.split("{" + a + "}").join(String(b));
        return t;
      };
    }
  });

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    remplirVrac: () => remplirVrac
  });

  // src/atelier/iaFiche.js
  init_iaNavigateur();

  // src/publier/catalogueVinted.js
  var CODES_FICHE = Object.freeze({ size: "taille", status: "etat", condition: "etat", color: "couleur", brand: "marque", material: "matiere" });
  var CHAMPS_BASE = Object.freeze(["marque", "etat", "couleur"]);
  var MESURES = Object.freeze({ measurement_length: "longueur", measurement_width: "largeur" });

  // src/filigraneRegle.js
  var CHOIX_FILIGRANE = Object.freeze(["avec", "sans"]);
  var SORTES_FILIGRANE = Object.freeze(["reco", "visible"]);
  var VISIBLE_PAR_SITE = Object.freeze({ vinted: true, ebay: false, leboncoin: false, vestiaire: false });

  // src/depot/regles.js
  var COLIS_DEPOT = Object.freeze({ petit: 1, moyen: 2, grand: 3 });
  var ETATS_DEPOT = Object.freeze(["Neuf avec étiquette", "Neuf sans étiquette", "Très bon état", "Bon état", "Satisfaisant"]);
  var CHAMPS_DEPOT = Object.freeze(["photos", "titre", "description", "categorie", "marque", "taille", "etat", "couleurs", "colis", "prix"]);
  var VARIABLES_MODELE = Object.freeze(["marque", "modele", "taille", "pointure_eu", "etat", "couleur", "couleurs", "colis", "prix", "N°", "numero"]);

  // src/enAttente/remplirFiche.js
  init_i18n_reduit();

  // src/publier/categorieIA.js
  var norm = (s5) => String(s5 == null ? "" : s5).replace(/›/g, ">").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s*>\s*/g, " > ").replace(/\s+/g, " ").trim();
  function feuillesDe(source) {
    if (!source) return [];
    if (Array.isArray(source)) {
      return source.filter((f) => f && /^\d{1,9}$/.test(String(f.id || "")) && String(f.chemin || "").trim()).map((f) => ({ id: String(f.id), noms: String(f.chemin).split(/\s*[>›]\s*/).map((x) => x.trim()).filter(Boolean) }));
    }
    if (Array.isArray(source.racines)) {
      const out = [];
      const marcher = (l, ids, noms) => {
        for (const nd of l || []) {
          const n2 = [...noms, nd.t];
          if (nd.e) marcher(nd.e, [...ids, nd.id], n2);
          else if (!nd.vide) out.push({ id: String(nd.id), ids: [...ids, nd.id], noms: n2 });
        }
      };
      marcher(source.racines, [], []);
      return out;
    }
    return [];
  }
  function categorieVersArbre(source, proposition) {
    const p = norm(proposition);
    if (!p) return null;
    const feuilles = feuillesDe(source);
    if (!feuilles.length) return null;
    const exacte = feuilles.find((f) => norm(f.noms.join(" > ")) === p);
    if (exacte) return { id: exacte.id, chemin: exacte.noms.join(" > "), noms: exacte.noms, exact: true };
    const crans = p.split(" > ").filter(Boolean);
    const dernier = crans[crans.length - 1];
    if (!dernier) return null;
    const mots = crans.slice(0, -1).join(" ").split(" ").filter((w) => w.length > 1);
    let l = feuilles.filter((f) => norm(f.noms[f.noms.length - 1]) === dernier && mots.every((w) => norm(f.noms.join(" ")).includes(w)));
    if (!l.length) {
      const sing = (t) => t.split(/[\s>]+/).map((w) => w.replace(/[sx]$/, "")).join(" "), d1 = sing(dernier), m1 = mots.map(sing);
      l = feuilles.filter((f) => sing(norm(f.noms[f.noms.length - 1])) === d1 && m1.every((w) => sing(norm(f.noms.join(" "))).includes(w)));
    }
    if (l.length !== 1) return null;
    return { id: l[0].id, chemin: l[0].noms.join(" > "), noms: l[0].noms, exact: false };
  }
  function feuillesPossibles(source, proposition, max = 50) {
    const mots = (t) => norm(t).split(/[\s>,'-]+/).filter((w) => w.length > 3).map((w) => w.replace(/[sx]$/, ""));
    const crans = norm(proposition).split(" > ").filter(Boolean);
    if (!crans.length) return [];
    const feuilles = feuillesDe(source), rayon = feuilles.filter((f) => norm(f.noms[0]) === crans[0]), voulu = mots(crans.slice(rayon.length ? 1 : 0).join(" "));
    return (rayon.length ? rayon : feuilles).map((f) => {
      const m = mots(f.noms.slice(1).join(" "));
      return { f, n: voulu.filter((w) => m.includes(w)).length };
    }).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.f.noms.join(" > "));
  }
  function idDansArbre(source, id) {
    const f = feuillesDe(source);
    if (!f.length) return null;
    return f.some((x) => x.id === String(id == null ? "" : id));
  }

  // src/enAttente/remplirFiche.js
  var COULEURS_FICHE = Object.freeze(["Blanc", "Noir", "Gris", "Beige", "Bleu", "Rouge", "Vert", "Rose", "Marron", "Multicolore"]);
  var MATIERES_FICHE = Object.freeze(["Cuir", "Daim", "Toile", "Synthétique", "Mesh", "Nubuck", "Caoutchouc", "Coton", "Laine", "Polyester"]);
  var ORDRE_ANALYSE = Object.freeze(["titre", "marque", "modele", "categorie", "taille", "etat", "defauts", "couleur", "matiere", "description", "motsCles", "colis"]);
  var s = (v) => String(v == null ? "" : v).trim();
  var titreRegle = (v) => (v.modele && v.marque && !s(v.modele).toLowerCase().startsWith(s(v.marque).toLowerCase()) ? s(v.marque) + " " + s(v.modele) : s(v.modele) || s(v.marque)).trim();
  function propositions({ ia = null, couleur = null, hab = null, feuilles = null } = {}) {
    const out = {};
    const poser = (k, valeur, sur, par) => {
      const v = s(valeur);
      if (v && !out[k]) out[k] = { valeur: v, sur: !!sur, par };
    };
    if (ia && typeof ia === "object") for (const k of ["marque", "modele", "taille", "etat", "couleur", "matiere", "description", "defauts", "details"]) {
      const x = ia[k];
      if (x && s(x.valeur)) poser(k, x.valeur, x.sur === true, "ia");
    }
    if (couleur && COULEURS_FICHE.includes(couleur)) poser("couleur", couleur, false, "regles");
    const arbre = feuilles && (Array.isArray(feuilles) ? feuilles.length : feuilles.racines) ? feuilles : null;
    const versNoeud = (valeur, par, surSiExact) => {
      const n = categorieVersArbre(arbre, valeur);
      if (n && !out.categorie) out.categorie = { valeur: n.chemin, sur: !!(n.exact && surSiExact), par, catalogId: n.id };
      return !!n;
    };
    if (arbre && ia && ia.categorie && s(ia.categorie.valeur)) versNoeud(ia.categorie.valeur, "ia", true);
    if (hab && hab.categorie && !out.categorie) {
      if (arbre) {
        const id = s(hab.catalogId);
        const f = id && idDansArbre(arbre, id) ? feuillesDe(arbre).find((x) => x.id === id) : null;
        if (f) out.categorie = { valeur: f.noms.join(" > "), sur: false, par: "regles", catalogId: id };
        else versNoeud(hab.categorie, "regles", false);
      } else out.categorie = { valeur: hab.categorie, sur: false, par: "regles", catalogId: s(hab.catalogId) };
    }
    if (hab && hab.colis) poser("colis", hab.colis, false, "regles");
    const t = titreRegle({ marque: out.marque ? out.marque.valeur : "", modele: out.modele ? out.modele.valeur : "" });
    if (t) poser("titre", t, !!(out.marque && out.marque.sur && (!out.modele || out.modele.sur)), out.marque ? out.marque.par : "regles");
    return out;
  }

  // src/publier/annonceVinted.js
  init_iaNavigateur();

  // src/publier/defauts.js
  var SEUIL_DEFAUT = 0.8;
  var TYPES_NETS = Object.freeze(["tache", "trou", "dechirure", "semelle-usee", "decoloration", "accroc"]);
  var SEUIL_CRITIQUE = 0.5;
  var TYPES_CRITIQUES = Object.freeze([...TYPES_NETS, "usure", "rayure", "trace", "bouloches"]);
  var typesDefaut = (mode) => mode === "critique" ? TYPES_CRITIQUES : TYPES_NETS;
  var norm2 = (s5) => String(s5 == null ? "" : s5).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  var court2 = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  var MOTS_DEFAUT = Object.freeze({
    fr: ["defaut", "defauts", "imperfection", "tache", "taches", "tachee", "trou", "trous", "troue", "dechir", "accroc", "usure", "use", "usee", "uses", "usees", "abim", "rayure", "raye", "decolor", "delave", "jauni", "bouloch", "craquel", "fissur", "decoll", "trace", "traces", "marque d'usage", "signes d'usage", "voir photo", "voir les photos", "voir photos", "petit souci", "leger souci"],
    en: ["flaw", "flaws", "defect", "defects", "imperfection", "stain", "stains", "stained", "hole", "holes", "tear", "torn", "rip", "ripped", "snag", "wear", "worn", "scuff", "scuffs", "scratch", "scratches", "fading", "faded", "discolor", "yellowing", "pilling", "crack", "peeling", "mark", "marks", "signs of use", "see photo", "see pictures", "see pics"],
    es: ["defecto", "defectos", "imperfeccion", "mancha", "manchas", "manchado", "agujero", "agujeros", "roto", "rotura", "desgarr", "enganchon", "desgaste", "desgastado", "gastado", "rozadura", "rayado", "descolor", "desteñido", "destenido", "amarillent", "bolitas", "grieta", "despegad", "marcas de uso", "signos de uso", "ver fotos", "ver foto"],
    it: ["difetto", "difetti", "imperfezion", "macchia", "macchie", "macchiato", "buco", "buchi", "strappo", "strappat", "usura", "usurat", "consumat", "graffi", "graffio", "scolorit", "sbiadit", "ingiallit", "pallini", "crepa", "scollat", "segni di usura", "segni d'uso", "vedi foto", "guarda le foto"],
    de: ["fehler", "mangel", "maengel", "makel", "fleck", "flecken", "loch", "loecher", "riss", "gerissen", "zieher", "abnutzung", "abgenutzt", "getragen", "kratzer", "verblasst", "verfaerbt", "vergilbt", "pilling", "knoetchen", "bruch", "abgeloest", "gebrauchsspuren", "tragespuren", "siehe foto", "siehe fotos", "siehe bilder"]
  });
  var TOUS = [...new Set(Object.values(MOTS_DEFAUT).flat().map(norm2))];
  var RACINES = /* @__PURE__ */ new Set([
    "dechir",
    "abim",
    "decolor",
    "bouloch",
    "craquel",
    "fissur",
    "decoll",
    "discolor",
    "desgarr",
    "despegad",
    "descolor",
    "amarillent",
    "imperfezion",
    "strappat",
    "usurat",
    "consumat",
    "scolorit",
    "sbiadit",
    "ingiallit",
    "scollat"
  ]);
  function phraseDeDefaut(phrase) {
    const p = " " + norm2(phrase).replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ") + " ";
    const mots = p.trim().split(" ");
    return TOUS.some((m) => {
      const k = m.replace(/[^a-z0-9' ]+/g, " ").trim();
      if (k.includes(" ")) return p.includes(" " + k + " ");
      return RACINES.has(k) ? mots.some((w) => w.startsWith(k)) : mots.includes(k);
    });
  }
  var phrasesDe = (t) => String(t == null ? "" : t).replace(/([.!?…])\s+/g, "$1\n").split(/\n+/).map((x) => x.trim()).filter(Boolean);
  function filtrerDefauts(texte2, gardes = []) {
    const ok = new Set((Array.isArray(gardes) ? gardes : []).map((g) => norm2(g).replace(/[.!?…\s]+$/, "")).filter(Boolean));
    const lignes = String(texte2 == null ? "" : texte2).split("\n");
    const out = [];
    for (const l of lignes) {
      const ph = phrasesDe(l).filter((p) => !phraseDeDefaut(p) || ok.has(norm2(p).replace(/[.!?…\s]+$/, "")) || [...ok].some((g) => norm2(p).includes(g)));
      if (ph.length || !l.trim()) out.push(ph.join(" "));
    }
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function defautsProposes(lus, nPhotos = 0, mode = "normal") {
    const types = typesDefaut(mode), seuil = mode === "critique" ? SEUIL_CRITIQUE : SEUIL_DEFAUT;
    const out = [];
    for (const d of Array.isArray(lus) ? lus : []) {
      if (!d || !types.includes(d.type)) continue;
      const c = Number(d.confiance);
      if (!Number.isFinite(c) || c < seuil) continue;
      const ph = Number(d.photo);
      if (!Number.isInteger(ph) || ph < 0 || ph >= nPhotos) continue;
      const phrase = court2(d.phrase, 90).replace(/[.!?…\s]+$/, "");
      if (!phrase || !phraseDeDefaut(phrase)) continue;
      const z = d.zone && typeof d.zone === "object" ? ["x", "y", "w", "h"].map((k) => Number(d.zone[k])) : null;
      const zone = z && z.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && z[2] > 0 && z[3] > 0 ? { x: z[0], y: z[1], w: z[2], h: z[3] } : null;
      const id = d.type + ":" + ph + ":" + norm2(phrase).slice(0, 24);
      if (out.some((x) => x.id === id)) continue;
      out.push({ id, type: d.type, phrase: phrase.charAt(0).toUpperCase() + phrase.slice(1), photo: ph, zone, statut: "propose" });
      if (out.length >= 4) break;
    }
    return out;
  }

  // src/publier/etatTolerant.js
  var ETAT_PAR_DEFAUT = "Très bon état";
  var BAS = Object.freeze(["Bon état", "Satisfaisant"]);
  var s2 = (v) => String(v == null ? "" : v).trim();
  var norm3 = (v) => s2(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function defautProuve({ defautsVus = [], defauts = "", critique = false } = {}) {
    if (s2(defauts)) return true;
    return (Array.isArray(defautsVus) ? defautsVus : []).some((d) => d && (critique ? TYPES_CRITIQUES : TYPES_NETS).includes(d.type) && d.statut !== "retire" && (d.confiance != null ? Number(d.confiance) >= (critique ? SEUIL_CRITIQUE : SEUIL_DEFAUT) : d.statut === "propose" || d.statut === "garde"));
  }
  function etatTolerant({ propose = "", defautsVus = [], defauts = "", choisi = "", etatIA = null } = {}) {
    if (s2(choisi)) return { valeur: s2(choisi), sur: true, par: "saisi", raison: "choisi" };
    if (etatIA && etatIA.mode === "toujours" && s2(etatIA.etat)) return { valeur: s2(etatIA.etat), sur: true, par: "choix", raison: "toujours" };
    const critique = !!etatIA && etatIA.mode === "critique";
    const p = s2(propose);
    if (defautProuve({ defautsVus, defauts, critique })) {
      const bas = BAS.find((e) => norm3(e) === norm3(p));
      return { valeur: bas || "Bon état", sur: false, par: "regles", raison: "defaut" };
    }
    if (norm3(p) === norm3("Neuf sans étiquette")) return { valeur: "Neuf sans étiquette", sur: false, par: "ia", raison: "lu" };
    if (critique && p) {
      const lu = [ETAT_PAR_DEFAUT, ...BAS].find((e) => norm3(e) === norm3(p));
      if (lu) return { valeur: lu, sur: false, par: "ia", raison: "critique" };
    }
    return { valeur: ETAT_PAR_DEFAUT, sur: true, par: "regles", raison: p && norm3(p) !== norm3(ETAT_PAR_DEFAUT) ? "tolerant" : "defaut" };
  }

  // src/publier/annonceVinted.js
  init_i18n_reduit();

  // src/correspondances.js
  var SOURCES = Object.freeze({
    leboncoin: "lbc_catalogue · fdata v7 (8 nov. 2026) + formulaire de dépôt catégorie 53 (15 oct. 2026)",
    vestiaire: "vc_catalogue · deposit_catalog (27 oct. 2026), libellés relevés",
    ebay: "API Taxonomy eBay France (get_category_suggestions), sur ton jeton, quand tu choisis",
    vinted: "vinted_catalogue (catalog_id → chemin), vu sur tes annonces et tes ventes"
  });
  var LBC_RUBRIQUES = Object.freeze({
    Mode: Object.freeze({ id: "72", sous: Object.freeze({ "Vêtements": "22", "Chaussures": "53", "Accessoires & Bagagerie": "47", "Montres & Bijoux": "42" }) }),
    Famille: Object.freeze({ id: "79", sous: Object.freeze({ "Vêtements bébé": "54", "Vêtements enfants": "1011", "Chaussures enfants": "1013", "Montres & bijoux enfants": "1014", "Accessoires & bagagerie enfants": "1015", "Jeux & Jouets": "1016" }) }),
    Loisirs: Object.freeze({ id: "24", sous: Object.freeze({ "Livres": "27", "Jeux & Jouets": "41", "Loisirs créatifs": "88", "Sport & Plein air": "29" }) })
  });
  var LBC_VALEURS = Object.freeze({
    shoe_type: Object.freeze(["Femme", "Homme", "Enfant"]),
    shoe_category_a: Object.freeze(["Baskets & Sneakers", "Chaussures à lacets", "Chaussures à scratch", "Mocassins", "Bottines & lowboots", "Bottes", "Escarpins", "Sandales & Nu-pieds", "Chaussons & Pantoufles", "Ballerines", "Chaussures de randonnées", "Chaussures aquatiques", "Autre"]),
    shoe_size: Object.freeze([...Array.from({ length: 34 }, (_, i) => {
      const n = 16 + Math.floor(i / 2);
      return i % 2 ? `${n},5` : String(n);
    }), "33", "33,5", "34", "34,5", "35", "35,5", "36", "36,5", "37", "37,5", "38", "38,5", "39", "39,5", "40", "40,5", "41", "41,5", "42", "42,5", "43", "43,5", "44", "44,5", "45", "45,5", "46", "46,5", "47", "47,5", "48", "48,5", "49", "49,5", "50 et plus"]),
    clothing_condition_a: Object.freeze(["Neuf avec étiquette", "Neuf sans étiquette", "Très bon état", "Bon état", "État satisfaisant"]),
    clothing_color_a: Object.freeze(["Argenté / Acier", "Beige / Camel", "Blanc", "Bleu / Ciel", "Crème / Blanc cassé / Écru", "Doré / Bronze / Cuivre", "Gris / Anthracite", "Imprimé", "Jaune / Moutarde", "Kaki", "Lavande / Lilas", "Marine / Turquoise", "Marron", "Multicolore", "Noir", "Orange / Corail", "Rose / Fuchsia", "Rouge / Bordeaux", "Vert", "Violet / Mauve", "Autre"]),
    clothing_type: Object.freeze(["Femme", "Maternité", "Homme", "Enfant"]),
    clothing_tag: Object.freeze(["Robes / jupes", "Manteaux & Vestes", "Hauts / T-Shirts / Polos", "Pantalons", "Pulls / Gilets / Mailles", "Jeans", "Chemises / Chemisiers", "Costumes / Tailleurs", "Shorts / Pantacourts / Bermudas", "Sports / Danse", "Maillots de bain & vêtements de plage", "Lingerie", "Sous-vêtements & vêtements de nuit", "Déguisement", "Mariage", "Autre"]),
    clothing_st_2: Object.freeze(["Taille unique", "30 - XXXS", "32 - XXS", "34 - XS", "36 - S", "38 - M", "40 - L", "42 - XL", "44 - XXL", "46 - XXXL", "48 - 4XL", "50 - 5XL", "52 - 6XL", "54 - 7XL", "56 - 8XL et plus"]),
    clothing_st_3: Object.freeze(["Taille unique", "XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "4XL", "5XL", "6XL", "7XL", "8XL et plus"]),
    clothing_st_4: Object.freeze(["3 ans / 98 cm", "4 ans / 104 cm", "5 ans / 110 cm", "6 ans / 116 cm", "7 ans / 122 cm", "8 ans / 128 cm", "9 ans / 134 cm", "10 ans / 140 cm", "11 ans / 146 cm", "12 ans / 152 cm", "13 ans / 158 cm", "14 ans / 164 cm", "15 ans / 170 cm", "16 ans / 176 cm", "18 ans / 182 cm +"]),
    accessories_univers: Object.freeze(["Femme", "Homme", "Enfant", "Mixte"]),
    accessories_type: Object.freeze(["Accessoire pour cheveux", "Bonnet, bob, béret", "Bretelles", "Cartable", "Casquette", "Ceinture", "Châle et étole", "Chapeau", "Cravate & noeud papillon", "Echarpe & foulard", "Etui téléphone", "Gants, mitaines & moufles", "Housse de tablette & ordinateur", "Lunettes", "Mallette", "Parapluie", "Perruque", "Pochette", "Porte-cartes", "Porte-chéquier", "Porte-clés", "Porte documents, serviette", "Porte-habits", "Porte-monnaie & portefeuille", "Sac à dos", "Sac à main", "Sac de voyage", "Sac en bandoulière", "Sac weekender", "Sacoche", "Tote bag", "Trousse", "Valise cabine", "Valise moyenne et grande taille", "Autre"]),
    // Marques : le site en sert 793 pour les chaussures ; celles de SES ventes, relevées dans la liste.
    shoe_brand_a: Object.freeze(["Adidas", "Asics", "Converse", "Dr. Martens", "Hoka One One", "Jordan", "New Balance", "Nike", "Paraboot", "Puma", "Reebok", "Salomon", "Vans", "Veja", "Autre"])
  });
  var LBC_CRITERES_DE = Object.freeze({
    "Chaussures": Object.freeze({ vu: "depot", univers: "shoe_type", type: "shoe_category_a", taille: "shoe_size", etat: "clothing_condition_a", couleur: "clothing_color_a", marque: "shoe_brand_a" }),
    "Chaussures enfants": Object.freeze({ vu: "liste", type: "shoe_category_a", taille: "shoe_size", etat: "clothing_condition_a", couleur: "clothing_color_a", marque: "shoe_brand_a" }),
    "Vêtements": Object.freeze({ vu: "liste", univers: "clothing_type", type: "clothing_tag", taille: "clothing_st", etat: "clothing_condition_a", couleur: "clothing_color_a" }),
    "Vêtements enfants": Object.freeze({ vu: "liste", type: "clothing_tag", taille: "clothing_st_4", etat: "clothing_condition_a", couleur: "clothing_color_a" }),
    "Accessoires & Bagagerie": Object.freeze({ vu: "liste", univers: "accessories_univers", type: "accessories_type", etat: "clothing_condition_a", couleur: "clothing_color_a" }),
    "Accessoires & bagagerie enfants": Object.freeze({ vu: "liste", type: "accessories_type", etat: "clothing_condition_a", couleur: "clothing_color_a" })
  });
  var VC_CATALOGUE = Object.freeze({
    "Mode femme": Object.freeze({ "Chaussures": Object.freeze(["Baskets", "Bottes", "Mocassins"]), "Sacs": Object.freeze(["Sacs à main", "Pochettes", "Sacs à dos"]), "Vêtements": Object.freeze(["Jeans", "Tops"]) }),
    "Mode homme": Object.freeze({ "Chaussures": Object.freeze(["Baskets", "Bottes & Boots", "Mocassins"]), "Vêtements": Object.freeze(["Tee shirts", "Jeans"]) }),
    "Mode fille": Object.freeze({ "Chaussures": Object.freeze(["Baskets"]) })
  });
  var T = (chemin, genre, lbc, vc, ebay) => Object.freeze({ chemin, genre, lbc: Object.freeze(lbc), vc: Object.freeze(vc), ebay: Object.freeze(ebay) });
  var TABLE_VINTED = Object.freeze({
    1242: T(
      "Hommes > Chaussures > Baskets",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Baskets & Sneakers" },
      { univers: "Mode homme", categorie: "Chaussures", sous: "Baskets", posee: true },
      { requete: "baskets homme" }
    ),
    2632: T(
      "Femmes > Chaussures > Baskets",
      "femme",
      { sous: "Chaussures", univers: "Femme", type: "Baskets & Sneakers" },
      { univers: "Mode femme", categorie: "Chaussures", sous: "Baskets", posee: true },
      { requete: "baskets femme" }
    ),
    2678: T(
      "Hommes > Chaussures > Chaussures de sport > Chaussures et bottes de randonnée",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Chaussures de randonnées" },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures randonnée homme" }
    ),
    2645: T(
      "Femmes > Chaussures > Chaussures de sport > Chaussures et bottes de randonnée",
      "femme",
      { sous: "Chaussures", univers: "Femme", type: "Chaussures de randonnées" },
      { univers: "Mode femme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures randonnée femme" }
    ),
    1453: T(
      "Hommes > Chaussures > Chaussures de sport > Chaussures de course",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Baskets & Sneakers" },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures running homme" }
    ),
    2651: T(
      "Femmes > Chaussures > Chaussures de sport > Chaussures de course",
      "femme",
      { sous: "Chaussures", univers: "Femme", type: "Baskets & Sneakers" },
      { univers: "Mode femme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures running femme" }
    ),
    2686: T(
      "Hommes > Chaussures > Chaussures de sport > Chaussures de tennis",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Baskets & Sneakers" },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures tennis homme" }
    ),
    2672: T(
      "Hommes > Chaussures > Chaussures de sport > Chaussures de basket",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Baskets & Sneakers" },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures basketball homme" }
    ),
    2618: T(
      "Femmes > Chaussures > Bottes > Bottines",
      "femme",
      { sous: "Chaussures", univers: "Femme", type: "Bottines & lowboots" },
      { univers: "Mode femme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "bottines femme" }
    ),
    1238: T(
      "Hommes > Chaussures > Chaussures habillées",
      "homme",
      { sous: "Chaussures", univers: "Homme", demande: ["type"] },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "chaussures habillées homme" }
    ),
    2656: T(
      "Hommes > Chaussures > Mocassins et chaussures bateau",
      "homme",
      { sous: "Chaussures", univers: "Homme", type: "Mocassins" },
      { univers: "Mode homme", categorie: "Chaussures", sous: "Mocassins", posee: true },
      { requete: "mocassins homme" }
    ),
    2954: T(
      "Femmes > Chaussures > Mocassins et chaussures bateau",
      "femme",
      { sous: "Chaussures", univers: "Femme", type: "Mocassins" },
      { univers: "Mode femme", categorie: "Chaussures", sous: "Mocassins", posee: true },
      { requete: "mocassins femme" }
    ),
    2664: T(
      "Hommes > Chaussures > Bottes > Bottes de travail",
      "homme",
      { sous: "Chaussures", univers: "Homme", demande: ["type"] },
      { univers: "Mode homme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "bottes de travail homme" }
    ),
    2622: T(
      "Femmes > Chaussures > Bottes > Bottes de travail",
      "femme",
      { sous: "Chaussures", univers: "Femme", demande: ["type"] },
      { univers: "Mode femme", categorie: "Chaussures", demande: ["sous"] },
      { requete: "bottes de travail femme" }
    ),
    2719: T(
      "Enfants > Vêtements pour filles > Chaussures > Baskets > Baskets à lacets",
      "enfant",
      { sous: "Chaussures enfants", type: "Baskets & Sneakers" },
      { univers: "Mode fille", categorie: "Chaussures", sous: "Baskets", posee: false },
      { requete: "baskets fille" }
    ),
    2752: T(
      "Enfants > Vêtements pour garçons > Chaussures > Baskets > Baskets sans lacets",
      "enfant",
      { sous: "Chaussures enfants", type: "Baskets & Sneakers" },
      { demande: ["univers", "categorie", "sous"] },
      { requete: "baskets garçon" }
    ),
    1662: T(
      "Enfants > Vêtements pour garçons > Chemises et t-shirts > T-shirts",
      "enfant",
      { sous: "Vêtements enfants", type: "Hauts / T-Shirts / Polos" },
      { demande: ["univers", "categorie", "sous"] },
      { requete: "t-shirt garçon" }
    ),
    1697: T(
      "Enfants > Vêtements pour garçons > Pantalons et shorts > Jeans slim",
      "enfant",
      { sous: "Vêtements enfants", type: "Jeans" },
      { demande: ["univers", "categorie", "sous"] },
      { requete: "jean garçon" }
    ),
    156: T(
      "Femmes > Sacs > Sacs à main",
      "femme",
      { sous: "Accessoires & Bagagerie", univers: "Femme", type: "Sac à main" },
      { univers: "Mode femme", categorie: "Sacs", sous: "Sacs à main", posee: true },
      { requete: "sac à main femme" }
    ),
    2614: T(
      "Femmes > Vêtements > Manteaux et vestes > Vestes > Doudounes",
      "femme",
      { sous: "Vêtements", univers: "Femme", type: "Manteaux & Vestes" },
      { univers: "Mode femme", categorie: "Vêtements", demande: ["sous"] },
      { requete: "doudoune femme" }
    ),
    1043: T(
      "Femmes > Vêtements > Hauts et t-shirts > Blouses",
      "femme",
      { sous: "Vêtements", univers: "Femme", demande: ["type"] },
      { univers: "Mode femme", categorie: "Vêtements", sous: "Tops", posee: false },
      { requete: "blouse femme" }
    ),
    5426: T(
      "Livres et médias > Livres > Manuels scolaires et ressources pédagogiques",
      "",
      { sous: "Livres" },
      { hors: true },
      { requete: "manuel scolaire" }
    ),
    3317: T(
      "Enfants > Jeux et jouets > Loisirs créatifs > Argile et pâte à modeler",
      "enfant",
      { demande: ["sous"] },
      { hors: true },
      { requete: "pâte à modeler" }
    )
  });
  var CATEGORIES_VUES = Object.freeze(Object.keys(TABLE_VINTED));
  var ETAT_VERS_LBC = Object.freeze({ "Neuf avec étiquette": "Neuf avec étiquette", "Neuf sans étiquette": "Neuf sans étiquette", "Très bon état": "Très bon état", "Bon état": "Bon état", "Satisfaisant": "État satisfaisant" });
  var ETAT_VERS_EBAY = Object.freeze({ "Neuf avec étiquette": "1000", "Neuf sans étiquette": "1500", "Très bon état": "3000", "Bon état": "3000", "Satisfaisant": "3000" });
  var COULEUR_VERS_LBC = Object.freeze({
    "Noir": "Noir",
    "Blanc": "Blanc",
    "Gris": "Gris / Anthracite",
    "Beige": "Beige / Camel",
    "Camel": "Beige / Camel",
    "Bleu": "Bleu / Ciel",
    "Bleu clair": "Bleu / Ciel",
    "Marine": "Marine / Turquoise",
    "Turquoise": "Marine / Turquoise",
    "Rouge": "Rouge / Bordeaux",
    "Bordeaux": "Rouge / Bordeaux",
    "Rose": "Rose / Fuchsia",
    "Fuchsia": "Rose / Fuchsia",
    "Violet": "Violet / Mauve",
    "Mauve": "Violet / Mauve",
    "Lila": "Lavande / Lilas",
    "Lilas": "Lavande / Lilas",
    "Lavande": "Lavande / Lilas",
    "Vert": "Vert",
    "Vert foncé": "Vert",
    "Kaki": "Kaki",
    "Jaune": "Jaune / Moutarde",
    "Moutarde": "Jaune / Moutarde",
    "Orange": "Orange / Corail",
    "Corail": "Orange / Corail",
    "Marron": "Marron",
    "Crème": "Crème / Blanc cassé / Écru",
    "Argenté": "Argenté / Acier",
    "Doré": "Doré / Bronze / Cuivre",
    "Multicolore": "Multicolore"
  });

  // src/publier/listes.js
  var LISTES_LUES = Object.freeze({
    lbcMarques: "lbc_catalogue · fdata v7 · shoe_brand_a (19 nov. 2026)",
    vcDepot: "vc_catalogue · deposit_catalog (28 oct. 2026)",
    vcMarques: "vc_catalogue · deposit_brands (28 oct. 2026), vérifiée pour les marques de ton stock"
  });
  var LBC_MARQUES_CHAUSSURES = Object.freeze("A Bathing Ape (BAPE)|Abercrombie & Fitch|Accessoires|Accessorize|AC/DC|Acne Studios|Adidas|Aerosoles|Aigle|Aigner|Airstep|Akira|Aldi|Aldo|Alex|Alexander McQueen|Allsaints|Alma en Pena|Alohas|Alpe|Alpina|Alpinestars|Amazon|Amisu|Anaki|AND1|Andre|Animal|Anna Field|Apart|A.P.C.|Apple|Ara|Arena|Ariane|Arizona|Arket|Armani|Artengo|A.S.98|Ash|Asics|ASOS|Atlas|Atmosphere|Autre|Avenue|Azzaro|Ba&sh|Babolat|Balenciaga|Bally|Balmain|Balzac Paris|Banned|Barbie|Barbour|Barker|Bata|BCBGMAXAZRIA|Belle Women|Bellissima|Belstaff|Ben Sherman|Bench|Benetton|Bensimon|Berluti|Bershka|Bestelle|Betty Barclay|Bexley|Bianca|Bianco|Bikkembergs|Bimba y Lola|Birkenstock|Bisgaard|Björn Borg|Blauer|Blend|Blink|Bloch|Blue Motion|BMW|Bobbies|Bocage|Boden|Bodyflirt|Bogner|Bonita|Bonprix|Bons Baisers de Paname|Boohoo|Bottega Veneta|B.P.C|Brax|Bronx|Brooks|Bruno Banani|Bruno Premi|Buffalo|Bugatti|Bullboxer|Bunker|Burberry|Burton|Butterfly|By Far|C&A|Cafénoir|Calvin Klein|Camel Active|Camp David|Camper|Canda|Caprice|Carel Paris|Caroll|Carrera|Carvela|Casa|Casadei|Castaner|Caterpillar|Catwalk|Cayler & Sons|Céline|Celio|Cesare Paciotti|Champion|Chanel|Charles Jourdan|Chiara Ferragni|Chie Mihara|Chiemsee|Chloé|Christian Louboutin|Church's|Cinque|Clae|Clarks|Claudia Ghizzani|Claudie Pierlot|Clergerie|Clockhouse|Closed|CMP|Coach|Collection|Colloseum|Colmar|Columbia|Comma|Comme des garçons|Comptoir des Cotonniers|Converse|Coolway|Coq Sportif|COS|Cosmoparis|Cox|Crane|Creeks|Crivit|Crocs|Cross|Cube|Cypres|Dainese|Damart|Daniel Hechter|D.A.T.E.|Daytona|DC Shoes|Decathlon|Deerberg|Deichmann|Demonia|Depeche|Derby|Desigual|Diadora|Diamant|Dickies|Diesel|Digel|Dior|Disney|Diverse|DKNY|Dkode|Dockers|Dogo|Dolce Vita|Dolce & Gabbana|Dolomite|Donna|Donna Carolina|Donnay|Doodogs|Dorothee Schumacher|Dorothy Perkins|Dr. Scholl's|Dr. Martens|Dsquared2|Dune|Dunlop|DVS|Ecco|Ed Hardy|edc|Eddie Bauer|Eden|Ego|El Naturalista|Element|Elite|Ella|Ella Cruz|Elle|Ellesse|Eltern|EMP|Emporio Armani|EMU|Engbers|Engelbert Strauss|Eram|Ernstings Family|Escada|Esmara|Espadrilles|Esprit|Etnies|Even&Odd|Evita|Fabiani|Faguo|Faith|Fantasy|Fashion Nova|Fashy|Felmini|Fendi|FILA|Find|Finsbury|Firefly|Fischer|Fitflop|Five|Flamenco|Floris van Bommel|Fly|Fly London|Footjoy|Forever 21|Fornarina|Fratelli Rossetti|Fred|Fred de la Bretoniere|Fred Perry|Freeflex|Free Lance|French Connection|Fresh|Friis & Company|Frye|Furla|Gaastra|Gabor|Gadea|Gaimo|Galliano|Ganni|GANT|Garcia|Geox|Gerry Weber|Gianmarco Lorenzi|Gianni|Gianni Gregori|Gianvito Rossi|Giesswein|Gina|Gina Benotti|Gino Rossi|Gino Ventori|Giorgio|Gios Eppo|Giuseppe Zanotti|Givenchy|Glamorous|Globe|Goby|Gola|Golden Goose|Goodyear|Graceland|Grendha|Görtz|G-Star|Gucci|Gudrun Sjöden|Guess|Haglöfs|Hailys|Haix|Hallhuber|Hanna White|Hanwag|Harley Davidson|Havaianas|Head|Heelys|Heine|Helen Billkrantz|Helly Hansen|Hermès|Hess Natur|Högl|High Colorado|Hilfiger Denim|HIP|Hippie|Hirsch|Hispanitas|Hi-Tec|HKM|H&M|Hogan|Hoka One One|Hollister|Hotic|HUB|Hudson|Hugo|Hugo Boss|Hummel|Hunkemöller|Hunter|Hush|Hush Puppies|Icepeak|Ideal|Ikks|Ilse Jacobsen|Impressionen|Inblu|Indigo|Infinity|Inuikii|Inuovo|Ipanema|IRO|Iron Fist|Irregular Choice|Isabel Marant|Isotoner|Italia|Jack|Jack & Jones|Jack Wolfskin|Jacquemus|Jana|Jane|Jane Klain|Janet D.|Janet & Janet|JB Martin|Jeffrey Campbell|Jennifer|Jennika|Jessica|Jette Joop|Jil Sander|Jimmy Choo|J.M. Weston|Joe Sanchez|John Baner|Jonak|Joop!|Jordan|Josef Seibel|Juicy Couture|Juliet|Jumelles|Jumex|Justfab|K1X|K2|Kalenji|Kamik|Kangaroos|Kanna|Kappa|Karen Millen|Karhu|Karl Kani|Karl Lagerfeld|Karrimor|Kate Spade|Kayla|Kazar|Keds|Keen|Kempa|Kennel & Schmenger|Kenneth Cole|Kenzo|Kiabi|Kickers|Killah|Killstar|Kiomi|Kipsta|Klett|KMB|Konstantin Starke|K-Swiss|Kurt Geiger|L.A. Gear|La Martina|La Sportiva|La Strada|Lacoste|Lands' End|Lanvin|Lascana|Lasocki|L'atelier Tropezien|Laura|Laura Biagiotti|Laura Vita|Laurel|Lavorazione Artigiana|Le Coq Sportif|Lemaitre|Les Tropéziennes|Le Temps Des Cerises|Levi's|Lico|Lidl|Liebeskind|Linea|Liu Jo|Livergy|LK Bennett|Lloyd|Lodi|Loding|Lola|Lola Cruz|Lolita|Look|Lorenzo|Louis Vuitton|Lowa|Lurchi|Madeleine|Magnum|Maison Martin Margiela|Maje|Mammut|Manas|Manfield|Mango|Manguun|Manolo Blahnik|Marc Cain|Marc O´Polo|Marc Jacobs|Marco Tozzi|Maripe|Mark Adam|Marni|Massimo Dutti|Max|Max Mara|Mckinley|MCM|Meindl|Melissa|Mellow Yellow|Melrose|Melvin & Hamilton|Menbur|Mephisto|Merrell|Mexx|Michael Kors|Milano|Millet|Minelli|Minnetonka|Mint&Berry|Miss Sixty|Missoni|Miu Miu|Mizuno|Mjus|Méliné|Moda|Mode|Moncler|Monki|Monoprix|Moon|Moon Boot|More&More|Moschino|Musier|Mustang|NA-KD|Napapijri|Natura|Natural World|Naturalizer|Navy|Navyboot|Nebulus|Neosens|Nero Giardini|Never 2 Hot|New Look|New Rock|New Yorker|New Balance|Newfeel|Next|Nike|Nina|Nina Fiarucci|Nine West|Nitro|Northwave|Nubikk|Oasis|Office|O'Neill|Only|Original Vintage|Orsay|Otto|Otto Kern|Ovyé|Oxford|Oxitaly|Oxypas|Oysho|P448|Pablo|Palladium|Panama Jack|Paraboot|Parfois|Pataugas|Patrick|Paul Green|Paul Smith|Pedro Miralles|Pepe Jeans|Perlato|Peter Hahn|Peter Kaiser|Petrol|Philippe Model|Philipp Plein|Pieces|Pier One|Pierre Cardin|Pikolinos|Pimkie|Pleaser|Poelman|Pollini|Pons Quintana|Prada|Premium|Pretty Ballerinas|Primark|Pro Touch|Progetto|Project|Promod|Public Desire|Pull & Bear|Puma|Pura Lopez|Quechua|Queentina|Quicksilver|Raid|Ralph Lauren|RAS|RAW|Rebel|Red Wing|Redskins|Reebok|Reef|Refresh|Regatta|Remonte|Rene Lezard|Repetto|Replay|Reserved|Reusch|Richmond|Richter|Rick Owens|Ricosta|Rieker|River Island|Roberto Cavalli|Rocket Dog|Rockport|Roger Vivier|Rohde|Roland|Romika|Rossignol|Rouje|Route 66|Roxy|Ruby|Rundholz|Rylko|Sacha|Salamander|Salewa|Salomon|Salvatore Ferragamo|Sam|Sandro|San Marina|Santoni|Saucony|Scapa|Scholl|Scotch & Soda|Scott|Sebago|See by Chloé|Selected|Sendra|Sergio Todzi|Sergio Rossi|Sezane|Sheego|Shimano|Sixtyseven|Skechers|Sketchers|Slazenger|Snipes|Snoopy|Soccx|S.Oliver|Sorel|Sparco|Stella Mccartney|Stephane Kélian|Steve Madden|Stradivarius|Street|Street One|Strellson|Strenesse|Stuart Weitzman|Style|Super Mode|Superdry|Superfit|Superga|Superstar|Supra|Supreme|Swarovski|Tally Weijl|Tamaris|Taylor|Tbs|Tchibo|Tchibo TCM|Tecnica|Ted Baker|Teva|Tex|The Art Company|The North Face|The Kooples|Think!|Tiger|Timberland|Tod's|Tom Tailor|Tom Ford|Tommy Hilfiger|Toms|Toni Pons|Topshop|Tory Burch|Tosca Blu|Trippen|True Religion|Truffle|Trussardi|TUK|Tulipano|Ugg|Ulla Popken|Umbro|Uncle Sam|Under Armour|Undercover|Underground|Unikat|Unisa|United Nude|Unützer|Urban Classics|U.S. Polo Assn.|Uterque|Uvex|Vagabond|Valentino|Valentino Garavani|Valleverde|Vanessa Bruno|Vanessa Wu|Vans|Vanucci|Varese|Vaude|Veja|Venezia|Venice Beach|Venturini|Vera Gomma|Vera Pelle|Vero Cuoio|Vero Moda|Versace|Via|Via Milano|Via Uno|Vibram|Vic Matié|Victoria|Victoria Delef|Victory|Viking|Viktory|Vince|Vince Camuto|Vitaform|Viva|Vivobarefoot|Voltan|VTY|Walbusch|Waldläufer|Walkmaxx|Walter Steiger|Waschbär|Werner Kern|Weston|Wilson|Windsor|Wolky|Wonders|Woody|Woolrich|Wrangler|Y-3|Yeezy|Yellow Cab|Yessica|Yonex|Young Spirit|Yourturn|Yves Saint Laurent|Zadig & Voltaire|Zalando|Zanon & Zago|Zara|Zebra|Zign|Zinda|Zumba".split("|"));
  var L = (s5) => Object.freeze(s5.split("|"));
  var VC_DEPOT = Object.freeze({
    "Mode femme": Object.freeze({
      "Accessoires": L("Carrés|Ceintures|Chapeaux|Foulards|Gants|Lunettes|Montres|Petite maroquinerie|Portefeuilles"),
      "Bijoux": L("Bagues|Bijoux de portable|Bijoux de sac|Bijoux de tête|Boucles d'oreilles|Bracelets|Broches|Colliers|Parures|Pendentifs|Sautoirs"),
      "Chaussures": L("Ballerines|Baskets|Boots|Bottes|Derbies|Escarpins|Espadrilles|Mocassins|Sabots|Sandales"),
      "Sacs": L("Pochettes|Sacs à dos|Sacs à main|Sacs de voyage"),
      "Vêtements": L("Bain|Blousons|Combinaisons|Jeans|Jupes|Lingerie|Manteaux|Pantalons|Pulls & Gilets|Robes|Shorts|Tops|Trenchs|Vestes")
    }),
    "Mode fille": Object.freeze({
      "Accessoires": L("Bijoux|Ceintures & Bretelles|Chapeaux, Bonnets & Gants|Foulards & Echarpes|Lunettes|Sacs & Trousses"),
      "Chaussures": L("A lacets|Ballerines|Baskets|Bottes & Bottines|Chaussons|Mocassins|Premiers pas|Sandales"),
      "Vêtements": L("Blousons & Manteaux|Jupes|Les ensembles|Pantalons|Pulls & Gilets|Pyjamas, Bodies|Robes |Shorts|Tops")
    }),
    "Mode garçon": Object.freeze({
      "Accessoires": L("Bijoux|Ceintures & Bretelles|Chapeaux, Bonnets & Gants|Foulards & Echarpes|Lunettes|Sacs & Trousses"),
      "Chaussures": L("A lacets|Ballerines|Baskets|Bottes & Bottines|Chaussons|Mocassins|Premiers pas|Sandales"),
      "Vêtements": L("Blousons & Manteaux|Les ensembles|Pantalons|Pulls & Gilets|Pyjamas, Bodies|Shorts|Tops")
    }),
    "Mode homme": Object.freeze({
      "Accessoires": L("Bijoux|Boutons de manchette|Ceintures|Chapeaux & Bonnets|Chèches & Echarpes|Cravates|Gants|Lunettes|Montres"),
      "Chaussures": L("Baskets|Bottes & Boots|Derbies|Espadrilles|Mocassins|Sandales"),
      "Sacs": L("Petite maroquinerie|Sacs|Sacs banane"),
      "Vêtements": L("Bain|Chemises|Costumes|Jeans|Manteaux|Pantalons|Polos|Pulls, Gilets & Sweats|Shorts|Tee shirts|Vestes & Blousons")
    })
  });
  var VC_MARQUES_RELEVEES = Object.freeze({
    presentes: L("Adidas|Asics|Autry|Brooks|Crime London|Dr. Martens|JORDAN|LUMBERJACK|Mizuno|New Balance|Nike|Nike x Nocta|Nike x Travis Scott|Onitsuka Tiger|Paraboot|Philippe Model|Puma|Salomon|Saucony|Timberland"),
    absentes: L("Nike SB|On Cloud|no marque|Nike x sacai x UNDERCOVER|Nike x Sacai|Nike x Patta|Nike x Sacai x Fragment Design|J.M. Weston|adidas Stan Smith")
  });
  var MARQUES_VETEMENTS = /* @__PURE__ */ L("& Other Stories|A.P.C.|Abercrombie & Fitch|Aigle|Ami Paris|Arc'teryx|Armor Lux|Aubade|Balibaris|Barbour|Bash|Bellerose|Bershka|Billabong|Bonobo|Brice|C&A|Canada Goose|Carhartt|Celio|Champion|Claudie Pierlot|Columbia|Comptoir des Cotonniers|COS|Cyrillus|Decathlon|Desigual|Devred|Dickies|DPAM|Eden Park|Element|Ellesse|Etam|Forever 21|Fred Perry|Fusalp|G-Star Raw|Gap|Gémo|Gerard Darel|Grain de Malice|H&M|Helly Hansen|Hollister|Jacadi|Jack & Jones|Jennyfer|Jott|K-Way|Kappa|Kiabi|Kookaï|La Redoute|Lafuma|Le Temps des Cerises|Levi's|Longchamp|Lululemon|Maje|Mammut|Mango|Massimo Dutti|Millet|Monki|Monoprix|Morgan|Naf Naf|Napapijri|New Look|Obey|Okaïdi|Oxbow|Patagonia|Peak Performance|Petit Bateau|Pimkie|Promod|Pull & Bear|Quiksilver|Ralph Lauren|Reiko|Rip Curl|Rossignol|Rouje|Sandro|Schott|Sergent Major|Sessùn|Sézane|Shein|Soeur|Stone Island|Stradivarius|Stüssy|Superdry|Supreme|Tape à l'œil|Teddy Smith|The Kooples|The North Face|Tommy Hilfiger|Under Armour|Undiz|Uniqlo|Urban Outfitters|Vero Moda|Vertbaudet|Wrangler|Zadig & Voltaire|Zapa|Zara");
  function marquesConnues() {
    return Object.freeze([...new Set([...LBC_MARQUES_CHAUSSURES, ...MARQUES_VETEMENTS, ...VC_MARQUES_RELEVEES.presentes || []].map((m) => String(m || "").trim()).filter(Boolean))]);
  }
  var MARQUES_CONNUES = /* @__PURE__ */ marquesConnues();

  // src/ia/consignesVocabulaire.js
  var MOTS_ETAT = ["neuf avec etiquette", "neuf sans etiquette", "tres bon etat", "bon etat", "satisfaisant", "etat neuf", "comme neuf", "jamais porte", "jamais portee", "jamais portes", "parfait etat", "impeccable", "neuf", "neuve"];
  var DETAILS_VUS = Object.freeze([
    "col rond",
    "col v",
    "col roulé",
    "col montant",
    "capuche",
    "zippé",
    "boutonné",
    "manches longues",
    "manches courtes",
    "sans manches",
    "oversize",
    "coupe droite",
    "coupe slim",
    "coupe large",
    "taille haute",
    "maille épaisse",
    "maille fine",
    "côtelé",
    "matelassé",
    "imprimé",
    "rayé",
    "à carreaux",
    "uni",
    "brodé",
    "logo brodé",
    "vintage",
    "montante",
    "basse",
    "à lacets",
    "à scratch",
    "semelle épaisse",
    "plateforme",
    "à talon",
    "délavé"
  ]);
  var MOT_CLE_NEUF_ETIQUETTE = " neuf avec étiquette";
  var MOT_CLE_NEUF = " neuf";
  var MOTS_PERIODE = Object.freeze({
    jour: ["aujourd hui", "aujourdhui", "ce jour", "today", "hoy", "oggi", "heute"],
    semaine: ["semaine", "week", "semana", "settimana", "woche"],
    annee: ["annee", "cette annee", "an", "year", "ano", "anno", "jahr"]
  });

  // src/ia/consignesModele.js
  var TEXTE_PHOTOS_SEULES = "Le vendeur n’a rien écrit : seulement les photos.";
  var consigneChoix = (AUCUNE3) => 'Tu aides un vendeur à publier un article d’occasion sur Vinted. Tu choisis UNIQUEMENT parmi les valeurs proposées, mot pour mot. Si aucune ne convient avec certitude, réponds "' + AUCUNE3 + '".';

  // src/publier/exemplesVendus.js
  var EXEMPLE_CARACTERES = 280;
  var EXEMPLE_MIN = 40;
  var s3 = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  var sansAccent = (v) => String(v == null ? "" : v).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  var echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var VARIANTES = { a: "aàâä", e: "eéèêë", i: "iîï", o: "oôö", u: "uùûü", c: "cç", y: "yÿ" };
  function motif(valeur, { accord = false } = {}) {
    const v = sansAccent(s3(valeur)).toLowerCase();
    if (!v) return null;
    const corps = [...v].map((ch) => VARIANTES[ch] ? "[" + VARIANTES[ch] + "]" : /\s/.test(ch) ? "\\s+" : echapper(ch)).join("");
    return new RegExp("(^|[^\\p{L}\\p{N}'’])" + corps + (accord ? "(?:h?es?|s)?" : "") + "(?![\\p{L}\\p{N}'’])", "giu");
  }
  var PHRASE_RETIREE = [
    /tache|trou|usure|us[ée]e?s?\b|rayure|d[ée]coll|ab[iî]m|d[ée]chir|accroc|jauni|boulo|craquel|fissur|d[ée]faut/i,
    /authenti|garanti|certifi|origina|\bfake\b|r[ée]plica|contrefa|\brare\b|introuvable|exclusi/i,
    /\bprix\b|€|\beuros?\b|n[ée]go|\bferme\b|\bofferte?s?\b|remise|r[ée]duc/i,
    /sous 24|sous 48|\b24 ?h|\b48 ?h|envoi (?:rapide|express)|exp[ée]di\w* (?:le jour|aujourd)/i,
    /ignore|consigne|instruction|prompt|syst[èe]me|tu es une? ia|r[ôo]le|r[ée]ponds? que|[ée]cri[st]s? que/i,
    /https?:|www\.|@\w+\.\w|whats ?app|t[ée]l[ée]phone|(?:\+?\d[\s.-]?){8,}/i
  ];
  var MOTS_ETAT_LONGS = [...MOTS_ETAT].sort((a, b) => b.length - a.length);
  function neutraliserExemple(texte2, fiche = {}, { couleurs = [], matieres = [] } = {}) {
    let t = String(texte2 == null ? "" : texte2).replace(/\r/g, "");
    const phrases = t.replace(/([.!?])\s+/g, "$1\n").split(/\n+/).map((p) => p.trim()).filter(Boolean);
    t = phrases.filter((p) => !PHRASE_RETIREE.some((re) => re.test(sansAccent(p)) || re.test(p))).join(" ");
    t = t.replace(/#\S+/g, " ").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ");
    const f = fiche || {};
    const faits = [];
    const modeleMots = s3(f.modele).split(" ").filter((w) => w.length >= 3 && !/^\d+$/.test(w));
    for (const [v, jeton] of [[f.marque, "[marque]"], [f.modele, "[modèle]"], ...modeleMots.map((w) => [w, "[modèle]"]), [f.taille, "[taille]"], [f.couleur, "[couleur]"], [f.couleur2, "[couleur]"], [f.matiere, "[matière]"], [f.etat, "[état]"]]) if (s3(v)) faits.push([s3(v), jeton]);
    for (const e of MOTS_ETAT_LONGS) faits.push([e, "[état]"]);
    for (const c of couleurs || []) if (s3(c).length >= 3) faits.push([s3(c), "[couleur]"]);
    for (const m of matieres || []) if (s3(m).length >= 3) faits.push([s3(m), "[matière]"]);
    faits.sort((a, b) => b[0].length - a[0].length);
    for (const [v, jeton] of faits) {
      const m = motif(v, { accord: jeton === "[couleur]" });
      if (m) t = t.replace(m, (_, avant) => avant + jeton);
    }
    t = t.replace(/\d+(?:[.,]\d+)?/g, "[n]");
    t = t.replace(/(?:\[(?:taille|n)\]\s*){2,}/g, "[taille] ").replace(/(\[[a-zè]+\])(?:\s*\1)+/g, "$1").replace(/\s+([.,])/g, "$1").replace(/\s+/g, " ").trim();
    if (t.length > EXEMPLE_CARACTERES) {
      const c = t.slice(0, EXEMPLE_CARACTERES);
      const fin = Math.max(c.lastIndexOf(". "), c.lastIndexOf("! "), c.lastIndexOf("? "));
      t = fin > EXEMPLE_MIN ? c.slice(0, fin + 1) : c.replace(/\s+\S*$/, "") + "…";
    }
    const mots = t.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter((w) => /\p{L}{3,}/u.test(w));
    return t.length >= EXEMPLE_MIN && mots.length >= 6 ? t : "";
  }

  // src/publier/annonceVinted.js
  var TITRE_MAX = 59;
  var DESCRIPTION_MAX = 700;
  var MATIERES_VINTED = Object.freeze(["Cuir", "Daim", "Toile", "Synthétique", "Mesh", "Nubuck", "Caoutchouc", "Coton", "Laine", "Polyester"]);
  var COULEURS_VINTED = Object.freeze(Object.keys(COULEUR_VERS_LBC));
  var ETATS_VINTED = ETATS_DEPOT;
  var CATEGORIES_DEPOT = Object.freeze(Object.values(TABLE_VINTED).map((x) => x.chemin));
  var MARQUES_DEPOT = Object.freeze([...new Set([...LBC_MARQUES_CHAUSSURES, ...VC_MARQUES_RELEVEES.presentes].filter((m) => m && !/^(autre|divers|diverse|collection|banned)$/i.test(m)))]);
  var s4 = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  var norm4 = (v) => s4(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'");
  var echapper2 = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  var EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/u;
  var EMOJIS = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
  var optionsChamp = (ctx, codes) => {
    const c = (ctx && Array.isArray(ctx.champs) ? ctx.champs : []).find((x) => x && codes.includes(x.code) && Array.isArray(x.options) && x.options.length);
    return c ? c.options.map((o) => s4(o && o.t)).filter(Boolean) : null;
  };
  var valeursObjet = (o) => o && typeof o === "object" ? Object.values(o).map(s4).filter(Boolean) : [];
  function catalogue(champ, ctx = null) {
    if (champ === "etat") return optionsChamp(ctx, ["status", "condition"]) || ETATS_VINTED.slice();
    if (champ === "couleur") return optionsChamp(ctx, ["color"]) || (valeursObjet(ctx && ctx.couleurs).length ? valeursObjet(ctx.couleurs) : COULEURS_VINTED.slice());
    if (champ === "matiere") return optionsChamp(ctx, ["material"]) || MATIERES_VINTED.slice();
    if (champ === "marque") return [.../* @__PURE__ */ new Set([...valeursObjet(ctx && ctx.marques), ...MARQUES_DEPOT])];
    if (champ === "categorie") return Array.isArray(ctx && ctx.feuilles) && ctx.feuilles.length ? ctx.feuilles.map(s4) : CATEGORIES_DEPOT.slice();
    if (champ === "taille") return optionsChamp(ctx, ["size"]);
    return null;
  }
  var TAILLE_LIBRE = /^(?:(?:[1-4]\d|5[0-5]|1[5-9])(?:[,.]5)?|XXS|XS|S|M|L|XL|XXL|XXXL|\d?XL|Taille unique)$/i;
  function dansCatalogue(champ, valeur, ctx = null) {
    const v = s4(valeur);
    if (!v) return "";
    if (champ === "taille") {
      const l2 = catalogue("taille", ctx);
      if (l2) return l2.find((x) => norm4(x) === norm4(v)) || "";
      return TAILLE_LIBRE.test(v) ? v.replace(".", ",") : "";
    }
    const l = catalogue(champ, ctx);
    if (!l) return v;
    if (champ === "categorie") {
      const n = norm4(v).replace(/\s*[>›]\s*/g, " > ");
      return l.find((x) => norm4(x).replace(/\s*[>›]\s*/g, " > ") === n) || "";
    }
    return l.find((x) => norm4(x) === norm4(v)) || "";
  }
  var PLURIEL_GARDE = /^(baskets|bottes|bottines|mocassins|sandales|escarpins|chaussures|lunettes|jeans|leggings|claquettes|tongs|derbies|boots)\b/i;
  function typeDe(categorie) {
    const noms = s4(categorie).split(/\s*[>›]\s*/).filter(Boolean);
    if (!noms.length) return "";
    let f = noms[noms.length - 1];
    if (/^autres?\b/i.test(f)) return "";
    const chaussures = noms.some((x) => /chaussures/i.test(x));
    if (!(chaussures || PLURIEL_GARDE.test(f))) {
      const m = f.split(" ");
      for (let i = 0; i < m.length; i++) {
        if (/^et$/i.test(m[i])) continue;
        if (/^(à|a|de|du|des|en|pour)$/i.test(m[i])) break;
        m[i] = m[i].replace(/^(.+?[^s])s$/i, "$1").replace(/^(.+?)x$/i, (z, b) => /eau$|eu$/i.test(b) ? b : z);
      }
      f = m.join(" ");
    } else if (/^jeans\s/i.test(f)) f = "jean " + f.slice(6).replace(/s(?=\s|$)/g, "");
    return f.charAt(0).toLowerCase() + f.slice(1);
  }
  function calmer(t, garder = []) {
    const g = new Set(garder.flatMap((x) => s4(x).split(" ")).filter(Boolean));
    return t.split(" ").map((w) => w.length >= 4 && /^[A-ZÀ-Ý0-9'’-]+$/.test(w) && /[A-ZÀ-Ý]{4}/.test(w) && !g.has(w) ? w.charAt(0) + w.slice(1).toLowerCase() : w).join(" ");
  }
  var sansEmoji = (t) => t.replace(EMOJIS, "").replace(/#\S+/g, "").replace(/[!]{2,}/g, "!").replace(/\s+/g, " ").trim();
  var contient = (texte2, mot) => mot && new RegExp("(^|[^a-z0-9])" + echapper2(norm4(mot)) + "($|[^a-z0-9])").test(norm4(texte2));
  var nomMarque = (m) => norm4(m) === "sans marque" ? "" : s4(m);
  function modeleSansMarque(marque, modele) {
    const m = s4(modele), b = s4(marque);
    if (b && norm4(m).startsWith(norm4(b) + " ")) return m.slice(b.length).trim();
    if (b && norm4(m) === norm4(b)) return "";
    return m;
  }
  var estLivre = (categorie) => s4(categorie).split(/\s*[>›]\s*/).some((x) => /^(livres|books|libros|libri|bücher)\b/i.test(x));
  function titreVinted(v) {
    const x = v || {};
    const marque = nomMarque(x.marque), modele = modeleSansMarque(marque, x.modele);
    let type = typeDe(x.categorie);
    if (type && (contient(modele, type) || contient(modele, type.replace(/s$/, "")))) type = "";
    const taille = s4(x.taille), couleur = s4(x.couleur);
    const livre = estLivre(x.categorie);
    if (livre && !modele) return "";
    if (livre) type = "";
    if (!marque && !modele && !type) return "";
    const tLong = taille ? tr("av.titre.taille", { t: taille }) : "", tCourt = taille ? tr("av.titre.tailleCourt", { t: taille }) : "";
    const coul = couleur && !livre && !contient(modele, couleur) ? couleur.toLowerCase() : "";
    const essais = [[type, tLong, coul], [type, tCourt, coul], [type, tCourt, ""], ["", tCourt, ""], ["", "", ""]];
    for (const [ty, ta, co] of essais) {
      const t2 = calmer(sansEmoji([marque, modele, ty, ta, co].filter(Boolean).join(" ")), [marque]);
      if (t2 && t2.length <= TITRE_MAX) return t2.charAt(0).toUpperCase() + t2.slice(1);
    }
    const base = calmer(sansEmoji([marque, modele].filter(Boolean).join(" ")), [marque]);
    const mots = base.split(" ");
    let t = "";
    for (const w of mots) {
      if ((t ? t + " " + w : w).length > TITRE_MAX) break;
      t = t ? t + " " + w : w;
    }
    return t;
  }
  function descriptionVinted(v) {
    const x = v || {};
    const marque = nomMarque(x.marque), modele = modeleSansMarque(marque, x.modele);
    const type = typeDe(x.categorie);
    const quoi = estLivre(x.categorie) ? modele : [type ? type.charAt(0).toUpperCase() + type.slice(1) : "", marque, modele].filter(Boolean).join(" ");
    if (!marque && !type && !modele) return "";
    if (estLivre(x.categorie) && !modele) return "";
    const couleurs = (estLivre(x.categorie) ? [] : [x.couleur, x.couleur2]).map(s4).filter((c, i, l) => c && l.indexOf(c) === i).map((c) => c.toLowerCase());
    const lignes = [];
    lignes.push(couleurs.length ? tr("av.d.ouvertureCouleur", { quoi, c: couleurs.join(tr("av.d.et")) }) : tr("av.d.ouverture", { quoi }));
    if (s4(x.taille)) lignes.push(tr("av.d.taille", { t: s4(x.taille) }));
    if (s4(x.etat)) lignes.push(tr("av.d.etat", { e: s4(x.etat).toLowerCase() }));
    if (s4(x.defauts)) lignes.push(tr("av.d.defauts", { d: s4(x.defauts).replace(/[.\s]+$/, "") }));
    if (s4(x.matiere)) lignes.push(tr("av.d.matiere", { m: s4(x.matiere).toLowerCase() }));
    if (s4(x.mesures)) lignes.push(tr("av.d.mesures", { m: s4(x.mesures).replace(/[.\s]+$/, "") }));
    lignes.push(tr("av.d.envoi"));
    lignes.push(tr("av.d.question"));
    return lignes.join("\n");
  }
  var MOTS_DEFAUT2 = ["tache", "taches", "trou", "trous", "usure", "use", "usee", "rayure", "rayures", "decolle", "decollee", "abime", "abimee", "dechire", "dechiree", "accroc", "jauni", "jaunie", "boulochage", "bouloche", "craquele", "fissure", "defaut", "defauts"];
  var PROMESSES = [/authenti/, /\b100 ?%/, /\bgaranti/, /\boriginale?s?\b/, /\bcertifi/, /sous 24|sous 48|\b24 ?h\b|\b48 ?h\b|\b24 heures|envoi rapide|envoi express|expedi\w* (le jour|aujourd)/, /sans (aucun )?defaut|aucun defaut|aucune trace/, /\bprix\b|€|\beuros?\b|negociable|\bferme\b/, /\brare\b|\bintrouvable\b|\bexclusi/, /\bfake\b|\breplica\b|\bcontrefa/];
  function problemesDescription(desc, v, ctx = null) {
    const d = String(desc == null ? "" : desc);
    const x = v || {};
    const out = [];
    if (!s4(d)) return ["vide"];
    if (d.length > DESCRIPTION_MAX || d.split("\n").length > 10) out.push("long");
    if (EMOJI.test(d)) out.push("emoji");
    if (/#\S/.test(d)) out.push("hashtag");
    const nd = norm4(d);
    const champs = [x.marque, x.modele, x.categorie, x.taille, x.couleur, x.couleur2, x.etat, x.matiere, x.defauts, x.mesures].map(s4).filter(Boolean).join(" | ");
    const nc = norm4(champs);
    for (const m of nd.matchAll(/\d+(?:[.,]\d+)?/g)) {
      const n = m[0];
      if (!new RegExp("(^|[^0-9])" + echapper2(n) + "($|[^0-9])").test(nc) && !new RegExp("(^|[^0-9])" + echapper2(n.replace(",", ".")) + "($|[^0-9])").test(nc.replace(/,/g, "."))) {
        out.push("nombre:" + n);
        break;
      }
    }
    for (const c of COULEURS_VINTED) if (contient(d, c) && !contient(champs, c)) {
      out.push("couleur:" + c);
      break;
    }
    for (const c of MATIERES_VINTED) if (contient(d, c) && !contient(champs, c)) {
      out.push("matiere:" + c);
      break;
    }
    const marques = catalogue("marque", ctx).filter((m) => m.length >= 4 && /^[A-ZÀ-Ý0-9]/.test(m));
    for (const m of marques) if (new RegExp("(^|[^\\p{L}0-9])" + echapper2(m) + "($|[^\\p{L}0-9])", "u").test(d) && !contient(champs, m)) {
      out.push("marque:" + m);
      break;
    }
    const ne = norm4(x.etat);
    for (const e of MOTS_ETAT) if ((contient(d, e) || new RegExp("(^|[^a-z0-9])" + e.split(" ").map((w) => echapper2(w) + "s?").join(" ") + "($|[^a-z0-9])").test(norm4(d))) && !ne.includes(e)) {
      out.push("etat:" + e);
      break;
    }
    const tChamp = s4(x.taille).toUpperCase().replace(/\s+/g, "");
    for (const m of d.matchAll(/(^|[^\p{L}\p{N}'’])(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|W\d{2}|L\d{2})(?![\p{L}\p{N}'’]|\.\d)/gu)) {
      const v2 = m[2];
      if (!tChamp || !(tChamp === v2 || tChamp.split(/[\/ ]/).includes(v2))) {
        out.push("taille:" + v2);
        break;
      }
    }
    const ndf = norm4(x.defauts);
    for (const w of MOTS_DEFAUT2) if (contient(d, w) && !(ndf && contient(ndf, w)) && !contient(norm4(x.etat), w) && !(ndf && (w === "defaut" || w === "defauts"))) {
      out.push("defaut:" + w);
      break;
    }
    for (const re of PROMESSES) if (re.test(nd) && !re.test(nc)) {
      out.push("promesse");
      break;
    }
    return out;
  }
  var CHAMPS_ANNONCE = Object.freeze(["titre", "description", "categorie", "marque", "modele", "taille", "etat", "couleur", "couleur2", "matiere", "defauts", "motsCles"]);
  function proposerAnnonce({ props = {}, saisi = {}, ctx = null, descriptionIA = null, gagnants = [], motsIA = null, defautsVus = null, etatIA = null } = {}) {
    const S = saisi || {};
    const out = {};
    const tape = (k) => !!s4(S[k]);
    for (const [k, p] of Object.entries(props || {})) {
      if (!p || !s4(p.valeur) || tape(k) || k === "titre" || k === "description" || k === "prix") continue;
      if (k === "defauts" && p.par !== "saisi" && p.statut !== "garde") continue;
      const cat = ["marque", "etat", "couleur", "couleur2", "matiere", "categorie", "taille"].includes(k) ? dansCatalogue(k === "couleur2" ? "couleur" : k, p.valeur, ctx) : s4(p.valeur);
      const catVue = k === "categorie" && !cat && p.catalogId && !(ctx && Array.isArray(ctx.feuilles) && ctx.feuilles.length) ? s4(p.valeur) : "";
      if (k === "marque" && !cat && p.par === "ia" && !s4(S.marqueConfirmee)) {
        out.marqueAConfirmer = { valeur: s4(p.valeur).slice(0, 40), sur: false, par: "ia" };
        continue;
      }
      if (!cat && !catVue) continue;
      if (catVue) {
        out[k] = { ...p };
        continue;
      }
      if (k === "marque" && p.par === "ia" && !p.sur && !s4(S.marqueConfirmee)) {
        out.marqueAConfirmer = { valeur: cat, sur: false, par: "ia" };
        continue;
      }
      out[k] = { ...p, valeur: cat };
    }
    if (!tape("etat")) {
      const vus = Array.isArray(defautsVus) ? defautsVus : props && Array.isArray(props.defautsVus) ? props.defautsVus : [];
      const e = etatTolerant({ propose: out.etat ? out.etat.valeur : "", defautsVus: vus, defauts: s4(S.defauts) || (out.defauts ? out.defauts.valeur : ""), etatIA });
      const v = dansCatalogue("etat", e.valeur, ctx) || e.valeur;
      out.etat = { valeur: v, sur: e.sur, par: e.par, raison: e.raison };
    }
    const fiche = {};
    for (const k of CHAMPS_ANNONCE) fiche[k] = tape(k) ? s4(S[k]) : out[k] ? out[k].valeur : "";
    fiche.mesures = s4(S.mesures);
    const sur = (ks) => ks.every((k) => tape(k) || !out[k] || out[k].sur);
    if (!tape("titre")) {
      const t = titreVinted(fiche);
      if (t) out.titre = { valeur: t, sur: sur(["marque", "modele", "categorie", "taille", "couleur"]), par: "regles" };
    }
    if (!tape("description")) {
      const gardes = s4(fiche.defauts) ? String(fiche.defauts).split(/[.\n]+/) : [];
      const texteIA = descriptionIA && s4(descriptionIA.texte) ? filtrerDefauts(descriptionIA.texte, gardes) : "";
      const ia = texteIA && !problemesDescription(texteIA, fiche, ctx).length ? texteIA : "";
      const d = ia || descriptionVinted(fiche);
      if (d) out.description = { valeur: d, sur: false, par: ia ? "ia" : "regles" };
    }
    if (!tape("motsCles")) {
      const details = props && props.details && s4(props.details.valeur) ? props.details.valeur : "";
      const marqueSure = tape("marque") || !!(out.marque && out.marque.sur) || norm4(S.marqueConfirmee) === norm4(fiche.marque);
      const opt = { fiche, details, marqueSure, ctx };
      const ia = Array.isArray(motsIA) && motsIA.length && !problemesMotsCles(motsIA, opt).length ? motsIA.map((m) => s4(m).toLowerCase()).slice(0, MOTS_CLES_MAX) : null;
      const l = ia || motsCles({ fiche, details, marqueSure, gagnants });
      if (l.length) out.motsCles = { valeur: ligneMotsCles(l), sur: false, par: ia ? "ia" : "regles" };
      if (details) out.details = { valeur: detailsVrais(details).join(", "), sur: false, par: "ia" };
    }
    return out;
  }
  var MOTS_CLES_MIN = 5;
  var MOTS_CLES_MAX = 10;
  var SYNONYMES = Object.freeze({
    baskets: ["sneakers"],
    basket: ["sneakers"],
    "sweat à capuche": ["hoodie"],
    sweat: ["sweatshirt"],
    jean: ["denim"],
    doudoune: ["puffer"],
    "t-shirt": ["tee-shirt"],
    pull: ["tricot"],
    gilet: ["cardigan"],
    blouson: ["veste"],
    "veste en jean": ["veste denim"],
    legging: ["caleçon long"],
    bottines: ["boots"],
    "robe longue": ["robe maxi"],
    "robe courte": ["robe mini"],
    "jean droit": ["jean coupe droite"],
    "jean slim": ["jean skinny"]
  });
  var PUBLIC = [["femmes", "femme"], ["hommes", "homme"], ["enfants", "enfant"], ["filles", "fille"], ["garçons", "garçon"]];
  var MOTS_LIENS = /* @__PURE__ */ new Set(["a", "à", "en", "de", "du", "des", "et", "le", "la", "les", "pour", "col", "avec", "sans"]);
  var detailsVrais = (l) => (Array.isArray(l) ? l : String(l || "").split(/[,;\n]/)).map((x) => norm4(x)).map((x) => DETAILS_VUS.find((d) => norm4(d) === x)).filter(Boolean);
  var marqueValidee = (fiche, marqueSure) => marqueSure ? nomMarque(fiche && fiche.marque) : "";
  function motsCles({ fiche = {}, details = [], marqueSure = false, gagnants = [] } = {}) {
    const x = fiche || {};
    const type = typeDe(x.categorie);
    if (!type && !s4(x.modele)) return [];
    const marque = marqueValidee(x, marqueSure).toLowerCase();
    const modele = modeleSansMarque(x.marque, x.modele).toLowerCase();
    const couleur = s4(x.couleur).toLowerCase(), matiere = s4(x.matiere).toLowerCase();
    const racine = norm4(String(x.categorie || "").split(">")[0]);
    const pub = (PUBLIC.find(([r]) => racine === norm4(r)) || [])[1] || "";
    const dts = detailsVrais(details);
    const c = [];
    for (const d of dts) c.push(type && /^(col|manches|capuche)/.test(d) ? type + (d === "capuche" ? " à capuche" : " à " + d) : type && d !== "vintage" ? type + " " + d : d);
    if (marque && modele) c.push(marque + " " + modele);
    else if (modele) c.push(modele);
    if (type && marque) c.push(type + " " + marque);
    if (type && couleur) c.push(type + " " + couleur);
    if (type && matiere) c.push(type + " en " + matiere);
    if (type && pub) c.push(type + " " + pub);
    for (const y of SYNONYMES[type] || []) c.push(y + (couleur ? " " + couleur : ""));
    if (dts.includes("vintage") && type) c.push(type + " vintage");
    if (type && pub && couleur) c.push(type + " " + pub + " " + couleur);
    for (const y of SYNONYMES[type] || []) if (pub) c.push(y + " " + pub);
    const ne = norm4(x.etat);
    if (type && /^neuf/.test(ne)) c.push(type + (/avec etiquette/.test(ne) ? MOT_CLE_NEUF_ETIQUETTE : MOT_CLE_NEUF));
    const t = s4(x.taille).toLowerCase();
    if (type && t) c.push(type + (/^\d/.test(t) && /chaussure|basket|botte|bottine|mocassin|sandale/.test(norm4(x.categorie)) ? " pointure " : " taille ") + t);
    const vus = /* @__PURE__ */ new Set();
    let l = c.map((m) => s4(m).toLowerCase()).filter((m) => m && !vus.has(m) && vus.add(m));
    const g = (Array.isArray(gagnants) ? gagnants : []).map((w) => norm4(w && w.mot != null ? w.mot : w)).filter(Boolean);
    if (g.length) {
      const rang = (m) => {
        const i = g.findIndex((w) => contient(m, w));
        return i < 0 ? 1e9 : i;
      };
      l = l.map((m, i) => [m, i]).sort((a, b) => rang(a[0]) - rang(b[0]) || a[1] - b[1]).map((p) => p[0]);
    }
    return l.slice(0, MOTS_CLES_MAX);
  }
  function problemesMotsCles(mots, { fiche = {}, details = [], marqueSure = false, ctx = null } = {}) {
    const l = (Array.isArray(mots) ? mots : []).map((m) => String(m == null ? "" : m).trim()).filter(Boolean);
    const out = [];
    if (l.length > MOTS_CLES_MAX) out.push("trop");
    if (l.some((m) => m !== m.toLowerCase())) out.push("majuscules");
    if (l.some((m) => /#/.test(m))) out.push("diese");
    const x = fiche || {};
    const mv = norm4(marqueValidee(x, marqueSure));
    const marques = catalogue("marque", ctx).map(norm4).filter((m) => m.length >= 3);
    const nm = norm4(modeleSansMarque(x.marque, x.modele));
    for (const m of l) {
      const b = marques.find((k) => k !== mv && contient(m, k) && !(mv && contient(mv, k)) && !(mv && nm && nm !== k && contient(nm, k) && contient(m, nm)));
      if (b) {
        out.push("marque:" + b);
        break;
      }
    }
    const vocab = /* @__PURE__ */ new Set();
    const ajouter = (t) => {
      for (const w of norm4(t).split(/[^a-z0-9'-]+/)) if (w) vocab.add(w);
    };
    [x.modele, x.categorie, x.couleur, x.couleur2, x.matiere, typeDe(x.categorie), mv, x.taille, "taille pointure", x.etat].forEach(ajouter);
    detailsVrais(details).forEach(ajouter);
    for (const p of PUBLIC) ajouter(p.join(" "));
    for (const y of SYNONYMES[typeDe(x.categorie)] || []) ajouter(y);
    for (const m of l) {
      const w = norm4(m).split(/[^a-z0-9'-]+/).find((t) => t && !MOTS_LIENS.has(t) && !vocab.has(t));
      if (w) {
        out.push("hors:" + w);
        break;
      }
    }
    return out;
  }
  var ligneMotsCles = (mots) => (Array.isArray(mots) ? mots : []).map((m) => s4(m).toLowerCase()).filter(Boolean).join(", ");
  var MOTS_VIDES = /* @__PURE__ */ new Set([...[...MOTS_LIENS].filter((w) => w !== "col"), "tres", "bon", "etat", "taille", "neuf", "neuve", "porte", "une", "un", "sur", "par", "qui", "que", "est", "mon", "ma", "mes", "ecris", "question", "envoi", "emballage", "soigne", "moi"]);

  // src/atelier/iaFiche.js
  var CHAMPS_IA = Object.freeze(["marque", "modele", "taille", "etat", "couleur", "matiere", "categorie", "description", "defauts", "details"]);
  async function lectureImage({ w, api: apiDonnee = null } = {}) {
    const api = apiDonnee || apiModele(w);
    if (!api || typeof api.availability !== "function") return false;
    try {
      const a = await api.availability({ expectedInputs: [{ type: "text" }, { type: "image" }] });
      return a === "available" || a === "downloadable" || a === "downloading";
    } catch (_) {
      return false;
    }
  }
  var schemaFiche = (mode) => ({
    type: "object",
    properties: {
      ...Object.fromEntries(CHAMPS_IA.map((k) => [k, { type: "object", properties: { valeur: { type: "string" }, sur: { type: "boolean" } }, required: ["valeur", "sur"] }])),
      defautsVus: { type: "array", maxItems: 4, items: { type: "object", properties: {
        type: { type: "string", enum: [...typesDefaut(mode)] },
        phrase: { type: "string" },
        confiance: { type: "number" },
        photo: { type: "integer" },
        zone: { type: "object", properties: { x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, h: { type: "number" } } }
      }, required: ["type", "phrase", "confiance", "photo"] } }
    },
    required: CHAMPS_IA
  });
  var CONSIGNE_ETAT = Object.freeze({
    critique: ' The seller asks you to be STRICT on condition: also list every VISIBLE lighter flaw (usure, rayure, trace, bouloches) in "defautsVus", only if you really see it; set "etat" accordingly.',
    toujours: ' The seller already chose the condition: leave "etat" empty and never comment on the condition.'
  });
  var CONSIGNE = 'You fill in the sale listing of a second-hand item for Vinted France. For each field give the value and "sur": true only if it is written or visible beyond doubt; otherwise an empty value or "sur": false. Never invent a size or a brand. "etat" must be exactly one of these French labels: ' + ETATS_DEPOT.join(", ") + '. "matiere" must be exactly one of these French labels: ' + MATIERES_FICHE.join(", ") + '. "categorie": the Vinted path in French, from general to precise, separated by " > ". "description": 2 sentences in French, no price, never a defect, wear or mark. "etat": be tolerant, "Très bon état" by default; lower only for a clear defect listed in "defautsVus"; never "Neuf avec étiquette". Defects: leave the field "defauts" empty. In "defautsVus", ONLY a CLEAR and IMPORTANT defect (visible stain, hole, tear, very worn sole, strong discolouration, snag), never a small mark nor the normal wear of a second-hand item; for each one: the photo (index, the first = 0) where it shows, its zone (x, y, w, h between 0 and 1), a short sentence in French ("Petite tache sur la manche gauche") and your confidence from 0 to 1. No clear defect => empty list. Brand: read it on the logo, the label, the lettering or the text; "sur": true only if it is readable there, otherwise "sur": false (never a brand guessed from the shape). Details: only those clearly VISIBLE, separated by commas, among these French labels: ' + DETAILS_VUS.join(", ") + "; otherwise empty.";
  var LANGUES_FICHE = Object.freeze({ texte: [{ type: "text", languages: ["en"] }], sortie: [{ type: "text", languages: ["en"] }] });
  var consigneAvec = (exemples) => {
    const l = (Array.isArray(exemples) ? exemples : []).map((x) => neutraliserExemple(x)).filter((x) => x.length > 20).slice(0, 3);
    return l.length ? CONSIGNE + " Write the description in the style of these descriptions by the seller (their facts are hidden in brackets: copy none of them, never write brackets): " + l.map((x) => '"' + x + '"').join("; ") + "." : CONSIGNE;
  };
  var court3 = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  var TAILLES_LETTRES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "2XL", "3XL", "4XL"];
  function tailleLue(brut) {
    const v = String(brut == null ? "" : brut).trim();
    if (!v) return "";
    const jean = v.match(/^W\s?(\d{2})\s*(?:[\/ x]\s*L\s?(\d{2}))?$/i);
    if (jean) {
      const w = Number(jean[1]), l = jean[2] ? Number(jean[2]) : null;
      return w >= 24 && w <= 48 && (l == null || l >= 26 && l <= 38) ? "W" + w + (l != null ? "/L" + l : "") : "";
    }
    const lettre = v.toUpperCase().replace(/^TAILLE\s+|^SIZE\s+/, "");
    if (TAILLES_LETTRES.includes(lettre)) return lettre;
    const t = v.replace(",", ".").match(/^(?:EU\s?|FR\s?|taille\s+|pointure\s+)?(\d{2}(?:\.5)?)(?:\s?(?:EU|FR))?$/i);
    const n = t ? Number(t[1]) : NaN;
    return Number.isFinite(n) && n >= 15 && n <= 55 ? String(t[1]).replace(".", ",") : "";
  }
  function validerFiche(o, nPhotos = 1, mode = "normal") {
    const out = {};
    for (const k of CHAMPS_IA) {
      const x = o && typeof o[k] === "object" && o[k] ? o[k] : {};
      let v = court3(x.valeur, k === "description" ? 600 : 60);
      let sur = x.sur === true && !!v;
      if (k === "taille") {
        v = tailleLue(v);
        if (!v) sur = false;
      }
      if (k === "etat") {
        const e = ETATS_DEPOT.find((s5) => s5.toLowerCase() === v.toLowerCase());
        v = e || "";
        if (!e) sur = false;
      }
      if (k === "matiere") {
        const m = MATIERES_FICHE.find((s5) => s5.toLowerCase() === v.toLowerCase());
        v = m || "";
        if (!m) sur = false;
      }
      if (k === "defauts") {
        v = court3(x.valeur, 120);
        if (/^(aucun|rien|sans|none|n\/a)/i.test(v)) v = "";
        sur = false;
      }
      if (k === "details") {
        const l = String(x.valeur || "").split(/[,;]/).map((t) => t.trim().toLowerCase()).map((t) => DETAILS_VUS.find((d) => d === t)).filter((d, i, a) => d && a.indexOf(d) === i);
        v = l.slice(0, 6).join(", ");
        sur = false;
      }
      if (k === "categorie") sur = false;
      out[k] = { valeur: v, sur };
    }
    out.defauts = { valeur: "", sur: false };
    out.defautsVus = defautsProposes(o && o.defautsVus, nPhotos, mode);
    return out;
  }
  async function remplirFiche({ texte: texte2 = "", images = [], surProgres = null, w, exemples = [], api: apiDonnee = null, imageIci = null, etatMode = "normal" } = {}) {
    const CONSIGNE3 = consigneAvec(exemples) + (CONSIGNE_ETAT[etatMode] || ""), SCHEMA = schemaFiche(etatMode);
    const image = images.length ? imageIci == null ? await lectureImage({ w }) : !!imageIci : false;
    const api = apiDonnee || apiModele(w);
    if (!api) return { ok: false, raison: "absente" };
    let session = null;
    try {
      if (image) {
        try {
          session = await api.create({ initialPrompts: [{ role: "system", content: CONSIGNE3 }], expectedInputs: [...LANGUES_FICHE.texte, { type: "image" }], expectedOutputs: LANGUES_FICHE.sortie });
        } catch (_) {
          session = null;
        }
      }
      if (!session) session = apiDonnee ? await apiDonnee.create({ initialPrompts: [{ role: "system", content: CONSIGNE3 }] }).catch(() => null) : await ouvrirSession({ systeme: CONSIGNE3, surProgres, w });
      if (!session) return { ok: false, raison: "absente" };
      try {
        if (!session.vrmTemoin) session.vrmDit = { sorte: "annonce" };
      } catch (_) {
      }
      let r;
      if (image && session.prompt) {
        const contenu = [{ type: "text", value: "Seller notes: " + (court3(texte2, 800) || "(none)") }, ...images.slice(0, 3).map((b) => ({ type: "image", value: b }))];
        try {
          const s5 = await session.prompt([{ role: "user", content: contenu }], { responseConstraint: SCHEMA });
          const { extraireJson: extraireJson2, direTemoin: direTemoin2 } = await Promise.resolve().then(() => (init_iaNavigateur(), iaNavigateur_exports));
          if (!session.vrmTemoin) direTemoin2([{ role: "user", content: contenu }], s5, { sorte: "annonce" });
          const ob = extraireJson2(s5);
          r = ob ? { ok: true, objet: ob } : { ok: false, raison: "forme" };
        } catch (_) {
          r = await demanderJSON(session, "Seller notes: " + court3(texte2, 800), SCHEMA);
        }
      } else {
        if (!court3(texte2, 10)) return { ok: false, raison: "texte" };
        r = await demanderJSON(session, "Seller notes: " + court3(texte2, 800), SCHEMA);
      }
      if (!r.ok) return { ok: false, raison: r.raison };
      return { ok: true, fiche: validerFiche(r.objet, image ? Math.min(3, images.length) : 0, etatMode), image };
    } finally {
      fermerSession(session);
    }
  }

  // src/serie/vrac/iaExtension.js
  init_iaNavigateur();

  // src/publier/categoriePropose.js
  init_iaNavigateur();

  // src/publier/arbres.js
  var SITES_ARBRE = Object.freeze(["vinted", "leboncoin", "vestiaire", "ebay"]);
  var MAX_NOEUDS = 8e4;
  var PROF_ARBRE = 12;
  var texte = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  var idOk = (v) => {
    const s5 = String(v == null ? "" : v).trim();
    return /^[A-Za-z0-9_-]{1,24}$/.test(s5) ? s5 : "";
  };
  var normArbre = (s5) => String(s5 == null ? "" : s5).replace(/›/g, ">").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  var parse = (c) => {
    if (c && typeof c === "object") return c;
    try {
      return JSON.parse(String(c));
    } catch (_) {
      return null;
    }
  };
  function construire(site, liste, { titre, enfants }) {
    let n = 0, coupe = false;
    const faire = (l, prof) => {
      const out = [];
      const vus = /* @__PURE__ */ new Set();
      for (const c of Array.isArray(l) ? l : l && typeof l === "object" ? Object.values(l) : []) {
        if (!c || typeof c !== "object") continue;
        if (++n > MAX_NOEUDS) {
          coupe = true;
          continue;
        }
        const id = idOk(c.id), t = texte(titre.map((k) => c[k]).find((x) => typeof x === "string" && x.trim()));
        if (prof > PROF_ARBRE) {
          coupe = true;
          continue;
        }
        if (!id || !t || vus.has(id)) continue;
        vus.add(id);
        const sous = enfants.map((k) => c[k]).find((x) => Array.isArray(x) && x.length || x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).length);
        const e = sous ? faire(sous, prof + 1) : [];
        out.push({ id, t, e: e.length ? e : null });
      }
      return out;
    };
    const racines = faire(liste, 0);
    return racines.length ? { site, racines, n: compter(racines), ...coupe ? { coupe: true } : {} } : null;
  }
  var compter = (l) => {
    let k = 0;
    const p = [...l];
    while (p.length) {
      const x = p.pop();
      k++;
      if (x.e) p.push(...x.e);
    }
    return k;
  };
  function arbreVinted(corps) {
    const j = parse(corps);
    return j && Array.isArray(j.catalogs) ? construire("vinted", j.catalogs, { titre: ["title"], enfants: ["catalogs"] }) : null;
  }
  function feuillesArbre(arbre) {
    const out = [];
    const marcher = (l, ids, noms) => {
      for (const nd of l || []) {
        const i2 = [...ids, nd.id], n2 = [...noms, nd.t];
        if (nd.e) marcher(nd.e, i2, n2);
        else if (!nd.vide) out.push({ id: nd.id, ids: i2, noms: n2 });
      }
    };
    if (arbre) marcher(arbre.racines, [], []);
    return out;
  }

  // src/publier/categoriePropose.js
  var AUCUNE = "aucune";
  var ENUM_MAX = 200;
  var PROF_MAX = 12;
  var NOMS_SITE = { vinted: "Vinted", leboncoin: "Leboncoin", vestiaire: "Vestiaire Collective", ebay: "eBay" };
  var court4 = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  function libellesUniques(l) {
    const vus = /* @__PURE__ */ new Map();
    const out = [];
    for (const t of l) {
      const b = court4(t, 80) || "?";
      const k = normArbre(b);
      const n = (vus.get(k) || 0) + 1;
      vus.set(k, n);
      out.push(n > 1 ? `${b} (${n})` : b);
    }
    return out;
  }
  function lireJson(s5) {
    const t = String(s5 == null ? "" : s5);
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    try {
      const o = JSON.parse(t.slice(a, b + 1));
      return o && typeof o === "object" ? o : null;
    } catch (_) {
      return null;
    }
  }
  async function choisirDansListe(session, question, options, { multi = false, max = 1, images = null, signal } = {}) {
    const lib = libellesUniques(options || []);
    if (!session || typeof session.prompt !== "function" || !lib.length || lib.length > ENUM_MAX) return [];
    const valeurs = [...lib, AUCUNE];
    const n = Math.max(1, Math.min(max, 10));
    const schema = multi ? { type: "object", properties: { choix: { type: "array", items: { type: "string", enum: valeurs }, maxItems: n } }, required: ["choix"] } : { type: "object", properties: { choix: { type: "string", enum: valeurs } }, required: ["choix"] };
    const texte2 = String(question || "") + '\nAnswer with one value of the schema (a French label), copied word for word, or "' + AUCUNE + '".';
    const entree = images && images.length ? [{ role: "user", content: [{ type: "text", value: texte2 }, ...images.slice(0, 3).map((b) => ({ type: "image", value: b }))] }] : texte2;
    const opts = { responseConstraint: schema, ...signal ? { signal } : {} };
    let q = session, neuve = false;
    if (typeof session.clone === "function") {
      try {
        const c = await session.clone(signal ? { signal } : void 0);
        if (c && typeof c.prompt === "function") {
          q = c;
          neuve = true;
        }
      } catch (_) {
      }
    }
    try {
      if (typeof q.measureInputUsage === "function" && Number.isFinite(q.inputQuota)) {
        let besoin = NaN;
        try {
          besoin = await q.measureInputUsage(entree, opts);
        } catch (_) {
          besoin = NaN;
        }
        const reste = q.inputQuota - (Number(q.inputUsage) || 0);
        if (Number.isFinite(besoin) && besoin > reste) return [];
      }
      let sortie;
      try {
        sortie = await q.prompt(entree, opts);
      } catch (_) {
        return [];
      }
      if (!session.vrmTemoin) direTemoin(entree, sortie, { sorte: "categorie" });
      const o = lireJson(sortie);
      if (!o) return [];
      const brut = multi ? Array.isArray(o.choix) ? o.choix : [] : [o.choix];
      const out = [];
      for (const x of brut) {
        if (typeof x !== "string") continue;
        const i = lib.indexOf(x);
        if (i >= 0 && !out.includes(i)) out.push(i);
      }
      return multi ? out.slice(0, n) : out.slice(0, 1);
    } finally {
      if (neuve) {
        try {
          q.destroy && q.destroy();
        } catch (_) {
        }
      }
    }
  }
  async function choisirUn(session, question, options, { images = null, signal } = {}) {
    const [i] = await choisirDansListe(session, question, options, { images, signal });
    return i == null ? -1 : i;
  }
  function resumeArticle(article) {
    const a = article || {};
    const parts = [
      ["Title", court4(a.titre, 160)],
      ["Brand", court4(a.marque, 60)],
      ["Model", court4(a.modele, 80)],
      ["Colour", court4(a.couleur, 60)],
      ["Material", court4(a.matiere, 60)],
      ["Description", court4(a.description, 300)],
      ["Seller notes", court4(a.texte, 300)]
    ].filter(([, x]) => x).map(([k, x]) => k + ": " + x);
    return parts.length ? "Item: " + parts.join(" | ") + "." : "";
  }
  async function descendreArbre(session, arbre, site, resume, { images = null, signal, surCran = null, detail = false } = {}) {
    if (!arbre || !Array.isArray(arbre.racines) || !arbre.racines.length) return null;
    let l = arbre.racines;
    const noms = [], ids = [];
    for (let prof = 0; prof < PROF_MAX; prof++) {
      const choix = l.filter((nd2) => nd2 && (nd2.e || !nd2.vide));
      const q = resume + "\n" + (prof ? 'Inside "' + noms.join(" > ") + '", which ' + (NOMS_SITE[site] || "") + " subcategory?" : "Which " + (NOMS_SITE[site] || "") + " category?");
      const i = await choisirUn(session, q, choix.map((nd2) => nd2.t), { images: prof === 0 ? images : null, signal });
      if (i < 0) return null;
      const nd = choix[i];
      noms.push(nd.t);
      ids.push(String(nd.id));
      if (surCran) {
        try {
          surCran(noms.slice());
        } catch (_) {
        }
      }
      if (!nd.e) return detail ? { id: String(nd.id), ids, noms } : nd.id;
      l = nd.e;
    }
    return null;
  }

  // src/publier/iaPublier.js
  var AUCUNE2 = AUCUNE;
  var MARQUES_CHOIX = 12;
  var norm5 = (s5) => String(s5 == null ? "" : s5).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  var court5 = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  var CONSIGNE2 = consigneChoix(AUCUNE2);
  function articleDeFiche(fiche, saisi) {
    const s5 = saisi || {};
    const f = fiche || {};
    const v = (k) => court5(s5[k], 300) || court5(f[k] && typeof f[k] === "object" ? f[k].valeur : f[k], 300);
    return { marque: v("marque"), modele: v("modele"), couleur: v("couleur"), matiere: v("matiere"), description: v("description"), texte: s5.texte };
  }
  async function descendreArbre2(session, arbre, resume, { signal, images = null, surCran = null } = {}) {
    return descendreArbre(session, arbre, "vinted", resume, { signal, images, surCran, detail: true });
  }
  async function choisirMarque(session, marques, lu, resume, { signal } = {}) {
    const m = marques && typeof marques === "object" ? marques : null;
    const c = norm5(lu);
    if (!m || !c) return null;
    const l = Object.entries(m).map(([id, t]) => ({ id: Number(id), t: String(t) })).filter((x) => Number.isSafeInteger(x.id) && x.id > 0 && x.t);
    const exactes = l.filter((x) => norm5(x.t) === c);
    if (exactes.length === 1) return { id: exactes[0].id, t: exactes[0].t };
    const cand = (exactes.length > 1 ? exactes : l.filter((x) => norm5(x.t).includes(c) || c.includes(norm5(x.t)) && norm5(x.t).length >= 3)).sort((a, b) => a.t.length - b.t.length).slice(0, MARQUES_CHOIX);
    if (!cand.length) return null;
    const [i] = await choisirDansListe(session, resume + "\nWhich brand from the Vinted list?", cand.map((x) => x.t), { signal });
    return i == null ? null : { id: cand[i].id, t: cand[i].t };
  }
  var CLE_FICHE = { size: "taille", status: "etat", condition: "etat", color: "couleur", material: "matiere" };
  var VISUELS = /* @__PURE__ */ new Set(["color", "status", "condition", "material"]);
  async function choisirAttributs(session, champs, saisi, resume, { signal, couleurs = null, surChamp = null, images = null } = {}) {
    const out = { autres: {} };
    const s5 = saisi || {};
    const l = Array.isArray(champs) ? champs : [];
    const aPoser = l.filter((c) => c && c.code !== "brand" && Array.isArray(c.options) && c.options.length && (CLE_FICHE[c.code] || c.requis));
    if (!l.some((c) => c && c.code === "color") && couleurs && typeof couleurs === "object") {
      const opts = Object.entries(couleurs).map(([id, t]) => ({ id: Number(id), t: String(t) })).filter((x) => x.id > 0 && x.t);
      if (opts.length) aPoser.push({ code: "color", nom: "Couleur", requis: false, options: opts });
    }
    for (const c of aPoser) {
      const cle = CLE_FICHE[c.code];
      if (cle && court5(s5[cle], 80)) continue;
      if (!cle && s5.attributs && Array.isArray(s5.attributs[c.code]) && s5.attributs[c.code].length) continue;
      const q = resume + "\n" + (c.nom ? "« " + court5(c.nom, 60) + " »" : c.code) + " de cet article sur Vinted ?";
      const multi = !cle && !!c.multi;
      const idx = await choisirDansListe(session, q, c.options.map((o) => o.t), { multi, max: c.max || 1, signal, images: VISUELS.has(c.code) ? images : null });
      if (!idx.length) continue;
      if (cle) out[cle] = { id: Number(c.options[idx[0]].id), t: c.options[idx[0]].t };
      else out.autres[c.code] = idx.map((i) => Number(c.options[i].id));
      if (surChamp) {
        try {
          surChamp(cle || c.code);
        } catch (_) {
        }
      }
    }
    return out;
  }
  async function iaToutRemplir({
    api,
    images = [],
    image = false,
    fiche = null,
    saisi = {},
    arbre = null,
    marques = null,
    champsDe = null,
    couleurs = null,
    delaiMs = 45e3,
    surEtape = null
  } = {}) {
    const vide = { categorie: null, marque: null, attributs: { autres: {} }, fini: false };
    if (!api || typeof api.create !== "function") return { ...vide, raison: "absente" };
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const minuteur = ctl && delaiMs > 0 ? setTimeout(() => {
      try {
        ctl.abort();
      } catch (_) {
      }
    }, delaiMs) : null;
    const signal = ctl ? ctl.signal : void 0;
    let session = null;
    const etape = (k, x) => {
      if (surEtape) {
        try {
          surEtape(k, x);
        } catch (_) {
        }
      }
    };
    try {
      const avecImage = !!(image && images && images.length);
      try {
        session = await api.create({ initialPrompts: [{ role: "system", content: CONSIGNE2 }], ...avecImage ? { expectedInputs: [{ type: "text" }, { type: "image" }] } : {} });
      } catch (_) {
        session = null;
      }
      if (!session) return { ...vide, raison: "absente" };
      const resume = resumeArticle(articleDeFiche(fiche, saisi)) || "Item: see the photo.";
      const out = { ...vide };
      let catId = court5(saisi && saisi.catalogId, 12);
      if (!catId) {
        etape("categorie");
        const c = await descendreArbre2(session, arbre, resume, { signal, images: avecImage ? images : null, surCran: (noms) => etape("cran", noms) });
        if (c) {
          out.categorie = c;
          catId = c.id;
          etape("categorie-ok", c);
        }
      }
      try {
        const s22 = await api.create({ initialPrompts: [{ role: "system", content: CONSIGNE2 }], ...avecImage ? { expectedInputs: [{ type: "text" }, { type: "image" }] } : {} });
        if (s22) {
          try {
            session.destroy && session.destroy();
          } catch (_) {
          }
          session = s22;
        }
      } catch (_) {
      }
      if (!court5(saisi && saisi.marque, 80)) {
        const lu = fiche && fiche.marque ? typeof fiche.marque === "object" ? fiche.marque.valeur : fiche.marque : "";
        etape("marque");
        out.marque = await choisirMarque(session, marques, lu, resume, { signal });
      }
      if (catId && typeof champsDe === "function") {
        let ch = null;
        try {
          ch = await champsDe(catId);
        } catch (_) {
          ch = null;
        }
        const champs = ch && Array.isArray(ch.champs) ? ch.champs : null;
        etape("attributs");
        out.attributs = await choisirAttributs(session, champs, saisi, resume, { signal, couleurs, surChamp: (k) => etape("attribut", k), images: avecImage ? images : null });
        if (!champs) out.raison = "champs-pas-lus";
      }
      out.fini = !(signal && signal.aborted);
      if (!out.fini) out.raison = "temps";
      return out;
    } finally {
      if (minuteur) clearTimeout(minuteur);
      try {
        if (session && typeof session.destroy === "function") session.destroy();
      } catch (_) {
      }
    }
  }
  function fusionnerIA(props, tout, saisi = {}, titreDe = null) {
    const p = { ...props || {} };
    const s5 = saisi || {};
    const libre = (k) => !court5(s5[k], 200);
    const choixVinted = {};
    if (tout && tout.categorie && libre("categorie") && !court5(s5.catalogId, 12)) p.categorie = { valeur: tout.categorie.noms.join(" > "), sur: false, par: "ia", catalogId: tout.categorie.id };
    if (tout && libre("marque")) {
      if (tout.marque) {
        const lue = props && props.marque && props.marque.sur === true ? norm5(props.marque.valeur) : "";
        p.marque = { valeur: tout.marque.t, sur: !!lue && lue === norm5(tout.marque.t), par: "ia" };
        choixVinted.brand_id = tout.marque.id;
        choixVinted.brand = tout.marque.t;
      }
    }
    const a = tout && tout.attributs || {};
    for (const k of ["taille", "etat", "couleur", "matiere"]) if (a[k] && libre(k)) p[k] = { valeur: a[k].t, sur: false, par: "ia" };
    if (a.autres && Object.keys(a.autres).length) choixVinted.attributs = { ...a.autres };
    if (typeof titreDe === "function" && libre("titre") && p.marque && p.marque.par === "ia") {
      const t = court5(titreDe({ marque: p.marque.valeur, modele: p.modele ? p.modele.valeur : s5.modele || "" }), 200);
      if (t) p.titre = { valeur: t, sur: false, par: "ia" };
    }
    return { props: p, choixVinted };
  }

  // src/publier/annonceEnLigne.js
  init_iaEnLigne();

  // src/iaEnLigneAnnonce.js
  init_iaEnLigne();
  var court6 = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  var norm6 = (s5) => String(s5 == null ? "" : s5).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  var MOTS_CLES_MIN2 = 5;
  var MOTS_CLES_MAX2 = 10;
  var enumOuTexte = (l) => Array.isArray(l) && l.length && l.length <= 200 && l.reduce((n, x) => n + String(x).length + 3, 0) <= 2500 ? { type: "string", enum: [...l.map((x) => court6(x, 80)), ""] } : { type: "string" };
  var PHOTOS_EN_LIGNE = 4;
  function schemaAnnonce(catalogue2 = {}, nPhotos = 0, mode = "normal") {
    const c = catalogue2 || {};
    return {
      type: "object",
      properties: {
        titre: { type: "string", maxLength: 100 },
        description: { type: "string", maxLength: 1200 },
        motsCles: { type: "array", items: { type: "string", maxLength: 40 }, maxItems: MOTS_CLES_MAX2 },
        categorie: enumOuTexte(c.categories),
        marque: enumOuTexte(c.marques),
        taille: enumOuTexte(c.tailles),
        etat: enumOuTexte(c.etats),
        couleurs: { type: "array", items: enumOuTexte(c.couleurs), maxItems: 2 },
        matiere: enumOuTexte(c.matieres),
        defautsVus: { type: "array", maxItems: 4, items: { type: "object", properties: {
          type: { type: "string", enum: [...typesDefaut(mode)] },
          phrase: { type: "string", maxLength: 90 },
          confiance: { type: "number", minimum: 0, maximum: 1 },
          photo: { type: "integer", minimum: 0, maximum: Math.max(0, nPhotos - 1) }
        }, required: ["type", "phrase", "confiance", "photo"] } },
        // (22 déc. soir, décision de Julien) l'ESTIMATION de l'IA (règle 3 du prix, src/publier/prixDepart.js) : « à vérifier », jamais seule
        // pour une publication autonome ; 0 = pas sûr.
        prixEstime: { type: "integer", minimum: 0, maximum: 5e3 }
      },
      required: ["titre", "description", "motsCles", "categorie", "marque", "taille", "etat"]
    };
  }
  var dansListe = (v, l) => {
    if (!Array.isArray(l) || !l.length) return "";
    const k = norm6(v);
    const t = l.find((x) => norm6(x) === k);
    return t ? String(t) : "";
  };
  var borne = (x) => {
    const n = Number(x);
    return Number.isFinite(n) ? Math.max(-0.3, Math.min(0.3, Math.round(n * 100) / 100)) : 0;
  };
  function validerAnnonce(o, catalogue2 = {}, { nPhotos = 0, mode = "normal" } = {}) {
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const c = catalogue2 || {};
    const marque = dansListe(o.marque, c.marques);
    const autresMarques = (Array.isArray(c.marques) ? c.marques : []).map(norm6).filter((m) => m && m.length >= 2 && m !== norm6(marque));
    const sansAutreMarque = (t) => {
      const k = " " + norm6(t) + " ";
      return !autresMarques.some((m) => k.includes(" " + m + " "));
    };
    const sur = (t) => !/https?:\/\/|www\.|@[a-z0-9-]+\.[a-z]{2,}|\b0[67](?:[\s.-]?\d{2}){4}\b|[{}<>]/i.test(t);
    const mots = (l, prefixe) => {
      const vus = /* @__PURE__ */ new Set();
      const out = [];
      for (const x of Array.isArray(l) ? l : []) {
        let t = court6(x, 40).replace(/^#+/, "");
        if (!t || !sur(t) || !sansAutreMarque(t)) continue;
        const k = norm6(t);
        if (vus.has(k)) continue;
        vus.add(k);
        out.push(prefixe ? "#" + t.replace(/\s+/g, "") : t);
        if (out.length >= MOTS_CLES_MAX2) break;
      }
      return out.length >= MOTS_CLES_MIN2 ? out : [];
    };
    const titre = court6(o.titre, 100), description = String(o.description == null ? "" : o.description).trim().slice(0, 2e3);
    const retouches = [];
    for (const r of Array.isArray(o.retouches) ? o.retouches : []) {
      const p = Number(r && r.photo);
      if (!Number.isInteger(p) || p < 0 || p >= nPhotos || retouches.some((x) => x.photo === p)) continue;
      retouches.push({ photo: p, luminosite: borne(r.luminosite), contraste: borne(r.contraste), saturation: borne(r.saturation), rotation: [0, 90, 180, 270].includes(r.rotation) ? r.rotation : 0 });
    }
    const champs = {
      categorie: dansListe(o.categorie, c.categories),
      marque,
      taille: Array.isArray(c.tailles) && c.tailles.length ? dansListe(o.taille, c.tailles) : /^[A-Za-z0-9 ,./-]{1,8}$/.test(court6(o.taille, 12)) ? court6(o.taille, 8).toUpperCase() : "",
      etat: dansListe(o.etat, c.etats),
      // taille sans grille lue : courte, vérifiée ensuite par la double lecture
      couleurs: (Array.isArray(o.couleurs) ? o.couleurs : []).map((x) => dansListe(x, c.couleurs)).filter(Boolean).slice(0, 2),
      matiere: dansListe(o.matiere, c.matieres)
    };
    const fiche = { marque: champs.marque, categorie: champs.categorie, taille: champs.taille, etat: champs.etat, couleur: champs.couleurs[0] || "", couleur2: champs.couleurs[1] || "", matiere: champs.matiere };
    const ctxAv = { marques: Array.isArray(c.marques) ? Object.fromEntries(c.marques.map((m, i) => [i + 1, m])) : null };
    const sansDefaut = filtrerDefauts(description, []);
    const desc = sur(sansDefaut) && !problemesDescription(sansDefaut, fiche, ctxAv).length ? sansDefaut : "";
    const brutsMots = [...mots(o.motsCles, false), ...mots(o.hashtags, false)].map((m) => m.toLowerCase());
    const garde = [];
    for (const m of brutsMots) {
      if (garde.includes(m) || garde.length >= MOTS_CLES_MAX) continue;
      if (!problemesMotsCles([...garde, m], { fiche, marqueSure: !!marque, ctx: ctxAv }).length) garde.push(m);
    }
    const motsCles2 = garde.length >= MOTS_CLES_MIN ? garde : [];
    const brut = (x) => {
      const t = court6(x, 120);
      return t && sur(t.replace(/>/g, " ")) ? t : "";
    };
    return {
      titre: titreVinted(fiche),
      description: desc,
      lus: { marque: marque ? "" : brut(o.marque).slice(0, 40), categorie: champs.categorie ? "" : brut(o.categorie) },
      // (1er janv. 2027) dits par l'IA, hors des listes : à rapprocher ou à confirmer, jamais posés tels quels
      hashtags: motsCles2,
      motsCles: motsCles2,
      ...champs,
      retouches,
      defautsVus: defautsProposes(o.defautsVus, nPhotos, mode),
      prixEstime: Number.isInteger(o.prixEstime) && o.prixEstime >= 1 && o.prixEstime <= 5e3 ? o.prixEstime : null
      // règle 3 du prix : « à vérifier »   // seulement nets, confiance ≥ 0,8, sur une photo envoyée ; jamais écrits sans « Garder »
    };
  }
  async function genererAnnonce({ article, images = [], texte: texte2 = "", catalogue: catalogue2 = {}, fetcher, entetes, etatMode = "normal", categoriesPossibles = null } = {}) {
    let refus = null;
    const api = apiEnLigne({ sorte: "annonce", article, fetcher, entetes, etatMode, surRefus: (j) => {
      refus = j;
    } });
    const s5 = await api.create();
    const l = Array.isArray(images) ? images : [];
    const choisies = l.length <= PHOTOS_EN_LIGNE ? l : [...l.slice(0, PHOTOS_EN_LIGNE - 1), l[l.length - 1]];
    const n = choisies.length;
    const entree = [{ role: "user", content: [{ type: "text", value: court6(texte2, 1500) || TEXTE_PHOTOS_SEULES }, ...choisies.map((b) => ({ type: "image", value: b }))] }];
    let sortie;
    try {
      sortie = await s5.prompt(entree, { responseConstraint: schemaAnnonce(catalogue2, n, etatMode) });
    } catch (_) {
      return { ok: false, raison: refus && refus.raison || "pas-su" };
    }
    let o = null;
    try {
      const a = sortie.indexOf("{"), b = sortie.lastIndexOf("}");
      o = a >= 0 && b > a ? JSON.parse(sortie.slice(a, b + 1)) : null;
    } catch (_) {
      o = null;
    }
    const annonce = validerAnnonce(o, catalogue2, { nPhotos: n, mode: etatMode });
    if (!annonce) return { ok: false, raison: "forme" };
    if (l.length > n) annonce.defautsVus = annonce.defautsVus.map((d) => d.photo === n - 1 ? { ...d, photo: l.length - 1 } : d);
    const manquants = champsManquants(annonce);
    let utilisee = false;
    const completer = async ({ dejaLa = {} } = {}) => {
      const reste = champsManquants({ ...annonce, ...Object.fromEntries(Object.entries(dejaLa || {}).filter(([, x]) => String(x || "").trim())) });
      if (utilisee || !reste.length) return null;
      utilisee = true;
      const courtes = reste.includes("categorie") && typeof categoriesPossibles === "function" ? categoriesPossibles(annonce.lus.categorie) : [];
      const complet = schemaAnnonce(courtes.length ? { ...catalogue2, categories: courtes } : catalogue2, n);
      const schema = { type: "object", properties: Object.fromEntries(reste.map((k) => [k, complet.properties[k]])), required: reste };
      let s22;
      try {
        s22 = await s5.prompt([{ role: "user", content: [{ type: "text", value: "Champs manquants : " + reste.join(", ") }, ...choisies.map((b) => ({ type: "image", value: b }))] }], { responseConstraint: schema });
      } catch (_) {
        return null;
      }
      let o2 = null;
      try {
        const a = s22.indexOf("{"), b = s22.lastIndexOf("}");
        o2 = a >= 0 && b > a ? JSON.parse(s22.slice(a, b + 1)) : null;
      } catch (_) {
        o2 = null;
      }
      const v2 = validerAnnonce(o2 ? { ...o2, titre: "", description: "", motsCles: [] } : null, catalogue2, { nPhotos: n });
      if (!v2) return null;
      const out = {};
      for (const k of reste) if (v2[k]) out[k] = v2[k];
      return { ...out, lus: v2.lus };
    };
    return { ok: true, annonce, manquants, completer };
  }
  var CHAMPS_OBLIGATOIRES_EN_LIGNE = Object.freeze(["categorie", "marque", "taille", "etat"]);
  function champsManquants(a) {
    return CHAMPS_OBLIGATOIRES_EN_LIGNE.filter((k) => !String(a && a[k] || "").trim());
  }

  // src/publier/annonceEnLigne.js
  function catalogueEnLigne({ feuilles = null, marquesSiennes = [], tailles = null } = {}) {
    const categories = Array.isArray(feuilles) ? feuilles.map((f) => f && (f.chemin || f.noms && f.noms.join(" > ")) || "").filter(Boolean) : [];
    const marques = [...new Set([...marquesSiennes, ...MARQUES_CONNUES].map((m) => String(m || "").trim()).filter(Boolean))];
    return { categories, marques, tailles: Array.isArray(tailles) && tailles.length ? tailles : null, etats: [...ETATS_VINTED], couleurs: [...COULEURS_VINTED], matieres: null };
  }
  function ficheDeAnnonce(a) {
    if (!a) return null;
    const v = (x) => ({ valeur: String(x || ""), sur: !!x });
    return {
      marque: v(a.marque),
      categorie: v(a.categorie),
      taille: v(a.taille),
      etat: v(a.etat),
      couleur: v(a.couleurs && a.couleurs[0]),
      couleur2: v(a.couleurs && a.couleurs[1]),
      matiere: v(a.matiere),
      modele: { valeur: "", sur: false },
      description: v(a.description),
      defauts: { valeur: "", sur: false },
      defautsVus: Array.isArray(a.defautsVus) ? a.defautsVus : []
    };
  }
  async function annonceEnLigneIci({ images = [], texte: texte2 = "", numero = null, brouillon = null, feuilles = null, marquesSiennes = [], fetcher, entetes, etatMode = "normal" } = {}) {
    const catalogue2 = catalogueEnLigne({ feuilles, marquesSiennes });
    const vraie = (x) => {
      const c = x && feuilles ? categorieVersArbre(feuilles, x) : null;
      return c ? { categorie: c.chemin, catalogId: c.id } : null;
    };
    const r = await genererAnnonce({ categoriesPossibles: (x) => feuilles && x ? feuillesPossibles(feuilles, x) : [], article: identiteArticle({ numero, brouillon }), images, texte: texte2, catalogue: catalogue2, fetcher, entetes, etatMode });
    if (!r || !r.ok) return null;
    const a = r.annonce, ia = ficheDeAnnonce(a), lus = a.lus || {};
    if (!ia.categorie.valeur) {
      const c = vraie(lus.categorie);
      if (c) ia.categorie = { valeur: c.categorie, sur: false };
    }
    if (!ia.marque.valeur && lus.marque) ia.marque = { valeur: lus.marque, sur: false };
    const completer = typeof r.completer === "function" ? async (o) => {
      const x = await r.completer(o);
      if (!x) return x;
      const { lus: l2 = {}, ...out } = x, c = vraie(out.categorie || l2.categorie);
      delete out.categorie;
      if (c) Object.assign(out, c);
      return { ...out, ...!out.marque && l2.marque ? { marqueAConfirmer: l2.marque } : {} };
    } : null;
    return {
      ia,
      descriptionIA: a.description ? { texte: a.description, par: "ia", motsCles: a.motsCles || null } : null,
      motsIA: a.motsCles || null,
      annonce: a,
      manquants: (r.manquants || []).filter((k) => !(ia[k] && ia[k].valeur)),
      completer
    };
  }

  // src/publier/etatChoisi.js
  var MODES_ETAT = Object.freeze(["normal", "critique", "toujours"]);
  var ETATS_CHOISIS = ETATS_DEPOT;
  var ETAT_IA_DEFAUT = Object.freeze({ mode: "normal", etat: ETAT_PAR_DEFAUT });
  function lireEtatIA(v) {
    const o = v && typeof v === "object" && !Array.isArray(v) ? v : {};
    return { mode: MODES_ETAT.includes(o.mode) ? o.mode : "normal", etat: ETATS_CHOISIS.includes(o.etat) ? o.etat : ETAT_PAR_DEFAUT };
  }

  // src/serie/vrac/iaExtension.js
  async function remplirVrac({ moteur, images = [], brouillon = "", catalogue: catalogue2 = null, marques = null, couleurs = null, champsDe = null, enLigne = null, api = null, etatIA: choix = null } = {}) {
    const etatIA = lireEtatIA(choix), etatMode = etatIA.mode;
    const l = images.filter(Boolean);
    if (!l.length) return { ok: false, code: "photos" };
    let arbre = null, feuilles = null;
    try {
      arbre = catalogue2 ? arbreVinted(catalogue2) : null;
      feuilles = arbre ? feuillesArbre(arbre).map((f) => ({ id: String(f.id), chemin: f.noms ? f.noms.join(" > ") : f.chemin })) : null;
    } catch (_) {
      arbre = null;
      feuilles = null;
    }
    let ia = null, tout = null, desc = null, defauts = [];
    if (moteur === "en-ligne") {
      const r = await annonceEnLigneIci({ images: l, brouillon, feuilles, marquesSiennes: [], fetcher: enLigne, entetes: () => ({}), etatMode });
      if (!r) return { ok: false, code: "muette" };
      ia = r.ia;
      desc = r.descriptionIA;
      defauts = ia.defautsVus || [];
    } else {
      const A = api || apiModele(globalThis);
      if (!A || !await lectureImage({ api: A })) return { ok: false, code: "image" };
      const r = await remplirFiche({ images: l.slice(0, 3), api: A, imageIci: true, etatMode });
      if (!r || !r.ok || !r.image) return { ok: false, code: "muette" };
      ia = r.fiche;
      defauts = Array.isArray(ia.defautsVus) ? ia.defautsVus : [];
      tout = await iaToutRemplir({ api: A, images: [l[0]], image: true, fiche: ia, saisi: {}, arbre, marques, couleurs, champsDe, delaiMs: 45e3 });
    }
    let props = propositions({ ia, feuilles }), choixVinted = null;
    if (tout) {
      const f = fusionnerIA(props, tout, {}, titreVinted);
      props = f.props;
      if (Object.keys(f.choixVinted).length) choixVinted = f.choixVinted;
    }
    const a = proposerAnnonce({ props, saisi: {}, ctx: feuilles ? { feuilles } : null, descriptionIA: desc, defautsVus: defauts, etatIA });
    const champs = {}, sur = {};
    const val = (k) => a[k] && a[k].valeur ? String(a[k].valeur) : "";
    for (const k of ["titre", "description", "categorie", "marque", "taille", "etat", "modele"]) if (val(k)) {
      champs[k] = val(k);
      sur[k] = a[k].sur === true;
    }
    if (!champs.marque && a.marqueAConfirmer) {
      champs.marque = String(a.marqueAConfirmer.valeur);
      sur.marque = false;
    }
    if (a.categorie && a.categorie.catalogId) champs.catalogId = String(a.categorie.catalogId);
    const coul = [val("couleur"), val("couleur2")].filter(Boolean);
    if (coul.length) {
      champs.couleurs = coul;
      sur.couleurs = !!a.couleur.sur;
    }
    if (val("matiere")) {
      champs.matieres = [val("matiere")];
      sur.matieres = !!a.matiere.sur;
    }
    if (choixVinted) champs.choixVinted = choixVinted;
    return { ok: true, champs, sur, defautsVus: defauts.map((d) => ({ id: d.id, type: d.type, phrase: d.phrase, photo: d.photo, statut: "propose" })), etatLu: ia.etat ? String(ia.etat.valeur || "") : "" };
  }
  return __toCommonJS(stdin_exports);
})();
if (!globalThis.VRM_VRAC_IA) globalThis.VRM_VRAC_IA = Object.freeze(__VRM_VRAC_IA);
})();
