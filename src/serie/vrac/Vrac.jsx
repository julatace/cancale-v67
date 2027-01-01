// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — L'ANALYSE QUI SE VOIT, PUIS SA VALIDATION (23 déc. 2026, photos-en-vrac)
//  Julien : « mettre plein de photos en vrac… ça reconnaît quelle photo va avec quel article, et après ça publie tout » ; puis
//  « il faudrait une analyse de photos, avec une vraie animation d'analyse pour regarder, pour pouvoir tout diviser parfaitement ».
//  1. LA LECTURE : les photos défilent, chacune balayée PENDANT que ses calculs tournent (heure, miniature, empreinte, marque —
//     src/serie/vrac/lecture.js annonce chaque étape quand elle FINIT) ; le robot dit ce qu'il fait, un compteur « 64/100 ».
//  2. LE REGROUPEMENT : les frontières (src/serie/vrac/regrouper.js) se décident une à une ; les photos d'un groupe glissent
//     dans sa carte AU MOMENT où il est décidé (FLIP, Web Animations ; fondus seuls en mouvement réduit).
//  3. L'IA (offres qui l'ont, Chrome qui lit les images) tranche les frontières douteuses, une requête à la fois, visible.
//  4. LA VALIDATION : une carte par article ; il déplace (toucher la photo puis l'article, ou glisser), coupe, fusionne, choisit
//     la principale, retire ; un groupe « à vérifier » ne passe pas sans son toucher ; « Valider les N articles ».
//  Pause et reprise à tout moment ; le brouillon de l'appareil (src/serie/vrac/brouillon.js) garde tout.
//  Jamais une animation d'un résultat déjà connu : chaque mouvement suit un calcul qui vient de finir.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Bouton, Glyphe } from '../../natif/index.js';
import { mouvementReduit } from '../../natif/outils.js';
import Robot from '../../robot/Robot.jsx';
import { tr } from '../../i18n/index.js';
import { lirePhotoVrac } from './lecture.js';
import { frontieres, groupesDepuisFrontieres, appliquerVerdict, fusionnerAvecPrecedent, couperA, choisirPrincipale, retirerPhoto, confirmerGroupe, peutValider, douteux, versSerie, MAX_PHOTOS_VRAC, SIGNAUX } from './regrouper.js';
import { garderPhoto, garderEtat } from './brouillon.js';
import { appliquerMarques, aPublier, deplacerPhotos } from './filigranesVrac.js';   // (1er janv. 2027, v25-publier) le filigrane reconnaît l'article ; plusieurs photos d'un geste
import './vrac.css';

const image = () => new Promise((ok) => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => ok()); else setTimeout(ok, 16); });
const cleNeuve = (i) => 'v' + Date.now().toString(36) + i.toString(36) + Math.random().toString(36).slice(2, 5);

// LE GLISSEMENT (FLIP) : chaque photo garde sa dernière place ; quand elle renaît ailleurs (pellicule ⇒ carte), elle part de là.
// Pendant la lecture rien ne bouge : aucune mesure (200 photos × 4 étapes) ; `photographier()` prend les places juste avant le
// premier regroupement.
function useGlisse(actif, mesurer) {
  const places = React.useRef(new Map());
  const els = React.useRef(new Map());
  const poser = React.useCallback((cle) => (el) => { if (el) els.current.set(cle, el); else els.current.delete(cle); }, []);
  const photographier = React.useCallback(() => { const m = new Map(); for (const [cle, el] of els.current) m.set(cle, el.getBoundingClientRect()); places.current = m; }, []);
  React.useLayoutEffect(() => {
    if (!mesurer) return;
    const neuves = new Map(); const H = window.innerHeight || 900; let n = 0;
    for (const [cle, el] of els.current) {
      const r = el.getBoundingClientRect(); neuves.set(cle, r);
      const v = places.current.get(cle);
      // seules les photos À L'ÉCRAN glissent (au plus 40 à la fois) : 200 calques animés hors de la vue ne montrent rien et
      // étouffent un téléphone modeste.
      const vue = r.bottom > -40 && r.top < H + 40 && r.width > 4;
      if (actif && vue && v && n < 40 && (Math.abs(v.left - r.left) > 2 || Math.abs(v.top - r.top) > 2) && typeof el.animate === 'function') {
        n++; const k = Math.min(3, Math.max(0.33, v.width / r.width));
        const dy = Math.max(-H, Math.min(H, v.top - r.top));
        el.animate([{ transform: `translate(${v.left - r.left}px, ${dy}px) scale(${k})` }, { transform: 'none' }],
          { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    places.current = neuves;
  });
  return { poser, photographier };
}

// `fichiers` : File[] (un nouvel import) ; `reprise` : { etat, photos } (le brouillon) ; `iaPermise` : la vérification par l'IA ;
// `onValider({ photos: [{ cle, fichier, vig }], liens, groupes })` ; `onPied(jsx)` : le pied de la feuille.
export default function Vrac({ fichiers = null, reprise = null, juge: jugeFab = null, marques: marquesFab = null, onValider, onPied }) {
  const calme = mouvementReduit();
  const [items, setItems] = React.useState(() => (reprise ? reprise.photos.map((p) => ({ cle: p.cle, fichier: p.fichier, nom: p.nom || '', etat: p.lu ? 'lu' : 'attente', t: p.t ?? null, tSource: p.tSource || null, emp: p.emp || null, sep: p.sep || null, vigBlob: p.vignette || null, vig: p.vignette ? URL.createObjectURL(p.vignette) : '' }))
    : [...(fichiers || [])].filter((f) => f && /^image\//.test(String(f.type || 'image/'))).slice(0, MAX_PHOTOS_VRAC).map((f, i) => ({ cle: cleNeuve(i), fichier: f, nom: f.name || '', etat: 'attente', t: null, emp: null, sep: null, vig: '' }))));
  const trop = !reprise && fichiers ? Math.max(0, [...fichiers].length - MAX_PHOTOS_VRAC) : 0;
  const [phase, setPhase] = React.useState(() => (reprise && reprise.etat.phase === 'groupes' ? 'groupes' : 'lecture'));   // lecture · regroupe · ia · groupes
  const [groupes, setGroupes] = React.useState(() => (reprise && reprise.etat.phase === 'groupes' && Array.isArray(reprise.etat.groupes) ? reprise.etat.groupes : []));
  const [decides, setDecides] = React.useState(() => (reprise && reprise.etat.phase === 'groupes' ? Infinity : 0));
  const [ici, setIci] = React.useState(-1);            // la photo en cours de lecture (index)
  const [enIA, setEnIA] = React.useState(null);        // { avant, apres } : la frontière que l'IA regarde
  const [pause, setPause] = React.useState(false);
  const [dit, setDit] = React.useState('');
  const [sel, setSel] = React.useState([]);            // (1er janv. 2027) les photos touchées, une ou plusieurs (validation)
  const choisie = sel.length ? sel[0] : -1; const setChoisie = (v) => setSel(v < 0 ? [] : [v]);
  const refHist = React.useRef([]); const [nHist, setNHist] = React.useState(0);   // « Annuler le geste » : les groupes d'avant, 30 au plus
  const [marq, setMarq] = React.useState(null);        // null : pas de lecture · { fait, total, fini }
  const [glisse, setGlisse] = React.useState(-1);
  const [nIA, setNIA] = React.useState(0);
  const refItems = React.useRef(items); refItems.current = items;
  const refPause = React.useRef(false); const refFin = React.useRef(false); const reveil = React.useRef(null);
  // (27 déc.) série VALIDÉE : ses vignettes appartiennent à la série (Serie.jsx les libère) — révoquées ici, un défaut vu s'affichait en image cassée.
  const refTransmis = React.useRef(false);
  React.useEffect(() => () => { refFin.current = true; if (!refTransmis.current) for (const x of refItems.current) { try { if (x.vig) URL.revokeObjectURL(x.vig); } catch (_) {} } }, []);
  const glisseur = useGlisse(!calme, phase !== 'lecture'); const poserGlisse = glisseur.poser;
  const attendrePause = async () => { while (refPause.current && !refFin.current) await new Promise((ok) => { reveil.current = ok; }); };
  const basculerPause = () => { const p = !refPause.current; refPause.current = p; setPause(p); if (!p && reveil.current) { const f = reveil.current; reveil.current = null; f(); } };
  // La copie de référence change TOUT DE SUITE (l'updater de setState ne tourne qu'au rendu : la dernière photo lue manquait
  // au regroupement qui suit, sans erreur).
  const changer = (i, patch) => { const n = refItems.current.map((x, k) => (k === i ? { ...x, ...patch } : x)); refItems.current = n; setItems(n); };
  const sauver = (ph, gs) => garderEtat({ phase: ph, cles: refItems.current.map((x) => x.cle), groupes: gs });

  // ── L'ANALYSE (une fois ; reprend où elle s'était arrêtée : les photos déjà lues ne sont pas relues) ──
  React.useEffect(() => {
    if (phase !== 'lecture') return undefined;
    (async () => {
      await sauver('lecture', []);
      for (let i = 0; i < refItems.current.length; i++) {
        if (refFin.current) return; await attendrePause();
        const x = refItems.current[i]; if (x.etat === 'lu' || x.etat === 'erreur') continue;
        setIci(i); changer(i, { etat: 'lecture' });
        const r = await lirePhotoVrac(x.fichier, (etape, v) => {
          if (refFin.current) return;
          if (etape === 'heure') changer(i, { t: v.t, tSource: v.tSource, faits: { heure: true } });
          else if (etape === 'vignette') changer(i, { vigBlob: v.vignette, vig: v.vignette ? URL.createObjectURL(v.vignette) : '', faits: { heure: true, vignette: true } });
          else if (etape === 'empreinte') changer(i, { emp: v.emp, faits: { heure: true, vignette: true, empreinte: true } });
          else if (etape === 'marque') changer(i, { sep: v.sep, faits: { heure: true, vignette: true, empreinte: true, marque: true } });
        });
        if (refFin.current) return;
        changer(i, { etat: r.erreur ? 'erreur' : 'lu' });
        garderPhoto(x.cle, { fichier: x.fichier, nom: x.nom, t: r.t, tSource: r.tSource, emp: r.emp, sep: r.sep, vignette: r.vignette || null, lu: !r.erreur });
      }
      setIci(-1);
      if (refFin.current) return;
      // ── 2. LES FRONTIÈRES, décidées une à une ──
      const lus = refItems.current.map((x, i) => ({ ...x, i })).filter((x) => x.etat === 'lu');
      const P = lus.map((x) => ({ id: x.i, t: x.t, emp: x.emp, sep: x.sep }));
      let F = frontieres(P, { signaux: SIGNAUX });
      const versIndex = (gs) => gs.map((g) => ({ ...g, photos: g.photos.map((k) => lus[k].i), principale: lus[g.principale].i }));
      glisseur.photographier(); setPhase('regroupe'); setDit(F.intercalaires.length ? 'separateurs' : F.heureSure ? 'heure' : 'visuel');
      for (let k = 0; k <= F.frontieres.length; k++) {
        if (refFin.current) return; await attendrePause();
        setDecides(k); setGroupes(versIndex(groupesDepuisFrontieres(F, P, k)));
        await image();
      }
      // ── 3. L'IA tranche les frontières douteuses (si elle est là, et permise) ──
      const aTrancher = F.frontieres.map((f, k) => (f.doute ? k : -1)).filter((k) => k >= 0);
      let juge = null; if (aTrancher.length && jugeFab) { try { juge = await jugeFab(); } catch (_) { juge = null; } }
      if (juge) {
        setPhase('ia'); setNIA(aTrancher.length);
        for (const k of aTrancher) {
          if (refFin.current) break; await attendrePause();
          const f = F.frontieres[k]; setEnIA({ avant: lus[f.avant].i, apres: lus[f.apres].i });
          const ord = F.ordre; const j = ord.indexOf(f.apres);
          const blob = (q) => (q >= 0 && q < ord.length ? refItems.current[lus[ord[q]].i].vigBlob : null);
          let v = null; try { v = await juge.trancher([blob(j - 2), blob(j - 1)], blob(j)); } catch (_) { v = null; }
          F = appliquerVerdict(F, k, v);
          setGroupes(versIndex(groupesDepuisFrontieres(F, P)));
        }
        try { juge.fermer(); } catch (_) {}
        setEnIA(null);
      }
      if (refFin.current) return;
      const fin = versIndex(groupesDepuisFrontieres(F, P));
      setGroupes(fin); setDecides(Infinity); setPhase('groupes'); setDit('');
      sauver('groupes', fin);
    })();
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // (1er janv. 2027, v25-publier) 5. LE FILIGRANE lu sur chaque photo rangée (src/marqueRapide.js) : même marque = même article ; un
  // article que VRM a déjà est mis à part. « Valider » attend la fin : rien ne part avant de savoir.
  React.useEffect(() => {
    if (phase !== 'groupes' || !marquesFab) return undefined;
    const m = marquesFab(); if (!m) return undefined;
    let vivant = true; const ids = groupes.flatMap((g) => g.photos); let fait = 0; const lues = {}; setMarq({ fait, total: ids.length, fini: false });
    (async () => {
      const suite = ids.slice(); const un = async () => { while (suite.length && vivant) { const i = suite.shift(); let r = null; try { r = await m.lire(refItems.current[i].fichier); } catch (_) { r = null; } if (r && r.etat === 'lu') lues[i] = r.id; fait++; if (vivant) setMarq({ fait, total: ids.length, fini: false }); } };
      await un(); if (!vivant) return;
      if (Object.keys(lues).length) setGroupes((gs) => { const n = appliquerMarques(gs, lues, m.articleDe); sauver('groupes', n); return n; });
      refHist.current = []; setNHist(0); setSel([]); setMarq({ fait, total: ids.length, fini: true });
    })();
    return () => { vivant = false; };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const litMarques = !!(marq && !marq.fini);

  // ── SES GESTES (validation) ──
  const lusPourRegle = items.map((x) => ({ sep: x.sep }));
  const geste = (f) => { const n = f(groupes); setSel([]); if (n === groupes) return; refHist.current = [...refHist.current.slice(-29), groupes]; setNHist(refHist.current.length); setGroupes(n); sauver('groupes', n); };
  const annuler = () => { const g = refHist.current.pop(); if (!g) return; setNHist(refHist.current.length); setSel([]); setGroupes(g); sauver('groupes', g); };
  const versGroupe = (cle) => { if (!sel.length) return; geste((gs) => deplacerPhotos(gs, sel, cle, lusPourRegle)); };
  const gChoisi = choisie >= 0 ? groupes.find((g) => g.photos.includes(choisie)) : null;
  const vrais = aPublier(groupes);   // jamais un article que VRM a déjà
  const pv = litMarques ? { ok: false, raison: 'marques' } : peutValider(vrais);
  const nDouteux = douteux(vrais).length;

  const voirDoute = () => { setChoisie(-1); const el = document.querySelector('[data-vrac] [data-vrac-doute="1"]'); if (el) el.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' }); };

  // ── LE PIED ──
  const lus = items.filter((x) => x.etat === 'lu' || x.etat === 'erreur').length;
  React.useEffect(() => {
    if (!onPied) return;
    if (phase !== 'groupes') {
      onPied(<Bouton variante="teinte" large icone={<Glyphe nom={pause ? 'play' : 'sleep'} taille={18}/>} onClick={basculerPause} attrs={{ 'data-vrac-pause-btn': pause ? '1' : '0' }}>{tr(pause ? 'se.vrac.reprendre' : 'se.vrac.pause')}</Bouton>);
      return;
    }
    // (1er janv.) Un article à vérifier ⇒ LE geste plein y mène (avec 40 articles, il fallait le chercher) ; « Valider » reste à côté, éteint.
    const douteuxIci = pv.raison === 'douteux';
    onPied(<div className={'se-pied-duo' + (douteuxIci ? ' is-pile' : '')}><Bouton variante={douteuxIci ? 'teinte' : 'plein'} large indisponible={!pv.ok} raison={tr(pv.raison === 'douteux' ? 'se.vrac.raison.douteux' : pv.raison === 'marques' ? 'sr.vrac.attendre' : pv.raison === 'trop' ? 'se.vrac.raison.trop' : 'se.vrac.raison.vide', { n: pv.n || 0 })} icone={<Glyphe nom="check" taille={18}/>}
      onClick={() => { if (!pv.ok) return; const { ordre, liens } = versSerie(vrais); refTransmis.current = true; onValider && onValider({ photos: ordre.map((i) => ({ cle: items[i].cle, fichier: items[i].fichier, vig: items[i].vig })), liens, groupes: vrais.length }); }}
      attrs={{ 'data-vrac-valider': String(vrais.length), 'data-vrac-valider-ok': pv.ok ? '1' : '0' }}>{tr('se.vrac.valider', { n: vrais.length })}</Bouton>{douteuxIci ? <Bouton variante="plein" large icone={<Glyphe nom="search" taille={18}/>} onClick={voirDoute} attrs={{ 'data-vrac-voir-doute': String(pv.n) }}>{tr('se.vrac.voirDoute', { n: pv.n })}</Bouton> : null}</div>);
  }, [phase, pause, groupes, pv.ok, litMarques]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── LE RENDU ──
  const total = items.length;
  const groupesVus = phase === 'lecture' ? [] : (decides === Infinity ? groupes : groupes.slice(0, Math.max(0, groupes.length - 1)));   // le dernier groupe n'est décidé qu'à la fin
  const rangees = new Set(); for (const g of groupesVus) for (const p of g.photos) rangees.add(p);
  // Pendant l'analyse : ce qui n'est pas encore rangé. Ensuite : ce qui est MIS DE CÔTÉ (intercalaires, illisibles, retirées).
  const pellicule = items.map((x, i) => i).filter((i) => !rangees.has(i));
  const attitude = phase === 'groupes' ? (nDouteux ? 'souci' : 'bien') : pause ? 'souci' : 'lit';
  const phrase = pause ? tr('se.vrac.dit.pause')
    : phase === 'lecture' ? tr('se.vrac.dit.lecture')
    : phase === 'regroupe' ? tr('se.vrac.dit.' + (dit || 'heure'))
    : phase === 'ia' ? tr('se.vrac.dit.ia', { n: nIA })
    : litMarques ? tr('sr.vrac.lecture', { fait: marq.fait, total: marq.total })
    : nDouteux ? tr('se.vrac.dit.finDoute', { n: vrais.length, k: nDouteux }) : tr('se.vrac.dit.fini', { n: vrais.length });
  const photo = (i, dans) => {
    const x = items[i]; if (!x) return null;
    const lu = ici === i; const ia = enIA && (enIA.avant === i || enIA.apres === i);
    const g = dans || null;
    const corps = <>
      {x.vig ? <img src={x.vig} alt="" draggable="false" loading="lazy" decoding="async"/> : <span className="vr-vide" aria-hidden="true"/>}
      {lu || ia ? <span className="vr-balai" aria-hidden="true"/> : null}
      {g && g.principale === i ? <span className="vr-principale" aria-hidden="true"><Glyphe nom="star" taille={12}/></span> : null}
      {x.sep && x.sep.numero ? <span className="vr-num" aria-hidden="true">{'N° ' + x.sep.numero}</span> : null}
      {x.etat === 'erreur' ? <span className="vr-err" aria-hidden="true"><Glyphe nom="alert" taille={14}/></span> : null}
    </>;
    const attrs = { 'data-vrac-photo': i, 'data-vrac-etat': x.etat, 'data-vrac-lu': lu ? '1' : undefined, 'data-vrac-ia': ia ? '1' : undefined, 'data-vrac-faits': x.faits ? Object.keys(x.faits).length : 0 };
    if (phase !== 'groupes' || (g && g.deja)) return <li key={x.cle} ref={poserGlisse(x.cle)} className={'vr-photo' + (lu ? ' is-lu' : '') + (ia ? ' is-ia' : '') + (x.etat === 'lu' ? ' is-fait' : '')} {...attrs}>{corps}</li>;
    return (
      <li key={x.cle} ref={poserGlisse(x.cle)} className={'vr-photo' + (sel.includes(i) ? ' is-choisie' : '')} {...attrs} draggable
        onDragStart={(e) => { setGlisse(i); try { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; } catch (_) {} }} onDragEnd={() => setGlisse(-1)}>
        <button type="button" className="vr-photo-btn" aria-pressed={sel.includes(i)} aria-label={tr('se.vrac.photoN', { n: i + 1 })} onClick={() => setSel((l) => (l.includes(i) ? l.filter((y) => y !== i) : [...l, i]))} data-vrac-choisir={i}>{corps}</button>
      </li>);
  };

  return (
    <div className="se-corps vr" data-vrac={phase} data-vrac-calme={calme ? '1' : undefined} data-vrac-pause={pause ? '1' : '0'}>
      <div className="vr-tete" data-vrac-tete="">
        <Robot attitude={attitude} taille={40} className="vr-robot"/>
        <div className="vr-tete-txt">
          <p className="vr-phrase" role="status" aria-live="polite" data-vrac-phrase={pause ? 'pause' : phase === 'regroupe' ? dit : phase}>{phrase}</p>
          {phase !== 'groupes' ? <p className="vr-compteur" data-vrac-compteur={lus + '/' + total} aria-label={tr('se.vrac.compteur', { fait: lus, total })}><b>{lus}</b> / {total}</p> : null}
        </div>
      </div>
      {phase !== 'groupes' ? <div className="vr-barre" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={lus} aria-label={tr('se.vrac.progLib')}><span style={{ width: (total ? (100 * (phase === 'lecture' ? lus : total)) / total : 0) + '%' }}/></div> : null}
      {trop ? <p className="se-note" data-vrac-trop={trop}>{tr('se.vrac.trop', { n: trop, max: MAX_PHOTOS_VRAC })}</p> : null}
      {phase === 'groupes' ? <div className="vr-aide"><p className="se-aide" data-vrac-aide={String(sel.length)}>{sel.length ? tr('sr.vrac.aideN', { n: sel.length }) : tr('sr.vrac.aide')}</p>
        {nHist ? <button type="button" className="vr-geste" onClick={annuler} data-vrac-annuler={String(nHist)}><Glyphe nom="undo" taille={16}/><span>{tr('sr.vrac.annuler')}</span></button> : null}</div> : null}

      {groupesVus.length ? <ol className="vr-groupes" data-vrac-groupes={String(groupesVus.length)}>
        {groupesVus.map((g, k) => {
          const cible = !g.deja && sel.some((p) => !g.photos.includes(p));
          const toutes = sel.length > 0 && g.photos.every((p) => sel.includes(p));
          const rang = vrais.indexOf(g) >= 0 ? vrais.indexOf(g) : k;
          return (
            <li key={g.cle} className={'vr-groupe' + (g.doute ? ' is-doute' : '') + (cible ? ' is-cible' : '')} data-vrac-groupe={k} data-vrac-doute={g.doute ? '1' : '0'} data-vrac-n={g.photos.length} data-vrac-deja={g.deja ? g.deja.numero || '?' : undefined} data-vrac-par-marque={g.parMarque ? '1' : undefined} data-vrac-ia-groupe={g.ia ? '1' : undefined}
              onDragOver={(e) => { if (glisse >= 0 && !g.deja && !g.photos.includes(glisse)) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (glisse >= 0 && !g.deja) geste((gs) => deplacerPhotos(gs, sel.includes(glisse) ? sel : [glisse], g.cle, lusPourRegle)); setGlisse(-1); }}>
              <div className="vr-groupe-tete">
                {cible ? <button type="button" className="vr-ici" onClick={() => versGroupe(g.cle)} data-vrac-ici={k}><Glyphe nom="plus" taille={16}/><span>{tr('se.vrac.mettreIci', { n: rang + 1 })}</span></button>
                  : <p className="vr-groupe-titre"><b>{g.deja ? (g.deja.numero ? tr('sr.vrac.dejaN', { n: g.deja.numero }) : tr('sr.vrac.deja')) : tr('se.vrac.articleN', { n: rang + 1 })}</b><span>{tr('se.vrac.nPhotos', { n: g.photos.length })}{g.numero && !g.deja ? ' · N° ' + g.numero : ''}</span></p>}
                {g.doute && phase === 'groupes' && !cible ? <span className="vr-doute" data-vrac-doute-txt={g.raisons.join(',')}>{tr('se.vrac.aVerifier')}</span> : null}
              </div>
              <ol className="vr-photos">{g.photos.map((i) => photo(i, g))}</ol>
              {g.doute && phase === 'groupes' && !cible ? <p className="vr-raison" data-vrac-raison="">{tr('se.vrac.pourquoi.' + (g.raisons[0] || 'proche'))}</p> : null}
              {g.deja ? <p className="vr-raison" data-vrac-deja-dit="">{tr('sr.vrac.dejaSous')}</p> : g.parMarque && phase === 'groupes' ? <p className="vr-raison vr-marque"><Glyphe nom="shield" taille={14}/>{tr('sr.vrac.parMarque')}</p> : null}
              {phase === 'groupes' && !cible && !g.deja ? <div className="vr-gestes">
                {g.doute ? <button type="button" className="vr-geste" onClick={() => geste((gs) => confirmerGroupe(gs, g.cle, lusPourRegle))} data-vrac-ok={k}><Glyphe nom="check" taille={16}/><span>{tr('se.vrac.cestBon')}</span></button> : null}
                {k > 0 && !groupesVus[k - 1].deja && !toutes ? <button type="button" className="vr-geste" onClick={() => geste((gs) => fusionnerAvecPrecedent(gs, g.cle, lusPourRegle))} data-vrac-fusion={k}><Glyphe nom="link" taille={16}/><span>{tr('se.vrac.fusionner')}</span></button> : null}
                {groupesVus.length > 1 && !toutes ? <button type="button" className="vr-geste" onClick={() => setSel((l) => [...new Set([...l, ...g.photos])])} data-vrac-tout={k}><Glyphe nom="check" taille={16}/><span>{tr('sr.vrac.toutPrendre')}</span></button> : null}
              </div> : null}
            </li>);
        })}
      </ol> : null}

      {pellicule.length && phase === 'groupes' ? <p className="vr-cote-titre" data-vrac-cote={String(pellicule.length)}>{tr('se.vrac.deCote', { n: pellicule.length })}</p> : null}
      {pellicule.length ? <ol className={'vr-pellicule' + (phase === 'groupes' ? ' is-cote' : '')} data-vrac-pellicule={String(pellicule.length)}>{pellicule.map((i) => photo(i, null))}</ol> : null}

      {phase === 'groupes' && sel.length && (gChoisi || sel.length) ? <div className="vr-actions" role="toolbar" aria-label={tr('se.vrac.actionsLib')} data-vrac-actions={choisie}>
        {sel.length === 1 && gChoisi ? <button type="button" className="vr-geste" onClick={() => geste((gs) => choisirPrincipale(gs, gChoisi.cle, choisie, lusPourRegle))} data-vrac-principale={choisie}><Glyphe nom="star" taille={16}/><span>{tr('se.vrac.principale')}</span></button> : null}
        {sel.length === 1 && gChoisi && gChoisi.photos.indexOf(choisie) > 0 ? <button type="button" className="vr-geste" onClick={() => geste((gs) => couperA(gs, gChoisi.cle, choisie, lusPourRegle))} data-vrac-couper={choisie}><Glyphe nom="grid" taille={16}/><span>{tr('se.vrac.couper')}</span></button> : null}
        <button type="button" className="vr-geste" onClick={() => geste((gs) => deplacerPhotos(gs, sel, '+', lusPourRegle))} data-vrac-nouveau={choisie}><Glyphe nom="plus" taille={16}/><span>{tr(sel.length > 1 ? 'sr.vrac.nouvelArticle' : 'se.vrac.nouvelArticle')}</span></button>
        <button type="button" className="vr-geste" onClick={() => geste((gs) => sel.reduce((n, p) => retirerPhoto(n, p, lusPourRegle), gs))} data-vrac-retirer={choisie}><Glyphe nom="trash" taille={16}/><span>{tr('se.vrac.retirer')}</span></button>
        <button type="button" className="vr-geste" onClick={() => setSel([])} data-vrac-rien=""><Glyphe nom="close" taille={16}/><span>{tr('sr.vrac.annulerChoix')}</span></button>
      </div> : null}
      <p className="se-note">{tr('se.vrac.local')}</p>
    </div>
  );
}
