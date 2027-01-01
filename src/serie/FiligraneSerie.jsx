// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE, POUR TOUS (1er janv. 2027, v25-publier) — dans « Pour tous » de Photos en vrac. Deux réglages, les mêmes que partout :
//   · « Reconnaître mes articles » : la marque invisible (`vrm_marquer_photos`, Studio photo et En attente) ;
//   · « Mon filigrane » : SON texte ou SON logo, visible, pour CE compte Vinted (`vrm_filigrane_visible`, le même dans l'extension).
//  L'aperçu est dessiné par la règle qui le posera (src/filigraneVisible.js). eBay : jamais (il refuse un filigrane visible), dit ici.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Glyphe, Interrupteur, Pourquoi, Segmente } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { CLE_MARQUER, marquerActifLu } from '../studioMarque.js';
import { FV_CLE, FV_BORNES, FV_POSITIONS, FV_TEXTE_MAX, fvDe, fvDessiner, fvPoser, fvVisible } from '../filigraneVisible.js';
import './regles.css';

function Apercu({ photo, reglage }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    let vivant = true; const charger = (s) => new Promise((ok) => { if (!s) { ok(null); return; } const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; });
    (async () => { const [im, logo] = await Promise.all([charger(photo), charger(reglage.logo)]); const c = ref.current; if (!vivant || !c) return;
      const W = c.width, H = c.height, g = c.getContext('2d'); g.fillStyle = '#8a8f98'; g.fillRect(0, 0, W, H);
      if (im) { const k = Math.max(W / im.naturalWidth, H / im.naturalHeight); g.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); }
      const d = fvDessiner(g, W, H, { ...reglage, actif: true }, { logo }); c.setAttribute('data-sr-apercu', d ? '1' : '0'); })();
    return () => { vivant = false; };
  }, [photo, reglage]);
  return <canvas ref={ref} width={360} height={480} className="sr-apercu" role="img" aria-label={tr('sr.apercu')}/>;
}

export default function FiligraneSerie({ M, compte, nomCompte, photo, ebay = false, ferme = '', onChange }) {
  const [ouvert, setOuvert] = React.useState(false);
  const general = marquerActifLu(M.load ? M.load(CLE_MARQUER, null) : null);
  const range = React.useMemo(() => fvDe(M.load ? M.load(FV_CLE, null) : null, compte), [M, compte, ouvert]);
  const [v, setV] = React.useState(range); const [dit, setDit] = React.useState('');
  React.useEffect(() => { setV(range); setDit(''); }, [range]);
  const ecrire = (r) => { setV(r); if (!compte) return; const t = fvPoser(M.load ? M.load(FV_CLE, null) : null, compte, r, Date.now()); if (!t || !M.save) { setDit(tr('sr.pasEcrit')); return; } M.save(FV_CLE, t); setDit(''); onChange && onChange(); };
  const montre = fvVisible({ ...v, actif: true });
  const resume = tr(general ? 'sr.resume.recoOui' : 'sr.resume.recoNon') + ' · ' + tr(fvVisible(v) ? 'sr.resume.visOui' : 'sr.resume.visNon');
  return (
    <section className={'ms-studio sr-fili' + (ouvert ? ' is-ouvert' : ' is-plie')} data-sr-fili={(general ? 'reco' : '') + '/' + (fvVisible(v) ? 'visible' : '')} aria-label={tr('sr.filigrane')}>
      <button type="button" className="ms-studio-tete ms-studio-bascule" aria-expanded={ouvert} onClick={() => setOuvert((x) => !x)} data-sr-fili-ouvrir="">
        <span className="ms-studio-pastille" aria-hidden="true"><Glyphe nom="shield" taille={16}/></span>
        <span><b>{tr('sr.filigrane')}</b><small>{resume}</small></span><Glyphe nom={ouvert ? 'chevronHaut' : 'chevronBas'} taille={14}/></button>
      {ouvert ? <div className="sr-fili-corps">
        <div className="sr-ligne"><span><b>{tr('sr.reco')}</b><small>{tr('sr.recoNote')}</small></span>
          <Interrupteur element="bouton" actif={general} libelle={tr('sr.reco')} onChange={() => { M.save(CLE_MARQUER, { actif: !general, at: Date.now() }); onChange && onChange(); setDit(''); setV((x) => ({ ...x })); }} attrs={{ 'data-sr-reco': general ? '1' : '0' }}/></div>
        <div className="sr-ligne"><span><b>{tr('sr.visible')}</b><small>{nomCompte ? tr('sr.visibleCompte', { c: nomCompte }) : ''}</small></span>
          <Interrupteur element="bouton" actif={v.actif} libelle={tr('sr.visible')} indisponible={!compte} onChange={() => ecrire({ ...v, actif: !v.actif })} attrs={{ 'data-sr-visible': v.actif ? '1' : '0' }}/></div>
        {v.actif ? <div className="sr-edit">
          <Apercu photo={photo} reglage={v}/>
          <div className="sr-edit-champs">
            <label className="sr-champ"><span>{tr('sr.texte')}</span><input type="text" maxLength={FV_TEXTE_MAX} value={v.texte} onChange={(e) => { const t = e.target.value; setV((x) => ({ ...x, texte: t })); }} onBlur={() => ecrire(v)} data-sr-texte=""/></label>
            {v.logo ? <p className="sr-note">{tr('sr.logoGarde')}</p> : null}
            <div className="sr-places" role="radiogroup" aria-label={tr('sr.place')}>{FV_POSITIONS.map((p) => <button key={p} type="button" role="radio" aria-checked={v.position === p} aria-label={tr('sr.place.' + p)} className={'is-' + p + (v.position === p ? ' is-choisi' : '')} onClick={() => ecrire({ ...v, position: p })} data-sr-place={p}><i aria-hidden="true"/></button>)}</div>
            <label className="sr-champ"><span>{tr('sr.taille')}</span><input type="range" min={FV_BORNES.taille[0]} max={FV_BORNES.taille[1]} value={v.taille} onChange={(e) => { const n = Number(e.target.value); setV((x) => ({ ...x, taille: n })); }} onPointerUp={() => ecrire(v)} onBlur={() => ecrire(v)} data-sr-taille=""/></label>
            <label className="sr-champ"><span>{tr('sr.opacite')}</span><input type="range" min={FV_BORNES.opacite[0]} max={FV_BORNES.opacite[1]} value={v.opacite} onChange={(e) => { const n = Number(e.target.value); setV((x) => ({ ...x, opacite: n })); }} onPointerUp={() => ecrire(v)} onBlur={() => ecrire(v)} data-sr-opacite=""/></label>
            <Segmente libelle={tr('sr.couleur')} valeur={v.couleur} onChange={(k) => ecrire({ ...v, couleur: k })} options={['blanc', 'noir'].map((k) => ({ cle: k, libelle: tr('sr.couleur.' + k), attrs: { 'data-sr-couleur': k } }))}/>
          </div></div> : null}
        {v.actif && !montre ? <p className="sr-note" role="status" data-sr-vide="">{tr('fg.refus.vide')}</p> : null}
        {ferme ? <p className="sr-note" role="status" data-sr-ferme="">{ferme}</p> : null}
        {dit ? <p className="sr-note" role="status">{dit}</p> : null}
        {ebay ? <p className="sr-note" data-sr-ebay="">{tr('sr.ebay')}</p> : null}
        <Pourquoi>{tr('sr.pourquoi')}</Pourquoi>
      </div> : null}
    </section>);
}
