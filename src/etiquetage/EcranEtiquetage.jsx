// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ÉCRAN « ÉTIQUETAGE » (22 déc. 2026, lot extension-etiquetage) — toutes les offres payantes, Extension à 10 € comprise
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : l'offre à 10 € inclut « l'étiquetage de la personne » — SON N° (titre, description, photo) reconnu,
// rangé à part (`vrm_numeros_vendeur`), tamponné sur ses bordereaux imprimés À LA SUITE ; la photo qui ne montre que le N°
// retirée de l'annonce (SA confirmation la première fois) ; le N° ajouté au titre ou à la description s'il le veut.
// La règle : src/etiquetage/numeroVendeur.js (pure). Cet écran : lire, appeler la règle, dessiner, écrire SES choix.
//   · AUCUN montant ici (l'offre Extension n'a pas les ventes) : des titres, des N°, des nombres de bordereaux ;
//   · « Imprimer N bordereaux » : le geste existant de Ventes (`poserPendingBordPrint('imprimer')`) — l'aperçu avant
//     impression, les confirmations des N° (à vérifier sur son carton, porté par deux fiches), le PDF à la suite ;
//   · au Gratuit, l'écran est en aperçu flouté (src/abonnement/offresApp.js) et ne lance aucune reconnaissance.
import React from 'react';
import { useCalcul } from '../calculs/useCalcul.js';
import { tr, nombre } from '../i18n/index.js';
import { Page, Groupe, Rangee, Segmente, Bouton, Feuille, Champ } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { load, save, toast, askText, poserPendingBordPrint, fetchVintedListings, vmrPhoto, extSait, EXT_CAPACITES } from '../App.jsx';
import { publicationColisFraiche } from '../design/carteChiffres.js';   // (30 déc.) une publication de plus de 12 h ne se croit pas
import { lireFichesModif } from '../modifierAnnonces.js';
import { agirMaintenant, envoyerGeste } from '../agir/porte.js';
import {
  CLE_REGLAGE_NUMERO_VENDEUR, CLE_NUMEROS_VENDEUR, lireReglageNumeroVendeur, avecReglage, numeroDuVendeur, decisionNumeroVendeur, entreeNumeroVendeur,
  cleAnnonceVendeur, decisionPhotoEtiquette, photosALire, modificationNumero, doublonsNumeroVendeur, apercuReconnaissance, numeroFormate, valeurValide,
} from './numeroVendeur.js';
import { lirePhotoNumero } from './lirePhoto.js';
import { iaPermiseParOffre } from '../iaNavigateur.js';   // (23 déc.) LA porte de l'IA (`iaPermise`, plan-regle.js) — aucune liste ici
import { etiquetagePermisIci, numerosVendeurRanges } from './numeroVendeurApp.js';
import './etiquetage.css';
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

// Bornes d'une visite : des photos lues localement (lent) et des modifications envoyées (dans les plafonds de l'extension).
const PHOTOS_PAR_VISITE = 24, MODIFS_PAR_VISITE = 5;
// (22 déc., reprise) Retirer la photo-étiquette demande une extension qui SAIT le faire (`retirerphotoetiquette`, background.js) :
// tant que la capacité n'a pas SA version dans EXT_CAPACITES (montée au train), rien ne part — `extSait` d'une capacité inconnue
// se compare à la version attendue et dirait « ok » à une extension qui l'ignore (« pas su » ne vaut pas « oui »).
export const retraitPhotoSu = () => Object.prototype.hasOwnProperty.call(EXT_CAPACITES || {}, 'retirerphotoetiquette') && extSait('retirerphotoetiquette') === 'ok';
const prixDe = (it) => { const p = it && it.price; const n = Number(p && typeof p === 'object' ? p.amount : p); return Number.isFinite(n) && n > 0 ? n : null; };
const photosDe = (it) => (Array.isArray(it && it.photos) ? it.photos : []).filter((p) => p && p.id != null);
const urlPhoto = (p) => String((p && (p.full_size_url || p.url)) || '');

export default function EcranEtiquetage({ comptesVinted = undefined, onNav = null }) {
  const permis = etiquetagePermisIci();
  // (23 déc.) L'IA du navigateur (lire « une étiquette seule » sur une photo) : `iaPermise` par la porte de l'app. Fermée ⇒
  // les moteurs de texte seuls, et aucune photo retirée. L'écran le DIT (une ligne des réglages).
  const ia = iaPermiseParOffre();
  const [reglage, setReglageEtat] = React.useState(() => lireReglageNumeroVendeur(load(CLE_REGLAGE_NUMERO_VENDEUR, null)));
  const [ranges, setRanges] = React.useState(() => numerosVendeurRanges());
  const [annonces, setAnnonces] = React.useState(undefined);   // undefined en cours · null pas su · []
  const [lecturePartielle, setLecturePartielle] = React.useState(false);   // (30 déc.) un compte pas lu : une annonce absente n'est pas « partie »
  const [questions, setQuestions] = React.useState([]);
  const [photosEnDoute, setPhotosEnDoute] = React.useState([]);
  const [confirmer, setConfirmer] = React.useState(null);      // la PREMIÈRE photo-étiquette sûre : { annonce, dec }
  const [prefixesTxt, setPrefixesTxt] = React.useState(() => lireReglageNumeroVendeur(load(CLE_REGLAGE_NUMERO_VENDEUR, null)).prefixes.join(', '));
  const [analyse, setAnalyse] = React.useState(null);          // { photosLues, posees, modifs }
  const calcul = useCalcul();   // (31 déc., revue) les colis manquants se lisent seuls
  // (30 déc., revue colis n° 2) « Bordereaux à imprimer » = LE LOT (`vrm_colis_prets.liste`, les mêmes lignes que « Imprimer N »),
  // plus toutes les ventes à expédier ; une publication de plus de 12 h est « pas su » (comme Aujourd'hui).
  const pretsLu = load('vrm_colis_prets', null), prets = publicationColisFraiche(pretsLu) ? pretsLu : null;
  const nLot = prets && Number.isFinite(Number(prets.lot)) ? Number(prets.lot) : null;
  // (30 déc.) Le réglage COURANT, relu juste avant chaque envoi : un « non » posé pendant l'analyse arrête l'envoi.
  const reglageRef = React.useRef(reglage); reglageRef.current = reglage;
  const memeReglage = (r0) => { const c = reglageRef.current || {}; return c.retirerPhoto === r0.retirerPhoto && c.format === r0.format && c.ou === r0.ou && (c.prefixes || []).join('|') === (r0.prefixes || []).join('|'); };
  // Le plafond de modifications vaut par VISITE de l'écran, pas par course (un réglage changé relançait 5 envois de plus).
  const modifsVisite = React.useRef(0);
  // Les préfixes se posent dans le réglage une fois la frappe finie (chaque lettre relançait l'analyse entière).
  React.useEffect(() => { const t = setTimeout(() => { const l = prefixesTxt.split(','); if (l.map((x) => x.trim()).filter(Boolean).join('|') !== (reglage.prefixes || []).join('|')) setReglage({ prefixes: l }); }, 900); return () => clearTimeout(t); }, [prefixesTxt]);   // eslint-disable-line react-hooks/exhaustive-deps

  const setReglage = (patch) => { const r = avecReglage(reglage, patch); setReglageEtat(r); save(CLE_REGLAGE_NUMERO_VENDEUR, r); };
  const ecrireRanges = (maj) => { const n = { ...numerosVendeurRanges(), ...maj }; save(CLE_NUMEROS_VENDEUR, n); setRanges(n); };

  // 1. SES annonces Vinted (la copie captée par l'extension, jamais Vinted par le serveur) et leurs descriptions lues.
  React.useEffect(() => {
    if (!permis) return undefined;
    if (comptesVinted === undefined) return undefined;
    if (!Array.isArray(comptesVinted)) { setAnnonces(null); return undefined; }
    let stop = false;
    (async () => {
      const out = []; let lus = 0, rates = 0;
      for (const acc of comptesVinted) {
        if (!acc || !acc.vinted_user_id) continue;
        let r = null; try { r = await fetchVintedListings(acc, 1); } catch (_) { r = null; }
        // (30 déc., revue colis n° 2) Une lecture RATÉE (`ok: false`, la base qui ne répond pas) n'est pas « aucune annonce ».
        if (!r || r.ok === false || !Array.isArray(r.items)) { rates++; continue; }
        lus++;
        if (r && Array.isArray(r.items)) for (const it of r.items) if (it && it.id != null) out.push({ id: String(it.id), site: 'vinted', uid: String(acc.vinted_user_id), titre: String(it.title || ''), prix: prixDe(it), photos: photosDe(it) });
      }
      let fiches = null; try { fiches = await lireFichesModif(out.map((a) => a.id)); } catch (_) { fiches = null; }
      for (const a of out) { const f = fiches && fiches[a.id]; if (f && typeof f.description === 'string') a.description = f.description; }
      if (!stop) { setAnnonces(lus === 0 && rates > 0 ? null : out); setLecturePartielle(rates > 0); }
    })();
    return () => { stop = true; };
  }, [permis, comptesVinted]);

  // 2. LA RECONNAISSANCE : ce qui est sûr se range seul ; le reste est une question. Les photos, lues localement.
  React.useEffect(() => {
    if (!permis || !reglage.actif || !Array.isArray(annonces) || !annonces.length) return undefined;
    let stop = false;
    (async () => {
      const deja = numerosVendeurRanges(), poses = {}, qs = [], doutes = [];
      let photosLues = 0, modifs = 0;
      for (const a of annonces) {
        if (stop) return;
        const k = cleAnnonceVendeur(a.site, a.id);
        let photo = null, photoLue = null;
        const idx = photosALire(a.photos, reglage);
        // De la dernière vers la première (« Toutes ») : la première photo où un N° est lu est retenue.
        for (const i of idx.slice().reverse()) {
          if (stop || photosLues >= PHOTOS_PAR_VISITE) break;
          const p = a.photos[i];
          let du = null; try { du = await vmrPhoto(urlPhoto(p)); } catch (_) { du = null; }
          if (!du) continue;
          photosLues++;
          const lu = await lirePhotoNumero(du, { ia });
          if (lu && lu.etat === 'lu') { photo = lu; photoLue = { photo: lu, id: String(p.id) }; break; }
        }
        const lecture = numeroDuVendeur({ titre: a.titre, description: a.description, photo }, reglage);
        const d = decisionNumeroVendeur({ lecture, actuel: deja[k] || null });
        if (d.action === 'poser') poses[k] = entreeNumeroVendeur(d.valeur, { source: d.source });
        if (d.action === 'question') qs.push({ k, a, choix: d.choix, raison: d.raison });
        const valeur = d.action === 'poser' ? d.valeur : (deja[k] && deja[k].valeur) || '';
        // La photo-étiquette : SÛRE ⇒ retirée (la 1re fois, SA confirmation) ; doute ⇒ gardée, on lui demande.
        if (valeur && photoLue && !(deja[k] && deja[k].photoRetiree) && retraitPhotoSu()) {
          const dp = decisionPhotoEtiquette({ photos: a.photos.map((p) => String(p.id)), id: photoLue.id, lecturePhoto: photoLue.photo, reglage, permis });
          if (dp.action === 'question') doutes.push({ k, a, valeur });
          if (dp.action === 'confirmer' && !stop) { setConfirmer((c) => c || { a, k, valeur, photoId: photoLue.id }); }
          if (dp.action === 'retirer' && modifsVisite.current < MODIFS_PAR_VISITE && agirMaintenant('vinted', a.uid, 'modifier', 'file').ok && a.prix) {
            if (stop || !reglageRef.current.retirerPhoto || !memeReglage(reglage)) return;
            const r = await envoyerGeste({ site: 'vinted', compte: a.uid, geste: 'modifier', distGeste: 'modifier', args: { id: a.id, prixAvant: a.prix, retirerPhoto: photoLue.id, numeroVendeur: valeur }, confirme: true });
            if (r && r.ok) { modifs++; modifsVisite.current++; poses[k] = { ...(poses[k] || deja[k]), photoRetiree: { id: photoLue.id, at: new Date().toISOString() } }; ecrireRanges({ [k]: poses[k] }); }
          }
        }
        // « Où mettre le numéro » : seulement le champ choisi, par la modification existante.
        if (valeur && reglage.ou !== 'vrm' && modifsVisite.current < MODIFS_PAR_VISITE && a.prix && agirMaintenant('vinted', a.uid, 'modifier', 'file').ok) {
          const m = modificationNumero({ titre: a.titre, description: a.description, valeur, reglage });
          if (m && (stop || !memeReglage(reglage))) return;
          if (m) { const r = await envoyerGeste({ site: 'vinted', compte: a.uid, geste: 'modifier', distGeste: 'modifier', args: { id: a.id, prixAvant: a.prix, ...m }, confirme: true }); if (r && r.ok) { modifs++; modifsVisite.current++; } }
        }
      }
      if (stop) return;
      if (Object.keys(poses).length) ecrireRanges(poses);
      setQuestions(qs); setPhotosEnDoute(doutes); setAnalyse({ photosLues, posees: Object.keys(poses).length, modifs });
    })();
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permis, ia, annonces, reglage.actif, reglage.photo, reglage.motifsDefaut, reglage.finTitre, reglage.prefixes.join('|'), reglage.ou, reglage.retirerPhotoAccord, reglage.retirerPhoto, reglage.format]);

  const choisir = (q, valeur) => { const e = entreeNumeroVendeur(valeur, { source: 'main', manuel: true }); if (e) ecrireRanges({ [q.k]: e }); setQuestions((l) => l.filter((x) => x.k !== q.k)); };
  const modifierNumero = async (k, avant) => {
    const v = await askText({ title: tr('etqv.modifier.titre'), desc: tr('etqv.modifier.desc'), value: avant || '' });
    if (v == null) return;
    const e = entreeNumeroVendeur(String(v).trim(), { source: 'main', manuel: true });
    if (!e) { toast(tr('etqv.modifier.invalide')); return; }
    ecrireRanges({ [k]: e });
  };
  const imprimer = () => { poserPendingBordPrint('imprimer'); if (onNav) onNav('cat_bord'); };

  const titreDe = {}; for (const a of Array.isArray(annonces) ? annonces : []) titreDe[cleAnnonceVendeur(a.site, a.id)] = a.titre;
  const presentes = new Set(Object.keys(titreDe));
  const mesNumeros = Object.entries(ranges).filter(([, e]) => e && valeurValide(String(e.valeur || '')));
  const doublons = doublonsNumeroVendeur(mesNumeros.map(([k, e]) => ({ id: k.split(':').slice(1).join(':'), site: k.split(':')[0], valeur: e.valeur, presente: presentes.has(k) ? true : (lecturePartielle ? undefined : false) })));
  const apercu = Array.isArray(annonces) ? apercuReconnaissance(annonces, reglage) : null;
  const liste = prets && Array.isArray(prets.liste) ? prets.liste : null;
  const imprimeDe = (x) => { const k = x && x.item ? cleAnnonceVendeur('vinted', x.item) : null; const v = k && ranges[k] && valeurValide(String(ranges[k].valeur || '')) ? String(ranges[k].valeur) : ''; return reglage.imprimer === 'vendeur' && v ? numeroFormate(v, 'diese') : (x.num ? 'N° ' + x.num : v ? numeroFormate(v, 'diese') : 'N° ?'); };

  return (
    <Page titre={tr('etqv.titre')} attrs={{ 'data-ecran-etiquetage': permis ? 'ouvert' : 'ferme', 'data-etq-imprimer': reglage.imprimer }}>
      <Groupe titre={tr('etqv.bord.titre')} pied={tr('etqv.bord.pied')} attrs={{ 'data-etq-bordereaux': liste ? liste.length : '—' }}>
        {liste === null ? <Rangee titre={tr(calcul.calcule ? 'calcul.colis' : 'etqv.bord.pasSu')} valeur={calcul.calcule ? null : tr('commun.reessayer')} onClick={calcul.calcule ? undefined : calcul.relancer} attrs={{ 'data-etq-calcul': calcul.etat, role: 'status' }}/> : liste.length === 0 ? <Rangee titre={tr('etqv.bord.aucun')}/>
          : <>{liste.slice(0, 30).map((x) => <Rangee key={x.cle || (x.item ? 'item-' + x.item : [x.uid, x.num, x.jour, x.heure, x.nom].join('|'))} titre={String(x.nom || '') || tr('etqv.sansTitre')} valeur={imprimeDe(x)} valeurForte attrs={{ 'data-etq-bord': imprimeDe(x) }}/>)}
            {liste.length > 30 ? <Rangee titre={tr('crv2.etq.autres', { n: liste.length - 30 })} attrs={{ 'data-etq-bord-autres': String(liste.length - 30) }}/> : null}</>}
      </Groupe>
      <div className="etqv-plein">
        <Bouton variante="plein" large indisponible={!permis || nLot === 0} raison={!permis ? tr('etqv.offre') : nLot === 0 ? tr('etqv.bord.aucun') : ''} onClick={imprimer} attrs={{ 'data-etq-imprimer-n': nLot == null ? '—' : String(nLot) }}>
          {nLot ? tr('etqv.imprimerN', { n: nLot }) : tr('etqv.imprimer')}
        </Bouton>
        <Pourquoi>{tr('etqv.imprimer.pourquoi')}</Pourquoi>
      </div>

      {doublons.length ? <Groupe titre={tr('etqv.doublons.titre')} attrs={{ 'data-etq-doublons': doublons.length }}>
        {doublons.map((d) => <Rangee key={d.site + d.cle} titre={<span className="etqv-doublon">{tr('etqv.doublons.ligne', { n: d.valeur, k: d.ids.length })}</span>} sousTitre={d.ids.map((id) => titreDe[d.site + ':' + id] || id).join(' · ')} attrs={{ 'data-etq-doublon': d.valeur }}/>)}
      </Groupe> : null}

      {questions.length ? <Groupe titre={tr('etqv.questions.titre')} attrs={{ 'data-etq-questions': questions.length }}>
        {questions.map((q) => <Rangee key={q.k} titre={tr('etqv.question', { choix: q.choix.join(tr('etqv.ou')) })} sousTitre={q.a.titre}
          pied={<div className="etqv-choix">{q.choix.map((c) => <Bouton key={c} variante="teinte" taille="compact" onClick={() => choisir(q, c)} attrs={{ 'data-etq-choix': c }}>{c}</Bouton>)}</div>}/>)}
      </Groupe> : null}

      {photosEnDoute.length ? <Groupe titre={tr('etqv.photosDoute.titre')} pied={tr('etqv.photosDoute.pied')} attrs={{ 'data-etq-photos-doute': photosEnDoute.length }}>
        {photosEnDoute.map((x) => <Rangee key={x.k} titre={x.a.titre} valeur={numeroFormate(x.valeur, 'diese')}/>)}
      </Groupe> : null}

      <Groupe titre={tr('etqv.reglages.titre')}>
        <Rangee titre={tr('etqv.r.imprimer')} pied={<Segmente libelle={tr('etqv.r.imprimer')} valeur={reglage.imprimer} onChange={(v) => setReglage({ imprimer: v })}
          options={[{ cle: 'vendeur', libelle: tr('etqv.r.imprimer.vendeur') }, { cle: 'vrm', libelle: tr('etqv.r.imprimer.vrm') }]}/>}/>
        <Rangee titre={tr('etqv.r.actif')} interrupteur={{ actif: reglage.actif, onChange: (v) => setReglage({ actif: v }), libelle: tr('etqv.r.actif') }} attrs={{ 'data-etq-actif': reglage.actif ? '1' : '0' }}/>
        <Rangee titre={tr('etqv.r.formes')} sousTitre={tr('etqv.r.formesSous')} interrupteur={{ actif: reglage.motifsDefaut, onChange: (v) => setReglage({ motifsDefaut: v }), libelle: tr('etqv.r.formes') }}/>
        <Rangee titre={tr('etqv.r.finTitre')} sousTitre={tr('etqv.r.finTitreSous')} interrupteur={{ actif: reglage.finTitre, onChange: (v) => setReglage({ finTitre: v }), libelle: tr('etqv.r.finTitre') }}/>
        <div className="etqv-champ"><Champ libelle={tr('etqv.r.prefixes')} valeur={prefixesTxt} onChange={(v) => setPrefixesTxt(v)} attrs={{ 'data-etq-prefixes': '' }}/></div>
        <Rangee titre={tr('etqv.r.photo')} pied={<Segmente libelle={tr('etqv.r.photo')} valeur={reglage.photo} onChange={(v) => setReglage({ photo: v })}
          options={[{ cle: 'derniere', libelle: tr('etqv.r.photo.derniere') }, { cle: 'toutes', libelle: tr('etqv.r.photo.toutes') }, { cle: 'aucune', libelle: tr('etqv.r.photo.aucune') }]}/>}/>
        <Rangee titre={tr('etqv.r.lecture')} valeur={ia ? tr('etqv.r.lecture.ia') : tr('etqv.r.lecture.sansIa')} sousTitre={ia ? '' : tr('etqv.r.lecture.sansIaSous')} attrs={{ 'data-etq-ia': ia ? '1' : '0' }}/>
        <Rangee titre={tr('etqv.r.retirer')} sousTitre={tr('etqv.r.retirerSous')} interrupteur={{ actif: reglage.retirerPhoto, onChange: (v) => setReglage({ retirerPhoto: v }), libelle: tr('etqv.r.retirer') }} attrs={{ 'data-etq-retirer': reglage.retirerPhoto ? '1' : '0' }}/>
        <Rangee titre={tr('etqv.r.ou')} pied={<Segmente className="ro-seg-colonne" libelle={tr('etqv.r.ou')} valeur={reglage.ou} onChange={(v) => setReglage({ ou: v })}
          options={[{ cle: 'vrm', libelle: tr('etqv.r.ou.vrm') }, { cle: 'titre', libelle: tr('etqv.r.ou.titre') }, { cle: 'description', libelle: tr('etqv.r.ou.description') }]}/>}/>
        {reglage.ou !== 'vrm' ? <Rangee titre={tr('etqv.r.format')} pied={<Segmente libelle={tr('etqv.r.format')} valeur={reglage.format} onChange={(v) => setReglage({ format: v })}
          options={[{ cle: 'diese', libelle: '#A45' }, { cle: 'ref', libelle: 'Réf. A45' }, { cle: 'no', libelle: 'N° A45' }]}/>}/> : null}
      </Groupe>

      <Groupe titre={tr('etqv.apercu.titre')} pied={analyse ? tr('etqv.apercu.pied', { p: analyse.photosLues, n: analyse.posees, m: analyse.modifs }) : ''} attrs={{ 'data-etq-apercu': apercu ? `${apercu.lus}/${apercu.total}` : '—' }}>
        {!permis ? <Rangee titre={tr('etqv.offre')}/> : annonces === undefined ? <Rangee titre={tr('etqv.apercu.lecture')}/> : annonces === null ? <Rangee titre={tr('etqv.apercu.pasSu')}/>
          : <>
            {/* (26 déc.) Une barre, deux nombres : combien d'annonces portent un N° lu, combien attendent SA réponse. */}
            <div className="ro-etq" data-etq-resume="" role="img" aria-label={tr('etqv.apercu.resume', { lus: apercu.lus, total: apercu.total, q: apercu.questions })}>
              <p className="ro-val">{nombre(apercu.lus)}<small>/ {nombre(apercu.total)}</small></p>
              <span className="ro-barre-fond"><i style={{ width: (apercu.total > 0 ? (apercu.lus / apercu.total) * 100 : 0).toFixed(1) + '%' }}/></span>
              <p className="ro-cle"><i/><span>{tr('ro.etq.confirmer')}</span><b>{nombre(apercu.questions)}</b></p>
            </div>
            {apercu.exemples.map((x) => <Rangee key={x.id} titre={x.titre} valeur={x.etat === 'lu' ? numeroFormate(x.valeur, 'diese') : tr('etqv.apercu.question')} attrs={{ 'data-etq-exemple': x.valeur || 'question' }}/>)}
          </>}
      </Groupe>

      {mesNumeros.length ? <Groupe titre={tr('etqv.mes.titre')} pied={tr('etqv.mes.pied')} attrs={{ 'data-etq-mes': mesNumeros.length }}>
        {mesNumeros.slice(0, 60).map(([k, e]) => <Rangee key={k} titre={titreDe[k] || k} valeur={numeroFormate(e.valeur, 'diese')} sousTitre={e.manuel ? tr('etqv.mes.main') : tr({ titre: 'etqv.mes.lu.titre', description: 'etqv.mes.lu.description', photo: 'etqv.mes.lu.photo' }[e.source] || 'etqv.mes.main')} fin="chevron" onClick={() => modifierNumero(k, e.valeur)}/>)}
      </Groupe> : null}

      {confirmer ? <Feuille ouverte titre={tr('etqv.confirmer.titre')} onFermer={() => setConfirmer(null)} attrs={{ 'data-etq-confirmer': confirmer.valeur }}
        pied={<div className="etqv-choix">
          <Bouton variante="discret" onClick={() => { setReglage({ retirerPhoto: false }); setConfirmer(null); }} attrs={{ 'data-etq-confirmer-non': '' }}>{tr('etqv.confirmer.non')}</Bouton>
          <Bouton variante="plein" onClick={() => { setReglage({ retirerPhotoAccord: new Date().toISOString() }); setConfirmer(null); }} attrs={{ 'data-etq-confirmer-oui': '' }}>{tr('etqv.confirmer.oui')}</Bouton>
        </div>}>
        <p className="etqv-phrase">{tr('etqv.confirmer.phrase')}</p>
        <Pourquoi>{tr('etqv.confirmer.pourquoi', { n: confirmer.valeur })}</Pourquoi>
      </Feuille> : null}
    </Page>
  );
}
