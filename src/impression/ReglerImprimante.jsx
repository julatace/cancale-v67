// ═══════════════════════════════════════════════════════════════════════════
// RÉGLER L'IMPRIMANTE THERMIQUE, UNE FOIS (9 déc., lot thermique-imprimante)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes
// thermiques, regarde comment font les autres ». Ce que font Pirate Ship,
// ShipStation, Sendcloud, Rollo, Munbyn (relevé dans docs/passation/2026-12-09-thermique.md) :
//   ① une fiche « règle ton pilote UNE fois » — papier 4×6 / 10×15 DANS le pilote, échelle
//      100 % (taille réelle), marges aucune — par système (Windows, Mac, iPhone) ;
//   ② une ÉTIQUETTE TEST : une règle et des repères, « la règle mesure 10 cm ? » ;
//   ③ la finesse de la tête (203 / 300 dpi) — réglée dans « Impression des bordereaux » ;
//   ④ sur téléphone, des IMAGES envoyées à l'app de l'imprimante (Munbyn, Phomemo, Rollo…),
//      à côté d'AirPrint.
// Aucune dépendance à App.jsx : les composants de l'app (Bouton, Segmente, la visionneuse) arrivent par les props
// (le module est chargé par Réglages ET par la feuille d'après impression, sans cycle).
// Direction v4 : une phrase visible par bloc (≤ 8 mots), le reste sous « Pourquoi ? » ; aucun bouton plein ici
// (l'écran a déjà le sien) ; « touche » (Bouton secondaire) et liens ; cibles ≥ 44 px.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { papierThermique, fmtMm, dpiRendu, CONTRASTES } from './thermique.js';
import { fabriquerPageTest, longueurRegleMm, pageDuTest } from './pageTest.js';
import '../styles-impression.css';

export const SYSTEMES = Object.freeze(['windows', 'mac', 'iphone']);
export const REGLAGES_PILOTE = Object.freeze(['papier', 'echelle', 'marges']);
// L'appareil de celui qui regarde : l'onglet ouvert par défaut (il peut changer).
export const systemeProbable = (ua = (typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''), touch = (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0)) =>
  (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'iphone' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : 'windows');
// Le drapeau posé par le lien de l'aperçu (« Régler l'imprimante ») : la carte s'ouvre à l'arrivée sur Réglages.
export const DEMANDE_REGLER = 'vrm_regler_imprimante_ouvrir';

// ① LA CARTE — trois réglages, onglets par système.
export function CarteReglerImprimante({ reg, ouverte, onOuverte, Segmente, Bouton }) {
  useLangue();
  const [os, setOs] = React.useState(() => systemeProbable());
  const p = papierThermique(reg);
  const dims = p.h != null ? `${fmtMm(p.w)} × ${fmtMm(p.h)} mm` : `${fmtMm(p.w)} mm`;
  const papierNom = p.id === 'autre' ? dims : tr(`impression.format.${p.id}`);   // le nom long, traduit (« 4 × 6 pouces »)
  const ref = React.useRef(null);
  React.useEffect(() => { if (ouverte && ref.current && ref.current.scrollIntoView) { try { ref.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {} } }, [ouverte]);
  return (
    <section ref={ref} className="vrm-thimp-carte" data-thimp-carte={ouverte ? 'ouverte' : 'fermee'} aria-label={tr('thimp.carte.titre')}>
      <div className="vrm-thimp-tete">
        <div>
          <div className="vrm-thimp-titre">{tr('thimp.carte.titre')}</div>
          <div className="vrm-thimp-phrase">{tr('thimp.carte.phrase')}</div>
        </div>
        <button type="button" className="vrm-impr-lien vrm-thimp-lien" data-thimp-ouvrir="" aria-expanded={ouverte ? 'true' : 'false'} onClick={() => onOuverte(!ouverte)}>
          {tr(ouverte ? 'thimp.carte.fermer' : 'thimp.carte.ouvrir')}
        </button>
      </div>
      {ouverte ? <>
        <Segmente label={tr('thimp.os.aria')} plein value={os} onChange={setOs} style={{ marginTop: 10 }}
          options={SYSTEMES.map((v) => ({ v, l: tr(`thimp.os.${v}`), data: { 'data-thimp-os': v } }))}/>
        <ol className="vrm-thimp-liste" data-thimp-systeme={os}>
          {REGLAGES_PILOTE.map((k, i) => (
            <li key={k} className="vrm-thimp-etape" data-thimp-reglage={k}>
              <span className="vrm-thimp-n" aria-hidden="true">{i + 1}</span>
              <div className="vrm-thimp-etape-corps">
                <div className="vrm-thimp-etape-titre">{tr(`thimp.${k}.${os}`, { papier: papierNom })}</div>
                <Pourquoi>{tr(`thimp.${k}.${os}.pourquoi`, { papier: papierNom, dims })}</Pourquoi>
              </div>
            </li>
          ))}
        </ol>
      </> : null}
    </section>
  );
}

// ② LA PAGE TEST — un PDF fait ici (aucune donnée réelle), préparé D'AVANCE (Safari d'iPhone n'ouvre un onglet que
// dans le geste) ; ouvert au toucher ; puis « La règle mesure 10 cm ? Oui / Non ». Non ⇒ `onNon` (la carte s'ouvre).
export function PageTestImprimante({ reg, onNon, ouvrirVisionneuse, Bouton }) {
  useLangue();
  const [prep, setPrep] = React.useState({ etat: 'charge' });   // charge · ko · pret {url, regleMm}
  const [reponse, setReponse] = React.useState(null);            // null · 'question' · 'oui' · 'non'
  const cle = JSON.stringify([reg.format, reg.l, reg.h, reg.dpi]);
  React.useEffect(() => {
    let vivant = true, url = null;
    setPrep({ etat: 'charge' }); setReponse(null);
    (async () => {
      try {
        const PL = await import('pdf-lib');
        const cm = longueurRegleMm(pageDuTest(reg)) / 10;
        const r = await fabriquerPageTest(PL, reg, { titre: tr('thimp.pdf.titre'), regle: tr('thimp.pdf.regle', { cm }), bords: tr('thimp.pdf.bords'), barres: tr('thimp.pdf.barres') });
        url = URL.createObjectURL(new Blob([r.octets], { type: 'application/pdf' }));
        if (vivant) setPrep({ etat: 'pret', url, regleMm: r.regleMm, octets: r.octets }); else URL.revokeObjectURL(url);
      } catch (_) { if (vivant) setPrep({ etat: 'ko' }); }
    })();
    return () => { vivant = false; if (url) { try { URL.revokeObjectURL(url); } catch (_) {} } };
  }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ios = systemeProbable() === 'iphone';
  const ouvrir = (e) => {
    if (prep.etat !== 'pret') { if (e) e.preventDefault(); return; }
    setReponse('question');
    // Ordinateur : la visionneuse de VRM, qui lance l'impression ; iPhone : le lien ouvre l'onglet (SON geste).
    if (!ios && ouvrirVisionneuse) { if (e) e.preventDefault(); try { ouvrirVisionneuse({ url: prep.url, nom: 'vrm-page-test.pdf', titre: tr('thimp.test.bouton'), auto: true, at: Date.now() }); } catch (_) {} }
  };
  const cm = prep.regleMm ? prep.regleMm / 10 : longueurRegleMm(pageDuTest(reg)) / 10;
  return (
    <div className="vrm-thimp-test" data-thimp-test={prep.etat} data-thimp-test-cm={cm} data-thimp-reponse={reponse || ''}>
      <Bouton variante="secondaire" icone="printer" data-thimp-test-bouton="" href={prep.etat === 'pret' ? prep.url : undefined} target="_blank" rel="noopener"
        disabled={prep.etat !== 'pret'} onClick={ouvrir}>{tr('thimp.test.bouton')}</Bouton>
      <div className="vrm-thimp-phrase" role="status">{prep.etat === 'charge' ? tr('thimp.test.prepare') : prep.etat === 'ko' ? tr('thimp.test.ko') : tr('thimp.test.phrase')}</div>
      {reponse === 'question' ? <div className="vrm-thimp-question" data-thimp-question="">
        <span>{tr('thimp.test.question', { cm })}</span>
        <button type="button" className="vrm-impr-touche vrm-thimp-touche" data-thimp-oui="" onClick={() => setReponse('oui')}>{tr('thimp.test.oui')}</button>
        <button type="button" className="vrm-impr-touche vrm-thimp-touche" data-thimp-non="" onClick={() => { setReponse('non'); if (onNon) onNon(); }}>{tr('thimp.test.non')}</button>
      </div> : null}
      {reponse === 'oui' ? <div className="vrm-thimp-phrase" data-thimp-bien="" role="status">{tr('thimp.test.bien')}</div> : null}
      {reponse === 'non' ? <div className="vrm-thimp-phrase" data-thimp-reprendre="" role="status">{tr('thimp.test.reprendre')}</div> : null}
      <Pourquoi>{tr('thimp.test.pourquoi')}</Pourquoi>
    </div>
  );
}

// ④ « ENVOYER À L'APP DE MON IMPRIMANTE » (téléphone) — une image PNG par étiquette, au dpi choisi, préparée D'AVANCE
// (le partage n'est permis que dans le geste, sans attente avant). Pas de partage de fichiers ⇒ bouton éteint + raison.
export const partageImagesPossible = (fichiers) => {
  try { return !!(typeof navigator !== 'undefined' && navigator.share && navigator.canShare && fichiers && fichiers.length && navigator.canShare({ files: fichiers })); } catch (_) { return false; }
};
export function EnvoyerAppImprimante({ octets, dpi = null, versPng }) {
  useLangue();
  const [etat, setEtat] = React.useState({ etat: 'charge' });   // charge · ko · absent · pret {fichiers}
  const d = dpiRendu(dpi);
  React.useEffect(() => {
    let vivant = true;
    if (!octets || !versPng) { setEtat({ etat: 'ko' }); return undefined; }
    setEtat({ etat: 'charge' });
    (async () => {
      try {
        const pages = await versPng(octets, { dpi: d, seuil: CONTRASTES.normal });
        const fichiers = pages.map((p, i) => new File([p.octets], `etiquette-vrm-${String(i + 1).padStart(2, '0')}.png`, { type: 'image/png' }));
        if (!vivant) return;
        setEtat(partageImagesPossible(fichiers) ? { etat: 'pret', fichiers } : { etat: 'absent', n: fichiers.length });
      } catch (_) { if (vivant) setEtat({ etat: 'ko' }); }
    })();
    return () => { vivant = false; };
  }, [octets, d, versPng]);
  const envoyer = () => {
    if (etat.etat !== 'pret') return;
    if (!(navigator.share && partageImagesPossible(etat.fichiers))) return;
    try { const pr = navigator.share({ files: etat.fichiers, title: tr('thimp.app.titre') }); if (pr && pr.catch) pr.catch(() => {}); } catch (_) {}
  };
  const raison = etat.etat === 'charge' ? tr('thimp.app.prepare') : etat.etat === 'absent' ? tr('thimp.app.absent') : etat.etat === 'ko' ? tr('thimp.app.ko') : '';
  return (
    <div className="vrm-thimp-app" data-thimp-app={etat.etat} data-thimp-app-n={etat.fichiers ? etat.fichiers.length : etat.n || 0} data-thimp-app-dpi={d}>
      <button type="button" className="vrm-impr-touche vrm-thimp-touche" data-thimp-app-bouton="" disabled={etat.etat !== 'pret'} aria-describedby={raison ? 'vrm-thimp-app-raison' : undefined} onClick={envoyer}>
        {tr('thimp.app.bouton')}
      </button>
      {raison ? <div id="vrm-thimp-app-raison" className="vrm-thimp-phrase" role="status">{raison}</div> : null}
      <Pourquoi>{tr('thimp.app.pourquoi', { dpi: d })}</Pourquoi>
    </div>
  );
}
