(function () {
  "use strict";

  function applyLaunchTheme() {
    var themeLink = document.getElementById("aventura-light-theme");
    if (!themeLink) {
      themeLink = document.createElement("link");
      themeLink.id = "aventura-light-theme";
      themeLink.rel = "stylesheet";
      themeLink.href = "assets/css/light-theme.css?v=20260728";
      document.head.appendChild(themeLink);
    }

    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", "#FFF9EF");
    }
  }

  var REQUEST_TYPES = {
    en: [["", "Choose one"], ["historic-jeddah", "Historic Jeddah experience"], ["sea", "Red Sea experience"], ["desert", "Desert experience"], ["taif", "Taif journey"], ["jeddah-day", "A complete Jeddah day"], ["corporate", "Corporate program"], ["private-event", "Private event or occasion"], ["vip-hosting", "VIP or delegation hosting"], ["guest-services", "Guest services"], ["custom-experience", "Design a custom experience"]],
    ar: [["", "اختر النوع"], ["historic-jeddah", "جولة جدة التاريخية"], ["sea", "تجربة بحرية"], ["desert", "تجربة صحراوية"], ["taif", "رحلة إلى الطائف"], ["jeddah-day", "يوم متكامل في جدة"], ["corporate", "برنامج شركات"], ["private-event", "فعالية أو مناسبة خاصة"], ["vip-hosting", "استضافة كبار الشخصيات أو الوفود"], ["guest-services", "خدمات الضيوف"], ["custom-experience", "تصميم تجربة خاصة"]],
    es: [["", "Elige una opción"], ["historic-jeddah", "Experiencia en Yeda Histórica"], ["sea", "Experiencia en el Mar Rojo"], ["desert", "Experiencia en el desierto"], ["taif", "Viaje a Taif"], ["jeddah-day", "Un día completo en Yeda"], ["corporate", "Programa corporativo"], ["private-event", "Evento u ocasión privada"], ["vip-hosting", "Atención VIP o delegaciones"], ["guest-services", "Servicios para huéspedes"], ["custom-experience", "Diseñar una experiencia a medida"]]
  };

  var FORM_TEXT = {
    en: {
      optional:"Useful additions",
      included:"Included",
      includedGuide:"A licensed tour guide is included in every Historic Jeddah tour.",
      guideLanguage:"Guide language",
      chooseLanguage:"Choose a language",
      languages:["Arabic","English","Spanish","French","German","Italian","Russian","Chinese","Japanese","Other"],
      questions:{
        seaMood:"What atmosphere suits the sea experience?", seaPrivate:"Relaxation and privacy", seaFamily:"Family atmosphere", seaTime:"Time by the sea",
        seaJourney:"Which sea experience would you like?", seaTour:"Private sea tour", seaSunset:"Sunset boat journey", seaBayadah:"Bayadah sea day",
        desertStyle:"How would you like the desert experience?", desertCalm:"A relaxed desert session", desertDunes:"A dune experience", desertMix:"A mix of both",
        desertHospitality:"Would you like a private hospitality setup?", yes:"Yes", no:"No",
        includedTaifGuide:"A licensed tour guide is included in every Taif journey.",
        jeddahStops:"Which stop matters most during the Jeddah day?", jeddahMalls:"Malls", jeddahCorniche:"Jeddah Corniche", jeddahMuseums:"Museums", jeddahCafes:"Cafés",
        jeddahTransport:"Transport type", jeddahStandardTransport:"Standard transport", jeddahVipTransport:"VIP transport",
        corporateGoal:"What outcome should the corporate program deliver?", corporateTeam:"Team building", corporateGuests:"Hosting guests or clients", corporateExecutive:"An executive program", corporateWorkplace:"Improving the work environment",
        corporateGuestType:"Who are the guests?", corporateEmployees:"Employees", corporateClients:"Clients", corporateDelegation:"An international delegation",
        eventType:"Type of event or occasion", eventBirthday:"Birthday", eventAnniversary:"Anniversary", eventFamily:"Family gathering", eventCorporate:"Corporate event", eventDinner:"Dinner or gathering", eventOther:"Other",
        eventLocationStatus:"Location", eventLocationReady:"Location confirmed", eventLocationSuggest:"We need venue selection", eventLocation:"Preferred location or area",
        eventLevel:"Service level", eventEssential:"Essential coordination", eventComplete:"Full coordination", eventVip:"VIP hosting", eventServices:"Services needed",
        vipGuestType:"Guest type", vipIndividual:"Individual", vipFamily:"Family", vipDelegation:"Delegation",
        vipPriority:"What matters most?", vipArrival:"Smooth arrival and reception", vipProgram:"A private program", vipReservations:"Hospitality arrangements", vipFull:"Full visit coordination",
        guestService:"Which guest service do you need?", guestServicePlaceholder:"Choose a service",
        airportService:"Which airport service do you need?", airportArrival:"Meet and assist on arrival", airportDeparture:"Airport transfer on departure", arrivalDate:"Arrival date",
        transportNeed:"What type of transport do you need?", transportAirport:"Airport transfer", transportCity:"Transport between locations", transportDay:"Vehicle for the full program",
        diningNeed:"What arrangement do you need?", diningLunch:"Lunch reservation", diningDinner:"Dinner reservation", diningPrivate:"Private dining arrangement",
        hospitalityNeed:"What kind of hospitality do you need?", hospitalityArrival:"Arrival welcome", hospitalityProgram:"Hospitality within the program", hospitalityOccasion:"Hospitality for an occasion",
        hotelNeed:"What support do you need for the existing stay?", hotelCoordination:"Coordinating an existing stay",
        customArea:"Which setting is closest?", customHistoric:"Historic Jeddah", customSea:"The sea", customDesert:"The desert", customTaif:"Taif", customMix:"A mix of settings",
        privacyLevel:"Privacy level", privacyRegular:"Private", privacyVery:"Very private", customDetails:"Tell us what you have in mind"
      },
      addons:{airport:"Airport meet and assist",transport:"Private transportation",dining:"Dining arrangements",photography:"Professional photography",resort:"Resort or private beach",hospitality:"Private hospitality setup",hotel:"Existing-stay coordination",interpreter:"Interpreter",gifts:"Guest gifts",coordination:"Full event coordination",venue:"Venue selection",reception:"Guest reception",onsite:"On-site execution",flowers:"Flowers",vipCar:"VIP vehicle",tailor:"Saudi thobe tailoring at the guest accommodation",abaya:"Abaya service",guide:"Licensed guide",concierge:"Concierge support"}
    },
    ar: {
      optional:"إضافات اختيارية",
      included:"مشمول",
      includedGuide:"تشمل كل جولة في جدة التاريخية مرشدًا سياحيًا مرخصًا.",
      guideLanguage:"لغة المرشد",
      chooseLanguage:"اختر اللغة",
      languages:["العربية","الإنجليزية","الإسبانية","الفرنسية","الألمانية","الإيطالية","الروسية","الصينية","اليابانية","لغة أخرى"],
      questions:{
        seaMood:"ما الأجواء المناسبة للتجربة البحرية؟", seaPrivate:"استرخاء وخصوصية", seaFamily:"أجواء عائلية", seaTime:"وقت على البحر",
        seaJourney:"ما نوع التجربة البحرية التي تفضلونها؟", seaTour:"جولة بحرية خاصة", seaSunset:"رحلة وقت الغروب", seaBayadah:"يوم بحري إلى بياضة",
        desertStyle:"كيف تحبون التجربة؟", desertCalm:"جلسة هادئة في الصحراء", desertDunes:"تجربة الكثبان الرملية", desertMix:"مزيج بينهما",
        desertHospitality:"هل ترغبون بجلسة ضيافة خاصة؟", yes:"نعم", no:"لا",
        includedTaifGuide:"تشمل كل رحلة إلى الطائف مرشدًا سياحيًا مرخصًا.",
        jeddahStops:"ما المحطة التي تهمكم أكثر في يوم جدة؟", jeddahMalls:"المولات", jeddahCorniche:"كورنيش جدة", jeddahMuseums:"المتاحف", jeddahCafes:"المقاهي",
        jeddahTransport:"نوع النقل", jeddahStandardTransport:"نقل عادي", jeddahVipTransport:"نقل VIP",
        corporateGoal:"ما النتيجة المطلوبة من البرنامج؟", corporateTeam:"بناء فريق", corporateGuests:"استقبال ضيوف أو عملاء", corporateExecutive:"برنامج تنفيذي", corporateWorkplace:"تحسين بيئة العمل",
        corporateGuestType:"نوع الضيوف", corporateEmployees:"موظفون", corporateClients:"عملاء", corporateDelegation:"وفد دولي",
        eventType:"نوع الفعالية أو المناسبة", eventBirthday:"عيد ميلاد", eventAnniversary:"ذكرى أو مناسبة سنوية", eventFamily:"تجمع عائلي", eventCorporate:"فعالية شركة", eventDinner:"عشاء أو لقاء", eventOther:"أخرى",
        eventLocationStatus:"الموقع", eventLocationReady:"الموقع محدد", eventLocationSuggest:"نحتاج اختيار موقع", eventLocation:"الموقع أو المنطقة المفضلة",
        eventLevel:"مستوى الخدمة", eventEssential:"تنسيق أساسي", eventComplete:"تنسيق متكامل", eventVip:"استضافة VIP", eventServices:"الخدمات المطلوبة",
        vipGuestType:"نوع الضيف", vipIndividual:"فرد", vipFamily:"عائلة", vipDelegation:"وفد",
        vipPriority:"ما الذي يهم أكثر؟", vipArrival:"وصول واستقبال سلس", vipProgram:"برنامج خاص", vipReservations:"ترتيبات الضيافة", vipFull:"تنسيق كامل للزيارة",
        guestService:"الخدمة المطلوبة", guestServicePlaceholder:"اختر الخدمة",
        airportService:"نوع خدمة المطار", airportArrival:"استقبال ومساعدة عند الوصول", airportDeparture:"توصيل إلى المطار عند المغادرة", arrivalDate:"تاريخ الوصول",
        transportNeed:"نوع النقل المطلوب", transportAirport:"نقل من أو إلى المطار", transportCity:"تنقل بين المواقع", transportDay:"سيارة للبرنامج كامل",
        diningNeed:"نوع الترتيب المطلوب", diningLunch:"حجز غداء", diningDinner:"حجز عشاء", diningPrivate:"ترتيب عشاء خاص",
        hospitalityNeed:"نوع الضيافة", hospitalityArrival:"ضيافة عند الوصول", hospitalityProgram:"ضيافة ضمن البرنامج", hospitalityOccasion:"ضيافة لمناسبة",
        hotelNeed:"ما الدعم المطلوب للإقامة القائمة؟", hotelCoordination:"تنسيق إقامة قائمة",
        customArea:"المجال الأقرب", customHistoric:"جدة التاريخية", customSea:"البحر", customDesert:"الصحراء", customTaif:"الطائف", customMix:"مزيج بين أكثر من تجربة",
        privacyLevel:"مستوى الخصوصية", privacyRegular:"خاص", privacyVery:"خاص جدًا", customDetails:"صف لنا ما تتخيله لهذه التجربة"
      },
      addons:{airport:"استقبال ومساعدة في المطار",transport:"نقل خاص",dining:"ترتيبات المطاعم",photography:"تصوير احترافي",resort:"منتجع أو شاطئ خاص",hospitality:"جلسة ضيافة خاصة",hotel:"تنسيق الإقامة القائمة",interpreter:"مترجم",gifts:"هدايا للضيوف",coordination:"تنسيق كامل للفعالية",venue:"اختيار الموقع",reception:"استقبال الضيوف",onsite:"التنفيذ الميداني",flowers:"الورد",vipCar:"سيارة VIP",tailor:"تفصيل ثوب سعودي في مقر إقامة الضيف",abaya:"خدمة العباية",guide:"مرشد سياحي مرخص",concierge:"دعم الكونسيرج"}
    },
    es: {
      optional:"Complementos útiles",
      included:"Incluido",
      includedGuide:"Todas las visitas a Yeda Histórica incluyen un guía turístico autorizado.",
      guideLanguage:"Idioma del guía",
      chooseLanguage:"Elige un idioma",
      languages:["Árabe","Inglés","Español","Francés","Alemán","Italiano","Ruso","Chino","Japonés","Otro"],
      questions:{
        seaMood:"¿Qué ambiente encaja con la experiencia marina?", seaPrivate:"Relajación y privacidad", seaFamily:"Ambiente familiar", seaTime:"Tiempo junto al mar",
        seaJourney:"¿Qué experiencia marina prefieres?", seaTour:"Paseo privado en el mar", seaSunset:"Paseo en barco al atardecer", seaBayadah:"Día de mar en Bayadah",
        desertStyle:"¿Cómo prefieren la experiencia del desierto?", desertCalm:"Una sesión tranquila en el desierto", desertDunes:"Una experiencia entre dunas", desertMix:"Una mezcla de ambas",
        desertHospitality:"¿Desean una sesión privada de hospitalidad?", yes:"Sí", no:"No",
        includedTaifGuide:"Todas las excursiones a Taif incluyen un guía turístico autorizado.",
        jeddahStops:"¿Qué parada importa más durante el día en Yeda?", jeddahMalls:"Centros comerciales", jeddahCorniche:"Corniche de Yeda", jeddahMuseums:"Museos", jeddahCafes:"Cafeterías",
        jeddahTransport:"Tipo de transporte", jeddahStandardTransport:"Transporte estándar", jeddahVipTransport:"Transporte VIP",
        corporateGoal:"¿Qué resultado debe ofrecer el programa corporativo?", corporateTeam:"Creación de equipo", corporateGuests:"Recibir invitados o clientes", corporateExecutive:"Un programa ejecutivo", corporateWorkplace:"Mejorar el entorno de trabajo",
        corporateGuestType:"¿Quiénes son los invitados?", corporateEmployees:"Empleados", corporateClients:"Clientes", corporateDelegation:"Una delegación internacional",
        eventType:"Tipo de evento u ocasión", eventBirthday:"Cumpleaños", eventAnniversary:"Aniversario", eventFamily:"Reunión familiar", eventCorporate:"Evento corporativo", eventDinner:"Cena o encuentro", eventOther:"Otro",
        eventLocationStatus:"Lugar", eventLocationReady:"Lugar confirmado", eventLocationSuggest:"Necesitamos selección de lugar", eventLocation:"Lugar o zona preferida",
        eventLevel:"Nivel de servicio", eventEssential:"Coordinación esencial", eventComplete:"Coordinación integral", eventVip:"Hospitalidad VIP", eventServices:"Servicios necesarios",
        vipGuestType:"Tipo de huésped", vipIndividual:"Individual", vipFamily:"Familia", vipDelegation:"Delegación",
        vipPriority:"¿Qué importa más?", vipArrival:"Llegada y recepción fluida", vipProgram:"Un programa privado", vipReservations:"Arreglos de hospitalidad", vipFull:"Coordinación completa de la visita",
        guestService:"Servicio para huéspedes", guestServicePlaceholder:"Elige un servicio",
        airportService:"Servicio de aeropuerto", airportArrival:"Recepción y asistencia a la llegada", airportDeparture:"Traslado al aeropuerto a la salida", arrivalDate:"Fecha de llegada",
        transportNeed:"¿Qué transporte necesitas?", transportAirport:"Traslado desde o hacia el aeropuerto", transportCity:"Traslado entre ubicaciones", transportDay:"Vehículo durante todo el programa",
        diningNeed:"¿Qué arreglo necesitas?", diningLunch:"Reserva de almuerzo", diningDinner:"Reserva de cena", diningPrivate:"Cena privada",
        hospitalityNeed:"Tipo de hospitalidad", hospitalityArrival:"Bienvenida a la llegada", hospitalityProgram:"Hospitalidad durante el programa", hospitalityOccasion:"Hospitalidad para una ocasión",
        hotelNeed:"¿Qué apoyo necesitas para la estancia existente?", hotelCoordination:"Coordinación de una estancia existente",
        customArea:"¿Qué entorno es el más cercano?", customHistoric:"Yeda Histórica", customSea:"El mar", customDesert:"El desierto", customTaif:"Taif", customMix:"Una mezcla de experiencias",
        privacyLevel:"Nivel de privacidad", privacyRegular:"Privado", privacyVery:"Muy privado", customDetails:"Cuéntanos qué tienes en mente"
      },
      addons:{airport:"Recepción y asistencia en el aeropuerto",transport:"Transporte privado",dining:"Arreglos gastronómicos",photography:"Fotografía profesional",resort:"Resort o playa privada",hospitality:"Sesión privada de hospitalidad",hotel:"Coordinación de una estancia existente",interpreter:"Intérprete",gifts:"Regalos para huéspedes",coordination:"Coordinación completa del evento",venue:"Selección del lugar",reception:"Recepción de invitados",onsite:"Ejecución in situ",flowers:"Flores",vipCar:"Vehículo VIP",tailor:"Confección de thobe saudí en el alojamiento del huésped",abaya:"Servicio de abaya",guide:"Guía turístico acreditado",concierge:"Asistencia de concierge"}
    }
  };

  var REQUEST_CONFIG = {
    "historic-jeddah": {items:[
      {kind:"note", label:"included", text:"includedGuide"},
      {kind:"select", name:"guideLanguage", label:"guideLanguage", placeholder:"chooseLanguage", options:"languages", required:true},
      {kind:"addons", options:["transport","dining","photography"]}
    ]},
    sea: {items:[
      {kind:"choice", name:"seaJourney", label:"seaJourney", options:["seaTour","seaSunset","seaBayadah"], required:true},
      {kind:"choice", name:"seaMood", label:"seaMood", options:["seaPrivate","seaFamily","seaTime"]},
      {kind:"addons", options:["resort","transport","photography"]}
    ]},
    desert: {items:[
      {kind:"choice", name:"desertStyle", label:"desertStyle", options:["desertCalm","desertDunes","desertMix"]},
      {kind:"choice", name:"desertHospitality", label:"desertHospitality", options:["yes","no"]},
      {kind:"addons", options:["transport","photography"]}
    ]},
    taif: {items:[
      {kind:"note", label:"included", text:"includedTaifGuide"},
      {kind:"select", name:"guideLanguage", label:"guideLanguage", placeholder:"chooseLanguage", options:"languages", required:true}
    ]},
    "jeddah-day": {items:[
      {kind:"choice", name:"jeddahStops", label:"jeddahStops", options:["jeddahMalls","jeddahCorniche","jeddahMuseums","jeddahCafes"], required:true},
      {kind:"choice", name:"jeddahTransport", label:"jeddahTransport", options:["jeddahStandardTransport","jeddahVipTransport"], required:true},
      {kind:"addons", options:["dining","photography"]}
    ]},
    corporate: {items:[
      {kind:"choice", name:"corporateGoal", label:"corporateGoal", options:["corporateTeam","corporateGuests","corporateExecutive","corporateWorkplace"]},
      {kind:"choice", name:"corporateGuestType", label:"corporateGuestType", options:["corporateEmployees","corporateClients","corporateDelegation"]},
      {kind:"addons", options:["airport","hotel","interpreter","gifts"]}
    ]},
    "private-event": {items:[
      {kind:"choice", name:"eventType", label:"eventType", options:["eventBirthday","eventAnniversary","eventFamily","eventCorporate","eventDinner","eventOther"], required:true},
      {kind:"choice", name:"eventLocationStatus", label:"eventLocationStatus", options:["eventLocationReady","eventLocationSuggest"], required:true},
      {kind:"input", name:"eventLocation", label:"eventLocation"},
      {kind:"choice", name:"eventLevel", label:"eventLevel", options:["eventEssential","eventComplete","eventVip"], required:true},
      {kind:"addons", label:"eventServices", options:["venue","hospitality","transport","reception","onsite","flowers","photography"]}
    ]},
    "vip-hosting": {items:[
      {kind:"choice", name:"vipGuestType", label:"vipGuestType", options:["vipIndividual","vipFamily","vipDelegation"]},
      {kind:"choice", name:"vipPriority", label:"vipPriority", options:["vipArrival","vipProgram","vipReservations","vipFull"]},
      {kind:"addons", options:["airport","vipCar","hotel","dining","tailor","abaya"]}
    ]},
    "guest-services": {items:[
      {kind:"select", name:"guestService", label:"guestService", placeholder:"guestServicePlaceholder", options:["airport","transport","guide","dining","hospitality","hotel","tailor","abaya","flowers","concierge"], required:true},
      {kind:"choice", name:"airportService", label:"airportService", options:["airportArrival","airportDeparture"], dependsOn:"guestService:airport"},
      {kind:"input", name:"arrivalDate", label:"arrivalDate", inputType:"date", dependsOn:"guestService:airport"},
      {kind:"choice", name:"transportNeed", label:"transportNeed", options:["transportAirport","transportCity","transportDay"], dependsOn:"guestService:transport"},
      {kind:"select", name:"guideLanguage", label:"guideLanguage", placeholder:"chooseLanguage", options:"languages", required:true, dependsOn:"guestService:guide"},
      {kind:"choice", name:"diningNeed", label:"diningNeed", options:["diningLunch","diningDinner","diningPrivate"], dependsOn:"guestService:dining"},
      {kind:"choice", name:"hospitalityNeed", label:"hospitalityNeed", options:["hospitalityArrival","hospitalityProgram","hospitalityOccasion"], dependsOn:"guestService:hospitality"}
    ]},
    "custom-experience": {items:[
      {kind:"choice", name:"customArea", label:"customArea", options:["customHistoric","customSea","customDesert","customTaif","customMix"]},
      {kind:"choice", name:"privacyLevel", label:"privacyLevel", options:["privacyRegular","privacyVery"]},
      {kind:"textarea", name:"customExperienceDetails", label:"customDetails"}
    ]}
  };

  function currentLanguage() {
    var lang = document.documentElement.lang || "en";
    return FORM_TEXT[lang] ? lang : "en";
  }

  function addDynamicStyles() {
    if (document.getElementById("aventura-dynamic-request-styles")) return;
    var style = document.createElement("style");
    style.id = "aventura-dynamic-request-styles";
    style.textContent = "input[id^=privateTour-]{min-width:0;max-width:100%}#bayadahSwitch[hidden]{display:none!important}#bayadahSwitch{grid-column:1/-1;white-space:normal;max-width:100%}#seaJourneyPicker{grid-column:1/-1;min-width:0}.golden-schedule:not([hidden]){grid-column:1/-1;white-space:pre-line;background:#fcf8ef;color:#172940;border:1px solid #dbc89e;border-radius:16px;padding:1rem;line-height:1.9;font-variant-numeric:tabular-nums}.golden-schedule::first-line{font-weight:700;color:#795a26;font-size:1.08rem}.dynamic-request-panel{grid-column:1/-1;margin-top:.35rem;padding:1.25rem;border:1px solid rgba(22,38,54,.14);border-radius:18px;background:rgba(255,255,255,.72);animation:aventuraPanelIn .28s ease both}.dynamic-request-panel .dynamic-note{margin:0;padding:.8rem 1rem;border-radius:12px;background:rgba(201,168,106,.13)}.dynamic-request-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.dynamic-request-grid .full{grid-column:1/-1}.dynamic-choice{min-width:0;margin:0;padding:0;border:0}.dynamic-choice legend,.dynamic-addons legend{margin:0 0 .7rem;font-weight:700}.dynamic-choice-grid,.dynamic-addons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}.dynamic-choice-grid label,.dynamic-addons label{display:flex;align-items:flex-start;gap:.65rem;padding:.8rem;border:1px solid rgba(22,38,54,.12);border-radius:12px;background:#fff;cursor:pointer}.dynamic-choice-grid input,.dynamic-addons input{margin-top:.18rem}.dynamic-addons{min-width:0;margin:0;padding:0;border:0}@keyframes aventuraPanelIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@media(max-width:720px){.dynamic-request-grid,.dynamic-choice-grid,.dynamic-addons{grid-template-columns:1fr}}";
    document.head.appendChild(style);
  }

  function escapeHtml(value) {
    return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function textFor(key, text) {
    if (text.questions && text.questions[key]) return text.questions[key];
    if (text.addons && text.addons[key]) return text.addons[key];
    return text[key] || key;
  }

  function dependencyAttributes(item) {
    return item.dependsOn ? ' data-depends-on="' + escapeHtml(item.dependsOn) + '" hidden' : "";
  }

  function disabledAttribute(item) {
    return item.dependsOn ? " disabled" : "";
  }

  function optionEntries(item, text) {
    if (item.options === "languages") {
      return text.languages.map(function (label) { return [label, label]; });
    }
    return (item.options || []).map(function (key) { return [key, textFor(key, text)]; });
  }

  function selectMarkup(item, text) {
    var id = "request-" + item.name;
    var label = textFor(item.label, text);
    var html = '<div class="field full" data-request-summary-label="' + escapeHtml(label) + '"' + dependencyAttributes(item) + '><label for="' + id + '">' + escapeHtml(label) + (item.required ? " *" : "") + '</label><select id="' + id + '" name="' + item.name + '" data-request-summary' + (item.required ? " required" : "") + disabledAttribute(item) + '><option value="" selected disabled>' + escapeHtml(textFor(item.placeholder, text)) + "</option>";
    optionEntries(item, text).forEach(function (option) {
      html += '<option value="' + escapeHtml(option[0]) + '">' + escapeHtml(option[1]) + "</option>";
    });
    return html + "</select></div>";
  }

  function choiceMarkup(item, text) {
    var label = textFor(item.label, text);
    var html = '<fieldset class="dynamic-choice full" data-request-summary-label="' + escapeHtml(label) + '"' + dependencyAttributes(item) + "><legend>" + escapeHtml(label) + (item.required ? " *" : "") + '</legend><div class="dynamic-choice-grid">';
    optionEntries(item, text).forEach(function (option, index) {
      var id = "request-" + item.name + "-" + index;
      html += '<label for="' + id + '"><input id="' + id + '" type="radio" name="' + item.name + '" value="' + escapeHtml(option[0]) + '" data-request-summary' + (item.required ? " required" : "") + disabledAttribute(item) + "><span>" + escapeHtml(option[1]) + "</span></label>";
    });
    return html + "</div></fieldset>";
  }

  function inputMarkup(item, text) {
    var id = "request-" + item.name;
    var label = textFor(item.label, text);
    return '<div class="field full" data-request-summary-label="' + escapeHtml(label) + '"' + dependencyAttributes(item) + '><label for="' + id + '">' + escapeHtml(label) + (item.required ? " *" : "") + '</label><input id="' + id + '" name="' + item.name + '" type="' + (item.inputType || "text") + '" data-request-summary' + (item.required ? " required" : "") + disabledAttribute(item) + "></div>";
  }

  function textareaMarkup(item, text) {
    var id = "request-" + item.name;
    var label = textFor(item.label, text);
    return '<div class="field full" data-request-summary-label="' + escapeHtml(label) + '"' + dependencyAttributes(item) + '><label for="' + id + '">' + escapeHtml(label) + (item.required ? " *" : "") + '</label><textarea id="' + id + '" name="' + item.name + '" data-request-summary' + (item.required ? " required" : "") + disabledAttribute(item) + "></textarea></div>";
  }

  function addonsMarkup(item, text) {
    var addonLabel = item.label ? textFor(item.label, text) : text.optional;
    var html = '<fieldset class="dynamic-addons full" data-request-summary-label="' + escapeHtml(addonLabel) + '"><legend>' + escapeHtml(addonLabel) + '</legend><div class="dynamic-choice-grid">';
    item.options.forEach(function (addon, index) {
      var id = "request-addon-" + addon + "-" + index;
      html += '<label for="' + id + '"><input id="' + id + '" type="checkbox" name="addons[]" value="' + addon + '" data-request-summary><span>' + escapeHtml(textFor(addon, text)) + "</span></label>";
    });
    return html + "</div></fieldset>";
  }

  function itemMarkup(item, text) {
    if (item.kind === "note") return '<div class="dynamic-note full"><strong>' + escapeHtml(textFor(item.label, text)) + ":</strong> " + escapeHtml(textFor(item.text, text)) + "</div>";
    if (item.kind === "select") return selectMarkup(item, text);
    if (item.kind === "choice") return choiceMarkup(item, text);
    if (item.kind === "input") return inputMarkup(item, text);
    if (item.kind === "textarea") return textareaMarkup(item, text);
    if (item.kind === "addons") return addonsMarkup(item, text);
    return "";
  }

  var REQUEST_TYPE_BY_ITEM = {
    "historic-walk": "historic-jeddah",
    "historic-group": "historic-jeddah",
    "historic-transport": "historic-jeddah",
    "historic-vip": "historic-jeddah",
    "historic-dinner": "historic-jeddah",
    sea: "sea",
    "golden-hour": "sea",
    "bayadah-day": "sea",
    "bayadah-grand": "sea",
    desert: "desert",
    taif: "taif",
    "jeddah-day": "jeddah-day",
    "sea-to-balad": "jeddah-day",
    "private-event": "private-event",
    "executive-meeting": "private-event",
    "networking-dinner": "private-event",
    recognition: "private-event",
    "experience-day": "private-event",
    "team-program": "private-event",
    "vip-delegation": "vip-hosting",
    "international-guests": "vip-hosting",
    "executive-arrival": "vip-hosting",
    "executive-offsite": "corporate",
    "incentive-day": "corporate",
    "team-building": "corporate",
    "corporate-experience-day": "corporate",
    "leadership-half-day": "corporate",
    "team-discovery": "corporate",
    planning: "guest-services",
    "meet-assist": "guest-services",
    transport: "guest-services",
    guide: "guest-services",
    hospitality: "guest-services",
    destination: "guest-services",
    thobe: "guest-services",
    abaya: "guest-services",
    flower: "guest-services",
    "airport-welcome": "guest-services",
    "executive-transport": "guest-services",
    "meeting-setup": "guest-services",
    concierge: "guest-services"
  };

  var ADDON_BY_ITEM = {
    planning: "concierge",
    "meet-assist": "airport",
    transport: "transport",
    guide: "guide",
    hospitality: "hospitality",
    destination: "concierge",
    thobe: "tailor",
    abaya: "abaya",
    flower: "flowers",
    "airport-welcome": "airport",
    "executive-transport": "transport",
    concierge: "concierge"
  };

  var SEA_JOURNEY_BY_ITEM = {
    "golden-hour": "seaSunset",
    "bayadah-day": "seaBayadah",
    "bayadah-grand": "seaBayadah"
  };

  // Product rules belong to the selected experience, not just its broad category.
  var EXPERIENCE_RULES = {
    "golden-hour": {type:"sea", title:"experiences.goldenTitle", hours:1, guests:6, departure:"sunset"},
    "bayadah-day": {type:"sea", title:"experiences.bayadahTitle", hours:8, guests:8},
    "bayadah-grand": {type:"sea", title:"experiences.grandTitle", hours:8, guests:23},
    "historic-transport": {type:"historic-jeddah", title:"experiences.heritageStandardTitle", transport:"standard"},
    "historic-vip": {type:"historic-jeddah", title:"experiences.heritageVipTitle", transport:"vip"}
  };
  var EXPERIENCE_TEXT = {
    ar: {experience:"التجربة المختارة", duration:"مدة الرحلة", hour:"ساعة واحدة", eightHours:"8 ساعات", departure:"موعد الانطلاق", sunset:"تبدأ الرحلة قبل الغروب بساعة، ويُبلّغ الضيف بموعد الانطلاق الدقيق عند تأكيد الحجز.", desert:"يُنسق موعد الانطلاق حسب وقت الغروب في تاريخ الرحلة وزمن الوصول إلى الموقع.", transport:"النقل المشمول", standard:"نقل خاص بسيارة عادية", vip:"نقل خاص بسيارة VIP"},
    en: {experience:"Selected experience", duration:"Journey duration", hour:"One hour", eightHours:"8 hours", departure:"Departure time", sunset:"The journey starts one hour before sunset. The exact departure time is shared when the booking is confirmed.", desert:"Departure is coordinated around sunset on the journey date and travel time to the location.", transport:"Included transport", standard:"Private standard vehicle", vip:"Private VIP vehicle"},
    es: {experience:"Experiencia seleccionada", duration:"Duración del recorrido", hour:"Una hora", eightHours:"8 horas", departure:"Hora de salida", sunset:"El paseo comienza una hora antes de la puesta de sol. La hora exacta se comunica al confirmar la reserva.", desert:"La salida se coordina según la puesta de sol en la fecha del recorrido y el tiempo de traslado al lugar.", transport:"Transporte incluido", standard:"Vehículo privado estándar", vip:"Vehículo privado VIP"}
  };
  // NOAA solar equations, apparent sunset at sea level (zenith 90.833 degrees).
  // Iterate at the event itself. The input is a Jeddah calendar day, never device time.
  function jeddahSunset(day) {
    var midnight = Date.parse(day + "T00:00:00Z");
    if (!Number.isFinite(midnight)) return null;
    var rad = Math.PI / 180, latitude = 21.4858 * rad, longitude = 39.1925;
    var minutes = 900;
    for (var i = 0; i < 3; i++) {
      var t = (midnight / 86400000 + minutes / 1440 - 10957.5) / 36525;
      var l = ((280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360) * rad;
      var m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * rad;
      var e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
      var omega = (125.04 - 1934.136 * t) * rad;
      var tilt = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(omega)) * rad;
      var center = (1.914602 - 0.004817 * t) * Math.sin(m) +
        (0.019993 - 0.000101 * t) * Math.sin(2*m) + 0.000289 * Math.sin(3*m);
      var apparent = l + (center - 0.00569 - 0.00478 * Math.sin(omega)) * rad;
      var decl = Math.asin(Math.sin(tilt) * Math.sin(apparent));
      var y = Math.pow(Math.tan(tilt / 2), 2);
      var eq = 4 / rad * (y*Math.sin(2*l) - 2*e*Math.sin(m) +
        4*e*y*Math.sin(m)*Math.cos(2*l) - 0.5*y*y*Math.sin(4*l) - 1.25*e*e*Math.sin(2*m));
      var angle = Math.acos((Math.cos(90.833*rad) - Math.sin(latitude)*Math.sin(decl)) /
        (Math.cos(latitude)*Math.cos(decl))) / rad;
      minutes = 720 - 4 * (longitude - angle) - eq;
    }
    return Math.round(minutes) + 180; // Saudi Arabia UTC+03:00
  }

  function goldenTiming(form) {
    var lang = currentLanguage();
    var copy = {
      ar:["الساعة الذهبية · شرم أبحر","اختر التاريخ لعرض موعد الانطلاق قبل الغروب بساعة.","الغروب","بتوقيت جدة · من 1 إلى 6 ضيوف\nالموعد تقديري حتى تأكيد الحجز.","الساعة الذهبية (الغروب)"],
      en:["Golden Hour · Obhur Creek","Select a date to see departure one hour before sunset.","Sunset","Jeddah time · 1–6 guests\nEstimated time until booking confirmation.","Golden Hour (sunset)"],
      es:["Hora dorada · Sharm Obhur","Elige la fecha para ver la salida una hora antes del atardecer.","Puesta de sol","Hora de Yeda · 1–6 personas\nHorario estimado hasta confirmar la reserva.","Hora dorada (atardecer)"]
    }[lang];
    var day = form.elements.namedItem("date").value;
    var end = day ? jeddahSunset(day) : null;
    function clock(n) {
      return String(Math.floor(n / 60)).padStart(2,"0") + ":" + String(n % 60).padStart(2,"0");
    }
    var times = end === null ? "" : clock(end-60) + " · " + copy[2] + " " + clock(end);
    return {title:copy[0], prompt:copy[1], times:times, zone:copy[3], option:copy[4]};
  }

  var selectedSeaJourney = "";

  var bayadahVessel = "";
  var SEA_COPY = {
    ar: {
      hours:"مدة الجولة بالساعات (ساعة على الأقل)", minutes:"دقائق إضافية", back:"العودة المتوقعة", tomorrow:"في اليوم التالي", zone:"بتوقيت جدة",
      prompt:"اختر وقت الانطلاق المفضّل لمعرفة موعد العودة المتوقع.",
      pending:"موعد الانطلاق يخضع لتوفر القارب وتأكيد أفنتورا.",
      capacity:"الحد الأقصى للضيوف", suggest:"القارب يتّسع لـ 8 ضيوف. لمجموعتكم نقترح يخت بياضة الكبير حتى 23 ضيفًا.",
      limit:"الحد الأقصى لليخت 23 ضيفًا. للمجموعات الأكبر، يرجى التواصل معنا لترتيب أكثر من قارب.",
      upgrade:"اختيار يخت بياضة الكبير", standard:"العودة لقارب بياضة حتى 8 ضيوف"
    },
    en: {
      hours:"Tour hours (minimum 1)", minutes:"Extra minutes", back:"Estimated return", tomorrow:"next day", zone:"Jeddah time",
      prompt:"Choose a preferred departure to see your estimated return.",
      pending:"Departure is subject to vessel availability and confirmation by Aventura.",
      capacity:"Maximum guests", suggest:"The boat seats 8. We recommend the Grand Bayadah Yacht for your group of up to 23.",
      limit:"The yacht seats up to 23. Contact us to arrange multiple boats for a larger group.",
      upgrade:"Choose the Grand Bayadah Yacht", standard:"Switch to the boat for up to 8 guests"
    },
    es: {
      hours:"Horas del paseo (mínimo 1)", minutes:"Minutos adicionales", back:"Regreso previsto", tomorrow:"al día siguiente", zone:"hora de Yeda",
      prompt:"Elige la hora de salida preferida para ver la hora de regreso prevista.",
      pending:"La salida está sujeta a disponibilidad y confirmación de Aventura.",
      capacity:"Máximo de personas", suggest:"La embarcación admite 8 personas. Recomendamos el Gran Yate Bayadah para grupos de hasta 23.",
      limit:"El yate admite hasta 23 personas. Contáctanos para organizar varias embarcaciones para grupos más grandes.",
      upgrade:"Elegir el Gran Yate Bayadah", standard:"Cambiar a la embarcación de hasta 8 personas"
    }
  };

  function seaReturn(time, minutes, labels) {
    if (!time || !minutes) return "";
    var parts = time.split(":");
    var total = Number(parts[0]) * 60 + Number(parts[1]) + minutes;
    var days = Math.floor(total / 1440);
    var suffix = days === 1 ? labels.tomorrow : days > 1 ?
      new Intl.RelativeTimeFormat(currentLanguage()).format(days, "day") : "";
    return String(Math.floor(total / 60) % 24).padStart(2, "0") + ":" +
      String(total % 60).padStart(2, "0") + (suffix ? " (" + suffix + ")" : "") + " · " + labels.zone;
  }

  function privateDuration(form, active, labels) {
    var anchor = form.elements.namedItem("duration").closest(".field");
    var values = [];
    ["hours", "minutes"].forEach(function (unit, index) {
      var id = "privateTour-" + unit;
      var input = form.querySelector("#" + id);
      if (!active) {
        if (input) input.closest(".field").remove();
        return;
      }
      if (!input) {
        var wrapper = document.createElement("div");
        wrapper.className = "field";
        var label = document.createElement("label");
        label.htmlFor = id;
        input = document.createElement("input");
        input.type = "number";
        input.id = id;
        input.inputMode = "numeric";
        input.required = true;
        input.min = index ? "0" : "1";
        if (index) input.max = "59";
        input.value = input.min;
        wrapper.append(label, input);
        anchor.after(wrapper);
      }
      anchor = input.closest(".field");
      anchor.querySelector("label").textContent = labels[unit];
      values.push(input.validity.valid ? Number(input.value) : NaN);
    });
    return active ? values[0] * 60 + values[1] : 0;
  }

  function formatTourDuration(minutes) {
    function unit(value, name) {
      return new Intl.NumberFormat(currentLanguage(), {style:"unit", unit:name, unitDisplay:"long"}).format(value);
    }
    return unit(Math.floor(minutes / 60), "hour") + (minutes % 60 ? " " + unit(minutes % 60, "minute") : "");
  }

  function showVesselChoice(info, count, grand, labels, notes) {
    var button = document.getElementById("bayadahSwitch");
    if (!button) {
      button = document.createElement("button");
      button.id = "bayadahSwitch";
      button.type = "button";
      button.className = "btn btn-outline-dark full";
      info.after(button);
      button.addEventListener("click", function () {
        bayadahVessel = button.dataset.vessel;
        applyExperienceRules("sea", bayadahVessel);
        notifyRequestDetailsUpdated();
        info.focus();
      });
    }
    info.tabIndex = -1;
    var upgrade = !grand && count > 8 && count <= 23;
    if (count > 23) notes.push(labels.limit);
    else if (upgrade) notes.push(labels.suggest);
    button.hidden = !upgrade && !(grand && count >= 1 && count <= 8);
    button.dataset.vessel = grand ? "bayadah-day" : "bayadah-grand";
    button.textContent = grand ? labels.standard : labels.upgrade;
  }

  function activeExperienceId(type) {
    if (type === "sea" && bayadahVessel) return bayadahVessel;
    var query = new URLSearchParams(window.location.search);
    var item = query.get("request") || query.get("service") || "";
    if (EXPERIENCE_RULES[item] && EXPERIENCE_RULES[item].type === type) return item;
    if (type === "sea") {
      return {seaSunset:"golden-hour", seaBayadah:"bayadah-day"}[selectedSeaJourney] || "";
    }
    return "";
  }

  function applyExperienceRules(type, experienceId) {
    var form = document.querySelector("[data-contact-form]");
    if (!form) return;
    var rules = EXPERIENCE_RULES[experienceId] || {};
    var copy = EXPERIENCE_TEXT[currentLanguage()];
    function setSummary(name, label, value) {
      var field = form.elements.namedItem(name);
      if (!field) return;
      field.value = value || "";
      field.disabled = !value;
      field.setAttribute("data-request-label", label);
    }
    var dictionaries = window.AVENTURA_I18N || {};
    var dictionary = dictionaries[currentLanguage()] || {};
    var title = rules.title ? dictionary[rules.title] : "";
    setSummary("requestExperience", copy.experience, title);
    var privateTour = type === "sea" && selectedSeaJourney === "seaTour" && !experienceId;
    var labels = SEA_COPY[currentLanguage()];
    var minutes = privateDuration(form, privateTour, labels);
    setSummary("requestDuration", copy.duration, minutes ? formatTourDuration(minutes) : rules.hours ? (rules.hours === 1 ? copy.hour : copy.eightHours) : "");
    var golden = rules.departure ? goldenTiming(form) : null;
    var bayadah = experienceId === "bayadah-day" || experienceId === "bayadah-grand";
    var arrival = seaReturn(form.elements.namedItem("time").value, bayadah ? rules.hours * 60 : minutes, labels);
    setSummary("requestReturn", labels.back, arrival);
    var waiting = type === "sea" && !experienceId && !selectedSeaJourney;
    setSummary("requestDeparture", copy.departure, golden ? (golden.times ? golden.times + " (UTC+03:00)" : "") : (type === "desert" ? copy.desert : ""));
    setSummary("requestTransport", copy.transport, rules.transport ? copy[rules.transport] : "");
    var identity = form.elements.namedItem("requestExperienceId");
    var previousExperienceId = identity.value;
    identity.value = experienceId;
    identity.disabled = !experienceId;

    ["time", "duration"].forEach(function (name) {
      var field = form.elements.namedItem(name);
      var fixed = waiting || (name === "duration" ? Boolean(rules.hours || privateTour) : Boolean(rules.departure || type === "desert"));
      field.closest(".field").hidden = fixed;
      field.disabled = fixed;
      if (fixed) field.value = "";
    });
    var guests = form.elements.namedItem("guests");
    guests.max = String(rules.guests || 10000);
    guests.required = Boolean(rules.guests);
    form.elements.namedItem("date").required = Boolean(rules.hours);

    var info = form.querySelector("[data-experience-timing]");
    if (info) {
      var notes = [];
      if (rules.hours) notes.push(copy.duration + ": " + (rules.hours === 1 ? copy.hour : copy.eightHours));
      info.setAttribute("role", "status");
      info.classList.toggle("golden-schedule", Boolean(golden || bayadah || privateTour));
      if (bayadah) {
        notes.unshift(title);
        notes.push(labels.capacity + ": " + rules.guests, arrival ? labels.back + ": " + arrival : labels.prompt, labels.pending);
        showVesselChoice(info, guests.valueAsNumber, experienceId === "bayadah-grand", labels, notes);
      } else {
        var button = document.getElementById("bayadahSwitch");
        if (button) button.remove();
        info.removeAttribute("tabindex");
      }
      if (privateTour && minutes) {
        notes.push(arrival ? labels.back + ": " + arrival : labels.prompt, labels.pending);
      }
      if (golden) {
        notes.unshift(golden.title);
        notes.push(golden.times ? copy.departure + " " + golden.times : golden.prompt, golden.zone);
      }
      else if (type === "desert") notes.push(copy.desert);
      info.textContent = notes.join("\n");
      info.hidden = !notes.length;
    }
    // URL-prefilled notes must not retain a different experience after changing type.
    var message = form.elements.namedItem("message");
    var query = new URLSearchParams(window.location.search);
    var requestedItem = query.get("request") || query.get("service") || "";
    if (message && message.dataset.autofilled === "true") {
      if (title) message.value = (dictionary["contact.requestedItems"] || copy.experience) + ":\n- " + title;
      else if (previousExperienceId || (REQUEST_TYPE_BY_ITEM[requestedItem] && REQUEST_TYPE_BY_ITEM[requestedItem] !== type)) message.value = "";
    }
  }

  function isKnownRequestType(value) {
    return Boolean(value) && REQUEST_TYPES.en.some(function (item) { return item[0] === value; });
  }

  function requestTypeFromUrl() {
    var query = new URLSearchParams(window.location.search);
    var type = query.get("type") || "";
    var item = query.get("request") || query.get("service") || "";
    if (isKnownRequestType(type)) return type;
    if (REQUEST_TYPE_BY_ITEM[item]) return REQUEST_TYPE_BY_ITEM[item];
    if (type === "experience" || type === "other") return "custom-experience";
    if (type === "event") return "private-event";
    if (type === "corporate") return "corporate";
    if (type === "service") return "guest-services";
    if (type === "vip") return "vip-hosting";
    return "";
  }

  function requestedAddonFromUrl() {
    var query = new URLSearchParams(window.location.search);
    var item = query.get("request") || query.get("service") || "";
    return ADDON_BY_ITEM[item] || "";
  }

  function requestedSeaJourneyFromUrl() {
    var query = new URLSearchParams(window.location.search);
    var item = query.get("request") || query.get("service") || "";
    return SEA_JOURNEY_BY_ITEM[item] || "";
  }

  function updateConditionalFields(panel) {
    panel.querySelectorAll("[data-depends-on]").forEach(function (container) {
      var dependency = container.getAttribute("data-depends-on");
      var parts = dependency.split(":");
      var selected = panel.querySelector('[name="' + parts[0] + '"]:checked') || panel.querySelector('[name="' + parts[0] + '"]');
      var shouldShow = Boolean(selected && selected.value === parts[1]);
      container.hidden = !shouldShow;
      container.querySelectorAll("input, select, textarea").forEach(function (control) {
        control.disabled = !shouldShow;
      });
    });
  }

  function notifyRequestDetailsUpdated() {
    var form = document.querySelector("[data-contact-form]");
    if (form) form.dispatchEvent(new CustomEvent("aventura:request-details-updated"));
  }

  function saudiDateToday() {
    var now = new Date();
    try {
      var dateParts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Riyadh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(now);
      var values = {};
      dateParts.forEach(function (part) {
        if (part.type !== "literal") values[part.type] = part.value;
      });
      return values.year + "-" + values.month + "-" + values.day;
    } catch (error) {
      return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];
    }
  }

  function setMinimumDate(panel) {
    var minimumDate = saudiDateToday();
    panel.querySelectorAll('input[type="date"], input[type="datetime-local"]').forEach(function (field) {
      field.setAttribute("min", field.type === "datetime-local" ? minimumDate + "T00:00" : minimumDate);
    });
  }

  function renderDynamicRequestFields() {
    var select = document.getElementById("type");
    var secondGrid = document.querySelector('[data-request-step="2"] [data-request-step-grid]');
    if (!select || !secondGrid) return;

    var picker = document.getElementById("seaJourneyPicker");
    var showPicker = select.value === "sea" && !requestedSeaJourneyFromUrl();
    if (!showPicker && picker) picker.remove();
    if (showPicker && (!picker || picker.lang !== currentLanguage())) {
      if (picker) picker.remove();
      picker = document.createElement("div");
      picker.id = "seaJourneyPicker";
      picker.lang = currentLanguage();
      picker.className = "full dynamic-request-grid";
      picker.innerHTML = itemMarkup(REQUEST_CONFIG.sea.items.find(function (item) {
        return item.name === "seaJourney";
      }), FORM_TEXT[currentLanguage()]);
      var sunsetChoice = picker.querySelector('[value="seaSunset"]');
      sunsetChoice.nextElementSibling.textContent = goldenTiming(select.form).option;
      Array.from(picker.querySelectorAll("input")).forEach(function (radio) {
        radio.checked = radio.value === selectedSeaJourney;
      });
      picker.addEventListener("change", function (event) {
        bayadahVessel = "";
        selectedSeaJourney = event.target.value;
        renderDynamicRequestFields();
      });
      select.closest(".field").after(picker);
    }
    var existing = document.getElementById("dynamicRequestPanel");
    var saved = [];
    if (existing && existing.getAttribute("data-request-type") === select.value) {
      existing.querySelectorAll("input, select, textarea").forEach(function (field) {
        saved.push({name:field.name, value:field.value, checked:field.checked, index:field.selectedIndex});
      });
    }
    if (existing) existing.remove();

    var config = REQUEST_CONFIG[select.value];
    var experienceId = activeExperienceId(select.value);
    var rules = EXPERIENCE_RULES[experienceId] || {};
    applyExperienceRules(select.value, experienceId);
    if (!config) {
      notifyRequestDetailsUpdated();
      return;
    }

    var text = FORM_TEXT[currentLanguage()];
    var panel = document.createElement("section");
    panel.id = "dynamicRequestPanel";
    panel.setAttribute("data-request-type", select.value);
    panel.className = "dynamic-request-panel";
    panel.setAttribute("aria-live", "polite");
    var items = config.items.filter(function (item) {
      if (rules.type === "sea" && item.name === "seaMood") return false;
      if (item.name === "seaJourney") return false;
      return true;
    }).map(function (item) {
      if (item.kind !== "addons") return item;
      return Object.assign({}, item, {options:item.options.filter(function (addon) {
        return !(rules.type === "sea" && addon === "resort") && !(rules.transport && addon === "transport");
      })});
    });
    panel.innerHTML = '<div class="dynamic-request-grid">' + items.map(function (item) { return itemMarkup(item, text); }).join("") + "</div>";
    if (rules.transport) {
      var transportCopy = EXPERIENCE_TEXT[currentLanguage()];
      var transportNote = document.createElement("p");
      transportNote.className = "dynamic-note full";
      transportNote.textContent = transportCopy.transport + ": " + transportCopy[rules.transport];
      panel.querySelector(".dynamic-request-grid").prepend(transportNote);
    }

    var requestedAddon = requestedAddonFromUrl();
    var requestedService = panel.querySelector('[name="guestService"]');
    if (requestedAddon && requestedService && Array.from(requestedService.options).some(function (option) { return option.value === requestedAddon; })) {
      requestedService.value = requestedAddon;
    }

    saved.forEach(function (state) {
      panel.querySelectorAll("input, select, textarea").forEach(function (field) {
        if (field.name !== state.name) return;
        if (field.type === "radio" || field.type === "checkbox") {
          if (field.value === state.value) field.checked = state.checked;
        } else if (field.name === "guideLanguage") field.selectedIndex = state.index;
        else field.value = state.value;
      });
    });
    var detailGroup = secondGrid.querySelector("[data-request-details]");
    var message = document.getElementById("message");
    var messageWrapper = message && message.closest(".field");
    var anchor = detailGroup || messageWrapper || secondGrid.querySelector(".request-step-actions");
    if (anchor) secondGrid.insertBefore(panel, anchor);
    else secondGrid.appendChild(panel);

    setMinimumDate(panel);
    updateConditionalFields(panel);
    panel.addEventListener("change", function (event) {
      updateConditionalFields(panel);
      notifyRequestDetailsUpdated();
    });
    notifyRequestDetailsUpdated();
  }

  function updateRequestTypeOptions(language) {
    var select=document.getElementById("type");
    if(!select||!document.body||document.body.getAttribute("data-page")!=="contact")return;
    var currentValue=select.value;
    var requestedValue=requestTypeFromUrl();
    var selectedValue=isKnownRequestType(currentValue)?currentValue:requestedValue;
    var options=REQUEST_TYPES[language]||REQUEST_TYPES.en;
    select.innerHTML="";
    options.forEach(function(item,index){var option=document.createElement("option");option.value=item[0];option.textContent=item[1];if(index===0)option.disabled=true;select.appendChild(option);});
    select.value=options.some(function(item){return item[0]===selectedValue;})?selectedValue:"";
    renderDynamicRequestFields();
  }

  function initializeRequestTypes() {
    addDynamicStyles();
    var date = document.querySelector("[data-contact-form] #date");
    if (date) {
      function refreshDeparture() {
        if (select.value === "sea" && activeExperienceId("sea") === "golden-hour") {
          applyExperienceRules("sea", "golden-hour");
        }
      }
      date.addEventListener("input", refreshDeparture);
      date.addEventListener("change", refreshDeparture);
    }
    updateRequestTypeOptions(currentLanguage());
    var select=document.getElementById("type");
    if (select && select.form) {
      function refreshSeaSchedule(event) {
        if (select.value !== "sea" || (!["time", "guests"].includes(event.target.name) && !event.target.id.startsWith("privateTour-"))) return;
        var id = activeExperienceId("sea");
        if (selectedSeaJourney === "seaTour" || id === "bayadah-day" || id === "bayadah-grand") applyExperienceRules("sea", id);
      }
      select.form.addEventListener("input", refreshSeaSchedule);
      select.form.addEventListener("change", refreshSeaSchedule);
    }
    if(select)select.addEventListener("change",function(){bayadahVessel="";selectedSeaJourney="";renderDynamicRequestFields();if(window.AVENTURA_TRACK)window.AVENTURA_TRACK("request_type_select",{requestType:select.value});});
    document.addEventListener("aventura:language",function(event){updateRequestTypeOptions((event.detail&&event.detail.language)||currentLanguage());});
    document.addEventListener("aventura:contact-wizard-ready",function(){updateRequestTypeOptions(currentLanguage());});
  }

  applyLaunchTheme();
  var SAFE_DETAIL_KEYS=["page","language","target","requestType","requestId","productId","quantity","source"];
  function cleanDetails(details){var clean={};details=details||{};SAFE_DETAIL_KEYS.forEach(function(key){if(details[key]!==undefined&&details[key]!==null&&details[key]!=="")clean[key]=String(details[key]).slice(0,120);});return clean;}
  function track(name,details){var event=Object.assign({event:"aventura_"+name,page:document.body?document.body.getAttribute("data-page")||"unknown":"unknown",language:document.documentElement.lang||"en"},cleanDetails(details));window.dataLayer=window.dataLayer||[];window.dataLayer.push(event);document.dispatchEvent(new CustomEvent("aventura:analytics",{detail:event}));}
  window.AVENTURA_TRACK=track;
  document.addEventListener("click",function(event){var control=event.target.closest("a, button");if(!control)return;var href=control.getAttribute("href")||"";if(href.indexOf("wa.me/")!==-1)track("whatsapp_open",{source:control.className||"link"});else if(control.matches("[data-experience-request]"))track("quote_start",{source:"experience",target:href});else if(control.matches("[data-quote-item]"))track("boutique_selection",{productId:control.getAttribute("data-quote-item")});else if(control.matches("[data-nav], [data-nav-alias]"))track("navigation",{target:href});else if(control.matches("[data-boutique-filter]"))track("boutique_filter",{target:control.getAttribute("data-boutique-filter")});else if(control.matches("[data-boutique-type]"))track("boutique_filter",{target:control.getAttribute("data-boutique-type")});});
  document.addEventListener("aventura:language",function(event){track("language_change",{language:event.detail&&event.detail.language});});
  function pageView(){initializeRequestTypes();track("page_view",{page:document.body?document.body.getAttribute("data-page"):"unknown",language:document.documentElement.lang});}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",pageView,{once:true});else pageView();
}());
