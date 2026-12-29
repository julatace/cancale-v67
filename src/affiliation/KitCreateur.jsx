// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE KIT DU CRÉATEUR (24 déc. 2026, Julien : « que mon pote puisse comprendre absolument tout »)
// Sur SA page privée (`/pa/<jeton>`, src/VuePartenaire.jsx) : son lien en QR code (dessiné ICI, src/qr/QrLien.jsx, aucun
// service externe), le QR en PNG à télécharger, et trois textes prêts à coller (story, publication, message à un ami),
// chacun avec son lien, son code et la mention « Collaboration commerciale » (loi du 9 juin 2023). Le lien et le code
// viennent du serveur (`vuePartenaire`) ; rien n'est inventé, rien n'est envoyé d'ici.
// Et LA VISITE de sa page : 5 étapes, une seule fois sur ce navigateur (`vrm_pp_visite`), refermable (Passer, Échap,
// toucher dehors), la bulle de VRM (src/VisiteBulles.jsx, `pageLongue`). « Revoir la visite » la relance.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { QrLien, pngQr } from '../qr/QrLien.jsx';
import VisiteBulles from '../VisiteBulles.jsx';
import '../styles-visite.css';
import './affiliation.css';

export const TEXTES_KIT = Object.freeze(['story', 'post', 'message']);

// Le texte prêt à coller, son lien et son code posés (jamais vide : sans lien, aucun texte n'est proposé).
export const texteKit = (sorte, lien, code) => tr('affl.kit.texte.' + sorte, { lien, code });

export function KitCreateur({ lien, code }) {
  const [copie, setCopie] = React.useState('');
  const [etat, setEtat] = React.useState('');
  if (!lien || !code) return null;
  const copier = async (quoi, texte) => {
    try { await navigator.clipboard.writeText(texte); setCopie(quoi); setTimeout(() => setCopie(''), 1800); } catch (_) { setEtat('copie'); }
  };
  const telecharger = async () => {
    const b = await pngQr(lien, 1024);
    if (!b) { setEtat('png'); return; }
    const url = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = url; a.download = `VRM-QR-${code}.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setEtat('');
  };
  return (
    <section className="vrm-pp-carte vrm-kit" data-kit-createur="" aria-labelledby="vrm-kit-titre">
      <h2 className="vrm-pp-h2" id="vrm-kit-titre">{tr('affl.kit.titre')}</h2>
      <p className="vrm-pp-note">{tr('affl.kit.sous')}</p>
      <div className="vrm-kit-qr" data-visite-createur="kit">
        <QrLien texte={lien} taille={168} className="vrm-kit-qr-image" label={tr('affl.kit.qr.label', { lien })} attrs={{ 'data-kit-qr': lien }}/>
        <div className="vrm-kit-qr-gestes">
          <p className="vrm-pp-note">{tr('affl.kit.qr.phrase')}</p>
          <button type="button" className="sb-touche" onClick={telecharger} data-kit-qr-telecharger="">{tr('affl.kit.qr.telecharger')}</button>
        </div>
      </div>
      <h3 className="vrm-kit-h3">{tr('affl.kit.textes')}</h3>
      <ul className="vrm-kit-textes">
        {TEXTES_KIT.map((s) => {
          const t = texteKit(s, lien, code);
          return (
            <li key={s} className="vrm-kit-texte" data-kit-texte={s}>
              <div className="vrm-kit-texte-tete">
                <b>{tr('affl.kit.sorte.' + s)}</b>
                <button type="button" className="sb-touche" onClick={() => copier(s, t)} aria-pressed={copie === s} data-kit-copier={s}>{copie === s ? tr('affl.kit.copie') : tr('affl.kit.copier')}</button>
              </div>
              <p className="vrm-kit-texte-corps" data-kit-texte-corps="">{t}</p>
            </li>
          );
        })}
      </ul>
      {etat ? <p className="vrm-affl-refus" role="alert" data-kit-refus={etat}>{tr(etat === 'png' ? 'affl.kit.refus.png' : 'affl.kit.refus.copie')}</p> : null}
    </section>
  );
}

// ── LA VISITE DE SA PAGE ─────────────────────────────────────────────────────────────────────────────────────────────
export const CLE_VISITE_CREATEUR = 'vrm_pp_visite';
export const ETAPES_VISITE_CREATEUR = Object.freeze([
  { cle: 'lien', cible: '[data-visite-createur="lien"]' },
  { cle: 'kit', cible: '[data-visite-createur="kit"]' },
  { cle: 'chiffres', cible: '[data-suivi-carte] .vrm-ps-grille' },
  { cle: 'argent', cible: '[data-suivi-carte] [data-argent]' },
  { cle: 'iban', cible: '[data-affl-iban] .vrm-affl-titre' },
]);
const visiteVue = () => { try { return !!localStorage.getItem(CLE_VISITE_CREATEUR); } catch (_) { return true; } };   // stockage fermé ⇒ jamais imposée
const noterVue = () => { try { localStorage.setItem(CLE_VISITE_CREATEUR, new Date().toISOString()); } catch (_) {} };

export function VisiteCreateur({ pret }) {
  const [ouverte, setOuverte] = React.useState(false);
  React.useEffect(() => {
    if (!pret || visiteVue()) return undefined;
    const t = setTimeout(() => setOuverte(true), 600);   // la page a fini de se poser
    return () => clearTimeout(t);
  }, [pret]);
  const etapes = React.useMemo(() => ETAPES_VISITE_CREATEUR.map((e) => ({ ...e, titre: tr(`affl.visite.${e.cle}.t`), texte: tr(`affl.visite.${e.cle}.p`) })), []);
  const fin = React.useCallback((raison) => { if (raison !== 'rien') noterVue(); setOuverte(false); }, []);
  return (<>
    {ouverte ? <VisiteBulles etapes={etapes} ecran="createur" pageLongue onTerminer={fin}/> : null}
    <p className="vrm-pp-note"><button type="button" className="sb-lien" onClick={() => setOuverte(true)} data-visite-createur-revoir="">{tr('affl.visite.revoir')}</button></p>
  </>);
}
