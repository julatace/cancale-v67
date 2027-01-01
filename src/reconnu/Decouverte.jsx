// ── DÉCOUVRIR LA MARQUE INVISIBLE (27 déc. 2026) ─────────────────────────────────────────────────────────────────────────
// Julien : « le filigrane, comment est-ce qu'on apprend aux gens à l'utiliser, comment ils vont le découvrir ? »
//   · `InviteFiligrane` : UNE rangée, au bon moment et une seule fois — quand il prépare des photos (`prepa`), ou quand VRM n'a pas
//     su relier (`nonRelie`, le scanner). Vue une fois ⇒ plus jamais à cet endroit ; ouverte ⇒ plus jamais nulle part.
//   · `Decouverte` : la feuille — trois étapes (≤ 8 mots), un avant / après FAIT DEVANT LUI par la vraie règle
//     (src/enAttente/filigraneCle.js), « Essayer sur une photo » (la marque posée puis RELUE sur le JPEG), « Activer » ; ce qu'elle
//     ne fait pas est écrit. L'essai emploie une clé tirée pour l'essai : rien n'est rangé, rien ne part de l'appareil.
//   · Toujours retrouvable : Paramètres → Mise en ligne → « Marquer mes photos ». L'offre qui l'ouvre (filigraneOffre.js) reste la porte.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { filigraneIci } from '../abonnement/filigraneOffre.js';
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import { poserMarque, lireMarque } from '../enAttente/filigraneCle.js';
import { CLE_MARQUER, marquerActifLu } from '../studioMarque.js';
import './decouverte.css';

export const CLE_DECOUVERTE = 'vrm_filigrane_decouverte';   // { ouverte, prepa, nonRelie } — les dates (tous ses appareils)
const COTE_ESSAI = 900, GAIN = 14;
// (1er janv. 2027) `save` écrit en DIFFÉRÉ et `load` relit le stockage : deux dates notées de près (la feuille ouverte, puis l'invitation
// « vue » 1,5 s après l'écran) — la 2e repartait de l'ancienne valeur et EFFAÇAIT « ouverte », l'invitation revenait ailleurs. Ce qui
// attend d'être écrit est gardé ici, et rendu dès que l'écriture est faite (ou refusée : jamais gardé d'un compte VRM à l'autre).
let attente = null;
const lu = (M) => { let x = null; try { x = M.load(CLE_DECOUVERTE, null); } catch (_) {} return { ...(x && typeof x === 'object' ? x : {}), ...(attente || {}) }; };
const noter = (M, k) => { try { const x = lu(M); if (x[k]) return; attente = { ...(attente || {}), [k]: new Date().toISOString() }; M.save(CLE_DECOUVERTE, { ...x, ...attente }, () => { attente = null; }); } catch (_) {} };

// L'exemple : un vêtement dessiné ici (aucune photo de personne, aucun fichier à charger).
function dessinExemple() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 640; const g = c.getContext('2d');
  const f = g.createLinearGradient(0, 0, 0, 640); f.addColorStop(0, '#D9D4CB'); f.addColorStop(1, '#B9B2A6'); g.fillStyle = f; g.fillRect(0, 0, 640, 640);
  g.fillStyle = 'rgb(0 0 0 / .16)'; g.beginPath(); g.ellipse(320, 560, 190, 22, 0, 0, 7); g.fill();
  const t = g.createLinearGradient(180, 100, 460, 560); t.addColorStop(0, '#4B6A78'); t.addColorStop(1, '#2F4753'); g.fillStyle = t;
  g.beginPath(); g.moveTo(240, 120); g.quadraticCurveTo(320, 175, 400, 120); g.lineTo(530, 190); g.lineTo(480, 295); g.lineTo(438, 275); g.lineTo(445, 550); g.lineTo(195, 550); g.lineTo(202, 275); g.lineTo(160, 295); g.lineTo(110, 190); g.closePath(); g.fill();
  g.strokeStyle = 'rgb(255 255 255 / .22)'; g.lineWidth = 5; g.beginPath(); g.moveTo(240, 120); g.quadraticCurveTo(320, 195, 400, 120); g.stroke();
  g.fillStyle = 'rgb(255 255 255 / .85)'; g.fillRect(286, 300, 68, 68); g.strokeStyle = 'rgb(0 0 0 / .1)'; g.lineWidth = 3;
  for (const x of [250, 330, 400]) { g.beginPath(); g.moveTo(x, 390); g.quadraticCurveTo(x + 12, 460, x - 6, 540); g.stroke(); }
  // Le grain d'une vraie photo (capteur et tissu) : sur un aplat parfait, aucune photo n'est, la marque se devinerait. Suite FIXE.
  const G = document.createElement('canvas'); G.width = G.height = COTE_ESSAI; const h = G.getContext('2d', { willReadFrequently: true }); h.drawImage(c, 0, 0, COTE_ESSAI, COTE_ESSAI);
  const d = h.getImageData(0, 0, COTE_ESSAI, COTE_ESSAI), v = d.data; let n = 20261227; const alea = () => { n = (Math.imul(n, 1664525) + 1013904223) | 0; return (n >>> 0) / 4294967296 - 0.5; };
  for (let i = 0; i < v.length; i += 4) { const x = (i / 4) % COTE_ESSAI, y = Math.floor(i / 4 / COTE_ESSAI), tissu = v[i] < 120 ? 5 * Math.sin(x * 1.9) * Math.sin(y * 1.7) : 0, b = (alea() + alea()) * 17 + tissu + 5 * Math.sin(x / 47 + y / 61) + 4 * Math.sin(x / 19 - y / 23); for (let k = 0; k < 3; k++) v[i + k] = v[i + k] + b + alea() * 5; }
  h.putImageData(d, 0, 0);
  return G;
}
async function canvasDe(fichier) {
  const im = await createImageBitmap(fichier); const k = Math.min(1, COTE_ESSAI / Math.max(im.width, im.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); try { im.close(); } catch (_) {}
  return c;
}
const imageDe = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
// L'ESSAI : poser, enregistrer en JPEG (le fichier qui partirait), RELIRE ce JPEG. { avant, apres, grossie, lue }.
export async function essayerMarque(c) {
  const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h);
  const cle = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, '0')).join('');
  const id = 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 1000000);
  await new Promise((r) => setTimeout(r, 30));   // l'écran d'attente se dessine avant le calcul
  const m = poserMarque(d, { cle, id });
  const avant = c.toDataURL('image/jpeg', 0.9);
  if (!m) return { avant, apres: '', grossie: '', lue: false };
  g.putImageData(new ImageData(m.data, w, h), 0, 0); const apres = c.toDataURL('image/jpeg', 0.9);
  const dif = new Uint8ClampedArray(d.data.length);
  for (let i = 0; i < dif.length; i += 4) { let e = 0; for (let k = 0; k < 3; k++) e += m.data[i + k] - d.data[i + k]; dif[i] = dif[i + 1] = dif[i + 2] = 128 + (e / 3) * GAIN; dif[i + 3] = 255; }   // en gris : la marque, pas des couleurs
  g.putImageData(new ImageData(dif, w, h), 0, 0); const grossie = c.toDataURL('image/jpeg', 0.8);
  g.drawImage(await imageDe(apres), 0, 0);
  const r = lireMarque(g.getImageData(0, 0, w, h), { cle });
  return { avant, apres, grossie, lue: !!(r && r.identite && Number(r.identite.id) === id) };
}

export function Decouverte({ M, ouverte = true, onFermer }) {
  const ref = React.useRef(null);
  const [actif, setActif] = React.useState(() => marquerActifLu(M.load(CLE_MARQUER, null)));
  const [e, setE] = React.useState({ etat: 'encours', de: 'exemple' });
  const offre = filigraneIci();
  const vivant = React.useRef(true);
  const lancer = React.useCallback(async (de, faire) => {
    setE((x) => ({ ...x, etat: 'encours', de }));
    let r = null; try { r = await essayerMarque(await faire()); } catch (_) { r = null; }
    if (vivant.current) setE(r ? { etat: r.lue ? 'lue' : 'pasLue', de, ...r } : { etat: 'illisible', de });
  }, []);
  React.useEffect(() => { vivant.current = true; if (ouverte) { noter(M, 'ouverte'); lancer('exemple', async () => dessinExemple()); } return () => { vivant.current = false; }; }, [ouverte]);   // eslint-disable-line react-hooks/exhaustive-deps
  const activer = () => {
    if (!actif) { M.save(CLE_MARQUER, { actif: true, at: new Date().toISOString() }); if (M.emettreClesRelues) M.emettreClesRelues([CLE_MARQUER]); setActif(true); }
    onFermer();
  };
  const vue = (cle, nom, src) => <figure key={cle} className="dcv-vue" data-dcv-vue={cle}>{src ? <img src={src} alt="" draggable="false"/> : <span className="dcv-vide"/>}<figcaption>{nom}</figcaption></figure>;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('fild.titre')} detente="pleine" attrs={{ 'data-dcv': '', 'data-dcv-etat': e.etat, 'data-dcv-de': e.de }}
      pied={<div className="dcv-pied">
        <Bouton variante="teinte" large icone={<Glyphe nom="image" taille={18}/>} chargement={e.etat === 'encours' && e.de === 'photo'} onClick={() => { const i = ref.current; if (i) { i.value = ''; i.click(); } }} attrs={{ 'data-dcv-essayer': '' }}>{tr('fild.essayer')}</Bouton>
        {offre.ok ? <Bouton variante="plein" large onClick={activer} attrs={{ 'data-dcv-activer': actif ? 'deja' : 'eteint' }}>{tr(actif ? 'fild.active' : 'fild.activer')}</Bouton> : null}
      </div>}>
      <input ref={ref} type="file" accept="image/*" hidden aria-label={tr('fild.essayer')} data-dcv-fichier="" onChange={(ev) => { const f = ev.target.files && ev.target.files[0]; if (f) lancer('photo', () => canvasDe(f)); }}/>
      <ol className="dcv-etapes">{['fild.e1', 'fild.e2', 'fild.e3'].map((c, i) => <li key={c} data-dcv-etape={i + 1}><span className="dcv-n" aria-hidden="true">{i + 1}</span><span>{tr(c)}</span></li>)}</ol>
      <section className="dcv-essai" aria-live="polite">
        <h3>{tr(e.de === 'photo' ? 'fild.taPhoto' : 'fild.exemple')}</h3>
        <div className="dcv-vues">{vue('avant', tr('fild.avant'), e.avant)}{vue('apres', tr('fild.apres'), e.apres)}{vue('grossie', tr('fild.grossie'), e.grossie)}</div>
        <p className="dcv-dit" role="status" data-dcv-dit={e.etat}>{tr(e.etat === 'lue' ? 'fild.lue' : e.etat === 'pasLue' ? 'fild.pasLue' : e.etat === 'illisible' ? 'fild.illisible' : 'fild.enCours')}</p>
      </section>
      {!offre.ok ? <LigneFiligraneOffre raison={offre.raison}/> : null}
      <section className="dcv-limites" data-dcv-limites=""><h3>{tr('fild.limites')}</h3><ul>{['fild.l1', 'fild.l2', 'fild.l3', 'fild.l4', 'fild.l5', 'fild.l6'].map((c) => <li key={c}>{tr(c)}</li>)}</ul></section>
    </Feuille>
  );
}

// UNE rangée, une seule fois par moment. L'offre qui ne l'ouvre pas ⇒ rien (l'écran dit déjà l'offre).
export function InviteFiligrane({ M, moment = 'prepa' }) {
  const [montre] = React.useState(() => { if (!M || !filigraneIci().ok) return false; const x = lu(M); return !x.ouverte && !x[moment]; });
  const [ferme, setFerme] = React.useState(false);
  const [ouverte, setOuverte] = React.useState(false);
  React.useEffect(() => { if (!montre) return undefined; const t = setTimeout(() => noter(M, moment), 1500); return () => clearTimeout(t); }, [montre]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!montre) return null;
  return (<>
    {!ferme ? <aside className="dcv-invite" data-dcv-invite={moment}>
      <span className="dcv-invite-t"><b>{tr(moment === 'nonRelie' ? 'fild.nonRelie' : 'fild.invite')}</b><span>{tr('fild.inviteSous')}</span></span>
      <span className="dcv-invite-g">
        <button type="button" className="sb-lien" onClick={() => { noter(M, moment); setFerme(true); }} data-dcv-plus-tard="">{tr('fild.plusTard')}</button>
        <button type="button" className="sb-touche" onClick={() => setOuverte(true)} data-dcv-voir="">{tr('fild.voir')}</button>
      </span>
    </aside> : null}
    {ouverte ? <Decouverte M={M} onFermer={() => { setOuverte(false); setFerme(true); }}/> : null}
  </>);
}

// Paramètres → Mise en ligne : l'interrupteur (le même réglage que l'écran des photos) et l'explication, toujours là.
export function ReglageMarquer() {
  const [M, setM] = React.useState(null);
  const [, relu] = React.useState(0);
  const [ouverte, setOuverte] = React.useState(false);
  React.useEffect(() => { let v = true; import('../App.jsx').then((m) => { if (v) setM(m); }).catch(() => {}); return () => { v = false; }; }, []);
  const offre = filigraneIci(), actif = !!M && offre.ok && marquerActifLu(M.load(CLE_MARQUER, null));
  const poser = (v) => { M.save(CLE_MARQUER, { actif: !!v, at: new Date().toISOString() }); if (M.emettreClesRelues) M.emettreClesRelues([CLE_MARQUER]); relu((n) => n + 1); };
  return (<>
    <Groupe titre={tr('fild.titre')} attrs={{ 'data-pubr-marquer-groupe': offre.ok ? 'ok' : offre.raison }}>
      {offre.ok ? <Rangee titre={tr('fild.reglage')} sousTitre={tr('fild.inviteSous')} interrupteur={{ actif, onChange: poser, libelle: tr('fild.reglage'), attrs: { 'data-pubr-marquer': actif ? '1' : '0' } }}/> : null}
      <Rangee titre={tr('fild.comment')} fin="chevron" onClick={() => M && setOuverte(true)} attrs={{ 'data-pubr-marquer-comment': '' }}/>
    </Groupe>
    {ouverte && M ? <Decouverte M={M} onFermer={() => { setOuverte(false); relu((n) => n + 1); }}/> : null}
  </>);
}
