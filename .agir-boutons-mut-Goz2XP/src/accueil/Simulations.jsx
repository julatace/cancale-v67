// ── « VRM S'OCCUPE DU RESTE » — QUATRE SIMULATIONS ANIMÉES (1er déc., accueil-public) ─────────────────────
// Julien : « des simulations explicatives vraiment incroyables », une par grande idée, déclenchées en arrivant dessus :
//   1. le bordereau : une vente arrive, le bordereau sort, le TAMPON du N° s'imprime dessus, il part dans « À envoyer » ;
//   2. le reliage : l'annonce, sa vente et son achat se relient par leurs identités (n° de transaction, photo), le N° se
//      pose, le bénéfice se calcule (vente − achat − frais) ;
//   3. la compta : les ventes tombent dans le mois de leur VERSEMENT, le total et l'URSSAF se calculent ;
//   4. le code de retrait : le colis arrive au point relais, le code et le QR apparaissent.
// Un morceau à part (src/Accueil.jsx le demande à l'approche) ; son style : ./simulations.css (chargé avec lui).
// Mouvement : transform et opacity seulement (60 i/s), des courbes sans à-coup, un seul rebond (le tampon) ;
// « Réduire les animations » ⇒ l'état final, immobile. Les chiffres qui défilent : requestAnimationFrame, 900 ms.
// ⚠️ DONNÉES INVENTÉES (dépôt et page publics) : aucun nom, aucune adresse, aucun n° réel ; le code-barres, le n° de
//    colis et le QR sont fabriqués et ne décodent rien (./simulationsTextes.js). Cohérentes avec « Voir en exemple ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { useMoinsDeMouvement } from '../accueil-media.js';
import { textesSimulations } from './simulationsTextes.js';
import './simulations.css';

// Un hasard FIXE (graine), pour un code-barres et un QR qui ont l'air vrais sans rien encoder.
const hasard = (graine) => { let x = graine; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
const BARRES = (() => { const r = hasard(7); return Array.from({ length: 46 }, (_, i) => ({ id: `b${i}`, w: 1 + Math.floor(r() * 4), noir: i % 2 === 0 })); })();
const QR = (() => {
  const r = hasard(42), n = 21, c = [];
  const repere = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  const plein = (x, y) => { for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) { const i = x - a, j = y - b; if (i >= 0 && i < 7 && j >= 0 && j < 7) return i === 0 || j === 0 || i === 6 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4); } return null; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) c.push(repere(x, y) ? plein(x, y) : r() > 0.52);
  return c.map((p, i) => ({ id: `q${i}`, p }));
})();

// Joue quand la scène est bien à l'écran ; rejoue à chaque retour ; « Réduire les animations » ⇒ l'état final.
function useJoue(moins) {
  const ref = React.useRef(null);
  const [etat, setEtat] = React.useState(moins ? 'fini' : '0');
  React.useEffect(() => {
    if (moins) { setEtat('fini'); return undefined; }
    let io = null;
    try {
      io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.intersectionRatio >= 0.45) setEtat('1');
        else if (!e.isIntersecting) setEtat('0');
      }), { threshold: [0, 0.45] });
      if (ref.current) io.observe(ref.current);
    } catch (_) { setEtat('fini'); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, [moins]);
  return [ref, etat];
}

// Un nombre qui défile jusqu'à sa valeur (après `retard` ms), écrit dans la langue de la page.
function Compteur({ valeur, etat, retard = 0, euros = true, langue }) {
  const [v, setV] = React.useState(etat === 'fini' ? valeur : 0);
  React.useEffect(() => {
    if (etat === 'fini') { setV(valeur); return undefined; }
    if (etat !== '1') { setV(0); return undefined; }
    let raf = 0, t0 = 0;
    const pas = (t) => { if (!t0) t0 = t; const p = Math.min(1, (t - t0) / 900); setV(valeur * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(pas); };
    const minuterie = setTimeout(() => { raf = requestAnimationFrame(pas); }, retard);
    return () => { clearTimeout(minuterie); cancelAnimationFrame(raf); };
  }, [etat, valeur, retard]);
  const txt = new Intl.NumberFormat(langue, euros ? { style: 'currency', currency: 'EUR' } : { maximumFractionDigits: 0 }).format(v);
  return <span className="av-sim-compteur">{txt}</span>;
}

const Bloc = ({ id, titre, texte, enfants, inverse, scene }) => (
  <article className={`av-sim-ligne${inverse ? ' av-sim-inverse' : ''}`} data-sim={id}>
    <div className="av-sim-texte"><h3>{titre}</h3><p>{texte}</p></div>
    {scene(enfants)}
  </article>
);

export default function Simulations() {
  const langue = useLangue();
  const moins = useMoinsDeMouvement();
  const t = textesSimulations(langue);
  const eur = (n) => new Intl.NumberFormat(langue, { style: 'currency', currency: 'EUR' }).format(n);
  const [r1, e1] = useJoue(moins), [r2, e2] = useJoue(moins), [r3, e3] = useJoue(moins), [r4, e4] = useJoue(moins);
  const scene = (ref, etat, classe) => (enfants) => (
    <div className={`av-sim ${classe}`} ref={ref} data-joue={etat} aria-hidden="true">
      {enfants}
      <span className="av-sim-exemple">{t.exemple}</span>
    </div>
  );

  return (
    <div className="av-simulations">
      {/* 1 · Le bordereau tamponné du N° */}
      <Bloc id="bordereau" titre={tr('accueil.moment.expedier.titre')} texte={tr('accueil.moment.expedier.texte')} scene={scene(r1, e1, 'av-sim-bord')} enfants={<>
        <div className="s1-notif"><span className="s1-point" /><b>{t.nouvelleVente}</b><span>{t.acheteur} · {eur(60)}</span></div>
        <div className="s1-fente" />
        <div className="s1-etiquette">
          <div className="s1-tete"><b>Mondial Relay</b><span>24R · {t.poids}</span></div>
          <div className="s1-zone"><small>{t.expediteur}</small><b>{t.vendeur}</b><span>{t.adresseVendeur}</span></div>
          <div className="s1-zone s1-dest"><small>{t.destinataire}</small><b>{t.acheteur}</b><span>{t.relaisDest}</span><span>{t.adresseRelais}</span></div>
          <div className="s1-code"><span className="s1-barres">{BARRES.map((b) => <i key={b.id} style={{ flexGrow: b.w, opacity: b.noir ? 1 : 0 }} />)}</span><span>{t.colis} XB 0000 4817 2209 FR</span></div>
          {/* Comme dans l'app (tamponnerBordereau, src/App.jsx) : jamais par-dessus l'étiquette — une zone blanche libre,
              sinon une BANDE blanche ajoutée dessous, où VRM écrit le N° et le titre, droit, dans un cadre. */}
          <div className="s1-bande"><div className="s1-tampon"><b>N° 10</b><small>{t.article}</small></div></div>
        </div>
        <div className="s1-pile"><span className="s1-pile-carte"><i className="s1-mini-tete" /><i /><i /><i className="s1-mini-code" /></span><span className="s1-pile-carte"><i className="s1-mini-tete" /><i /><i /><i className="s1-mini-code" /></span><b>{t.aEnvoyer} · <span className="s1-n"><span className="s1-avant">2</span><span className="s1-apres">3</span></span></b></div>
      </>} />

      {/* 2 · Le reliage par identité, puis le bénéfice */}
      <Bloc id="reliage" inverse titre={tr('accueil.b.benefice.titre')} texte={tr('accueil.b.benefice.texte')} scene={scene(r2, e2, 'av-sim-reli')} enfants={<>
        <div className="s2-rang">
          <div className="s2-carte s2-vente"><small>{t.vente}</small><b>{t.transaction}</b><span>{t.venduLe}</span></div>
          <div className="s2-fil s2-fil-1"><span>{t.memeTransaction}</span></div>
          <div className="s2-carte s2-annonce"><span className="s2-photo" /><small>{t.annonce}</small><b>{t.article}</b><span className="s2-plaque">N° 10</span></div>
          <div className="s2-fil s2-fil-2"><span>{t.memePhoto}</span></div>
          <div className="s2-carte s2-achat"><span className="s2-photo" /><small>{t.achat}</small><b>{t.achatNo}</b><span>{t.payeLe}</span></div>
        </div>
        <div className="s2-calcul">
          <span>{t.prixVente}</span><b><Compteur valeur={60} etat={e2} retard={2300} langue={langue} /></b>
          <span>{t.prixAchat}</span><b>− <Compteur valeur={35} etat={e2} retard={2450} langue={langue} /></b>
          <span>{t.frais}</span><b>− <Compteur valeur={2.5} etat={e2} retard={2600} langue={langue} /></b>
          <span className="s2-total">{t.benefice}</span><b className="s2-total s2-vert"><Compteur valeur={22.5} etat={e2} retard={2900} langue={langue} /></b>
        </div>
      </>} />

      {/* 3 · La compta datée au versement */}
      <Bloc id="compta" titre={tr('accueil.moment.compta.titre')} texte={tr('accueil.moment.compta.texte')} scene={scene(r3, e3, 'av-sim-compta')} enfants={<>
        <div className="s3-mois">
          {t.mois.map((m, i) => <div key={m} className={`s3-col${i === 1 ? ' s3-courant' : ''}`}><small>{m}</small></div>)}
        </div>
        <div className="s3-chips">
          <div className="s3-chip s3-c1"><b>{eur(45)}</b><span>{t.vendueVersee('29/10', '02/11')}</span></div>
          <div className="s3-chip s3-c2"><b>{eur(60)}</b><span>{t.vendueVersee('24/11', '26/11')}</span></div>
          <div className="s3-chip s3-c3"><b>{eur(167)}</b><span>{t.vendueVersee('12/11', '15/11')}</span></div>
        </div>
        <div className="s3-total">
          <span className="s3-etiquette">{t.dateVersement}</span>
          <div><small>{t.totalMois}</small><b><Compteur valeur={272} etat={e3} retard={2600} langue={langue} /></b></div>
          <div><small>{t.urssaf}</small><b><Compteur valeur={33.73} etat={e3} retard={2900} langue={langue} /></b></div>
        </div>
      </>} />

      {/* 4 · Le code de retrait */}
      <Bloc id="retrait" inverse titre={tr('accueil.moment.colis.titre')} texte={tr('accueil.moment.colis.texte')} scene={scene(r4, e4, 'av-sim-retrait')} enfants={<>
        <div className="s4-route"><span className="s4-trait" /><span className="s4-colis"><svg viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" /></svg></span>
          <span className="s4-pin"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" /></svg></span>
          <span className="s4-statut s4-enroute">{t.enRoute}</span><span className="s4-statut s4-arrive">{t.auPoint}</span></div>
        <div className="s4-carte">
          <div className="s4-relais"><b>{t.relais}</b><span>Mondial Relay · {t.relaisAdresse}</span></div>
          <div className="s4-code"><small>{t.code}</small><b>582 913</b><span>{t.garde}</span></div>
          <div className="s4-qr" title={t.qr}>{QR.map((q) => <i key={q.id} className={q.p ? 'p' : ''} />)}</div>
        </div>
      </>} />
    </div>
  );
}
