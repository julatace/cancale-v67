// vrm.center/createurs (23 déc. 2026) — textes en 5 langues, simulateur, candidature. Aucune donnée gardée ici.
// ⚠️ Les chiffres sont relus par scripts/audit-affiliation.cjs contre api/_lib/affiliation-reglages.js :
// changer un réglage sans changer cette page ⇒ rouge.
(function () {
  'use strict';
  var REGLES = { pourcent: 20, seuilEuros: 50, delaiJours: 30, attributionJours: 60, palier1: { actifs: 50, pourcent: 25 }, palier2: { actifs: 200, pourcent: 30 }, offreComplete: 24.99, reglement: '2026-12-23' };
  var OFFRES = [{ cle: 'p1', prix: 9.99 }, { cle: 'p2', prix: 19.99 }, { cle: 'p3', prix: 24.99 }];
  var T = {
    fr: { titre: 'Tu parles de revente. <em>Gagne 20 %</em> de chaque abonné que tu amènes.', sous: 'Un lien à ton nom. 20 % de chaque paiement, tant que ton abonné reste. Versé en argent dès 50 €.', cta: 'Je candidate',
      simClients: 'Abonnés amenés', simDetail: 'par mois, estimation', simNote: 'Estimation sur les prix affichés, hors taxes, après remises. Rien n’est garanti.', p1: '9,99 €', p2: '19,99 €', p3: '24,99 €',
      commentTitre: 'Comment ça marche', etape1: 'Tu candidates. Julien regarde ta chaîne et te répond par e-mail, dans ta langue.', etape2: 'Tu reçois ton lien et choisis ton code (ex. COCO). Un lien par réseau si tu veux comparer.', etape3: 'Chaque paiement de tes abonnés te rapporte 20 %. Virement le mois où tu dépasses 50 €.',
      reglesTitre: 'Les règles, sans petites lignes', regles: ['20 % de chaque paiement, hors taxes et après remises, à vie tant que l’abonné paie.', '25 % dès 50 clients actifs, 30 % dès 200.', 'Commission acquise 30 jours après le paiement ; un remboursement ou un litige l’annule.', 'Versée en argent par virement, une fois par mois, dès 50 € ; en dessous, elle attend le mois suivant.', 'Accès gratuit à l’offre complète (valeur 24,99 €/mois) dès que tu amènes ton premier client dans le mois qui suit ton acceptation. Sinon, il s’arrête à la fin de ce mois ; ton lien et tes commissions continuent.', 'Le premier lien suivi compte, pendant 60 jours. S’inscrire avec son propre lien ne compte pas.', 'Ton abonné a −10 % le premier mois (ou mieux, s’il fait partie des premiers inscrits).'],
      formTitre: 'Candidater', fNom: 'Ton nom ou pseudo', fEmail: 'E-mail', fReseaux: 'Tes réseaux (liens)', fAudience: 'Ton audience', fReglement: 'J’ai lu les règles du programme.', fEnvoyer: 'Envoyer ma candidature', fRgpd: 'Tes nom, e-mail, réseaux et audience servent seulement à répondre à ta candidature (ta demande). Une candidature sans suite ou refusée est effacée au bout de 12 mois. Droits et contact :', fRgpdLien: 'Confidentialité',
      envoi: 'Envoi…', ok: 'Reçu. Tu auras une réponse par e-mail.', deja: 'Une candidature a déjà été envoyée aujourd’hui avec cette adresse.', erreur: 'Pas abouti. Vérifie les champs et réessaie.', manque: 'Remplis ton nom, ton e-mail, tes réseaux et coche les règles.', bientot: 'Les candidatures ouvrent très bientôt.',
      pied: 'Programme réservé aux personnes majeures. Tes gains sont des revenus à déclarer. Mentionne le partenariat dans tes contenus.', lienRegles: 'Règlement complet', lienVrm: 'Découvrir VRM', parMois: 'par mois', doc: 'Devenir créateur VRM' },
    en: { titre: 'You talk reselling. <em>Earn 20%</em> of every subscriber you bring.', sous: 'A link with your name. 20% of every payment, as long as your subscriber stays. Paid in money from €50.', cta: 'Apply',
      simClients: 'Subscribers brought', simDetail: 'per month, estimate', simNote: 'Estimate based on listed prices, excluding tax, after discounts. Nothing is guaranteed.', p1: '€9.99', p2: '€19.99', p3: '€24.99',
      commentTitre: 'How it works', etape1: 'You apply. Julien looks at your channel and replies by email, in your language.', etape2: 'You get your link and choose your code (e.g. COCO). One link per network if you want to compare.', etape3: 'Every payment from your subscribers earns you 20%. Transfer in the month you pass €50.',
      reglesTitre: 'The rules, no small print', regles: ['20% of every payment, excluding tax and after discounts, for life as long as the subscriber pays.', '25% from 50 active clients, 30% from 200.', 'Commission earned 30 days after payment; a refund or dispute cancels it.', 'Paid in money by bank transfer, once a month, from €50; below that it waits for the next month.', 'Free access to the full plan (worth €24.99/month) as soon as you bring your first client within the month after acceptance. Otherwise it stops at the end of that month; your link and commissions continue.', 'The first link followed counts, for 60 days. Signing up with your own link doesn’t count.', 'Your subscriber gets −10% the first month (or better, if among the first sign-ups).'],
      formTitre: 'Apply', fNom: 'Your name or username', fEmail: 'Email', fReseaux: 'Your networks (links)', fAudience: 'Your audience', fReglement: 'I have read the programme rules.', fEnvoyer: 'Send my application', fRgpd: 'Your name, email, networks and audience are only used to answer your application (your request). An application left unanswered or declined is deleted after 12 months. Rights and contact:', fRgpdLien: 'Privacy',
      envoi: 'Sending…', ok: 'Received. You’ll get an answer by email.', deja: 'An application was already sent today with this address.', erreur: 'Didn’t go through. Check the fields and try again.', manque: 'Fill in your name, email, networks and tick the rules.', bientot: 'Applications open very soon.',
      pied: 'Adults only. Your earnings are income to declare. Disclose the partnership in your content.', lienRegles: 'Full rules', lienVrm: 'Discover VRM', parMois: 'per month', doc: 'Become a VRM creator' },
    es: { titre: 'Hablas de reventa. <em>Gana el 20 %</em> de cada suscriptor que traigas.', sous: 'Un enlace con tu nombre. 20 % de cada pago, mientras tu suscriptor siga. Pagado en dinero desde 50 €.', cta: 'Quiero participar',
      simClients: 'Suscriptores traídos', simDetail: 'al mes, estimación', simNote: 'Estimación con los precios publicados, sin impuestos, tras descuentos. Nada está garantizado.', p1: '9,99 €', p2: '19,99 €', p3: '24,99 €',
      commentTitre: 'Cómo funciona', etape1: 'Envías tu solicitud. Julien mira tu canal y te responde por e-mail, en tu idioma.', etape2: 'Recibes tu enlace y eliges tu código (p. ej. COCO). Un enlace por red si quieres comparar.', etape3: 'Cada pago de tus suscriptores te da un 20 %. Transferencia el mes en que superas 50 €.',
      reglesTitre: 'Las reglas, sin letra pequeña', regles: ['20 % de cada pago, sin impuestos y tras descuentos, de por vida mientras el suscriptor pague.', '25 % desde 50 clientes activos, 30 % desde 200.', 'Comisión adquirida 30 días después del pago; un reembolso o disputa la anula.', 'Pagada en dinero por transferencia, una vez al mes, desde 50 €; por debajo espera al mes siguiente.', 'Acceso gratuito a la oferta completa (valor 24,99 €/mes) en cuanto traigas tu primer cliente en el mes siguiente a tu aceptación. Si no, se detiene al final de ese mes; tu enlace y comisiones siguen.', 'Cuenta el primer enlace seguido, durante 60 días. Registrarse con tu propio enlace no cuenta.', 'Tu suscriptor tiene −10 % el primer mes (o más, si está entre los primeros).'],
      formTitre: 'Solicitar', fNom: 'Tu nombre o usuario', fEmail: 'E-mail', fReseaux: 'Tus redes (enlaces)', fAudience: 'Tu audiencia', fReglement: 'He leído las reglas del programa.', fEnvoyer: 'Enviar mi solicitud', fRgpd: 'Tu nombre, e-mail, redes y audiencia solo sirven para responder a tu solicitud (tu petición). Una solicitud sin respuesta o rechazada se borra a los 12 meses. Derechos y contacto:', fRgpdLien: 'Privacidad',
      envoi: 'Enviando…', ok: 'Recibido. Tendrás respuesta por e-mail.', deja: 'Ya se envió una solicitud hoy con esta dirección.', erreur: 'No se completó. Revisa los campos y reinténtalo.', manque: 'Rellena nombre, e-mail, redes y marca las reglas.', bientot: 'Las solicitudes abren muy pronto.',
      pied: 'Solo para mayores de edad. Tus ganancias son ingresos a declarar. Indica la colaboración en tus contenidos.', lienRegles: 'Reglamento completo', lienVrm: 'Descubrir VRM', parMois: 'al mes', doc: 'Hazte creador VRM' },
    it: { titre: 'Parli di rivendita. <em>Guadagna il 20%</em> di ogni abbonato che porti.', sous: 'Un link a tuo nome. 20% di ogni pagamento, finché il tuo abbonato resta. Pagato in denaro da 50 €.', cta: 'Candidati',
      simClients: 'Abbonati portati', simDetail: 'al mese, stima', simNote: 'Stima sui prezzi indicati, IVA esclusa, dopo sconti. Niente è garantito.', p1: '9,99 €', p2: '19,99 €', p3: '24,99 €',
      commentTitre: 'Come funziona', etape1: 'Ti candidi. Julien guarda il tuo canale e ti risponde via e-mail, nella tua lingua.', etape2: 'Ricevi il tuo link e scegli il codice (es. COCO). Un link per rete se vuoi confrontare.', etape3: 'Ogni pagamento dei tuoi abbonati ti frutta il 20%. Bonifico nel mese in cui superi 50 €.',
      reglesTitre: 'Le regole, senza clausole nascoste', regles: ['20% di ogni pagamento, IVA esclusa e dopo sconti, a vita finché l’abbonato paga.', '25% da 50 clienti attivi, 30% da 200.', 'Commissione maturata 30 giorni dopo il pagamento; un rimborso o una contestazione la annulla.', 'Pagata in denaro con bonifico, una volta al mese, da 50 €; sotto, attende il mese dopo.', 'Accesso gratuito all’offerta completa (valore 24,99 €/mese) appena porti il primo cliente nel mese dopo l’accettazione. Altrimenti si ferma a fine mese; link e commissioni continuano.', 'Conta il primo link seguito, per 60 giorni. Iscriversi col proprio link non conta.', 'Il tuo abbonato ha −10% il primo mese (o meglio, se tra i primi iscritti).'],
      formTitre: 'Candidati', fNom: 'Il tuo nome o nickname', fEmail: 'E-mail', fReseaux: 'Le tue reti (link)', fAudience: 'Il tuo pubblico', fReglement: 'Ho letto le regole del programma.', fEnvoyer: 'Invia la candidatura', fRgpd: 'Nome, e-mail, reti e pubblico servono solo a rispondere alla tua candidatura (la tua richiesta). Una candidatura senza seguito o rifiutata viene cancellata dopo 12 mesi. Diritti e contatto:', fRgpdLien: 'Privacy',
      envoi: 'Invio…', ok: 'Ricevuto. Avrai una risposta via e-mail.', deja: 'Oggi è già stata inviata una candidatura con questo indirizzo.', erreur: 'Non riuscito. Controlla i campi e riprova.', manque: 'Compila nome, e-mail, reti e spunta le regole.', bientot: 'Le candidature aprono a breve.',
      pied: 'Riservato ai maggiorenni. I guadagni sono redditi da dichiarare. Indica la collaborazione nei tuoi contenuti.', lienRegles: 'Regolamento completo', lienVrm: 'Scopri VRM', parMois: 'al mese', doc: 'Diventa creator VRM' },
    de: { titre: 'Du sprichst über Reselling. <em>Verdiene 20 %</em> an jedem Abonnenten, den du bringst.', sous: 'Ein Link mit deinem Namen. 20 % jeder Zahlung, solange dein Abonnent bleibt. Ausgezahlt in Geld ab 50 €.', cta: 'Bewerben',
      simClients: 'Gebrachte Abonnenten', simDetail: 'pro Monat, Schätzung', simNote: 'Schätzung auf Basis der Listenpreise, netto, nach Rabatten. Nichts ist garantiert.', p1: '9,99 €', p2: '19,99 €', p3: '24,99 €',
      commentTitre: 'So funktioniert’s', etape1: 'Du bewirbst dich. Julien schaut sich deinen Kanal an und antwortet per E-Mail in deiner Sprache.', etape2: 'Du bekommst deinen Link und wählst deinen Code (z. B. COCO). Ein Link pro Netzwerk zum Vergleichen.', etape3: 'Jede Zahlung deiner Abonnenten bringt dir 20 %. Überweisung im Monat, in dem du 50 € überschreitest.',
      reglesTitre: 'Die Regeln, ohne Kleingedrucktes', regles: ['20 % jeder Zahlung, netto und nach Rabatten, lebenslang, solange der Abonnent zahlt.', '25 % ab 50 aktiven Kunden, 30 % ab 200.', 'Provision verdient 30 Tage nach der Zahlung; Erstattung oder Streitfall storniert sie.', 'Ausgezahlt in Geld per Überweisung, einmal im Monat, ab 50 €; darunter wartet sie auf den nächsten Monat.', 'Kostenloser Zugang zum vollen Angebot (Wert 24,99 €/Monat), sobald du im Monat nach der Annahme deinen ersten Kunden bringst. Sonst endet er am Monatsende; Link und Provisionen laufen weiter.', 'Der erste gefolgte Link zählt, 60 Tage lang. Anmeldung über den eigenen Link zählt nicht.', 'Dein Abonnent bekommt −10 % im ersten Monat (oder mehr, wenn er zu den Ersten gehört).'],
      formTitre: 'Bewerben', fNom: 'Dein Name oder Pseudonym', fEmail: 'E-Mail', fReseaux: 'Deine Netzwerke (Links)', fAudience: 'Deine Reichweite', fReglement: 'Ich habe die Programmregeln gelesen.', fEnvoyer: 'Bewerbung senden', fRgpd: 'Name, E-Mail, Netzwerke und Reichweite dienen nur dazu, deine Bewerbung zu beantworten (deine Anfrage). Eine unbeantwortete oder abgelehnte Bewerbung wird nach 12 Monaten gelöscht. Rechte und Kontakt:', fRgpdLien: 'Datenschutz',
      envoi: 'Wird gesendet …', ok: 'Erhalten. Du bekommst eine Antwort per E-Mail.', deja: 'Mit dieser Adresse wurde heute schon eine Bewerbung gesendet.', erreur: 'Nicht geklappt. Prüfe die Felder und versuch es erneut.', manque: 'Name, E-Mail, Netzwerke ausfüllen und Regeln ankreuzen.', bientot: 'Bewerbungen öffnen sehr bald.',
      pied: 'Nur für Volljährige. Deine Einnahmen sind zu versteuern. Kennzeichne die Partnerschaft in deinen Inhalten.', lienRegles: 'Vollständige Regeln', lienVrm: 'VRM entdecken', parMois: 'pro Monat', doc: 'VRM-Creator werden' },
  };
  var LANGUES = ['fr', 'en', 'es', 'it', 'de'];
  function langueDepart() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (LANGUES.indexOf(q) >= 0) return q; } catch (e) {}
    var n = String((navigator.languages && navigator.languages[0]) || navigator.language || 'fr').slice(0, 2).toLowerCase();
    return LANGUES.indexOf(n) >= 0 ? n : 'fr';
  }
  var L = langueDepart(), offre = 'p2', ouvertA = Date.now(), ferme = false;
  function $(id) { return document.getElementById(id); }
  function euros(v) { try { return new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v); } catch (e) { return Math.round(v) + ' €'; } }
  function taux(n) { return n >= REGLES.palier2.actifs ? REGLES.palier2.pourcent : n >= REGLES.palier1.actifs ? REGLES.palier1.pourcent : REGLES.pourcent; }
  function calculer() {
    var n = Number($('clients').value) || 0, prix = OFFRES.filter(function (o) { return o.cle === offre; })[0].prix;
    $('nClients').textContent = String(n);
    $('total').textContent = euros(n * prix * taux(n) / 100);
    $('detail').textContent = T[L].parMois + ' · ' + taux(n) + ' % × ' + n + ' × ' + T[L][offre];
  }
  function appliquer() {
    var t = T[L]; document.documentElement.lang = L; document.title = t.doc; $('langue').value = L;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { var k = el.getAttribute('data-t'); if (t[k] == null) return; if (k === 'titre') el.innerHTML = t[k]; else el.textContent = t[k]; });
    var ul = $('regles'); ul.textContent = ''; t.regles.forEach(function (r) { var li = document.createElement('li'); li.textContent = r; ul.appendChild(li); });
    var seg = $('offres'); seg.textContent = '';
    OFFRES.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t[o.cle]; b.setAttribute('aria-pressed', String(o.cle === offre)); b.setAttribute('data-offre', o.cle); b.onclick = function () { offre = o.cle; appliquer(); }; seg.appendChild(b); });
    if (ferme) { $('etat').textContent = t.bientot; Array.prototype.forEach.call($('form').elements, function (x) { x.disabled = true; }); }
    calculer();
  }
  function envoyer(e) {
    e.preventDefault();
    var f = e.target, t = T[L], etat = $('etat');
    var corps = { action: 'candidature', nom: f.nom.value, email: f.email.value, reseaux: f.reseaux.value, audience: f.audience.value || null, langue: L,
      reglement: f.reglement.checked ? REGLES.reglement : '', site_web: f.site_web.value, ouvert_ms: Date.now() - ouvertA };
    if (corps.nom.trim().length < 2 || !/@/.test(corps.email) || corps.reseaux.trim().length < 3 || !f.reglement.checked) { etat.textContent = t.manque; return; }
    $('envoyer').disabled = true; etat.textContent = t.envoi;
    fetch('/api/compte?mode=affiliation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps), credentials: 'omit' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 200) { etat.textContent = t.ok; f.reset(); return; }
        $('envoyer').disabled = false;
        etat.textContent = x.j && x.j.raison === 'deja-aujourdhui' ? t.deja : x.s === 409 ? t.bientot : t.erreur;
      })
      .catch(function () { $('envoyer').disabled = false; etat.textContent = t.erreur; });
  }
  document.addEventListener('DOMContentLoaded', function () {
    $('langue').onchange = function () { L = this.value; appliquer(); };
    $('clients').oninput = calculer;
    $('form').onsubmit = envoyer;
    appliquer();
    // (26 déc.) Pas encore ouvert ⇒ dit AVANT de remplir ; la page reste entière. Pas su ⇒ le formulaire reste (le serveur tranche).
    fetch('/api/compte?mode=affiliation&quoi=candidatures-ouvertes', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.ouvert === false) { ferme = true; appliquer(); } }).catch(function () {});
  });
})();
