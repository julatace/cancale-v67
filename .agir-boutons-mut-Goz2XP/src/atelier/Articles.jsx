// ══════════════════════════════════════════════════════════════════════════════
//  « MES ARTICLES » — les dossiers du studio, par ARTICLE (14 déc. 2026, lot filigrane-dossiers) — écran de l'atelier
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « Je veux aussi un dossier où on peut voir les articles qu'on a publiés, parce qu'il y a juste photo. »
// Une rangée par dossier : sa couverture (SA ligne studio), son N°, son titre, son prix ; une pastille par site où il est
// publié, avec son état ; un résumé (« En ligne », « Vendu », « À publier »…). La règle (identité, états) : src/atelier/articles.js.
// Lectures : les cartes déjà là (fiches, annonces et ventes numérotées, articles présents publiés par Annonces) et la lecture
// des autres sites de la fiche « En attente » (src/enAttente/sites.js) — aucune source nouvelle. Toucher une rangée ⇒ SA
// publication (l'écran « Publication » de l'atelier).
// (La panne du 14 déc.) Un dossier dont les photos portent la marque mais que la fiche ne dit pas « marquées » est relu ici,
// photo par photo, avec SA clé : prouvé ⇒ la fiche le dit (`marqueProuvee`), sinon rien n'est écrit.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { dossiersArticles, indexVinted, etatArticle, filtrerArticles, marqueProuvee, parcoursVinted, SITES_ARTICLE } from './articles.js';
// (14 déc., filigrane-dossiers) « Reconnu par VRM » : l'historique des reconnaissances par la marque, le parcours Vinted d'un
// dossier (B en ligne, A remplacée), et la courte explication à revoir (src/reconnu/).
import { CLE_HISTORIQUE } from '../reconnu/regle.js';
import { textesEvenement } from '../reconnu/annoncer.js';
import Robot from '../robot/Robot.jsx';
import '../reconnu/reconnu.css';

const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const eur = (v) => { const n = Number(v); if (!Number.isFinite(n) || n <= 0) return ''; try { return n.toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }); } catch (_) { return n + ' €'; } };
const physiquesDe = (p) => { const l = Array.isArray(p) ? p : (p && Array.isArray(p.nums) ? p.nums : null); return l; };

function Historique({ liste, vig, cle, onVoir, onComment }) {
  const [pourquoi, setPourquoi] = React.useState(false);
  if (!liste.length) return null;
  return (
    <section className="ata-histo" data-rc-histo={String(liste.length)} aria-labelledby="rc-histo-t">
      <div className="atv-groupe-tete" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 4px 6px' }}>
        <Robot attitude="bien" taille={22}/>
        <h3 id="rc-histo-t" className="atv-sous" style={{ margin: 0, fontWeight: 600, flex: 1 }}>{tr('rec.histoTitre')}</h3>
        <button type="button" className="atv-lien" onClick={() => setPourquoi((v) => !v)} aria-expanded={pourquoi ? 'true' : 'false'} data-rc-pourquoi="">{tr('rec.pourquoi')}</button>
      </div>
      {pourquoi ? <p className="atv-sous" style={{ margin: '0 4px 8px' }} data-rc-pourquoi-texte="">{tr('rec.histoPourquoi')}{' '}
        <button type="button" className="atv-lien rc-revoir" onClick={onComment} data-rc-revoir="">{tr('rec.comment')}</button></p> : null}
      <div className="atv-carte rc-histo">
        {liste.slice(0, 6).map((e) => {
          const t = textesEvenement(e); const u = e.photo || vig[cle(e.numero)] || '';
          return (
            <button key={e.id} type="button" className="rc-histo-ligne atv-ligne-bouton" onClick={() => onVoir(e)} data-rc-ligne={e.sorte} data-rc-numero={e.numero} {...(e.defait ? { 'data-rc-defait': '' } : {})}>
              <span className="rc-histo-photo">{u ? <img className="rc-histo-photo" src={u} alt="" draggable="false" referrerPolicy="no-referrer"/> : <Robot attitude={e.sorte === 'conflit' ? 'souci' : 'bien'} taille={26}/>}</span>
              <span className="rc-histo-t"><b>{t.t0}</b><span>{[t.t1, t.t2].filter(Boolean).join(' · ')}</span></span>
              <Glyphe nom="chevron" taille={16}/>
            </button>);
        })}
      </div>
    </section>);
}

export default function MesArticles({ M: M0, onOuvrir, enVue = '' }) {
  const [A, setA] = React.useState(() => (M0 && M0.banc ? {} : null));
  React.useEffect(() => { if (A) return undefined; let vivant = true; import('../App.jsx').then((m) => { if (vivant) setA(m); }, () => { if (vivant) setA({}); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const M = React.useMemo(() => ({ ...(A || {}), ...(M0 || {}) }), [A, M0]);
  const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => { const f = () => setTic((n) => n + 1); window.addEventListener('vrm:en-attente', f); return () => window.removeEventListener('vrm:en-attente', f); }, []);
  const fiches = React.useMemo(() => { try { return dossiersArticles(M.load('vrm_fiches_neuves', {}) || {}); } catch (_) { return []; } }, [M, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const index = React.useMemo(() => { try { return indexVinted({ annonces: M.load('vinted_annonce_numeros', {}) || {}, ventes: M.load('vinted_sale_overrides', {}) || {}, cle }); } catch (_) { return indexVinted({}); } }, [M, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const physiques = React.useMemo(() => { try { const l = physiquesDe(M.load('vinted_nums_physiques', null)); return l && l.length ? new Set(l.map(cle)) : null; } catch (_) { return null; } }, [M, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sites, setSites] = React.useState(undefined);      // undefined : lecture en cours · null : ratée
  React.useEffect(() => {
    if (!A) return undefined; let vivant = true;
    (async () => { try { const m = await import('../enAttente/sites.js'); return await m.lireSitesArticle(M); } catch (_) { return null; } })().then((x) => { if (vivant) setSites(x || null); });
    return () => { vivant = false; };
  }, [A]); // eslint-disable-line react-hooks/exhaustive-deps
  const [vig, setVig] = React.useState({});
  const cleVig = fiches.map((f) => f.numero).join(',');
  React.useEffect(() => {
    if (!fiches.length || (!M.STUDIO_BASE && typeof M.lireVignettesArticles !== 'function')) return undefined; let vivant = true;
    const lire = typeof M.lireVignettesArticles === 'function' ? Promise.resolve(M.lireVignettesArticles(fiches.map((f) => f.numero)))   // le banc
      : import('../enAttente/vignettes.js').then((m) => m.lireVignettesStudio(M.STUDIO_BASE, cle, fiches.map((f) => f.numero)));
    lire.then((x) => { if (vivant && x) setVig(x); }, () => {});
    return () => { vivant = false; };
  }, [cleVig, M.STUDIO_BASE]); // eslint-disable-line react-hooks/exhaustive-deps
  // La marque PROUVÉE des dossiers touchés par la panne du 14 déc. (une fois par ouverture, seulement ceux-là).
  React.useEffect(() => {
    const aVoir = fiches.filter((f) => !f.marquees && f.marqueId != null);
    const lc = (M.load && M.load('vrm_cle_marque', null)) || null;
    if (!aVoir.length || !lc || !lc.cle || !M.STUDIO_BASE || typeof M.modifierArticleEnAttente !== 'function') return undefined;
    let vivant = true;
    (async () => {
      const { lireStudioTout } = await import('../studioPhoto.js');
      const { lireMarqueCleImage } = await import('../enAttente/photos.js');
      for (const f of aVoir) {
        if (!vivant) return;
        let lus = [];
        try { const x = await lireStudioTout(M.STUDIO_BASE, cle(f.numero)); const imgs = x && Array.isArray(x.photos) ? x.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : [];
          for (const s of imgs) lus.push(await lireMarqueCleImage(s, lc.cle)); } catch (_) { lus = []; }
        if (vivant && marqueProuvee(f, lus)) M.modifierArticleEnAttente(f.id, { marquees: true });
      }
    })().catch(() => {});
    return () => { vivant = false; };
  }, [cleVig]); // eslint-disable-line react-hooks/exhaustive-deps

  const annoncesN = React.useMemo(() => { try { return M.load('vinted_annonce_numeros', {}) || {}; } catch (_) { return {}; } }, [M, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const [tic2, setTic2] = React.useState(0);
  React.useEffect(() => { const f = () => setTic2((n) => n + 1); window.addEventListener('vrm:reconnu', f); return () => window.removeEventListener('vrm:reconnu', f); }, []);
  const histo = React.useMemo(() => { try { const h = M.load(CLE_HISTORIQUE, []) || []; return Array.isArray(h) ? h.filter((x) => x && x.id) : []; } catch (_) { return []; } }, [M, tic, tic2]); // eslint-disable-line react-hooks/exhaustive-deps
  // Les noms de compte : ceux qu'il a donnés, sinon ceux notés dans l'historique au moment de la reconnaissance.
  const nomUid = React.useMemo(() => { const lab = (M.load && M.load('vinted_account_labels', {})) || {}; const n = {}; for (const e of histo) { if (e.de && e.deNom) n[e.de] = e.deNom; if (e.vers && e.versNom) n[e.vers] = e.versNom; } return (u) => lab[u] || n[u] || ''; }, [M, histo]); // eslint-disable-line react-hooks/exhaustive-deps
  const comment = () => { import('../reconnu/Explication.jsx').then((x) => x.ouvrirExplication()).catch(() => {}); };
  const voir = (e) => { const f = fiches.find((x) => String(x.id) === String(e.fiche)) || fiches.find((x) => cle(x.numero) === cle(e.numero)); if (f && onOuvrir) onOuvrir(f); };
  // « Voir le dossier » (l'île) : la rangée de CE dossier, amenée dans la vue.
  React.useEffect(() => { if (!enVue) return; const t = setTimeout(() => { try { const el = document.querySelector(`[data-ata-fiche="${CSS.escape(String(enVue))}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {} }, 120); return () => clearTimeout(t); }, [enVue, fiches.length]);
  const lignes = fiches.map((f) => ({ f, e: etatArticle(f, { index, physiques, sites, cle }) }));
  const nPub = lignes.filter((l) => l.e.publies.length).length;
  const [filtre, setFiltre] = React.useState(null);
  const filtreVu = filtre || (enVue ? 'tous' : nPub ? 'publies' : 'tous');
  const vues = filtrerArticles(lignes, filtreVu);
  if (!fiches.length) return (
    <div className="atv-fait" data-ata-liste="0"><span className="atv-fait-rond stu-vide-rond"><Glyphe nom="camera" taille={26}/></span>
      <h2 className="atv-titre atv-titre-moyen">{tr('ata.vide')}</h2></div>);
  return (
    <>
      <Historique liste={histo} vig={vig} cle={cle} onVoir={voir} onComment={comment}/>
      <div className="stu-segment ata-filtres" role="radiogroup" aria-label={tr('ata.filtre')} data-ata-filtre={filtreVu}>
        {['publies', 'a-publier', 'tous'].map((k) => (
          <button key={k} type="button" role="radio" aria-checked={filtreVu === k ? 'true' : 'false'} className={filtreVu === k ? 'is-on' : ''} onClick={() => setFiltre(k)} data-ata-f={k}>
            {tr('ata.f.' + k)}</button>))}
      </div>
      {vues.length ? (
        <div className="atv-carte atv-liste ata-liste" data-ata-liste={String(vues.length)}>
          {vues.map(({ f, e }) => {
            const u = vig[cle(f.numero)];
            const prix = eur(f.prix);
            const titre = String(f.titre || '').trim() || String(f.description || '').trim().slice(0, 40);
            const surSites = SITES_ARTICLE.filter((s) => e.sites[s] !== 'a-publier' && e.sites[s] !== 'pas-su' && e.sites[s] !== 'lecture');
            const parcours = parcoursVinted(f, { annonces: annoncesN, physiques, cle });
            return (
              <button key={f.id} type="button" className="atv-ligne atv-ligne-bouton ata-ligne" onClick={() => onOuvrir && onOuvrir(f)}
                data-ata-article={f.numero} data-ata-fiche={f.id} data-ata-envue={String(enVue) === String(f.id) ? '1' : undefined} data-ata-etat={e.etat} data-ata-sites={e.publies.join(',')} data-ata-marque={f.marquees ? '1' : '0'}>
                <span className="atv-vig atv-vig-grande">{u ? <img src={u} alt="" draggable="false"/> : <Glyphe nom="image" taille={18}/>}</span>
                <span className="atv-ligne-txt">
                  <b><span className="atv-num">{f.numero}</span>{titre || tr('ata.sansTitre')}</b>
                  {/* L'état se lit sur les pastilles des sites ; sans pastille, le résumé le dit (jamais deux fois le même mot). */}
                  <small className="ata-resume" data-ata-resume={e.etat}>{[surSites.length ? '' : tr('ata.e.' + e.etat), prix].filter(Boolean).join(' · ')}</small>
                  {surSites.length ? (
                    <span className="ata-sites">
                      {surSites.map((s) => (
                        <span key={s} className={'ata-site' + (['en-ligne', 'vendu'].includes(e.sites[s]) ? ' is-fort' : '')} data-ata-site={s} data-ata-site-etat={e.sites[s]}>
                          <LogoSite site={s} taille={14} nom={NOM_SITE[s]}/>{tr('ata.e.' + e.sites[s])}</span>))}
                    </span>) : null}
                  {parcours.length > 1 ? (
                    <span className="rc-parcours" data-rc-parcours={parcours.map((x) => x.role).join(',')}>
                      {parcours.slice(0, 3).map((x) => (
                        <span key={x.id} data-rc-role={x.role === 'remplacee' ? 'ancienne' : 'actuelle'} data-rc-uid={x.uid}>
                          {(nomUid(x.uid) || 'Vinted') + ' · ' + tr(x.role === 'remplacee' ? 'rec.remplacee' : x.role === 'en-ligne' ? 'rec.enLigne' : 'ata.e.' + (x.role === 'partie' ? 'parti' : 'publie'))}</span>))}
                    </span>) : null}
                </span>
                <Glyphe nom="chevron" taille={16}/>
              </button>);
          })}
        </div>) : <p className="atv-sous ata-aucun" data-ata-liste="0">{tr(filtreVu === 'publies' ? 'ata.aucunPublie' : 'ata.aucunAPublier')}</p>}
    </>);
}
