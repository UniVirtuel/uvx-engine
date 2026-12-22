/*! UniVirtuel — moteur d'interface pour MPskin Extend-HTML · v1.6.1
 *  © UniVirtuel. Chargé par une ligne dans l'Extend-HTML du skin, après la fiche client :
 *    <script>window.UVX_OPTIONS = { mode:'complet', introTitle:'…', charte:{couleur:'#…'}, contact:{…} };</script>
 *    <script src="https://cdn.jsdelivr.net/gh/<compte>/<dépôt>@v1.6.1/uvx-engine.js"></script>
 *  Le contenu vient des balises MPskin (catégorie « Contenus »). Console : UVX.version, UVX.destroy().
 */
(function () {
  var VERSION = '1.6.1';
  if (window.__UVX_BOOT) { console.warn('[UVX] moteur déjà chargé (v' + window.__UVX_BOOT + ')'); return; }
  window.__UVX_BOOT = VERSION;

  function ENGINE() {
(function () {
  if (window.UVX && window.UVX.destroy) window.UVX.destroy();
  var $ = window.jQuery;
  var LS = 'uvx-visited-' + location.pathname;

  /* ---------- 0. Données propres au skin (seule partie à éditer) ---------- */
  var OPTIONS = {
    intro: true,
    hotspotMax: 30,          // F5 : distance max (m) d'un point de déplacement
    hotspotMin: 8,           // F5 : en deçà, on considère qu'on y est déjà
    /* F15 : configurations par nom d'étape du menu (partie avant « - »).
       url = photo 360 équirectangulaire ; yawOffset = calage en degrés, réglé une fois par photo. */
    configs: {},           // rempli par les balises « Nom · 360 · Libellé »
    /* F16 : épisodes vidéo. step = nom de l'étape du menu où la visite se place pendant l'épisode. */
    episodes: null,          // null = épisodes de démonstration construits plus bas
    vertical: true,          // F16 : cadre 9:16
    /* F17 + F20 : champ de question. Pas d'IA : FAQ du lieu d'abord, puis noms d'espaces, sinon renvoi vers l'équipe. */
    askLabel: null,          // fiche client : « Une question sur le … ? » ; à défaut « Une question ? »
    faqSyn: null,            // synonymes propres au lieu : { famille: 'mot,autre mot' } — ajoutés au dictionnaire commun
    /* Photos d'aperçu du menu : en production, la photo jointe à la balise-fiche ; ici, repli par nom d'étape. */
    photos: {},
    /* F18 : vidéo d'accueil plein écran (MP4 léger, sans son, en boucle). null = intro floutée simple. */
    introVideo: null, introPoster: null,
    introTitle: null,                       // null = nom du projet MPskin
    introButton: 'Démarrer la visite',
    /* F20 ⭐ FAQ du lieu. En production : balises « FAQ · Thème » (catégorie Contenus). En maquette : texte injecté ici. */
    faq: null,
    faqSeuil: 0.5,          // couverture minimale de la question pour répondre ; en dessous, renvoi vers l'équipe
    /* Contact du renvoi commercial (fiche client). null = pas de bouton. */
    contact: null,          // { nom: "l'équipe commerciale", email: '…', tel: '…', libelle: 'Accueil du lundi au vendredi…' }
    /* v1.3 (démos, décision de Mickaël 10/10/2026) : contact.envoi = adresse qui REÇOIT réellement les e-mails (questions,
       demandes de proposition) ; contact.email reste l'adresse affichée. Sur une base de démo : envoi = adresse UniVirtuel. */
    /* Charte du client : UNE ou DEUX couleurs (exigence de Mickaël, 07/10/2026). Tout le reste est calculé.
       couleur = couleur principale (fonds du menu, des boutons, des fenêtres) ; accent = facultative (pastilles,
       boutons d'action, repères). police = facultative. Défaut : gris anthracite neutre (à remplacer par la fiche client). */
    charte: { couleur: '#2B2F36', accent: null, police: null },
    /* Mode (décision de Mickaël, 07/10/2026) : 'complet' = standard v1 (le menu natif est redessiné) ;
       'champ' = interface MPskin classique intacte + le seul champ de question (FAQ + renvoi), avec son œil. */
    mode: 'complet',
    /* Vue aérienne d'accueil (popup d'entrée MPskin « Images interactives ») : effets de survol de l'interface UniVirtuel.
       'auto' = actif si la popup d'entrée est une image interactive ; false = jamais. halo = couleur de l'anneau. */
    aerien: 'auto', aerienHalo: '#ffffff'
  };
  if (window.UVX_OPTIONS) Object.keys(window.UVX_OPTIONS).forEach(function (k) { OPTIONS[k] = window.UVX_OPTIONS[k]; });
  /* ---------- v1.4 — langues ----------
     La langue est celle que MPskin affiche (attribut lang de la page : fr, en, nl…). Le moteur est relancé à chaque
     changement de langue (voir le démarrage). Les textes du moteur passent par T('texte français') ; la fiche client se
     traduit par OPTIONS.i18n = { en: { introTitle:'…', lieuPhrase:'…', contact:{ nom:'…' }, libelles:{…}, formats:[…] }, nl: {…} }
     (mêmes clés que la fiche, fusionnées par-dessus). Contenus (menu, balises, FAQ) : versions créées dans MPskin. */
  var LANG = String(document.documentElement.getAttribute('lang') || (window.cfg && window.cfg.lng) || 'fr').slice(0, 2).toLowerCase();
  var LOC = { fr: 'fr-FR', en: 'en-GB', nl: 'nl-BE', de: 'de-DE', es: 'es-ES', it: 'it-IT' }[LANG] || 'fr-FR';
  if (OPTIONS.i18n && OPTIONS.i18n[LANG]) {
    var TR0 = OPTIONS.i18n[LANG];
    Object.keys(TR0).forEach(function (k) {
      var v = TR0[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && OPTIONS[k] && typeof OPTIONS[k] === 'object' && !Array.isArray(OPTIONS[k])) {
        var m = {}; Object.keys(OPTIONS[k]).forEach(function (x) { m[x] = OPTIONS[k][x]; }); Object.keys(v).forEach(function (x) { m[x] = v[x]; }); OPTIONS[k] = m;
      } else OPTIONS[k] = v;
    });
  }
  var I18N = {
    en: {
      'Démarrer la visite': 'Start the tour', 'Commencer la visite': 'Start the tour', 'Découvrir ▾': 'Discover ▾',
      'Retour à l\'accueil': 'Back to start', 'Masquer l\'interface': 'Hide interface', 'Afficher l\'interface': 'Show interface', 'Voir le plan des salles': 'See the room plan', 'Flou périphérique': 'Peripheral blur', 'Musique': 'Music', 'Préparation de la visite 3D…': 'Preparing the 3D tour…', 'Connexion lente, merci de patienter…': 'Slow connection, please wait…',
      'Plein écran': 'Full screen', 'Visite guidée en vidéo': 'Guided video tour', 'Tous les espaces': 'All spaces', 'Voir plus': 'See more',
      'Masquer le champ de question': 'Hide the question field', 'Afficher le champ de question': 'Show the question field', 'Photo à venir': 'Photo coming soon',
      '{n} espace': '{n} space', '{n} espaces': '{n} spaces', '{n} fiche': '{n} factsheet', '{n} fiches': '{n} factsheets',
      'Même salle, autre configuration': 'Same room, other layout', 'Vue 3D': '3D view', 'Une question ?': 'A question?',
      'Bonjour,\n\nMa question : ': 'Hello,\n\nMy question: ', '(Question posée depuis la visite virtuelle': '(Question asked from the virtual tour',
      ', espace « {s} »': ', space “{s}”', 'Question depuis la visite virtuelle': 'Question from the virtual tour',
      '✉ Écrire à {nom}': '✉ Write to {nom}', 'l\'équipe': 'the team', 'L\'équipe': 'The team', 'Voir {s} →': 'See {s} →', 'Questions fréquentes': 'Frequently asked questions',
      'Voir aussi': 'See also', 'Besoin d\'une précision ?': 'Need more details?', 'Écrire à {nom}': 'Write to {nom}', 'Une question précise': 'A specific question',
      'Je n\'ai pas de réponse fiable à cette question dans les informations du lieu.': 'I don\'t have a reliable answer to this question in the venue\'s information.',
      '{nom} vous répond directement': '{nom} will answer you directly', ' Essayez avec le nom d\'une salle, une capacité ou un usage.': ' Try the name of a room, a capacity or a use.',
      'Salles & espaces': 'Rooms & spaces', 'Mon repérage': 'My shortlist', 'Repérage': 'Shortlist', 'Dans mon repérage': 'In my shortlist',
      'Demander une proposition': 'Request a proposal', 'Ajouter à mon repérage': 'Add to my shortlist', 'Retiré du repérage': 'Removed from shortlist',
      'Y aller': 'Go there', 'Autres espaces': 'Other spaces', 'Plan': 'Floor plan', 'Salle, jauge, question…': 'Room, capacity, question…', 'Lire la fiche': 'Read the factsheet', 'Réduire la fiche': 'Collapse',
      'Préparez votre repérage': 'Plan your site inspection', 'Deux réponses facultatives : la visite met ensuite en avant les espaces adaptés à votre événement.': 'Two optional answers: the tour then highlights the spaces suited to your event.',
      'Commencer le repérage': 'Start exploring', 'Visiter librement': 'Explore freely', 'Nombre de participants': 'Number of participants', 'Format': 'Format',
      'Tout': 'All', 'Trouver une salle pour': 'Find a room for', 'Voir': 'Show', 'Convient à': 'Suits', 'personnes': 'people', 'Votre événement': 'Your event',
      'Séminaire résidentiel': 'Residential seminar', 'Journée d\'étude': 'Day meeting', 'Convention / plénière': 'Convention / plenary', 'Soirée de gala': 'Gala evening',
      'Team building': 'Team building', 'Comité de direction': 'Board meeting', 'jauge indicative': 'approximate', 'Modifiable à tout moment': 'Can be changed at any time',
      'Vue d\'ensemble': 'Overview', '{z} univers · {n} espaces': '{z} areas · {n} spaces', '{n} pers.': '{n} ppl', '{e} ?': '{e}?',
      '✓ {c} {n} {p}': '✓ {c} {n} {p}', 'toutes configurations': 'all layouts', 'Découvrir {l}': 'Discover {l}', '{n} espaces · {z} univers': '{n} spaces · {z} areas',
      '{k} espace pour {n} {u}': '{k} space for {n} {u}', '{k} espaces pour {n} {u}': '{k} spaces for {n} {u}', 'Aucun espace pour {n} {u}': 'No space for {n} {u}', ' — en table de conférence, {m} places au plus': ' — boardroom seats {m} at most', 'Facultatif — la visite s\'adapte à vos réponses': 'Optional — the tour adapts to your answers', 'Hébergement': 'Accommodation', 'avec hébergement': 'with accommodation', 'Dates envisagées': 'Preferred dates', 'Du': 'From', 'Au': 'To', 'facultatif': 'optional', 'Dates flexibles': 'Flexible dates', 'Envoyer la demande': 'Send the request', 'du {a} au {b}': 'from {a} to {b}', 'le {a}': 'on {a}', 'à préciser': 'to be confirmed', 'dates flexibles': 'flexible dates', 'Société': 'Company', 'Société : {v}': 'Company: {v}', 'Questions auxquelles je n\'ai pas trouvé réponse :': 'Questions I could not find an answer to:', 'Langue de la visite : {v}': 'Tour language: {v}', '• + {n} autre espace (dans le lien ci-dessous)': '• + {n} more space (in the link below)', '• + {n} autres espaces (dans le lien ci-dessous)': '• + {n} more spaces (in the link below)', 'Hébergement : {v}': 'Accommodation: {v}', 'oui': 'yes', 'non': 'no',
      ' en {c}': ' · {c}', ' — au plus {m}': ' — {m} at most', 'les plus grandes capacités · ': 'largest capacities · ', 'd\'après les capacités indiquées par {l}': 'based on the capacities provided by {l}',
      'Voir les {n} espaces →': 'See all {n} spaces →', 'Une question ? Écrire à {nom} →': 'A question? Write to {nom} →', 'couverts': 'covers', 'places': 'seats',
      'Retirer': 'Remove', 'Ajouter d\'autres espaces': 'Add more spaces', 'Ajoutez les espaces qui vous intéressent depuis leur fiche (♡ « {a} »). Votre sélection est ensuite envoyée en un clic à l\'équipe commerciale, qui vous adresse une proposition.':
        'Add the spaces you like from their factsheet (♡ “{a}”). Your selection is then sent in one click to the sales team, who will send you a proposal.',
      'Envoyé à {nom}': 'Sent to {nom}', 'l\'équipe commerciale': 'the sales team', '{l} · repérage': '{l} · site inspection',
      'Vous êtes ici · {s}': 'You are here · {s}', '{n} espaces sur ce niveau · cliquez un repère pour y aller': '{n} spaces on this level · click a marker to go there',
      '{n} espaces à visiter': '{n} spaces to explore', '{n} fiches techniques': '{n} factsheets', 'jusqu\'à {n} personnes': 'up to {n} people',
      'Visite virtuelle · repérage en ligne': 'Virtual tour · online site inspection', 'Préparer mon repérage': 'Plan my site inspection', 'Bienvenue': 'Welcome', 'Passer l\'intro': 'Skip intro',
      'Langue': 'Language',
      'Théâtre': 'theatre', 'Classe': 'classroom', 'Îlots': 'islands', 'U': 'U-shape', 'Conférence': 'boardroom', 'Cabaret': 'cabaret', 'Pavé': 'block', 'Banquet': 'banquet',
      'Cocktail': 'reception', 'Tables rondes': 'round tables', 'Carré': 'hollow square', 'Réunion': 'meeting', 'Déjeuner': 'lunch', 'Dîner': 'dinner', 'Assis': 'seated', 'Debout': 'standing',
      'Places': 'seats', 'Personnes': 'people', 'Couverts': 'covers'
    },
    es: {
      'Démarrer la visite': 'Iniciar la visita', 'Commencer la visite': 'Iniciar la visita', 'Découvrir ▾': 'Descubrir ▾',
      'Retour à l\'accueil': 'Volver al inicio', 'Masquer l\'interface': 'Ocultar la interfaz', 'Afficher l\'interface': 'Mostrar la interfaz', 'Voir le plan des salles': 'Ver el plano de las salas', 'Flou périphérique': 'Desenfoque periférico', 'Musique': 'Música', 'Préparation de la visite 3D…': 'Preparando la visita 3D…', 'Connexion lente, merci de patienter…': 'Conexión lenta, por favor espere…',
      'Plein écran': 'Pantalla completa', 'Visite guidée en vidéo': 'Visita guiada en vídeo', 'Tous les espaces': 'Todos los espacios', 'Voir plus': 'Ver más',
      'Masquer le champ de question': 'Ocultar el campo de pregunta', 'Afficher le champ de question': 'Mostrar el campo de pregunta', 'Photo à venir': 'Foto próximamente',
      '{n} espace': '{n} espacio', '{n} espaces': '{n} espacios', '{n} fiche': '{n} ficha', '{n} fiches': '{n} fichas',
      'Même salle, autre configuration': 'Misma sala, otro montaje', 'Vue 3D': 'Vista 3D', 'Une question ?': '¿Una pregunta?',
      'Bonjour,\n\nMa question : ': 'Hola:\n\nMi pregunta: ', '(Question posée depuis la visite virtuelle': '(Pregunta enviada desde la visita virtual',
      ', espace « {s} »': ', espacio «{s}»', 'Question depuis la visite virtuelle': 'Pregunta desde la visita virtual',
      '✉ Écrire à {nom}': '✉ Escribir a {nom}', 'l\'équipe': 'el equipo', 'L\'équipe': 'El equipo', 'Voir {s} →': 'Ver {s} →', 'Questions fréquentes': 'Preguntas frecuentes',
      'Voir aussi': 'Ver también', 'Besoin d\'une précision ?': '¿Necesita más detalles?', 'Écrire à {nom}': 'Escribir a {nom}', 'Une question précise': 'Una pregunta concreta',
      'Je n\'ai pas de réponse fiable à cette question dans les informations du lieu.': 'No tengo una respuesta fiable a esta pregunta en la información del lugar.',
      '{nom} vous répond directement': '{nom} le responderá directamente', ' Essayez avec le nom d\'une salle, une capacité ou un usage.': ' Pruebe con el nombre de una sala, una capacidad o un uso.',
      'Salles & espaces': 'Salas y espacios', 'Mon repérage': 'Mi selección', 'Repérage': 'Selección', 'Dans mon repérage': 'En mi selección',
      'Demander une proposition': 'Solicitar una propuesta', 'Ajouter à mon repérage': 'Añadir a mi selección', 'Retiré du repérage': 'Quitado de la selección',
      'Y aller': 'Ir allí', 'Autres espaces': 'Otros espacios', 'Plan': 'Plano', 'Salle, jauge, question…': 'Sala, capacidad, pregunta…', 'Lire la fiche': 'Leer la ficha', 'Réduire la fiche': 'Contraer',
      'Préparez votre repérage': 'Prepare su visita de inspección', 'Deux réponses facultatives : la visite met ensuite en avant les espaces adaptés à votre événement.': 'Dos respuestas opcionales: la visita destacará después los espacios adecuados para su evento.',
      'Commencer le repérage': 'Empezar la visita', 'Visiter librement': 'Visitar libremente', 'Nombre de participants': 'Número de participantes', 'Format': 'Formato',
      'Tout': 'Todo', 'Trouver une salle pour': 'Buscar una sala para', 'Voir': 'Ver', 'Convient à': 'Apta para', 'personnes': 'personas', 'Votre événement': 'Su evento',
      'Séminaire résidentiel': 'Seminario residencial', 'Journée d\'étude': 'Jornada de trabajo', 'Convention / plénière': 'Convención / plenaria', 'Soirée de gala': 'Cena de gala',
      'Team building': 'Team building', 'Comité de direction': 'Comité de dirección', 'jauge indicative': 'orientativo', 'Modifiable à tout moment': 'Modificable en cualquier momento',
      'Vue d\'ensemble': 'Vista general', '{z} univers · {n} espaces': '{z} zonas · {n} espacios', '{n} pers.': '{n} pers.', '{e} ?': '¿{e}?',
      '✓ {c} {n} {p}': '✓ {c} {n} {p}', 'toutes configurations': 'todos los montajes', 'Découvrir {l}': 'Descubrir {l}', '{n} espaces · {z} univers': '{n} espacios · {z} zonas',
      '{k} espace pour {n} {u}': '{k} espacio para {n} {u}', '{k} espaces pour {n} {u}': '{k} espacios para {n} {u}', 'Aucun espace pour {n} {u}': 'Ningún espacio para {n} {u}', ' — en table de conférence, {m} places au plus': ' — en mesa imperial, {m} plazas como máximo', 'Facultatif — la visite s\'adapte à vos réponses': 'Opcional — la visita se adapta a sus respuestas', 'Hébergement': 'Alojamiento', 'avec hébergement': 'con alojamiento', 'Dates envisagées': 'Fechas previstas', 'Du': 'Del', 'Au': 'Al', 'facultatif': 'opcional', 'Dates flexibles': 'Fechas flexibles', 'Envoyer la demande': 'Enviar la solicitud', 'du {a} au {b}': 'del {a} al {b}', 'le {a}': 'el {a}', 'à préciser': 'por confirmar', 'dates flexibles': 'fechas flexibles', 'Société': 'Empresa', 'Société : {v}': 'Empresa: {v}', 'Questions auxquelles je n\'ai pas trouvé réponse :': 'Preguntas sin respuesta encontrada:', 'Langue de la visite : {v}': 'Idioma de la visita: {v}', '• + {n} autre espace (dans le lien ci-dessous)': '• + {n} espacio más (en el enlace de abajo)', '• + {n} autres espaces (dans le lien ci-dessous)': '• + {n} espacios más (en el enlace de abajo)', 'Hébergement : {v}': 'Alojamiento: {v}', 'oui': 'sí', 'non': 'no',
      ' en {c}': ' en {c}', ' — au plus {m}': ' — {m} como máximo', 'les plus grandes capacités · ': 'mayores capacidades · ', 'd\'après les capacités indiquées par {l}': 'según las capacidades indicadas por {l}',
      'Voir les {n} espaces →': 'Ver los {n} espacios →', 'Une question ? Écrire à {nom} →': '¿Una pregunta? Escribir a {nom} →', 'couverts': 'cubiertos', 'places': 'plazas',
      'Retirer': 'Quitar', 'Ajouter d\'autres espaces': 'Añadir más espacios', 'Ajoutez les espaces qui vous intéressent depuis leur fiche (♡ « {a} »). Votre sélection est ensuite envoyée en un clic à l\'équipe commerciale, qui vous adresse une proposition.':
        'Añada los espacios que le interesen desde su ficha (♡ «{a}»). Su selección se envía después con un clic al equipo comercial, que le enviará una propuesta.',
      'Envoyé à {nom}': 'Enviado a {nom}', 'l\'équipe commerciale': 'el equipo comercial', '{l} · repérage': '{l} · visita de inspección',
      'Vous êtes ici · {s}': 'Está aquí · {s}', '{n} espaces sur ce niveau · cliquez un repère pour y aller': '{n} espacios en este nivel · haga clic en un punto para ir',
      '{n} espaces à visiter': '{n} espacios para visitar', '{n} fiches techniques': '{n} fichas técnicas', 'jusqu\'à {n} personnes': 'hasta {n} personas',
      'Visite virtuelle · repérage en ligne': 'Visita virtual · inspección en línea', 'Préparer mon repérage': 'Preparar mi visita', 'Bienvenue': 'Bienvenido', 'Passer l\'intro': 'Saltar la intro',
      'Langue': 'Idioma',
      'Théâtre': 'teatro', 'Classe': 'escuela', 'Îlots': 'islas', 'U': 'U', 'Conférence': 'imperial', 'Cabaret': 'cabaret', 'Pavé': 'bloque', 'Banquet': 'banquete',
      'Cocktail': 'cóctel', 'Tables rondes': 'mesas redondas', 'Carré': 'cuadrado', 'Réunion': 'reunión', 'Déjeuner': 'almuerzo', 'Dîner': 'cena', 'Assis': 'sentados', 'Debout': 'de pie',
      'Places': 'plazas', 'Personnes': 'personas', 'Couverts': 'cubiertos'
    },
    de: {
      'Démarrer la visite': 'Rundgang starten', 'Commencer la visite': 'Rundgang starten', 'Découvrir ▾': 'Entdecken ▾',
      'Retour à l\'accueil': 'Zurück zum Start', 'Masquer l\'interface': 'Oberfläche ausblenden', 'Afficher l\'interface': 'Oberfläche einblenden', 'Voir le plan des salles': 'Raumplan ansehen', 'Flou périphérique': 'Randunschärfe', 'Musique': 'Musik', 'Préparation de la visite 3D…': '3D-Rundgang wird vorbereitet…', 'Connexion lente, merci de patienter…': 'Langsame Verbindung, bitte warten…',
      'Plein écran': 'Vollbild', 'Visite guidée en vidéo': 'Videoführung', 'Tous les espaces': 'Alle Räume', 'Voir plus': 'Mehr sehen',
      'Masquer le champ de question': 'Fragefeld ausblenden', 'Afficher le champ de question': 'Fragefeld einblenden', 'Photo à venir': 'Foto folgt',
      '{n} espace': '{n} Raum', '{n} espaces': '{n} Räume', '{n} fiche': '{n} Datenblatt', '{n} fiches': '{n} Datenblätter',
      'Même salle, autre configuration': 'Gleicher Raum, andere Bestuhlung', 'Vue 3D': '3D-Ansicht', 'Une question ?': 'Eine Frage?',
      'Bonjour,\n\nMa question : ': 'Guten Tag,\n\nmeine Frage: ', '(Question posée depuis la visite virtuelle': '(Frage aus dem virtuellen Rundgang',
      ', espace « {s} »': ', Raum „{s}“', 'Question depuis la visite virtuelle': 'Frage aus dem virtuellen Rundgang',
      '✉ Écrire à {nom}': '✉ An {nom} schreiben', 'l\'équipe': 'das Team', 'L\'équipe': 'Das Team', 'Voir {s} →': '{s} ansehen →', 'Questions fréquentes': 'Häufige Fragen',
      'Voir aussi': 'Siehe auch', 'Besoin d\'une précision ?': 'Weitere Details?', 'Écrire à {nom}': 'An {nom} schreiben', 'Une question précise': 'Eine konkrete Frage',
      'Je n\'ai pas de réponse fiable à cette question dans les informations du lieu.': 'Zu dieser Frage finde ich keine verlässliche Antwort in den Informationen des Hauses.',
      '{nom} vous répond directement': '{nom} antwortet Ihnen direkt', ' Essayez avec le nom d\'une salle, une capacité ou un usage.': ' Versuchen Sie es mit einem Raumnamen, einer Kapazität oder einer Nutzung.',
      'Salles & espaces': 'Räume & Bereiche', 'Mon repérage': 'Meine Auswahl', 'Repérage': 'Auswahl', 'Dans mon repérage': 'In meiner Auswahl',
      'Demander une proposition': 'Angebot anfragen', 'Ajouter à mon repérage': 'Zu meiner Auswahl', 'Retiré du repérage': 'Aus der Auswahl entfernt',
      'Y aller': 'Hingehen', 'Autres espaces': 'Weitere Räume', 'Plan': 'Grundriss', 'Salle, jauge, question…': 'Raum, Kapazität, Frage…', 'Lire la fiche': 'Datenblatt lesen', 'Réduire la fiche': 'Einklappen',
      'Préparez votre repérage': 'Bereiten Sie Ihre Besichtigung vor', 'Deux réponses facultatives : la visite met ensuite en avant les espaces adaptés à votre événement.': 'Zwei optionale Angaben: Der Rundgang hebt danach die passenden Räume für Ihre Veranstaltung hervor.',
      'Commencer le repérage': 'Besichtigung starten', 'Visiter librement': 'Frei erkunden', 'Nombre de participants': 'Teilnehmerzahl', 'Format': 'Format',
      'Tout': 'Alle', 'Trouver une salle pour': 'Raum finden für', 'Voir': 'Anzeigen', 'Convient à': 'Geeignet für', 'personnes': 'Personen', 'Votre événement': 'Ihre Veranstaltung',
      'Séminaire résidentiel': 'Seminar mit Übernachtung', 'Journée d\'étude': 'Tagung', 'Convention / plénière': 'Konferenz / Plenum', 'Soirée de gala': 'Galaabend',
      'Team building': 'Teambuilding', 'Comité de direction': 'Vorstandssitzung', 'jauge indicative': 'Richtwert', 'Modifiable à tout moment': 'Jederzeit änderbar',
      'Vue d\'ensemble': 'Überblick', '{z} univers · {n} espaces': '{z} Bereiche · {n} Räume', '{n} pers.': '{n} Pers.', '{e} ?': '{e}?',
      '✓ {c} {n} {p}': '✓ {c} {n} {p}', 'toutes configurations': 'alle Bestuhlungen', 'Découvrir {l}': '{l} entdecken', '{n} espaces · {z} univers': '{n} Räume · {z} Bereiche',
      '{k} espace pour {n} {u}': '{k} Raum für {n} {u}', '{k} espaces pour {n} {u}': '{k} Räume für {n} {u}', 'Aucun espace pour {n} {u}': 'Kein Raum für {n} {u}', ' — en table de conférence, {m} places au plus': ' — als Blocktafel höchstens {m} Plätze', 'Facultatif — la visite s\'adapte à vos réponses': 'Optional — der Rundgang passt sich Ihren Antworten an', 'Hébergement': 'Übernachtung', 'avec hébergement': 'mit Übernachtung', 'Dates envisagées': 'Gewünschte Termine', 'Du': 'Von', 'Au': 'Bis', 'facultatif': 'optional', 'Dates flexibles': 'Termine flexibel', 'Envoyer la demande': 'Anfrage senden', 'du {a} au {b}': 'vom {a} bis {b}', 'le {a}': 'am {a}', 'à préciser': 'noch offen', 'dates flexibles': 'Termine flexibel', 'Société': 'Unternehmen', 'Société : {v}': 'Unternehmen: {v}', 'Questions auxquelles je n\'ai pas trouvé réponse :': 'Fragen, auf die ich keine Antwort gefunden habe:', 'Langue de la visite : {v}': 'Sprache des Rundgangs: {v}', '• + {n} autre espace (dans le lien ci-dessous)': '• + {n} weiterer Raum (im Link unten)', '• + {n} autres espaces (dans le lien ci-dessous)': '• + {n} weitere Räume (im Link unten)', 'Hébergement : {v}': 'Übernachtung: {v}', 'oui': 'ja', 'non': 'nein',
      ' en {c}': ' · {c}', ' — au plus {m}': ' — höchstens {m}', 'les plus grandes capacités · ': 'größte Kapazitäten · ', 'd\'après les capacités indiquées par {l}': 'laut den Kapazitätsangaben von {l}',
      'Voir les {n} espaces →': 'Alle {n} Räume ansehen →', 'Une question ? Écrire à {nom} →': 'Eine Frage? An {nom} schreiben →', 'couverts': 'Gedecke', 'places': 'Plätze',
      'Retirer': 'Entfernen', 'Ajouter d\'autres espaces': 'Weitere Räume hinzufügen', 'Ajoutez les espaces qui vous intéressent depuis leur fiche (♡ « {a} »). Votre sélection est ensuite envoyée en un clic à l\'équipe commerciale, qui vous adresse une proposition.':
        'Fügen Sie die Räume, die Sie interessieren, über ihr Datenblatt hinzu (♡ „{a}“). Ihre Auswahl geht dann mit einem Klick an das Vertriebsteam, das Ihnen ein Angebot schickt.',
      'Envoyé à {nom}': 'Geht an {nom}', 'l\'équipe commerciale': 'das Vertriebsteam', '{l} · repérage': '{l} · Besichtigung',
      'Vous êtes ici · {s}': 'Sie sind hier · {s}', '{n} espaces sur ce niveau · cliquez un repère pour y aller': '{n} Räume auf dieser Ebene · Markierung anklicken, um hinzugehen',
      '{n} espaces à visiter': '{n} Räume zu besichtigen', '{n} fiches techniques': '{n} Datenblätter', 'jusqu\'à {n} personnes': 'bis zu {n} Personen',
      'Visite virtuelle · repérage en ligne': 'Virtueller Rundgang · Online-Besichtigung', 'Préparer mon repérage': 'Besichtigung vorbereiten', 'Bienvenue': 'Willkommen', 'Passer l\'intro': 'Intro überspringen',
      'Langue': 'Sprache',
      'Théâtre': 'Reihe', 'Classe': 'Parlament', 'Îlots': 'Bankett-Inseln', 'U': 'U-Form', 'Conférence': 'Block', 'Cabaret': 'Cabaret', 'Pavé': 'Block', 'Banquet': 'Bankett',
      'Cocktail': 'Empfang', 'Tables rondes': 'runde Tische', 'Carré': 'Karree', 'Réunion': 'Besprechung', 'Déjeuner': 'Mittagessen', 'Dîner': 'Abendessen', 'Assis': 'sitzend', 'Debout': 'stehend',
      'Places': 'Plätze', 'Personnes': 'Personen', 'Couverts': 'Gedecke'
    },
    nl: {
      'Démarrer la visite': 'Start de rondleiding', 'Commencer la visite': 'Start de rondleiding', 'Découvrir ▾': 'Ontdekken ▾',
      'Retour à l\'accueil': 'Terug naar het begin', 'Masquer l\'interface': 'Interface verbergen', 'Afficher l\'interface': 'Interface tonen', 'Voir le plan des salles': 'Bekijk de zaalplattegrond', 'Flou périphérique': 'Randvervaging', 'Musique': 'Muziek', 'Préparation de la visite 3D…': '3D-rondleiding wordt voorbereid…', 'Connexion lente, merci de patienter…': 'Trage verbinding, even geduld…',
      'Plein écran': 'Volledig scherm', 'Visite guidée en vidéo': 'Videorondleiding', 'Tous les espaces': 'Alle ruimtes', 'Voir plus': 'Meer zien',
      'Masquer le champ de question': 'Vraagveld verbergen', 'Afficher le champ de question': 'Vraagveld tonen', 'Photo à venir': 'Foto volgt',
      '{n} espace': '{n} ruimte', '{n} espaces': '{n} ruimtes', '{n} fiche': '{n} fiche', '{n} fiches': '{n} fiches',
      'Même salle, autre configuration': 'Zelfde zaal, andere opstelling', 'Vue 3D': '3D-weergave', 'Une question ?': 'Een vraag?',
      'Bonjour,\n\nMa question : ': 'Hallo,\n\nMijn vraag: ', '(Question posée depuis la visite virtuelle': '(Vraag gesteld vanuit de virtuele rondleiding',
      ', espace « {s} »': ', ruimte “{s}”', 'Question depuis la visite virtuelle': 'Vraag vanuit de virtuele rondleiding',
      '✉ Écrire à {nom}': '✉ Schrijf naar {nom}', 'l\'équipe': 'het team', 'L\'équipe': 'Het team', 'Voir {s} →': 'Bekijk {s} →', 'Questions fréquentes': 'Veelgestelde vragen',
      'Voir aussi': 'Zie ook', 'Besoin d\'une précision ?': 'Meer details nodig?', 'Écrire à {nom}': 'Schrijf naar {nom}', 'Une question précise': 'Een specifieke vraag',
      'Je n\'ai pas de réponse fiable à cette question dans les informations du lieu.': 'Ik heb geen betrouwbaar antwoord op deze vraag in de informatie over de locatie.',
      '{nom} vous répond directement': '{nom} antwoordt u rechtstreeks', ' Essayez avec le nom d\'une salle, une capacité ou un usage.': ' Probeer de naam van een zaal, een capaciteit of een gebruik.',
      'Salles & espaces': 'Zalen & ruimtes', 'Mon repérage': 'Mijn selectie', 'Repérage': 'Selectie', 'Dans mon repérage': 'In mijn selectie',
      'Demander une proposition': 'Offerte aanvragen', 'Ajouter à mon repérage': 'Toevoegen aan mijn selectie', 'Retiré du repérage': 'Verwijderd uit selectie',
      'Y aller': 'Ga erheen', 'Autres espaces': 'Andere ruimtes', 'Plan': 'Plattegrond', 'Salle, jauge, question…': 'Zaal, capaciteit, vraag…', 'Lire la fiche': 'Lees de fiche', 'Réduire la fiche': 'Inklappen',
      'Préparez votre repérage': 'Bereid uw locatiebezoek voor', 'Deux réponses facultatives : la visite met ensuite en avant les espaces adaptés à votre événement.': 'Twee optionele antwoorden: de rondleiding toont daarna de ruimtes die bij uw evenement passen.',
      'Commencer le repérage': 'Start het bezoek', 'Visiter librement': 'Vrij rondkijken', 'Nombre de participants': 'Aantal deelnemers', 'Format': 'Formaat',
      'Tout': 'Alles', 'Trouver une salle pour': 'Zoek een zaal voor', 'Voir': 'Toon', 'Convient à': 'Geschikt voor', 'personnes': 'personen', 'Votre événement': 'Uw evenement',
      'Séminaire résidentiel': 'Residentieel seminarie', 'Journée d\'étude': 'Studiedag', 'Convention / plénière': 'Congres / plenaire', 'Soirée de gala': 'Galadiner',
      'Team building': 'Teambuilding', 'Comité de direction': 'Directiecomité', 'jauge indicative': 'indicatief', 'Modifiable à tout moment': 'Altijd aan te passen',
      'Vue d\'ensemble': 'Overzicht', '{z} univers · {n} espaces': '{z} zones · {n} ruimtes', '{n} pers.': '{n} pers.', '{e} ?': '{e}?',
      '✓ {c} {n} {p}': '✓ {c} {n} {p}', 'toutes configurations': 'alle opstellingen', 'Découvrir {l}': 'Ontdek {l}', '{n} espaces · {z} univers': '{n} ruimtes · {z} zones',
      '{k} espace pour {n} {u}': '{k} ruimte voor {n} {u}', '{k} espaces pour {n} {u}': '{k} ruimtes voor {n} {u}', 'Aucun espace pour {n} {u}': 'Geen ruimte voor {n} {u}', ' — en table de conférence, {m} places au plus': ' — in boardroom-opstelling maximaal {m} plaatsen', 'Facultatif — la visite s\'adapte à vos réponses': 'Optioneel — de rondleiding past zich aan uw antwoorden aan', 'Hébergement': 'Overnachting', 'avec hébergement': 'met overnachting', 'Dates envisagées': 'Gewenste data', 'Du': 'Van', 'Au': 'Tot', 'facultatif': 'optioneel', 'Dates flexibles': 'Flexibele data', 'Envoyer la demande': 'Aanvraag versturen', 'du {a} au {b}': 'van {a} tot {b}', 'le {a}': 'op {a}', 'à préciser': 'nog te bepalen', 'dates flexibles': 'flexibele data', 'Société': 'Bedrijf', 'Société : {v}': 'Bedrijf: {v}', 'Questions auxquelles je n\'ai pas trouvé réponse :': 'Vragen waarop ik geen antwoord vond:', 'Langue de la visite : {v}': 'Taal van de rondleiding: {v}', '• + {n} autre espace (dans le lien ci-dessous)': '• + {n} andere ruimte (in de link hieronder)', '• + {n} autres espaces (dans le lien ci-dessous)': '• + {n} andere ruimtes (in de link hieronder)', 'Hébergement : {v}': 'Overnachting: {v}', 'oui': 'ja', 'non': 'nee',
      ' en {c}': ' · {c}', ' — au plus {m}': ' — maximaal {m}', 'les plus grandes capacités · ': 'grootste capaciteiten · ', 'd\'après les capacités indiquées par {l}': 'volgens de capaciteiten opgegeven door {l}',
      'Voir les {n} espaces →': 'Bekijk de {n} ruimtes →', 'Une question ? Écrire à {nom} →': 'Een vraag? Schrijf naar {nom} →', 'couverts': 'couverts', 'places': 'plaatsen',
      'Retirer': 'Verwijderen', 'Ajouter d\'autres espaces': 'Meer ruimtes toevoegen', 'Ajoutez les espaces qui vous intéressent depuis leur fiche (♡ « {a} »). Votre sélection est ensuite envoyée en un clic à l\'équipe commerciale, qui vous adresse une proposition.':
        'Voeg de ruimtes die u interesseren toe vanuit hun fiche (♡ „{a}”). Uw selectie wordt daarna met één klik naar het verkoopteam gestuurd, dat u een offerte bezorgt.',
      'Envoyé à {nom}': 'Verzonden naar {nom}', 'l\'équipe commerciale': 'het verkoopteam', '{l} · repérage': '{l} · locatiebezoek',
      'Vous êtes ici · {s}': 'U bent hier · {s}', '{n} espaces sur ce niveau · cliquez un repère pour y aller': '{n} ruimtes op dit niveau · klik op een markering om erheen te gaan',
      '{n} espaces à visiter': '{n} ruimtes te bezoeken', '{n} fiches techniques': '{n} technische fiches', 'jusqu\'à {n} personnes': 'tot {n} personen',
      'Visite virtuelle · repérage en ligne': 'Virtuele rondleiding · online locatiebezoek', 'Préparer mon repérage': 'Mijn bezoek voorbereiden', 'Bienvenue': 'Welkom', 'Passer l\'intro': 'Intro overslaan',
      'Langue': 'Taal',
      'Théâtre': 'theater', 'Classe': 'klas', 'Îlots': 'eilandjes', 'U': 'U-vorm', 'Conférence': 'boardroom', 'Cabaret': 'cabaret', 'Pavé': 'blok', 'Banquet': 'banket',
      'Cocktail': 'receptie', 'Tables rondes': 'ronde tafels', 'Carré': 'carré', 'Réunion': 'vergadering', 'Déjeuner': 'lunch', 'Dîner': 'diner', 'Assis': 'zittend', 'Debout': 'staand',
      'Places': 'plaatsen', 'Personnes': 'personen', 'Couverts': 'couverts'
    }
  };
  /* surcharges de la fiche client : OPTIONS.textes = { en: { 'texte français': 'English' } } */
  if (OPTIONS.textes) Object.keys(OPTIONS.textes).forEach(function (l) { I18N[l] = I18N[l] || {}; Object.keys(OPTIONS.textes[l]).forEach(function (k) { I18N[l][k] = OPTIONS.textes[l][k]; }); });
  function T(s, v) {
    var d = I18N[LANG], r = (d && d[s] !== undefined) ? d[s] : s;
    if (v) r = r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; });
    return r;
  }
  function Tn(n, one, many, v) { v = v || {}; v.n = n; return T(n > 1 ? many : one, v); }
  var MODULES = OPTIONS.mode === 'modules';   /* interface MPskin intacte : seuls les modules autonomes (vue aérienne) */
  var CHAMP = OPTIONS.mode === 'champ' || MODULES;
  /* v1.5.14 (demande de Mickaël, 13/10/2026) : arrivée par un lien direct vers un espace (adresse avec « ss= », ou lien profond MPskin) →
     ni écran d'accueil, ni vue aérienne, ni repérage automatique : le visiteur arrive directement dans l'espace demandé. Tous modes. */
  var DEEP = /[?&]ss=/.test(location.search) || !!(window.cfg && cfg.targetUrl);
  if (DEEP) document.documentElement.classList.add('uvx-deep');


  /* ---------- 0 bis. Charte : une ou deux couleurs → toute la palette ----------
     Règles : le texte posé sur une couleur est blanc ou foncé selon le meilleur contraste (WCAG) ;
     une couleur utilisée comme TEXTE sur le fond du menu est éclaircie/foncée jusqu'à 4,5:1 ;
     la surface claire des fiches dérive de l'accent ; aucune teinte n'est écrite en dur ailleurs. */
  function uvxCharte(ch) {
    ch = ch || {};
    function hx(c) { c = String(c || '').trim().replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&');
      if (!/^[0-9a-f]{6}$/i.test(c)) return null; return [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
    function hex(r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
    function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
    function lum(r) { var c = r.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    function ctr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    var W = [255, 255, 255], K = [0, 0, 0];
    function onColor(bg) { var dark = mix(bg, K, 0.82); return ctr(W, bg) >= ctr(dark, bg) ? W : dark; }
    function readable(c, bg, min) {          /* pousse c vers le blanc ou le noir jusqu'au contraste voulu */
      if (ctr(c, bg) >= min) return c;
      var to = lum(bg) < 0.18 ? W : K;
      for (var t = 0.05; t <= 1.0001; t += 0.05) { var m = mix(c, to, t); if (ctr(m, bg) >= min) return m; }
      return to;
    }
    var warn = [];
    var P = hx(ch.couleur) || (warn.push('couleur absente ou illisible : gris neutre par défaut'), hx('#2B2F36'));
    var A = hx(ch.accent);
    var light = lum(P) > 0.4;                                  /* couleur principale claire → interface claire */
    if (!A) A = light ? mix(P, K, 0.55) : mix(P, W, 0.62);     /* une seule couleur : accent tiré de la principale */
    var fg = onColor(P);
    var deep = light ? mix(P, W, 0.25) : mix(P, K, 0.35);
    var accTx = readable(A, P, 4.5);
    var scene = lum(P) < 0.03 ? P : mix(P, K, light ? 0.82 : 0.55);   /* voiles posés sur la 3D et la vidéo : toujours sombres */
    var accScene = readable(A, scene, 4.5);
    var B2 = hx(ch.bouton2);   /* v1.3 : couleur des boutons secondaires (Châteauform : blanc, en alternance avec l'accent beige) */
    var sheet = hx(ch.clair) || mix(A, W, 0.88);   /* v1.3 : surface claire de la charte du client si fournie (Châteauform : #EAE7E0) */
    var onSheet = readable(lum(P) < 0.18 ? P : mix(P, K, 0.6), sheet, 7);
    var sheetMuted = readable(mix(A, K, 0.3), sheet, 4.5);
    var onAcc = ctr(P, A) >= 4.5 ? P : onColor(A);           /* la couleur principale sur l'accent si lisible */
    if (ctr(A, P) < 1.6) warn.push('accent trop proche de la couleur principale : boutons peu distincts');
    if (lum(A) > 0.75 && !light) warn.push('accent très clair : vérifier les pastilles');
    var sat = (function (r) { var mx = Math.max.apply(0, r), mn = Math.min.apply(0, r); return mx ? (mx - mn) / mx : 0; })(P);
    if (sat > 0.85 && lum(P) > 0.25) warn.push('couleur principale très saturée : la proposer en accent sur fond neutre ?');
    function rgb(r) { return r.map(Math.round).join(','); }
    var v = {
      '--uvx-panel': hex(P), '--uvx-panel-rgb': rgb(P), '--uvx-glass': 'rgba(' + rgb(P) + ',.80)',
      '--uvx-fg': hex(fg), '--uvx-fg-rgb': rgb(fg), '--uvx-deep-rgb': rgb(deep), '--uvx-scene-rgb': rgb(scene), '--uvx-accent-scene': hex(accScene),
      '--uvx-accent': hex(A), '--uvx-accent-rgb': rgb(A), '--uvx-accent-tx': hex(accTx), '--uvx-on-accent': hex(onAcc),
      '--uvx-sheet': hex(sheet), '--uvx-sheet-rgb': rgb(sheet), '--uvx-on-sheet': hex(onSheet), '--uvx-sheet-muted': hex(sheetMuted),
      /* v1.3 : boutons secondaires — blancs sur une interface claire (comme les boutons secondaires du site du client) */
      '--uvx-btn2': B2 ? hex(B2) : light ? '#ffffff' : 'rgba(' + rgb(fg) + ',.1)', '--uvx-on-btn2': B2 ? hex(ctr(P, B2) >= 4.5 ? P : onColor(B2)) : hex(fg),
      '--uvx-btn2-bd': light && !B2 ? 'rgba(0,0,0,.1)' : 'transparent',
      '--uvx-card': light ? '#ffffff' : 'rgba(' + rgb(fg) + ',.06)', '--uvx-card-bd': light ? 'rgba(0,0,0,.08)' : 'transparent',
      '--uvx-font': ch.police ? ch.police + ',system-ui,sans-serif' : 'Roboto,system-ui,sans-serif'
    };
    var report = {
      theme: light ? 'clair' : 'sombre',
      contrastes: {
        'texte / fond du menu': +ctr(fg, P).toFixed(2), 'accent en texte / fond du menu': +ctr(accTx, P).toFixed(2),
        'texte / bouton accent': +ctr(onAcc, A).toFixed(2), 'blanc / voile de scène': +ctr(W, scene).toFixed(2), 'accent / voile de scène': +ctr(accScene, scene).toFixed(2), 'texte / fiche claire': +ctr(onSheet, sheet).toFixed(2),
        'surtitre / fiche claire': +ctr(sheetMuted, sheet).toFixed(2)
      },
      alertes: warn
    };
    report.ok = report.contrastes['texte / fond du menu'] >= 4.5 && report.contrastes['accent en texte / fond du menu'] >= 4.5 &&
      report.contrastes['texte / bouton accent'] >= 4.5 && report.contrastes['texte / fiche claire'] >= 4.5;
    return { vars: v, report: report,
      css: ':root{' + Object.keys(v).map(function (k) { return k + ':' + v[k]; }).join(';') + '}\n' };
  }
  var CHARTE = uvxCharte(OPTIONS.charte);

  /* ---------- 1. CSS ---------- */
  var css = `
/* couleurs : variables posées par uvxCharte() à partir de la fiche client */
body:not(.uvx-champ-on) .ui-wrap .nav-box{display:none!important}
body:not(.uvx-champ-on) .action-box.my-ui.bottom .cnt.reel-mpskin{display:none!important}
.logo-box{z-index:2!important}
#uvx{position:absolute;inset:0;pointer-events:none;z-index:900;font-family:var(--uvx-font);color:var(--uvx-fg)}
#uvx *{box-sizing:border-box}
#uvx button{font:inherit;color:inherit;border:0;cursor:pointer;pointer-events:auto}
#uvx .uvx-glass{background:var(--uvx-glass)!important;backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2);border:1px solid rgba(var(--uvx-fg-rgb),.14)}
/* calque arrière : sous l'interface native, au-dessus du modèle */
#uvx-back{position:absolute;inset:0;z-index:1;pointer-events:none}
#uvx-back .uvx-vign{position:absolute;inset:0;backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);
 -webkit-mask:radial-gradient(ellipse 72% 70% at 50% 48%,transparent 62%,#000 100%);mask:radial-gradient(ellipse 72% 70% at 50% 48%,transparent 62%,#000 100%)}
#uvx-back .uvx-grad{position:absolute;left:0;bottom:0;width:55%;height:70%;background:radial-gradient(ellipse at 0% 85%,rgba(var(--uvx-scene-rgb),.8),rgba(var(--uvx-scene-rgb),.3) 45%,transparent 72%);transition:opacity .4s}
body.uvx-novign #uvx-back .uvx-vign{display:none}
/* v1.5.19 : tant que la 3D n'est pas affichée, un écran d'attente remplace la scène vide (sous l'interface, sous l'accueil) */
#uvx-back .uvx-wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgb(var(--uvx-scene-rgb));color:#fff;opacity:1;transition:opacity .7s ease;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
#uvx-back .uvx-wait.off{opacity:0}
#uvx-back .uvx-wait .t{font-size:clamp(17px,4.2vw,22px);font-weight:300;letter-spacing:.01em;text-align:center;max-width:84vw}
#uvx-back .uvx-wait .b{margin-top:26px;width:150px;height:2px;background:rgba(255,255,255,.16);overflow:hidden;border-radius:2px}
#uvx-back .uvx-wait .b i{display:block;width:40%;height:100%;background:#fff;animation:uvxWaitL 1.4s ease-in-out infinite}
#uvx-back .uvx-wait .s{margin-top:18px;font-size:clamp(13px,3.4vw,15px);font-weight:300;opacity:0;transition:opacity .8s ease;color:rgba(255,255,255,.78);text-align:center;max-width:84vw}
#uvx-back .uvx-wait .s.on{opacity:1}
@keyframes uvxWaitL{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}
body.uvx-bare #uvx-back .uvx-grad{opacity:0}
/* F1 / F2 */
.uvx-zones{position:absolute;top:16px;left:50%;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto}
/* v1.2.2 : barre trop large pour tenir entre le logo et les outils → elle descend sous le logo, sur plusieurs lignes si besoin */
#uvx .uvx-zones.low{top:var(--uvx-logo-b,70px);flex-wrap:wrap;justify-content:center;row-gap:6px;width:max-content;max-width:calc(100% - 40px)}
.uvx-zone{position:relative}
.uvx-pill{display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;border-radius:999px;font-size:13px;white-space:nowrap}
.uvx-pill .dot{width:7px;height:7px;border-radius:50%;background:var(--uvx-accent)}
.uvx-pill .n{font-size:11px;min-width:20px;height:18px;line-height:18px;border-radius:9px;background:rgba(var(--uvx-fg-rgb),.16);text-align:center}
#uvx .uvx-zone.on .uvx-pill{background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet)}
.uvx-zone.on .uvx-pill .n{background:rgba(var(--uvx-deep-rgb),.1)}
.uvx-drop{position:absolute;top:40px;left:50%;transform:translateX(-50%);min-width:300px;max-height:60vh;overflow:auto;padding:6px;border-radius:12px;display:none}
.uvx-zone:hover .uvx-drop,.uvx-zone.open .uvx-drop{display:block}
.uvx-drop .grp{font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.6;padding:8px 10px 4px}
.uvx-step{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border-radius:8px;background:none;text-align:left;font-size:13px}
#uvx .uvx-step:hover{background:rgba(var(--uvx-fg-rgb),.1)!important}
#uvx .uvx-step.cur{background:rgba(var(--uvx-accent-rgb),.28)!important}
.uvx-step .k{width:20px;height:20px;border-radius:6px;background:rgba(var(--uvx-fg-rgb),.12);font-size:11px;display:grid;place-items:center;flex:none}
.uvx-step .v{margin-left:auto;color:var(--uvx-accent-tx);font-size:12px}
/* outils */
.uvx-tools{position:absolute;top:16px;right:16px;display:flex;gap:6px;pointer-events:auto}
.uvx-tool{width:38px;height:38px;border-radius:10px;display:grid;place-items:center}
.uvx-tool svg{width:18px;height:18px;stroke:var(--uvx-fg);fill:none;stroke-width:1.8}
.uvx-tool.off{opacity:.55}
/* F3 */
.uvx-car{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;pointer-events:auto}
.uvx-car .arr{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;font-size:18px}
.uvx-car .arr:disabled{opacity:.35;cursor:default}
.uvx-car .mid{min-width:260px;max-width:420px;height:52px;padding:0 18px;border-radius:12px;display:flex;flex-direction:column;justify-content:center;text-align:center}
.uvx-car .mid b{font-size:15px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.uvx-car .mid span{font-size:11px;opacity:.7}
.uvx-ask{position:absolute!important;bottom:82px;left:50%;transform:translateX(-50%);width:min(440px,70vw);pointer-events:auto}
.uvx-ask form{display:flex;align-items:center;height:40px;border-radius:999px;padding:0 5px 0 16px;margin:0}
.uvx-ask svg{width:16px;height:16px;stroke:var(--uvx-fg);fill:none;stroke-width:1.8;flex:none;opacity:.8}
#uvx .uvx-ask input{flex:1;min-width:0;height:100%;background:transparent!important;border:0!important;outline:0;color:var(--uvx-fg);font:400 13px var(--uvx-font);padding:0 10px;box-shadow:none!important}
#uvx .uvx-ask input::placeholder{color:rgba(var(--uvx-fg-rgb),.78)}
#uvx .uvx-ask .send{width:30px;height:30px;border-radius:50%;background:var(--uvx-accent)!important;color:var(--uvx-on-accent);font-size:15px;flex:none}
.uvx-ans{position:absolute;left:0;right:0;bottom:48px;padding:14px 16px 12px;border-radius:14px;font-size:13px;line-height:1.5;display:none;max-height:min(52vh,420px);overflow:auto}
.uvx-ans .eb{font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.6;margin:0 18px 4px 0}
.uvx-ans .qq{font-weight:600;margin-bottom:4px}
.uvx-ans .also{margin-top:10px;border-top:1px solid rgba(var(--uvx-fg-rgb),.15);padding-top:8px}
#uvx .uvx-ans .also button{display:block;background:none!important;color:inherit;font-size:12px;text-align:left;padding:3px 0;opacity:.85;text-decoration:underline;text-underline-offset:3px}
#uvx .uvx-ans .lnk.ghost{background:rgba(var(--uvx-fg-rgb),.14)!important;color:var(--uvx-fg)}
.uvx-ans .foot{margin-top:10px;font-size:11px;opacity:.75}
#uvx .uvx-ans .foot a{color:inherit;text-decoration:underline;text-underline-offset:3px}
.uvx-ans.on{display:block}
.uvx-ans .links{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#uvx .uvx-ans .lnk{display:inline-flex;align-items:center;text-decoration:none;height:28px;padding:0 12px;border-radius:999px;background:var(--uvx-accent)!important;color:var(--uvx-on-accent);font-size:12px;font-weight:600}
.uvx-ans .note{margin-top:8px;font-size:10px;letter-spacing:.06em;opacity:.55}
#uvx .uvx-ans .close{position:absolute!important;top:6px;right:8px;background:none!important;font-size:16px;opacity:.7}
/* F10 */
.uvx-card{position:absolute;left:24px;bottom:205px;width:340px;color:#fff;pointer-events:auto;transition:opacity .4s,transform .4s}
.uvx-card.hide{opacity:0;transform:translateY(8px);pointer-events:none}
.uvx-card .eb{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--uvx-accent-scene);font-weight:600}
.uvx-card h2{margin:4px 0 6px;font-size:28px;font-weight:500;line-height:1.1;text-shadow:0 2px 16px rgba(0,0,0,.5)}
.uvx-card .fig{display:inline-block;margin-bottom:8px;padding:3px 10px;border-radius:999px;background:var(--uvx-accent);color:var(--uvx-on-accent);font-size:12px;font-weight:600}
.uvx-card p{margin:0;font-size:13px;line-height:1.45;opacity:.92;text-shadow:0 1px 8px rgba(0,0,0,.6);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#uvx .uvx-card .more{margin-top:6px;background:none;color:var(--uvx-accent-scene);font-size:13px;font-weight:600;padding:0}
/* F11 */
.uvx-modal{position:absolute;inset:0;background:rgba(var(--uvx-deep-rgb),.45);backdrop-filter:blur(6px);display:none;place-items:center;pointer-events:auto;z-index:2}
.uvx-modal.on{display:grid}
.uvx-sheet{position:relative;width:min(560px,92vw);max-height:80vh;overflow:auto;background:var(--uvx-sheet);color:var(--uvx-on-sheet);border-radius:22px;padding:28px 30px}
.uvx-sheet .eb{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--uvx-sheet-muted);font-weight:600}
.uvx-sheet h2{margin:6px 0 14px;font-size:26px;font-weight:500}
.uvx-sheet h3{font-size:16px;font-weight:600;margin:0 0 10px}
.uvx-sheet p{font-size:14px;line-height:1.6;margin:0 0 10px}
#uvx .uvx-x{position:absolute!important;top:14px!important;right:14px!important;left:auto!important;margin:0!important;padding:0!important;width:36px;height:36px;border-radius:50%;background:var(--uvx-panel)!important;color:var(--uvx-fg);font-size:18px}
/* F4 */
.uvx-full{position:absolute;inset:0;background:rgba(var(--uvx-deep-rgb),.9);backdrop-filter:blur(12px);display:none;pointer-events:auto;z-index:3;padding:86px 5vw 40px 4vw}
.uvx-full.on{display:flex;gap:4vw;align-items:flex-start}
.uvx-full .col1{width:min(420px,40%);max-height:100%;overflow:auto;padding-right:8px}
.uvx-full .col2{flex:1;position:sticky;top:0;display:flex;justify-content:center}
.uvx-full .lbl{font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.5;margin:0 0 12px}
.uvx-fz{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:none;padding:12px 0}
.uvx-fz .ico{width:30px;height:30px;border-radius:8px;border:1px solid rgba(var(--uvx-accent-rgb),.55);display:grid;place-items:center;color:var(--uvx-accent-tx);font-size:12px;flex:none}
.uvx-fz b{display:block;font-size:21px;font-weight:500;line-height:1.15}
.uvx-fz span.m{display:block;font-size:12px;opacity:.55;margin-top:2px}
.uvx-fz .chev{margin-left:auto;opacity:.5;transition:transform .25s}
.uvx-fz.open .chev{transform:rotate(90deg)}
.uvx-fz:hover b,.uvx-fz.open b{color:var(--uvx-accent-tx)}
.uvx-fl{display:none;padding:2px 0 12px 44px}
.uvx-fz.open + .uvx-fl{display:block}
.uvx-fl .grp{font-size:10px;letter-spacing:.16em;text-transform:uppercase;opacity:.45;margin:10px 0 4px}
.uvx-fstep{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none!important;padding:7px 0;font-size:14px;opacity:.82}
.uvx-fstep i{width:6px;height:6px;border-radius:50%;border:1px solid var(--uvx-accent);flex:none}
.uvx-fstep .f{font-size:11px;opacity:.55}
.uvx-fstep .v{margin-left:auto;color:var(--uvx-accent-tx);font-size:11px}
.uvx-fstep:hover,.uvx-fstep.sel{opacity:1}
.uvx-fstep.sel{color:var(--uvx-accent-tx)} .uvx-fstep.sel i{background:var(--uvx-accent)}
.uvx-prev{position:relative;width:min(100%,calc((100vh - 140px) * .8));border-radius:22px;overflow:hidden;background:rgba(var(--uvx-fg-rgb),.05);box-shadow:0 30px 80px rgba(0,0,0,.45)}
.uvx-prev .ph{position:relative;aspect-ratio:4/5;background:linear-gradient(135deg,rgba(var(--uvx-deep-rgb),.55),rgb(var(--uvx-deep-rgb))) center/cover no-repeat}
.uvx-prev .ph::before{content:'';position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(var(--uvx-deep-rgb),.92));z-index:1}
.uvx-prev .ph.ld::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(var(--uvx-fg-rgb),.08) 50%,transparent 70%);animation:uvxsh 1.1s infinite}
@keyframes uvxsh{from{transform:translateX(-60%)}to{transform:translateX(60%)}}
.uvx-prev .ph .none{position:absolute;inset:0;display:grid;place-items:center;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.4}
.uvx-prev .tx{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:22px 26px 24px}
.uvx-prev .eb{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--uvx-accent-tx);font-weight:600}
.uvx-prev h3{margin:6px 0 8px;font-size:26px;font-weight:500}
.uvx-prev .fig{display:inline-block;margin:0 0 8px;padding:3px 10px;border-radius:999px;background:var(--uvx-accent);color:var(--uvx-on-accent);font-size:12px;font-weight:600}
.uvx-prev p{margin:0 0 14px;font-size:13.5px;line-height:1.5;opacity:.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#uvx .uvx-prev .goto{height:38px;padding:0 18px;border-radius:999px;background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet);font-size:13px;font-weight:600}
#uvx .uvx-full .uvx-x{top:18px!important;right:18px!important;background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
/* F5 */
#uvx-hs{position:absolute;inset:0;pointer-events:none;z-index:850;overflow:hidden}
.uvx-hs{position:absolute!important;left:0;top:0;transform:translate(-50%,-50%);pointer-events:auto;display:none;align-items:center;border:0;padding:0;background:none!important;cursor:pointer;transition:opacity .25s}
.uvx-hs .c{width:40px;height:40px;border-radius:50%;background:rgba(var(--uvx-sheet-rgb),.92);box-shadow:0 0 0 4px rgba(var(--uvx-accent-rgb),.45),0 6px 18px rgba(0,0,0,.3);display:grid;place-items:center;color:var(--uvx-on-sheet);font-size:18px;font-weight:700}
.uvx-hs .l{max-width:0;overflow:hidden;white-space:nowrap;color:var(--uvx-fg);font:500 13px var(--uvx-font);background:rgba(var(--uvx-deep-rgb),.85);border-radius:999px;padding:0;height:30px;line-height:30px;margin-left:6px;transition:max-width .3s,padding .3s}
.uvx-hs:hover .l{max-width:320px;padding:0 14px}
#uvx-hs.hovering .uvx-hs:not(:hover){opacity:.35}
body.uvx-bare #uvx-hs{display:none}
/* F15 */
#uvx-360{position:absolute;inset:0;z-index:1;opacity:0;pointer-events:none;transition:opacity .7s;background:#000}
#uvx-360.on{opacity:1;pointer-events:auto}
#uvx-360 .pnlm-load-box,#uvx-360 .pnlm-about-msg,#uvx-360 .pnlm-controls-container{display:none!important}
.uvx-cfg{position:absolute;right:20px;bottom:90px;width:290px;padding:14px 16px;border-radius:14px;pointer-events:auto}
.uvx-cfg .eb{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--uvx-accent-tx);font-weight:600}
.uvx-cfg b{display:block;font-size:14px;font-weight:500;margin:4px 0 10px}
.uvx-cfg .chips{display:flex;flex-wrap:wrap;gap:6px}
#uvx .uvx-cfg .chip{height:30px;padding:0 12px;border-radius:999px;font-size:12px;background:rgba(var(--uvx-fg-rgb),.12)!important}
#uvx .uvx-cfg .chip.on{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
/* F16 */
.uvx-ep{position:absolute;inset:0;z-index:6;display:none;place-items:center;pointer-events:auto;background:rgba(var(--uvx-scene-rgb),.6);color:#fff}
.uvx-ep.on{display:grid}
.uvx-ep .box{position:relative}
.uvx-ep .eb{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--uvx-accent-scene);font-weight:600}
.uvx-ep h3{margin:4px 0 12px;font-size:22px;font-weight:500}
.uvx-ep .frame{position:relative;aspect-ratio:16/9;width:min(720px,92vw);border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.5);background:#000}
.uvx-ep .frame.v916{aspect-ratio:9/16;width:auto;height:min(64vh,640px)}
.uvx-ep iframe,.uvx-ep video{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover}
.uvx-ep .chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;max-width:min(720px,92vw)}
#uvx .uvx-ep .chip{height:32px;padding:0 14px;border-radius:999px;font-size:12px;background:rgba(255,255,255,.14)!important;color:#fff}
#uvx .uvx-ep .chip.on{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
#uvx .uvx-ep .uvx-x{top:-4px!important;right:-48px!important}
/* F18 */
.uvx-intro{position:absolute;inset:0;display:grid;place-items:center;text-align:center;pointer-events:auto;z-index:7;color:#fff;
 backdrop-filter:blur(18px) brightness(.8);-webkit-backdrop-filter:blur(18px) brightness(.8);transition:backdrop-filter 1.6s,opacity 1.2s 1s}
.uvx-intro.go{backdrop-filter:blur(0) brightness(1);-webkit-backdrop-filter:blur(0) brightness(1);opacity:0;pointer-events:none}
.uvx-intro .eb{font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--uvx-accent-scene)}
.uvx-intro h1{font-size:44px;font-weight:400;margin:10px 0 26px;text-shadow:0 2px 24px rgba(0,0,0,.4)}
#uvx .uvx-intro .go-btn{padding:12px 26px;border-radius:999px;background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet);font-size:14px;font-weight:600}
.uvx-intro .skip{position:absolute;right:20px;bottom:20px;font-size:12px;opacity:.7;background:none}
.uvx-intro.vid{backdrop-filter:none;-webkit-backdrop-filter:none;background:#000;transition:opacity 1.2s}
.uvx-intro.vid.go{opacity:0}
.uvx-intro .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
/* v1.5.21 : sur écran tactile, MPskin cale la hauteur de la page sur window.innerHeight (--windowHeight), qui ne suit pas toujours
   l'apparition des barres du navigateur (Chrome iOS) : le bas de l'interface passait sous la barre. 100dvh = hauteur réellement visible. */
@supports (height:100dvh){@media (hover:none) and (pointer:coarse){
.ui-wrap{height:100dvh!important}
.ui-wrap .nav-box .nav-cnt{max-height:calc(100dvh - 42px)!important}
}}
/* v1.5.21 : iPhone en mode économie d'énergie (ou données réduites) = lecture automatique refusée → jamais le gros bouton ▶ natif sur l'accueil ; l'image reste fixe */
.uvx-intro video.bg{pointer-events:none}
.uvx-intro video.bg::-webkit-media-controls,.uvx-intro video.bg::-webkit-media-controls-panel,.uvx-intro video.bg::-webkit-media-controls-overlay-play-button,.uvx-intro video.bg::-webkit-media-controls-start-playback-button{display:none!important;-webkit-appearance:none;opacity:0}
.uvx-intro .shade{position:absolute;inset:0;background:radial-gradient(ellipse 60% 45% at 50% 50%,rgba(var(--uvx-scene-rgb),.68),rgba(var(--uvx-scene-rgb),.28) 70%,rgba(var(--uvx-scene-rgb),.4))}
.uvx-intro .in{position:relative}
.uvx-intro.vid h1{font-size:52px;text-shadow:0 2px 30px rgba(0,0,0,.6)}
#uvx .uvx-intro.vid .go-btn{padding:15px 32px;font-size:15px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
/* F7 */
#uvx.bare .uvx-zones,#uvx.bare .uvx-car,#uvx.bare .uvx-card,#uvx.bare .uvx-cfg,#uvx.bare .uvx-ask,#uvx.bare .uvx-tool:not(.eye){opacity:0;pointer-events:none}
/* F12 : fenêtre native des balises (Fancybox, page extérieure) */
body:not(.uvx-champ-on) .fancybox-container .fancybox-bg{background:rgba(var(--uvx-deep-rgb),.55)!important;backdrop-filter:blur(8px)}
body:not(.uvx-champ-on) .fancybox-container .fancybox-content{border-radius:18px 18px 0 0!important;overflow:hidden}
body:not(.uvx-champ-on) .fancybox-container .fancybox-caption{background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet)!important;text-align:left!important;left:50%!important;right:auto!important;transform:translateX(-50%);
 width:min(800px,92vw)!important;bottom:22px!important;border-radius:0 0 18px 18px;padding:18px 24px 20px!important;box-shadow:0 20px 50px rgba(0,0,0,.35)}
body:not(.uvx-champ-on) .fancybox-container .fancybox-caption::before,body:not(.uvx-champ-on) .fancybox-container .fancybox-caption::after{display:none!important}
body:not(.uvx-champ-on) .fancybox-container .fancybox-caption .title{display:block;font:500 22px var(--uvx-font);margin-bottom:6px;color:var(--uvx-on-sheet)}
body:not(.uvx-champ-on) .fancybox-container .fancybox-caption .txt{font:400 13.5px/1.55 var(--uvx-font);color:var(--uvx-on-sheet)}
body:not(.uvx-champ-on) .fancybox-container .fancybox-caption .txt h3{font-size:14px;font-weight:600;margin:0 0 6px}
body:not(.uvx-champ-on) .fancybox-container .fancybox-button--close{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)!important;border-radius:50%!important;margin:12px!important}
/* F9 */
.uvx-disc{display:none}
@media (max-width:760px){
 #uvx .uvx-zones{top:12px;left:0;right:0;transform:none;flex-direction:column;align-items:center;gap:6px}
 .uvx-disc{display:flex}
 .uvx-zones .uvx-zone{display:none}
 .uvx-zones.open .uvx-zone{display:block}
 .uvx-drop{position:fixed;top:auto;bottom:0;left:0;right:0;transform:none;border-radius:16px 16px 0 0;max-height:55vh;z-index:5;padding:10px 8px 24px}
 .uvx-zone:hover .uvx-drop{display:none}.uvx-zone.open .uvx-drop{display:block}
 #uvx .uvx-step{min-height:44px}
 .uvx-tools{flex-direction:column;top:12px;right:12px}
 .uvx-tool{width:44px;height:44px}
 .uvx-card{left:14px;right:14px;width:auto;bottom:172px}
 .uvx-card h2{font-size:22px}
 .uvx-card p{-webkit-line-clamp:2}
 body:not(.uvx-champ-on) .action-box.my-ui.bottom{bottom:78px!important}
 #uvx-back .uvx-grad{width:100%;height:55%}
 .uvx-car{left:12px;right:12px;transform:none;bottom:14px}
 .uvx-car .mid{flex:1;min-width:0}
 .uvx-car .arr{width:44px;height:52px}
 /* v1.1.0 (Mickaël, 09/10/2026) : sur téléphone, plus de carrousel « Commencer la visite » : le champ de question
    prend sa place en bas ; la carte de contexte se réduit au nom et au chiffre et ne capte plus les touchers. */
 .uvx-car{display:none!important}
 .uvx-ask{left:12px;right:12px;width:auto;transform:none;bottom:14px}
 #uvx .uvx-card{bottom:172px;pointer-events:none}
 /* v1.2.1 (Mickaël) : le bouton « Découvrir » masquait le logo → il se range sous le logo, aligné à gauche */
 #uvx .uvx-zones{top:var(--uvx-logo-b,70px);left:14px;right:auto;align-items:flex-start}
 .uvx-cfg{top:calc(var(--uvx-logo-b,70px) + 54px)}
 .uvx-card p,#uvx .uvx-card .more{display:none!important}
 .uvx-cfg{left:14px;right:70px;width:auto;bottom:auto;top:var(--uvx-logo-b,70px)}
 .uvx-full.on{flex-direction:column;padding:64px 16px 16px;gap:14px}
 .uvx-full .col2{order:-1;position:static;width:100%}
 .uvx-prev{width:100%}
 .uvx-prev .ph{aspect-ratio:16/9}
 .uvx-prev .ph::before{display:none}
 .uvx-prev .tx{position:static;padding:12px 16px 14px}
 .uvx-prev h3{font-size:20px}
 .uvx-prev p{-webkit-line-clamp:2}
 .uvx-full .col1{width:100%;max-height:none;flex:1;min-height:0}
 .uvx-intro h1{font-size:30px;padding:0 20px}
 .uvx-intro.vid h1{font-size:32px}
 #uvx .uvx-ep .uvx-x{right:0!important;top:-44px!important}
}
/* ---- Responsive systématique (exigence 07/10/2026) : tablette et téléphone couché ---- */
/* Tablette (761–1100 px) : les pastilles de zones ne tiennent plus à côté des outils → bouton « Découvrir » ;
   l'encart « même salle, autre configuration » monte sous le logo pour libérer le bas d'écran. */
@media (min-width:761px) and (max-width:1100px){
 #uvx .uvx-zones{top:16px;left:0;right:0;transform:none;flex-direction:column;align-items:center;gap:6px}
 .uvx-disc{display:flex}
 .uvx-zones .uvx-zone{display:none}
 .uvx-zones.open .uvx-zone{display:block}
 .uvx-zone:hover .uvx-drop{display:none}.uvx-zone.open .uvx-drop{display:block}
 #uvx .uvx-step{min-height:44px}
 .uvx-cfg{right:auto;left:20px;bottom:auto;top:var(--uvx-logo-b,90px);width:290px}
 .uvx-card{bottom:150px}
 .uvx-ask{width:min(440px,56vw)}
}
/* Téléphone couché (hauteur ≤ 500 px) : tout se resserre en bandeaux ; la carte de contexte se réduit au nom. */
@media (max-height:500px) and (min-width:500px){
 #uvx .uvx-zones{top:8px;left:0;right:0;transform:none;flex-direction:column;align-items:center;gap:4px}
 .uvx-disc{display:flex}
 .uvx-zones .uvx-zone{display:none}
 .uvx-zones.open .uvx-zone{display:block}
 .uvx-zone:hover .uvx-drop{display:none}.uvx-zone.open .uvx-drop{display:block}
 .uvx-drop{position:fixed;top:auto;bottom:0;left:50%;right:auto;transform:translateX(-50%);width:min(520px,90vw);border-radius:16px 16px 0 0;max-height:80vh;z-index:5}
 .uvx-pill{height:30px}
 .uvx-tools{top:8px;right:8px;gap:4px}
 .uvx-tool{width:34px;height:34px}
 .uvx-car{display:none!important}
 .uvx-card{pointer-events:none}
 .uvx-car .mid{height:40px;min-width:220px}
 .uvx-car .mid span{display:none}
 .uvx-ask{bottom:66px;width:min(380px,46vw)}
 .uvx-ask form{height:34px}
 .uvx-ans{bottom:40px;max-height:calc(100vh - 120px)}
 .uvx-card{left:16px;bottom:auto;top:calc(var(--uvx-logo-b,70px) + 8px);width:min(260px,30vw)}
 .uvx-card h2{font-size:18px}
 .uvx-card p,#uvx .uvx-card .more{display:none}
 .uvx-cfg{right:16px;left:auto;bottom:auto;top:52px;width:240px;padding:10px 12px}
 .uvx-full.on{padding:52px 4vw 12px 3vw}
 .uvx-full .col1{width:52%}
 .uvx-prev{width:min(100%,calc((100vh - 70px) * 1.25))}
 .uvx-prev .ph{aspect-ratio:5/4}
 .uvx-fz{padding:8px 0}.uvx-fz b{font-size:17px}
 .uvx-intro h1,.uvx-intro.vid h1{font-size:30px;margin:6px 0 16px}
 .uvx-modal .uvx-sheet{max-height:88vh;padding:20px 22px}
 .uvx-ep .frame{width:min(560px,70vw)}
 .uvx-prev .eb,.uvx-prev p{display:none}
 .uvx-prev .tx{padding:12px 16px 14px}
 .uvx-prev h3{font-size:20px;margin:0 0 6px}
}
/* ---- Mode « champ seul » : interface MPskin classique + le seul champ de question ----
   Position calculée en JS (champPlace) : centré dans la zone laissée libre par le menu natif, au-dessus de sa barre basse. */
body.uvx-champ-on #uvx > :not(.uvx-ask){display:none!important}
body.uvx-aero-wait .fancybox-container.open-fancybox-pano{opacity:0!important;transition:none!important}
body.uvx-aero-wait .fancybox-container.open-fancybox-pano,body.uvx-aero-wait .fancybox-container.open-fancybox-pano *{pointer-events:none!important}
body .fancybox-container.open-fancybox-pano{transition:opacity .6s ease}
body:not(.uvx-champ-on) .fancybox-container.open-fancybox-pano .fancybox-content{border-radius:0!important}
body.uvx-champ-on #uvx-back,body.uvx-champ-on #uvx-hs,body.uvx-champ-on #uvx-360{display:none!important}
#uvx.uvx-champ .uvx-ask{left:var(--uvx-cl,12px);right:auto;width:var(--uvx-cw,440px);bottom:var(--uvx-cb,72px);transform:none;display:flex;align-items:center;gap:6px;transition:opacity .25s}
#uvx.uvx-champ .uvx-ask form{flex:1;min-width:0}
#uvx .uvx-ask .ceye{display:none}
#uvx.uvx-champ .uvx-ask .ceye{display:flex;align-items:center;justify-content:center;flex:none;width:40px;height:40px;border-radius:50%;padding:0}
#uvx.uvx-champ .uvx-ask .ceye svg{width:18px;height:18px;opacity:.9}
#uvx.uvx-champ .uvx-ask .ceye .off{display:none}
#uvx.uvx-champ .uvx-ask.hid .ceye .on{display:none}
#uvx.uvx-champ .uvx-ask.hid .ceye .off{display:block}
#uvx.uvx-champ .uvx-ask.hid form,#uvx.uvx-champ .uvx-ask.hid .ans{display:none!important}
#uvx.uvx-champ .uvx-ask.cov{opacity:0;pointer-events:none}
#uvx.uvx-champ .uvx-ask.cov *{pointer-events:none!important}
@media (max-height:500px) and (min-width:500px){ #uvx.uvx-champ .uvx-ask .ceye{width:34px;height:34px} }
/* =====================================================================
   v1.3 — interface UniVirtuel « organisateur d'événement » (décision de Mickaël, 10/10/2026)
   Le lieu d'abord : plus de barre de zones, de carrousel ni de colonne d'outils (ils restent dans le DOM, masqués,
   pour le mode « champ seul » et les modules existants). Une barre unique en bas (« dock ») : où je suis · mon
   événement · recherche · Plan · Mon repérage · Salles & espaces. Fiche technique, catalogue, repérage, plan, brief.
   ===================================================================== */
#uvx.v13 .uvx-zones,#uvx.v13 .uvx-car,#uvx.v13 .uvx-tools,#uvx.v13 .uvx-card,#uvx.v13 .uvx-full{display:none!important}
#uvx.v13 #uvx-back .uvx-grad{display:none}
#uvx-back .uvx-top{position:absolute;left:0;top:0;width:560px;max-width:70%;height:220px;background:radial-gradient(ellipse at 0 0,rgba(var(--uvx-scene-rgb),.5),rgba(var(--uvx-scene-rgb),.18) 45%,transparent 72%);pointer-events:none}
body.uvx-bare #uvx-back .uvx-top{opacity:0}
#uvx-back .uvx-floor{position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(to top,rgba(var(--uvx-scene-rgb),.5),rgba(var(--uvx-scene-rgb),.14) 55%,transparent);transition:opacity .4s}
body.uvx-bare #uvx-back .uvx-floor{opacity:0}
#uvx .v-svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
#uvx .v-eb{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--uvx-accent-tx);font-weight:600}
#uvx .v-panel{background:rgba(var(--uvx-panel-rgb),.96);color:var(--uvx-fg);box-shadow:0 30px 80px rgba(0,0,0,.45);pointer-events:auto}
#uvx .v-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 18px;border-radius:14px;font-size:13.5px;font-weight:600;background:var(--uvx-btn2)!important;border:1px solid var(--uvx-btn2-bd)!important;color:var(--uvx-on-btn2,var(--uvx-fg));text-decoration:none;white-space:nowrap;color:var(--uvx-on-btn2)}
#uvx .v-btn.p{border-color:transparent!important;background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
#uvx .v-btn.on{background:rgba(var(--uvx-accent-rgb),.22)!important;color:var(--uvx-accent-tx)}
#uvx .v-x{position:absolute;top:18px;right:18px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(var(--uvx-fg-rgb),.1)!important;font-size:18px;z-index:3}
#uvx .v-badge{display:inline-grid;place-items:center;min-width:20px;height:20px;border-radius:10px;background:var(--uvx-accent);color:var(--uvx-on-accent);font-size:11px;font-weight:700;padding:0 6px}
#uvx .v-badge:empty{display:none}
#uvx .v-dot{width:7px;height:7px;border-radius:50%;background:var(--uvx-accent);flex:none;box-shadow:0 0 0 4px rgba(var(--uvx-accent-rgb),.2)}
/* coin haut droit : seulement ce qui sert à tout moment */
#uvx .v-corner{position:absolute;top:22px;right:22px;display:flex;gap:8px;pointer-events:auto}
#uvx .v-corner button{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;padding:0}
#uvx .v-corner button.off{opacity:.6}
/* v1.5.12 (demande de Mickaël, 13/10/2026) : l'œil « Masquer l'interface » revient, dans le coin — seul lui reste visible */
#uvx.v13 .v-dock,#uvx.v13 .v-cap,#uvx.v13 .v-pop,#uvx.v13 .v-corner button{transition:opacity .4s}
#uvx.v13.bare .v-dock,#uvx.v13.bare .v-cap,#uvx.v13.bare .v-pop,#uvx.v13.bare .v-dim,#uvx.v13.bare .v-panel,#uvx.v13.bare .v-plan,#uvx.v13.bare .uvx-ans,#uvx.v13.bare .v-corner button:not(.eye){opacity:0!important;pointer-events:none!important}
#uvx.v13.bare .v-corner button.eye{opacity:.85}
#uvx .v-corner .lng{position:relative;font:600 12px/1 var(--uvx-font);letter-spacing:.06em;color:var(--uvx-fg)}
#uvx .v-lngs{position:absolute;top:46px;left:50%;transform:translateX(-50%);display:none;flex-direction:column;gap:4px;padding:6px;border-radius:14px;z-index:3}
#uvx .v-lngs.on{display:flex}
#uvx .v-lngs button{width:40px;height:32px;border-radius:10px;font:600 12px/1 var(--uvx-font);color:var(--uvx-fg);background:rgba(var(--uvx-fg-rgb),.08)}
#uvx .v-lngs button:hover{background:rgba(var(--uvx-fg-rgb),.18)}
/* légende de l'espace, au-dessus du dock */
#uvx .v-cap{position:absolute;left:50%;bottom:108px;transform:translateX(-50%);width:min(720px,80vw);text-align:center;color:#fff;transition:opacity .6s,transform .6s;pointer-events:none}
#uvx .v-cap.hide{opacity:0;transform:translate(-50%,8px)}
#uvx .v-cap .v-eb{color:var(--uvx-accent-scene)}
#uvx .v-cap h2{margin:6px 0 0;font-size:34px;font-weight:300;letter-spacing:.01em;line-height:1.15;text-shadow:0 2px 16px rgba(0,0,0,.55)}
#uvx .v-cap p{margin:8px auto 0;max-width:600px;font-size:14px;line-height:1.45;text-shadow:0 1px 10px rgba(0,0,0,.65);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#uvx .v-cap button{pointer-events:auto;margin-top:10px;background:none!important;padding:0 0 3px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#fff;border-bottom:1px solid var(--uvx-accent)!important;text-shadow:0 1px 8px rgba(0,0,0,.6)}
/* dock */
#uvx .v-dock .v-here.inert{cursor:default}
#uvx .v-dock{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);height:60px;width:clamp(600px,calc(100vw - 540px),1000px);border-radius:30px;display:flex;align-items:center;padding:0 8px 0 10px;pointer-events:auto;box-shadow:0 20px 50px rgba(0,0,0,.3);background:rgba(var(--uvx-panel-rgb),.82)!important}
#uvx .v-here{flex:none;display:flex;align-items:center;gap:12px;height:44px;padding:0 16px 0 12px;border-radius:22px;background:none;max-width:260px;text-align:left}
#uvx .v-here:hover{background:rgba(var(--uvx-fg-rgb),.07)!important}
#uvx .v-here span.t{display:block;min-width:0}
#uvx .v-here b{display:block;font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#uvx .v-here i{display:block;font-style:normal;font-size:11px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#uvx .v-sep{width:1px;height:30px;background:rgba(var(--uvx-fg-rgb),.14);flex:none}
#uvx .v-ctx{flex:none;height:36px;padding:0 14px;border-radius:18px;background:var(--uvx-btn2)!important;border:1px solid var(--uvx-btn2-bd)!important;font-size:12px;font-weight:600;white-space:nowrap;margin-left:10px;color:var(--uvx-on-btn2)}
#uvx .v-dock .uvx-ask{position:static!important;transform:none;width:auto;flex:1;min-width:0;bottom:auto;left:auto}
#uvx .v-dock .uvx-ask form{height:44px;background:none!important;border:0!important;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0 4px 0 14px}
#uvx .v-dock .uvx-ask input{font-size:14px;text-overflow:ellipsis}
#uvx .v-dock .uvx-ask .send{display:none}
#uvx .v-act{flex:none;display:flex;gap:6px}
#uvx .v-act button{height:44px;border-radius:22px;display:flex;align-items:center;gap:8px;padding:0 16px;font-size:13px;font-weight:500;background:var(--uvx-btn2)!important;border:1px solid var(--uvx-btn2-bd)!important;white-space:nowrap;color:var(--uvx-on-btn2)}
#uvx .v-act button.main{border-color:transparent!important;background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
/* v1.5.11 (Mickaël) : bouton du panneau ouvert MIS EN AVANT (anneau à la couleur du texte de l'interface), plus jamais grisé ; fond d'origine conservé quelle que soit la charte */
#uvx .v-act button.on{box-shadow:0 0 0 2px rgba(var(--uvx-fg-rgb),.9),0 4px 14px rgba(0,0,0,.25);font-weight:600}
/* v1.5.11 (Mickaël) : barres de défilement visibles mais aux couleurs de la charte (fines, arrondies) */
@supports (-moz-appearance:none){#uvx *{scrollbar-width:thin;scrollbar-color:rgba(var(--uvx-fg-rgb),.35) transparent}}   /* Firefox ; Chrome et Safari prennent les règles -webkit (toujours visibles, aussi sur Mac) */
#uvx ::-webkit-scrollbar{width:6px;height:6px}
#uvx ::-webkit-scrollbar-track{background:transparent}
#uvx ::-webkit-scrollbar-thumb{background:rgba(var(--uvx-fg-rgb),.35);border-radius:3px}
#uvx ::-webkit-scrollbar-thumb:hover{background:rgba(var(--uvx-fg-rgb),.55)}
/* bulle de réponse et résultats de recherche : au-dessus du dock */
#uvx .v-pop{position:absolute;left:50%;bottom:98px;transform:translateX(-50%);width:min(860px,calc(100vw - 48px));pointer-events:none;z-index:2}
#uvx .v-pop .ans{position:relative;left:auto;right:auto;bottom:auto;pointer-events:auto;background:rgba(var(--uvx-panel-rgb),.96)!important;border-radius:22px;padding:20px 22px 18px;font-size:14px;max-height:min(56vh,480px);box-shadow:0 30px 80px rgba(0,0,0,.45)}
#uvx .v-pop .ans .close{top:12px;right:14px}
#uvx .v-fd .lead{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-right:30px}
#uvx .v-fd .lead h3{margin:0;font-weight:300;font-size:22px}
#uvx .v-fd .lead span{font-size:12px;opacity:.6}
#uvx .v-rooms{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:14px}
#uvx .v-room{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;width:100%;text-align:left;padding:0;border-radius:16px;overflow:hidden;background:var(--uvx-card)!important;border:1px solid var(--uvx-card-bd)!important}
#uvx .v-room .im{display:block;height:120px;background:rgba(var(--uvx-fg-rgb),.06) center/cover no-repeat}
#uvx .v-room .tx{padding:11px 14px 13px}
#uvx .v-room .t{display:block;font-size:15px;font-weight:500}
#uvx .v-room .c{display:block;margin-top:6px;font-size:13px}
#uvx .v-room .c b{color:var(--uvx-accent-tx);font-size:20px;font-weight:500;margin-right:4px}
#uvx .v-room .m{display:block;font-size:11.5px;opacity:.6;margin-top:3px}
#uvx .v-fd .note{margin-top:14px;padding-top:12px;border-top:1px solid rgba(var(--uvx-fg-rgb),.1);font-size:12.5px;opacity:.8;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
#uvx .v-fd .note a,#uvx .v-fd .note button{color:var(--uvx-accent-tx);background:none!important;padding:0;font-size:12.5px;text-decoration:none}
/* fiche technique */
#uvx .v-ft{position:absolute;right:24px;top:84px;bottom:var(--v-db,100px);width:min(430px,calc(100vw - 48px));border-radius:24px;overflow:hidden;display:none;flex-direction:column;z-index:2}
#uvx .v-ft.on{display:flex}
#uvx .v-ft .v-x{background:rgba(0,0,0,.42)!important;color:#fff}
#uvx .v-ft .ph{height:200px;flex:none;background:rgba(var(--uvx-fg-rgb),.06) center/cover no-repeat;position:relative}
#uvx .v-ft .ph.none{height:0}
#uvx .v-ft .fit{position:absolute;left:16px;bottom:14px;font-size:12px;font-weight:600;padding:7px 12px;border-radius:14px;background:var(--uvx-accent);color:var(--uvx-on-accent)}
#uvx .v-ft .bd{padding:20px 24px 22px;flex:1;min-height:0;display:flex;flex-direction:column}
#uvx .v-ft .sc{flex:1;min-height:0;overflow:auto;margin-right:-8px;padding-right:8px}
#uvx .v-ft h2{margin:8px 34px 4px 0;font-weight:300;font-size:28px;line-height:1.15}
#uvx .v-ft .meta{font-size:12.5px;opacity:.72}
#uvx .v-ft table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}
#uvx .v-ft td{padding:8px 0;border-bottom:1px solid rgba(var(--uvx-fg-rgb),.09)}
#uvx .v-ft td:last-child{text-align:right;font-weight:600}
#uvx .v-ft tr.ok td{color:var(--uvx-accent-tx)}
#uvx .v-ft .tx{font-size:13px;line-height:1.55;opacity:.85;margin-top:12px}
#uvx .v-ft .tx h3{font-size:14px;font-weight:600;margin:0 0 6px}
#uvx .v-ft .tx p{margin:0 0 8px}
#uvx .v-ft .add{display:flex;gap:10px;margin-top:14px;flex:none}
#uvx .v-ft .add{flex-wrap:wrap}
#uvx .v-ft .add .v-btn{flex:1}
#uvx .v-ft .add .v-btn{flex:1 1 auto;padding:0 12px}
@media (max-height:800px) and (min-width:761px){#uvx .v-ft .ph{height:150px}}
#uvx .v-ft .exp{display:none}
#uvx .v-ft .sc.ovf{-webkit-mask-image:linear-gradient(#000 calc(100% - 46px),transparent);mask-image:linear-gradient(#000 calc(100% - 46px),transparent)}
/* v1.5.6 (Mickaël) : halo battant sur « Y aller », même rythme que les points de la vue aérienne */
@keyframes uvxGoHalo{0%{box-shadow:0 0 0 0 rgba(255,255,255,.7)}60%{box-shadow:0 0 0 12px rgba(255,255,255,0)}100%{box-shadow:0 0 0 0 rgba(255,255,255,0)}}
/* v1.5.15 : halo à la couleur du texte de la fenêtre (contraste garanti quelle que soit la charte), aussi sur « Autres espaces » (demande de Mickaël) */
@keyframes uvxFtHalo{0%{box-shadow:0 0 0 0 rgba(var(--uvx-fg-rgb),.6)}60%{box-shadow:0 0 0 12px rgba(var(--uvx-fg-rgb),0)}100%{box-shadow:0 0 0 0 rgba(var(--uvx-fg-rgb),0)}}
#uvx .v-ft .add .v-btn.goto,#uvx .v-ft .add .v-btn.more{animation:uvxFtHalo 2.2s cubic-bezier(.25,.6,.3,1) infinite}
#uvx .v-ft .add .v-btn.more:hover{animation:none}
#uvx .v-ft .add .v-btn.goto:hover{animation:none}
@media (prefers-reduced-motion:reduce){#uvx .v-ft .add .v-btn.goto,#uvx .v-ft .add .v-btn.more{animation:none}}
/* catalogue « Salles & espaces » */
#uvx .v-cat{position:absolute;left:32px;right:32px;top:72px;bottom:0;border-radius:26px 26px 0 0;padding:28px 36px 0;display:none;flex-direction:column;z-index:3}
#uvx .v-cat.on{display:flex}
#uvx .v-cat .hd{display:flex;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-right:44px}
#uvx .v-cat h1{margin:0;font-weight:300;font-size:30px}
#uvx .v-cat .sub{font-size:13px;opacity:.65;margin-top:6px}
#uvx .v-finder{margin-left:auto;display:flex;align-items:center;gap:8px;padding:6px 6px 6px 16px;border-radius:30px;background:rgba(var(--uvx-fg-rgb),.08);font-size:13px}
#uvx .v-finder input{width:64px;height:34px;border-radius:17px;border:0!important;background:rgba(var(--uvx-fg-rgb),.12)!important;color:var(--uvx-fg);font:600 13px var(--uvx-font);text-align:center;outline:0;box-shadow:none!important;padding:0}
#uvx .v-finder select{height:34px;border-radius:17px;border:0;background:rgba(var(--uvx-fg-rgb),.12);color:var(--uvx-fg);font:600 13px var(--uvx-font);padding:0 10px;outline:0}
#uvx .v-finder select option{color:#222}
#uvx .v-finder .f1{white-space:nowrap}
#uvx .v-finder .br{display:none}
#uvx .v-cat{background:rgb(var(--uvx-panel-rgb))!important}
#uvx .v-finder button{height:34px;padding:0 16px;border-radius:17px;background:var(--uvx-accent)!important;color:var(--uvx-on-accent);font-weight:600}
#uvx .v-tabs{display:flex;gap:8px;margin:22px 0 18px;overflow-x:auto;scrollbar-width:none;flex:none}
#uvx .v-tabs::-webkit-scrollbar{display:none}
#uvx .v-tabs button{flex:none;font-size:13px;height:38px;padding:0 16px;border-radius:19px;background:none!important;border:1px solid rgba(var(--uvx-fg-rgb),.2)!important}
#uvx .v-tabs button.on{background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet);border-color:var(--uvx-sheet)!important;font-weight:600}
#uvx .v-grid{flex:1;min-height:0;overflow:auto;padding-bottom:28px}
#uvx .v-grid .grp{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;opacity:.55;margin:18px 0 10px}
#uvx .v-grid .grp:first-child{margin-top:0}
#uvx .v-grid .row{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px}
#uvx .v-card{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;width:100%;text-align:left;padding:0;border-radius:18px;overflow:hidden;background:var(--uvx-card)!important;border:1px solid var(--uvx-card-bd)!important;transition:transform .2s}
#uvx .v-card:hover{transform:translateY(-2px)}
#uvx .v-card .im{height:150px;background:rgba(var(--uvx-fg-rgb),.07) center/cover no-repeat;position:relative;display:block}
#uvx .v-card .im i{position:absolute;left:10px;bottom:10px;font-style:normal;font-size:11px;font-weight:600;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.5);color:#fff}
#uvx .v-card .im em{position:absolute;right:10px;top:10px;font-style:normal;font-size:11px;font-weight:700;width:24px;height:24px;border-radius:12px;display:grid;place-items:center;background:var(--uvx-accent);color:var(--uvx-on-accent)}
#uvx .v-card .tx{display:block;padding:12px 14px 14px}
#uvx .v-card .t{display:block;font-size:15px;font-weight:500}
#uvx .v-card .s{display:block;font-size:12px;opacity:.6;margin-top:4px}
#uvx .v-card .k{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}
#uvx .v-card .k span{font-size:11px;padding:4px 9px;border-radius:10px;background:rgba(var(--uvx-fg-rgb),.1)}
#uvx .v-card.dim{opacity:.32}
/* Mon repérage */
#uvx .v-rep{position:absolute;right:24px;top:84px;bottom:var(--v-db,100px);width:min(460px,calc(100vw - 48px));border-radius:24px;padding:24px 26px;display:none;flex-direction:column;z-index:2}
#uvx .v-rep.on{display:flex}
#uvx .v-rep h2{margin:8px 0 4px;font-weight:300;font-size:26px}
#uvx .v-rep .sum{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 16px}
#uvx .v-rep .sum span{font-size:12px;padding:6px 11px;border-radius:12px;background:rgba(var(--uvx-fg-rgb),.1)}
#uvx .v-rep .ls{flex:1;min-height:0;overflow:auto}
#uvx .v-ri{display:flex;gap:12px;align-items:center;padding:10px;border-radius:16px;background:var(--uvx-card);border:1px solid var(--uvx-card-bd);margin-bottom:10px}
#uvx .v-ri .im{display:block;width:74px;height:58px;border-radius:12px;background:rgba(var(--uvx-fg-rgb),.08) center/cover no-repeat;flex:none}
#uvx .v-ri .go{flex:1;min-width:0;text-align:left;background:none!important;padding:0}
#uvx .v-ri .t{display:block;font-size:14.5px;font-weight:500}
#uvx .v-ri .c{display:block;font-size:11.5px;opacity:.62;margin-top:3px}
#uvx .v-ri .x{background:none!important;opacity:.55;font-size:18px;padding:4px 8px}
#uvx .v-rep .empty{font-size:13.5px;line-height:1.55;opacity:.75}
#uvx .v-rep .foot{margin-top:12px}
#uvx .v-rep .foot .v-btn{width:100%;height:52px;font-size:14.5px}
#uvx .v-rep .foot .v-tocat{display:flex;align-items:center;justify-content:center;gap:10px}
#uvx .v-rep .foot .v-more{display:block;margin:12px auto 0;background:none!important;border:0;color:var(--uvx-fg);font-size:13px;opacity:.8;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
#uvx .v-rep .foot .s{text-align:center;font-size:11.5px;opacity:.6;margin-top:10px}
/* brief d'entrée */
#uvx .v-brief{position:absolute;inset:0;display:none;place-items:center;background:rgba(var(--uvx-scene-rgb),.35);pointer-events:auto;z-index:5}
#uvx .v-brief.on{display:grid}
#uvx .v-brief .in{position:relative;width:min(620px,calc(100vw - 32px));border-radius:26px;padding:32px 36px 28px}
#uvx .v-brief h1{margin:10px 0 6px;font-weight:300;font-size:30px}
#uvx .v-brief .sub{font-size:13.5px;opacity:.75;line-height:1.5}
#uvx .v-brief label{display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.65;margin:22px 0 10px}
#uvx .v-num{display:flex;align-items:center;gap:12px}
#uvx .v-num .box{display:flex;align-items:center;width:220px;height:52px;border-radius:16px;background:rgba(var(--uvx-fg-rgb),.08);overflow:hidden}
#uvx .v-num button{width:52px;height:52px;font-size:22px;font-weight:300;background:none!important}
#uvx .v-num input{flex:1;min-width:0;height:52px;text-align:center;font:500 22px var(--uvx-font);background:none!important;border:0!important;color:var(--uvx-fg);outline:0;box-shadow:none!important;padding:0}
#uvx .v-num span{font-size:12px;opacity:.6}
#uvx .v-fmt{display:flex;flex-wrap:wrap;gap:8px}
#uvx .v-fmt button{font-size:13px;height:40px;padding:0 16px;border-radius:20px;background:none!important;border:1px solid rgba(var(--uvx-fg-rgb),.2)!important}
#uvx .v-fmt button.on{background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet);border-color:var(--uvx-sheet)!important;font-weight:600}
#uvx .v-brief .btns{display:flex;align-items:center;gap:16px;margin-top:28px;flex-wrap:wrap}
#uvx .v-brief .free{background:none!important;padding:0 0 2px;font-size:13px;opacity:.8;border-bottom:1px solid rgba(var(--uvx-fg-rgb),.35)!important}
#uvx .v-brief .note{margin-left:auto;font-size:11px;opacity:.5}
/* v1.5.8 : hébergement (bascule) */
#uvx .v-num{flex-wrap:wrap}
#uvx .v-heb{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 16px;border-radius:16px;font-size:13px;background:none!important;border:1px solid rgba(var(--uvx-fg-rgb),.2)!important;color:var(--uvx-fg)}
#uvx .v-heb svg{width:20px;height:20px;flex:none}
#uvx .v-num .v-heb{width:auto;font-size:13px;font-weight:400}#uvx .v-num .v-heb.on{font-weight:600}
#uvx .v-heb.on{background:var(--uvx-sheet)!important;color:var(--uvx-on-sheet);border-color:var(--uvx-sheet)!important;font-weight:600}
#uvx .v-brief .sub-m{display:none}
/* v1.5.8 : dates de la demande de proposition */
#uvx .v-dates{display:none;margin:4px 0 12px}
#uvx .v-dates.on{display:block}
#uvx .v-dates .t{font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.65;margin-bottom:8px}
#uvx .v-dates .row{display:flex;gap:10px}
#uvx .v-dates .row label{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;font-size:11.5px;opacity:.9}
#uvx .v-dates input[type=date]{width:100%;min-width:0;height:44px;border-radius:12px;border:0!important;background:rgba(var(--uvx-fg-rgb),.1)!important;color:var(--uvx-fg);font:500 14px var(--uvx-font);padding:0 10px;box-sizing:border-box;-webkit-appearance:none;appearance:none;outline:0}
#uvx .v-dates .fx{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12.5px;opacity:.85;cursor:pointer}
#uvx .v-dates .fx input{width:16px;height:16px;margin:0;accent-color:var(--uvx-sheet)}
#uvx .v-dates .soc{display:flex;flex-direction:column;gap:4px;font-size:11.5px;opacity:.9;margin-top:10px}
#uvx .v-dates .soc input{width:100%;min-width:0;height:44px;border-radius:12px;border:0!important;background:rgba(var(--uvx-fg-rgb),.1)!important;color:var(--uvx-fg);font:500 14px var(--uvx-font);padding:0 12px;box-sizing:border-box;-webkit-appearance:none;appearance:none;outline:0}
@media (max-width:760px){
 #uvx .v-brief{place-items:end center;padding:10px 0}
 #uvx .v-brief .in{width:calc(100vw - 20px);max-height:calc(100% - 20px);overflow:auto;padding:18px 18px 0;box-sizing:border-box;border-radius:22px;-webkit-overflow-scrolling:touch}
 #uvx .v-brief .v-eb{font-size:10.5px}
 #uvx .v-brief h1{font-size:24px;margin:6px 0 2px;line-height:1.15}
 #uvx .v-brief .sub{display:none}#uvx .v-brief .sub-m{display:block;font-size:12.5px;opacity:.75}
 #uvx .v-brief label{margin:14px 0 7px;font-size:10.5px}
 #uvx .v-num{gap:8px}
 #uvx .v-num .box{width:auto;flex:1 1 0;min-width:120px;height:44px;border-radius:13px}
 #uvx .v-num button{width:40px;height:44px;font-size:20px}
 #uvx .v-num input{height:44px;font-size:19px}
 #uvx .v-num .v-heb{height:44px;padding:0 12px;border-radius:13px;font-size:12.5px;flex:0 0 auto}
 #uvx .v-num span{order:3;flex-basis:100%;font-size:10.5px;margin-top:-2px}
 #uvx .v-fmt{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 #uvx .v-fmt button{height:auto;min-height:38px;padding:6px 8px;font-size:12.5px;line-height:1.15;border-radius:13px;white-space:normal;text-align:center}
 #uvx .v-brief .btns{position:sticky;bottom:0;margin:14px -18px 0;padding:12px 18px 16px;gap:14px;flex-wrap:nowrap;background:rgba(var(--uvx-panel-rgb),.98)}
 #uvx .v-brief .btns .go{flex:1;height:46px;padding:0 10px}
 #uvx .v-brief .free{white-space:nowrap;font-size:12.5px}
 #uvx .v-brief .note{display:none}
}
/* plan de niveau */
#uvx .v-plan{position:absolute;left:32px;right:32px;top:72px;bottom:var(--v-db,100px);border-radius:26px;background:#f4f1ec;color:#222;display:none;overflow:hidden;z-index:3;pointer-events:auto;box-shadow:0 30px 80px rgba(0,0,0,.45)}
#uvx .v-plan.on{display:block}
#uvx .v-plan .lv{position:absolute;left:24px;top:22px;display:flex;gap:8px;z-index:2;flex-wrap:wrap;right:40%}
#uvx .v-plan .lv button{font-size:13px;height:38px;padding:0 16px;border-radius:19px;background:#fff!important;color:#333;border:1px solid rgba(0,0,0,.14)!important}
#uvx .v-plan .lv button.on{background:var(--uvx-panel)!important;color:var(--uvx-fg);border-color:var(--uvx-panel)!important;font-weight:600}
#uvx .v-plan .ttl{position:absolute;right:76px;top:20px;text-align:right;z-index:2}
#uvx .v-plan .ttl b{display:block;font-weight:400;font-size:22px;color:var(--uvx-panel)}
#uvx .v-plan .ttl span{font-size:12px;color:#666}
#uvx .v-plan .stage{position:absolute;left:24px;right:24px;top:76px;bottom:46px;display:grid;place-items:center}
#uvx .v-plan .wrap{position:relative;max-width:100%;max-height:100%}
#uvx .v-plan .wrap img{display:block;max-width:100%;max-height:calc(100vh - 340px);width:auto;height:auto}
#uvx .v-plan .pt{position:absolute;transform:translate(-50%,-50%);width:16px;height:16px;border-radius:50%;padding:0;background:var(--uvx-panel)!important;border:3px solid #fff!important;box-shadow:0 3px 10px rgba(0,0,0,.3)}
#uvx .v-plan .pt span{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:600;padding:5px 10px;border-radius:10px;background:var(--uvx-panel);color:var(--uvx-fg);opacity:0;transition:opacity .2s;pointer-events:none}
#uvx .v-plan .pt:hover span,#uvx .v-plan .pt.here span{opacity:1}
#uvx .v-plan .pt.here{width:20px;height:20px;background:var(--uvx-accent)!important;box-shadow:0 0 0 6px rgba(var(--uvx-accent-rgb),.3),0 3px 10px rgba(0,0,0,.3)}
/* v1.5.13 (demande de Mickaël, 13/10/2026) : halo battant sur tous les repères des plans, à la couleur de la charte (le fond du plan est clair) */
@keyframes uvxPlanHalo{0%{box-shadow:0 0 0 0 rgba(var(--uvx-panel-rgb),.8)}70%{box-shadow:0 0 0 14px rgba(var(--uvx-panel-rgb),0)}100%{box-shadow:0 0 0 0 rgba(var(--uvx-panel-rgb),0)}}
#uvx .v-plan .pt::after{content:'';position:absolute;left:-3px;top:-3px;right:-3px;bottom:-3px;border-radius:50%;pointer-events:none;animation:uvxPlanHalo 2.2s ease-out infinite}
/* v1.5.14 : lien direct vers un espace — la popup d'entrée MPskin reste invisible le temps qu'on la referme */
html.uvx-deep .fancybox-container.open-fancybox-pano,html.uvx-deep .fancybox-container:has(iframe[src*="/pano/"]){opacity:0!important;pointer-events:none!important}
#uvx .v-plan .pt:hover::after{animation:none}
@media (prefers-reduced-motion:reduce){#uvx .v-plan .pt::after{animation:none}}
#uvx .v-plan .leg{position:absolute;left:24px;bottom:16px;font-size:12px;color:#555}
#uvx .v-plan .v-x{background:rgba(0,0,0,.06)!important;color:#222}
#uvx .v-card .im,#uvx .v-room .im,#uvx .v-ri .im{overflow:hidden;position:relative}
#uvx .v-card .im img,#uvx .v-room .im img,#uvx .v-ri .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#uvx .v-card .im i,#uvx .v-card .im em{z-index:1}
#uvx .v-dim{position:absolute;inset:0;background:rgba(var(--uvx-scene-rgb),.4);display:none;pointer-events:auto;z-index:1}
#uvx .v-dim.on{display:block}
#uvx.v13 .uvx-cfg{right:auto;left:24px;bottom:auto;top:var(--uvx-logo-b,90px)}
@media (max-width:1380px){ #uvx .v-act button:not(.main) .l{display:none} #uvx .v-act button:not(.main){padding:0 13px} }
/* accueil v1.3 : le lieu plein écran, le texte en bas à gauche, pas de pastille centrale */
#uvx .uvx-intro.v13i{place-items:end start;text-align:left;backdrop-filter:blur(6px) brightness(.9);-webkit-backdrop-filter:blur(6px) brightness(.9)}
#uvx .uvx-intro.v13i.vid{backdrop-filter:none;-webkit-backdrop-filter:none}
#uvx .uvx-intro.v13i .shade{background:linear-gradient(to top,rgba(var(--uvx-scene-rgb),.85),rgba(var(--uvx-scene-rgb),.35) 45%,rgba(var(--uvx-scene-rgb),.05) 75%),linear-gradient(to right,rgba(var(--uvx-scene-rgb),.45),transparent 60%)}
#uvx .uvx-intro.v13i::before{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(var(--uvx-scene-rgb),.8),transparent 55%);pointer-events:none}
#uvx .uvx-intro.v13i.vid::before{display:none}
#uvx .uvx-intro.v13i .in{margin:0 0 72px 64px;max-width:min(760px,calc(100vw - 64px))}
#uvx .uvx-intro.v13i .eb{font-size:11px;letter-spacing:.22em;font-weight:600}
#uvx .uvx-intro.v13i h1{font-size:56px;font-weight:300;line-height:1.05;margin:14px 0 18px;letter-spacing:-.01em}
#uvx .uvx-intro.v13i .figs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:28px}
#uvx .uvx-intro.v13i .figs span{font-size:13px;padding:7px 14px;border-radius:16px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#uvx .uvx-intro.v13i .btns{display:flex;gap:12px;flex-wrap:wrap}
#uvx .uvx-intro.v13i .go-btn{height:52px;padding:0 26px;border-radius:14px;font-size:14.5px;font-weight:600;box-shadow:none}
#uvx .uvx-intro.v13i .go-btn.rep{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)}
#uvx .uvx-intro.v13i .go-btn.free{background:rgba(255,255,255,.14)!important;color:#fff;border:1px solid rgba(255,255,255,.35)!important}
#uvx .uvx-intro.v13i .go-btn.free:only-child{background:var(--uvx-accent)!important;color:var(--uvx-on-accent);border:0!important}
/* v1.5 : même bloc posé sur la vue aérienne d'accueil (hors #uvx : il vit dans la popup MPskin). Vue nette, points cliquables. */
.uvx-aacc{position:absolute;inset:0;z-index:99994;pointer-events:none;display:grid;place-items:end start;text-align:left;font-family:var(--uvx-font);color:#fff;opacity:0;transition:opacity .9s ease}
.uvx-aacc.on{opacity:1}.uvx-aacc.go{opacity:0;transition:opacity .6s ease}
.uvx-aacc *{box-sizing:border-box}
/* v1.5.24 : plus de voile sur toute l'image (demande de Mickaël) — un halo sombre limité au bloc titre + boutons */
.uvx-aacc{overflow:hidden}
.uvx-aacc .in{isolation:isolate}
.uvx-aacc .in::before{content:'';position:absolute;inset:-70px -110px -60px -110px;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(var(--uvx-scene-rgb),.55),rgba(var(--uvx-scene-rgb),.28) 55%,transparent)}
.uvx-aacc .eb{text-shadow:0 1px 2px rgba(0,0,0,.35),0 2px 24px rgba(0,0,0,.45)}
.uvx-aacc .in{position:relative;pointer-events:auto;margin:0 0 72px 64px;max-width:min(760px,calc(100vw - 64px))}
.uvx-aacc .eb{font-size:11px;letter-spacing:.22em;font-weight:600;text-transform:uppercase;color:var(--uvx-accent-scene)}
.uvx-aacc h1{font:300 56px/1.05 var(--uvx-font)!important;margin:14px 0 18px!important;padding:0!important;letter-spacing:-.01em;color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.35),0 2px 24px rgba(0,0,0,.45);text-transform:none!important}
.uvx-aacc .figs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:28px}
.uvx-aacc .figs span{font-size:13px;line-height:1.3;padding:7px 14px;border-radius:16px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.uvx-aacc .btns{display:flex;gap:12px;flex-wrap:wrap}
.uvx-aacc .go-btn{height:52px;padding:0 26px;border-radius:14px;font:600 14.5px var(--uvx-font)!important;cursor:pointer;border:0;box-shadow:none;margin:0;text-transform:none!important;letter-spacing:normal}
.uvx-aacc .go-btn.rep{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)!important}
.uvx-aacc .go-btn.free{background:rgba(255,255,255,.14)!important;color:#fff!important;border:1px solid rgba(255,255,255,.35)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.uvx-aacc .pl-lnk{display:inline-block;margin:18px 0 0;background:none!important;border:0!important;border-bottom:1px solid var(--uvx-accent)!important;border-radius:0;padding:0 0 4px;color:#fff!important;font:600 11.5px var(--uvx-font)!important;letter-spacing:.16em;text-transform:uppercase!important;cursor:pointer;box-shadow:none;text-shadow:0 1px 8px rgba(0,0,0,.5)}
.uvx-aacc .pl-lnk:hover{border-bottom-color:#fff!important}
.uvx-intro .pl-lnk{display:inline-block;margin:18px 0 0;background:none!important;border:0!important;border-bottom:1px solid var(--uvx-accent)!important;border-radius:0;padding:0 0 4px;color:#fff!important;font:600 11.5px var(--uvx-font)!important;letter-spacing:.16em;text-transform:uppercase!important;cursor:pointer;box-shadow:none;text-shadow:0 1px 8px rgba(0,0,0,.5);pointer-events:auto}
.uvx-intro .pl-lnk:hover{border-bottom-color:#fff!important}
@media (hover:none),(max-width:760px){.uvx-intro .pl-lnk{display:none!important}}
@media (hover:none),(max-width:760px){.uvx-aacc .pl-lnk{display:none!important}}
.uvx-aacc .go-btn.free:only-child{background:var(--uvx-accent)!important;color:var(--uvx-on-accent)!important;border:0!important}
/* v1.5.1 (Mickaël) : écrans tactiles — seulement le nom du lieu et les deux boutons, la vue aérienne reste dégagée */
@media (hover:none){.uvx-aacc .eb,.uvx-aacc .figs{display:none}.uvx-aacc h1{margin-top:0!important}
 /* centré quand il ne reste que le titre et les boutons (Mickaël, 11/10/2026) */
 .uvx-aacc{place-items:end center;text-align:center}.uvx-aacc .in{margin-left:auto;margin-right:auto;width:min(760px,calc(100% - 36px))}.uvx-aacc .btns{justify-content:center}
 .uvx-aacc .in::before{inset:-50px -40px -40px -40px}}
/* tablette */
@media (min-width:761px) and (max-width:1100px){
 #uvx .v-dock{width:calc(100vw - 48px)}
 #uvx .v-act button .l{display:none}
 #uvx .v-act button{padding:0 13px}
 #uvx .v-here{max-width:190px}
 #uvx .v-rooms{grid-template-columns:repeat(2,1fr)}
 #uvx .v-cat{left:16px;right:16px;padding:24px 22px 0}
 #uvx .v-plan{left:16px;right:16px}
}
/* téléphone : voir le lieu et ses espaces, vite — nom de l'espace, recherche, Salles & espaces */
@media (max-width:760px){
 #uvx .uvx-intro.v13i .in{margin:0 18px 34px 18px}
 #uvx .uvx-intro.v13i h1{font-size:34px}
 #uvx .uvx-intro.v13i .btns{flex-direction:column}
 #uvx .uvx-intro.v13i .go-btn{width:100%}
 .uvx-aacc .in{margin:0 18px 34px 18px}
 .uvx-aacc h1{font-size:34px!important}
 .uvx-aacc .btns{flex-direction:column}
 .uvx-aacc .go-btn{width:100%;height:46px}
 .uvx-aacc h1{font-size:30px!important;margin:0 0 14px!important}
 .uvx-aacc .in{margin:0 18px 26px 18px}
 .uvx-aacc .btns{gap:8px}
 #uvx .v-corner{top:12px;right:12px;flex-direction:column}
 #uvx .v-corner button{width:40px;height:40px}
 #uvx .v-cap{bottom:150px;width:calc(100vw - 32px)}
 #uvx .v-cap h2{font-size:24px}
 #uvx .v-cap p,#uvx .v-cap button,#uvx .v-cap .v-eb{display:none}
 #uvx .v-dock{left:12px;right:12px;width:auto;transform:none;bottom:14px;height:56px;padding:0 6px 0 4px}
 #uvx .v-here{max-width:none;flex:1;min-width:0;padding:0 8px}
 #uvx .v-here i,#uvx .v-sep,#uvx .v-ctx,#uvx .v-act .plan,#uvx .v-act button .l{display:none}
 #uvx .v-dock .uvx-ask{display:none}
 #uvx .v-dock.srch .uvx-ask{display:block;position:absolute!important;left:0;right:0;bottom:64px}
 #uvx .v-dock.srch .uvx-ask form{background:rgba(var(--uvx-panel-rgb),.96)!important;border-radius:24px;height:48px}
 #uvx .v-act .srch{display:flex!important}
 #uvx .v-act button{padding:0 13px;height:44px}
 #uvx .v-pop{left:12px;right:12px;width:auto;transform:none;bottom:136px}
 #uvx .v-pop .ans{max-height:calc(100vh - 230px)}
 #uvx .v-rooms{grid-template-columns:1fr}
 #uvx .v-room{display:flex;flex-direction:row}
 #uvx .v-room .im{width:96px;height:auto;min-height:78px;flex:none}
 #uvx .v-ft,#uvx .v-rep{left:0;right:0;width:auto;top:auto;bottom:0;max-height:82vh;border-radius:24px 24px 0 0}
 #uvx .v-ft .ph{height:150px}
 /* v1.5.4 (idée de Mickaël) : bandeau de la couleur de la fiche au-dessus de la photo — la photo ne se confond plus avec la 3D derrière */
 #uvx .v-ft{padding-top:14px}
 #uvx .v-ft .ph{border-radius:14px 14px 0 0;margin:0 10px}
 #uvx .v-ft,#uvx .v-rep{background:rgb(var(--uvx-panel-rgb))!important}
 /* v1.5.15 : arrivée dans un espace = fiche réduite (nom, chiffres clés, actions) ; « Lire la fiche ▴ » la déplie */
 /* v1.5.15 (demande de Mickaël) : sur téléphone, pas de photo dans la fiche — le visiteur a déjà l'espace sous les yeux */
 #uvx .v-ft .ph,#uvx .v-ft .fit{display:none!important}
 #uvx .v-ft.mini .sc table,#uvx .v-ft.mini .sc .tx{display:none}
 #uvx .v-ft.mini .bd{padding:6px 20px 16px}
 #uvx .v-ft.mini .sc{flex:none;overflow:visible}
 #uvx .v-ft.mini h2{font-size:24px;margin-top:4px;cursor:pointer}
 #uvx .v-ft .exp{display:inline-block;margin-top:8px;padding:0;background:none!important;border:0!important;font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:3px;color:inherit;opacity:.85}
 #uvx .v-ft.mini .add{margin-top:12px}
 #uvx .v-cat{left:0;right:0;top:56px;padding:18px 14px 0;border-radius:22px 22px 0 0}
 #uvx .v-cat h1{font-size:22px}
 #uvx .v-finder{margin-left:0;width:100%;flex-wrap:wrap;border-radius:20px;padding:10px 12px;row-gap:10px}
 #uvx .v-finder .br{display:block;flex-basis:100%;height:0}
 #uvx .v-finder select{flex:1;min-width:0}
 #uvx.v-catopen .v-dock,#uvx.v-catopen .v-cap,#uvx.v-catopen .v-pop{display:none!important}
 #uvx .v-tabs{margin:14px 0 12px}
 #uvx .v-grid .row{grid-template-columns:1fr 1fr;gap:10px}
 #uvx .v-card .im{height:96px}
 #uvx .v-card .k{display:none}
 #uvx .v-plan{display:none!important}
 #uvx.v13 .uvx-cfg{top:var(--uvx-logo-b,70px);left:14px;right:64px;width:auto}
}
@media (max-height:500px) and (min-width:500px){
 #uvx .v-cap{bottom:70px}#uvx .v-cap h2{font-size:20px}#uvx .v-cap p,#uvx .v-cap button{display:none}
 #uvx .v-dock{height:48px;bottom:10px}#uvx .v-act button{height:38px}#uvx .v-act button .l{display:none}
 #uvx .v-ft,#uvx .v-rep{top:10px;bottom:66px}#uvx .v-ft .ph{height:110px}
 #uvx .v-cat{top:8px}#uvx .v-plan{top:8px;bottom:66px}
 #uvx .v-pop{bottom:66px}
 #uvx .v-brief .in{padding:16px 22px;max-height:calc(100vh - 16px);overflow:auto}#uvx .v-brief .sub{display:none}#uvx .v-brief .btns{margin-top:14px}#uvx .v-fmt button{height:32px}#uvx .v-brief label{margin:10px 0 6px}#uvx .v-brief h1{font-size:22px}
 #uvx .v-corner{top:8px;right:8px}
}
`;

  /* ---------- 2. Lecture du menu natif ---------- */
  function label(a) { var n = a.querySelector(':scope > .name'); return (n ? n.textContent : a.textContent).trim(); }
  /* Étape navigable = a.init OU lien dont le href porte un point de scan (ss=). Double contrôle conseillé par DEVY (07/10/2026) :
     .init peut disparaître un instant quand MPskin reconstruit le menu (langue, skin). Vérifié sur 27tet492gc : mêmes 20 étapes. */
  function isStep(a) { return !!a && (a.classList.contains('init') || /[?&]ss=/.test(a.getAttribute('href') || '')); }
  function ssOf(a) { var m = /[?&]ss=([^&#]*)/.exec((a && a.getAttribute('href')) || ''); return m ? m[1] : ''; }
  /* DEVY 09/10 : si MPskin reconstruit le menu (langue…), les liens mémorisés sont détachés du document.
     On retrouve l'étape dans le menu actuel par sa valeur ss=, puis par son nom normalisé. */
  function liveEl(st) {
    if (st.el && st.el.isConnected) return st.el;
    var links = Array.from(document.querySelectorAll('.nav-cnt a')).filter(isStep), f = null;
    if (st.ss) f = links.filter(function (a) { return ssOf(a) === st.ss; })[0];
    if (!f) { var k = key(st.label); f = links.filter(function (a) { return key(label(a)) === k; })[0]; }
    if (f) st.el = f;
    return f || null;
  }
  function readMenu() {
    var zones = [];
    document.querySelectorAll('.nav-cnt .section.cnt').forEach(function (s) {
      var t = s.querySelector(':scope > .icnt.cnt-title');
      var z = { label: (t ? t.textContent : '').trim(), steps: [] };
      var tl = t ? t.querySelector(':scope > a') : null; if (!isStep(tl)) tl = null;
      if (tl) z.steps.push({ label: label(tl) || z.label, el: tl, group: '', depth: 0 });
      /* v1.2.2 : arborescence d'origine respectée — groupe = chemin complet des intertitres (« Le Couvent › Le Quartier Latin »),
         profondeur = nombre d'étapes parentes (« La Charrue » › « La Sarclette (Sous-com) » est décalée d'un cran). */
      function walk(el, path, depth) {
        var a = el.querySelector(':scope > a');
        var kids = Array.from(el.children).filter(function (c) { return c.classList && c.classList.contains('nav-level'); });
        var step = isStep(a);
        if (step) z.steps.push({ label: label(a), el: a, group: path.join(' › '), depth: depth });
        var p = (a && !step && label(a)) ? path.concat([label(a)]) : path;
        kids.forEach(function (k) { walk(k, p, step ? depth + 1 : depth); });
      }
      var w = s.querySelector(':scope > .icnt-wrap');
      if (w) w.querySelectorAll(':scope > .icnt > .nav-level').forEach(function (n) { walk(n, [], 0); });
      if (!z.label && z.steps.length) z.label = z.steps[0].label;
      if (z.steps.length) zones.push(z);
    });
    zones.forEach(function (z, zi) { z.steps.forEach(function (st, i) { st.zi = zi; st.i = i; st.key = zi + ':' + i; st.ss = ssOf(st.el); }); });
    return zones;
  }

  /* ---------- 3. Balises-fiches : contenu rendu par MPskin dans le DOM dès le chargement ---------- */
  /* Clé d'appariement UNIQUE (contrat de contenu) : sans tiret conditionnel, accents, casse, apostrophes typographiques ni
     espaces multiples — puis égalité STRICTE, jamais « contient » (« Hall 1 » ne doit pas trouver « Hall 10 »). */
  function key(s) { return String(s || '').replace(/\u00ad/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim(); }
  function byKey(obj, name) { var k = key(name), f = Object.keys(obj || {}).filter(function (x) { return key(x) === k; })[0]; return f === undefined ? null : obj[f]; }
  /* Séparateur des libellés de balises : « · » (point médian), « • » toléré ; jamais « - », « : » ou « . », présents dans de vrais noms. */
  var SEP = /\s*[·•]\s*/;
  function norm(s) {
    return (s || '').replace(/­/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
      .filter(function (w) { return w.length > 3 && ['salle', 'espace', 'places'].indexOf(w) < 0; });
  }
  function readFiches() {
    return Array.from(document.querySelectorAll('[class*="click-trigger-cnt-"]')).map(function (d) {
      var title = d.querySelector('.caption .title'), txt = d.querySelector('.caption .txt');
      return { title: title ? title.textContent.replace(/­/g, '').trim() : '', html: txt ? txt.innerHTML : '',
               lead: txt ? (txt.querySelector('h3,p') || txt).textContent.replace(/­/g, '').trim() : '', el: d,
               photo: d.dataset.mediaType === 'photo' ? d.getAttribute('href') : null };
    }).filter(function (f) { return f.title; });   /* une balise de contenu (photo, vidéo) peut n'avoir aucun texte */
  }
  /* Balise-fiche = balise dont le titre est le nom EXACT de l'étape (clé normalisée, égalité stricte). */
  function ficheFor(name, fiches) { var k = key(name); return fiches.filter(function (f) { return key(f.title) === k; })[0] || null; }
  function split(lbl) { var m = lbl.split(/\s+[-–]\s+/); return { name: m[0], fig: m.slice(1).join(' · ') }; }

  /* ---------- F20 ⭐ : FAQ du lieu (module phare). Pas d'IA : index local + dictionnaire + score. ----------
     Source : balises « FAQ · Thème » (catégorie Contenus) ; en maquette, OPTIONS.faq (même texte).
     Entrée = bloc séparé d'une ligne vide : « Q : » / « Mots-clés : » / « R : » / « → Étape » (facultatif). */
  function uvxFaq(raw) {
    var STOP = ('a au aux avec ce ces cet cette c ca d de des du dans en et est etre il ils elle elles j je l la le les leur lui ' +
      'm ma me mes mon n ne nous on ou par pas pour qu que quel quelle quelles quels qui sa se ses si son sont sur t ta te tes ' +
      'toi ton tu un une vos votre vous y ont sera seront serai depuis devant exactement faites service avez avons ai as peut peuvent pouvez puis puisse faut faire fait ' +
      'est ce que estce comment combien quoi quand pourquoi possible bien tres plus moins svp merci bonjour aussi donc alors ' +
      'chez dispose disposez avoir etes suis sommes proche proches proximite alentour alentours pres loin gratuit gratuite payant payante inclus demander demande obtenir prevoir prevu sur place exactement existe exister propose proposez proposer offre-t y-a-t-il ya cela ceci tout tous toute toutes ici').split(' ');
    /* v1.4 : mots vides anglais et néerlandais (FAQ rédigée dans la langue de la visite) */
    if (LANG !== 'fr') STOP = STOP.concat(('a an the of to in on at for with and or is are was be been can could do does did i we you he she they our your my me us it its this that these those there here what which how where when who whom why ' +
      'many much any some have has had please near nearby from by as about into than then so very also just get got would should will shall may might must not no yes ' +
      'de het een van en of is zijn er te om op aan bij uit door ook nog naar kan kunnen heeft hebben wordt worden u uw jullie we wij ik mijn onze ons deze dit die dat wat welke hoe hoeveel waar wanneer wie waarom ' +
      'geen niet wel zo zeer veel meer minder graag mogelijk in met voor als dan tot houden organiseren organiseer regelen doen hold organise organize arrange ' +
      'der die das den dem des ein eine einen einem einer und oder ist sind war gibt es gibt ich wir sie ihr ihre unser unsere mein kann koennen koennte haben hat wie wo wann was welche welcher welches wieviel viele ' +
      'mit fuer von zu im in am an auf bei aus nach ueber unter vor auch noch nur sehr mehr weniger bitte moeglich nicht kein keine ja nein hier dort ' +
      'el la los las un una unos unas de del al y o es son hay que como cual cuales cuanto cuantos cuantas donde cuando quien por para con sin en se su sus mi mis nuestro nuestra puede pueden tienen tiene ' +
      'esta este estos estas eso muy mas menos tambien ya no si favor posible cerca aqui').split(' '));
    /* Dictionnaire MICE : forme canonique ← variantes (expressions avant mots). Commun à tous les lieux ; enrichi au fil des clients. */
    var SYN = {   /* variantes séparées par des virgules ; une variante à plusieurs mots est une expression */
      capacite: 'capacite,capacites,personnes,personne,participants,participant,pax,invites,invite,places,place,jauge,accueillir,accueille,contenir,convives,gens,sieges,siege,places assises',
      auditorium: 'auditorium,auditoriums,amphi,amphitheatre,pleniere,plenieres,salle de conference,salle pleniere',
      atelier: 'sous commission,sous commissions,salle de reunion,salles de reunion,reunion,reunions,atelier,ateliers,workshop,workshops,commission,commissions,breakout,sous groupe,sous groupes',
      exposition: 'exposition,expo,salon professionnel,stand,stands,exposant,exposants,foire',
      hall: 'hall,halls',
      restauration: 'restauration,traiteur,repas,dejeuner,dejeuners,diner,diners,buffet,buffets,manger,nourriture,plateau repas,cocktail,dejeunatoire,catering',
      soiree: 'soiree,soirees,gala,fete,dinner,diner de gala',
      hebergement: 'hebergement,hotel,hotels,dormir,chambre,chambres,nuit,nuits,loger,logement,nuitee,nuitees',
      train: 'train,trains,gare,gares,sncf,tgv,ter,ferroviaire',
      avion: 'avion,avions,aeroport,aeroports,vol,vols,aerien,charter,jet',
      voiture: 'voiture,voitures,route,autoroute,autoroutes,conduire',
      acces: 'acces,venir,aller,rejoindre,trajet,itineraire,arriver,se rendre',
      parking: 'parking,parkings,garer,stationner,stationnement,se garer',
      pmr: 'pmr,handicap,handicape,handicapes,fauteuil,fauteuil roulant,mobilite reduite,accessibilite',
      wifi: 'wifi,wi fi,internet,connexion,fibre,debit,reseau',
      technique: 'technique,techniques,audiovisuel,son,sono,sonorisation,video,videos,ecran,ecrans,projecteur,micro,micros,regie,lumiere,eclairage,materiel,equipement,equipements',
      tarif: 'tarif,tarifs,prix,cout,couts,coute,budget,cher,ca coute,devis',
      exterieur: 'exterieur,exterieurs,dehors,plein air,terrasse,terrasses,chapiteau,chapiteaux,vue mer,vue sur la mer,jardin',
      rse: 'rse,eco responsable,ecoresponsable,durable,developpement durable,environnement,environnemental,ecologique,ecologie,carbone,bilan carbone,label,labels,iso 20121,20121',
      livraison: 'livraison,livraisons,livrer,quai,camion,camions,decharger,dechargement,montage,demontage,monte charge,logistique,poids lourd',
      contact: 'contact,contacter,telephone,appeler,mail,email,e mail,joindre,commercial,commerciale,commerciaux,interlocuteur,numero',
      pause: 'pause,pauses,cafe,pause cafe,networking',
      accueil: 'accueil,enregistrement,badge,badges,vestiaire,entree',
      petit: 'petit,petite,petits,petites,intime,intimiste,restreint,comite,codir,petit groupe',
      grand: 'grand,grande,grands,grandes,vaste,plus grand,plus grande,maximum,maximale,max',
      securite: 'securite,surete,securi site,safe congress,sanitaire',
      activite: 'activite,activites,team building,incentive,loisirs,excursion,excursions,visite touristique,accompagnants,conjoints',
      captation: 'captation,live,en direct,streaming,hybride,diffusion,diffuser,filmer,webinar,plateau tv',
      adresse: 'adresse,localisation,gps,ou se trouve,ou est,ou situe,c est ou,situe',
      navette: 'navette,navettes,autocar,autocars,bus,transfert,transferts',
      regime: 'vegetarien,vegetariens,vegetarienne,vegan,allergie,allergies,allergique,regime,alimentaire,alimentaires,sans gluten,gluten,halal,casher',
      surface: 'surface,surfaces,m2,metres carres,superficie,taille,dimensions,dimension,hauteur,hauteur sous plafond'
    };
    /* v1.4 : mêmes familles en anglais et en néerlandais */
    if (LANG !== 'fr') {
      var SYNX = {
        capacite: 'people,persons,person,guests,guest,attendees,delegates,seats,seat,capacity,how many people,personen,persoon,deelnemers,gasten,plaatsen,capaciteit',
        auditorium: 'plenary,plenary room,conference hall,plenaire,plenaire zaal,aula',
        atelier: 'breakout,breakout room,breakout rooms,meeting room,meeting rooms,workshop,workshops,vergaderzaal,vergaderzalen,vergaderruimte,vergaderruimtes,subcommissie',
        exposition: 'exhibition,exhibit,trade show,stand,stands,tentoonstelling,beurs',
        restauration: 'meal,meals,lunch,dinner,catering,food,buffet,eat,eating,dine,maaltijd,maaltijden,eten,diner',
        soiree: 'gala,party,evening,gala dinner,feest,avond,galadiner',
        hebergement: 'bedroom,bedrooms,accommodation,overnight,sleep,stay,hotel,kamers,kamer,overnachting,overnachten,slapen,logies,verblijf',
        train: 'train,trains,station,railway,trein,treinen,station',
        avion: 'airport,airports,plane,flight,flights,luchthaven,vliegveld,vlucht',
        voiture: 'car,cars,drive,driving,road,motorway,auto,wagen,snelweg,rijden',
        acces: 'get there,getting there,access,reach,directions,how to get,bereikbaar,bereikbaarheid,route,reizen',
        parking: 'parking,car park,parking spaces,parkeren,parkeerplaats,parkeerplaatsen',
        pmr: 'wheelchair,disabled,accessible,accessibility,reduced mobility,rolstoel,toegankelijk,toegankelijkheid,mindervaliden',
        wifi: 'wifi,wi fi,internet,connection,network,verbinding,netwerk',
        technique: 'av,audiovisual,projector,screen,screens,sound,microphone,microphones,equipment,beamer,scherm,schermen,geluid,microfoon,uitrusting,materiaal',
        tarif: 'price,prices,rate,rates,cost,costs,budget,quote,quotation,prijs,prijzen,kosten,offerte,tarief',
        exterieur: 'outdoor,outdoors,outside,garden,terrace,buiten,tuin,terras',
        rse: 'sustainable,sustainability,green,eco,label,labels,environment,environmental,duurzaam,duurzaamheid,milieu,groen',
        contact: 'contact,phone,call,email,e mail,reach you,contacteren,bellen,telefoon,mailen',
        pause: 'break,breaks,coffee,coffee break,pauze,pauzes,koffie,koffiepauze',
        activite: 'activity,activities,team building,leisure,things to do,activiteit,activiteiten,ontspanning,teambuilding',
        adresse: 'address,location,where is,located,adres,ligging,waar ligt,gelegen',
        navette: 'shuttle,shuttles,bus,coach,transfer,transfers,pendel,pendelbus',
        regime: 'vegetarian,vegan,allergy,allergies,gluten,gluten free,halal,kosher,diet,dietary,vegetarisch,veganistisch,allergie,glutenvrij,dieet',
        surface: 'size,square metres,square meters,sqm,m2,oppervlakte,grootte,vierkante meter',
        grand: 'large,largest,big,biggest,maximum,max,groot,grootste',
        petit: 'small,smaller,intimate,klein,kleine'
      };
      var SYNDE = {
        capacite: 'personen,teilnehmer,teilnehmern,gaeste,plaetze,sitzplaetze,kapazitaet,wie viele personen',
        auditorium: 'plenum,plenarsaal,konferenzsaal,saal',
        atelier: 'gruppenraum,gruppenraeume,tagungsraum,tagungsraeume,besprechungsraum,meetingraum,workshop,breakout',
        restauration: 'essen,mahlzeit,mahlzeiten,mittagessen,abendessen,verpflegung,buffet,restaurant',
        soiree: 'gala,galaabend,feier,abend,party',
        hebergement: 'zimmer,uebernachtung,uebernachten,schlafen,unterkunft,hotelzimmer,betten',
        train: 'zug,bahn,bahnhof,zuege',
        avion: 'flughafen,flug,fluege,flugzeug',
        voiture: 'auto,fahren,autobahn,strasse,pkw',
        acces: 'anreise,anfahrt,erreichen,hinkommen,route,lage',
        parking: 'parken,parkplatz,parkplaetze,stellplatz,stellplaetze,tiefgarage',
        pmr: 'rollstuhl,barrierefrei,barrierefreiheit,behindert,eingeschraenkt',
        wifi: 'wlan,internet,verbindung,netzwerk',
        technique: 'technik,beamer,leinwand,bildschirm,ton,mikrofon,mikrofone,ausstattung,ausruestung',
        tarif: 'preis,preise,kosten,budget,angebot,tarif,pauschale',
        exterieur: 'draussen,aussen,garten,terrasse,freien,park',
        rse: 'nachhaltig,nachhaltigkeit,umwelt,oeko,gruen,label,zertifikat',
        contact: 'kontakt,telefon,anrufen,email,mail,erreichen',
        pause: 'pause,pausen,kaffee,kaffeepause',
        activite: 'aktivitaet,aktivitaeten,freizeit,teambuilding,rahmenprogramm',
        adresse: 'adresse,lage,wo liegt,standort',
        navette: 'shuttle,bus,transfer,transfers,reisebus',
        regime: 'vegetarisch,vegan,allergie,allergien,glutenfrei,halal,koscher,diaet',
        surface: 'groesse,flaeche,quadratmeter,qm,m2',
        grand: 'gross,groesste,maximal,maximum',
        petit: 'klein,kleine,kleiner'
      };
      var SYNES = {
        capacite: 'personas,persona,participantes,asistentes,invitados,plazas,capacidad,cuantas personas,aforo',
        auditorium: 'plenaria,sala plenaria,auditorio,salon de actos',
        atelier: 'sala de reuniones,salas de reuniones,sala de trabajo,taller,talleres,subcomision,breakout',
        restauration: 'comida,comidas,almuerzo,cena,catering,buffet,restaurante,comer',
        soiree: 'gala,cena de gala,fiesta,noche,velada',
        hebergement: 'habitacion,habitaciones,alojamiento,dormir,pernoctar,noche,noches,hotel',
        train: 'tren,trenes,estacion,ave',
        avion: 'aeropuerto,vuelo,vuelos,avion',
        voiture: 'coche,coches,carretera,autopista,conducir',
        acces: 'llegar,acceso,como llegar,ubicacion,ruta',
        parking: 'aparcamiento,aparcar,parking,estacionamiento',
        pmr: 'silla de ruedas,accesible,accesibilidad,movilidad reducida,discapacidad',
        wifi: 'wifi,internet,conexion,red',
        technique: 'tecnica,audiovisual,proyector,pantalla,pantallas,sonido,microfono,microfonos,equipamiento',
        tarif: 'precio,precios,tarifa,tarifas,coste,costes,presupuesto,cotizacion',
        exterieur: 'exterior,exteriores,fuera,jardin,terraza,aire libre',
        rse: 'sostenible,sostenibilidad,medio ambiente,ecologico,etiqueta,certificacion',
        contact: 'contacto,telefono,llamar,correo,email',
        pause: 'pausa,pausas,cafe,pausa cafe',
        activite: 'actividad,actividades,ocio,team building,teambuilding',
        adresse: 'direccion,ubicacion,donde esta,situado',
        navette: 'lanzadera,autobus,autocar,traslado,traslados',
        regime: 'vegetariano,vegano,alergia,alergias,sin gluten,halal,kosher,dieta',
        surface: 'tamano,superficie,metros cuadrados,m2',
        grand: 'grande,mas grande,maximo',
        petit: 'pequena,pequeno,pequenas'
      };
      if (LANG === 'es') Object.keys(SYNES).forEach(function (k) { SYNX[k] = SYNX[k] ? SYNX[k] + ',' + SYNES[k] : SYNES[k]; });
      if (LANG === 'de') Object.keys(SYNDE).forEach(function (k) { SYNX[k] = SYNX[k] ? SYNX[k] + ',' + SYNDE[k] : SYNDE[k]; });
      Object.keys(SYNX).forEach(function (k) { SYN[k] = SYN[k] ? SYN[k] + ',' + SYNX[k] : SYNX[k]; });
    }
    /* Synonymes propres au lieu (fiche client) : ajoutés aux familles existantes ou en créent de nouvelles. */
    Object.keys(OPTIONS.faqSyn || {}).forEach(function (k) { var v = String(OPTIONS.faqSyn[k] || ''); if (v) SYN[k] = SYN[k] ? SYN[k] + ',' + v : v; });
    var phr = [], one = {};
    Object.keys(SYN).forEach(function (c) {
      SYN[c].split(',').forEach(function (v) { if (v.indexOf(' ') > 0) phr.push([v, c]); else one[v] = c; });
    });
    function base(s) {
      return ' ' + (s || '').replace(/­/g, '').replace(/[äÄ]/g, 'ae').replace(/[öÖ]/g, 'oe').replace(/[üÜ]/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
        .replace(/m²/g, ' m2 ').replace(/[’'`\-]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    }
    function stem(w) { return w.length > 4 && /[sx]$/.test(w) ? w.slice(0, -1) : w; }
    function toks(s) {
      var t = base(s);
      phr.forEach(function (p) { t = t.split(' ' + p[0] + ' ').join(' ' + p[1] + ' '); });
      var out = [];
      t.split(' ').forEach(function (w) {
        if (!w || STOP.indexOf(w) >= 0) return;
        var c = one[w] || one[stem(w)] || stem(w);
        if (c.length < 2) return;
        if (out.indexOf(c) < 0) out.push(c);
      });
      return out;
    }
    /* Lecture du texte de balise : tolère « Q: », « Q - », listes HTML aplaties, retours Windows. */
    var entries = [], theme = '';
    /* Constaté le 07/10/2026 sur le skin de test : MPskin conserve les retours simples mais SUPPRIME les lignes vides
       (« …face au casino.Q : Comment… »). On recrée donc une coupure devant chaque « Q : » et devant « ## ». */
    String(raw || '').replace(/\r/g, '').replace(/\u00a0/g, ' ')
      .replace(/(^|[^A-Za-z0-9À-ÿ])[ \t]*(Q\s*:\s)/g, '$1\n\n$2')
      /* « → Perspective 3DQ : … » : la ligne d'étape collée à la question suivante (constaté le 07/10/2026) */
      .replace(/(\S)(Q\s*:\s[^\n]*\n\s*(?:Mots?[\s-]*cl|R\s*:))/g, '$1\n\n$2')
      .split(/\n\s*\n/).forEach(function (blk) {
      var e = { q: '', k: '', r: '', step: '', theme: '' };
      blk.split('\n').forEach(function (ln) {
        var l = ln.trim(), m;
        if ((m = l.match(/^#+\s*(.*)$/))) { theme = m[1].replace(/^FAQ\s*[·.:-]\s*/i, ''); return; }
        if ((m = l.match(/^Q\s*[:\-–]\s*(.*)$/i))) e.q = m[1];
        else if ((m = l.match(/^Mots?[\s-]*cl[ée]s?\s*[:\-–]\s*(.*)$/i))) e.k = m[1];
        else if ((m = l.match(/^R\s*[:\-–]\s*(.*)$/i))) e.r = m[1];
        else if ((m = l.match(/^(?:→|->|=>)\s*(.*)$/))) e.step = m[1].trim();
        else if (e.r && l && !/^Source\s*:/i.test(l)) e.r += ' ' + l;   /* réponse sur plusieurs lignes */
      });
      e.theme = theme;
      /* une même question présente deux fois (balise + fiche) n'est gardée qu'une fois */
      if (e.q && e.r && !entries.some(function (x) { return x.q === e.q; })) entries.push(e);
    });
    /* Index : question poids 1.2, mots-clés 1, réponse 0.2 ; mot inconnu de la FAQ = 2 (signe de hors-champ). IDF pour que « salle » pèse moins que « parking ». */
    var df = {};
    entries.forEach(function (e) {
      e.w = {};
      [[e.r, 0.2], [e.k, 1], [e.q, 1.2]].forEach(function (p) { toks(p[0]).forEach(function (t) { e.w[t] = Math.max(e.w[t] || 0, p[1]); }); });
      Object.keys(e.w).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
    });
    var N = entries.length || 1;
    var UNK = (typeof UVX_FAQ_UNK !== 'undefined') ? UVX_FAQ_UNK : 3;
    function idf(t) { return df[t] ? Math.log(1 + N / df[t]) : UNK; }
    function ask(text) {
      /* un nombre absent de la FAQ (« 800 personnes ») n'est pas un mot hors-champ : on l'ignore */
      var qt = toks(text).filter(function (t) { return !/^\d+$/.test(t) || df[t]; });
      if (!qt.length) return { qt: qt, hits: [], unk: 0 };
      var unk = qt.filter(function (t) { return !df[t]; }).length;
      var den = qt.reduce(function (s, t) { return s + idf(t); }, 0);
      var hits = entries.map(function (e) {
        var sc = 0;
        qt.forEach(function (t) {
          var w = e.w[t] || 0;
          if (!w && t.length >= 6) Object.keys(e.w).forEach(function (u) { if (u.length >= 6 && u.slice(0, 5) === t.slice(0, 5)) w = Math.max(w, e.w[u] * 0.6); });
          sc += w * idf(t);
        });
        return { e: e, sc: sc, cov: Math.min(1, sc / den) };
      }).filter(function (h) { return h.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
      return { qt: qt, hits: hits, unk: unk };
    }
    /* Décision : réponse fiable ou renvoi vers l'équipe. Un mot inconnu + un seul mot connu = trop fragile. */
    function decide(r, th) {
      var h = r.hits[0]; if (!h) return null;
      var need = (r.unk && r.qt.length - r.unk <= 1) ? Math.max(th, 0.7) : th;
      return h.cov >= need && h.sc >= 1.2 ? h : null;
    }
    return { entries: entries, ask: ask, toks: toks, decide: decide };
  }

  /* ---------- 4. État ---------- */
  var zones = readMenu(), allFiches = readFiches(), cur = null, visited = {}, cardAway = false;
  function isFaq(f) { return /^FAQ\b/i.test(f.title); }
  /* F21 : contrat de contenu. Une balise « Nom · 360 · Libellé » (type Hotspot Images) ou « Nom · Vidéo · Titre »
     n'est jamais la fiche d'une salle : c'est un contenu rattaché à l'étape « Nom » du menu. */
  function isContent(f) { return /\s[·•]\s*(360|vid[ée]o|photo)\s*([·•]|$)/i.test(f.title); }
  var fiches = allFiches.filter(function (f) { return f.html && !isFaq(f) && !isContent(f); });
  var tagCfg = {};
  allFiches.filter(isContent).forEach(function (f) {
    var p = f.title.split(SEP), txt = htmlText(f.html), m = txt.match(/calage\s*:\s*(-?\d+(?:[.,]\d+)?)/i);
    if (!/^360$/i.test(p[1] || '')) return;
    var href = f.el.getAttribute('href') || '';
    if (!href) return;
    (tagCfg[p[0]] = tagCfg[p[0]] || []).push({ label: p.slice(2).join(' · ') || 'Autre configuration',
      pano: f.el.dataset.mediaType === 'pano' ? href : null, url: f.el.dataset.mediaType === 'pano' ? null : href,
      yawOffset: m ? parseFloat(m[1].replace(',', '.')) : 0, fromTag: true });
  });
  /* « Nom · Vidéo · Ép. N Titre » (type Vidéo, cible Popup) : href = lecteur MPskin /player?s=… ; le MP4 est lu dans cette page. */
  var tagEps = [];
  allFiches.filter(isContent).forEach(function (f) {
    var p = f.title.split(SEP);
    if (!/^vid[ée]o$/i.test(p[1] || '')) return;
    if (/^accueil$/i.test(p[0]) && p.length < 3) return;   /* « Accueil · Vidéo » = vidéo d'accueil, pas un épisode */
    if (/^accueil$/i.test(p[0]) && /^mobile$/i.test((p[2] || '').trim())) return;   /* v1.5.22 : « Accueil · Vidéo · Mobile » non plus */
    var t = p.slice(2).join(' · '), n = t.match(/^[ÉE]p\.?\s*(\d+)\s*/i), href = f.el.getAttribute('href') || '';
    if (!href) return;
    tagEps.push({ title: n ? t.slice(n[0].length) : t, n: n ? +n[1] : 99, step: p[0],
      video: /\.mp4(\?|$)/i.test(href) ? href : null, player: /\.mp4(\?|$)/i.test(href) ? null : href, fromTag: true });
  });
  tagEps.sort(function (a, b) { return a.n - b.n; });
  /* « Nom · Photo » (type Photo, cible Popup) : href = fichier de la médiathèque → aperçu du menu plein écran.
     « Accueil · Photo » = image d'attente de la vidéo d'accueil ; « Accueil · Vidéo » = vidéo d'accueil (lecteur MPskin). */
  var tagIntro = null, tagIntroM = null;
  allFiches.filter(isContent).forEach(function (f) {
    var p = f.title.split(SEP), href = f.el.getAttribute('href') || '';
    if (!href) return;
    if (/^photo$/i.test(p[1] || '')) {
      if (/^accueil$/i.test(p[0])) OPTIONS.introPoster = href; else OPTIONS.photos[p[0]] = href;
    } else if (/^vid[ée]o$/i.test(p[1] || '') && /^accueil$/i.test(p[0]) && p.length < 3) tagIntro = href;
    else if (/^vid[ée]o$/i.test(p[1] || '') && /^accueil$/i.test(p[0]) && /^mobile$/i.test((p[2] || '').trim())) tagIntroM = href;
  });
  /* v1.5.22 : « Accueil · Vidéo · Mobile » = version cadrée pour téléphone debout (même contenu, recadré au centre, ~3× plus léger) */
  if (tagIntroM) { if (/\.mp4(\?|$)/i.test(tagIntroM)) OPTIONS.introVideoMobile = tagIntroM; else OPTIONS.introPlayerMobile = tagIntroM; }
  if (tagIntro) { if (/\.mp4(\?|$)/i.test(tagIntro)) OPTIONS.introVideo = tagIntro; else { OPTIONS.introVideo = null; OPTIONS.introPlayer = tagIntro; } }
  if (tagEps.length) OPTIONS.episodes = tagEps;   /* les balises vidéo remplacent les épisodes écrits dans la fiche client */
  /* une salle décrite par ses balises remplace la configuration écrite dans la fiche client */
  Object.keys(tagCfg).forEach(function (n) { OPTIONS.configs[n] = tagCfg[n]; });   /* une balise FAQ ne doit jamais devenir la fiche d'une salle */
  function htmlText(h) { var d = document.createElement('div'); d.innerHTML = h.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n'); return d.textContent; }
  var faqText = allFiches.filter(isFaq).map(function (f) { return '## ' + f.title + '\n' + htmlText(f.html); }).join('\n\n');
  /* Constaté le 07/10/2026 : une balise texte « Point d'information Matterport » n'a pas de bloc .click-trigger-cnt ;
     son texte n'est rendu que dans le bloc .tag-infos (h2 = titre, p = texte avec retours simples). On lit les deux. */
  var seenFaq = {};
  allFiches.filter(isFaq).forEach(function (f) { seenFaq[f.title] = 1; });
  Array.from(document.querySelectorAll('.tag-infos .info')).forEach(function (inf) {
    var h = inf.querySelector('h2'), p = inf.querySelector('p');
    var t = h ? h.textContent.replace(/\u00ad/g, '').trim() : '';
    if (!p || !/^FAQ\b/i.test(t) || seenFaq[t]) return;
    seenFaq[t] = 1; faqText += '\n\n## ' + t + '\n' + p.textContent;
  });
  if (OPTIONS.faq) faqText += '\n\n' + OPTIONS.faq;
  var FAQ = uvxFaq(faqText);

  try { visited = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
  /* v1.2.3 : « ?demo » dans l'adresse = visite neuve (aucun espace coché), pour commencer une démonstration */
  if (/[?&]demo(=|&|$)/.test(location.search)) { visited = {}; try { localStorage.removeItem(LS); } catch (e) {} }
  zones.forEach(function (z) {
    z.nFiches = 0;
    z.steps.forEach(function (st) { st.parts = split(st.label); st.fiche = ficheFor(st.parts.name, fiches); if (st.fiche) z.nFiches++; });
  });
  function flat() { var a = []; zones.forEach(function (z) { a = a.concat(z.steps); }); return a; }
  function stepByName(n) { var k = key(n); return flat().filter(function (s) { return key(s.parts.name) === k; })[0]; }

  /* ---------- 5. Sons d'interface (F19) ---------- */
  var actx = null, ticks = true;
  function tick() {
    if (!ticks) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 1400; g.gain.setValueAtTime(0.04, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.06);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.07);
    } catch (e) {}
  }

  /* ---------- 6. DOM ---------- */
  var host = document.querySelector('.ui-wrap') || document.body;
  /* Hauteur réelle du logo du client : les encarts placés en haut à gauche se rangent dessous (logo de taille libre). */
  function placeUnderLogo() { var l = document.querySelector('.logo-box'), b = l ? l.getBoundingClientRect().bottom : 0;
    document.documentElement.style.setProperty('--uvx-logo-b', Math.round(Math.max(56, b + 10)) + 'px'); }
  placeUnderLogo(); window.addEventListener('resize', placeUnderLogo); setTimeout(placeUnderLogo, 1500); setTimeout(placeUnderLogo, 5000);
  var style = document.createElement('style'); style.id = 'uvx-style'; style.textContent = CHARTE.css + css; document.head.appendChild(style);
  var back = document.createElement('div'); back.id = 'uvx-back';
  back.innerHTML = '<div class="uvx-vign"></div><div class="uvx-grad"></div><div class="uvx-wait"><div class="t"></div><div class="b"><i></i></div></div>';
  var waitEl = back.querySelector('.uvx-wait'); waitEl.querySelector('.t').textContent = T('Préparation de la visite 3D…');
  function waitOff() { if (!waitEl || waitEl.classList.contains('off')) return; waitEl.classList.add('off'); setTimeout(function () { if (waitEl && waitEl.parentNode) waitEl.parentNode.removeChild(waitEl); waitEl = null; }, 800); }
  setTimeout(waitOff, 150000);   /* filet : jamais d'écran d'attente qui reste */
  /* v1.5.23 : après 20 s d'attente réellement visible (écran d'accueil et vue aérienne exclus), message « connexion lente » sous la barre */
  (function () { var vis = 0; var tk = setInterval(function () {
    try {
      if (!waitEl || waitEl.classList.contains('off')) { clearInterval(tk); return; }
      if (document.hidden || document.querySelector('.uvx-intro, .uvx-aacc')) return;
      if (++vis < 20) return;
      clearInterval(tk); var m = document.createElement('div'); m.className = 's'; m.textContent = T('Connexion lente, merci de patienter…');
      waitEl.appendChild(m); setTimeout(function () { m.classList.add('on'); }, 30);
    } catch (e) { clearInterval(tk); }
  }, 1000); })();
  /* v1.5.20 : après « playing », Matterport télécharge encore les images de la pièce ; tant qu'elles manquent, le rendu est un aplat sombre.
     On sonde une capture 48×48 du rendu (Renderer.takeScreenShot) toutes les 1,5 s : dès qu'elle contient une image (contraste ou luminosité), l'écran d'attente s'efface.
     Toute erreur de l'API → effacement immédiat (comportement v1.5.19). */
  var waitPixOn = false;
  function waitPix(s) {
    if (waitPixOn || !waitEl) return; waitPixOn = true; var errs = 0;
    function probe() {
      if (!waitEl || waitEl.classList.contains('off')) return;
      /* tant que l'écran d'accueil ou la vue aérienne recouvre la scène, l'attente est invisible : on ne sonde pas (aucune charge pendant le clic d'entrée) */
      if (document.querySelector('.uvx-intro, .uvx-aacc')) { setTimeout(probe, 400); return; }
      var pr; try { pr = s.Renderer.takeScreenShot({ width: 48, height: 48 }, {}); } catch (e) { pr = null; }
      if (!pr || !pr.then) { waitOff(); return; }
      pr.then(function (d) {
        var im = new Image();
        im.onload = function () {
          try {
            var c = document.createElement('canvas'); c.width = 48; c.height = 48; var x = c.getContext('2d'); x.drawImage(im, 0, 0);
            var px = x.getImageData(0, 0, 48, 48).data, n = 0, m = 0, q = 0;
            for (var k = 0; k < px.length; k += 4) { var l = (px[k] + px[k + 1] + px[k + 2]) / 3; m += l; q += l * l; n++; }
            m /= n; var sd = Math.sqrt(Math.max(0, q / n - m * m));
            if (sd >= 12 || m >= 40) waitOff(); else setTimeout(probe, 1500);
          } catch (e) { waitOff(); }
        };
        im.onerror = function () { if (++errs > 1) waitOff(); else setTimeout(probe, 1500); };
        im.src = d;
      }, function () { if (++errs > 1) waitOff(); else setTimeout(probe, 1500); });
    }
    probe();
  }
  var model = host.querySelector('.mp-model');
  host.insertBefore(back, model ? model.nextSibling : host.firstChild);
  var pano = document.createElement('div'); pano.id = 'uvx-360'; host.insertBefore(pano, back);
  var root = document.createElement('div'); root.id = 'uvx'; host.appendChild(root);
  var hsLayer = document.createElement('div'); hsLayer.id = 'uvx-hs'; host.appendChild(hsLayer);
  var ic = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    snd: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    fs: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    blur: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    ask: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };
  root.innerHTML =
    '<div class="uvx-zones"><button class="uvx-pill uvx-glass uvx-disc">' + T('Découvrir ▾') + '</button></div>' +
    '<div class="uvx-tools">' +
      '<button class="uvx-tool uvx-glass home" title="' + T('Retour à l\'accueil') + '">' + ic.home + '</button>' +
      '<button class="uvx-tool uvx-glass eye" title="' + T('Masquer l\'interface') + '">' + ic.eye + '</button>' +
      '<button class="uvx-tool uvx-glass blur" title="' + T('Flou périphérique') + '">' + ic.blur + '</button>' +
      '<button class="uvx-tool uvx-glass snd off" title="' + T('Musique') + '">' + ic.snd + '</button>' +
      '<button class="uvx-tool uvx-glass fs" title="' + T('Plein écran') + '">' + ic.fs + '</button>' +
      '<button class="uvx-tool uvx-glass uvx-epbtn" title="' + T('Visite guidée en vidéo') + '">' + ic.play + '</button>' +
      '<button class="uvx-tool uvx-glass menu" title="' + T('Tous les espaces') + '">' + ic.menu + '</button>' +
    '</div>' +
    '<div class="uvx-card hide"><div class="eb"></div><h2></h2><span class="fig"></span><p></p><button class="more">' + T('Voir plus') + '</button></div>' +
    '<div class="uvx-cfg uvx-glass" style="display:none"></div>' +
    '<div class="uvx-ask"><div class="ans uvx-ans uvx-glass"><button class="close" type="button">×</button><div class="txt"></div><div class="links"></div></div>' +
      '<button class="ceye uvx-glass" type="button" title="' + T('Masquer le champ de question') + '"><svg class="on" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="off" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg></button>' +
      '<form class="uvx-glass">' + ic.ask + '<input type="text" autocomplete="off"><button class="send" type="submit">↑</button></form></div>' +
    '<div class="uvx-car"><button class="arr uvx-glass prev">‹</button><button class="mid uvx-glass"><b></b><span></span></button><button class="arr uvx-glass next">›</button></div>' +
    '<div class="uvx-modal"><div class="uvx-sheet"><button class="uvx-x">×</button><div class="eb"></div><h2></h2><div class="body"></div></div></div>' +
    '<div class="uvx-full"><button class="uvx-x">×</button><div class="col1"><div class="lbl">' + T('Tous les espaces') + '</div></div><div class="col2"><div class="uvx-prev"><div class="ph"><div class="none">' + T('Photo à venir') + '</div></div><div class="tx"><div class="eb"></div><h3></h3><span class="fig"></span><p></p><button class="goto">Découvrir cet espace →</button></div></div></div></div>' +
    '<div class="uvx-ep"><div class="box"><div class="eb">' + T('Visite guidée en vidéo') + '</div><h3></h3><button class="uvx-x">×</button><div class="frame"></div><div class="chips"></div></div></div>';
  var q = function (s) { return root.querySelector(s); };

  /* F1 + F2 */
  var bar = q('.uvx-zones');
  zones.forEach(function (z, zi) {
    var d = document.createElement('div'); d.className = 'uvx-zone'; d.dataset.zi = zi;
    var html = '<button class="uvx-pill uvx-glass"><i class="dot"></i>' + z.label + (z.steps.length > 1 ? ' <span class="n">' + z.steps.length + '</span>' : '') + '</button>';
    if (z.steps.length > 1) {
      html += '<div class="uvx-drop uvx-glass">';
      var g = null;
      z.steps.forEach(function (st) {
        if (st.group !== g) { g = st.group; if (g) html += '<div class="grp">' + g + '</div>'; }
        html += '<button class="uvx-step' + (st.depth ? ' sub' : '') + '" style="' + (st.depth ? 'padding-left:' + (10 + 22 * st.depth) + 'px' : '') + '" data-key="' + st.key + '"><span class="k">' + (st.i + 1) + '</span>' + st.parts.name + '<span class="v"></span></button>';
      });
      html += '</div>';
    }
    d.innerHTML = html; bar.appendChild(d);
    d.querySelector('.uvx-pill').addEventListener('click', function () {
      if (z.steps.length === 1) return go(z.steps[0]);
      var o = d.classList.contains('open'); bar.querySelectorAll('.uvx-zone').forEach(function (x) { x.classList.remove('open'); });
      if (!o) d.classList.add('open');
    });
  });
  q('.uvx-disc').addEventListener('click', function () { bar.classList.toggle('open'); });
  function fitZones() {
    bar.classList.remove('low');
    if (!window.matchMedia('(min-width:1101px)').matches) return;
    var r = bar.getBoundingClientRect(), t = q('.uvx-tools').getBoundingClientRect(),
        l = document.querySelector('.logo-box'), lr = l ? l.getBoundingClientRect() : null;
    var hitTools = r.right > t.left - 12, hitLogo = lr && lr.width && r.left < lr.right + 12 && r.top < lr.bottom;
    if (hitTools || hitLogo) bar.classList.add('low');
  }
  fitZones(); window.addEventListener('resize', fitZones); setTimeout(fitZones, 1500); setTimeout(fitZones, 5000);
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.uvx-step'); if (!b) return;
    var k = b.dataset.key.split(':'); go(zones[+k[0]].steps[+k[1]]);
  });

  /* Navigation : on déclenche le lien natif du menu (jQuery obligatoire, a.click() ne fait rien) */
  /* v1.5.2 : le moteur démarre avant la 3D. Constaté au CID : un déplacement demandé avant que le modèle soit prêt
     est annulé par MPskin, qui replace la visite sur l'étape de départ ~1,5 s après la phase « playing ».
     Un déplacement demandé trop tôt est donc rejoué une fois la 3D prête et MPskin posé. */
  var ready3d = false, pendingGo = null, t3d0 = Date.now();
  function set3dReady() { if (ready3d) return; ready3d = true; var g = pendingGo; pendingGo = null; if (g && g === cur) clickStep(g); }
  function clickStep(st) {
    var el = st && liveEl(st); if (!el) return;
    if ($) $(el).trigger('click'); else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (!CHAMP) try { document.title = st.parts.name + ' — ' + baseTitle; } catch (e) {}
  }
  function go(st) {
    var el = st && liveEl(st);
    if (!el) return;
    tick();
    if (!ready3d) pendingGo = st;
    if ($) $(el).trigger('click'); else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    cur = st; visited[st.key] = 1; cardAway = false;
    try { localStorage.setItem(LS, JSON.stringify(visited)); } catch (e) {}
    if (!CHAMP) try {   /* F8 — pas en mode champ seul : l'interface classique ne réécrit pas l'adresse */
      var u = new URL(el.href, location.href); u.searchParams.delete('play');
      history.replaceState(null, '', location.pathname + '?' + u.searchParams.toString());
      document.title = st.parts.name + ' — ' + baseTitle;
    } catch (e) {}
    bar.classList.remove('open'); bar.querySelectorAll('.uvx-zone').forEach(function (x) { x.classList.remove('open'); });
    q('.uvx-full').classList.remove('on');
    if (v13) v13.onGo();
    render(); cfgRefresh();
  }
  /* titre d'origine mémorisé une fois : une relance du moteur ne doit pas empiler les noms d'étapes */
  if (!window.__UVX_TITLE0) window.__UVX_TITLE0 = document.title;
  var baseTitle = window.__UVX_TITLE0;

  /* F3 + F10 */
  function render() {
    if (v13) v13.render();
    var all = flat(), idx = cur ? all.indexOf(cur) : -1;
    bar.querySelectorAll('.uvx-zone').forEach(function (d) { d.classList.toggle('on', !!cur && +d.dataset.zi === cur.zi); });
    bar.querySelectorAll('.uvx-step').forEach(function (b) {
      b.classList.toggle('cur', !!cur && b.dataset.key === cur.key);
      var v = b.querySelector('.v'); if (v) v.textContent = visited[b.dataset.key] ? '✓' : '';
    });
    var mid = q('.uvx-car .mid');
    if (!cur) { mid.querySelector('b').textContent = T('Commencer la visite'); mid.querySelector('span').textContent = Tn(all.length, '{n} espace', '{n} espaces'); }
    else {
      var z = zones[cur.zi];
      mid.querySelector('b').textContent = cur.parts.name;
      mid.querySelector('span').textContent = (cur.i + 1) + ' / ' + z.steps.length + ' — ' + z.label;
    }
    q('.uvx-car .prev').disabled = idx <= 0;
    q('.uvx-car .next').disabled = idx >= all.length - 1;
    var card = q('.uvx-card');
    if (!cur || cardAway) { card.classList.add('hide'); return; }
    card.querySelector('.eb').textContent = cur.group || zones[cur.zi].label;
    card.querySelector('h2').textContent = cur.parts.name;
    var fig = card.querySelector('.fig'); fig.textContent = cur.parts.fig; fig.style.display = cur.parts.fig ? '' : 'none';
    var p = card.querySelector('p'), more = card.querySelector('.more');
    p.textContent = cur.fiche ? cur.fiche.lead : ''; p.style.display = cur.fiche ? '' : 'none';
    more.style.display = cur.fiche ? '' : 'none';
    card.classList.remove('hide');
  }
  q('.uvx-car .mid').addEventListener('click', function () { if (!cur) go(flat()[0]); });
  q('.uvx-car .prev').addEventListener('click', function () { var a = flat(); go(a[a.indexOf(cur) - 1]); });
  q('.uvx-car .next').addEventListener('click', function () { var a = flat(); go(a[cur ? a.indexOf(cur) + 1 : 0]); });

  /* F11 */
  var modal = q('.uvx-modal');
  q('.uvx-card .more').addEventListener('click', function () {
    if (!cur || !cur.fiche) return; tick();
    modal.querySelector('.eb').textContent = cur.group || zones[cur.zi].label;
    modal.querySelector('h2').textContent = cur.fiche.title;
    modal.querySelector('.body').innerHTML = cur.fiche.html;
    modal.classList.add('on');
  });
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('uvx-x')) modal.classList.remove('on'); });

  /* F4 + F14 : menu plein écran — arborescence alignée à gauche, aperçu photo à droite */
  var full = q('.uvx-full'), c1 = full.querySelector('.col1'), prev = full.querySelector('.uvx-prev'), sel = null;
  function photoFor(st) { return byKey(OPTIONS.photos, st.parts.name) || (st.fiche && st.fiche.photo) || null; }   /* photo dédiée d'abord, sinon celle de la balise-fiche */
  function preview(st) {
    sel = st;
    full.querySelectorAll('.uvx-fstep').forEach(function (b) { b.classList.toggle('sel', b.dataset.key === st.key); });
    var ph = photoFor(st), box = prev.querySelector('.ph'), token = (preview.t = (preview.t || 0) + 1);
    box.style.backgroundImage = ''; box.classList.add('ld');
    box.querySelector('.none').style.display = ph ? 'none' : '';
    if (ph) {   /* on ne montre la photo qu'une fois chargée, et seulement si c'est toujours la bonne */
      var im = new Image();
      im.onload = function () { if (preview.t !== token) return; box.style.backgroundImage = 'url("' + ph + '")'; box.classList.remove('ld'); };
      im.onerror = function () { if (preview.t !== token) return; box.querySelector('.none').style.display = ''; box.classList.remove('ld'); };
      im.src = ph;
    } else box.classList.remove('ld');
    prev.querySelector('.eb').textContent = st.group || zones[st.zi].label;
    prev.querySelector('h3').textContent = st.parts.name;
    var f = prev.querySelector('.fig'); f.textContent = st.parts.fig; f.style.display = st.parts.fig ? '' : 'none';
    var p = prev.querySelector('p'); p.textContent = st.fiche ? st.fiche.lead : ''; p.style.display = st.fiche ? '' : 'none';
  }
  function openZone(zi, only) {
    c1.querySelectorAll('.uvx-fz').forEach(function (b) { if (+b.dataset.zi === zi) b.classList.toggle('open', only ? true : !b.classList.contains('open')); });
  }
  zones.forEach(function (z, zi) {
    var b = document.createElement('button'); b.className = 'uvx-fz'; b.dataset.zi = zi;
    b.innerHTML = '<span class="ico">' + (zi + 1) + '</span><span><b>' + z.label + '</b><span class="m">' + Tn(z.steps.length, '{n} espace', '{n} espaces') +
      (z.nFiches ? ' · ' + Tn(z.nFiches, '{n} fiche', '{n} fiches') : '') + '</span></span><span class="chev">›</span>';
    b.addEventListener('click', function () { tick(); openZone(zi); if (z.steps.length) preview(z.steps[0]); });
    c1.appendChild(b);
    var l = document.createElement('div'); l.className = 'uvx-fl'; var h = '', g = null;
    z.steps.forEach(function (st) {
      if (st.group !== g) { g = st.group; if (g) h += '<div class="grp">' + g + '</div>'; }
      h += '<button class="uvx-fstep' + (st.depth ? ' sub' : '') + '" style="' + (st.depth ? 'padding-left:' + (22 * st.depth) + 'px' : '') + '" data-key="' + st.key + '"><i></i>' + st.parts.name + (st.parts.fig ? ' <span class="f">· ' + st.parts.fig + '</span>' : '') + '<span class="v"></span></button>';
    });
    l.innerHTML = h; c1.appendChild(l);
  });
  c1.addEventListener('mouseover', function (e) { var b = e.target.closest('.uvx-fstep'); if (b && window.matchMedia('(hover:hover)').matches) { var k = b.dataset.key.split(':'); preview(zones[+k[0]].steps[+k[1]]); } });
  c1.addEventListener('click', function (e) {
    var b = e.target.closest('.uvx-fstep'); if (!b) return;
    var k = b.dataset.key.split(':'), st = zones[+k[0]].steps[+k[1]];
    if (sel === st && e.detail >= 1 && b.dataset.armed === '1') { go(st); return; }   /* second clic : on y va */
    full.querySelectorAll('.uvx-fstep').forEach(function (x) { x.dataset.armed = ''; }); b.dataset.armed = '1';
    tick(); preview(st);
  });
  c1.addEventListener('dblclick', function (e) { var b = e.target.closest('.uvx-fstep'); if (!b) return; var k = b.dataset.key.split(':'); go(zones[+k[0]].steps[+k[1]]); });
  prev.querySelector('.goto').addEventListener('click', function () { if (sel) go(sel); });
  function showZone(zi) {
    full.querySelectorAll('.uvx-fstep .v').forEach(function (v) { v.textContent = visited[v.parentNode.dataset.key] ? '✓' : ''; });
    c1.querySelectorAll('.uvx-fz').forEach(function (b) { b.classList.toggle('open', +b.dataset.zi === zi); });
    preview(cur || zones[zi].steps[0]);
  }
  full.querySelector('.uvx-x').addEventListener('click', function () { full.classList.remove('on'); });

  /* Outils : F7, F20, F19, plein écran, F4 */
  q('.menu').addEventListener('click', function () { tick(); showZone(cur ? cur.zi : 0); full.classList.add('on'); });
  q('.eye').addEventListener('click', function () { tick(); root.classList.toggle('bare'); document.body.classList.toggle('uvx-bare'); this.classList.toggle('off'); });
  q('.blur').addEventListener('click', function () { document.body.classList.toggle('uvx-novign'); this.classList.toggle('off'); });
  /* v1.5.18 — musique. Logique MPskin (lue le 14/10/2026) : si l'autoplay est activé (cfg.play == 1), une scrutation toutes les
     200 ms appelle audio.play() jusqu'à ce que le navigateur l'accepte (premier geste du visiteur) ; elle IGNORE la classe
     user-muted. Le bouton natif [data-trigger="audio"] porte « muted » / « user-muted ». L'iPhone ignore le volume de MPskin.
     Avant v1.5.18 le moteur gardait son propre état, faux dès que MPskin lançait la musique → bouton grisé alors que la musique
     joue, deux clics pour la couper. Désormais l'état affiché est l'INTENTION (sndOn) :
       ordinateur : musique voulue (bouton actif) si l'autoplay est activé ; un clic la coupe ;
       écran tactile : musique coupée (bouton grisé), un clic la lance — sauf OPTIONS.musiqueMobile === true.
     Quand la musique n'est pas voulue, le départ automatique de MPskin est neutralisé : son coupé (muted) le temps que la
     scrutation aboutisse et s'arrête, puis pause et marquage user-muted (MPskin ne la relance plus). Pas de musique → boutons masqués. */
  var sndEl = document.querySelector('.audio-bg'), sndNat = document.querySelector('[data-trigger="audio"]');
  var sndAuto = !!(window.cfg && +cfg.play === 1);
  var sndTouch = window.matchMedia('(pointer:coarse)').matches && OPTIONS.musiqueMobile !== true;
  var sndOn = !!sndEl && sndAuto && !sndTouch;
  function sndSync() {
    [].forEach.call(root.querySelectorAll('.snd'), function (b) { b.classList.toggle('off', !sndOn); if (!sndEl) b.style.display = 'none'; });
  }
  function sndMark(off) { if (!sndNat) return; if (off) sndNat.classList.add('muted', 'user-muted'); else sndNat.classList.remove('muted', 'user-muted'); }
  function sndToggle() {
    if (!sndEl) return;
    sndOn = !sndOn;
    try {
      if (sndOn) { sndEl.muted = false; sndMark(false); var pr = sndEl.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else { sndMark(true); if (sndEl.paused) sndEl.muted = true; else sndEl.pause(); }
    } catch (e) {}
    sndSync();
  }
  if (sndEl) {
    if (!sndOn && sndAuto) { sndEl.muted = true; sndMark(true); }
    sndEl.addEventListener('playing', function () {
      if (sndOn) { sndEl.muted = false; return; }
      /* départ automatique non voulu : laisser la promesse de MPskin aboutir (sa scrutation s'arrête), puis couper */
      setTimeout(function () { if (sndOn) { sndEl.muted = false; return; } try { sndEl.pause(); } catch (e) {} sndMark(true); sndEl.muted = false; }, 80);
    });
    sndEl.addEventListener('ended', function () { if (!sndEl.loop) { sndOn = false; sndSync(); } });
    /* clic sur le bouton natif de MPskin (s'il est visible) : on suit son nouvel état */
    if (sndNat) sndNat.addEventListener('click', function () { setTimeout(function () { sndOn = !sndNat.classList.contains('muted'); if (sndOn) sndEl.muted = false; sndSync(); }, 0); });
  }
  q('.snd').addEventListener('click', sndToggle);
  sndSync();
  q('.fs').addEventListener('click', function () {
    var d = document; if (!d.fullscreenElement) d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); else d.exitFullscreen();
  });
  function onKey(e) { if (e.key === 'Escape') { modal.classList.remove('on'); full.classList.remove('on'); epClose(); var a = root.querySelector('.uvx-ans'); if (a) a.classList.remove('on'); if (v13) v13.onGo(); } }
  window.addEventListener('keydown', onKey, true);

  /* ---------- F5 : points de déplacement libellés (projection SDK) ---------- */
  /* SDK : DEVY conseille cfg.extendMPskin.push(fn). Constaté le 07/10/2026 : c'est un simple tableau, un rappel poussé APRÈS
     l'initialisation n'est jamais appelé. Donc : SDK déjà prêt → on le prend ; sinon → extendMPskin. */
  /* DEVY 09/10 : cfg.extendMPskin n'est lu qu'une fois au démarrage ; cfg.mpSdk est renseigné dès que le SDK est prêt ;
     aucun événement officiel « SDK prêt ». Donc : cfg.mpSdk s'il existe, sinon inscription ET scrutation (100 ms, 30 s max).
     Chaque module n'est appelé qu'UNE fois, chacun isolé dans un try. */
  var sdk = (window.cfg && cfg.mpSdk) || null, hsSubs = [], sdkWait = [], sdkPoll = null, sdkT0 = Date.now();
  function sdkRun(fn, s) { try { fn(s); } catch (e) { console.warn('[UVX] module SDK en erreur', e); } }
  function sdkReady(s) {
    if (!s || !sdkWait) return; sdk = sdk || s;
    if (sdkPoll) { clearInterval(sdkPoll); sdkPoll = null; }
    var w = sdkWait; sdkWait = []; w.forEach(function (fn) { sdkRun(fn, sdk); });
  }
  function withSdk(fn) {
    if (!sdk && window.cfg && cfg.mpSdk) sdk = cfg.mpSdk;
    if (sdk) return sdkRun(fn, sdk);
    if (!sdkWait) return;
    sdkWait.push(fn);
    if (sdkPoll) return;
    try { cfg.extendMPskin.push(sdkReady); } catch (e) {}
    sdkPoll = setInterval(function () {
      if (window.cfg && cfg.mpSdk) sdkReady(cfg.mpSdk);
      else if (Date.now() - sdkT0 > 30000) { clearInterval(sdkPoll); sdkPoll = null; sdkWait = [];
        console.warn('[UVX] SDK Matterport absent après 30 s : modules qui en dépendent désactivés'); waitOff(); }
    }, 100);
  }
  /* v1.5.2 : 3D prête → les déplacements demandés trop tôt sont rejoués (voir go) */
  withSdk(function (s) {
    try { s.App.state.subscribe(function (a) {
      if (/playing/i.test(String(a && a.phase))) waitPix(s);   /* v1.5.20 : « playing » ne veut pas dire « image affichée » (mobile lent : 30 à 100 s d'écran noir) → on attend une vraie image */
      if (ready3d || !/playing/i.test(String(a && a.phase))) return;
      if (Date.now() - t3d0 < 400) set3dReady(); else setTimeout(set3dReady, 2500);   /* déjà prêt (relance) : tout de suite */
    }); } catch (e) { set3dReady(); waitOff(); }
  });
  setTimeout(set3dReady, 40000);   /* filet : jamais de navigation bloquée */
  /* v1.2.3 : le « ss » des liens MPskin compte à partir de 1, l'index Matterport (cfg.sweepR) à partir de 0.
     Vérifié en ouvrant ?ss=451 / 447 / 624 : le point atteint a l'index 450 / 446 / 623. */
  var byIdx = {}; try { Object.values(cfg.sweepR || {}).forEach(function (r) { byIdx[r.index + 1] = r.uuid; }); } catch (e) {}
  var dests = [];
  flat().forEach(function (st) {
    try {
      var sid = byIdx[new URL(st.el.href, location.href).searchParams.get('ss')];
      var sw = sid && cfg.sweepData && cfg.sweepData[sid];
      if (!sw) return;
      var b = document.createElement('button'); b.className = 'uvx-hs';
      b.innerHTML = '<span class="c">↑</span><span class="l">' + st.parts.name + (st.parts.fig ? ' · ' + st.parts.fig : '') + '</span>';
      b.onmouseenter = function () { hsLayer.classList.add('hovering'); };
      b.onmouseleave = function () { hsLayer.classList.remove('hovering'); };
      b.onclick = function () { hsLayer.classList.remove('hovering'); go(st); };
      hsLayer.appendChild(b);
      dests.push({ st: st, sid: sid, pos: sw.position, floor: sw.floorInfo && sw.floorInfo.sequence, b: b });
    } catch (e) {}
  });
  if (!CHAMP) withSdk(function (sdk) { if (!sdk.Camera || !sdk.Conversion) return;
    var pose = null, curSid = null;
    var hsUpdate = function () {
      if (!pose || !curSid) return;
      var f = host.querySelector('iframe.showcase'), size = { w: f.clientWidth, h: f.clientHeight };
      var cs = cfg.sweepData && cfg.sweepData[curSid], fl = cs && cs.floorInfo && cs.floorInfo.sequence;   /* v1.6.1 : sweepData peut n'être pas encore chargé quand le SDK annonce la première position */
      dests.forEach(function (d) {
        var dist = Math.hypot(d.pos.x - pose.position.x, d.pos.y - pose.position.y, d.pos.z - pose.position.z);
        if (d.sid !== curSid && d.floor === fl && dist > OPTIONS.hotspotMin && dist < OPTIONS.hotspotMax) {
          var s = sdk.Conversion.worldToScreen({ x: d.pos.x, y: d.pos.y - 1.2, z: d.pos.z }, pose, size);
          if (s.z > 0 && s.z < 1 && s.x > 20 && s.x < size.w - 20 && s.y > 60 && s.y < size.h - 90) {
            d.b.style.display = 'flex'; d.b.style.left = s.x + 'px'; d.b.style.top = s.y + 'px'; return;
          }
        }
        d.b.style.display = 'none';
      });
    };
    try { hsSubs.push(sdk.Sweep.current.subscribe(function (s) { curSid = s.sid || s.id; hsUpdate(); })); } catch (e) {}
    try { hsSubs.push(sdk.Camera.pose.subscribe(function (p) { pose = p; hsUpdate(); })); } catch (e) {}
  });

  /* ---------- v1.2.2 : le carton suit le visiteur ----------
     Arrivée à pied sur un point de scan qui est aussi une étape du menu → cette étape devient l'étape courante
     (carton, menu, compteur), sans relancer de déplacement. Point partagé par plusieurs étapes : on garde la zone en cours. */
  var stepsBySid = {};
  flat().forEach(function (st) {
    try { var sid = byIdx[new URL(st.el.href, location.href).searchParams.get('ss')];
      if (sid) { st.sid = sid; (stepsBySid[sid] = stepsBySid[sid] || []).push(st); } } catch (e) {}
  });
  if (!CHAMP) withSdk(function (sdk) {
    try { hsSubs.push(sdk.Sweep.current.subscribe(function (s) {
      var sid = s && (s.sid || s.id), list = sid && stepsBySid[sid];
      /* v1.2.3 (demande de Mickaël) : point de scan sans fiche propre → le carton disparaît plutôt que de décrire un autre espace */
      if (!list || !list.length) { if (cur && cur.sid && sid && sid !== cur.sid && !cardAway) { cardAway = true; render(); } return; }
      if (cur && list.indexOf(cur) >= 0) { if (cardAway) { cardAway = false; render(); } return; }
      cardAway = false;
      var st = (cur && list.filter(function (x) { return x.zi === cur.zi; })[0]) || list[0];
      cur = st; visited[st.key] = 1;
      try { localStorage.setItem(LS, JSON.stringify(visited)); } catch (e) {}
      try { document.title = st.parts.name + ' — ' + baseTitle; } catch (e) {}
      render(); cfgRefresh();
      if (v13 && v13.onWalk) v13.onWalk(st);
    })); } catch (e) {}
  });

  /* ---------- F15 : même salle, autre configuration (photo 360 en surimpression) ---------- */
  var pv = null, cfgBox = q('.uvx-cfg');
  function loadPannellum(cb) {
    if (window.pannellum) return cb();
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css'; document.head.appendChild(l);
    var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js'; s.onload = cb; document.head.appendChild(s);
  }
  /* Une balise Hotspot Images pointe vers la page panorama de MPskin (/fr/pano/…) : on y lit l'URL de l'image équirectangulaire. */
  function cfgResolve(c, cb) {
    if (c.url || !c.pano) return cb(c.url);
    fetch(c.pano, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) {
      /* panoramaFull = image pleine définition ; panorama = aperçu 800 px chargé en premier par MPskin */
      var m = t.match(/["']?panoramaFull["']?\s*:\s*["']([^"']+)["']/) || t.match(/["']?panorama["']?\s*:\s*["']([^"']+)["']/);
      c.url = m ? m[1].replace(/\\\//g, '/') : null;
      if (!c.url) console.warn('[UVX] panorama introuvable dans', c.pano);
      cb(c.url);
    }).catch(function (e) { console.warn('[UVX] panorama', e); cb(null); });
  }
  function cfgShow(c) {
    if (!c.url) return cfgResolve(c, function (u) { if (u) cfgShow(c); });
    loadPannellum(function () {
      if (!sdk) return;
      sdk.Camera.getPose().then(function (p) {
        if (pv) { try { pv.destroy(); } catch (e) {} }
        pv = pannellum.viewer(pano, { type: 'equirectangular', panorama: c.url, autoLoad: true, yaw: -p.rotation.y + (c.yawOffset || 0),
          pitch: p.rotation.x, hfov: 100, showControls: false, compass: false, crossOrigin: 'anonymous' });
        pv.on('load', function () { pano.classList.add('on'); });
      });
    });
  }
  function cfgHide() {
    pano.classList.remove('on');
    setTimeout(function () { if (pv && !pano.classList.contains('on')) { try { pv.destroy(); } catch (e) {} pv = null; } }, 800);
  }
  function cfgRefresh() {
    cfgHide();
    var list = cur && byKey(OPTIONS.configs, cur.parts.name);
    if (!list) { cfgBox.style.display = 'none'; return; }
    cfgBox.innerHTML = '<div class="eb">' + T('Même salle, autre configuration') + '</div><b>' + cur.parts.name + '</b><div class="chips"><button class="chip on" data-i="-1">' + T('Vue 3D') + '</button>' +
      list.map(function (c, i) { return '<button class="chip" data-i="' + i + '">' + c.label + '</button>'; }).join('') + '</div>';
    cfgBox.style.display = '';
    cfgBox.querySelectorAll('.chip').forEach(function (b) {
      b.onclick = function () {
        tick(); cfgBox.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        var i = +b.dataset.i; if (i < 0) cfgHide(); else cfgShow(list[i]);
      };
    });
  }

  /* ---------- F16 : épisodes vidéo, la visite se place sur l'étape de l'épisode ---------- */
  var eps = OPTIONS.episodes;
  if (!eps) eps = [];   /* v1.2.0 : sans balises « · Vidéo · Ép. N » ni épisodes dans la fiche, pas de visite guidée */
  if (false) {
    var mp4 = ((cfg.vsConf && cfg.vsConf.objects) || []).filter(function (o) { return /\.mp4/i.test(o.srcUrl || ''); }).map(function (o) { return o.srcUrl; });
    var all = flat();
    eps = mp4.slice(0, 3).map(function (v, i) { var st = all[[0, 1, all.length - 1][i]]; return { title: st ? st.parts.name : 'Épisode ' + (i + 1), video: v, step: st && st.parts.name }; });
  }
  var ep = q('.uvx-ep'), epBtn = q('.uvx-epbtn');
  if (!eps.length) epBtn.style.display = 'none';
  ep.querySelector('.chips').innerHTML = eps.map(function (e, i) { return '<button class="chip" data-i="' + i + '">Ép. ' + (i + 1) + ' · ' + e.title + '</button>'; }).join('');
  ep.querySelector('.frame').classList.toggle('v916', !!OPTIONS.vertical);
  function epResolve(e, cb) {
    if (e.video || !e.player) return cb();
    fetch(e.player, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/https?:[^"'\s<>]+?\.mp4[^"'\s<>]*/i);
      e.video = m ? m[0].replace(/\\\//g, '/').replace(/&amp;/g, '&') : null;
      if (!e.video) console.warn('[UVX] vidéo introuvable dans', e.player);
      cb();
    }).catch(function (x) { console.warn('[UVX] vidéo', x); cb(); });
  }
  function epPlay(i) {
    var e = eps[i];
    if (!e.video && e.player) return epResolve(e, function () { if (e.video) epPlay(i); });
    tick();
    ep.querySelector('h3').textContent = e.title;
    ep.querySelector('.frame').innerHTML = /youtu|vimeo/.test(e.video)
      ? '<iframe allow="autoplay; fullscreen" src="' + e.video + (e.video.indexOf('?') < 0 ? '?' : '&') + 'autoplay=1&rel=0"></iframe>'
      : '<video src="' + e.video + '" autoplay playsinline controls></video>';
    ep.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', +c.dataset.i === i); });
    if (e.step) go(stepByName(e.step));
    ep.classList.add('on');
  }
  function epClose() { ep.classList.remove('on'); ep.querySelector('.frame').innerHTML = ''; }
  ep.querySelectorAll('.chip').forEach(function (c) { c.onclick = function () { epPlay(+c.dataset.i); }; });
  ep.querySelector('.uvx-x').onclick = epClose;
  ep.onclick = function (e) { if (e.target === ep) epClose(); };
  epBtn.onclick = function () { epPlay(0); };

  /* ---------- F17 (maquette) : une question sur le lieu ---------- */
  var ask = q('.uvx-ask'), askIn = ask.querySelector('input'), ans = ask.querySelector('.ans');
  askIn.placeholder = OPTIONS.askLabel || T('Une question ?');   /* le libellé du lieu (« Une question sur le CID ? ») vient de la fiche client */
  ['keydown', 'keyup', 'keypress'].forEach(function (t) { askIn.addEventListener(t, function (e) { e.stopPropagation(); }); });
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stepFor(name) {
    if (!name) return null;
    var n = norm(name).join(' ');
    return stepByName(name) || flat().filter(function (s) { return norm(s.parts.name).join(' ') === n; })[0] || null;
  }
  function spaceHits(text) {   /* recherche d'espaces par leur nom (inchangée) */
    var w = norm(text);
    return flat().map(function (st) {
      var hay = norm(st.label + ' ' + (st.group || '') + ' ' + (st.fiche ? st.fiche.title + ' ' + st.fiche.lead : ''));
      var sc = w.filter(function (x) { return hay.some(function (h) { return h.indexOf(x) === 0 || x.indexOf(h) === 0; }); }).length;
      return { st: st, sc: sc };
    }).filter(function (h) { return h.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
  }
  function mailto(question) {
    var c = OPTIONS.contact; if (!c || !c.email) return '';
    var body = T('Bonjour,\n\nMa question : ') + question + '\n\n' + T('(Question posée depuis la visite virtuelle') + (cur ? T(', espace « {s} »', { s: cur.parts.name }) : '') + '.)\n';
    return 'mailto:' + (c.envoi || c.email) + '?subject=' + encodeURIComponent(T('Question depuis la visite virtuelle')) + '&body=' + encodeURIComponent(body);
  }
  function contactBtns(question) {
    var c = OPTIONS.contact; if (!c) return '';
    return (c.email ? '<a class="lnk" href="' + mailto(question) + '">' + esc(T('✉ Écrire à {nom}', { nom: c.nom || T("l'équipe") })) + '</a>' : '') +
      (c.tel ? '<a class="lnk ghost" href="tel:' + c.tel.replace(/[^\d+]/g, '') + '">☎ ' + esc(c.tel) + '</a>' : '');
  }
  function logMiss(question) {   /* questions sans réponse : matière première pour enrichir la FAQ */
    try { var k = 'uvx-faq-miss', a = JSON.parse(localStorage.getItem(k) || '[]'); a.push({ q: question, t: Date.now(), espace: cur ? cur.parts.name : '' }); localStorage.setItem(k, JSON.stringify(a.slice(-200))); } catch (e) {}
  }
  function showEntry(e, question, others, spaces) {
    var t = ans.querySelector('.txt'), l = ans.querySelector('.links');
    var st = stepFor(e.step), btn = [];
    if (st) btn.push({ st: st, lbl: T('Voir {s} →', { s: st.parts.name }) });
    (spaces || []).forEach(function (h) { if (btn.length < 3 && !btn.some(function (b) { return b.st === h.st; })) btn.push({ st: h.st, lbl: h.st.parts.name + ' →', ghost: 1 }); });
    t.innerHTML = '<div class="eb">' + esc(e.theme || T('Questions fréquentes')) + '</div><div class="qq">' + esc(e.q) + '</div>' + esc(e.r) +
      (others && others.length ? '<div class="also"><div class="eb">' + T('Voir aussi') + '</div>' + others.map(function (o, i) { return '<button type="button" data-o="' + i + '">' + esc(o.e.q) + '</button>'; }).join('') + '</div>' : '') +
      (OPTIONS.contact && OPTIONS.contact.email ? '<div class="foot">' + T('Besoin d\'une précision ?') + ' <a href="' + mailto(question) + '">' + esc(T('Écrire à {nom}', { nom: OPTIONS.contact.nom || T("l'équipe") })) + '</a></div>' : '');
    l.innerHTML = btn.map(function (b, i) { return '<button class="lnk' + (b.ghost ? ' ghost' : '') + '" type="button" data-i="' + i + '">' + esc(b.lbl) + '</button>'; }).join('');
    l.querySelectorAll('.lnk').forEach(function (b) { b.onclick = function () { go(btn[+b.dataset.i].st); ans.classList.remove('on'); }; });
    t.querySelectorAll('.also button').forEach(function (b) { b.onclick = function () { showEntry(others[+b.dataset.o].e, question, [], []); }; });
    ans.scrollTop = 0;
  }
  /* v1.4 — décision de Mickaël : une question d'hébergement (chambres, couchage, résidentiel…) ne reçoit que la capacité
     d'hébergement ; une question de stationnement, que la capacité de stationnement. Le chercheur de salles se retire,
     et la FAQ reçoit la question débarrassée de la jauge (« 80 personnes ») pour viser le bon thème. */
  var HEB = /(chambres?|h[ée]bergement|h[ée]berger|couchages?|dormir|nuit[ée]?e?s?\b|r[ée]sidences?\b|lits?\b|loger|logement|bedrooms?|accommodation|overnight|sleep\w*|kamers?|overnacht\w*|slapen|logies|zimmer|übernachtung\w*|schlafen|unterkunft|hotelzimmer|betten?|habitaci[óo]n\w*|alojamiento|dormir|pernoct\w*|camas?)/i;
  var PARK = /(parkings?|stationn\w*|garer|se garer|car ?park|parkeer\w*|parkeren|parkpl[äa]tz\w*|parken|stellpl[äa]tz\w*|aparcamiento|aparcar|estacionamiento|plazas de garaje)/i;
  var JAUGEW = /\d[\d\s.]*|\b(personnes?|pers|participants?|pax|places?|invit[ée]s?|collaborateurs?|convives|gens|people|persons?|guests?|personen|deelnemers|gasten|plaatsen|teilnehmer\w*|gäste|plätze|personas|asistentes|invitados|plazas)\b/gi;
  function answer(text) {
    if (v13 && v13.finder(text)) return;
    var topic = HEB.test(text) ? 'heb' : PARK.test(text) ? 'park' : '';
    var ftext = topic ? text.replace(JAUGEW, ' ') + (topic === 'heb' ? ' hébergement chambres' : ' parking') : text;
    var r = FAQ.ask(ftext), h = FAQ.decide(r, OPTIONS.faqSeuil), sp = topic ? [] : spaceHits(text);
    var t = ans.querySelector('.txt'), l = ans.querySelector('.links');
    var named = sp.filter(function (x) { return norm(x.st.parts.name).some(function (w) { return norm(text).indexOf(w) >= 0 && w.length > 4; }); });
    /* la question n'est qu'un nom d'espace (« salle Gatsby ») et la FAQ ne parle pas de cet espace : on y conduit */
    var qw = norm(text), pure = named.length && qw.length && qw.every(function (w) { return norm(named[0].st.parts.name).indexOf(w) >= 0; });
    if (h && pure && stepFor(h.e.step) !== named[0].st) h = null;
    if (h) {
      var others = r.hits.slice(1, 4).filter(function (o) { return o.cov >= 0.4 && o.e !== h.e; }).slice(0, 2);
      showEntry(h.e, text, others, named.slice(0, 2));
    } else if (sp.length && sp[0].sc >= Math.max(1, norm(text).length - 1)) {
      /* pas de FAQ, mais la question nomme un espace : on y conduit */
      var top = sp[0].st, hits = sp.slice(0, 3);
      t.textContent = top.fiche ? top.fiche.lead : (top.parts.name + (top.parts.fig ? ' — ' + top.parts.fig : '') + '.');
      l.innerHTML = hits.map(function (x, i) { return '<button class="lnk" type="button" data-i="' + i + '">' + esc(x.st.parts.name) + ' →</button>'; }).join('');
      l.querySelectorAll('.lnk').forEach(function (b) { b.onclick = function () { go(hits[+b.dataset.i].st); ans.classList.remove('on'); }; });
    } else {
      logMiss(text);
      var c = OPTIONS.contact;
      t.innerHTML = '<div class="eb">' + T('Une question précise') + '</div>' + T('Je n\'ai pas de réponse fiable à cette question dans les informations du lieu.') +
        (c ? ' ' + esc(T('{nom} vous répond directement', { nom: c.nom ? c.nom.charAt(0).toUpperCase() + c.nom.slice(1) : T("L'équipe") })) + (c.libelle ? ' (' + esc(c.libelle) + ')' : '') + '.' : T(' Essayez avec le nom d\'une salle, une capacité ou un usage.'));
      l.innerHTML = contactBtns(text);
    }
    ans.classList.add('on');
  }
  ask.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); if (askIn.value.trim()) { tick(); answer(askIn.value); } });
  ans.querySelector('.close').onclick = function () { ans.classList.remove('on'); };

  /* ---------- Mode « champ seul » : placement autour de l'interface MPskin classique ----------
     Ordinateur / tablette : le menu natif ouvert occupe 360 px à droite → le champ se centre dans l'espace restant.
     Téléphone : menu rabattu par défaut ; ouvert, il couvre l'écran → le champ s'efface (classe cov).
     Toujours au-dessus de la barre native du bas (.action-box.bottom), mesurée. */
  var champObs = null, champT = [];
  function champPlace() {
    if (!CHAMP) return;
    var W = window.innerWidth, H = window.innerHeight, left = 0, right = W, bottom = 16;
    /* L'état du menu se lit sur la classe « on » de .nav-box (posée dès le clic) ; sa largeur sur .nav-cnt.
       On ne se fie pas à la position de .nav-cnt : il glisse pendant ~1 s à l'ouverture comme à la fermeture. */
    var nb = document.querySelector('.nav-box'), nc = document.querySelector('.nav-cnt');
    if (nb && nc && nb.classList.contains('on') && getComputedStyle(nb).display !== 'none') {
      var mw = Math.min(W, nc.offsetWidth || 360);
      if (document.querySelector('.ui-wrap.ui-pos-2')) left = mw; else right = W - mw;
    }
    var ab = document.querySelector('.action-box.my-ui.bottom');
    if (ab) { var b = ab.getBoundingClientRect(); if (b.height > 0 && b.top < H) bottom = Math.round(H - b.top + 10); }
    /* Clavier virtuel (téléphone) : il réduit la zone visible sans toujours changer innerHeight → remonter le champ au-dessus. */
    var vv = window.visualViewport;
    if (vv && ask.contains(document.activeElement)) { var kb = Math.round(H - (vv.height + vv.offsetTop)); if (kb > 80) bottom = Math.max(bottom, kb + 10); }
    var avail = right - left - 24, w = Math.min(480, avail);
    ask.classList.toggle('cov', avail < 240);
    if (avail < 240) { ans.classList.remove('on'); return; }
    var st = root.style; st.setProperty('--uvx-cw', Math.round(w) + 'px');
    st.setProperty('--uvx-cl', Math.round(left + (right - left - w) / 2) + 'px'); st.setProperty('--uvx-cb', bottom + 'px');
  }
  function champFrame() { (window.requestAnimationFrame || setTimeout)(champPlace); }
  function champSoon() { champPlace(); champT.forEach(clearTimeout); champT = [120, 400, 1200].map(function (t) { return setTimeout(champFrame, t); }); }
  if (CHAMP) {
    root.classList.add('uvx-champ'); document.body.classList.add('uvx-champ-on');
    if (MODULES) { root.style.display = 'none'; document.body.classList.add('uvx-modules-on'); }
    ask.querySelector('.ceye').addEventListener('click', function () {
      tick(); var h = ask.classList.toggle('hid'); if (h) ans.classList.remove('on');
      this.title = h ? T('Afficher le champ de question') : T('Masquer le champ de question');
    });
    champObs = new MutationObserver(champSoon);
    ['.nav-box', '.nav-cnt', '.action-box.my-ui.bottom'].forEach(function (s) { var n = document.querySelector(s); if (n) champObs.observe(n, { attributes: true, attributeFilter: ['class', 'style'] }); });
    window.addEventListener('resize', champSoon);
    if (window.visualViewport) { visualViewport.addEventListener('resize', champSoon); visualViewport.addEventListener('scroll', champSoon); }
    ask.addEventListener('focusin', champSoon); ask.addEventListener('focusout', champSoon);
    champSoon(); setTimeout(champPlace, 1500); setTimeout(champPlace, 5000);
  }
  /* v1.1.0 — mode complet sur téléphone : le champ est en bas d'écran ; quand le clavier virtuel s'ouvre, on le remonte
     au-dessus (visualViewport), puis on le rend à sa place à la fermeture. */
  function kbPlace() {
    if (CHAMP) return;
    var vv = window.visualViewport, kb = 0;
    if (vv && ask.contains(document.activeElement)) kb = Math.round(window.innerHeight - (vv.height + vv.offsetTop));
    ask.style.bottom = kb > 80 ? (kb + 12) + 'px' : '';
  }
  function kbSoon() { kbPlace(); setTimeout(kbPlace, 300); setTimeout(kbPlace, 800); }
  if (!CHAMP) {
    if (window.visualViewport) { visualViewport.addEventListener('resize', kbSoon); visualViewport.addEventListener('scroll', kbSoon); }
    ask.addEventListener('focusin', kbSoon); ask.addEventListener('focusout', kbSoon);
  }


  /* ---------- Vue aérienne d'accueil (v1.2.0) — effets de l'interface UniVirtuel sur les hotspots des images interactives MPskin ----------
     La popup d'entrée MPskin (.click-trigger-cnt-start, data-media-type="pano") ouvre /fr/pano/<id> dans une iframe
     Fancybox du même site. On y injecte une feuille de style et deux écouteurs :
       · halo battant sur tous les hotspots, interrompu dès qu'un hotspot est survolé ;
       · hotspot survolé (souris) : icône agrandie, libellé en pastille, les autres voilés ;
       · écran tactile : pas d'effet de survol, le 1er toucher déclenche directement l'action MPskin.
     MPskin recrée les hotspots au chargement de l'image pleine définition : tout passe par la feuille de style et
     par des écouteurs posés sur le document, jamais sur les hotspots eux-mêmes.
     Avec l'écran d'accueil du moteur : la popup est masquée pendant l'accueil (elle se charge derrière),
     puis révélée — ou ouverte — au clic sur « Démarrer la visite ». */
  var aero = (function () {
    if (OPTIONS.aerien === false) return null;
    var trig = document.querySelector('.click-trigger-cnt-start');
    if (!trig || trig.getAttribute('data-media-type') !== 'pano') return null;
    /* pastille = couleur principale de la charte du client, texte clair ou foncé selon le contraste (exigence de Mickaël) */
    var pill = CHARTE.vars['--uvx-panel-rgb'] || '43,47,54', pillTx = CHARTE.vars['--uvx-fg'] || '#ffffff', font = CHARTE.vars['--uvx-font'];
    var halo = String(OPTIONS.aerienHalo || '#ffffff');
    var hr = /^#?([0-9a-f]{6})$/i.exec(halo.trim()); var hrgb = hr ? [0, 2, 4].map(function (i) { return parseInt(hr[1].substr(i, 2), 16); }).join(',') : '255,255,255';
    var CSS = '@keyframes uvxAeroHalo{0%{box-shadow:0 0 0 0 rgba(' + hrgb + ',.6)}60%{box-shadow:0 0 0 14px rgba(' + hrgb + ',0)}100%{box-shadow:0 0 0 0 rgba(' + hrgb + ',0)}}\n' +
      'html.pano div.custom-tooltip{transition:opacity .35s ease}\n' +
      'html.pano div.custom-tooltip .icon{display:block;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.95),0 3px 12px rgba(0,0,0,.35);animation:uvxAeroHalo 3.2s cubic-bezier(.25,.6,.3,1) infinite;transition:transform .35s cubic-bezier(.2,.8,.2,1);transform-origin:50% 50%}\n' +
      'html.pano.uvx-aero-focus div.custom-tooltip .icon{animation:none}\n' +
      'html.pano.uvx-aero-focus div.custom-tooltip:not(.uvx-on){opacity:.28}\n' +
      'html.pano div.custom-tooltip.uvx-on{z-index:1000!important}\n' +
      'html.pano div.custom-tooltip.uvx-on .icon{transform:scale(1.35)}\n' +
      'html.pano div.custom-tooltip .tt-wrap{visibility:hidden!important;opacity:0;position:absolute!important;left:100%!important;top:50%!important;margin:0 0 0 14px!important;width:auto!important;max-width:none!important;transform:translate(-6px,-50%);transition:opacity .3s,transform .3s;pointer-events:none;white-space:nowrap}\n' +
      'html.pano div.custom-tooltip.uvx-left .tt-wrap{left:auto!important;right:100%!important;margin:0 14px 0 0!important;transform:translate(6px,-50%)}\n' +
      'html.pano div.custom-tooltip.uvx-on .tt-wrap{visibility:visible!important;opacity:1;transform:translate(0,-50%)}\n' +
      'html.pano div.custom-tooltip .tt-wrap .tt{display:inline-block;background:rgba(' + pill + ',.9)!important;color:' + pillTx + '!important;font:600 11px/1 ' + font + ';letter-spacing:.2em;text-transform:uppercase;padding:9px 14px 8px;border-radius:999px;box-shadow:0 0 0 1px rgba(255,255,255,.18),0 6px 18px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}\n' +
      'html.pano div.custom-tooltip span:after,html.pano div.custom-tooltip:hover span:after{display:none!important;content:none!important}\n' +
      '@media (max-width:767px){html.pano div.custom-tooltip .icon{transform:scale(.8)}html.pano div.custom-tooltip.uvx-on .icon{transform:scale(1.1)}html.pano div.custom-tooltip .tt-wrap .tt{font-size:10px;letter-spacing:.16em;padding:8px 12px 7px}}\n';
    var obs = null, timers = [], touch = window.matchMedia && matchMedia('(hover: none)').matches;
    function enhance(fr) {
      var d; try { d = fr.contentDocument; } catch (e) { return; }
      if (!d || !d.documentElement || !/\bpano\b/.test(d.documentElement.className) || d.getElementById('uvx-aero')) return;
      var st = d.createElement('style'); st.id = 'uvx-aero'; st.textContent = CSS; (d.head || d.documentElement).appendChild(st);
      var w = fr.contentWindow, cur = null;
      function hsOf(t) { return t && t.closest ? t.closest('div.custom-tooltip') : null; }
      function focus(h) {
        if (cur && cur !== h) cur.classList.remove('uvx-on', 'uvx-left');
        cur = h;
        if (h) { var r = h.getBoundingClientRect(); h.classList.toggle('uvx-left', r.left > w.innerWidth * 0.62); h.classList.add('uvx-on'); }
        d.documentElement.classList.toggle('uvx-aero-focus', !!h);
      }
      d.addEventListener('mouseover', function (e) { if (!touch) focus(hsOf(e.target)); }, true);
      d.addEventListener('mouseout', function (e) { if (!touch && !e.relatedTarget) focus(null); }, true);
      /* téléphone et tablette (pas de survol) : aucun effet, le 1er toucher envoie directement dans la visite,
         (décision de Mickaël, 09/10/2026) — le halo reste. */
    }
    function scan() { document.querySelectorAll('.fancybox-container iframe').forEach(function (fr) {
      if (!/\/pano\//.test(fr.src || '')) return;
      enhance(fr); if (!fr.__uvxAero) { fr.__uvxAero = 1; fr.addEventListener('load', function () { enhance(fr); }); }
    }); }
    function popOpen() { return !!document.querySelector('.fancybox-container.open-fancybox-pano, .fancybox-container iframe[src*="/pano/"]'); }
    var acc = null, accDue = false, popWasOpen = null;   /* v1.5 : bloc d'accueil sur la vue aérienne (fourni après la création de v13) */
    function accTick() {
      var cont = document.querySelector('.fancybox-container.open-fancybox-pano') || (function () { var f = document.querySelector('.fancybox-container iframe[src*="/pano/"]'); return f ? f.closest('.fancybox-container') : null; })();
      var cur = document.querySelector('.uvx-aacc');
      /* v1.5.5 : vue aérienne rouverte par l'interface MPskin (modes champ / modules) → le bloc revient avec elle */
      if (popWasOpen === false && cont && acc) accDue = true;
      popWasOpen = !!cont;
      if (cur && (!cont || !cont.contains(cur))) cur.remove();   /* vue fermée (point cliqué, croix) : le bloc part avec elle */
      if (accDue && acc && cont && !(window.cfg && cfg.targetUrl)) { accDue = false; acc(cont); }
    }
    obs = new MutationObserver(function () { scan(); accTick(); });
    obs.observe(document.body, { childList: true, subtree: true });
    scan();
    return {
      hold: function () { document.body.classList.add('uvx-aero-wait'); },
      reveal: function () {
        document.body.classList.remove('uvx-aero-wait');
        if (window.cfg && cfg.targetUrl) return;            /* lien profond : MPskin n'ouvre pas la popup, nous non plus */
        timers.push(setTimeout(function () {                 /* laisser à MPskin le temps de l'ouvrir lui-même */
          if (!popOpen() && window.jQuery) jQuery('.click-trigger-cnt-start').first().trigger('click');
        }, 450));
        timers.push(setTimeout(scan, 600), setTimeout(scan, 2000));
      },
      open: function () { accDue = !!acc; if (!popOpen() && window.jQuery) jQuery('.click-trigger-cnt-start').first().trigger('click'); timers.push(setTimeout(scan, 800), setTimeout(accTick, 900)); },
      accueil: function (fn, now) { acc = fn; accDue = !!(fn && now); accTick(); },
      /* v1.5.14 : lien direct — MPskin ouvre quand même sa popup d'entrée ; on la referme dès qu'elle apparaît (masquée entre-temps) */
      skip: function () {
        var t0 = Date.now(), done = function () { document.documentElement.classList.remove('uvx-deep'); };
        var iv = setInterval(function () {
          if (popOpen()) { clearInterval(iv);
            if (window.jQuery && jQuery.fancybox && jQuery.fancybox.close) jQuery.fancybox.close();
            else { var x = document.querySelector('.fancybox-container .fancybox-button--close'); if (x) x.click(); }
            setTimeout(done, 900); }
          else if (Date.now() - t0 > 12000) { clearInterval(iv); done(); }
        }, 200);
      },
      stop: function () { if (obs) obs.disconnect(); timers.forEach(clearTimeout); var a = document.querySelector('.uvx-aacc'); if (a) a.remove(); },
      scan: scan
    };
  })();

  /* =====================================================================
     v1.3 — interface « organisateur d'événement ». Uniquement l'habillage : la navigation passe toujours par
     go() (lien natif du menu MPskin), le contenu vient toujours des balises. Rien n'est écrit dans MPskin.
     ===================================================================== */
  var v13 = CHAMP ? null : (function () {
    var LB = {   /* libellés de l'interface — réglables par client (fiche client « libelles ») ; les noms d'espaces et de zones, jamais */
      espaces: 'Salles & espaces', reperage: 'Mon repérage', reperageCourt: 'Repérage', dansReperage: 'Dans mon repérage', proposer: 'Demander une proposition', ajouter: 'Ajouter à mon repérage',
      retirer: 'Retiré du repérage', aller: 'Y aller', autres: 'Autres espaces', plan: 'Plan', recherche: 'Salle, jauge, question…', fiche: 'Lire la fiche', reduire: 'Réduire la fiche',
      briefTitre: 'Préparez votre repérage', briefTexte: 'Facultatif — la visite s\'adapte à vos réponses',   /* v1.5.9 : ne compte plus les questions (hébergement en option) */
      briefGo: 'Commencer le repérage', briefLibre: 'Visiter librement', participants: 'Nombre de participants', format: 'Format',
      tout: 'Tout', trouver: 'Trouver une salle pour', voir: 'Voir', convient: 'Convient à', personnes: 'personnes', evenement: 'Votre événement'
    };
    Object.keys(LB).forEach(function (k) { LB[k] = T(LB[k]); });
    Object.keys(OPTIONS.libelles || {}).forEach(function (k) { if (OPTIONS.libelles[k]) LB[k] = OPTIONS.libelles[k]; });
    var FORMATS = OPTIONS.formats || ['Séminaire résidentiel', 'Journée d\'étude', 'Convention / plénière', 'Soirée de gala', 'Team building', 'Comité de direction'].map(function (f) { return T(f); });
    /* v1.5.8 — hébergement : la fiche client décide (OPTIONS.hebergement = true / false) ; à défaut, le moteur cherche des
       chambres dans les espaces du menu (nom, zone, groupe). Jamais affiché pour un lieu sans hébergement (CID). */
    var HASHEB = typeof OPTIONS.hebergement === 'boolean' ? OPTIONS.hebergement : flat().some(function (st) {
      var t = st.parts.name + ' ' + (zoneOf(st) || '') + ' ' + (st.group || '');
      return /(^|[^a-zà-ÿ])(chambres?|h[ée]bergements?|bedrooms?|guest ?rooms?|kamers?|zimmer|habitaciones?)(?![a-zà-ÿ])/i.test(t) && !/froides?|cold/i.test(t); });
    var SVBED = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6v13M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/></svg>';
    var LIEU = OPTIONS.introTitle || (document.querySelector('.nav-cnt .section.title .project') || {}).textContent || baseTitle;
    LIEU = String(LIEU).trim();
    /* v1.3.2 : le nom dans une phrase, avec son article (« Découvrir l'Abbaye de La Ramée ») — fiche client « lieuPhrase » */
    var LIEU_TXT = OPTIONS.lieuPhrase || LIEU;
    var LSR = 'uvx-rep-' + location.pathname, LSB = 'uvx-brief-' + location.pathname;
    var demo = /[?&]demo(=|&|$)/.test(location.search);
    var rep = [], brief = null;
    try { rep = JSON.parse(localStorage.getItem(LSR) || '[]'); brief = JSON.parse(localStorage.getItem(LSB) || 'null'); } catch (e) {}
    if (demo) { rep = []; brief = null; try { localStorage.removeItem(LSR); localStorage.removeItem(LSB); } catch (e) {} }
    function save() { try { localStorage.setItem(LSR, JSON.stringify(rep)); localStorage.setItem(LSB, JSON.stringify(brief)); } catch (e) {} }
    /* v1.6 : lien de restauration du repérage — le mail « Demander une proposition » porte l'adresse de la visite
       suivie de « #uvx1=… » (repérage + brief encodés). L'équipe commerciale clique et retrouve la sélection exacte
       du visiteur. Le fragment est utilisé plutôt que la chaîne de requête, que le moteur réécrit déjà (ss/sr). */
    function b64e(s) { try { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; } }
    function b64d(s) { try { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); } catch (e) { return ''; } }
    /* Format compact « 1;nom|nom|… ;n~format~heb~d1~d2~flex~societe » : deux fois plus court qu'un JSON encodé,
       ce qui compte parce qu'Outlook (bureau) coupe un mailto vers 2 033 caractères. La zone de chaque espace
       n'est pas transportée : elle est retrouvée dans le menu au moment de la restitution. */
    function repLink() {
      if (!rep.length) return '';
      var b = brief || {}, sep = function (s) { return String(s == null ? '' : s).replace(/[;|~]/g, ' '); };
      var p = b64e('1;' + rep.map(function (x) { return sep(x.n); }).join('|') + ';' +
        [b.n || '', sep(b.f), b.h ? 1 : '', b.d1 || '', b.d2 || '', b.fx ? 1 : '', sep(b.soc)].join('~'));
      return p ? location.origin + location.pathname + '#uvx1=' + p : '';
    }
    var RESTORED = false;
    (function () {
      var m = /[#&]uvx1=([A-Za-z0-9_-]+)/.exec(location.hash || ''); if (!m) return;
      var s = b64d(m[1]); if (!s) return;
      var p = s.split(';'); if (p[0] !== '1' || !p[1]) return;
      rep = p[1].split('|').filter(Boolean).map(function (n) { return { n: n, z: '' }; });
      if (!rep.length) return;
      var q = (p[2] || '').split('~');
      brief = { n: +q[0] || null, f: q[1] || '', h: q[2] === '1', d1: q[3] || '', d2: q[4] || '', fx: q[5] === '1', soc: q[6] || '' };
      save(); RESTORED = true;
    })();
    var SV = {
      search: '<svg class="v-svg" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
      map: '<svg class="v-svg" viewBox="0 0 24 24"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
      heart: '<svg class="v-svg" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
      heartF: '<svg class="v-svg" viewBox="0 0 24 24" style="fill:currentColor"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
      grid: '<svg class="v-svg" viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>'
    };

    /* ---- Capacités : lues dans le texte de la fiche (format standard du contrat de contenu) ----
       « 159 m² : 120 en théâtre, 64 en classe, 64 en îlots, 30 en U, 24 en conférence. » ; « 46 couverts au déjeuner » ;
       « jusqu'à 350 personnes en théâtre ou en cocktail » ; « 1 497 places » (libellé du menu). Fiche client « capacites »
       = priorité : { 'Nom': { m2: 129, 'Théâtre': 127, 'Classe': 58 } }. */
    /* v1.4 : les mêmes configurations en anglais et en néerlandais (fiches et questions dans la langue de la visite) */
    var CONF = [['th[ée][âa]tre|theat(?:re|er)(?:[- ]style)?|reihen?(?:bestuhlung)?|kinobestuhlung|teatro', 'Théâtre'], ['classe|classroom|klas(?:lokaal|opstelling)?|parlament(?:arisch)?|schulbestuhlung|escuela', 'Classe'], ['[îi]lots?|islands?|eilandjes?|inseln?|gruppentische|islas?', 'Îlots'],
      ['u|u[- ]?shape|u[- ]?vorm|u[- ]?form|en u', 'U'], ['conf[ée]rence|boardroom|blocktafel|block|imperial', 'Conférence'],
      ['cabaret', 'Cabaret'], ['pav[ée]', 'Pavé'], ['banquet|banket|bankett|banquete', 'Banquet'], ['cocktail|reception|receptie|empfang|stehempfang|c[óo]ctel', 'Cocktail'], ['tables? rondes?|round tables?|ronde tafels?', 'Tables rondes'],
      ['carr[ée]|hollow square', 'Carré'], ['r[ée]union|meeting|vergadering|besprechung|reuni[óo]n', 'Réunion'], ['d[ée]jeuner|lunch|mittagessen|almuerzo|comida', 'Déjeuner'], ['d[îi]ner|dinner|abendessen|cena', 'Dîner'],
      ['assis|seated|zittend|sitzend|sentados?', 'Assis'], ['debout|standing|staand|stehend|de pie', 'Debout']];
    var CW = '(' + CONF.map(function (c) { return c[0]; }).join('|') + ')';
    function confName(w) { w = String(w || '').toLowerCase(); for (var i = 0; i < CONF.length; i++) if (new RegExp('^(?:' + CONF[i][0] + ')$', 'i').test(w)) return (OPTIONS.configsLibelles && OPTIONS.configsLibelles[CONF[i][1]]) || CONF[i][1]; return null; }
    /* v1.4 : la clé reste le nom français (Théâtre…) ; l'affichage passe par la langue de la visite */
    function confTxt(k) { return (LANG === 'fr' && k === 'Conférence') ? 'Table de conférence' : T(k); }   /* v1.5.7 : « conférence » des fiches = table unique (boardroom), pas une plénière */
    function num(s) { return parseInt(String(s).replace(/[\s  .,]/g, ''), 10); }
    function clean(t) { return String(t || '').replace(/­/g, '').replace(/[  ]/g, ' '); }
    var capCache = {};
    /* v1.4 — un espace n'est proposé pour une jauge que s'il sert à travailler, se réunir ou se restaurer.
       Décision de Mickaël (10/10/2026) : jamais les parkings, chambres, salons, bien-être, détente, bagagerie, accueil.
       Règle par usage : il faut une capacité dans une configuration d'événement (théâtre, classe, U, îlots, réunion,
       cocktail, repas…) ; « 200 places » seules (parking, salon) ne suffisent pas. Fiche client : jaugeExclure / jaugeInclure
       (noms d'espaces ou de zones) pour les cas particuliers. */
    var JX = /\b(chambres?|parkings?|stationnement|bagagerie|vestiaire|hammam|fitness|sport|yoga|bien[- ]?[êe]tre|spa|wellness|piscine|boutique|bedrooms?|kamers?|parkeer\w*)\b/i;
    function inList(l, st) { if (!l) return false; var n = key(st.parts.name), z = key(zoneOf(st) || ''), g = key(st.group || '');
      return [].concat(l).some(function (x) { x = key(String(x)); return x && (x === n || x === z || g.indexOf(x) >= 0); }); }
    function jaugeOk(st, c) {
      if (inList(OPTIONS.jaugeInclure, st)) return true;
      if (inList(OPTIONS.jaugeExclure, st)) return false;
      if (JX.test(st.parts.name + ' ' + (zoneOf(st) || '') + ' ' + (st.group || ''))) return false;
      return c.rows.some(function (r) { return !/^places$/i.test(r.k); });
    }
    function caps(st) {
      if (!st) return null;
      if (capCache[st.key] !== undefined) return capCache[st.key];
      var out = { m2: null, rows: [], max: 0, sentence: null };
      var o = byKey(OPTIONS.capacites, st.parts.name);
      if (o && typeof o === 'object') {
        Object.keys(o).forEach(function (k) { if (/^m2$|^surface$/i.test(k)) out.m2 = +o[k]; else if (/^note$/i.test(k)) out.note = String(o[k]); else if (+o[k]) out.rows.push({ k: k, n: +o[k] }); });
      } else {
        var t = clean((typeof o === 'string' ? o + ' ' : '') + (st.fiche ? htmlText(st.fiche.html) : '') + ' ' + st.label), m;
        var mm = /(\d[\d\s.]*)\s*m(?:²|2)(?![a-z])/i.exec(t); if (mm) out.m2 = num(mm[1]);
        var PREP = LANG === 'fr' ? '(?:en|au|à)\\s+' : '(?:(?:en|au|à|in|op|als|im|bei|mit|en)\\s+)?';
        var re = new RegExp('(\\d{1,3}(?:[\\s.]\\d{3})+(?!\\d)|\\d+)\\s+(?:personnes?\\s+|places?\\s+|pers\\.?\\s+|invit[ée]s\\s+|people\\s+|persons\\s+|guests\\s+|personen\\s+|gasten\\s+|teilnehmer(?:n)?\\s+|gäste\\s+|personas\\s+|invitados\\s+)?' + PREP + CW + '\\b((?:\\s+ou\\s+en\\s+' + CW + '\\b)*)', 'gi');
        while ((m = re.exec(t))) {
          var n = num(m[1]), names = [m[2]].concat((m[3] || '').split(/\s+ou\s+en\s+/i).slice(1));
          names.forEach(function (w) { var c = confName(w.trim()); if (c && !out.rows.some(function (r) { return r.k === c; })) out.rows.push({ k: c, n: n }); });
        }
        var cv = /(\d+)\s+(?:couverts?|covers?|gedecke|cubiertos)(?:\s+(?:au|à|en|at|for|bij|zum|beim)\s+(d[ée]jeuner|d[îi]ner|lunch|dinner|mittagessen|abendessen))?/gi;
        while ((m = cv.exec(t))) { var c2 = m[2] ? confName(m[2]) : 'Couverts'; if (!out.rows.some(function (r) { return r.k === c2; })) out.rows.push({ k: c2, n: +m[1] }); }
        if (!out.rows.length) {   /* « 10 personnes autour d'une table » ; « 1 497 places » */
          var pp = /(\d{1,3}(?:[\s.,]\d{3})+(?!\d)|\d+)\s+(personnes|places|people|persons|guests|seats|personen|plaatsen|plätze|sitzplätze|gäste|teilnehmer|personas|plazas|asistentes)\b/i.exec(t);
          if (pp) out.rows.push({ k: /places|seats|plaatsen|plätze|plazas/i.test(pp[2]) ? 'Places' : 'Personnes', n: num(pp[1]) });
        }
        var sm = /\d[\d\s.]*\s*m(?:²|2)\s*:[^.]*\./.exec(t); if (sm && out.rows.length) out.sentence = sm[0];
      }
      out.rows.forEach(function (r) { if (!/d[ée]jeuner|d[îi]ner|couverts/i.test(r.k)) out.max = Math.max(out.max, r.n); });
      if (!out.max) out.rows.forEach(function (r) { out.max = Math.max(out.max, r.n); });
      if (!out.m2 && !out.rows.length && !out.note) out = null;
      if (out) out.jauge = jaugeOk(st, out);
      capCache[st.key] = out;
      return out;
    }
    function capLine(c, conf) {
      if (!c) return '';
      var r = conf && c.rows.filter(function (x) { return x.k === conf; })[0];
      if (r) return rowTxt(r);
      var top = c.rows.slice().sort(function (a, b) { return b.n - a.n; })[0];
      return top ? rowTxt(top) : '';
    }
    function lc(k) { k = confTxt(k); return k.length < 3 ? k : k.toLowerCase(); }
    /* « 120 en théâtre », « 46 couverts », « 1 497 places » (1re configuration), « 10 places PMR » */
    function rowTxt(r) {
      var n = r.n.toLocaleString(LOC);
      if (/configuration/i.test(r.k) || /^(places|personnes)$/i.test(r.k)) return n + ' ' + (/personnes/i.test(r.k) ? LB.personnes : T('places'));
      if (/^places\s/i.test(r.k)) return n + ' ' + lc(r.k);
      if (/couverts|d[ée]jeuner|d[îi]ner/i.test(r.k)) return n + ' ' + T('couverts');
      return LANG === 'fr' ? n + ' en ' + lc(r.k) : n + ' ' + lc(r.k);
    }
    function photo(st) { return photoFor(st); }
    /* photos en <img loading=lazy> : le catalogue ne charge que ce qui est à l'écran */
    function im(u) { return u ? '<img loading="lazy" decoding="async" alt="" src="' + esc(u) + '">' : ''; }
    function zoneOf(st) { return st.group ? st.group.split(' › ').pop() : zones[st.zi].label; }

    /* ---- DOM ---- */
    var el = document.createElement('div');
    el.innerHTML =
      '<div class="v-dim"></div>' +
      '<div class="v-corner"></div>' +
      '<div class="v-cap hide"><div class="v-eb"></div><h2></h2><p></p><button type="button">' + esc(LB.fiche) + '</button></div>' +
      '<div class="v-pop"></div>' +
      '<div class="v-dock uvx-glass">' +
        '<button class="v-here" type="button"><span class="v-dot"></span><span class="t"><b></b><i></i></span></button><span class="v-sep"></span>' +
        '<button class="v-ctx" type="button" style="display:none"></button>' +
        '<div class="v-act">' +
          '<button class="srch" type="button" style="display:none">' + SV.search + '</button>' +
          /* v1.5.15 (Mickaël) : ordre du parcours — Salles & espaces, Plan, Repérage */
          '<button class="main cat" type="button">' + SV.grid + '<span class="l">' + esc(LB.espaces) + '</span></button>' +
          '<button class="plan" type="button" style="display:none">' + SV.map + '<span class="l">' + esc(LB.plan) + '</span></button>' +
          '<button class="rep" type="button">' + SV.heart + '<span class="l">' + esc(LB.reperageCourt) + '</span><span class="v-badge"></span></button>' +
        '</div></div>' +
      '<div class="v-ft v-panel"><button class="v-x" type="button">×</button><div class="ph"><span class="fit" style="display:none"></span></div><div class="bd"><div class="sc"></div><div class="add"></div></div></div>' +
      '<div class="v-rep v-panel"><button class="v-x" type="button">×</button><div class="v-eb"></div><h2>' + esc(LB.reperage) + '</h2><div class="sum"></div><div class="ls"></div><div class="foot"></div></div>' +
      '<div class="v-cat v-panel"><button class="v-x" type="button">×</button><div class="hd"><div><h1></h1><div class="sub"></div></div>' +
        '<form class="v-finder"><span class="f1">' + esc(LB.trouver) + '</span><input type="number" min="1" max="99999" inputmode="numeric" placeholder="—"><span class="f1">' + esc(LB.personnes) + '</span><i class="br"></i><select></select><button type="submit">' + esc(LB.voir) + '</button></form></div>' +
        '<div class="v-tabs"></div><div class="v-grid"></div></div>' +
      '<div class="v-plan"><button class="v-x" type="button">×</button><div class="lv"></div><div class="ttl"><b></b><span></span></div><div class="stage"><div class="wrap"><img alt=""></div></div><div class="leg"></div></div>' +
      '<div class="v-brief"><div class="in v-panel"><div class="v-eb"></div><h1>' + esc(LB.briefTitre) + '</h1><div class="sub">' + esc(LB.briefTexte) + '</div><div class="sub-m">' + esc(T('Facultatif — la visite s\'adapte à vos réponses')) + '</div>' +
        '<label>' + esc(LB.participants) + '</label><div class="v-num"><div class="box"><button type="button" data-d="-10">−</button><input type="number" min="1" max="99999" inputmode="numeric"><button type="button" data-d="10">+</button></div>' + (HASHEB ? '<button class="v-heb" type="button" aria-pressed="false">' + SVBED + '<span>' + esc(T('Hébergement')) + '</span></button>' : '') + '<span>' + T('jauge indicative') + '</span></div>' +
        '<label>' + esc(LB.format) + '</label><div class="v-fmt"></div>' +
        '<div class="btns"><button class="v-btn p go" type="button">' + esc(LB.briefGo) + '</button><button class="free" type="button">' + esc(LB.briefLibre) + '</button><span class="note">' + T('Modifiable à tout moment') + '</span></div></div></div>';
    while (el.firstChild) root.appendChild(el.firstChild);
    root.classList.add('v13');
    var Q = function (s) { return root.querySelector(s); };
    var dock = Q('.v-dock'), pop = Q('.v-pop'), cap = Q('.v-cap'), ft = Q('.v-ft'), repP = Q('.v-rep'), cat = Q('.v-cat'), plan = Q('.v-plan'), br = Q('.v-brief'), dim = Q('.v-dim');
    /* le champ de question (F17/F20) entre dans le dock ; sa bulle de réponse s'ouvre au-dessus */
    dock.insertBefore(ask, dock.querySelector('.v-act'));
    pop.appendChild(ans);
    askIn.placeholder = LB.recherche;
    var back2 = document.createElement('div'); back2.className = 'uvx-floor'; back.appendChild(back2); var back3 = document.createElement('div'); back3.className = 'uvx-top'; back.appendChild(back3);

    /* coin : accueil (s'il y a une vue aérienne ou un écran d'accueil), visite vidéo, musique, plein écran */
    var corner = Q('.v-corner');
    function cbtn(cls, title, svg, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'uvx-glass ' + cls; b.title = title; b.innerHTML = svg; b.onclick = fn; corner.appendChild(b); return b; }
    if (aero || OPTIONS.intro) cbtn('home', aero ? T('Vue d\'ensemble') : T('Retour à l\'accueil'), ic.home, function () { goHome(); });
    if (eps.length) cbtn('ep', T('Visite guidée en vidéo'), ic.play, function () { epPlay(0); });
    /* v1.5.12 : masquer / réafficher toute l'interface (vue dégagée pour contempler ou faire une capture) */
    var eyeV = cbtn('eye', T('Masquer l\'interface'), ic.eye, function () { tick();
      var on = !root.classList.contains('bare'); if (on) closeAll();
      root.classList.toggle('bare', on); document.body.classList.toggle('uvx-bare', on);
      eyeV.classList.toggle('off', on); eyeV.title = on ? T('Afficher l\'interface') : T('Masquer l\'interface'); });
    cbtn('snd off', T('Musique'), ic.snd, sndToggle); sndSync();
    cbtn('fs', T('Plein écran'), ic.fs, function () { root.querySelector('.uvx-tool.fs').click(); });
    /* v1.4 — sélecteur de langue : il reprend les liens de langue natifs de MPskin (versions créées dans MPskin) ;
       un clic déclenche le lien natif, MPskin change la langue et le moteur se relance dans la nouvelle langue. */
    var lngLinks = [].slice.call(document.querySelectorAll('.nav-cnt .section.lng .lng-box a')).filter(function (a) { return /^[a-z]{2}$/i.test(a.textContent.trim()); });
    if (lngLinks.length) {
      var lb = cbtn('lng', T('Langue'), '<span>' + esc(LANG.toUpperCase()) + '</span>', function (e) { e.stopPropagation(); lbox.classList.toggle('on'); });
      var lbox = document.createElement('div'); lbox.className = 'v-lngs uvx-glass';
      lbox.innerHTML = lngLinks.map(function (a, i) { return '<button type="button" data-i="' + i + '">' + esc(a.textContent.trim().toUpperCase()) + '</button>'; }).join('');
      lbox.onclick = function (e) { e.stopPropagation(); var b = e.target.closest('button'); if (!b) return; tick(); lbox.classList.remove('on'); lngLinks[+b.dataset.i].click(); };
      lb.appendChild(lbox);
      document.addEventListener('click', function () { lbox.classList.remove('on'); });
    }
    corner.querySelectorAll('svg').forEach(function (s) { s.setAttribute('class', 'v-svg'); });

    /* ---- panneaux : un seul ouvert à la fois ---- */
    function closeAll(except) {
      [ft, repP, cat, plan].forEach(function (p) { p.classList.toggle('on', p === except); });
      if (except !== 'pop') { ans.classList.remove('on'); }
      dim.classList.toggle('on', except === cat || except === plan);
      root.classList.toggle('v-catopen', except === cat);
      dock.querySelector('.cat').classList.toggle('on', except === cat);
      dock.querySelector('.rep').classList.toggle('on', except === repP);
      dock.querySelector('.plan').classList.toggle('on', except === plan);
      dock.classList.remove('srch');
    }
    dim.onclick = function () { closeAll(); };
    root.querySelectorAll('.v-ft .v-x, .v-rep .v-x, .v-cat .v-x, .v-plan .v-x').forEach(function (b) { b.onclick = function () { closeAll(); }; });

    /* ---- légende de l'espace : apparaît à l'arrivée, s'efface pour rendre la vue ---- */
    var capT = null;
    function showCap() {
      if (!cur || cardAway) { cap.classList.add('hide'); return; }
      cap.querySelector('.v-eb').textContent = zoneOf(cur);
      cap.querySelector('h2').textContent = cur.parts.name;
      var c = caps(cur), sub = cur.fiche ? cur.fiche.lead : '';
      if (c && (c.m2 || c.max)) sub = [c.m2 ? c.m2 + ' m²' : '', capLine(c)].filter(Boolean).join(' · ') + (sub ? ' — ' + sub : '');
      cap.querySelector('p').textContent = sub; cap.querySelector('p').style.display = sub ? '' : 'none';
      cap.querySelector('button').style.display = cur.fiche || c ? '' : 'none';
      cap.classList.remove('hide');
      clearTimeout(capT); capT = setTimeout(function () { cap.classList.add('hide'); }, 7000);
    }
    cap.querySelector('button').onclick = function () { tick(); openFiche(cur); };

    /* ---- dock ---- */
    var lastKey = null;
    function renderDock() {
      var here = dock.querySelector('.v-here');
      here.classList.toggle('inert', !(cur && (cur.fiche || caps(cur))) && !aero);
      here.querySelector('b').textContent = cur ? cur.parts.name : LIEU;
      here.querySelector('i').textContent = cur ? zoneOf(cur) : T('{z} univers · {n} espaces', { z: zones.length, n: nbEspaces() });
      var cx = dock.querySelector('.v-ctx');
      if (brief && (brief.n || brief.f)) { cx.textContent = [brief.n ? T('{n} pers.', { n: brief.n }) : '', brief.f || ''].filter(Boolean).join(' · '); cx.style.display = ''; }
      else if (OPTIONS.brief !== false) { cx.textContent = T('{e} ?', { e: LB.evenement }); cx.style.display = ''; }
      else cx.style.display = 'none';
      dock.querySelector('.v-badge').textContent = rep.length ? rep.length : '';
      dock.querySelector('.plan').style.display = (OPTIONS.plans && OPTIONS.plans.length) ? '' : 'none';
      var k = cur && !cardAway ? cur.key : null;
      if (k !== lastKey) { lastKey = k; showCap(); }
    }
    /* v1.4.1 (décision de Mickaël, 10/10/2026) : hors d'un espace, ce bouton n'ouvre plus le catalogue (doublon avec « Salles & espaces ») :
       il ramène à la vue aérienne s'il y en a une, sinon il ne sert que de repère. Dans un espace : raccourci vers sa fiche. */
    dock.querySelector('.v-here').onclick = function () { if (cur && (cur.fiche || caps(cur))) { tick(); openFiche(cur); } else if (aero) { tick(); goHome(); } };
    dock.querySelector('.v-ctx').onclick = function () { tick(); openBrief(); };
    dock.querySelector('.cat').onclick = function () { tick(); if (cat.classList.contains('on')) closeAll(); else openCat(); };
    dock.querySelector('.rep').onclick = function () { tick(); if (repP.classList.contains('on')) closeAll(); else openRep(); };
    dock.querySelector('.plan').onclick = function () { tick(); if (plan.classList.contains('on')) closeAll(); else openPlan(); };
    dock.querySelector('.srch').onclick = function () { tick(); var o = dock.classList.toggle('srch'); if (o) setTimeout(function () { askIn.focus(); }, 50); };
    askIn.addEventListener('focus', function () { [ft, repP, cat, plan].forEach(function (p) { p.classList.remove('on'); }); dim.classList.remove('on'); });

    /* ---- fiche technique ---- */
    var ftSt = null;
    function inRep(st) { return rep.some(function (r) { return key(r.n) === key(st.parts.name); }); }
    function toggleRep(st) {
      if (inRep(st)) rep = rep.filter(function (r) { return key(r.n) !== key(st.parts.name); });
      else rep.push({ n: st.parts.name, z: zoneOf(st) });
      save(); renderDock();
    }
    /* v1.5.15 (décision de Mickaël, 13/10/2026) : cliquer un espace (catalogue, réponse, repérage, plan) = y aller ;
       sa fiche s'ouvre à l'arrivée, la vraie salle derrière. Le visiteur explore, lit, puis ajoute à son repérage. */
    function visit(st) {
      if (!st) return; closeAll(); go(st);
      var mini = window.matchMedia('(max-width:760px)').matches;   /* téléphone : fiche réduite, la salle reste visible */
      if (st.fiche || caps(st)) setTimeout(function () { if (cur === st) openFiche(st, mini); }, 350);
    }
    function openFiche(st, mini) {
      if (!st) return; ftSt = st; closeAll(ft); ft.classList.toggle('mini', !!mini);
      var c = caps(st), ph = photo(st), N = brief && brief.n;
      var p = ft.querySelector('.ph'); p.style.backgroundImage = ph ? 'url("' + ph + '")' : ''; p.classList.toggle('none', !ph);
      var fit = ft.querySelector('.fit'), ok = N && c && c.max >= N;
      fit.textContent = '✓ ' + LB.convient + ' ' + N + ' ' + LB.personnes; fit.style.display = ok && ph ? '' : 'none';
      var h = '<div class="v-eb">' + esc(st.group || zones[st.zi].label) + '</div><h2>' + esc(st.parts.name) + '</h2>';
      var meta = [c && c.m2 ? c.m2 + ' m²' : (st.parts.fig || ''), ok && (!ph || window.matchMedia('(max-width:760px)').matches) ? '✓ ' + LB.convient + ' ' + N + ' ' + LB.personnes : ''].filter(Boolean).join(' · ');
      if (meta) h += '<div class="meta">' + esc(meta) + '</div>';
      h += '<button class="exp" type="button"></button>';
      if (c && c.rows.length) h += '<table>' + c.rows.map(function (r) { return '<tr class="' + (N && r.n >= N ? 'ok' : '') + '"><td>' + esc(confTxt(r.k).replace(/^./, function (c) { return c.toUpperCase(); })) + '</td><td>' + r.n.toLocaleString(LOC) + '</td></tr>'; }).join('') + '</table>';
      if (c && c.note) h += '<div class="tx">' + esc(c.note) + '</div>';
      if (st.fiche) {
        var html = st.fiche.html;
        if (c && c.sentence) { var d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('p').forEach(function (pp) { var t = clean(pp.textContent); if (t.indexOf(c.sentence) >= 0) { var rest = t.replace(c.sentence, '').trim(); if (rest) pp.textContent = rest; else pp.remove(); } }); html = d.innerHTML; }
        h += '<div class="tx">' + html + '</div>';
      }
      ft.querySelector('.sc').innerHTML = h;
      /* v1.5.15 : sur téléphone, la fiche se déplie ET se replie (« Lire la fiche ▴ » / « Réduire la fiche ▾ ») */
      var sc = ft.querySelector('.sc'), ex = sc.querySelector('.exp');
      function lbl() { ex.textContent = ft.classList.contains('mini') ? LB.fiche + ' ▴' : LB.reduire + ' ▾'; }
      function fold(m) { tick(); ft.classList.toggle('mini', m); lbl(); sc.scrollTop = 0; ovf(); }
      lbl(); ex.onclick = function () { fold(!ft.classList.contains('mini')); };
      sc.querySelector('h2').onclick = function () { if (ft.classList.contains('mini')) fold(false); };
      /* v1.5.15 : texte trop long → fondu en bas de la zone qui défile, retiré une fois arrivé en bas (les boutons restent fixes) */
      function ovf() { sc.classList.toggle('ovf', sc.scrollHeight - sc.scrollTop - sc.clientHeight > 6); }
      sc.onscroll = ovf; setTimeout(ovf, 60); setTimeout(ovf, 600);
      if (!window.__uvxOvf) { window.__uvxOvf = 1; window.addEventListener('resize', function () { var s = document.querySelector('#uvx .v-ft .sc'); if (s && s.onscroll) s.onscroll(); }); }
      var a = ft.querySelector('.add'), on = inRep(st);
      /* v1.5.15 : hors de l'espace, « Y aller » passe en premier et en bouton principal ; dans l'espace, il disparaît */
      var away = cur !== st;
      a.innerHTML = (away ? '<button class="v-btn p goto" type="button">' + esc(LB.aller) + ' →</button>' : '') +
        '<button class="v-btn ' + (on ? 'on' : (away ? '' : 'p')) + ' heart" type="button">' + (on ? SV.heartF : SV.heart) + esc(on ? LB.dansReperage : LB.ajouter) + '</button>' +
        /* v1.5.15 (demande de Mickaël) : depuis la fiche, revenir au catalogue pour visiter un autre espace (même onglet qu'avant) */
        (away ? '' : '<button class="v-btn more" type="button">' + SV.grid + esc(LB.autres) + '</button>');
      a.querySelector('.heart').onclick = function () { tick(); toggleRep(st); openFiche(st, ft.classList.contains('mini')); };
      var g = a.querySelector('.goto'); if (g) g.onclick = function () { visit(st); };
      var mo = a.querySelector('.more'); if (mo) mo.onclick = function () { tick(); openCat(catSeen ? catZ : undefined); };
      ft.querySelector('.sc').scrollTop = 0;
    }

    /* ---- catalogue « Salles & espaces » ---- */
    var catZ = -1, catN = 0, catConf = '', catSeen = false;
    /* v1.5.17 (idée de Mickaël) : onglet d'arrivée du catalogue réglable par client (option catDefaut : numéro de rubrique
       à partir de 0, ou nom de la rubrique) → le visiteur découvre le lieu rubrique par rubrique ; « Tout » passe en dernier.
       Sans réglage : comportement inchangé (« Tout » en premier et à l'ouverture). */
    var CATDEF = (function (d) {
      if (typeof d === 'number') return d >= 0 && d < zones.length ? d : -1;
      if (typeof d === 'string' && d) { for (var i = 0; i < zones.length; i++) if (key(zones[i].label) === key(d)) return i; }
      return -1;
    })(OPTIONS.catDefaut);
    var allConfs = [];
    flat().forEach(function (st) { var c = caps(st); if (c) c.rows.forEach(function (r) { if (allConfs.indexOf(r.k) < 0 && !/^(Places|Personnes|Couverts|Déjeuner|Dîner)$/.test(r.k)) allConfs.push(r.k); }); });
    var withCaps = flat().filter(function (st) { var c = caps(st); return c && c.max && c.jauge; }).length;
    var finder = cat.querySelector('.v-finder');
    if (withCaps < 2) finder.style.display = 'none';
    finder.querySelector('select').innerHTML = '<option value="">' + T('toutes configurations') + '</option>' + allConfs.map(function (c) { return '<option value="' + esc(c) + '">' + esc(confTxt(c)) + '</option>'; }).join('');
    /* v1.5.6 (Mickaël) : une recherche porte sur tout le lieu — « Voir » remet le filtre de catégorie sur « Tous » */
    finder.onsubmit = function (e) { e.preventDefault(); catN = +finder.querySelector('input').value || 0; catConf = finder.querySelector('select').value; catZ = -1; tick(); fillCat(); };
    cat.querySelector('h1').textContent = T('Découvrir {l}', { l: LIEU_TXT });
    cat.querySelector('.sub').textContent = T('{n} espaces · {z} univers', { n: nbEspaces(), z: zones.length });
    var tabs = cat.querySelector('.v-tabs');
    var tToutB = '<button type="button" data-z="-1">' + esc(LB.tout) + '</button>', tZones = zones.map(function (z, i) { return '<button type="button" data-z="' + i + '">' + esc(z.label) + '</button>'; }).join('');
    tabs.innerHTML = CATDEF >= 0 ? tZones + tToutB : tToutB + tZones;
    tabs.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tick(); catZ = +b.dataset.z; fillCat(); };
    function fits(st) { if (!catN) return true; var c = caps(st); if (!c || !c.max) return true; if (!c.jauge) return false; return c.rows.some(function (r) { return r.n >= catN && (!catConf || r.k === catConf); }); }
    function cardHtml(st) {
      var c = caps(st), ph = photo(st), k = [];
      if (c) { if (catConf) { var r = c.rows.filter(function (x) { return x.k === catConf; })[0]; if (r) k.push(rowTxt(r)); } else c.rows.slice(0, 2).forEach(function (r) { k.push(rowTxt(r)); }); }
      return '<button class="v-card" type="button" data-key="' + st.key + '"><span class="im">' + im(ph) + ((c && c.m2) || st.parts.fig ? '<i>' + esc(c && c.m2 ? c.m2 + ' m²' : st.parts.fig) + '</i>' : '') + (visited[st.key] ? '<em>✓</em>' : '') + '</span>' +
        '<span class="tx"><span class="t">' + esc(st.parts.name) + '</span><span class="s">' + esc(zoneOf(st)) + '</span>' + (k.length ? '<span class="k">' + k.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</span>' : '') + '</span></button>';
    }
    function fillCat() {
      tabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.z === catZ); });
      var g = cat.querySelector('.v-grid'), h = '';
      if (catN) {
        var best = flat().filter(function (st) { var c = caps(st); return c && c.max && c.jauge && (catZ < 0 || st.zi === catZ) && fits(st); });
        var sn = {}; best = best.filter(function (st) { var k = key(st.parts.name); if (sn[k]) return false; sn[k] = 1; return true; });
        var cf = catConf ? T(' en {c}', { c: lc(catConf) }) : '';
        h += '<div class="grp">' + esc(best.length ? T(best.length > 1 ? '{k} espaces pour {n} {u}' : '{k} espace pour {n} {u}', { k: best.length, n: catN, u: LB.personnes }) + cf : T('Aucun espace pour {n} {u}', { n: catN, u: LB.personnes }) + cf) + '</div>' +
          (best.length ? '<div class="row">' + best.map(cardHtml).join('') + '</div>' : '') + '<div class="grp" style="margin-top:28px">' + T('Tous les espaces') + '</div>';
      }
      zones.forEach(function (z, zi) {
        if (catZ >= 0 && zi !== catZ) return;
        var groups = [], by = {};
        z.steps.forEach(function (st) { var k = st.group || ''; if (!by[k]) { by[k] = []; groups.push(k); } by[k].push(st); });
        groups.forEach(function (gname) {
          var list = by[gname];   /* v1.3.1 (Mickaël) : rien n'est grisé ni réordonné — un groupe de 50 a aussi besoin de petites salles ; c'est à lui de choisir */
          var title = catZ < 0 ? (gname ? z.label + ' › ' + gname : z.label) : gname;
          if (title) h += '<div class="grp">' + esc(title) + '</div>';
          h += '<div class="row">' + list.map(cardHtml).join('') + '</div>';
        });
      });
      g.innerHTML = h; g.scrollTop = 0;
    }
    cat.querySelector('.v-grid').onclick = function (e) {
      var b = e.target.closest('.v-card'); if (!b) return; var k = b.dataset.key.split(':'), st = zones[+k[0]].steps[+k[1]]; tick();
      visit(st);
    };
    function openCat(zi) {
      closeAll(cat);
      if (brief && brief.n && !catN) { catN = brief.n; finder.querySelector('input').value = brief.n; }
      /* v1.5.17 : sans rubrique précisée → onglet d'arrivée du client la première fois, puis le dernier onglet choisi ;
         dès qu'une jauge est en jeu, la première ouverture se fait sur « Tout » (les espaces adaptés de tout le lieu) */
      if (zi === undefined) zi = CATDEF < 0 ? -1 : (catSeen ? catZ : (catN ? -1 : CATDEF));
      catZ = zi; catSeen = true;
      fillCat();
    }

    /* ---- « Trouver la bonne salle » : une question chiffrée dans la recherche ---- */
    var CAPW = /(personnes?|pers\b|participants?|pax|places?|invit[ée]s?|collaborateurs?|convives|couverts?|jauge|salle|accueillir|capacit[ée]|people|persons?|guests?|attendees|delegates|seats|capacity|rooms?|personen|deelnemers|gasten|plaatsen|capaciteit|za(?:a|le)l\w*|teilnehmer\w*|gäste|plätze|kapazität|raum|räume|saal|säle|personas|asistentes|invitados|plazas|capacidad|salas?)/i;
    function finderAnswer(text) {
      if (withCaps < 2) return false;
      var t = clean(text), m = /(\d{1,3}(?:[\s.,]\d{3})+(?!\d)|\d+)/.exec(t); if (!m) return false;   /* v1.4.1 : « 2000 » était lu 200 (signalé par Mickaël sur le CID) */
      var n = num(m[1]); if (!n || n < 2) return false;
      var cm = new RegExp('(?:^|[^a-zà-ÿ])' + CW + 's?(?![a-zà-ÿ])', 'i').exec(t), conf = cm ? confName(cm[1]) : '';
      if (conf && allConfs.indexOf(conf) < 0) conf = '';
      if (!CAPW.test(t) && !conf) return false;
      /* v1.4 : une question d'hébergement ou de stationnement n'est pas une question de salle → la FAQ répond */
      if (HEB.test(t) || PARK.test(t)) return false;
      var food = /couverts?|d[ée]jeuner|d[îi]ner|repas|restauration|covers?|lunch|dinner|meals?|maaltijd\w*|mittagessen|abendessen|gedecke|essen|cubiertos|almuerzo|comida|cena/i.test(t);
      function build(conf) { return flat().map(function (st) {
        var c = caps(st); if (!c || !c.jauge) return null;
        var rows = c.rows.filter(function (r) { return conf ? r.k === conf : (food ? /couverts|d[ée]jeuner|d[îi]ner|cocktail|banquet/i.test(r.k) : !/couverts|d[ée]jeuner|d[îi]ner/i.test(r.k)); });
        var best = rows.filter(function (r) { return r.n >= n; }).sort(function (a, b) { return a.n - b.n; })[0];
        return best ? { st: st, r: best, c: c } : null;
      }).filter(Boolean).sort(function (a, b) { return a.r.n - b.r.n; }); }
      var list = build(conf), boardMax = 0, CL = OPTIONS.configsLibelles || {};
      /* v1.5.7 : « 50 personnes en conférence » → pour un organisateur, c'est une plénière. Si aucune table de conférence
         ne suffit, on répond en théâtre et on le dit (signalé par Mickaël sur la Ramée). */
      if (!list.length && conf && conf === (CL['Conférence'] || 'Conférence') && allConfs.indexOf(CL['Théâtre'] || 'Théâtre') >= 0) {
        var th = build(CL['Théâtre'] || 'Théâtre');
        { flat().forEach(function (st) { var c = caps(st); if (c && c.jauge) c.rows.forEach(function (r) { if (r.k === conf) boardMax = Math.max(boardMax, r.n); }); }); conf = CL['Théâtre'] || 'Théâtre'; list = th; }
      }
      var none = !list.length;
      if (none) list = flat().map(function (st) { var c = caps(st); if (!c || !c.jauge) return null;
          var rows = c.rows.filter(function (r) { return conf ? r.k === conf : !/couverts|d[ée]jeuner|d[îi]ner/i.test(r.k); }).sort(function (a, b) { return b.n - a.n; });
          return rows[0] ? { st: st, r: rows[0], c: c } : null; }).filter(Boolean).sort(function (a, b) { return b.r.n - a.r.n; });
      var seen = {}; list = list.filter(function (x) { var k = key(x.st.parts.name); if (seen[k]) return false; seen[k] = 1; return true; });
      var shown = list.slice(0, 3);
      var cf = conf ? T(' en {c}', { c: lc(conf) }) : '', unit = food ? T('couverts') : LB.personnes;
      var h = '<button class="close" type="button">×</button><div class="v-fd"><div class="lead"><h3>' +
        esc(none ? T('Aucun espace pour {n} {u}', { n: n, u: LB.personnes }) + cf + (shown[0] ? T(' — au plus {m}', { m: shown[0].r.n.toLocaleString(LOC) }) : '') : shown.length ? T(list.length > 1 ? '{k} espaces pour {n} {u}' : '{k} espace pour {n} {u}', { k: list.length, n: n, u: unit }) + cf : T('Aucun espace pour {n} {u}', { n: n, u: LB.personnes }) + cf) +
        '</h3><span>' + (none ? T('les plus grandes capacités · ') : '') + (boardMax ? esc(T(' — en table de conférence, {m} places au plus', { m: boardMax }).replace(/^\s*—\s*/, '')) + ' · ' : '') + esc(T('d\'après les capacités indiquées par {l}', { l: LIEU_TXT })) + '</span></div>';
      if (shown.length) h += '<div class="v-rooms">' + shown.map(function (x, i) {
        return '<button class="v-room" type="button" data-i="' + i + '"><span class="im">' + im(photo(x.st)) + '</span><span class="tx"><span class="t">' + esc(x.st.parts.name) + '</span>' +
          '<span class="c"><b>' + x.r.n.toLocaleString(LOC) + '</b>' + esc(rowTxt(x.r).replace(/^[\d\s\u202f]+/, '')) + '</span><span class="m">' + esc([x.c.m2 ? x.c.m2 + ' m²' : '', zoneOf(x.st)].filter(Boolean).join(' · ')) + '</span></span></button>';
      }).join('') + '</div>';
      h += '<div class="note">' + (list.length > 3 && !none ? '<button type="button" class="all">' + T('Voir les {n} espaces →', { n: list.length }) + '</button>' : '<span></span>') +
        (OPTIONS.contact && OPTIONS.contact.email ? '<a href="' + mailto(text) + '">' + esc(T('Une question ? Écrire à {nom} →', { nom: OPTIONS.contact.nom || T("l'équipe") })) + '</a>' : '') + '</div></div>';
      ans.innerHTML = h;
      ans.querySelector('.close').onclick = function () { ans.classList.remove('on'); restoreAns(); };
      ans.querySelectorAll('.v-room').forEach(function (b) { b.onclick = function () { tick(); var x = shown[+b.dataset.i]; ans.classList.remove('on'); restoreAns(); visit(x.st); }; });
      var all = ans.querySelector('.all'); if (all) all.onclick = function () { ans.classList.remove('on'); restoreAns(); catN = n; catConf = conf || ''; finder.querySelector('input').value = n; finder.querySelector('select').value = catConf; openCat(-1); };
      closeAll('pop'); ans.classList.add('on');
      return true;
    }
    var ansHtml = ans.innerHTML;
    function restoreAns() {   /* la bulle FAQ d'origine (txt + liens) reprend sa structure */
      if (ans.querySelector('.txt')) return;
      ans.innerHTML = ansHtml; ans.querySelector('.close').onclick = function () { ans.classList.remove('on'); };
    }

    /* ---- Mon repérage → demande de proposition (e-mail prérempli à l'équipe commerciale du lieu) ---- */
    /* v1.6 : un repérage restitué par lien ne transporte pas les zones — on les retrouve dans le menu. */
    function repSteps() { return rep.map(function (r) { var st = stepByName(r.n); if (!r.z && st) r.z = zoneOf(st) || ''; return { r: r, st: st }; }); }
    function openRep() {
      closeAll(repP);
      repP.querySelector('.v-eb').textContent = LIEU;
      var s = []; if (brief && brief.n) s.push(brief.n + ' ' + LB.personnes); if (brief && brief.f) s.push(brief.f); if (brief && brief.h) s.push(T('avec hébergement')); s.push(Tn(rep.length, '{n} espace', '{n} espaces'));
      repP.querySelector('.sum').innerHTML = s.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
      var ls = repP.querySelector('.ls');
      ls.innerHTML = rep.length ? repSteps().map(function (x, i) {
        var c = x.st && caps(x.st);
        return '<div class="v-ri"><span class="im">' + im(x.st && photo(x.st)) + '</span><button class="go" type="button" data-i="' + i + '"><span class="t">' + esc(x.r.n) + '</span><span class="c">' +
          esc([x.r.z, c && c.m2 ? c.m2 + ' m²' : '', capLine(c)].filter(Boolean).join(' · ')) + '</span></button><button class="x" type="button" data-i="' + i + '" title="' + T('Retirer') + '">×</button></div>';
      }).join('') : '<div class="empty">' + esc(T('Ajoutez les espaces qui vous intéressent depuis leur fiche (♡ « {a} »). Votre sélection est ensuite envoyée en un clic à l\'équipe commerciale, qui vous adresse une proposition.', { a: LB.ajouter })) + '</div>';
      ls.querySelectorAll('.go').forEach(function (b) { b.onclick = function () { var x = repSteps()[+b.dataset.i]; if (x.st) { tick(); visit(x.st); } }; });
      ls.querySelectorAll('.x').forEach(function (b) { b.onclick = function () { tick(); rep.splice(+b.dataset.i, 1); save(); renderDock(); openRep(); }; });
      var f = repP.querySelector('.foot'), c = OPTIONS.contact;
      var b0 = brief || {}, td = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      f.innerHTML = rep.length && c && c.email ? '<div class="v-dates"><div class="t">' + esc(T('Dates envisagées')) + '</div><div class="row"><label><span>' + esc(T('Du')) + '</span><input type="date" class="d1" min="' + td + '" value="' + esc(b0.d1 || '') + '"></label><label><span>' + esc(T('Au')) + ' <i style="opacity:.6;font-style:normal">(' + esc(T('facultatif')) + ')</i></span><input type="date" class="d2" min="' + td + '" value="' + esc(b0.d2 || '') + '"></label></div>' +
        '<label class="fx"><input type="checkbox" class="fxc"' + (b0.fx ? ' checked' : '') + '>' + esc(T('Dates flexibles')) + '</label>' +
        /* v1.6 : société, facultative, demandée à l'envoi seulement — jamais à l'entrée de la visite */
        '<label class="soc"><span>' + esc(T('Société')) + ' <i style="opacity:.6;font-style:normal">(' + esc(T('facultatif')) + ')</i></span><input type="text" class="socx" maxlength="60" autocomplete="organization" value="' + esc(b0.soc || '') + '"></label></div>' +
        '<button class="v-btn p v-ask" type="button">' + esc(LB.proposer) + '</button><a class="v-btn p v-send" style="display:none" href="#">' + esc(T('Envoyer la demande')) + '</a><div class="s">' + esc(T('Envoyé à {nom}', { nom: c.nom || T("l'équipe commerciale") })) + (c.libelle ? ' · ' + esc(c.libelle) : '') + '</div>' : '';
      /* v1.5.5 (Mickaël) : accès direct au catalogue depuis le repérage — bouton principal quand il est vide, lien discret sinon */
      f.insertAdjacentHTML(rep.length ? 'beforeend' : 'afterbegin', rep.length ?
        '<button class="v-more" type="button">+ ' + esc(T('Ajouter d\'autres espaces')) + '</button>' :
        '<button class="v-btn p v-tocat" type="button">' + SV.grid + '<span>' + esc(LB.espaces) + '</span></button>');
      var tc = f.querySelector('.v-tocat, .v-more'); if (tc) tc.onclick = function () { tick(); openCat(); };
      /* v1.5.8 : « Demander une proposition » ouvre d'abord les dates (facultatives), puis « Envoyer la demande » */
      var dz = f.querySelector('.v-dates'), ask = f.querySelector('.v-ask'), snd = f.querySelector('.v-send');
      if (dz) {
        var upd = function () { var o = brief || { n: null, f: '' }; o.d1 = dz.querySelector('.d1').value; o.d2 = dz.querySelector('.d2').value; o.fx = dz.querySelector('.fxc').checked;
          var sx = dz.querySelector('.socx'); o.soc = sx ? sx.value.trim().slice(0, 60) : '';
          if (o.d1 && o.d2 && o.d2 < o.d1) { o.d2 = ''; dz.querySelector('.d2').value = ''; } dz.querySelector('.d2').min = o.d1 || td; brief = o; save(); snd.href = proposal(); };
        dz.addEventListener('change', upd); dz.addEventListener('input', upd);
        ask.onclick = function () { tick(); dz.classList.add('on'); ask.style.display = 'none'; snd.style.display = ''; snd.href = proposal(); repP.querySelector('.ls').scrollTop = 1e6; };
        snd.onclick = function () { tick(); upd(); };
      }
    }
    /* v1.6 — budget de longueur. Outlook (bureau) coupe un mailto vers 2 033 caractères une fois encodé, et
       un repérage d'une dizaine d'espaces le dépassait déjà avant la v1.6. On construit donc le mail à sept
       niveaux de détail et on retient le premier qui tient sous 1 950 caractères. Ordre de sacrifice, du moins
       utile au plus utile : les questions, le détail des capacités, les zones, puis la longueur de la liste
       elle-même — le lien de restauration porte de toute façon le repérage entier, et il ne tombe qu'au tout
       dernier niveau, parce que c'est ce que le mail apporte de plus précieux. */
    var MAILTO_MAX = 1950, CAPL = { 4: 8, 5: 5, 6: 3 };
    function proposal() {
      for (var niv = 0; niv < 7; niv++) { var m = proposalAt(niv); if (m.length <= MAILTO_MAX) return m; }
      return proposalAt(7);
    }
    function proposalAt(niv) {
      var c = OPTIONS.contact || {}, n = brief && brief.n, f = brief && brief.f;
      var all = repSteps(), cap = CAPL[Math.min(niv, 6)] || all.length, reste = Math.max(0, all.length - cap);
      var list = all.slice(0, cap).map(function (x) {
        var cc = x.st && caps(x.st), cl = cc && capLine(cc) || '';
        if (niv >= 2 && cl) cl = cl.split(/,\s*/)[0];          /* une seule configuration */
        return '• ' + x.r.n + (niv < 3 && x.r.z ? ' (' + x.r.z + ')' : '') + (cl ? ' — ' + cl : '');
      }).join('\n');
      if (reste) list += '\n' + Tn(reste, '• + {n} autre espace (dans le lien ci-dessous)', '• + {n} autres espaces (dans le lien ci-dessous)');
      /* v1.6 : l'adresse portée par le mail restaure le repérage et le brief chez la personne qui l'ouvre */
      var subj, body, plain = location.origin + location.pathname, url = (niv >= 7 ? '' : repLink()) || plain;
      if (LANG === 'en') {
        subj = 'Site inspection — ' + (f || 'proposal request') + (n ? ', ' + n + ' participants' : '');
        body = 'Hello,\n\nI am planning ' + (f ? 'a ' + f.toLowerCase() : 'an event') + (n ? ' for ' + n + ' participants' : '') + ' and have shortlisted in your virtual tour:\n' + list +
          '\n\nCould you send me a proposal?\nPreferred dates: \n\nThank you,\n\n— Tour: ' + url + '\n';
      } else if (LANG === 'es') {
        subj = 'Visita de inspección — ' + (f || 'solicitud de propuesta') + (n ? ', ' + n + ' participantes' : '');
        body = 'Hola:\n\nEstoy preparando ' + (f ? 'un evento (' + f + ')' : 'un evento') + (n ? ' para ' + n + ' participantes' : '') + ' y he seleccionado en su visita virtual:\n' + list +
          '\n\n¿Podrían enviarme una propuesta?\nFechas previstas: \n\nGracias,\n\n— Visita: ' + url + '\n';
      } else if (LANG === 'de') {
        subj = 'Besichtigung — ' + (f || 'Angebotsanfrage') + (n ? ', ' + n + ' Teilnehmer' : '');
        body = 'Guten Tag,\n\nich plane ' + (f ? 'eine Veranstaltung (' + f + ')' : 'eine Veranstaltung') + (n ? ' für ' + n + ' Teilnehmer' : '') + ' und habe in Ihrem virtuellen Rundgang ausgewählt:\n' + list +
          '\n\nKönnten Sie mir ein Angebot senden?\nGewünschte Termine: \n\nVielen Dank,\n\n— Rundgang: ' + url + '\n';
      } else if (LANG === 'nl') {
        subj = 'Locatiebezoek — ' + (f || 'offerteaanvraag') + (n ? ', ' + n + ' deelnemers' : '');
        body = 'Hallo,\n\nIk bereid ' + (f ? 'een ' + f.toLowerCase() : 'een evenement') + (n ? ' voor ' + n + ' deelnemers' : '') + ' voor en heb in uw virtuele rondleiding geselecteerd:\n' + list +
          '\n\nKunt u mij een offerte bezorgen?\nGewenste data: \n\nDank u,\n\n— Rondleiding: ' + url + '\n';
      } else {
        var ev = f ? f.toLowerCase() : 'un événement';
        subj = 'Repérage — ' + (f || 'demande de proposition') + (n ? ', ' + n + ' participants' : '');
        body = 'Bonjour,\n\nJe prépare ' + (/^un /.test(ev) ? '' : /^(journ|conven|soir|assembl|r[ée]union|conf[ée]rence|pl[ée]ni|f[êe]te|remise|sortie|exposition|inauguration)/i.test(ev) ? 'une ' : 'un ') + ev + (n ? ' pour ' + n + ' participants' : '') + ' et j\'ai repéré dans votre visite virtuelle :\n' + list +
          '\n\nPourriez-vous m\'adresser une proposition ?\nDates envisagées : \n\nMerci,\n\n— Visite : ' + url + '\n';
        body = body.replace('une un événement', 'un événement');
      }
      /* v1.5.8 : dates et hébergement saisis par le visiteur */
      var b = brief || {}, fd = function (d) { var p = String(d).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : d; };
      var dt = b.d1 ? (b.d2 && b.d2 !== b.d1 ? T('du {a} au {b}', { a: fd(b.d1), b: fd(b.d2) }) : T('le {a}', { a: fd(b.d1) })) : T('à préciser');
      if (b.fx && b.d1) dt += ' (' + T('dates flexibles') + ')';
      /* v1.6 : questions restées sans réponse — déjà enregistrées par la FAQ (uvx-faq-miss), rien n'est demandé
         au visiteur. Les quatre dernières, dédoublonnées, tronquées ; formulées de son point de vue. */
      var qs = '';
      try {
        if (niv >= 1) throw 0;
        var seenQ = {}, QA = JSON.parse(localStorage.getItem('uvx-faq-miss') || '[]');
        QA = QA.filter(function (x) { var k = String(x && x.q || '').trim().toLowerCase(); if (!k || seenQ[k]) return false; seenQ[k] = 1; return true; }).slice(-4);
        if (QA.length) qs = '\n' + T('Questions auxquelles je n\'ai pas trouvé réponse :') + '\n' +
          QA.map(function (x) { var q = String(x.q).trim().replace(/\s+/g, ' '); return '• ' + (q.length > 110 ? q.slice(0, 110) + '…' : q); }).join('\n') + '\n';
      } catch (e) {}
      body = body.replace(/(Dates envisagées :|Preferred dates:|Fechas previstas:|Gewünschte Termine:|Gewenste data:) \n/, function (m, l) {
        return (b.soc ? T('Société : {v}', { v: b.soc }) + '\n' : '') +
          (HASHEB && b.h ? T('Hébergement : {v}', { v: T('oui') }) + '\n' : '') + l + ' ' + dt + '\n' + qs; });
      /* v1.6 : la langue dans laquelle la visite a été faite, pour que la réponse parte dans la bonne */
      body += '— ' + T('Langue de la visite : {v}', { v: ({ fr: 'Français', en: 'English', de: 'Deutsch', es: 'Español', nl: 'Nederlands', it: 'Italiano' }[LANG] || LANG.toUpperCase()) }) + '\n';
      return 'mailto:' + (c.envoi || c.email || '') + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    }

    /* ---- brief d'entrée (facultatif) ---- */
    var bIn = br.querySelector('input'), bF = brief && brief.f || '', bH = !!(brief && brief.h), hebB = br.querySelector('.v-heb');
    var RESID = /r[ée]sidenti|residential|residencial|residentieel|übernachtung/i;
    var bHAuto = false;   /* v1.5.10 : hébergement allumé par « Séminaire résidentiel » (et non par le visiteur) */
    if (hebB) hebB.onclick = function () { tick(); bH = !bH; bHAuto = false; paintF(); };
    br.querySelector('.v-eb').textContent = T('{l} · repérage', { l: LIEU });
    br.querySelector('.v-fmt').innerHTML = FORMATS.map(function (f) { return '<button type="button">' + esc(f) + '</button>'; }).join('');
    br.querySelector('.v-fmt').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tick(); bF = bF === b.textContent ? '' : b.textContent;
      /* v1.5.10 (audit) : résidentiel → hébergement activé ; on l'enlève seulement si c'est le résidentiel qui l'avait mis
         et que le visiteur passe à un autre format ; un choix fait à la main sur le bouton est toujours respecté */
      if (bF && RESID.test(bF)) { if (!bH) { bH = true; bHAuto = true; } } else if (bHAuto && bF) { bH = false; bHAuto = false; }
      paintF(); };
    function paintF() { br.querySelectorAll('.v-fmt button').forEach(function (b) { b.classList.toggle('on', b.textContent === bF); }); if (hebB) { hebB.classList.toggle('on', bH); hebB.setAttribute('aria-pressed', bH ? 'true' : 'false'); } }
    br.querySelectorAll('.v-num .box button').forEach(function (b) { b.onclick = function () { var v = (+bIn.value || 0) + (+b.dataset.d); bIn.value = Math.max(1, v); }; });   /* v1.5.10 : seulement − et + (pas le bouton Hébergement) */
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { br.addEventListener(t, function (e) { e.stopPropagation(); }); cat.addEventListener(t, function (e) { e.stopPropagation(); }); });
    function openBrief() { closeAll(); bIn.value = brief && brief.n || 50; bF = brief && brief.f || ''; bH = !!(brief && brief.h); bHAuto = false; paintF(); br.classList.add('on'); br.querySelector('.in').scrollTop = 0; }
    br.querySelector('.go').onclick = function () { tick(); var old = brief || {}; brief = { n: (+bIn.value || 0) > 0 ? Math.round(+bIn.value) : null,   /* v1.5.10 : champ vide = pas de jauge (et non « 1 personne ») */
       f: bF || '', h: HASHEB && bH, d1: old.d1 || '', d2: old.d2 || '', fx: !!old.fx }; save(); br.classList.remove('on'); catN = 0; renderDock(); if (withCaps >= 2) openCat(-1); };
    br.querySelector('.free').onclick = function () { tick(); if (!brief) { brief = { n: null, f: '' }; save(); } br.classList.remove('on'); renderDock(); };
    br.onclick = function (e) { if (e.target === br) br.querySelector('.free').click(); };
    var briefAuto = OPTIONS.brief === 'accueil' && !brief && !DEEP && !window.matchMedia('(max-width:760px)').matches;
    function briefSoon() {   /* après l'écran d'accueil ou la vue aérienne, une seule fois */
      if (!briefAuto) return; briefAuto = false; setTimeout(function () {
        /* v1.3.1 : jamais par-dessus ce que le visiteur a déjà ouvert (fiche, catalogue, repérage, plan, réponse) */
        var busy = [ft, repP, cat, plan].some(function (p) { return p.classList.contains('on'); }) || ans.classList.contains('on') || document.activeElement === askIn;
        if (!busy && !br.classList.contains('on')) openBrief(); }, 900);
    }

    /* ---- plan de niveau (fiche client « plans ») ----
       plans: [{ nom:'Niveau −1', titre:'Salles de sous-commission', image:'https://…', points:{ 'Salle Gatsby':[x %, y %] } }] */
    var plIdx = 0;
    function planOf(st) { var P = OPTIONS.plans || []; for (var i = 0; i < P.length; i++) if (st && byKey(P[i].points, st.parts.name)) return i; return -1; }
    function openPlan(i) {
      var P = OPTIONS.plans || []; if (!P.length) return;
      closeAll(plan); plIdx = i === undefined ? Math.max(0, planOf(cur)) : i;
      var p = P[plIdx];
      plan.querySelector('.lv').innerHTML = P.length > 1 ? P.map(function (x, k) { return '<button type="button" data-i="' + k + '" class="' + (k === plIdx ? 'on' : '') + '">' + esc(x.nom) + '</button>'; }).join('') : '';
      plan.querySelectorAll('.lv button').forEach(function (b) { b.onclick = function () { tick(); openPlan(+b.dataset.i); }; });
      plan.querySelector('.ttl b').textContent = p.titre || p.nom; plan.querySelector('.ttl span').textContent = LIEU;
      var w = plan.querySelector('.wrap'); w.querySelectorAll('.pt').forEach(function (x) { x.remove(); });
      w.querySelector('img').src = p.image;
      var n = 0;
      Object.keys(p.points || {}).forEach(function (name) {
        var st = stepByName(name); if (!st) return; n++;
        var xy = p.points[name], b = document.createElement('button'); b.type = 'button'; b.className = 'pt' + (st === cur ? ' here' : '');
        b.style.left = xy[0] + '%'; b.style.top = xy[1] + '%';
        b.innerHTML = '<span>' + esc(st === cur ? T('Vous êtes ici · {s}', { s: st.parts.name }) : st.parts.name) + '</span>';
        b.onclick = function () { visit(st); };
        w.appendChild(b);
      });
      plan.querySelector('.leg').textContent = T('{n} espaces sur ce niveau · cliquez un repère pour y aller', { n: n });
    }

    /* ---- la barre ne doit jamais couvrir les icônes de la barre MPskin du bas (visite guidée, vues, mesure, partage…) ----
       On mesure les deux groupes d'icônes (même masqués, leurs rectangles existent) : la barre se loge entre eux ;
       s'il ne reste pas 560 px, elle monte au-dessus de la barre MPskin, sur toute la largeur. */
    function fitDock() {
      var ab = document.querySelector('.action-box.my-ui.bottom'), W = window.innerWidth, H = window.innerHeight;
      dock.style.width = ''; dock.style.bottom = ''; dock.style.left = ''; dock.style.right = ''; dock.style.transform = ''; pop.style.bottom = ''; cap.style.bottom = ''; root.style.removeProperty('--v-db');
      if (!ab || window.matchMedia('(max-width:760px)').matches) return;
      var lE = 0, rS = W, top = H;
      ab.querySelectorAll('a,button,li,span,div,i').forEach(function (e) {
        var r = e.getBoundingClientRect(); if (!r.width || r.width > W / 3 || r.bottom < H - 120) return;
        if (r.left + r.width / 2 < W / 2) lE = Math.max(lE, r.right); else rS = Math.min(rS, r.left);
        top = Math.min(top, r.top);
      });
      /* v1.5 (décision de Mickaël, 11/10/2026) : la barre reste sur la ligne des widgets MPskin et occupe tout l'espace
         libre entre le dernier widget de gauche et le premier de droite (plus de centrage symétrique). Si, dans cet espace,
         le champ de question n'a plus ~220 px (« Salle, jauge, question… » lisible), elle monte au-dessus des widgets. */
      var askEl = dock.querySelector('.uvx-ask'), fixed = dock.getBoundingClientRect().width - (askEl ? askEl.getBoundingClientRect().width : 0);
      var gL = lE + 16, gR = rS - 16, avail = gR - gL;
      if (avail - fixed >= 220) {
        var w = Math.min(avail, 1100);
        dock.style.left = Math.round(gL + (avail - w) / 2) + 'px'; dock.style.transform = 'none'; dock.style.width = Math.round(w) + 'px'; return;
      }
      var b = Math.round(H - top + 8);
      dock.style.left = '24px'; dock.style.right = '24px'; dock.style.width = 'auto'; dock.style.transform = 'none'; dock.style.bottom = b + 'px';
      pop.style.bottom = (b + 74) + 'px'; cap.style.bottom = (b + 84) + 'px'; root.style.setProperty('--v-db', (b + 76) + 'px');
    }
    fitDock(); window.addEventListener('resize', fitDock); var fitT = [1500, 5000].map(function (t) { return setTimeout(fitDock, t); });
    /* brief automatique : après la vue aérienne (popup fermée) ou, sans accueil, peu après le démarrage */
    var briefIv = null;
    if (briefAuto && aero) { var popWas = false; briefIv = setInterval(function () {
      var o = !!document.querySelector('.fancybox-container.open-fancybox-pano'); if (o) popWas = true;
      else if (popWas) { clearInterval(briefIv); briefIv = null; briefSoon(); } }, 500); }
    else if (briefAuto && !(OPTIONS.intro && !window.__UVX_NOINTRO)) setTimeout(briefSoon, 1200);
    /* v1.6 : arrivée par un lien de restauration → le repérage s'ouvre de lui-même, une seule fois,
       après la vue aérienne ou l'écran d'accueil (jamais par-dessus ce que la personne a déjà ouvert). */
    if (RESTORED && !window.__UVX_NOINTRO) {
      var repSoon = function () { setTimeout(function () {
        var busy = [ft, repP, cat, plan].some(function (p) { return p.classList.contains('on'); }) || ans.classList.contains('on') || document.activeElement === askIn || br.classList.contains('on');
        if (!busy) openRep(); }, 900); };
      var ecran = function () { return !!document.querySelector('.fancybox-container.open-fancybox-pano') || !!root.querySelector('.uvx-intro'); };
      if (aero || (OPTIONS.intro && !window.__UVX_NOINTRO)) {
        /* on attend que l'écran d'entrée (vue aérienne ou accueil) soit apparu PUIS refermé ; il n'existe pas
           encore au moment où ce code s'exécute, d'où l'attente de son apparition avant celle de sa fermeture. */
        var vu = false, iv = setInterval(function () {
          if (ecran()) { vu = true; return; }
          if (!vu) return;
          clearInterval(iv); iv = null; repSoon();
        }, 500);
        setTimeout(function () { if (iv) { clearInterval(iv); iv = null; if (!ecran()) repSoon(); } }, 45000);
      } else setTimeout(repSoon, 1200);
    }
    /* v1.5.1 : un espace présent dans plusieurs rubriques du menu (ou vu sous plusieurs angles) ne compte qu'une fois —
       même chiffre partout (accueil, barre du bas, catalogue). */
    function nbEspaces() { var seen = {}; flat().forEach(function (st) { seen[key(st.parts.name)] = 1; }); return Object.keys(seen).length; }
    function stats() {
      var seen = {}, f = 0, mx = 0;
      flat().forEach(function (st) { var k = key(st.parts.name); if (seen[k]) return; seen[k] = 1; var c = caps(st); if (c && c.rows.length) { f++; if (c.jauge) c.rows.forEach(function (r) { if (!/pmr/i.test(r.k)) mx = Math.max(mx, r.n); }); } });
      return { espaces: Object.keys(seen).length, fiches: f, max: mx };
    }
    return {
      stats: stats, heb: function () { return HASHEB; }, briefSkip: function () { briefAuto = false; },
      capsAll: function () { return flat().map(function (st) { var c = caps(st); return c ? { n: st.parts.name, z: zoneOf(st), j: c.jauge, rows: c.rows.map(function (r) { return r.k + ':' + r.n; }).join(',') } : null; }).filter(Boolean); },
      stop: function () { if (briefIv) clearInterval(briefIv); clearTimeout(capT); fitT.forEach(clearTimeout); window.removeEventListener('resize', fitDock); },
      render: renderDock,
      onGo: function () { closeAll(); dock.classList.remove('srch'); },
      /* v1.5.16 : le visiteur entre à pied dans un autre espace du menu → la fiche ouverte suit (même taille) ; fermée, elle le reste */
      onWalk: function (st) { if (st && ft.classList.contains('on') && ftSt !== st) openFiche(st, ft.classList.contains('mini')); },
      finder: function (text) { restoreAns(); return finderAnswer(text); },
      restore: restoreAns,
      briefSoon: briefSoon,
      caps: caps, openFiche: openFiche, openCat: openCat, openRep: openRep, openBrief: openBrief, openPlan: openPlan,
      rep: function () { return rep; }, brief: function () { return brief; }, proposal: proposal
    };
  })();

  /* ---------- F18 : intro (rappelable par le bouton Accueil) ---------- */
  /* v1.5 : composition « organisateur » commune à l'écran d'accueil et à la vue aérienne */
  function v13IntroHTML(ttl) {
    var S = v13.stats(), figs = [];
    if (S.espaces) figs.push(T('{n} espaces à visiter', { n: S.espaces }));
    if (S.fiches >= 2) figs.push(T('{n} fiches techniques', { n: S.fiches }));
    if (S.max) figs.push(T('jusqu\'à {n} personnes', { n: S.max.toLocaleString(LOC) }));
    return '<div class="in"><div class="eb">' + esc(OPTIONS.introSurtitre || T('Visite virtuelle · repérage en ligne')) + '</div><h1>' + esc(ttl) + '</h1>' +
      (figs.length ? '<div class="figs">' + figs.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="btns">' + (OPTIONS.brief !== false ? '<button class="go-btn rep" type="button">' + esc(OPTIONS.introRepere || T('Préparer mon repérage')) + '</button>' : '') +
      '<button class="go-btn free" type="button">' + esc(OPTIONS.brief !== false ? T('Visiter librement') : T(OPTIONS.introButton)) + '</button></div></div>';
  }
  function introTitle() { var pj = document.querySelector('.nav-cnt .section.title .project'); return OPTIONS.introTitle || (pj ? pj.textContent.trim() : baseTitle); }
  /* v1.5 (demande de Mickaël, 11/10/2026) : la même composition posée sur la vue aérienne d'accueil.
     La vue reste nette et ses points restent cliquables ; seul le bloc de texte capte les clics.
     « Visiter librement » entre dans la visite ; « Préparer mon repérage » y entre et ouvre le repérage. */
  function aeroIntro(box) {
    var old = document.querySelector('.uvx-aacc'); if (old) old.remove();
    var el = document.createElement('div'); el.className = 'uvx-aacc';
    /* v1.5.5 (Mickaël, 11/10/2026) : sans l'interface complète (modes « champ » et « modules », interface MPskin
       classique derrière), seulement le nom du lieu et « Visiter librement » — ni chiffres clés ni repérage */
    el.innerHTML = v13 ? v13IntroHTML(introTitle()) :
      '<div class="in"><h1>' + esc(introTitle()) + '</h1><div class="btns"><button class="go-btn free" type="button">' + esc(T('Visiter librement')) + '</button></div></div>';
    if (!v13) el.classList.add('simple');
    /* v1.5.12 (accord de Mickaël, 13/10/2026) : accès discret au plan des salles depuis la vue aérienne (ordinateur seulement) ;
       il entre dans la visite et ouvre le premier plan détaillé (le premier plan étant la vue d'ensemble quand il y en a plusieurs) */
    var PL = OPTIONS.plans || [];
    if (v13 && PL.length) { var pin = el.querySelector('.in'); if (pin) { var pl = document.createElement('button'); pl.type = 'button'; pl.className = 'pl-lnk'; pl.textContent = T('Voir le plan des salles'); pin.appendChild(pl); } }
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    box.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
    function off() { el.classList.remove('on'); el.classList.add('go'); setTimeout(function () { el.remove(); }, 700); }
    /* précision de Mickaël (11/10/2026) : le bloc donne accès à la visite sans passer par un point de la vue aérienne —
       les deux boutons ferment la vue aérienne et entrent dans la visite ; « Préparer mon repérage » ouvre en plus le repérage. */
    function enter() { off();
      if (window.jQuery && jQuery.fancybox && jQuery.fancybox.close) jQuery.fancybox.close();
      else { var x = document.querySelector('.fancybox-container .fancybox-button--close'); if (x) x.click(); } }
    var fr = el.querySelector('.go-btn.free'), rp = el.querySelector('.go-btn.rep');
    fr.addEventListener('click', function () { tick(); enter(); });
    if (rp && v13) rp.addEventListener('click', function () { tick(); v13.briefSkip(); enter(); setTimeout(v13.openBrief, 700); });
    var plk = el.querySelector('.pl-lnk');
    if (plk) plk.addEventListener('click', function () { tick(); enter(); setTimeout(function () { v13.openPlan(firstDetailPlan()); }, 700); });
    return el;
  }
  /* v1.5.21 : si l'appareil refuse la lecture automatique (iOS en mode économie d'énergie), relancer la vidéo au premier
     toucher du visiteur. Rien n'est armé si la lecture marche ou échoue pour une autre raison (format non lu, etc.). */
  function introRetry(intro) {
    var v = intro.querySelector('video.bg'); if (!v) return;
    var armed = false, probed = false;
    var once = function () {
      document.removeEventListener('touchend', once, true); document.removeEventListener('click', once, true);
      try { if (intro.isConnected && v.paused) { v.muted = true; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
    };
    function arm() { if (armed) return; armed = true;
      /* touchend / click : seuls gestes que WebKit (iOS) reconnaît pour autoriser une lecture */
      document.addEventListener('touchend', once, { capture: true, passive: true });
      document.addEventListener('click', once, true); }
    /* aucune lecture forcée ici (charge inutile) : 3 s après le début du chargement, une vidéo sans erreur et toujours en pause
       = lecture automatique refusée par l'appareil → on arme la relance au toucher */
    function probe() { if (probed || !v.currentSrc && !v.getAttribute('src')) return; probed = true;
      setTimeout(function () { try { if (intro.isConnected && v.paused && !v.error) arm(); } catch (e) {} }, 3000); }
    if (v.getAttribute('src')) probe(); else v.addEventListener('loadstart', probe);
  }
  function showIntro() {
    var old = root.querySelector('.uvx-intro'); if (old) old.remove();
    var intro = document.createElement('div'); intro.className = 'uvx-intro';
    var pj = document.querySelector('.nav-cnt .section.title .project');
    /* v1.5.22 : téléphone debout + version mobile fournie → on la prend ; sinon la version normale, comme avant */
    var mob = false; try { mob = !!(OPTIONS.introVideoMobile || OPTIONS.introPlayerMobile) && window.matchMedia('(max-width:760px) and (orientation:portrait)').matches; } catch (e) {}
    var iv = mob ? OPTIONS.introVideoMobile : OPTIONS.introVideo, ip = mob ? OPTIONS.introPlayerMobile : OPTIONS.introPlayer;
    var hasVid = iv || ip;
    var vid = hasVid ? '<video class="bg"' + (iv ? ' src="' + iv + '"' : '') + (OPTIONS.introPoster ? ' poster="' + OPTIONS.introPoster + '"' : '') + ' autoplay muted loop playsinline></video><div class="shade"></div>' : '';
    if (!iv && ip) {   /* vidéo d'accueil lue dans le lecteur MPskin : URL du MP4 résolue à la demande */
      var ie = { player: ip };
      epResolve(ie, function () { if (!ie.video) return; if (mob) OPTIONS.introVideoMobile = ie.video; else OPTIONS.introVideo = ie.video;
        var v = intro.querySelector('video.bg'); if (v) { v.src = ie.video; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } });
    }
    if (vid) intro.classList.add('vid');
    var ttl = OPTIONS.introTitle || (pj ? pj.textContent.trim() : baseTitle);
    if (v13) {   /* v1.3 : accueil « organisateur » — composition en bas à gauche, chiffres clés du lieu, deux entrées */
      intro.classList.add('v13i');
      intro.innerHTML = vid + v13IntroHTML(ttl);
      /* v1.5.13 (accord de Mickaël, 13/10/2026) : même lien « Voir le plan des salles » que sur la vue aérienne (CID : accueil vidéo) */
      if ((OPTIONS.plans || []).length) { var pin2 = intro.querySelector('.in'); if (pin2) { var pl2 = document.createElement('button'); pl2.type = 'button'; pl2.className = 'pl-lnk'; pl2.textContent = T('Voir le plan des salles'); pin2.appendChild(pl2); } }
    } else
    intro.innerHTML = vid + '<div class="in"><div class="eb">' + T('Bienvenue') + '</div><h1>' + ttl + '</h1>' +
      '<button class="go-btn">' + T(OPTIONS.introButton) + '</button></div>' + (vid ? '' : '<button class="skip">' + T('Passer l\'intro') + '</button>');
    root.appendChild(intro);
    introRetry(intro);
    if (aero) aero.hold();
    var leave = function (e) { tick(); intro.classList.add('go'); setTimeout(function () { intro.remove(); }, 2400);
      var wantBrief = e && e.currentTarget && e.currentTarget.classList.contains('rep');
      if (aero) aero.reveal(); else if (v13) { if (wantBrief) setTimeout(v13.openBrief, 700); else v13.briefSkip(); } };
    var sk = intro.querySelector('.skip'); if (!sk) { sk = document.createElement('i'); }
    intro.querySelectorAll('.go-btn').forEach(function (b) { b.addEventListener('click', leave); });
    sk.addEventListener('click', leave);
    var plk2 = intro.querySelector('.pl-lnk');
    if (plk2) plk2.addEventListener('click', function () { leave(); setTimeout(function () { v13.openPlan(firstDetailPlan()); }, 700); });
  }
  /* premier plan détaillé : option planDetail de la fiche, sinon le 2e plan quand il y en a plusieurs (le 1er étant la vue d'ensemble) */
  function firstDetailPlan() { var n = (OPTIONS.plans || []).length; if (typeof OPTIONS.planDetail === 'number' && OPTIONS.planDetail < n) return OPTIONS.planDetail; return n > 1 ? 1 : 0; }
  function goHome() {
    tick();
    /* fermer tout ce qui est ouvert */
    root.querySelectorAll('.uvx-ep.on .uvx-x, .uvx-modal.on .uvx-x, .uvx-full.on .uvx-x').forEach(function (b) { b.click(); });
    var ans2 = root.querySelector('.uvx-ans'); if (ans2) ans2.classList.remove('on');
    var c3d = root.querySelector('.uvx-cfg .chip'); if (pano.classList.contains('on') && c3d) c3d.click();
    root.classList.remove('bare'); document.body.classList.remove('uvx-bare');
    var eyeB = root.querySelector('.uvx-tool.eye'); if (eyeB) eyeB.classList.remove('off');
    var eyeC = root.querySelector('.v-corner .eye'); if (eyeC) { eyeC.classList.remove('off'); eyeC.title = T('Masquer l\'interface'); }
    var first = flat()[0]; if (first) go(first);
    if (aero) aero.open(); else showIntro();   /* v1.2.1 : avec une vue aérienne, la maison la rouvre */
  }
  root.querySelector('.uvx-tool.home').addEventListener('click', goHome);
  /* v1.2.1 (décision de Mickaël) : s'il y a une vue aérienne d'accueil, pas d'écran d'accueil — elle s'affiche en premier */
  if (OPTIONS.intro && !CHAMP && !aero && !window.__UVX_NOINTRO && !DEEP) showIntro();
  /* v1.5 : avec une vue aérienne, le bloc d'accueil s'y pose (option aerienAccueil:false pour s'en passer) ; rappelé par la maison */
  if (aero && OPTIONS.intro && OPTIONS.aerienAccueil !== false) aero.accueil(aeroIntro, !window.__UVX_NOINTRO && !DEEP);
  if (aero && DEEP) aero.skip(); else if (DEEP) document.documentElement.classList.remove('uvx-deep');

  render();
  window.UVX = {
    key: key, zones: zones, fiches: fiches, go: go, options: OPTIONS, charte: CHARTE,
    setCharte: function (ch) { CHARTE = uvxCharte(ch); OPTIONS.charte = ch; style.textContent = CHARTE.css + css; window.UVX.charte = CHARTE; return CHARTE.report; },
    home: goHome, mode: OPTIONS.mode, champPlace: champPlace,
    faq: FAQ, ask: answer, aero: aero, v13: v13,
    ready3d: function () { return ready3d; },
    faqMisses: function () { try { return JSON.parse(localStorage.getItem('uvx-faq-miss') || '[]'); } catch (e) { return []; } },
    destroy: function () {
      hsSubs.forEach(function (s) { try { s.cancel(); } catch (e) {} });
      if (sdkPoll) clearInterval(sdkPoll); sdkWait = null;
      if (window.visualViewport) { visualViewport.removeEventListener('resize', champSoon); visualViewport.removeEventListener('scroll', champSoon); }
      if (window.visualViewport) { visualViewport.removeEventListener('resize', kbSoon); visualViewport.removeEventListener('scroll', kbSoon); }
      if (pv) { try { pv.destroy(); } catch (e) {} }
      [root, style, back, pano, hsLayer].forEach(function (n) { n.remove(); });
      document.body.classList.remove('uvx-bare', 'uvx-novign', 'uvx-champ-on', 'uvx-modules-on', 'uvx-aero-wait');
      if (aero) aero.stop();
      if (v13) v13.stop();
      if (champObs) champObs.disconnect(); champT.forEach(clearTimeout); window.removeEventListener('resize', champSoon);
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', placeUnderLogo);
    }
  };
})();

  }

  /* ---------- Démarrage : la page MPskin doit être prête (menu + modèle) ; le SDK est attendu 20 s au plus,
     les modules qui en dépendent s'y raccrochent ensuite d'eux-mêmes. Aucun recours à DOMContentLoaded :
     le script peut arriver après. ---------- */
  var sentinel = null, lang = null;
  function menuReady() { return !!(window.jQuery && document.querySelector('.nav-cnt .section.cnt a') && document.querySelector('.ui-wrap .mp-model')); }
  function run(again) {
    window.__UVX_NOINTRO = !!again;
    try {
      ENGINE();
      if (window.UVX) window.UVX.version = VERSION;
      console.log('[UVX] v' + VERSION + (again ? ' relancé (menu reconstruit)' : ' démarré') + ' — mode ' + (window.UVX && window.UVX.mode));
    } catch (e) { console.error('[UVX] démarrage impossible', e); }
    window.__UVX_NOINTRO = false;
    sentinel = document.querySelector('.nav-cnt .section.cnt');
    lang = document.documentElement.getAttribute('lang');
  }
  function whenReady(fn, label) {
    var t0 = Date.now();
    (function poll() {
      var waited = Date.now() - t0;
      /* v1.5.2 : démarrage dès que le menu MPskin est en place, sans attendre la connexion au SDK Matterport
         (3 à 6 s de plus) ; les modules qui en dépendent s'y raccrochent d'eux-mêmes (file sdkWait). */
      if (menuReady()) return setTimeout(fn, 0);
      if (waited > 45000) return console.warn('[UVX] ' + label + ' : page MPskin non prête après 45 s, moteur non démarré');
      setTimeout(poll, 250);
    })();
  }
  whenReady(function () { run(false); }, 'démarrage');

  /* ---------- Changement de langue (ou reconstruction du menu par MPskin) : MPskin recrée le menu et les
     balises ; on relance le moteur, sans l'accueil, une fois le nouveau menu en place. ---------- */
  var pending = false;
  setInterval(function () {
    if (pending || !sentinel || !window.UVX) return;
    var langNow = document.documentElement.getAttribute('lang');
    if (sentinel.isConnected && langNow === lang) return;
    pending = true;
    setTimeout(function () { whenReady(function () { pending = false; run(true); }, 'relance'); }, 800);
  }, 1000);
})();
