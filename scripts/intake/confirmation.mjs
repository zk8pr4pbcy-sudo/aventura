const types = {
  "ar": {
    "historic-jeddah": "جولة جدة التاريخية",
    "sea": "تجربة بحرية",
    "desert": "تجربة صحراوية",
    "taif": "رحلة إلى الطائف",
    "jeddah-day": "يوم متكامل في جدة",
    "corporate": "برنامج شركات",
    "private-event": "فعالية أو مناسبة خاصة",
    "vip-hosting": "استضافة كبار الشخصيات أو الوفود",
    "guest-services": "خدمات الضيوف",
    "custom-experience": "تصميم تجربة خاصة"
  },
  "en": {
    "historic-jeddah": "Historic Jeddah experience",
    "sea": "Red Sea experience",
    "desert": "Desert experience",
    "taif": "Taif journey",
    "jeddah-day": "A complete Jeddah day",
    "corporate": "Corporate program",
    "private-event": "Private event or occasion",
    "vip-hosting": "VIP or delegation hosting",
    "guest-services": "Guest services",
    "custom-experience": "Design a custom experience"
  },
  "es": {
    "historic-jeddah": "Experiencia en Yeda Histórica",
    "sea": "Experiencia en el Mar Rojo",
    "desert": "Experiencia en el desierto",
    "taif": "Viaje a Taif",
    "jeddah-day": "Un día completo en Yeda",
    "corporate": "Programa corporativo",
    "private-event": "Evento u ocasión privada",
    "vip-hosting": "Atención VIP o delegaciones",
    "guest-services": "Servicios para huéspedes",
    "custom-experience": "Diseñar una experiencia a medida"
  }
};
const copy={
 ar:{
  title:'استلمنا طلبك',hello:'أهلًا',ref:'رقم الطلب',labels:['نوع الطلب','التاريخ المطلوب','الوقت المفضّل','عدد الضيوف'],
  categories:{contact:'تخطيط تجربة',event:'تنسيق فعالية',picks:'مختارات جدة',partner:'طلب تعاون',fragrance:'اهتمام بعطر'},
  next:'شكرًا لاختيارك أفنتورا. سيراجع فريقنا التفاصيل ويتواصل معك لترتيب الخطوة التالية.',
  note:'هذا إشعار باستلام طلبك. نؤكد الحجز بشكل منفصل بعد التحقق من التوفر.',
  partner:'شكرًا لاهتمامك بالتعاون مع أفنتورا. سنراجع طلبك ونتواصل معك إذا توفرت فرصة مناسبة.',
  fragrance:'شكرًا لاهتمامك بعطور أفنتورا. سنخبرك عند توفر العطر الذي اخترته.',
  cta:'تواصل معنا عبر واتساب',follow:'أود متابعة طلبي رقم',footer:'إذا لم ترسل هذا الطلب، يمكنك تجاهل الرسالة.'
 },
 en:{
  title:'We received your request',hello:'Hello',ref:'Reference',labels:['Request','Preferred date','Preferred time','Guests'],
  categories:{contact:'Experience planning',event:'Event coordination',picks:'Jeddah Picks',partner:'Partnership enquiry',fragrance:'Fragrance interest'},
  next:'Thank you for choosing Aventura. Our team will review your request and contact you about the next steps.',
  note:'Your booking is still pending. We’ll confirm it separately after checking availability.',
  partner:'Thank you for your interest in partnering with Aventura. We’ll review your proposal and get in touch if a suitable opportunity comes up.',
  fragrance:'Thank you for your interest in Aventura fragrances. We’ll let you know when your chosen fragrance is available.',
  cta:'Chat with us on WhatsApp',follow:'I’d like to follow up on request',footer:'If you didn’t submit this request, you can ignore this email.'
 },
 es:{
  title:'Hemos recibido tu solicitud',hello:'Hola',ref:'Referencia',labels:['Solicitud','Fecha preferida','Hora preferida','Personas'],
  categories:{contact:'Experiencia a medida',event:'Coordinación de eventos',picks:'Selección de Yeda',partner:'Propuesta de colaboración',fragrance:'Interés en una fragancia'},
  next:'Gracias por elegir Aventura. Nuestro equipo revisará tu solicitud y se pondrá en contacto contigo para coordinar los próximos pasos.',
  note:'Tu reserva sigue pendiente. La confirmaremos por separado tras comprobar la disponibilidad.',
  partner:'Gracias por tu interés en colaborar con Aventura. Revisaremos tu propuesta y te contactaremos si surge una oportunidad adecuada.',
  fragrance:'Gracias por tu interés en las fragancias de Aventura. Te avisaremos cuando esté disponible la que has elegido.',
  cta:'Escríbenos por WhatsApp',follow:'Quisiera consultar el estado de mi solicitud',footer:'Si no enviaste esta solicitud, puedes ignorar este correo.'
 }
};
const scents={'sea-experience':'Sea Experience',roshan:'Roshan','last-light':'Last Light','taif-experience':'Taif Experience','after-midnight-noir':'After Midnight Noir','after-midnight-velvet':'After Midnight Velvet'};
const known=(obj,k)=>Object.hasOwn(obj,k)?obj[k]:null;
// Customer-facing values come from a fixed catalogue or narrow formats. Never echo free text.
export function confirmation(d) {
 const lang=d.request_language,c=copy[lang],kind=d.form_kind||'contact',ref=d.request_reference;
 if(!c || !Object.hasOwn(c.categories,kind) || !/^AVE-\d{8}-[A-Z0-9]{4,32}$/.test(ref)) throw Error('Invalid receipt');
 const rtl=lang==='ar',align=rtl?'right':'left',dir=rtl?'rtl':'ltr';
 const first=d.name.trim().split(/\s+/)[0];
 const hello=c.hello+(/^[\p{L}\p{M}’-]{2,24}$/u.test(first)?' '+first:'')+(rtl?'،':',');
 const special=kind==='partner'||kind==='fragrance';
 const intro=special?c[kind]:c.next;
 const type=(kind==='contact'&&known(types[lang],d.type))||(kind==='fragrance'&&known(scents,d.fragrance_id))||c.categories[kind];
 const rows=[[c.labels[0],type]];
 if(!special){
  const date=kind==='contact'?d.date:d.attendance_date;
  if(/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().startsWith(date)){
   rows.push([c.labels[1],new Intl.DateTimeFormat(rtl?'ar-EG':lang==='en'?'en-GB':'es-ES',{calendar:'gregory',numberingSystem:'latn',dateStyle:'long',timeZone:'UTC'}).format(new Date(date))]);
  }
  if(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.time))rows.push([c.labels[2],d.time]);
  if(/^[1-9]\d{0,4}$/.test(d.guests))rows.push([c.labels[3],d.guests]);
 }
 const wa='https://wa.me/966555884854?text='+encodeURIComponent(c.follow+' '+ref);
 const note=special?'':c.note;
 const text=['AVENTURA',c.title,hello,intro,c.ref+' · '+ref,...rows.map(row=>row.join(' · ')),note,c.cta+' '+wa,c.footer].filter(Boolean).join('\n\n');
 const html=`<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${c.title}</title></head>
<body style="background:#f6f3ec;margin:0;padding:22px 8px">
<table role="presentation" align="center" dir="${dir}" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#fff;font-family:Tahoma,Arial,sans-serif;color:#17324a">
<tr><td align="center" style="padding:30px 12px 26px;background:#102638;border-top:4px solid #c5a16a">
<div dir="ltr" style="font:30px Georgia,serif;letter-spacing:5px;color:#f0d29c">AVENTURA</div>
<div dir="ltr" style="font:10px Arial;letter-spacing:3px;color:#fff;margin-top:6px">JEDDAH · KSA</div></td></tr>
<tr><td align="${align}" style="padding:24px 24px 15px;line-height:1.8">
<h1 style="font-size:23px;line-height:1.4;margin:0 0 16px">${c.title}</h1>
<strong>${hello}</strong><p style="margin:4px 0 16px">${intro}</p>
<table role="presentation" width="100%" dir="${dir}" cellpadding="0" cellspacing="0" style="font-size:15px;color:#17324a">
<tr><td colspan="2" align="center" style="padding:12px;background:#f6f3ec;border-top:2px solid #c5a16a;font-size:13px">${c.ref}<div dir="ltr" style="font:bold 16px Arial;margin-top:6px;overflow-wrap:anywhere">${ref}</div></td></tr>
${rows.map(([k,v])=>`<tr><td width="40%" style="padding:11px 0;color:#576979;border-bottom:1px solid #ece6db">${k}</td><td align="${rtl?'left':'right'}" style="padding:11px 0;border-bottom:1px solid #ece6db"><strong>${v}</strong></td></tr>`).join('')}</table>
${note?`<p style="font-size:14px;margin:18px 0 0">${note}</p>`:''}</td></tr>
<tr><td align="center" style="padding:10px 14px 26px"><a href="${wa}" style="display:inline-block;background:#17324a;color:#fff;border-radius:6px;padding:14px 22px;font-weight:bold;text-decoration:none;font-size:15px">${c.cta}</a></td></tr>
<tr><td align="center" style="background:#f6f3ec;font-size:12px;line-height:1.7;padding:16px;color:#546371">${c.footer}</td></tr></table></body></html>`;
 return {html,text,subject:c.title+' | Aventura · '+ref};
}

// The internal notification is already complete. Neither a rejected recipient
// nor an ambiguous provider response may cause the team message to be retried.
export async function acknowledge(env,d) {
 if(env.CUSTOMER_RECEIPTS!=='enabled'||!d.email)return;
 const address=d.email.toLowerCase();
 if([env.INBOX,env.FROM].some(x=>x.toLowerCase()===address))return;
 const ref=d.request_reference;
 try {
  const now=Math.floor(Date.now()/1000);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(address))),b=>b.toString(16).padStart(2,'0')).join('');
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS customer_receipts (ref TEXT PRIMARY KEY, recipient TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL)').bind().run();
  // Reserve once per request, max three receipts per recipient per hour.
  const lock=await env.DB.prepare("INSERT OR IGNORE INTO customer_receipts SELECT ?,?,?,'reserved' WHERE (SELECT COUNT(*) FROM customer_receipts WHERE recipient=? AND created>?)<3").bind(ref,hash,now,hash,now-3600).run();
  if(!lock.meta.changes)return;
  let status='unconfirmed';
  try {
   const sent=await env.EMAIL.send({from:env.FROM,to:d.email,replyTo:env.INBOX,...confirmation(d)});
   status=sent?.suppressedRecipients?.length||sent?.permanentBounces?.length?'blocked':'accepted';
  } catch { console.error('receipt_unconfirmed',ref); }
  await env.DB.prepare('UPDATE customer_receipts SET status=? WHERE ref=?').bind(status,ref).run();
 } catch { console.error('receipt_error',ref); }
}
