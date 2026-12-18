(function () {
  "use strict";

  var dictionaries = window.AVENTURA_I18N || (window.AVENTURA_I18N = {});
  var copy = {
    en: {
      "home.metaTitle": "AVENTURA | Private Experiences, Events & Guest Hospitality in Saudi Arabia",
      "home.metaDescription": "Private experiences, corporate events and guest hospitality designed across Jeddah and western Saudi Arabia.",
      "home.heroEyebrow": "Jeddah · Saudi Arabia",
      "home.heroTitle": "From Al-Balad to the Red Sea",
      "home.heroDescription": "Walk through historic Jeddah, sail at sunset or plan a private evening for your guests.",
      "home.heroPrimary": "Explore experiences",
      "home.heroSecondary": "Request a proposal",
      "home.proof1Title": "Four distinct worlds",
      "home.proof1Text": "Historic Jeddah, the Red Sea, the desert and Taif",
      "home.proof2Title": "Private by design",
      "home.proof2Text": "Programs shaped around your guests, privacy and pace",
      "home.proof3Title": "One operating team",
      "home.proof3Text": "Planning, hospitality, transport and execution together",
      "home.introEyebrow": "The Aventura approach",
      "home.introTitle": "What brings you to Jeddah?",
      "home.introDescription": "Tell us your dates, group size and interests. We’ll suggest a route and transport options before you decide.",
      "home.expEyebrow": "Aventura experiences",
      "home.expTitle": "Choose where to start",
      "home.expDescription": "Choose one setting or combine several into a private program designed around your time and guests.",
      "home.historicCode": "01 · Historic Jeddah",
      "home.collectionTitle": "Fragrance concepts, inspired by each experience.",
      "home.collectionDescription": "The boutique currently introduces Aventura’s fragrance concepts. Physical collections appear only after development and approval; Guest Services remain separate.",
      "home.altBoutique": "Aventura fragrance concepts"
    },
    ar: {
      "home.metaTitle": "أفنتورا | تجارب خاصة وفعاليات وضيافة ضيوف في السعودية",
      "home.metaDescription": "تجارب خاصة وفعاليات شركات وضيافة ضيوف تُصمم في جدة وغرب المملكة العربية السعودية.",
      "home.heroEyebrow": "جدة · المملكة العربية السعودية",
      "home.heroTitle": "من رواشين البلد إلى البحر الأحمر",
      "home.heroDescription": "اختر جولة في جدة التاريخية، أو رحلة بحرية عند الغروب، أو أمسية خاصة لضيوفك.",
      "home.heroPrimary": "استكشف التجارب",
      "home.heroSecondary": "اطلب عرضًا مخصصًا",
      "home.proof1Title": "أربعة عوالم مختلفة",
      "home.proof1Text": "جدة التاريخية والبحر الأحمر والصحراء والطائف",
      "home.proof2Title": "خصوصية من أساس التصميم",
      "home.proof2Text": "برنامج يتشكل حول ضيوفك وخصوصيتهم وإيقاعهم",
      "home.proof3Title": "فريق تشغيل واحد",
      "home.proof3Text": "التخطيط والضيافة والنقل والتنفيذ تحت إدارة واحدة",
      "home.introEyebrow": "أسلوب أفنتورا",
      "home.introTitle": "ما الذي يأتي بك إلى جدة؟",
      "home.introDescription": "شاركنا الموعد وعدد الضيوف واهتماماتهم، لنقترح عليك مسار اليوم وخيارات التنقل قبل أن تقرر.",
      "home.expEyebrow": "تجارب أفنتورا",
      "home.expTitle": "اختر بداية يومك",
      "home.expDescription": "اختر عالماً واحداً أو اجمع أكثر من تجربة في برنامج خاص مصمم وفق وقتك وضيوفك.",
      "home.historicCode": "01 · جدة التاريخية",
      "home.collectionTitle": "تصورات عطرية مستوحاة من كل تجربة.",
      "home.collectionDescription": "يعرض البوتيك حاليًا التصورات العطرية لأفنتورا. تظهر المجموعات المادية فقط بعد اكتمال التطوير والاعتماد، وتبقى خدمات الضيوف في مسار مستقل.",
      "home.altBoutique": "تصورات أفنتورا العطرية"
    },
    es: {
      "home.metaTitle": "AVENTURA | Experiencias privadas, eventos y hospitalidad en Arabia Saudí",
      "home.metaDescription": "Experiencias privadas, eventos corporativos y hospitalidad diseñados en Yeda y el oeste de Arabia Saudí.",
      "home.heroEyebrow": "Yeda · Arabia Saudí",
      "home.heroTitle": "De Al-Balad al mar Rojo",
      "home.heroDescription": "Recorre la Yeda histórica, navega al atardecer u organiza una velada privada para tus invitados.",
      "home.heroPrimary": "Explorar experiencias",
      "home.heroSecondary": "Pide una propuesta",
      "home.proof1Title": "Cuatro mundos distintos",
      "home.proof1Text": "Yeda Histórica, el Mar Rojo, el desierto y Taif",
      "home.proof2Title": "Privacidad desde el diseño",
      "home.proof2Text": "Programas adaptados a los invitados, la privacidad y el ritmo",
      "home.proof3Title": "Un solo equipo operativo",
      "home.proof3Text": "Planificación, hospitalidad, transporte y ejecución coordinados",
      "home.introEyebrow": "El enfoque Aventura",
      "home.introTitle": "¿Qué te trae a Yeda?",
      "home.introDescription": "Cuéntanos las fechas, cuántos sois y qué os interesa. Te propondremos un itinerario y opciones de transporte antes de que decidas.",
      "home.expEyebrow": "Experiencias Aventura",
      "home.expTitle": "Elige dónde empezar",
      "home.expDescription": "Elige un escenario o combina varios en un programa privado diseñado según tu tiempo y tus invitados.",
      "home.historicCode": "01 · Yeda Histórica",
      "home.collectionTitle": "Conceptos de fragancia inspirados en cada experiencia.",
      "home.collectionDescription": "La boutique presenta actualmente los conceptos de fragancia de Aventura. Las colecciones físicas aparecerán solo después del desarrollo y la aprobación; los Servicios para huéspedes permanecen separados.",
      "home.altBoutique": "Conceptos de fragancia de Aventura"
    }
  };

  Object.keys(copy).forEach(function (language) {
    dictionaries[language] = Object.assign({}, dictionaries[language] || {}, copy[language]);
  });
}());
