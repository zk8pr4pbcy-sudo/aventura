const titles = {contact:'طلب تخطيط',event:'طلب خدمات فعالية',picks:'مختارات جدة',fragrance:'اهتمام بعطر',partner:'طلب تعاون'};
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
function number(value='') {
  let s=value.trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[\s().-]/g,'').replace(/^00/,'+');
  if (/^05\d{8}$/.test(s)) s='+966'+s.slice(1);
  if (/^9665\d{8}$/.test(s)) s='+'+s;
  return /^\+?[0-9]{7,15}$/.test(s)?s:'';
}
export function valid(d) {
  if (d.email && (d.email.length>254 || !/^[a-zA-Z0-9.!#$%&'*+/=?^_{|}~`-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(d.email))) return false;
  switch(d.form_kind||'contact') {
    case 'contact': return d.email && d.request_summary?.includes(d.request_reference);
    case 'picks': case 'event': return d.event_title && d.attendance_date && d.guests && number(d.phone);
    case 'partner': return d.consent==='yes' && d.partnerType && d.category && d.country && d.city && d.message && (d.email||number(d.phone));
    case 'fragrance': return d.interest_consent==='yes' && d.fragrance && (d.email||number(d.phone));
    default: return false;
  }
}
export function mail(d) {
  const kind=d.form_kind||'contact', title=titles[kind], ref=d.request_reference;
  const rows=[];
  function add(label,value) { if(value) rows.push([label,value]); }
  add('الاسم',d.name);add('الجهة',d.company||d.brand);add('الجوال',d.phone);add('البريد الإلكتروني',d.email);
  const split=rows.length;
  if(kind==='contact'){
    const lines=d.request_summary.split(/\r?\n/);
    const header=new Set([ref,d.name,d.company,d.phone,d.email].filter(Boolean));
    for(const [index,line] of lines.entries()){
      const i=line.indexOf(': ');
      const value=i<0?line:line.slice(i+2);
      if(!value.trim() || (i<0 && lines.length>1 && index===0) || header.delete(value))continue;
      add(i<0?'':line.slice(0,i),value);
    }
    if(d.guideLanguage&&!rows.some(([,v])=>v===d.guideLanguage)) add('لغة المرشد',d.guideLanguage);
  } else {
    for(const [key,label] of Object.entries({event_title:'الفعالية',attendance_date:'تاريخ الحضور',guests:'عدد الضيوف',selected_services:'الخدمات',pickup_area:'منطقة الاستقبال',notes:'ملاحظات',fragrance:'العطر',partnerType:'نوع الشريك',category:'المجال',country:'الدولة',city:'المدينة',website:'الموقع',experience:'الخبرة',license:'الترخيص',languages:'اللغات',coverage:'نطاق الخدمة',capacity:'القدرة الاستيعابية',message:'التفاصيل'})) add(label,d[key]);
  }
  const links=[];
  if(d.email) links.push(['رد بالبريد','mailto:'+encodeURIComponent(d.email).replace('%40','@')+'?subject='+encodeURIComponent('Aventura '+ref)]);
  const tel=number(d.phone);
  if(/^\+[1-9]\d{6,14}$/.test(tel)) links.push(['واتساب','https://wa.me/'+tel.slice(1)]);
  if(tel) links.push(['اتصال','tel:'+tel]);
  const buttons=links.map(([label,url])=>'<a href="'+escape(url)+'" style="display:inline-block;background:#102638;color:#fffaf1;font:bold 15px Arial,sans-serif;text-decoration:none;padding:13px 17px;margin:4px;border-radius:6px">'+label+'</a>').join('');
  const fields=rows.map(([k,v],i)=>(i===0||i===split?'<tr><td style="padding:22px 24px 8px;color:#87632b;font-size:16px;font-weight:bold">'+(i?'تفاصيل الطلب':'بيانات التواصل')+'</td></tr>':'')+
    '<tr><td style="padding:10px 24px;border-bottom:1px solid #eee6d9;overflow-wrap:anywhere"><span style="font-size:13px;color:#546371">'+escape(k)+'</span><div dir="'+(v===d.email||v===d.phone?'ltr':'auto')+'" style="text-align:right;font-size:17px;line-height:1.65">'+escape(v).replaceAll('\n','<br>')+'</div></td></tr>').join('');
  const html=`<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f7f3eb;padding:16px 6px">
<table role="presentation" dir="rtl" align="center" width="100%" cellspacing="0" cellpadding="0" style="max-width:570px;background:white;color:#102638;text-align:right;font-family:Tahoma,Arial,sans-serif">
<tr><td align="center" style="padding:28px 16px;background:#102638;color:#fff;border-top:4px solid #c6a064">
<div dir="ltr" style="color:#e2c28b;font:22px Georgia,serif;letter-spacing:4px">AVENTURA KSA</div>
<h1 style="font-size:23px;margin:20px 0 8px">${title}</h1><div dir="ltr" style="font:15px monospace">${ref}</div></td></tr>
<tr><td align="center" style="padding:14px 0;background:#faf7f1">${buttons}</td></tr>${fields}
<tr><td align="center" style="font-size:13px;padding:18px;color:#546371;background:#faf7f1">لغة النموذج · ${({ar:'العربية',en:'الإنجليزية',es:'الإسبانية'})[d.request_language]}</td></tr></table></body></html>`;
  return {subject:title+' | Aventura · '+ref,html,text:[title,ref,...rows.map(r=>r.filter(Boolean).join(': '))].join('\n'),...(d.email?{replyTo:d.email}:{})};
}
