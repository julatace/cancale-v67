// ── « AVANT / AVEC VRM » (1er déc., accueil-public, passe conversion) ─────────────────────────────
// À gauche le bazar, DESSINÉ (aucun vrai document : un tableur, des notes, des captures, « Mauvais article envoyé »),
// à droite Aujourd'hui (la capture de la page, mode exemple, au registre). Un morceau à part : sous la ligne de
// flottaison, il ne pèse rien dans le fichier d'entrée de la page.
import React from 'react';
import { tr } from '../i18n/index.js';

export default function AccueilAvant({ Capture }) {
  return (
        <section className="av-avant" data-section="avant">
          <div className="av-in">
            <div className="av-tete av-tete-centre" data-reveil="">
              <h2 className="av-h2">{tr('accueil.avant.titre')}</h2>
            </div>
            <div className="av-avant-grille">
              <figure className="av-avant-cote av-avant-chaos" data-reveil="">
                <figcaption className="av-avant-etiquette">{tr('accueil.avant.avant')}</figcaption>
                <span className="av-chaos" aria-hidden="true">
                  <span className="av-chaos-tableur"><b>{tr('accueil.avant.tableur')}</b><i>{tr('accueil.avant.formule')}</i><i>???</i><i>16,50</i><i>—</i><i>12</i><i>?</i></span>
                  <span className="av-chaos-note av-chaos-note-1">{tr('accueil.avant.note1')}</span>
                  <span className="av-chaos-note av-chaos-note-2">{tr('accueil.avant.note2')}</span>
                  <span className="av-chaos-capture av-chaos-capture-1">{tr('accueil.avant.capture')} 14.32</span>
                  <span className="av-chaos-capture av-chaos-capture-2">{tr('accueil.avant.capture')} 14.33</span>
                  <span className="av-chaos-erreur">{tr('accueil.avant.erreur')}</span>
                </span>
              </figure>
              <figure className="av-avant-cote av-avant-avec" data-reveil="">
                <figcaption className="av-avant-etiquette">{tr('accueil.avant.avec')}</figcaption>
                <span className="av-tel av-tel-avant"><Capture nom="journee" alt={tr('accueil.capture.iphone')} /></span>
              </figure>
            </div>
          </div>
        </section>
  );
}
