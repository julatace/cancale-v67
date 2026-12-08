// ═══════════════════════════════════════════════════════════════════════════
// « IMPORTER UN FICHIER » — Achats → menu (3 déc., lot import-achats-csv)
// ═══════════════════════════════════════════════════════════════════════════
// Les achats Vinted d'un autre outil (fichier CSV exporté par lui). La règle :
// src/importAchatsCsv.js. Le fichier est lu DANS le navigateur ; rien n'est écrit
// avant « Importer » ; l'écriture relit la ligne et fusionne (App.jsx
// `ecrireAchatsImportes`, comparer-et-échanger). Aucun nom d'outil n'est écrit ici.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton } from '../natif/index.js';
import { decoderCsv, lireCsvAchats, apercuImportCsv, TAILLE_MAX_CSV, RAISONS, viaDuFichier, luLeDuFichier, porteEtat, identitesCommande } from '../importAchatsCsv.js';
// (8 déc.) La COPIE de la petite extension (un fichier .json) : mêmes achats, même aperçu, même écriture (src/kopsCopie.js).
import { lireCopieKops, apercuCopieKops, TAILLE_MAX_COPIE } from '../kopsCopie.js';
import './import-achats.css';

const nf = (n) => Number(n || 0).toLocaleString(localeCourante());
const ORDRE_RAISONS = [RAISONS.identite, RAISONS.devise, RAISONS.deviseInconnue, RAISONS.montant];

export function ImportAchatsCsvFeuille({ onFermer, lireExistants = null, lireCaptes = null, captes: captesEcran = null, ecrire }) {
  const [fichier, setFichier] = React.useState(null);      // { nom, rows }
  const [erreur, setErreur] = React.useState('');
  const [existants, setExistants] = React.useState(undefined);   // undefined en cours · null pas su · {} lu
  // Les achats déjà captés, RELUS à l'ouverture (la liste de l'écran peut être vide ou en cours) : undefined en cours ·
  // null pas su (un compte pas lu) ⇒ la liste de l'écran sert ; jamais « 0 déjà connu » inventé sur une lecture ratée.
  const [captesLus, setCaptesLus] = React.useState(undefined);
  const [fait, setFait] = React.useState(null);            // { n } après l'écriture
  const [survol, setSurvol] = React.useState(false);
  const entree = React.useRef(null);

  React.useEffect(() => {
    let vivant = true;
    Promise.resolve(lireExistants ? lireExistants() : {}).then((e) => { if (vivant) setExistants(e && typeof e === 'object' ? e : null); }).catch(() => { if (vivant) setExistants(null); });
    if (lireCaptes) Promise.resolve(lireCaptes()).then((c) => { if (vivant) setCaptesLus(Array.isArray(c) ? c : null); }).catch(() => { if (vivant) setCaptesLus(null); });
    return () => { vivant = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const captes = Array.isArray(captesLus) ? captesLus : (Array.isArray(captesEcran) && captesEcran.length ? captesEcran : (lireCaptes && captesLus === undefined ? null : captesEcran));

  const lire = async (f) => {
    setErreur(''); setFait(null);
    if (!f) return;
    const estJson = /\.json$/i.test(f.name || '') || /json/i.test(f.type || '');
    if (f.size > (estJson ? TAILLE_MAX_COPIE : TAILLE_MAX_CSV)) { setErreur(tr('aic.erreur.lourd')); return; }
    if (estJson) {
      try {
        const copie = lireCopieKops(await f.text());
        if (!copie) { setErreur(tr('aic.erreur.copie')); setFichier(null); return; }
        setFichier({ nom: f.name || '', copie });
      } catch (_) { setErreur(tr('aic.erreur.illisible')); setFichier(null); }
      return;
    }
    if (/\.(xlsx?|numbers|pdf)$/i.test(f.name || '')) { setErreur(tr('aic.erreur.format')); return; }
    try {
      const octets = new Uint8Array(await f.arrayBuffer());
      // (7 déc.) Un classeur Excel (.xlsx = une archive « PK ») renommé en .csv : on ne le lit pas, on dit le geste.
      if (octets[0] === 0x50 && octets[1] === 0x4b && octets[2] === 0x03 && octets[3] === 0x04) { setErreur(tr('aic.erreur.format')); return; }
      const rows = lireCsvAchats(decoderCsv(octets));
      if (rows.length < 2) { setErreur(tr('aic.erreur.vide')); setFichier(null); return; }
      setFichier({ nom: f.name || '', rows });
    } catch (_) { setErreur(tr('aic.erreur.illisible')); setFichier(null); }
  };
  const choisir = (ev) => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; lire(f); };
  const deposer = (ev) => { ev.preventDefault(); setSurvol(false); const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]; lire(f); };

  const ap = React.useMemo(() => (!fichier ? null : fichier.copie ? apercuCopieKops({ copie: fichier.copie, existants: existants || {}, captes, identitesCommande }) : apercuImportCsv({ rows: fichier.rows, existants: existants || {}, captes })), [fichier, existants, captes]);
  const nConnus = ap ? ap.connus + ap.dejaImportes : 0;
  const importer = async () => {
    if (!ap || !ap.recs.length || !ecrire) return undefined;
    // (7 déc.) Le nom du fichier exporté par son outil de comptes d'achat donne l'étiquette (`viaDuFichier`), jamais une identité.
    // Une copie : chaque achat porte déjà `via` et la date de lecture de SON état (l'heure où la page l'a reçu).
    if (fichier && fichier.copie) {
      const res = await ecrire(ap.recs);
      if (res && res.ok) { setFait({ n: ap.recs.length }); return undefined; }
      throw new Error(tr('aic.erreur.ecriture'));
    }
    const via = viaDuFichier(fichier && fichier.nom);
    // (7 déc.) Et la date de LECTURE de l'état (le jour de l'export) : l'état le plus frais gagne (`plusFrais`).
    const luLe = via ? luLeDuFichier(fichier && fichier.nom) : '';
    const res = await ecrire(via ? ap.recs.map((r) => ({ ...r, via, ...(porteEtat(r) ? { etatLuLe: luLe } : {}) })) : ap.recs);
    if (res && res.ok) { setFait({ n: ap.recs.length }); return undefined; }
    throw new Error(tr('aic.erreur.ecriture'));
  };
  const nomChamp = (c) => tr('aic.col.' + c);

  const pied = fait
    ? <Bouton variante="plein" onClick={onFermer} attrs={{ 'data-aic-fermer': '' }}>{tr('aic.fermer')}</Bouton>
    : ap && ap.entetes.suffisant
      ? <Bouton variante="plein" indisponible={!ap.recs.length} raison={!ap.recs.length ? tr('aic.rienAImporter') : ''} onClick={importer} attrs={{ 'data-aic-importer': String(ap.recs.length) }}>
          {tr('aic.importer', { n: nf(ap.recs.length) })}</Bouton>
      : null;

  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('aic.titre')} pied={pied} attrs={{ 'data-aic': fait ? 'fait' : fichier ? 'apercu' : 'choisir', 'data-aic-captes': Array.isArray(captes) ? String(captes.length) : 'passu' }}>
      <div className="vrm-aic">
        {!fichier && !fait ? (
          <label className="vrm-aic-depot" data-aic-depot={survol ? 'survol' : ''}
            onDragOver={(e) => { e.preventDefault(); setSurvol(true); }} onDragLeave={() => setSurvol(false)} onDrop={deposer}>
            <span className="vrm-aic-depot-titre">{tr('aic.phrase')}</span>
            <span className="vrm-aic-depot-sous">{tr('aic.glisser')}</span>
            <input ref={entree} type="file" accept=".csv,text/csv,.json,application/json" className="vrm-aic-fichier" onChange={choisir} data-aic-fichier="" aria-label={tr('aic.choisir')}/>
            <span className="vrm-aic-choisir" aria-hidden="true">{tr('aic.choisir')}</span>
          </label>
        ) : null}
        {erreur ? <p className="vrm-aic-erreur" role="alert" data-aic-erreur="">{erreur}</p> : null}

        {fait ? (
          <div className="vrm-aic-fait" data-aic-fait={String(fait.n)} role="status">
            <span className="vrm-aic-chiffre">{nf(fait.n)}</span>
            <span className="vrm-aic-libelle">{tr('aic.faitLibelle')}</span>
          </div>
        ) : null}

        {fichier && ap && !fait ? (
          <>
            <p className="vrm-aic-nom" data-aic-nom="">{fichier.nom}</p>
            {!ap.entetes.suffisant ? (
              <p className="vrm-aic-erreur" role="alert" data-aic-insuffisant={ap.entetes.raison}>
                {ap.entetes.raison === 'identite' ? tr('aic.manque.identite') : tr('aic.manque.montant')}</p>
            ) : (
              <>
                <div className="vrm-aic-tuiles" data-aic-resume="" data-aic-copie={ap.copie ? String(ap.copie.lues) : undefined} data-aic-nouveaux={ap.nouveaux} data-aic-connus={nConnus} data-aic-ecartees={ap.nEcartees} data-aic-ventes={ap.ventes}>
                  <div className="vrm-aic-tuile"><span className="vrm-aic-chiffre">{nf(ap.nouveaux)}</span><span className="vrm-aic-libelle">{tr('aic.reconnus')}</span></div>
                  <div className="vrm-aic-tuile"><span className="vrm-aic-chiffre">{existants === null && !ap.connus ? '—' : nf(nConnus)}</span><span className="vrm-aic-libelle">{tr('aic.connus')}</span></div>
                  <div className="vrm-aic-tuile"><span className="vrm-aic-chiffre">{nf(ap.nEcartees + ap.ventes)}</span><span className="vrm-aic-libelle">{tr('aic.ecartes')}</span></div>
                </div>
                {ap.nEcartees + ap.ventes > 0 ? (
                  <Groupe titre={tr('aic.pourquoiEcartes')} niveau={3} attrs={{ 'data-aic-raisons': '' }}>
                    {ORDRE_RAISONS.filter((r) => ap.ecartees[r]).map((r) => (
                      <Rangee key={r} titre={r === RAISONS.devise && ap.devises.length ? tr('aic.raison.deviseN', { d: ap.devises.join(', ') }) : tr('aic.raison.' + r)} valeur={nf(ap.ecartees[r])} attrs={{ 'data-aic-raison': r, 'data-aic-n': String(ap.ecartees[r]) }}/>
                    ))}
                    {ap.ventes ? <Rangee titre={tr('aic.raison.vente')} valeur={nf(ap.ventes)} attrs={{ 'data-aic-raison': 'vente', 'data-aic-n': String(ap.ventes) }}/> : null}
                  </Groupe>
                ) : null}
                {ap.copie && ap.copie.formesInconnues.length ? (
                  <Groupe titre={tr('aic.copie.inconnues')} niveau={3} attrs={{ 'data-aic-inconnues': String(ap.copie.formesInconnues.length) }}>
                    <p className="vrm-aic-liste">{ap.copie.formesInconnues.slice(0, 8).join(' · ')}</p>
                  </Groupe>
                ) : null}
                {ap.copie && !ap.recs.length ? <p className="vrm-aic-erreur" role="alert" data-aic-copie-vide="">{tr('aic.copie.aucun')}</p> : null}
                {ap.entetes.manquantes.length ? (
                  <Groupe titre={tr('aic.colonnesAbsentes')} niveau={3} attrs={{ 'data-aic-manquantes': ap.entetes.manquantes.join(',') }}>
                    <p className="vrm-aic-liste">{ap.entetes.manquantes.map(nomChamp).join(' · ')}</p>
                  </Groupe>
                ) : null}
                <p className="vrm-aic-note">{tr('aic.note')}</p>
              </>
            )}
          </>
        ) : null}
      </div>
    </Feuille>
  );
}
export default ImportAchatsCsvFeuille;
