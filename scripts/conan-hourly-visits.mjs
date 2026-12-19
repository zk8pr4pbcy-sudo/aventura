// Hourly aggregate GA4 visit signal for Conan.
// Sessions are not individual visitors; GA4 reports can arrive late.
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const property = process.env.GA4_PROPERTY_ID;
const accessToken = process.env.GA4_ACCESS_TOKEN;
const dryRun = process.env.CONAN_DRY_RUN === 'true';
const activation = new Date('2026-11-03T01:00:00Z');
const now = new Date();
const lookbackHours = 48;
const batchLimit = 8;
const hourMs = 3600000;
// Use actual instants across Riyadh midnight, including month and year changes.
const completed = new Map();
for (let i = 1; i <= lookbackHours; i++) {
  const start = Math.floor(now.getTime() / hourMs) * hourMs - i * hourMs;
  completed.set(hourKey(new Date(start), 'Asia/Riyadh'), start + hourMs);
}
const issuesUrl = 'https://api.github.com/repos/' + repo + '/issues';
const headers = {
  Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28'
};
function hourKey(date, tz) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return map.year + map.month + map.day + map.hour;
}
async function report(dimensions = ['dateHour','country','city','sessionDefaultChannelGroup','sessionSourceMedium'], metrics = ['sessions']) {
  const response = await fetch(
    'https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '2daysAgo', endDate: 'today' }],
        dimensions: dimensions.map(name => ({name})),
        metrics: metrics.map(name => ({name})),
        limit: '10000',
        keepEmptyRows: false
      })
    }
  );
  if (!response.ok) throw new Error('GA4 API HTTP ' + response.status);
  const data = await response.json();
  const rows = data.rows ?? [];
  if (data.metadata?.timeZone !== 'Asia/Riyadh' || (data.rowCount ?? 0) !== rows.length ||
      data.metadata.subjectToThresholding || data.metadata.dataLossFromOtherRow ||
      data.metadata.samplingMetadatas?.length ||
      metrics.some((name,i) => data.metricHeaders?.[i]?.name !== name) ||
      rows.some(row => !/^\d{10}$/.test(row.dimensionValues?.[0]?.value) ||
        metrics.some((_,i) => !/^\d+(?:\.\d+)?$/.test(row.metricValues?.[i]?.value)))) {
    throw new Error('Incomplete or restricted hourly GA4 response');
  }
  return data;
}
async function existingIssueTitles() {
  const titles = new Set();
  // Only issues updated during the lookback can represent a newly observed hour.
  const since = new Date(now.getTime() - (lookbackHours + 1) * hourMs).toISOString();
  for (let page = 1; ; page++) {
    const response = await fetch(issuesUrl + '?state=all&sort=created&direction=desc&per_page=100&since=' +
      encodeURIComponent(since) + '&page=' + page, { headers });
    if (!response.ok) throw new Error('GitHub issue lookup HTTP ' + response.status);
    const issues = await response.json();
    if (!Array.isArray(issues)) throw new Error('Invalid GitHub issue list');
    for (const issue of issues) {
      if (!issue.pull_request && issue.user?.login === 'github-actions[bot]') titles.add(issue.title);
    }
    if (issues.length < 100) return titles;
  }
}
// Only publish conventional acquisition labels, never arbitrary campaign text.
function publicSource(value) {
  return /^(?:google|bing|chatgpt(?:\.com)?|instagram|facebook|linkedin|tiktok|x|twitter|yahoo|duckduckgo|t\.co|l\.instagram\.com|\(direct\)) \/ (?:organic|referral|social|cpc|paid|email|\(none\))$/i.test(value)
    ? value : 'غير معروض';
}
async function createIssue(key, count, tz, breakdown, quality) {
  const title = '[Conan Visit][' + key + '] زيارات موقع أفنتورا';
  const delay = Math.floor((now.getTime() - completed.get(key)) / 60000);
  const body = [
    'رصد كونان زيارات للموقع في ساعة مكتملة وفق توقيت Google Analytics.',
    '',
    '**الساعة (توقيت GA4):** ' + key.slice(0,4) + '-' + key.slice(4,6) +
      '-' + key.slice(6,8) + '، ' + key.slice(8,10) + ':00–' + key.slice(8,10) + ':59',
    '**المنطقة الزمنية:** ' + tz,
    '**الوقت بين نهاية الساعة وبدء الفحص بالدقائق:** ' + delay,
    '**الجلسات المرصودة:** ' + count,
    '',
    '**المستخدمون النشطون (GA4):** ' + (quality?.[0] ?? 'غير متاح'),
    '**مشاهدات الصفحات:** ' + (quality?.[1] ?? 'غير متاح'),
    '**إجمالي مدة التفاعل بالثواني:** ' + (quality?.[2] ?? 'غير متاح'),
    '**الجلسات المتفاعلة:** ' + (quality?.[3] ?? 'غير متاح'),
    '**الزيارات الآلية:** غير قابلة للتحديد من هذه البيانات المجمعة؛ لا تصنيف دون دليل.',
    '',
    '### الموقع الجغرافي ومصدر الزيارة (بيانات مجمعة)',
    '| الدولة | المدينة | القناة | المصدر / الوسيط | الجلسات |',
    '| --- | --- | --- | --- | ---: |',
    ...breakdown.map(r => '| ' + [r.country,r.sessions >= 3 ? r.city : "محجوبة",r.channel,publicSource(r.source)].map(v => String(v).replace(/[@!\[\]()|\r\n<>`]/g,' ').slice(0,80)).join(' | ') + ' | ' + r.sessions + ' |'),
    '',
    'الجلسة ليست بالضرورة زائرًا فريدًا. قد تصل البيانات متأخرة أو تتغير لاحقًا.',
    'لا يتضمن هذا التنبيه بيانات تعريف شخصية، ولا يثبت تقديم طلب حجز.',
    '',
    '[سجل التشغيل](https://github.com/' + repo + '/actions/runs/' +
      process.env.GITHUB_RUN_ID + ')'
  ].join('\n');
  const response = await fetch(issuesUrl, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body })
  });
  if (!response.ok) throw new Error('GitHub issue creation HTTP ' + response.status);
  console.log('Created hourly visit alert for ' + key);
}
async function main() {
  if (!repo || !token || !property || !accessToken) throw new Error('Missing required environment');
  const result = await report();
  const totals = await report(['dateHour']);
  if (totals.metadata.timeZone !== result.metadata.timeZone) throw new Error('GA4 timezone mismatch');
  let qualityByHour = new Map();
  try {
    const quality = await report(['dateHour'], ['activeUsers','screenPageViews','userEngagementDuration','engagedSessions']);
    if (quality.metadata?.timeZone === result.metadata?.timeZone) {
      qualityByHour = new Map((quality.rows || []).map(r => [r.dimensionValues[0].value, r.metricValues.map(m => m.value)]));
    }
  } catch (e) { console.warn('Optional quality metrics unavailable: ' + e.message); }
  const tz = result.metadata.timeZone;
  const activatedHour = hourKey(activation, tz);


  const detailRows = (result.rows || []).map((r) => ({
    hour: r.dimensionValues?.[0]?.value || '',
    sessions: Number(r.metricValues?.[0]?.value || 0),
    country: r.dimensionValues?.[1]?.value || '(not set)',
    city: r.dimensionValues?.[2]?.value || '(not set)',
    channel: r.dimensionValues?.[3]?.value || '(not set)',
    source: r.dimensionValues?.[4]?.value || '(not set)'
  })).filter((r) => /^\d{10}$/.test(r.hour) && Number.isFinite(r.sessions) &&
    r.sessions > 0 && r.hour >= activatedHour &&
    completed.has(r.hour))
    .sort((a,b) => a.hour.localeCompare(b.hour));
  const grouped = new Map();
  for (const r of detailRows) {
    if (!grouped.has(r.hour)) grouped.set(r.hour, {hour:r.hour,sessions:0,breakdown:[]});
    const g=grouped.get(r.hour); g.sessions+=r.sessions; g.breakdown.push(r);
  }
  const rows=[...grouped.values()].sort((a,b)=>a.hour.localeCompare(b.hour));
  const expected = new Map((totals.rows || []).map(r => [r.dimensionValues[0].value, Number(r.metricValues[0].value)]));
  if (expected.size !== (totals.rows || []).length) throw new Error('Duplicate GA4 hourly total');
  for (const [hour, count] of expected) {
    if (hour >= activatedHour && completed.has(hour) &&
        count !== (grouped.get(hour)?.sessions ?? 0)) throw new Error('GA4 hourly total mismatch');
  }
  if (rows.some(r => expected.get(r.hour) !== r.sessions)) throw new Error('GA4 missing hourly total');
  console.log('GA4 hourly query succeeded; positive eligible hours: ' + rows.length);
  const existing = rows.length ? await existingIssueTitles() : new Set();
  const unseen = rows.filter((r) =>
    !existing.has('[Conan Visit][' + r.hour + '] زيارات موقع أفنتورا'));
  const { appendFileSync } = await import('node:fs');
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      '# كونان | مراقبة الزيارات كل ساعة\n\n' +
      '- الساعات التي ظهرت بها جلسات في آخر 48 ساعة مكتملة منذ تفعيل المراقبة: **' +
        rows.length + '**\n' +
      '- الساعات الجديدة غير المبلغ عنها: **' + unseen.length + '**\n' +
      '- الساعات التي تتجاوز حد الدفعة الحالية: **' + Math.max(0, unseen.length - batchLimit) + '**\n' +
      '- توقيت بيانات GA4: **' + tz + '**\n' +
      '- وضع الاختبار دون إنشاء تنبيهات: **' + (dryRun ? 'نعم' : 'لا') + '**\n\n' +
      'التنبيه عن جلسات مجمعة، وليس عن هوية زائر. بيانات GA4 قد تتأخر.\n');
  }
  if (unseen.length > batchLimit) console.warn('::warning::Pending hourly buckets beyond batch limit: ' + (unseen.length - batchLimit));
  if (dryRun) {
    console.log('Dry run: would alert on ' + unseen.length + ' hourly buckets.');
    return;
  }
  // Oldest first so the hours nearest expiry are processed before recent ones.
  for (const row of unseen.slice(0,batchLimit)) await createIssue(row.hour, row.sessions, tz, row.breakdown, qualityByHour.get(row.hour));
  console.log('Conan hourly visit check finished.');
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; });
