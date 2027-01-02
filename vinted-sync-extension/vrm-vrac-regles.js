// vrm-vrac-regles.js — RECOPIÉ par scripts/recopier-vrac-extension.cjs depuis l'app (src/) : jamais à la main.
(() => {
var __VRM_VRAC_REGLES = (() => {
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

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    COTE_EMPREINTE: () => COTE_EMPREINTE,
    ETATS_CHOISIS: () => ETATS_CHOISIS,
    MAX_PHOTOS_ARTICLE: () => MAX_PHOTOS_ARTICLE,
    MODES_ETAT: () => MODES_ETAT,
    OCTETS_EXIF: () => OCTETS_EXIF,
    choisirPrincipale: () => choisirPrincipale,
    confirmerGroupe: () => confirmerGroupe,
    couperA: () => couperA,
    deplacerPhoto: () => deplacerPhoto,
    douteux: () => douteux,
    empreinte: () => empreinte,
    etatApresChoix: () => etatApresChoix,
    etatIAPour: () => etatIAPour,
    formulaireCategorie: () => formulaireCategorie,
    fusionnerAvecPrecedent: () => fusionnerAvecPrecedent,
    heureExif: () => heureExif,
    lireEtatIA: () => lireEtatIA,
    manqueCategorie: () => manqueCategorie,
    memeEtatIA: () => memeEtatIA,
    mesureLue: () => mesureLue,
    peutValider: () => peutValider,
    photosARegarder: () => photosARegarder,
    placerPhoto: () => placerPhoto,
    proposerGroupes: () => proposerGroupes,
    retirerPhoto: () => retirerPhoto,
    valeursQuiPartent: () => valeursQuiPartent
  });

  // src/serie/vrac/empreinte.js
  var COTE_EMPREINTE = 96;
  var NB_TEINTES = 16;
  var NB = NB_TEINTES * 2 + 4;
  var lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  function rgbVersHsv(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d > 1e-6) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, mx > 0 ? d / mx : 0, mx];
  }
  function empreinte(rgba, w, h) {
    if (!rgba || !(w > 2) || !(h > 2)) return null;
    const G = new Float32Array(72);
    const nG = new Float32Array(72);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const gx = Math.min(8, Math.floor(x * 9 / w)), gy = Math.min(7, Math.floor(y * 8 / h));
      G[gy * 9 + gx] += lum(rgba[i], rgba[i + 1], rgba[i + 2]);
      nG[gy * 9 + gx]++;
    }
    for (let k = 0; k < 72; k++) G[k] = nG[k] ? G[k] / nG[k] : 0;
    let h0 = 0, h1 = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const bit = G[y * 9 + x] > G[y * 9 + x + 1] ? 1 : 0;
      const k = y * 8 + x;
      if (k < 32) h0 |= bit << k;
      else h1 |= bit << k - 32;
    }
    const bord = Math.max(1, Math.round(Math.min(w, h) * 0.04));
    const R = [], Gr = [], B = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (x >= bord && x < w - bord && y >= bord && y < h - bord) continue;
      const i = (y * w + x) * 4;
      R.push(rgba[i]);
      Gr.push(rgba[i + 1]);
      B.push(rgba[i + 2]);
    }
    const med2 = (l) => {
      const s2 = l.slice().sort((a, b) => a - b);
      return s2[s2.length >> 1] || 0;
    };
    const fond = [med2(R), med2(Gr), med2(B)];
    const hist = new Float32Array(NB);
    let n = 0, sL = 0, sL2 = 0, tot = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const L = lum(r, g, b);
      sL += L;
      sL2 += L * L;
      tot++;
      if (Math.abs(r - fond[0]) + Math.abs(g - fond[1]) + Math.abs(b - fond[2]) < 60) continue;
      const [hh, s2, v] = rgbVersHsv(r, g, b);
      let k;
      if (s2 < 0.18 || v < 0.12) k = NB_TEINTES * 2 + Math.min(3, Math.floor(v * 4));
      else k = Math.min(NB_TEINTES - 1, Math.floor(hh * NB_TEINTES)) * 2 + (s2 > 0.55 ? 1 : 0);
      hist[k]++;
      n++;
    }
    const part = tot ? n / tot : 0;
    if (n) for (let k = 0; k < NB; k++) hist[k] /= n;
    const moy = tot ? sL / tot : 0;
    const ecart = tot ? Math.sqrt(Math.max(0, sL2 / tot - moy * moy)) : 0;
    const uni = ecart < 12 && part < 0.08 && (moy > 175 || moy < 22);
    return { hash: [h0 >>> 0, h1 >>> 0], hist: Array.from(hist, (x) => Math.round(x * 1e4) / 1e4), part: Math.round(part * 1e3) / 1e3, uni, lum: Math.round(moy) };
  }
  var bits = (x) => {
    x >>>= 0;
    let c = 0;
    while (x) {
      x &= x - 1;
      c++;
    }
    return c;
  };
  var distanceHash = (a, b) => a && b ? (bits(a[0] ^ b[0]) + bits(a[1] ^ b[1])) / 64 : 1;
  function distanceCouleurs(a, b) {
    if (!a || !b) return 1;
    let s2 = 0, sa = 0, sb = 0;
    for (let k = 0; k < a.length; k++) {
      s2 += Math.sqrt(a[k] * b[k]);
      sa += a[k];
      sb += b[k];
    }
    if (!(sa > 0) || !(sb > 0)) return 1;
    return Math.max(0, Math.min(1, 1 - s2));
  }
  function distanceVisuelle(e1, e2) {
    if (!e1 || !e2) return null;
    return 0.7 * distanceCouleurs(e1.hist, e2.hist) + 0.3 * distanceHash(e1.hash, e2.hash);
  }

  // src/serie/vrac/regrouper.js
  var FENETRE = 3;
  var DESACCORD = 0.85;
  var MAX_PHOTOS_ARTICLE = 20;
  var SIGNAUX = Object.freeze(["separateur", "heure", "visuel"]);
  var sig = (x) => 1 / (1 + Math.exp(-x));
  var med = (l) => {
    const s2 = l.slice().sort((a, b) => a - b);
    return s2.length ? s2[s2.length >> 1] : 0;
  };
  function seuilOtsu(vals) {
    const v = vals.filter(Number.isFinite);
    if (v.length < 2) return { seuil: null, nettete: 0 };
    const mn = Math.min(...v), mx = Math.max(...v);
    if (!(mx > mn)) return { seuil: null, nettete: 0 };
    const N = 64, H = new Array(N).fill(0);
    for (const x of v) H[Math.min(N - 1, Math.floor((x - mn) / (mx - mn) * N))]++;
    const tot = v.length;
    let sT = 0;
    for (let k = 0; k < N; k++) sT += k * H[k];
    let w0 = 0, s0 = 0, best = -1, kb = 0;
    let varTot = 0;
    const m = sT / tot;
    for (let k = 0; k < N; k++) varTot += H[k] * (k - m) * (k - m);
    for (let k = 0; k < N - 1; k++) {
      w0 += H[k];
      s0 += k * H[k];
      const w1 = tot - w0;
      if (!w0 || !w1) continue;
      const m0 = s0 / w0, m1 = (sT - s0) / w1;
      const b = w0 * w1 * (m0 - m1) * (m0 - m1);
      if (b > best) {
        best = b;
        kb = k;
      }
    }
    return { seuil: mn + (kb + 1) / N * (mx - mn), nettete: varTot > 0 ? Math.max(0, Math.min(1, best / tot / varTot)) : 0 };
  }
  function ordrePrise(photos) {
    const avecT = photos.filter((p) => Number.isFinite(p.t));
    const ts = avecT.map((p) => p.t);
    const etendue = ts.length ? Math.max(...ts) - Math.min(...ts) : 0;
    const heureSure = avecT.length >= Math.max(2, Math.ceil(photos.length * 0.8)) && etendue >= 1e3 * Math.max(1, photos.length - 1) * 0.5;
    const ordre = photos.map((_, i) => i);
    if (heureSure) ordre.sort((a, b) => {
      const ta = photos[a].t, tb = photos[b].t;
      if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
      return a - b;
    });
    return { ordre, heureSure };
  }
  function frontieres(photos, { signaux = SIGNAUX } = {}) {
    const on = (k) => signaux.includes(k);
    const { ordre: ordre0, heureSure: h0 } = ordrePrise(photos);
    const heure = on("heure") && h0;
    const ordre1 = heure ? ordre0 : photos.map((_, i) => i);
    const intercalaires = on("separateur") ? ordre1.filter((i) => photos[i].emp && photos[i].emp.uni) : [];
    const ordre = ordre1.filter((i) => !intercalaires.includes(i));
    const apresInter = /* @__PURE__ */ new Set();
    for (let k = 0; k < ordre1.length; k++) if (intercalaires.includes(ordre1[k])) {
      const s2 = ordre1.slice(k + 1).find((i) => !intercalaires.includes(i));
      if (s2 != null) apresInter.add(s2);
    }
    const moyenne = (ids) => {
      const l = ids.map((i) => photos[i].emp && photos[i].emp.hist).filter(Boolean);
      if (!l.length) return null;
      const m = new Array(l[0].length).fill(0);
      for (const h of l) for (let k = 0; k < m.length; k++) m[k] += h[k] / l.length;
      return m;
    };
    const paires = [];
    for (let k = 1; k < ordre.length; k++) {
      const a = photos[ordre[k - 1]], b = photos[ordre[k]];
      const dt = heure && Number.isFinite(a.t) && Number.isFinite(b.t) ? Math.max(0, (b.t - a.t) / 1e3) : null;
      let dv = null;
      if (on("visuel")) {
        const av = moyenne(ordre.slice(Math.max(0, k - FENETRE), k)), ap = moyenne(ordre.slice(k, k + FENETRE));
        const fen = av && ap ? distanceCouleurs(av, ap) : null;
        const pv = distanceVisuelle(a.emp, b.emp);
        dv = fen != null && pv != null ? 0.7 * fen + 0.3 * pv : pv;
      }
      paires.push({ avant: ordre[k - 1], apres: ordre[k], dt, dv });
    }
    const dts = paires.map((p) => p.dt).filter((x) => x != null);
    let seuilT = null;
    if (dts.length >= 2) {
      const o = seuilOtsu(dts.map((x) => Math.log(1 + x)));
      const parMediane = Math.min(180, Math.max(20, 3.5 * med(dts)));
      if (o.seuil != null && o.nettete > 0.55) {
        const bas = dts.filter((x) => Math.log(1 + x) < o.seuil).sort((a, b) => a - b), haut = dts.filter((x) => Math.log(1 + x) >= o.seuil).sort((a, b) => a - b);
        const p90 = bas.length ? bas[Math.min(bas.length - 1, Math.floor(bas.length * 0.9))] : 0, p10 = haut.length ? haut[Math.floor(haut.length * 0.1)] : 0;
        seuilT = p90 > 0 && p10 > p90 ? Math.sqrt(p90 * p10) : Math.exp(o.seuil) - 1;
        seuilT = Math.min(600, Math.max(15, seuilT));
      } else seuilT = parMediane;
    }
    const dvs = paires.map((p) => p.dv).filter((x) => x != null);
    let seuilV = null;
    if (dvs.length >= 2) {
      const o = seuilOtsu(dvs);
      seuilV = o.seuil != null ? Math.min(0.6, Math.max(0.1, o.seuil)) : 0.3;
    }
    const nSep = paires.filter((p) => apresInter.has(p.apres) || on("separateur") && photos[p.apres].sep && photos[p.apres].sep.numero).length;
    const separe = nSep >= 2;
    const out = paires.map((p) => {
      const sT = p.dt != null && seuilT ? sig((Math.log(1 + p.dt) - Math.log(1 + seuilT)) / 0.22) : null;
      const sV = p.dv != null && seuilV ? sig((p.dv - seuilV) / 0.05) : null;
      const b = photos[p.apres];
      let force = "";
      if (on("separateur") && b.sep && b.sep.numero) force = "marque";
      else if (apresInter.has(p.apres)) force = "intercalaire";
      let s2 = sT != null && sV != null ? 0.7 * sT + 0.3 * sV : sT != null ? sT : sV != null ? sV : 0;
      if (force) s2 = 1;
      let doute = false, raison = "";
      if (!force && separe) {
        if (s2 >= 0.85) {
          doute = true;
          raison = "sans-separateur";
        }
        s2 = Math.min(s2, 0.49);
      } else if (!force) {
        if (s2 > 0.4 && s2 < 0.6) {
          doute = true;
          raison = "proche";
        } else if (sT != null && sV != null && sT - sV > DESACCORD && p.dt < 2.5 * seuilT) {
          doute = true;
          raison = "heure-seule";
        } else if (sT != null && sV != null && sV - sT > DESACCORD && sT > 0.08) {
          doute = true;
          raison = "visuel-seul";
        } else if (sT == null && sV == null) {
          doute = true;
          raison = "aucun-signal";
        }
      }
      return { ...p, sT, sV, s: Math.round(s2 * 1e3) / 1e3, force, doute, raison };
    });
    return { ordre, intercalaires, frontieres: out, heureSure: heure, separe, seuils: { heure: seuilT, visuel: seuilV } };
  }
  function proposerGroupes(photos, opts = {}) {
    const F = frontieres(photos, opts);
    return { ...F, groupes: groupesDepuisFrontieres(F, photos) };
  }
  function groupesDepuisFrontieres(F, photos, jusqua = Infinity) {
    const groupes = [];
    if (!F || !F.ordre.length) return groupes;
    const n = Math.min(F.frontieres.length, jusqua);
    let g = { photos: [F.ordre[0]], raisons: [] };
    for (let k = 0; k < n; k++) {
      const f = F.frontieres[k];
      if (f.s >= 0.5) {
        if (f.doute) g.raisons.push("fin-douteuse");
        groupes.push(g);
        g = { photos: [f.apres], raisons: f.doute ? ["debut-douteux"] : [] };
      } else {
        g.photos.push(f.apres);
        if (f.doute) g.raisons.push("interieur-douteux");
      }
    }
    groupes.push(g);
    return groupes.map((x, i) => finir({ ...x, cle: "g" + i, ...x.photos.some((p) => F.frontieres.some((f) => f.ia && f.apres === p)) ? { ia: true } : {} }, photos));
  }
  function finir(g, photos) {
    const r = [...new Set((g.raisons || []).filter((x) => x !== "taille-1" && x !== "trop"))];
    if (g.photos.length === 1) r.push("taille-1");
    if (g.photos.length > MAX_PHOTOS_ARTICLE) r.push("trop");
    const avecNum = g.photos.map((i) => photos && photos[i] && photos[i].sep && photos[i].sep.numero).filter(Boolean);
    const principale = g.photos.includes(g.principale) ? g.principale : g.photos.find((i) => !(photos && photos[i] && photos[i].sep)) ?? g.photos[0];
    return { ...g, principale, raisons: r, doute: !g.ok && r.length > 0, ...avecNum.length ? { numero: String(avecNum[0]) } : {} };
  }
  var touche = (g) => ({ ...g, ok: true });
  function deplacerPhoto(groupes, photo, versCle, photos = null) {
    const de = groupes.find((g) => g.photos.includes(photo));
    if (!de) {
      if (versCle === "+") return [...groupes, touche({ cle: "g" + Date.now().toString(36) + photo, photos: [photo], raisons: [] })].map((g) => finir(g, photos));
      return groupes.map((g) => g.cle === versCle ? finir(touche({ ...g, photos: [...g.photos, photo] }), photos) : g);
    }
    if (de.cle === versCle) return groupes;
    let nouveau = null;
    const l = groupes.map((g) => {
      if (g === de) return touche({ ...g, photos: g.photos.filter((x) => x !== photo) });
      if (g.cle === versCle) return touche({ ...g, photos: [...g.photos, photo] });
      return g;
    });
    if (versCle === "+") {
      nouveau = touche({ cle: "g" + Date.now().toString(36) + photo, photos: [photo], raisons: [] });
      const k = l.indexOf(l.find((g) => g.cle === de.cle));
      l.splice(k + 1, 0, nouveau);
    }
    return l.filter((g) => g.photos.length).map((g) => finir(g, photos));
  }
  function placerPhoto(groupes, photo, versCle, avant = null, photos = null) {
    if (photo === avant) return groupes;
    const l = deplacerPhoto(groupes, photo, versCle, photos);
    return l.map((g) => {
      if (g.cle !== versCle || !g.photos.includes(photo)) return g;
      const ordre = [g.principale, ...g.photos.filter((x) => x !== g.principale)].filter((x) => x !== photo);
      const i = avant == null ? -1 : ordre.indexOf(avant);
      ordre.splice(i < 0 ? ordre.length : i, 0, photo);
      return finir(touche({ ...g, photos: ordre, principale: ordre[0] }), photos);
    });
  }
  function fusionnerAvecPrecedent(groupes, cle, photos = null) {
    const k = groupes.findIndex((g) => g.cle === cle);
    if (k <= 0) return groupes;
    const a = groupes[k - 1], b = groupes[k];
    const l = groupes.slice();
    l.splice(k - 1, 2, touche({ ...a, photos: [...a.photos, ...b.photos], raisons: [] }));
    return l.map((g) => finir(g, photos));
  }
  function couperA(groupes, cle, photo, photos = null) {
    const k = groupes.findIndex((g2) => g2.cle === cle);
    if (k < 0) return groupes;
    const g = groupes[k];
    const j = g.photos.indexOf(photo);
    if (j <= 0) return groupes;
    const l = groupes.slice();
    l.splice(k, 1, touche({ ...g, photos: g.photos.slice(0, j), raisons: [] }), touche({ cle: g.cle + "c" + photo, photos: g.photos.slice(j), raisons: [] }));
    return l.map((x) => finir(x, photos));
  }
  function choisirPrincipale(groupes, cle, photo, photos = null) {
    return groupes.map((g) => g.cle === cle && g.photos.includes(photo) ? finir(touche({ ...g, principale: photo }), photos) : g);
  }
  function retirerPhoto(groupes, photo, photos = null) {
    return groupes.map((g) => g.photos.includes(photo) ? touche({ ...g, photos: g.photos.filter((x) => x !== photo) }) : g).filter((g) => g.photos.length).map((g) => finir(g, photos));
  }
  function confirmerGroupe(groupes, cle, photos = null) {
    return groupes.map((g) => g.cle === cle ? finir(touche(g), photos) : g);
  }
  var douteux = (groupes) => (groupes || []).filter((g) => g.doute);
  function peutValider(groupes) {
    if (!Array.isArray(groupes) || !groupes.length) return { ok: false, raison: "vide" };
    if (groupes.some((g) => g.photos.length > MAX_PHOTOS_ARTICLE)) return { ok: false, raison: "trop" };
    const d = douteux(groupes).length;
    if (d) return { ok: false, raison: "douteux", n: d };
    return { ok: true };
  }

  // src/serie/vrac/exif.js
  var OCTETS_EXIF = 262144;
  function lireAscii(v, off, n) {
    let s2 = "";
    for (let k = 0; k < n && off + k < v.byteLength; k++) {
      const c = v.getUint8(off + k);
      if (!c) break;
      s2 += String.fromCharCode(c);
    }
    return s2;
  }
  function dateExifVersMs(txt, fractions = "", decalage = "") {
    const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(txt || "").trim());
    if (!m) return null;
    const [an, mo, j, h, mi, s2] = m.slice(1).map(Number);
    if (an < 1990 || mo < 1 || mo > 12 || j < 1 || j > 31 || h > 23 || mi > 59 || s2 > 60) return null;
    let ms = Date.UTC(an, mo - 1, j, h, mi, s2);
    const f = /^\d{1,3}/.exec(String(fractions || "").trim());
    if (f) ms += Math.round(Number("0." + f[0]) * 1e3);
    const d = /^([+-])(\d{2}):(\d{2})$/.exec(String(decalage || "").trim());
    if (d) ms -= (d[1] === "-" ? -1 : 1) * (Number(d[2]) * 60 + Number(d[3])) * 6e4;
    return Number.isFinite(ms) ? ms : null;
  }
  function entrees(v, tiff, ifd, le) {
    const out = {};
    if (ifd < 0 || tiff + ifd + 2 > v.byteLength) return out;
    const n = v.getUint16(tiff + ifd, le);
    for (let k = 0; k < n && k < 400; k++) {
      const e = tiff + ifd + 2 + k * 12;
      if (e + 12 > v.byteLength) break;
      const tag = v.getUint16(e, le), type = v.getUint16(e + 2, le), cnt = v.getUint32(e + 4, le);
      const taille = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
      const off = cnt * taille > 4 ? tiff + v.getUint32(e + 8, le) : e + 8;
      out[tag] = { type, n: cnt, off };
    }
    return out;
  }
  function heureExif(buffer) {
    if (!buffer || !(buffer.byteLength > 4)) return null;
    const v = new DataView(buffer);
    if (v.getUint16(0) !== 65496) return null;
    let p = 2;
    while (p + 4 <= v.byteLength) {
      if (v.getUint8(p) !== 255) return null;
      const mk = v.getUint8(p + 1);
      if (mk === 217 || mk === 218) return null;
      const len = v.getUint16(p + 2);
      if (mk === 225 && lireAscii(v, p + 4, 4) === "Exif") {
        const tiff = p + 10;
        if (tiff + 8 > v.byteLength) return null;
        const bo = v.getUint16(tiff);
        const le = bo === 18761;
        if (!le && bo !== 19789) return null;
        const ifd0 = entrees(v, tiff, v.getUint32(tiff + 4, le), le);
        let txt = "", frac = "", dec = "";
        const ptr = ifd0[34665];
        if (ptr) {
          const ex = entrees(v, tiff, v.getUint32(ptr.off, le), le);
          if (ex[36867]) txt = lireAscii(v, ex[36867].off, ex[36867].n);
          if (ex[37521]) frac = lireAscii(v, ex[37521].off, ex[37521].n);
          if (ex[36881]) dec = lireAscii(v, ex[36881].off, ex[36881].n);
        }
        if (!txt && ifd0[306]) txt = lireAscii(v, ifd0[306].off, ifd0[306].n);
        const ms = dateExifVersMs(txt, frac, dec);
        return ms == null ? null : { ms, source: "exif" };
      }
      p += 2 + len;
    }
    return null;
  }

  // src/publier/catalogueVinted.js
  var normVinted = (s2) => String(s2 == null ? "" : s2).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  var CODES_FICHE = Object.freeze({ size: "taille", status: "etat", condition: "etat", color: "couleur", brand: "marque", material: "matiere" });
  var CHAMPS_BASE = Object.freeze(["marque", "etat", "couleur"]);
  var RE_MESURE = /^measurements?(_|$)/;
  var estMesure = (code) => RE_MESURE.test(String(code || ""));
  var MESURES = Object.freeze({ measurement_length: "longueur", measurement_width: "largeur" });
  function mesureLue(v) {
    const t = String(v == null ? "" : v).trim().replace(",", ".").replace(/\s*cm$/i, "");
    if (!/^\d{1,3}(\.\d)?$/.test(t)) return null;
    const n = Number(t);
    return n > 0 ? n : null;
  }
  function formulaireCategorie(champs) {
    const vide = (cle) => ({ cle, code: "", nom: "", requis: false, multi: false, max: 1, options: [] });
    if (!Array.isArray(champs)) return { lu: false, mesures: [], champs: CHAMPS_BASE.map(vide) };
    const out = [];
    const mes = [];
    for (const c of champs) {
      if (!c || typeof c.code !== "string" || !c.code) continue;
      if (estMesure(c.code)) {
        const k = MESURES[c.code];
        if (k) {
          if (!mes.includes(k)) mes.push(k);
        } else for (const x of ["longueur", "largeur"]) if (!mes.includes(x)) mes.push(x);
        const deja = out.find((x) => x.cle === "mesures");
        if (deja) deja.requis = deja.requis || c.requis === true;
        else out.push({ ...vide("mesures"), code: "measurements", nom: MESURES[c.code] ? "" : c.nom || "", requis: c.requis === true });
        continue;
      }
      const cle = CODES_FICHE[c.code] || "attr:" + c.code;
      if (out.some((x) => x.cle === cle)) continue;
      const options = Array.isArray(c.options) ? c.options : [];
      if (cle.startsWith("attr:") && !options.length && !c.requis) continue;
      out.push({ cle, code: c.code, nom: c.nom || "", requis: c.requis === true, multi: c.multi === true, max: c.multi ? c.max || 10 : 1, options });
    }
    if (!out.some((x) => x.cle === "marque")) out.unshift(vide("marque"));
    if (!out.some((x) => x.cle === "couleur")) {
      const i = out.findIndex((x) => x.cle === "etat");
      out.splice(i < 0 ? out.length : i + 1, 0, vide("couleur"));
    }
    return { lu: true, mesures: mes, champs: out };
  }

  // src/filigraneRegle.js
  var CHOIX_FILIGRANE = Object.freeze(["avec", "sans"]);
  var SORTES_FILIGRANE = Object.freeze(["reco", "visible"]);
  var VISIBLE_PAR_SITE = Object.freeze({ vinted: true, ebay: false, leboncoin: false, vestiaire: false });

  // src/depot/regles.js
  var COLIS_DEPOT = Object.freeze({ petit: 1, moyen: 2, grand: 3 });
  var ETATS_DEPOT = Object.freeze(["Neuf avec étiquette", "Neuf sans étiquette", "Très bon état", "Bon état", "Satisfaisant"]);
  var CHAMPS_DEPOT = Object.freeze(["photos", "titre", "description", "categorie", "marque", "taille", "etat", "couleurs", "colis", "prix"]);
  var VARIABLES_MODELE = Object.freeze(["marque", "modele", "taille", "pointure_eu", "etat", "couleur", "couleurs", "colis", "prix", "N°", "numero"]);

  // src/publier/defauts.js
  var SEUIL_DEFAUT = 0.8;
  var TYPES_NETS = Object.freeze(["tache", "trou", "dechirure", "semelle-usee", "decoloration", "accroc"]);
  var SEUIL_CRITIQUE = 0.5;
  var TYPES_CRITIQUES = Object.freeze([...TYPES_NETS, "usure", "rayure", "trace", "bouloches"]);
  var norm = (s2) => String(s2 == null ? "" : s2).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  var MOTS_DEFAUT = Object.freeze({
    fr: ["defaut", "defauts", "imperfection", "tache", "taches", "tachee", "trou", "trous", "troue", "dechir", "accroc", "usure", "use", "usee", "uses", "usees", "abim", "rayure", "raye", "decolor", "delave", "jauni", "bouloch", "craquel", "fissur", "decoll", "trace", "traces", "marque d'usage", "signes d'usage", "voir photo", "voir les photos", "voir photos", "petit souci", "leger souci"],
    en: ["flaw", "flaws", "defect", "defects", "imperfection", "stain", "stains", "stained", "hole", "holes", "tear", "torn", "rip", "ripped", "snag", "wear", "worn", "scuff", "scuffs", "scratch", "scratches", "fading", "faded", "discolor", "yellowing", "pilling", "crack", "peeling", "mark", "marks", "signs of use", "see photo", "see pictures", "see pics"],
    es: ["defecto", "defectos", "imperfeccion", "mancha", "manchas", "manchado", "agujero", "agujeros", "roto", "rotura", "desgarr", "enganchon", "desgaste", "desgastado", "gastado", "rozadura", "rayado", "descolor", "desteñido", "destenido", "amarillent", "bolitas", "grieta", "despegad", "marcas de uso", "signos de uso", "ver fotos", "ver foto"],
    it: ["difetto", "difetti", "imperfezion", "macchia", "macchie", "macchiato", "buco", "buchi", "strappo", "strappat", "usura", "usurat", "consumat", "graffi", "graffio", "scolorit", "sbiadit", "ingiallit", "pallini", "crepa", "scollat", "segni di usura", "segni d'uso", "vedi foto", "guarda le foto"],
    de: ["fehler", "mangel", "maengel", "makel", "fleck", "flecken", "loch", "loecher", "riss", "gerissen", "zieher", "abnutzung", "abgenutzt", "getragen", "kratzer", "verblasst", "verfaerbt", "vergilbt", "pilling", "knoetchen", "bruch", "abgeloest", "gebrauchsspuren", "tragespuren", "siehe foto", "siehe fotos", "siehe bilder"]
  });
  var TOUS = [...new Set(Object.values(MOTS_DEFAUT).flat().map(norm))];

  // src/publier/etatTolerant.js
  var ETAT_PAR_DEFAUT = "Très bon état";
  var BAS = Object.freeze(["Bon état", "Satisfaisant"]);
  var s = (v) => String(v == null ? "" : v).trim();
  var norm2 = (v) => s(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function defautProuve({ defautsVus = [], defauts = "", critique = false } = {}) {
    if (s(defauts)) return true;
    return (Array.isArray(defautsVus) ? defautsVus : []).some((d) => d && (critique ? TYPES_CRITIQUES : TYPES_NETS).includes(d.type) && d.statut !== "retire" && (d.confiance != null ? Number(d.confiance) >= (critique ? SEUIL_CRITIQUE : SEUIL_DEFAUT) : d.statut === "propose" || d.statut === "garde"));
  }
  function etatTolerant({ propose = "", defautsVus = [], defauts = "", choisi = "", etatIA = null } = {}) {
    if (s(choisi)) return { valeur: s(choisi), sur: true, par: "saisi", raison: "choisi" };
    if (etatIA && etatIA.mode === "toujours" && s(etatIA.etat)) return { valeur: s(etatIA.etat), sur: true, par: "choix", raison: "toujours" };
    const critique = !!etatIA && etatIA.mode === "critique";
    const p = s(propose);
    if (defautProuve({ defautsVus, defauts, critique })) {
      const bas = BAS.find((e) => norm2(e) === norm2(p));
      return { valeur: bas || "Bon état", sur: false, par: "regles", raison: "defaut" };
    }
    if (norm2(p) === norm2("Neuf sans étiquette")) return { valeur: "Neuf sans étiquette", sur: false, par: "ia", raison: "lu" };
    if (critique && p) {
      const lu = [ETAT_PAR_DEFAUT, ...BAS].find((e) => norm2(e) === norm2(p));
      if (lu) return { valeur: lu, sur: false, par: "ia", raison: "critique" };
    }
    return { valeur: ETAT_PAR_DEFAUT, sur: true, par: "regles", raison: p && norm2(p) !== norm2(ETAT_PAR_DEFAUT) ? "tolerant" : "defaut" };
  }

  // src/publier/etatChoisi.js
  var MODES_ETAT = Object.freeze(["normal", "critique", "toujours"]);
  var ETATS_CHOISIS = ETATS_DEPOT;
  var ETAT_IA_DEFAUT = Object.freeze({ mode: "normal", etat: ETAT_PAR_DEFAUT });
  function lireEtatIA(v) {
    const o = v && typeof v === "object" && !Array.isArray(v) ? v : {};
    return { mode: MODES_ETAT.includes(o.mode) ? o.mode : "normal", etat: ETATS_CHOISIS.includes(o.etat) ? o.etat : ETAT_PAR_DEFAUT };
  }
  var memeEtatIA = (a, b) => {
    const x = lireEtatIA(a), y = lireEtatIA(b);
    return x.mode === y.mode && (x.mode !== "toujours" || x.etat === y.etat);
  };
  var etatIAPour = (article, lot, defaut) => lireEtatIA(article || lot || defaut);
  function photosARegarder(defautsVus) {
    const l = (Array.isArray(defautsVus) ? defautsVus : []).filter((d) => d && TYPES_NETS.includes(d.type) && d.statut !== "retire" && Number.isInteger(d.photo) && d.photo >= 0 && (d.confiance == null || Number(d.confiance) >= SEUIL_DEFAUT));
    return [...new Set(l.map((d) => d.photo + 1))].sort((a, b) => a - b);
  }
  function etatApresChoix({ etat = "", marque = null, lu = "", defautsVus = [], defauts = "", etatIA } = {}) {
    if (String(etat || "").trim() && !marque) return null;
    const e = etatTolerant({ propose: lu, defautsVus, defauts, etatIA: lireEtatIA(etatIA) });
    const m = e.sur ? "sur" : "verifier";
    return e.valeur === etat && m === marque ? null : { etat: e.valeur, marque: m };
  }

  // src/publier/champsCategorie.js
  var dedans = (options, t) => !options.length || options.some((o) => normVinted(o.t) === normVinted(t));
  var listeTextes = (v) => (Array.isArray(v) ? v : [v]).map((x) => String(x == null ? "" : x).trim()).filter(Boolean);
  var estPlein = (v) => Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.values(v).some((x) => String(x == null ? "" : x).trim()) : String(v == null ? "" : v).trim() !== "";
  function valeursQuiPartent(valeurs, champs) {
    const v = valeurs && typeof valeurs === "object" ? valeurs : {};
    const F = formulaireCategorie(champs);
    const de = (cle) => F.champs.find((c) => c.cle === cle) || null;
    const out = {};
    const gardes = [], refuses = [];
    const texte = (cle, k) => {
      if (!estPlein(v[k])) return;
      const c = de(cle);
      if (!c) {
        gardes.push(cle);
        return;
      }
      if (dedans(c.options, v[k])) out[k] = String(v[k]).trim();
      else refuses.push(cle);
    };
    texte("marque", "marque");
    texte("etat", "etat");
    texte("taille", "taille");
    texte("matiere", "matiere");
    if (estPlein(v.couleurs)) {
      const c = de("couleur");
      const l = listeTextes(v.couleurs).slice(0, 2);
      if (!c) gardes.push("couleur");
      else if (l.every((x) => dedans(c.options, x))) out.couleurs = l;
      else refuses.push("couleur");
    }
    if (estPlein(v.mesures)) {
      if (!F.mesures.length) gardes.push("mesures");
      else {
        const m = {};
        let faux = false;
        for (const k of ["longueur", "largeur"]) {
          if (!estPlein(v.mesures[k])) continue;
          if (!F.mesures.includes(k)) continue;
          const n = mesureLue(v.mesures[k]);
          if (n == null) faux = true;
          else m[k] = n;
        }
        if (faux) refuses.push("mesures");
        if (Object.keys(m).length) out.mesures = m;
      }
    }
    for (const [code, ids] of Object.entries(v.attributs && typeof v.attributs === "object" ? v.attributs : {})) {
      if (!Array.isArray(ids) || !ids.length) continue;
      const c = de("attr:" + code);
      if (!c) {
        gardes.push("attr:" + code);
        continue;
      }
      const bons = ids.map(Number).filter((x) => c.options.some((o) => Number(o.id) === x)).slice(0, c.max);
      if (bons.length) out.attributs = { ...out.attributs || {}, [code]: bons };
      else refuses.push("attr:" + code);
    }
    return { valeurs: out, gardes, refuses };
  }
  function manqueCategorie(valeurs, champs) {
    if (!Array.isArray(champs)) return null;
    const p = valeursQuiPartent(valeurs, champs).valeurs;
    const a = (cle) => cle === "couleur" ? p.couleurs : cle === "mesures" ? p.mesures : cle.startsWith("attr:") ? (p.attributs || {})[cle.slice(5)] : p[cle];
    return formulaireCategorie(champs).champs.filter((c) => c.requis && !estPlein(a(c.cle))).map((c) => ({ cle: c.cle, nom: c.nom }));
  }
  return __toCommonJS(stdin_exports);
})();
if (!globalThis.VRM_VRAC_REGLES) globalThis.VRM_VRAC_REGLES = Object.freeze(__VRM_VRAC_REGLES);
})();
