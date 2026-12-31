// ═══════════════════════════════════════════════════════════════════════════
// PARAMÈTRES → IMPORTER (11 nov.) — la règle : src/importStock.js
// ═══════════════════════════════════════════════════════════════════════════
// Mon stock · Mes ventes passées ⇒ un fichier (.csv / .xlsx, lu dans le
// navigateur) ⇒ colonnes reconnues, réglables ⇒ APERÇU ligne par ligne, calculé
// par tranches (2 000 lignes sans figer l'écran) ⇒ « Importer N lignes ».
// En dessous : ses imports (« Annuler cet import », deux gestes) et, pour le
// stock importé, une annonce PROPOSÉE par paire — c'est SON clic qui relie.
// Tout ce qui lit ou écrit ses données arrive par `outils` (App.jsx).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { lireFichierAchats, lireCsv } from '../importAchats.js';
import { NOMS, champsDe, OBLIGATOIRES, reconnaitreColonnes, colonnesManquantes, changerColonne, apercuParTranches, resume, ecritures, propositionAnnonce } from '../importStock.js';
import './import-stock.css';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
// (1er déc., lot import-autre-outil-2) marque, taille, identifiant et lien de l'annonce ; N° neufs ; textes neufs par tr().
const CHAMPS_TR = ['marque', 'taille', 'annonce', 'lien', 'vente', 'description', 'etat', 'categorie', 'photos'];   // (22 déc.) + le catalogue   // (11 nov., intégration 5.355) « paire » / « article »

const LIGNES_AFFICHEES = 150;
const prixTexte = (p) => (p ? `${p} €` : '—');
// (29 déc., revue vinted-annonces) Le prix de vente importé, au format de SA langue (« 45,50 € », « €45.50 ») ; illisible ⇒ tel quel.
const euroLocal = (v) => { const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); if (!Number.isFinite(n)) return String(v);
  try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR' }).format(n); } catch (_) { return String(v) + ' €'; } };
const dateTexte = (d) => { if (!d) return ''; const x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : x.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', year: 'numeric' }); };
const nomEtat = (e) => tr('pp17.imp.etat.' + e);   // conflit · double · averifier · ecartee
const nouvelId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function MetaLigne({ mode, l }) {
  // (24 déc., lot comptes-confiance) Reconnue par son lien ou son n° d'annonce : le prix d'achat est posé (il manquait), rien d'autre.
  if (l.etat === 'complete') return <span className="vrm-imps-meta" data-imps-reconnue="">{tr('cc.imp.reconnue')}</span>;
  if (l.prixGarde) return <span className="vrm-imps-meta" data-imps-prix-garde="">{tr('cc.imp.prixGarde')}</span>;
  if (l.etat !== 'ok' && l.etat !== 'averifier') return <span className="vrm-imps-meta">{l.raison}</span>;
  const r = l.rec || {};
  const morceaux = mode === 'ventes'
    ? [dateTexte(r.date), r.plateforme && r.plateforme !== 'Autre' ? r.plateforme : r.site, r.versement ? tr('pp17.imp.recueLe', { d: dateTexte(r.versement) }) : '', r.ref ? tr('pp17.imp.ref', { r: r.ref }) : '']
    : [r.brouillon ? tr('imps.brouillon') : '', r.vente ? tr('imps.venteA', { p: euroLocal(r.vente) }) : '', Array.isArray(r.photos) && r.photos.length ? tr('imps.nPhotos', { n: r.photos.length }) : '', r.etat, r.marque, r.taille ? tr('imps.taille', { t: r.taille }) : '', r.date ? tr('pp17.imp.acheteLe', { d: dateTexte(r.date) }) : '', r.emplacement, r.identites && r.identites.length ? tr('imps.annonceIdentifiee') : '', r.notes];
  if (l.etat === 'averifier') morceaux.push(l.raison);
  return (
    <span className="vrm-imps-meta">
      {morceaux.filter(Boolean).join(' · ')}
      {(l.notes || []).map((n) => <span key={n} className="vrm-imps-note-ligne" data-imps-note={n}> · {n}</span>)}
    </span>
  );
}

export function ImportStockReglage({ outils, Bouton, Segmente }) {
  useLangue();
  const [mode, setMode] = React.useState('stock');
  const [fichier, setFichier] = React.useState(null);   // { nom, rows }
  const [colonnes, setColonnes] = React.useState([]);
  const [erreur, setErreur] = React.useState('');
  const [lecture, setLecture] = React.useState(false);
  const [calcul, setCalcul] = React.useState(null);     // { fait, total } pendant l'aperçu
  const [lignes, setLignes] = React.useState(null);     // null = pas calculé
  const [servis, setServis] = React.useState(undefined); // undefined en cours · null pas su · { prendre }
  const [avecSansRef, setAvecSansRef] = React.useState(false);
  const [ecriture, setEcriture] = React.useState(false);
  const [etat, setEtat] = React.useState(() => outils.lireEtat());
  const [aAnnuler, setAAnnuler] = React.useState(null);
  const [relire, setRelire] = React.useState(0);          // un refus à l'écriture ⇒ l'aperçu est relu
  const [annonces, setAnnonces] = React.useState(() => outils.annonces());
  const entree = React.useRef(null);
  const gen = React.useRef(0);
  // (11 déc., accueil-vendeurs) Copier-coller depuis son tableur (les cellules arrivent séparées par des tabulations) :
  // lu par la MÊME lecture que le fichier (`lireCsv`), puis le même aperçu. Rien n'est écrit avant « Importer ».
  const [colle, setColle] = React.useState(null);           // null fermé · '' ouvert · le texte collé
  // Le dernier import de CET écran : « Annuler » juste après, en bloc (le même retrait que la liste plus bas).
  const [dernier, setDernier] = React.useState(null);       // { id, n }

  React.useEffect(() => outils.ecouter(() => { setEtat(outils.lireEtat()); setAnnonces(outils.annonces()); }), [outils]);

  const manque = fichier ? colonnesManquantes(mode, colonnes) : [];
  // L'aperçu : relu à chaque changement de colonne, par tranches. Les N° servis
  // sont relus AVANT (pas su ⇒ pas d'aperçu, et c'est dit).
  React.useEffect(() => {
    const n = ++gen.current;
    setLignes(null); setCalcul(null);
    if (!fichier || manque.length) return undefined;
    let fini = false;
    (async () => {
      const contexte = await outils.contexte(mode);
      if (n !== gen.current) return;
      setServis(contexte);
      if (!contexte) return;
      setCalcul({ fait: 0, total: fichier.rows.length - 1 });
      const out = await apercuParTranches(mode, { rows: fichier.rows, colonnes, avecSansRef, ...contexte }, {
        annule: () => n !== gen.current,
        surAvance: (fait, total) => { if (n === gen.current) setCalcul({ fait, total }); },
      });
      if (n !== gen.current || !out) return;
      fini = true; setCalcul(null); setLignes(out);
    })().catch(() => { if (n === gen.current) setServis(null); });
    return () => { if (!fini) gen.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fichier, colonnes.join('|'), mode, avecSansRef, manque.length, relire]);

  const choisir = async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    setErreur(''); setLecture(true); setFichier(null);
    try {
      await new Promise((r) => setTimeout(r, 0));   // « Lecture… » s'affiche avant le travail
      const r = await lireFichierAchats({ nom: f.name, octets: new Uint8Array(await f.arrayBuffer()) });
      if (r.erreur) setErreur(r.erreur);
      else if (!r.rows || r.rows.length < 2) setErreur(tr('pp17.imp.aucuneLigne'));
      else { setColonnes(reconnaitreColonnes(mode, r.rows[0])); setFichier({ nom: f.name, rows: r.rows }); }
    } catch (_) { setErreur(tr('pp17.imp.illisible')); }
    setLecture(false);
  };
  const lireColle = () => {
    const rows = lireCsv(colle || '');
    setErreur('');
    if (!rows || rows.length < 2) { setErreur(tr('imps.colle.vide')); return; }
    setColonnes(reconnaitreColonnes(mode, rows[0])); setFichier({ nom: tr('imps.colle.nom'), rows }); setColle(null);
  };
  const changerMode = (m) => {
    if (m === mode) return;
    setMode(m); setAvecSansRef(false);
    if (fichier) setColonnes(reconnaitreColonnes(m, fichier.rows[0]));
  };
  const res = resume(lignes || []);
  const aFaire = res.ok + (res.completes || 0);   // (24 déc.) les lignes à créer + les articles reconnus dont le prix d'achat manque
  const importer = async () => {
    if (!aFaire || ecriture || !lignes) return;
    setEcriture(true);
    try {
      const importId = nouvelId('imp_');
      const w = ecritures(mode, lignes, { nouvelId: () => nouvelId(mode === 'ventes' ? 'vi_' : 'si_'), importId, nom: fichier.nom, coutExiste: outils.coutExiste, depart: servis && Number.isInteger(servis.depart) ? servis.depart : null });
      const r = await outils.ecrire(mode, w);
      if (r && r.ok) {
        if (w.items.length || !(w.completes && w.completes.length)) outils.toast(tr(mode === 'ventes' ? 'pp17.imp.toast.ventes' : 'pp17.imp.toast.stock', { n: w.items.length }));
        if (w.completes && w.completes.length) outils.toast(tr('cc.imp.toastCompletes', { n: Number.isInteger(r.poses) ? r.poses : 0, sur: w.completes.length }));
        if (w.neufs && w.neufs.length) outils.toast(w.neufs.length === 1 ? tr('imps.neufsToast1', { n: w.neufs[0] }) : tr('imps.neufsToast', { de: w.neufs[0], a: w.neufs[w.neufs.length - 1] }));
        setFichier(null); setLignes(null); setEtat(outils.lireEtat()); setDernier({ id: importId, n: w.items.length + (Number.isInteger(r.poses) ? r.poses : 0) });
      } else { setErreur((r && r.raison) || tr('pp17.imp.rienEcrit')); setRelire((x) => x + 1); }
    } finally { setEcriture(false); }
  };
  const annuler = async (imp) => {
    const r = await outils.annuler(imp);
    setAAnnuler(null);
    if (r && r.ok && dernier && imp && imp.id === dernier.id) setDernier(null);
    if (r && r.ok) { outils.toast(tr('pp17.imp.toast.annule', { n: r.retires })); setEtat(outils.lireEtat()); }
    else outils.toast((r && r.raison) || tr('pp17.imp.pasAnnuler'));
  };

  // Les propositions : une annonce par paire importée sans annonce, jamais deux fois la même.
  const propositions = React.useMemo(() => {
    if (!Array.isArray(annonces)) return null;
    const deja = new Set(); const out = [];
    for (const it of (etat.stock || [])) {
      if (!it || it.annonce || out.length >= 30) continue;
      const p = propositionAnnonce(it, annonces, { marqueDe: outils.marqueDe, dejaProposees: deja });
      if (p) { deja.add(String(p.annonce.id)); out.push({ it, a: p.annonce }); }
    }
    return out;
  }, [annonces, etat.stock, outils]);
  const relier = async (it, a) => {
    const r = await outils.relier(it, a);
    outils.toast(r && r.ok ? tr('pp17.imp.relie', { n: String(it.numero) }) : ((r && r.raison) || tr('pp17.imp.pasRelier')));
    setEtat(outils.lireEtat()); setAnnonces(outils.annonces());
  };

  const noms = NOMS[mode];
  const nomDe = (c) => (mode === 'stock' && CHAMPS_TR.includes(c) ? tr('imps.champ.' + c) : noms[c] != null ? (() => { const k = `pp17.imp.champ.${mode}.${c || 'vide'}`, v = tr(k); return v === k ? noms[c] : v; })() : noms[c]);
  const imports = (etat.imports || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return (
    <div className="vrm-imps" data-imps={fichier ? (lignes ? 'apercu' : 'calcul') : 'choisir'} data-imps-mode={mode}>
      <Segmente forme="pilules" label={tr('td.quoiImporter')} plein value={mode} onChange={changerMode}
        options={[{ v: 'stock', l: tr('pp17.imp.mode.stock'), data: { 'data-imps-mode-choix': 'stock' } }, { v: 'ventes', l: tr('pp17.imp.mode.ventes'), data: { 'data-imps-mode-choix': 'ventes' } }]}/>
      {dernier && !fichier && (imports.some((x) => x.id === dernier.id)) ? (
        <div className="vrm-imps-fait" role="status" data-imps-fait={dernier.n}>
          <span className="vrm-imps-fait-texte">{tr('imps.fait', { n: dernier.n })}</span>
          {aAnnuler === dernier.id
            ? <Bouton variante="danger" onClick={() => annuler(imports.find((x) => x.id === dernier.id))} data-imps-fait-confirmer="">{tr('imps.fait.retirer', { n: dernier.n })}</Bouton>
            : <Bouton variante="discret" onClick={() => setAAnnuler(dernier.id)} data-imps-fait-annuler="">{tr('imps.fait.annuler')}</Bouton>}
        </div>
      ) : null}
      {!fichier && (
        <>
          <p className="vrm-imps-phrase">{mode === 'ventes' ? tr('pp17.imp.phrase.ventes') : tr('pp17.imp.phrase.stock')}</p>
          <ul className="vrm-imps-puces" aria-label={tr('td.colonnesLues')}>
            {champsDe(mode).map((c) => <li key={c} data-imps-attendue={c}>{nomDe(c)}{OBLIGATOIRES[mode].includes(c) || (mode === 'stock' && c === 'numero') ? '' : tr('pp17.imp.facultatif')}</li>)}
          </ul>
          <p className="vrm-imps-note">{mode === 'ventes'
            ? tr('pp17.imp.note.ventes')
            : `${tr('imps.regleStock')}`}{tr('pp17.imp.rienAvant')}</p>
        </>
      )}
      {erreur && <p className="vrm-imps-erreur" role="alert" data-imps-erreur="">{erreur}</p>}
      {!fichier && colle !== null ? (
        <div className="vrm-imps-colle" data-imps-colle="">
          <label className="vrm-imps-colle-lib" htmlFor="vrm-imps-colle-zone">{tr('imps.colle.lib')}</label>
          <textarea id="vrm-imps-colle-zone" className="vrm-imps-colle-zone" rows={6} value={colle} onChange={(e) => setColle(e.target.value)}
            placeholder={tr('imps.colle.exemple')} spellCheck={false} autoComplete="off" data-imps-colle-zone=""/>
          <Bouton variante="secondaire" disabled={!String(colle || '').trim()} onClick={lireColle} data-imps-colle-lire="">{tr('imps.colle.lire')}</Bouton>
        </div>
      ) : null}
      {fichier && (
        <>
          <p className="vrm-imps-fichier" data-imps-fichier-nom="">{fichier.nom} · {tr('pp17.imp.nLignes', { n: fichier.rows.length - 1 })}</p>
          <div className="vrm-imps-colonnes" data-imps-colonnes="">
            {fichier.rows[0].map((h, i) => (
              <label key={i} className="vrm-imps-col">
                <span className="vrm-imps-col-nom">{String(h || tr('pp17.imp.colonne', { n: String(i + 1) })).slice(0, 28)}</span>
                <select value={colonnes[i] || ''} onChange={(e) => setColonnes((cs) => changerColonne(cs, i, e.target.value))} data-imps-col={i} data-imps-champ={colonnes[i] || ''}>
                  {['', ...champsDe(mode)].map((c) => <option key={c} value={c}>{nomDe(c)}</option>)}
                </select>
              </label>
            ))}
          </div>
          {manque.length > 0 ? (
            <p className="vrm-imps-erreur" role="alert" data-imps-manque={manque.join(',')}>{tr('pp17.imp.choisisColonne', { c: manque.map((c) => `« ${nomDe(c)} »`).join(', ') })}{mode === 'stock' ? tr('imps.ouDescription') : ''}.</p>
          ) : servis === null ? (
            <p className="vrm-imps-erreur" role="alert" data-imps-pas-su="">{tr('pp17.imp.servisPasSu')}</p>
          ) : !lignes ? (
            <p className="vrm-imps-note" role="status" data-imps-calcul={calcul ? calcul.fait : 0}>{calcul ? tr('pp17.imp.lectureLignes', { a: calcul.fait, b: calcul.total }) : tr('pp17.imp.lectureServis')}</p>
          ) : (
            <>
              <div className="vrm-imps-resume" data-imps-ok={res.ok} data-imps-conflits={res.conflits} data-imps-doubles={res.doubles} data-imps-averifier={res.averifier} data-imps-ecartees={res.ecartees} data-imps-adater={res.aDater}>
                <span className="vrm-imps-pastille"><b>{res.ok.toLocaleString(localeCourante())}</b>{tr('pp17.imp.aImporter')}</span>
                {res.completes > 0 && <span className="vrm-imps-pastille" data-imps-completes={res.completes}><b>{res.completes.toLocaleString(localeCourante())}</b>{tr('cc.imp.aCompleter')}</span>}
                {res.neufs > 0 && <span className="vrm-imps-pastille" data-imps-neufs={res.neufs}>{tr('imps.neufs', { n: res.neufs })}</span>}
                {res.conflits > 0 && <span className="vrm-imps-pastille vrm-imps-ambre"><b>{res.conflits.toLocaleString(localeCourante())}</b>{tr('pp17.imp.enConflit')}</span>}
                {res.doubles > 0 && <span className="vrm-imps-pastille"><b>{res.doubles}</b>{tr('pp17.imp.dejaLa')}</span>}
                {res.averifier > 0 && <span className="vrm-imps-pastille vrm-imps-ambre"><b>{res.averifier}</b>{tr('pp17.imp.aVerifier')}</span>}
                {res.ecartees > 0 && <span className="vrm-imps-pastille vrm-imps-ambre"><b>{res.ecartees.toLocaleString(localeCourante())}</b>{tr('pp17.imp.ignorees', { n: res.ecartees })}</span>}
              </div>
              {mode === 'stock' && res.ok > 0 ? <p className="vrm-imps-note" data-imps-photos="">{tr('imps.photos')}</p> : null}
              {mode === 'ventes' && res.aDater > 0 && <p className="vrm-imps-note" data-imps-note-adater={res.aDater}>{tr('pp17.imp.sansDate', { n: res.aDater })}</p>}
              {(res.averifier > 0 || avecSansRef) && (
                <label className="vrm-imps-case" data-imps-sans-ref={avecSansRef ? 'on' : 'off'}>
                  <input type="checkbox" checked={avecSansRef} onChange={(e) => setAvecSansRef(e.target.checked)} data-imps-sans-ref-case=""/>
                  <span>{tr('pp17.imp.sansRef')}</span>
                </label>
              )}
              <ul className="vrm-imps-lignes" data-imps-lignes={lignes.length}>
                {lignes.slice(0, LIGNES_AFFICHEES).map((l) => (
                  <li key={l.n} data-imps-ligne={l.n} data-imps-etat={l.etat} data-imps-num={l.numero || (l.rec && l.rec.numero) || ''} className={'vrm-imps-ligne vrm-imps-' + l.etat}>
                    <span className="vrm-imps-n">{l.n}</span>
                    <span className="vrm-imps-corps">
                      <span className="vrm-imps-titre">{mode === 'stock' && l.neuf ? <b className="vrm-imps-num" data-imps-neuf="">{tr('imps.neuf')}</b> : null}{mode === 'stock' && (l.numero || (l.rec && l.rec.numero)) ? <b className="vrm-imps-num">N°{l.numero || l.rec.numero}</b> : null}{(l.rec && l.rec.titre) || l.apercu || '—'}</span>
                      <MetaLigne mode={mode} l={l}/>
                    </span>
                    <span className="vrm-imps-prix" data-imps-prix={l.rec ? (l.rec.prix || '') : l.complete ? l.complete.buyPrice : ''}>{l.etat === 'ok' ? prixTexte(l.rec.prix) : l.etat === 'complete' ? prixTexte(l.complete.buyPrice) : nomEtat(l.etat)}</span>
                  </li>
                ))}
              </ul>
              {lignes.length > LIGNES_AFFICHEES && <p className="vrm-imps-note">{tr('pp17.imp.autresLignes', { n: lignes.length - LIGNES_AFFICHEES })}</p>}
            </>
          )}
        </>
      )}
      <input ref={entree} type="file" accept=".csv,.xlsx,.json,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={choisir} style={{ display: 'none' }} data-imps-fichier=""/>
      <div className="vrm-imps-pied">
        {fichier && lignes && !manque.length
          ? <Bouton variante="primaire" plein disabled={!aFaire || ecriture} onClick={importer} data-imps-importer={aFaire}>{ecriture ? tr('pp17.imp.ecriture') : res.completes > 0 ? tr('cc.imp.importer', { n: aFaire }) : res.ok ? tr('pp17.imp.importer', { n: res.ok }) : tr('pp17.imp.rienAImporter')}</Bouton>
          : null}
        <Bouton variante={fichier ? 'discret' : 'primaire'} plein={!fichier} disabled={lecture || ecriture} onClick={() => entree.current && entree.current.click()} data-imps-choisir="">
          {lecture ? tr('pp17.imp.lecture') : fichier ? tr('pp17.imp.autreFichier') : tr('pp17.imp.choisirFichier')}
        </Bouton>
        {!fichier && colle === null ? <Bouton variante="discret" disabled={lecture || ecriture} onClick={() => { setErreur(''); setColle(''); }} data-imps-coller="">{tr('imps.colle.ouvrir')}</Bouton> : null}
      </div>

      {imports.length > 0 && (
        <section className="vrm-imps-bloc" data-imps-journal={imports.length}>
          <h4 className="vrm-imps-h">{tr('pp17.imp.tesImports')}</h4>
          <ul className="vrm-imps-lignes">
            {imports.map((imp) => (
              <li key={imp.id} className="vrm-imps-ligne" data-imps-import={imp.id} data-imps-import-type={imp.type} data-imps-import-n={imp.n}>
                <span className="vrm-imps-corps">
                  <span className="vrm-imps-titre">{imp.type === 'ventes' ? tr('pp17.imp.ventesPassees', { n: imp.n }) : tr('pp17.imp.enStock', { n: imp.n })}</span>
                  <span className="vrm-imps-meta">{[dateTexte(String(imp.at).slice(0, 10)), imp.nom].filter(Boolean).join(' · ')}</span>
                </span>
                {aAnnuler === imp.id
                  ? <Bouton variante="danger" onClick={() => annuler(imp)} data-imps-annuler-confirmer={imp.id}>{tr('pp17.imp.retirer', { n: imp.n })}</Bouton>
                  : <Bouton variante="discret" onClick={() => setAAnnuler(imp.id)} data-imps-annuler={imp.id}>{tr('pp17.annuler')}</Bouton>}
              </li>
            ))}
          </ul>
          {aAnnuler && <p className="vrm-imps-note" data-imps-annuler-phrase="">{tr('pp17.imp.annulerPhrase')}{(imports.find((x) => x.id === aAnnuler) || {}).type === 'stock' ? tr('pp17.imp.annulerStock') : ''}</p>}
        </section>
      )}

      {mode === 'stock' && (etat.stock || []).length > 0 && (
        <section className="vrm-imps-bloc" data-imps-propositions={propositions ? propositions.length : 'pas-su'}>
          <h4 className="vrm-imps-h">{tr('pp17.imp.relierTitre')}</h4>
          {propositions === null
            ? <p className="vrm-imps-note">{tr('pp17.imp.ouvreAnnonces')}</p>
            : !propositions.length
              ? <p className="vrm-imps-note">{tr('pp17.imp.aucuneRessemble')}</p>
              : (
                <>
                  <p className="vrm-imps-note">{tr('pp17.imp.proposition')}</p>
                  <ul className="vrm-imps-lignes">
                    {propositions.map(({ it, a }) => (
                      <li key={it.id} className="vrm-imps-ligne" data-imps-proposition={it.numero} data-imps-proposition-annonce={a.id}>
                        <span className="vrm-imps-corps">
                          <span className="vrm-imps-titre"><b className="vrm-imps-num">N°{it.numero}</b>{it.titre}</span>
                          <span className="vrm-imps-meta">{tr('pp17.imp.peutEtre', { t: a.titre })}</span>
                        </span>
                        <Bouton variante="secondaire" onClick={() => relier(it, a)} data-imps-relier={a.id}>{tr('pp17.imp.relier')}</Bouton>
                      </li>
                    ))}
                  </ul>
                </>
              )}
        </section>
      )}
    </div>
  );
}
export default ImportStockReglage;
