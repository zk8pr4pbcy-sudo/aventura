import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const output = path.join(root, '_site');
const excludedTopLevel = new Set([
  '.git',
  '.github',
  '_site',
  'docs',
  'tests',
  'scripts',
  'node_modules',
  'README.md'
]);

const contactEmail = ['contact', '@', 'aventuraksa', '.com'].join('');
const whatsappNumber = ['966', '555', '884', '854'].join('');
const displayedWhatsappNumber = ['+966', ' 55', ' 588', ' 4854'].join('');
const ajaxEndpoint = `https://formsubmit.co/ajax/${contactEmail}`;
const directEndpoint = `https://formsubmit.co/${contactEmail}`;
const shift = 7;

function shiftedCodes(value) {
  return Array.from(value).map((character) => character.charCodeAt(0) + shift).join(', ');
}

function replaceRequired(source, from, to, label) {
  if (!source.includes(from)) {
    if (source.includes(to)) return source;
    throw new Error(`Public build transform could not find expected source or hardened target: ${label}`);
  }
  return source.replace(from, to);
}

function replaceAllRequired(source, from, to, label) {
  if (!source.includes(from)) {
    if (source.includes(to)) return source;
    throw new Error(`Public build transform could not find expected source or hardened target: ${label}`);
  }
  return source.split(from).join(to);
}

function transformFile(relativePath, transform) {
  const filePath = path.join(output, relativePath);
  const source = fs.readFileSync(filePath, 'utf8');
  const transformed = transform(source);
  fs.writeFileSync(filePath, transformed, 'utf8');
}

function copyPublicFiles() {
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output, { recursive: true });

  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (excludedTopLevel.has(entry.name)) continue;
    const sourcePath = path.join(root, entry.name);
    const destinationPath = path.join(output, entry.name);
    fs.cpSync(sourcePath, destinationPath, { recursive: true });
  }
}

function hardenSharedApp() {
  transformFile('assets/js/app.js', (source) => {
    const declarations = `  var WHATSAPP_NUMBER = "${whatsappNumber}";\n  var REQUEST_EMAIL = "${contactEmail}";`;
    const hardenedDeclarations = [
      '  function decodeContactValue(values) {',
      `    return values.map(function (value) { return String.fromCharCode(value - ${shift}); }).join("");`,
      '  }',
      `  var WHATSAPP_NUMBER = decodeContactValue([${shiftedCodes(whatsappNumber)}]);`
    ].join('\n');
    source = replaceRequired(source, declarations, hardenedDeclarations, 'app contact declarations');

    const footerEmailLine = `      '        <li><a href="mailto:' + REQUEST_EMAIL + '">' + REQUEST_EMAIL + '</a></li>',`;
    const footerContactLine = `      '        <li><a href="contact.html" data-i18n="nav.contact">Contact</a></li>',`;
    source = replaceRequired(source, footerEmailLine, footerContactLine, 'footer email link');

    const footerWhatsappLine = `      '        <li><a href="https://wa.me/' + WHATSAPP_NUMBER + '" target="_blank" rel="noopener">${displayedWhatsappNumber}</a></li>',`;
    const footerWhatsappGeneric = `      '        <li><a href="https://wa.me/' + WHATSAPP_NUMBER + '" target="_blank" rel="noopener" data-i18n="common.whatsapp">Chat on WhatsApp</a></li>',`;
    source = replaceRequired(source, footerWhatsappLine, footerWhatsappGeneric, 'footer WhatsApp display');

    const externalLinksMarker = '  function setupExternalLinks() {';
    const protectedContactSetup = [
      '  function setupProtectedContactLinks() {',
      '    document.querySelectorAll("[data-aventura-whatsapp-link]").forEach(function (link) {',
      '      link.href = "https://wa.me/" + WHATSAPP_NUMBER;',
      '      link.setAttribute("target", "_blank");',
      '      link.setAttribute("rel", "noopener");',
      '    });',
      '  }',
      '',
      externalLinksMarker
    ].join('\n');
    source = replaceRequired(source, externalLinksMarker, protectedContactSetup, 'protected contact link setup');
    source = replaceRequired(
      source,
      '    setupPartnerForm();\n    setupExternalLinks();',
      '    setupPartnerForm();\n    setupProtectedContactLinks();\n    setupExternalLinks();',
      'protected contact link initialization'
    );

    return source;
  });
}

function hardenContactTransport() {
  transformFile('assets/js/contact-submission.js', (source) => {
    const declarations = `  var FORM_SUBMIT_ENDPOINT = "${ajaxEndpoint}";\n  var WHATSAPP_NUMBER = "${whatsappNumber}";`;
    const hardenedDeclarations = [
      '  function decodeContactValue(values) {',
      `    return values.map(function (value) { return String.fromCharCode(value - ${shift}); }).join("");`,
      '  }',
      '',
      `  var FORM_SUBMIT_ENDPOINT = "https://formsubmit.co/ajax/" + decodeContactValue([${shiftedCodes(contactEmail)}]);`,
      `  var WHATSAPP_NUMBER = decodeContactValue([${shiftedCodes(whatsappNumber)}]);`
    ].join('\n');
    return replaceRequired(source, declarations, hardenedDeclarations, 'contact submission destinations');
  });
}

function hardenEventRequestTransport() {
  transformFile('assets/js/event-request.js', (source) => {
    const declaration = `  var FORM_SUBMIT_ENDPOINT = "${ajaxEndpoint}";`;
    const hardened = [
      '  function decodeContactValue(values) {',
      `    return values.map(function (value) { return String.fromCharCode(value - ${shift}); }).join("");`,
      '  }',
      '',
      `  var FORM_SUBMIT_ENDPOINT = "https://formsubmit.co/ajax/" + decodeContactValue([${shiftedCodes(contactEmail)}]);`
    ].join('\n');
    return replaceRequired(source, declaration, hardened, 'legacy event request endpoint');
  });

  transformFile('assets/js/jeddah-picks-request.js', (source) => {
    const declaration = `  var ENDPOINT = "${ajaxEndpoint}";`;
    const hardened = [
      '  function decodeContactValue(values) {',
      `    return values.map(function (value) { return String.fromCharCode(value - ${shift}); }).join("");`,
      '  }',
      '',
      `  var ENDPOINT = "https://formsubmit.co/ajax/" + decodeContactValue([${shiftedCodes(contactEmail)}]);`
    ].join('\n');
    return replaceRequired(source, declaration, hardened, 'Jeddah picks request endpoint');
  });

  transformFile('assets/js/fragrance-cards.js', (source) => {
    const declaration = `  var ENDPOINT = "${ajaxEndpoint}";`;
    const hardened = [
      '  function decodeContactValue(values) {',
      `    return values.map(function (value) { return String.fromCharCode(value - ${shift}); }).join("");`,
      '  }',
      '',
      `  var ENDPOINT = "https://formsubmit.co/ajax/" + decodeContactValue([${shiftedCodes(contactEmail)}]);`
    ].join('\n');
    return replaceRequired(source, declaration, hardened, 'fragrance interest endpoint');
  });
}

function hardenContactPage() {
  transformFile('contact.html', (source) => {
    if (process.env.AVENTURA_INTAKE === 'relay') {
      source = replaceRequired(source, 'name="aventura-intake" content="direct"', 'name="aventura-intake" content="relay"', 'intake routing');
    }
    source = replaceRequired(
      source,
      `action="${directEndpoint}"`,
      'action="contact.html"',
      'contact form direct destination'
    );
    source = replaceRequired(
      source,
      '<form class="form-card" data-contact-form',
      '<form id="request" class="form-card" data-contact-form',
      'contact form anchor'
    );

    const contactPanel = [
      `            <a class="contact-method" href="mailto:${contactEmail}">`,
      '              <span data-i18n="contact.email1Label">Bookings &amp; inquiries</span>',
      `              <strong>${contactEmail}</strong>`,
      '            </a>',
      `            <a class="contact-method" href="https://wa.me/${whatsappNumber}" target="_blank" rel="noopener">`,
      '              <span data-i18n="contact.phoneLabel">WhatsApp</span>',
      `              <strong dir="ltr">${displayedWhatsappNumber}</strong>`,
      '            </a>'
    ].join('\n');
    const hardenedPanel = [
      '            <a class="contact-method" href="#request">',
      '              <span data-i18n="contact.email1Label">Bookings &amp; inquiries</span>',
      '              <strong data-i18n="contact.formTitle">Request details</strong>',
      '            </a>',
      '            <a class="contact-method" href="#" data-aventura-whatsapp-link>',
      '              <span data-i18n="contact.phoneLabel">WhatsApp</span>',
      '              <strong data-i18n="common.whatsapp">Chat on WhatsApp</strong>',
      '            </a>'
    ].join('\n');
    source = replaceRequired(source, contactPanel, hardenedPanel, 'contact panel contact details');
    return source;
  });

  transformFile('event-request/index.html', (source) => {
    return replaceRequired(
      source,
      `action="${directEndpoint}"`,
      'action="event-request/"',
      'event request direct destination'
    );
  });
}

function hardenStructuredData() {
  transformFile('index.html', (source) => {
    const contactProperties = `    "telephone": "+${whatsappNumber}",\n    "email": "${contactEmail}",\n`;
    return replaceRequired(source, contactProperties, '', 'home structured contact data');
  });
}

function hardenPrivacyCopy() {
  transformFile('privacy.html', (source) => {
    const legacy = `Please enable JavaScript to view this policy, or email ${contactEmail} to request a copy.`;
    if (!source.includes(legacy)) return source;
    return replaceRequired(
      source,
      legacy,
      'Please enable JavaScript to view this policy, or use the contact page to request a copy.',
      'privacy noscript email'
    );
  });

  transformFile('terms.html', (source) => {
    const legacy = `Please enable JavaScript to view these terms, or email ${contactEmail} to request a copy.`;
    if (!source.includes(legacy)) return source;
    return replaceRequired(
      source,
      legacy,
      'Please enable JavaScript to view these terms, or use the contact page to request a copy.',
      'terms noscript email'
    );
  });

  transformFile('assets/js/translations.js', (source) => {
    source = replaceAllRequired(
      source,
      `"privacy.p8": "For privacy questions, email ${contactEmail}."`,
      '"privacy.p8": "For privacy questions, use the contact page."',
      'legacy English privacy contact copy'
    );
    source = replaceAllRequired(
      source,
      `"privacy.p8": "للاستفسارات المتعلقة بالخصوصية تواصل عبر ${contactEmail}."`,
      '"privacy.p8": "للاستفسارات المتعلقة بالخصوصية استخدم صفحة التواصل."',
      'legacy Arabic privacy contact copy'
    );
    source = replaceAllRequired(
      source,
      `"privacy.p8": "Para consultas de privacidad, escribe a ${contactEmail}."`,
      '"privacy.p8": "Para consultas de privacidad, utiliza la página de contacto."',
      'legacy Spanish privacy contact copy'
    );
    return source;
  });

  transformFile('assets/js/legal-content.js', (source) => {
    const replacements = [
      [`لأسئلة الخصوصية أو ممارسة الحقوق: ${contactEmail} — يرجى كتابة «الخصوصية» في عنوان الرسالة.`, 'لأسئلة الخصوصية أو ممارسة الحقوق: استخدم صفحة التواصل في الموقع واختر البريد الإلكتروني، واكتب «الخصوصية» في الرسالة.'],
      [`يمكن سحب موافقة النشر في أي وقت عبر ${contactEmail}.`, 'يمكن سحب موافقة النشر في أي وقت عبر صفحة التواصل في الموقع.'],
      [`أرسل طلبك إلى ${contactEmail} بعنوان «طلب خصوصية».`, 'أرسل طلبك عبر صفحة التواصل واختر البريد الإلكتروني، واكتب «طلب خصوصية» في الرسالة.'],
      [`للاستفسارات المتعلقة بالطلب أو الحجز: ${contactEmail}`, 'للاستفسارات المتعلقة بالطلب أو الحجز: استخدم صفحة التواصل في الموقع.'],
      [`For privacy questions or rights requests: ${contactEmail} — please use “Privacy” in the subject line.`, 'For privacy questions or rights requests, use the contact page, choose email, and write “Privacy” in your message.'],
      [`You may withdraw publication consent at any time through ${contactEmail}.`, 'You may withdraw publication consent at any time through the contact page.'],
      [`Email ${contactEmail} with the subject “Privacy request”.`, 'Use the contact page, choose email, and write “Privacy request” in your message.'],
      [`For questions about a request or booking: ${contactEmail}`, 'For questions about a request or booking, use the contact page.'],
      [`Para consultas de privacidad o ejercicio de derechos: ${contactEmail} — indica «Privacidad» en el asunto.`, 'Para consultas de privacidad o ejercicio de derechos, utiliza la página de contacto, elige correo electrónico y escribe «Privacidad» en el mensaje.'],
      [`Puedes retirar el consentimiento de publicación en cualquier momento escribiendo a ${contactEmail}.`, 'Puedes retirar el consentimiento de publicación en cualquier momento a través de la página de contacto.'],
      [`Escribe a ${contactEmail} con el asunto «Solicitud de privacidad».`, 'Utiliza la página de contacto, elige correo electrónico y escribe «Solicitud de privacidad» en el mensaje.'],
      [`Para consultas sobre una solicitud o reserva: ${contactEmail}`, 'Para consultas sobre una solicitud o reserva, utiliza la página de contacto.']
    ];

    for (const [from, to] of replacements) {
      // Privacy paragraphs intentionally deleted from the site must not be restored
      // or required by the build. Remaining email occurrences are still hardened.
      if (!source.includes(from)) continue;
      source = replaceAllRequired(source, from, to, `legal copy: ${from.slice(0, 42)}`);
    }
    return source;
  });
}

function walkFiles(directory, results = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walkFiles(fullPath, results);
    else results.push(fullPath);
  }
  return results;
}

function verifyPublicArtifact() {
  for (const internalPath of ['docs', 'tests', 'scripts', '.github', 'README.md']) {
    if (fs.existsSync(path.join(output, internalPath))) {
      throw new Error(`Internal project material leaked into public artifact: ${internalPath}`);
    }
  }

  const textExtensions = new Set(['.html', '.js', '.json', '.xml', '.txt', '.css', '.webmanifest', '.md']);
  const leaks = [];

  for (const filePath of walkFiles(output)) {
    const extension = path.extname(filePath).toLowerCase();
    if (!textExtensions.has(extension) && path.basename(filePath) !== 'CNAME') continue;
    const source = fs.readFileSync(filePath, 'utf8');
    const relative = path.relative(output, filePath);
    if (source.includes(contactEmail)) leaks.push(`${relative}: public email`);
    if (source.includes(whatsappNumber) || source.includes(displayedWhatsappNumber)) leaks.push(`${relative}: WhatsApp number`);
  }

  if (leaks.length) {
    throw new Error(`Public contact exposure check failed:\n${leaks.map((item) => `- ${item}`).join('\n')}`);
  }
}

// Render plain, translated text at build time for the default Arabic document.
// Keep rich markup, forms, legal copy and the runtime language switch intact.
function renderArabicFallbacks() {
  const context = {window: {}};
  for (const script of ['translations', 'home-phase1-i18n', 'home-brand-reset']) {
    vm.runInNewContext(fs.readFileSync(path.join(output, 'assets/js', script + '.js'), 'utf8'), context);
  }
  const dictionary = context.window.AVENTURA_I18N.ar;
  for (const file of fs.readdirSync(output).filter(name => name.endsWith('.html'))) {
    transformFile(file, html => {
      if (!/<html\b[^>]*lang="ar"/i.test(html)) return html;
      const rendered = html.replace(/<(h[1-4]|p|span|a|li|strong|summary)\b([^>]*\bdata-i18n="([^"]+)"[^>]*)>[^<]*<\/\1>/gi,
        (original, tag, attrs, key) => {
          const value = dictionary[key];
          if (typeof value !== 'string' || !value || /[<>]/.test(value) || /^(privacy|terms)\.(?!hero)/.test(key)) return original;
          return '<' + tag + attrs + '>' + value.replaceAll('&', '&amp;') + '</' + tag + '>';
        });
      if (!/<h1\b[^>]*>[^<]*[\u0600-\u06ff]/i.test(rendered)) {
        throw new Error('Missing Arabic heading in ' + file);
      }
      const updated = rendered
        .replace(/<link [^>]*href="assets\/css\/light-theme\.css[^"]*"[^>]*>/i,
          '<link rel="preload" as="font" href="assets/fonts/alexandria-variable.woff2" type="font/woff2" crossorigin>\n  $&')
        .replace(/light-theme\.css\?v=[\w-]+/g, 'light-theme.css?v=woff2-20261219');
      if (!file.startsWith('experience-')) return updated;
      const heading = updated.match(/<h1\b[^>]*>([^<]+)<\/h1>/i)[1];
      const crumbs = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type':'ListItem', position:1, name:dictionary['nav.experiences'], item:'https://aventuraksa.com/experiences.html'},
          {'@type':'ListItem', position:2, name:heading, item:'https://aventuraksa.com/' + file}
        ]
      };
      return updated.replace('</head>', () => '<script type="application/ld+json">' + JSON.stringify(crumbs).replaceAll('<','\\u003c') + '</script>\n</head>');
    });
  }
}

copyPublicFiles();
hardenSharedApp();
hardenContactTransport();
hardenEventRequestTransport();
hardenContactPage();
hardenStructuredData();
hardenPrivacyCopy();
renderArabicFallbacks();
for (const file of walkFiles(output)) {
  if (file.endsWith('.html')) transformFile(path.relative(output, file), source => source.replace(
    /assets\/(js\/(?:app|translations)\.js|css\/styles\.css)\?v=[\w-]+/g, (_,asset) => 'assets/'+asset+'?v='+(asset.startsWith('js/') ? 'intake-20261220' : 'devices-20261219')
  ));
}
verifyPublicArtifact();

console.log('Public artifact built in _site with internal project files excluded.');
console.log('Static source no longer contains the naked contact email or WhatsApp number.');
