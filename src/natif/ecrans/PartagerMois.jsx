// ── src/natif/ecrans/PartagerMois.jsx — « PARTAGER MON MOIS » (17 déc., choix de Julien) ─────────────────────────────────
// La feuille qui fabrique l'image du mois DANS le navigateur (canvas, src/natif/partageMoisImage.js) à partir des nombres de
// `donneesPartage` (src/partageMois.js, la vue d'Argent `V` : aucune autre source, aucun calcul). Un choix : « Montants » ou
// « Pourcentages » (aucun montant sur l'image) ; l'aperçu EST l'image qui part ; « Partager » ouvre le partage du téléphone
// (Web Share API, un fichier PNG), sinon télécharge le PNG. Aucun nom d'acheteur, aucun pseudo, aucun titre d'annonce.
// Chargé À LA DEMANDE (au toucher de « Partager mon mois ») : rien au démarrage.
// Props : V (la vue d'Argent, mode « mois ») · ouverte · onFermer · (montant : celui de src/format.js, importé ici)
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { Segmente } from '../Segmente.jsx';
import { Bouton } from '../Bouton.jsx';
import { Vide } from '../Vide.jsx';
import { Glyphe } from '../icones.jsx';
import { donneesPartage, nomFichierPartage } from '../../partageMois.js';
import { montant as montantApp } from '../../format.js';
import { dessinerPartage, versBlob, partagerOuTelecharger, LARGEUR, HAUTEUR } from '../partageMoisImage.js';
// La feuille vit dans un PORTAIL : elle porte sa feuille de styles (la même que le Mois, déjà chargée avec Argent).
import '../v4-argent.css';

const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const langue = () => { try { return document.documentElement.lang || 'fr'; } catch (_) { return 'fr'; } };
const sombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };

export function textesPartage(D) {
  const pct = (x) => { try { return new Intl.NumberFormat(langue(), { style: 'percent', maximumFractionDigits: 0 }).format(x); } catch (_) { return Math.round(x * 100) + ' %'; } };
  return {
    pct,
    T: {
      titre: tr('partage.image.titre', { p: D.periode }),
      vendu: tr('partage.image.vendu'),
      ventesTitre: tr('partage.image.ventesTitre'),
      ventes: tr('partage.image.ventes', { n: D.n == null ? 0 : D.n }),
      partiel: tr('partage.image.partiel'),
      benefice: tr(D.surRecu ? 'partage.image.beneficeRecu' : 'partage.image.benefice'),
      marge: D.benefice && D.benefice.marge != null ? tr('partage.image.marge', { p: pct(D.benefice.marge) }) : '',
      connus: D.benefice && D.benefice.connus ? tr('partage.image.connus', { k: D.benefice.connus.k, n: D.benefice.connus.n }) : '',
      beneficePasSu: tr('partage.image.pasSu'),
      parSite: tr(D.surRecu ? 'partage.image.parSiteRecu' : 'partage.image.parSite'),
      jours: tr('partage.image.jours'),
      pied: 'vrm.center',
      nomSite: (s) => NOMS[s] || (s === 'ailleurs' ? tr('partage.image.ailleurs') : s),
    },
  };
}

export default function PartagerMois({ V, ouverte, onFermer }) {
  const [mode, setMode] = React.useState('montants');
  const [img, setImg] = React.useState('');
  const [dit, setDit] = React.useState('');
  const [textes, setTextes] = React.useState([]);
  const refBlob = React.useRef(null);
  const D = React.useMemo(() => donneesPartage(V, mode), [V, mode]);
  React.useEffect(() => {
    if (!ouverte || !D) return undefined;
    let fini = false, url = '';
    const { T, pct } = textesPartage(D);
    // LA fonction de l'app (src/format.js), la même pour chaque montant de l'image (milliers groupés, « 28,00 € » comme partout).
    const euros = (c) => montantApp(c / 100);
    const cv = document.createElement('canvas');
    dessinerPartage(cv, D, T, { euros, pct }, { sombre: sombre() });
    setTextes(cv.textesDessines || []);
    versBlob(cv).then((b) => { if (fini) return; refBlob.current = b; url = b ? URL.createObjectURL(b) : ''; setImg(url); });
    return () => { fini = true; if (url) { try { URL.revokeObjectURL(url); } catch (_) {} } };
  }, [ouverte, D]);
  const partager = async () => {
    const r = await partagerOuTelecharger(refBlob.current, nomFichierPartage(D), tr('partage.titre'));
    setDit(r === 'partage' ? tr('partage.fait') : r === 'telecharge' ? tr('partage.telecharge') : r === 'echec' ? tr('partage.echec') : '');
  };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('partage.titre')} detente="pleine" className="n-partage-feuille" attrs={{ 'data-partage': D ? D.mode : D === null ? 'passu' : 'lecture' }}
      pied={D ? <Bouton variante="plein" icone={<Glyphe nom="send" taille={20}/>} onClick={partager} indisponible={!img} attrs={{ 'data-partage-envoyer': '' }}>{tr('partage.envoyer')}</Bouton> : null}>
      {D === null ? <Vide phrase={tr('partage.passu')}/> : D === undefined ? <p className="n-partage-note" role="status">{tr('partage.lecture')}</p> : (
        <div className="n-partage" data-partage-mode={D.mode} data-partage-vendu={D.vendu.c == null ? '' : String(D.vendu.c)} data-partage-n={D.n == null ? '' : String(D.n)}
          data-partage-benef={D.benefice && D.benefice.c != null ? String(D.benefice.c) : ''} data-partage-sites={D.sites.map((s) => s.site + ':' + Math.round(s.part * 1000)).join(',')}
          data-partage-textes={JSON.stringify(textes)}>
          <div className="n-partage-choix">
            <Segmente libelle={tr('partage.choix')} valeur={mode} onChange={(v) => { setMode(v === 'pourcents' ? 'pourcents' : 'montants'); setDit(''); }}
              options={[{ cle: 'montants', libelle: tr('partage.montants'), attrs: { 'data-partage-choix': 'montants' } }, { cle: 'pourcents', libelle: tr('partage.pourcents'), attrs: { 'data-partage-choix': 'pourcents' } }]}/>
          </div>
          <div className="n-partage-apercu" style={{ aspectRatio: `${LARGEUR} / ${HAUTEUR}` }}>
            {img ? <img src={img} alt={tr('partage.alt', { p: D.periode })} width={LARGEUR} height={HAUTEUR} data-partage-image=""/> : <span className="n-partage-attente" aria-hidden="true"/>}
          </div>
          <p className="n-partage-note" role="status" data-partage-dit={dit ? '1' : ''}>{dit || tr('partage.prive')}</p>
        </div>
      )}
    </Feuille>
  );
}
