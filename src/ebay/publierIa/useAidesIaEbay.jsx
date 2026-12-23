// ════════════════════════════════════════════════════════════════════════════
//  LE BRANCHEMENT DES AIDES IA DANS LA PUBLICATION eBAY (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// Un crochet : le formulaire (src/ecrans/Ebay.jsx, `EbayPublier`) lui passe SES valeurs et SES gestes ; il rend les
// propriétés du bloc `AidesIaEbay`, `toucher(cle)` (à appeler dans chaque onChange), ce que le brouillon garde (`iaBrouillon`)
// et les feuilles (« Plusieurs d'un coup », « Mon modèle »).
//  · La porte : `porteAidesEbay` (plan lu chez le serveur, porte unique `iaOuverte`, compteur lu `etatEnLigne`).
//  · Le moteur : `etatMoteurs` (IA du navigateur à l'ordinateur, sinon l'IA en ligne avec crédit) ; aucun ⇒ dit, rien rempli.
//  · UNE génération par annonce (`remplirAnnonceIa`) ; un champ TOUCHÉ n'est jamais réécrit (`fusionnerIa`).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Feuille, Bouton, Glyphe } from '../../natif/index.js';
import { tr } from '../../i18n/index.js';
import { etatEnLigne, apiEnLigne, identiteArticle } from '../../iaEnLigne.js';
import { etatMoteurs, apiModele, apiAvecRepli } from '../../iaNavigateur.js';
import { reglePlanCourante } from '../../abonnement/planVentes.js';
import { iaOuverte } from '../../abonnement/porteIa.js';
import { lireReglagesPublier, changerReglagePublier, CLE_PUBLIER_REGLAGES } from '../../publier/reglagesPublier.js';
import { noterAccordPrix, proposerNePlusDemander } from '../../publier/prixAccord.js';
import { ventesPourPrix } from '../../publier/annonceLecture.js';
import { noterJournalSeul, CLE_JOURNAL_SEUL } from '../../publier/publierSeul.js';
import { porteAidesEbay, aidesActives } from './porte.js';
import { remplirAnnonceIa } from './moteur.js';
import { fusionnerIa, bilanIa, CONSIGNE_EBAY } from './passe.js';
import { definitionEtat } from './etatsEbay.js';
import { composerDescriptionIa, modeleDuVendeur } from './description.js';
import { formeVetement, mesureLue, champsDe } from './mesures.js';
import { verifierPhoto } from './photos.js';
import { ceQueTuRecevras } from './recevras.js';
import { questionPrixEbay, prixProposeEbay, prixBloquePublication } from './prix.js';
import { brouillonSemblable } from './semblable.js';
import { executerGroupe, planLot, faitsDuLot } from './groupe.js';
import { lireCommande, ecouterUnePhrase, reconnaissanceDisponible } from './vocal.js';

export const CLE_MODELES_DESC = 'vrm_ebay_modeles_desc';
const blobDe = async (url) => { try { const r = await fetch(url); return r.ok ? await r.blob() : null; } catch (_) { return null; } };
const cleNumV = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// L'API pour une génération : l'IA du navigateur (avec SA consigne locale) puis, en repli, l'IA en ligne permise.
async function apiPour({ article, entetes }) {
  const m = await etatMoteurs({ sorte: 'annonce', entetes });
  if (m.moteur === 'regles') return { api: null, raison: m.enLigne === 'epuise' ? 'epuise' : 'pas-dispo', m };
  const enLigne = () => apiEnLigne({ sorte: 'annonce', article, entetes });
  if (m.moteur === 'en-ligne') return { api: enLigne(), m };
  const base = apiModele();
  const chrome = base ? { availability: (o) => base.availability(o), create: (o = {}) => base.create({ ...o, initialPrompts: [{ role: 'system', content: CONSIGNE_EBAY }], expectedInputs: [{ type: 'text' }, { type: 'image' }] }) } : null;
  return { api: apiAvecRepli({ apiChrome: chrome, enLignePermise: m.enLigne === 'credit', fabriqueEnLigne: enLigne }), m };
}

export function useAidesIaEbay(f) {
  const { ouvert, pairSel, paires = [], cat, titre, desc, cond, asp, prix, urls = [], modeleFrais, plancherC = null, prixAchat = null, load, save,
    setTitre, setDesc, setCond, setAsp, setPrix, appliquerPubinfo, chercherCategorie, lirePubinfo, dejaSurEbay, choisirPaire,
    enregistrerBrouillonObjet, rouvrirBrouillon, brouillonCourant, preparerLot, entetes } = f;
  const touches = React.useRef(new Set());
  const [, setVersion] = React.useState(0);
  const [posees, setPosees] = React.useState({});
  const [mesures, setMesures] = React.useState({});
  const [aVerifier, setAVerifier] = React.useState([]);
  const [travail, setTravail] = React.useState({ etat: 'repos' });
  const [photosV, setPhotosV] = React.useState(null);
  const [ouiPrix, setOuiPrix] = React.useState(null);
  const [nePlus, setNePlus] = React.useState(false);
  const [voix, setVoix] = React.useState(null);
  const [feuille, setFeuille] = React.useState('');
  const [choix, setChoix] = React.useState([]);
  const [groupe, setGroupe] = React.useState(null);
  const [modeles, setModeles] = React.useState(() => { try { return load(CLE_MODELES_DESC, {}) || {}; } catch (_) { return {}; } });
  const [enLigneLu, setEnLigneLu] = React.useState(undefined);
  React.useEffect(() => { if (!ouvert) return; let vivant = true; etatEnLigne({ entetes }).then((e) => { if (vivant) setEnLigneLu(e == null ? null : e); }).catch(() => { if (vivant) setEnLigneLu(null); }); return () => { vivant = false; }; }, [ouvert, travail.etat === 'fini']); // eslint-disable-line react-hooks/exhaustive-deps
  const regle = (() => { try { return reglePlanCourante(); } catch (_) { return null; } })();
  const porte = porteAidesEbay({ planLu: !!(regle && regle.plan != null), iaOuverte: (() => { try { return iaOuverte(); } catch (_) { return false; } })(), etatEnLigne: enLigneLu });
  const actives = aidesActives(porte);
  const reste = enLigneLu && enLigneLu.annonces && Number.isFinite(enLigneLu.annonces.total) ? Math.max(0, enLigneLu.annonces.total - enLigneLu.annonces.utilise) : null;

  const toucher = React.useCallback((k) => { if (k === 'prix' && !touches.current.has(k)) prixChange(); if (!touches.current.has(k)) { touches.current.add(k); setVersion((v) => v + 1); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const forme = formeVetement(cat && cat.categoryName);

  // Applique une proposition validée : chaque champ par la fusion (SES touches, ce que l'IA avait posé et qui est intact).
  const appliquer = (prop, catLue) => {
    const T = touches.current;
    const vals = { titre: T.has('titre') ? titre : '', description: T.has('description') ? desc : '', etat: T.has('etat') ? cond : '' };
    for (const [k, v] of Object.entries(mesures)) vals['mes:' + k] = v;
    const simple = Object.fromEntries(Object.entries(prop).filter(([k]) => !k.startsWith('asp:') && k !== 'categorie'));
    const fu = fusionnerIa({ valeurs: vals, touches: T, posees, prop: simple });
    const nouv = { ...posees };
    const conds = (catLue && catLue.conditions) || (cat && cat.conditions) || [];
    const chemin = (catLue && catLue.chemin) || (cat && cat.categoryName) || '';
    if ('titre' in fu.patch) { setTitre(fu.patch.titre); nouv.titre = fu.patch.titre; }
    if ('etat' in fu.patch) { setCond(fu.patch.etat); nouv.etat = fu.patch.etat; }
    if ('description' in fu.patch) {
      const c = conds.find((x) => String(x.id) === String(fu.patch.etat || cond)) || null;
      const d = definitionEtat(c && c.label, chemin);
      const t = composerDescriptionIa({ texteIa: fu.patch.description, modele: modeleDuVendeur(modeles, (catLue && catLue.id) || (cat && cat.categoryId)), etat: c ? { label: c.label, definition: d && d.texte } : null, titre: fu.patch.titre || titre });
      setDesc(t); nouv.description = t;
    }
    const mes = {};
    for (const k of fu.rempli) if (k.startsWith('mes:')) { mes[k.slice(4)] = fu.patch[k]; nouv[k] = fu.patch[k]; }
    if (Object.keys(mes).length) setMesures((m) => ({ ...m, ...mes }));
    // Les caractéristiques : sur l'état FRAIS (après la catégorie posée), une à une.
    const aspProp = Object.fromEntries(Object.entries(prop).filter(([k]) => k.startsWith('asp:')));
    if (Object.keys(aspProp).length) {
      setAsp((a0) => {
        const v = Object.fromEntries(Object.keys(aspProp).map((k) => [k, a0[k.slice(4)] || '']));
        const fa = fusionnerIa({ valeurs: v, touches: T, posees, prop: aspProp });
        const out = { ...a0 };
        for (const [k, val] of Object.entries(fa.patch)) { out[k.slice(4)] = val; nouv[k] = val; }
        return out;
      });
    }
    setPosees(nouv);
    return fu.rempli.length + Object.keys(aspProp).filter((k) => !T.has(k)).length;
  };

  const lancer = async () => {
    if (!actives || travail.etat === 'encours') return;
    setTravail({ etat: 'encours', etape: 'photos' }); setPhotosV(null);
    const images = (await Promise.all(urls.slice(0, 4).map(blobDe))).filter(Boolean);
    if (!images.length) { setTravail({ etat: 'echec', raison: 'photos' }); return; }
    const article = identiteArticle({ numero: pairSel && pairSel.num, annonce: pairSel && pairSel.id });
    const { api, raison } = await apiPour({ article, entetes });
    if (!api) { setTravail({ etat: 'echec', raison }); return; }
    let jLu = null, nomLu = '';
    const faits = pairSel ? { titre: pairSel.title, marque: pairSel.marque, taille: pairSel.taille, couleur: pairSel.couleur, matiere: pairSel.matiere, description: pairSel.desc } : { titre };
    const avecCat = cat && cat.categoryId && (touches.current.has('categorie') || (cat.attributs && cat.attributs.length));
    const r = await remplirAnnonceIa({
      api, images, faits,
      catalogue: avecCat ? { categorieId: cat.categoryId, chemin: cat.categoryName, conditions: cat.conditions, attributs: cat.attributs } : { suggestions: [] },
      chercherCategories: async (q) => { const l = await chercherCategorie(q); return Array.isArray(l) ? l.map((c) => ({ id: c.id, nom: c.nom, chemin: [c.chemin, c.nom].filter(Boolean).join(' › ') })) : null; },
      lireCategorie: async (id) => { const j = await lirePubinfo(id, titre || (pairSel && pairSel.title) || ''); if (!j || !j.ok) return null; jLu = j; const c = j.categorie || {}; nomLu = (c.suggeree && c.suggeree.categoryName) || ''; return { conditions: Array.isArray(j.conditions) ? j.conditions : null, attributs: Array.isArray(j.attributs) ? j.attributs : [] }; },
      surEtape: (e) => setTravail((t) => (t.etat === 'encours' ? { ...t, etape: e } : t)),
    });
    if (!r.ok) { setTravail({ etat: 'echec', raison: r.raison }); return; }
    let catLue = null;
    if (r.prop.categorie && jLu && !touches.current.has('categorie')) {
      const s = (r.suggestions || []).find((x) => String(x.id) === r.prop.categorie) || {};
      appliquerPubinfo(jLu, s.nom || nomLu || r.prop.categorie, true);
      catLue = { id: r.prop.categorie, chemin: s.chemin || s.nom || '', conditions: r.categorie.conditions };
    }
    const n = appliquer(r.prop, catLue);
    const av = [...r.aVerifier, ...(r.defautsVus.length ? ['description'] : [])];
    setAVerifier(av);
    setTravail({ etat: 'fini', partiel: r.partiel, n });
    verifierPhotos();
  };

  const verifierPhotos = async () => { const l = urls.slice(0, 12); if (!l.length) { setPhotosV(null); return; } setPhotosV(await Promise.all(l.map((u, i) => verifierPhoto(u, { principale: i === 0 })))); };
  const onMesure = (k, v) => { toucher('mes:' + k); const ch = champsDe(forme).find((c) => c.cle === k); const s = String(v).replace(/[^\d,.]/g, '').slice(0, 6); setMesures((m) => ({ ...m, [k]: s === '' ? '' : (mesureLue(s, ch) != null ? mesureLue(s, ch) : s) })); };
  const condObj = (cat && Array.isArray(cat.conditions) ? cat.conditions : []).find((c) => String(c.id) === String(cond)) || null;
  const def = condObj ? definitionEtat(condObj.label, cat && cat.categoryName) : null;
  // (23 déc., article-pilote) UN SEUL module de prix pour Vinted et eBay : VRM PROPOSE le prix (SES ventes, sinon SA marge —
  // `prixDepart`, jamais l'achat + 10 %), le pose dans un champ VIDE qu'il n'a pas touché, puis demande « Tu es d'accord avec
  // ce prix ? » ; « Valider le prix » éteint (après 12 accords d'affilée, SON oui) ⇒ le prix sûr est posé seul, dit, noté au journal.
  const reglagesPrix = (() => { try { return lireReglagesPublier(load(CLE_PUBLIER_REGLAGES, null)); } catch (_) { return lireReglagesPublier(null); } })();
  const propose = React.useMemo(() => (pairSel ? prixProposeEbay({ article: { titre: pairSel.title, marque: pairSel.marque, categorie: pairSel.categorie, taille: pairSel.taille, etat: pairSel.etat, modele: pairSel.modele },
    ventes: (() => { try { return ventesPourPrix(load, cleNumV); } catch (_) { return []; } })(), prixMiniC: plancherC, prixAchat, marge: reglagesPrix.marge }) : null), [pairSel && pairSel.id, plancherC, prixAchat]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!ouvert || !propose || touches.current.has('prix') || String(prix == null ? '' : prix).trim()) return;
    setPrix(String(propose.prix).replace('.', ',')); setPosees((p) => ({ ...p, prix: String(propose.prix) }));
  }, [ouvert, propose, prix]); // eslint-disable-line react-hooks/exhaustive-deps
  const prixQ = questionPrixEbay({ prix, plancherC, oui: ouiPrix, touche: touches.current.has('prix'), propose, validerPrix: reglagesPrix.validerPrix });
  const onOuiPrix = () => {
    if (prixQ.etat !== 'aDemander') return;
    setOuiPrix(prixQ.prixC / 100);
    try { const R = lireReglagesPublier(load(CLE_PUBLIER_REGLAGES, null)); const R1 = changerReglagePublier(R, 'accords', noterAccordPrix(R.accords, { propose: propose ? propose.prix : null, final: prixQ.prixC / 100 })); save(CLE_PUBLIER_REGLAGES, R1); if (proposerNePlusDemander(R1)) setNePlus(true); } catch (_) {}
  };
  const onNePlus = (oui) => { setNePlus(false); try { const R = lireReglagesPublier(load(CLE_PUBLIER_REGLAGES, null)); save(CLE_PUBLIER_REGLAGES, oui ? changerReglagePublier(R, 'validerPrix', false) : changerReglagePublier(R, 'accords', 0)); } catch (_) {} setVersion((v) => v + 1); };
  // Un prix CHANGÉ par lui remet le compteur d'accords à zéro (comme Créer une annonce).
  const prixChange = () => { try { const R = lireReglagesPublier(load(CLE_PUBLIER_REGLAGES, null)); if (R.accords) save(CLE_PUBLIER_REGLAGES, changerReglagePublier(R, 'accords', 0)); } catch (_) {} };
  // Après une publication réussie : un prix posé seul par VRM est noté au journal (geste « prix », prixSeul).
  const noterPublie = (numero) => { if (prixQ.etat !== 'poseSeul') return; try { save(CLE_JOURNAL_SEUL, noterJournalSeul(load(CLE_JOURNAL_SEUL, []), { geste: 'prix', numero: String(numero || ''), prixSeul: true, compte: 'ebay' })); } catch (_) {} };
  const onSemblable = (titre || desc) ? () => {
    const b = brouillonSemblable({ ...brouillonCourant(), ia: iaBrouillon() });
    if (!b) return;
    touches.current = new Set(); setPosees({}); setOuiPrix(null); setPhotosV(null);
    setAVerifier(b.ia.aVerifier || []); setTravail({ etat: 'repos' });
    rouvrirBrouillon(b);
  } : null;
  const onVoix = reconnaissanceDisponible() ? async () => {
    setVoix({ ecoute: true, message: tr('epia.voix.exemple') });
    const e = await ecouterUnePhrase({ langue: 'fr-FR' });
    if (!e.ok) { setVoix({ ecoute: false, message: e.raison === 'refus' ? tr('epia.voix.refus') : tr('epia.voix.exemple') }); return; }
    const c = lireCommande(e.phrase);
    if (!c.ok) { setVoix({ ecoute: false, message: '« ' + c.entendu + ' » — ' + tr('epia.voix.manque', { m: c.manque.map((x) => tr('epia.voix.m.' + x)).join(', ') }) }); return; }
    const p = (paires || []).filter((x) => cleNumV(x.num) === cleNumV(c.numero));
    if (p.length !== 1) { setVoix({ ecoute: false, message: tr('epia.voix.introuvable', { n: c.numero }) }); return; }
    choisirPaire(p[0]);
    const px = (c.prixC / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');
    setTimeout(() => { setPrix(px); toucher('prix'); }, 0);
    setVoix({ ecoute: false, message: tr('epia.voix.ok', { n: c.numero, p: px }) });
  } : null;

  // « Plusieurs d'un coup » : une génération par article coché ⇒ un brouillon chacun (partagé téléphone / ordinateur).
  const preparerGroupe = async () => {
    const arts = (paires || []).filter((p) => choix.includes(String(p.id)));
    setGroupe({ enCours: true, lignes: [] });
    const r = await executerGroupe({
      articles: arts, dejaSurEbay: (x) => !!(dejaSurEbay && dejaSurEbay(x)),
      surLigne: (l) => setGroupe((g) => ({ ...g, lignes: [...(g.lignes || []), l] })),
      remplir: async (x) => {
        const images = (await Promise.all((x.photos || []).slice(0, 4).map(blobDe))).filter(Boolean);
        if (!images.length) return { ok: false, raison: 'photos' };
        const { api, raison } = await apiPour({ article: identiteArticle({ numero: x.num, annonce: x.id }), entetes });
        if (!api) return { ok: false, raison };
        let jLu = null;
        const r1 = await remplirAnnonceIa({ api, images, faits: { titre: x.title, marque: x.marque, taille: x.taille, description: x.desc }, catalogue: { suggestions: [] },
          chercherCategories: async (q) => { const l = await chercherCategorie(q); return Array.isArray(l) ? l.map((c) => ({ id: c.id, nom: c.nom, chemin: [c.chemin, c.nom].filter(Boolean).join(' › ') })) : null; },
          lireCategorie: async (id) => { const j = await lirePubinfo(id, x.title || ''); if (!j || !j.ok) return null; jLu = j; return { conditions: Array.isArray(j.conditions) ? j.conditions : null, attributs: Array.isArray(j.attributs) ? j.attributs : [] }; } });
        if (!r1.ok) return { ok: false, raison: r1.raison };
        const asp1 = Object.fromEntries(Object.entries(r1.prop).filter(([k]) => k.startsWith('asp:')).map(([k, v]) => [k.slice(4), v]));
        const s = (r1.suggestions || []).find((c) => String(c.id) === r1.prop.categorie) || {};
        const conds = r1.categorie.conditions || [];
        const c = conds.find((y) => String(y.id) === r1.prop.etat) || null;
        const d = c ? definitionEtat(c.label, s.chemin) : null;
        const brouillon = {
          pairId: x.id, numero: x.num || '', titre: r1.prop.titre || x.title || '', prix: x.prix != null ? String(x.prix) : '', quantite: '1', etat: r1.prop.etat || '',
          description: r1.prop.description ? composerDescriptionIa({ texteIa: r1.prop.description, modele: modeleDuVendeur(modeles, r1.prop.categorie), etat: c ? { label: c.label, definition: d && d.texte } : null }) : (x.desc || ''),
          photos: (x.photos || []).filter((u) => /^https?:\/\//.test(String(u))), categorie: r1.prop.categorie && jLu ? { id: r1.prop.categorie, nom: s.nom || r1.prop.categorie, requis: (r1.categorie.attributs || []).filter((a) => a.requis).map((a) => a.nom) } : null,
          aspects: asp1, cover: x.cover || null,
          ia: { mobile: true, forme: formeVetement(s.chemin) || undefined, posees: r1.prop, aVerifier: [...r1.aVerifier, 'prix'], touches: [], mesures: Object.fromEntries(Object.entries(r1.prop).filter(([k]) => k.startsWith('mes:')).map(([k, v]) => [k.slice(4), v])) },
        };
        const id = await enregistrerBrouillonObjet(brouillon);
        if (!id) return { ok: false, raison: 'ecriture' };
        return { ok: true, aVerifier: brouillon.ia.aVerifier, brouillonId: id };
      },
    });
    setGroupe({ enCours: false, ...r });
  };
  const faireLot = () => { const pl = planLot((paires || []).filter((p) => choix.includes(String(p.id)))); if (!pl.ok) return; preparerLot(pl.articles.map((a) => String(a.id))); setFeuille(''); setTimeout(() => lancerLot(pl), 0); };
  const lancerLot = async (pl) => {
    setTravail({ etat: 'encours', etape: 'photos' });
    const images = (await Promise.all(pl.articles.map((a) => (a.photos || [])[0]).filter(Boolean).slice(0, 4).map(blobDe))).filter(Boolean);
    if (!images.length) { setTravail({ etat: 'echec', raison: 'photos' }); return; }
    const { api, raison } = await apiPour({ article: identiteArticle({ numero: pl.numeros[0] }), entetes });
    if (!api) { setTravail({ etat: 'echec', raison }); return; }
    const r = await remplirAnnonceIa({ api, images, faits: faitsDuLot(pl), catalogue: cat && cat.categoryId ? { categorieId: cat.categoryId, chemin: cat.categoryName, conditions: cat.conditions, attributs: cat.attributs } : { suggestions: [] },
      chercherCategories: async (q) => { const l = await chercherCategorie(q); return Array.isArray(l) ? l.map((c) => ({ id: c.id, nom: c.nom, chemin: [c.chemin, c.nom].filter(Boolean).join(' › ') })) : null; } });
    if (!r.ok) { setTravail({ etat: 'echec', raison: r.raison }); return; }
    appliquer(Object.fromEntries(Object.entries(r.prop).filter(([k]) => k === 'titre' || k === 'description')), null);
    setAVerifier(r.aVerifier);
    setTravail({ etat: 'fini', partiel: r.partiel });
  };

  const iaBrouillon = () => ({ mobile: true, forme: forme || undefined, touches: [...touches.current], posees, aVerifier, mesures: Object.fromEntries(Object.entries(mesures).filter(([, v]) => v !== '' && v != null)) });
  const restaurer = (ia) => {
    const o = ia && typeof ia === 'object' ? ia : {};
    touches.current = new Set(Array.isArray(o.touches) ? o.touches : []); setPosees(o.posees && typeof o.posees === 'object' ? o.posees : {});
    setAVerifier(Array.isArray(o.aVerifier) ? o.aVerifier : []); setMesures(o.mesures && typeof o.mesures === 'object' ? o.mesures : {});
    setTravail({ etat: 'repos' }); setPhotosV(null); setOuiPrix(null); setVersion((v) => v + 1);
  };
  const avMesures = champsDe(forme).filter((c) => !(mesures[c.cle] > 0)).map((c) => c.cle);
  const props = {
    porte, reste, travail: travail.etat === 'fini' ? { ...travail, bilan: bilanIa({ rempli: Object.keys(posees), aVerifier, touches: touches.current }) } : travail,
    onLancer: lancer, etatEbay: condObj ? { id: condObj.id, label: condObj.label, definition: def && def.texte } : null,
    mesures: forme ? { forme, valeurs: mesures, aVerifier: avMesures, ia: Object.keys(posees).filter((k) => k.startsWith('mes:')).map((k) => k.slice(4)) } : null, onMesure,
    photos: photosV, onVerifierPhotos: urls.length ? verifierPhotos : null,
    recevras: ceQueTuRecevras({ prix, modele: modeleFrais }), prixQ, onOuiPrix, nePlus, onNePlus,
    onSemblable, onPlusieurs: () => { setFeuille('plusieurs'); setGroupe(null); }, voix, onVoix, onModele: () => setFeuille('modele'),
  };
  const enregistrerModeles = (m) => { setModeles(m); try { save(CLE_MODELES_DESC, m); } catch (_) {} setFeuille(''); };
  const feuilles = actives ? (
    <>
      <Feuille ouverte={feuille === 'plusieurs'} onFermer={() => setFeuille('')} titre={tr('epia.groupe.titre')} attrs={{ 'data-epia-feuille': 'plusieurs' }}>
        <div className="epia-feuille">
          <p className="epia-note">{tr('epia.groupe.sous')}</p>
          <ul className="epia-choix">
            {(paires || []).slice(0, 200).map((p) => { const l = groupe && (groupe.lignes || []).find((x) => x.id === String(p.id)); return (
              <li key={p.id}><label data-epia-choix={p.id}>
                <input type="checkbox" checked={choix.includes(String(p.id))} disabled={!!(groupe && groupe.enCours)} onChange={(e) => setChoix((c) => (e.target.checked ? [...c, String(p.id)] : c.filter((x) => x !== String(p.id))))}/>
                <span>{p.num ? 'N° ' + p.num + ' · ' : ''}{p.title || ''}</span>
                {l ? <span className="epia-etat-ligne" data-epia-groupe-etat={l.etat}>{tr('epia.groupe.e.' + l.etat, { n: String(l.nVerifier || 0) })}</span> : null}
              </label></li>); })}
          </ul>
          {groupe && !groupe.enCours && groupe.compte ? <p className="epia-note" role="status" data-epia-groupe-fin="">{tr('epia.groupe.fin', { p: String(groupe.compte.pret), v: String(groupe.compte.verifier), e: String(groupe.compte.echec) })} · {tr('epia.groupe.publier')}</p> : null}
          <div className="epia-actions" style={{ gridTemplateColumns: 'repeat(2, minmax(0,1fr))' }}>
            <Bouton variante="teinte" icone={<Glyphe nom="spark" taille={16}/>} indisponible={!choix.length} chargement={!!(groupe && groupe.enCours)} onClick={() => { preparerGroupe(); return ''; }} attrs={{ 'data-epia-groupe-lancer': String(choix.length) }}>{tr('epia.groupe.lancer', { n: String(choix.length) })}</Bouton>
            <Bouton variante="teinte" icone={<Glyphe nom="pile" taille={16}/>} indisponible={choix.length < 2} onClick={() => { faireLot(); return ''; }} attrs={{ 'data-epia-lot': '' }}>{tr('epia.groupe.lot')}</Bouton>
          </div>
        </div>
      </Feuille>
      <FeuilleModele ouverte={feuille === 'modele'} onFermer={() => setFeuille('')} modeles={modeles} cat={cat} onEnregistrer={enregistrerModeles}/>
    </>) : null;
  return { props, toucher, iaBrouillon, restaurer, feuilles, mesuresPourDescription: { forme, valeurs: mesures }, prixBloque: actives && prixBloquePublication(prixQ), noterPublie };
}

function FeuilleModele({ ouverte, onFermer, modeles, cat, onEnregistrer }) {
  const [g, setG] = React.useState(''); const [c, setC] = React.useState('');
  const id = cat && cat.categoryId ? String(cat.categoryId) : '';
  React.useEffect(() => { if (!ouverte) return; setG(String((modeles && modeles.general) || '')); setC(String((id && modeles && modeles.parCategorie && modeles.parCategorie[id]) || '')); }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('epia.modele.titre')} attrs={{ 'data-epia-feuille': 'modele' }}>
      <div className="epia-feuille epia-modele">
        <p className="epia-note">{tr('epia.modele.aide')}</p>
        <label className="epia-ligne-lib">{tr('epia.modele.general')}<textarea value={g} onChange={(e) => setG(e.target.value.slice(0, 4000))} data-epia-modele-general=""/></label>
        {id ? <label className="epia-ligne-lib">{tr('epia.modele.categorie', { c: String(cat.categoryName || id).split(/[:›]/).pop().trim() })}<textarea value={c} onChange={(e) => setC(e.target.value.slice(0, 4000))} data-epia-modele-categorie={id}/></label> : null}
        <Bouton variante="teinte" icone={<Glyphe nom="check" taille={16}/>} onClick={() => { const pc = { ...((modeles && modeles.parCategorie) || {}) }; if (id) { if (c.trim()) pc[id] = c; else delete pc[id]; } onEnregistrer({ general: g, parCategorie: pc }); return ''; }} attrs={{ 'data-epia-modele-enregistrer': '' }}>{tr('epia.modele.enregistrer')}</Bouton>
      </div>
    </Feuille>);
}
