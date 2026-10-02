const KNOWN_ACRONYMS = {
  nyc: 'NYC', dot: 'DOT', ddc: 'DDC', dep: 'DEP', dob: 'DOB',
  hpd: 'HPD', sbs: 'SBS', nypd: 'NYPD', fdny: 'FDNY', doh: 'DOH',
  doe: 'DOE', dcp: 'DCP', dca: 'DCA', dsny: 'DSNY', dcas: 'DCAS',
  dycd: 'DYCD', dfta: 'DFTA',
  mta: 'MTA', nysdot: 'NYSDOT', usdot: 'USDOT', epa: 'EPA',
  fhwa: 'FHWA', fta: 'FTA', dmv: 'DMV', nys: 'NYS',
  lirr: 'LIRR', mnr: 'MNR', mnrr: 'MNRR',
  atssa: 'ATSSA',
  ny: 'NY', nj: 'NJ', ct: 'CT', us: 'US', usa: 'USA',
  'i-95': 'I-95', fdr: 'FDR', bqe: 'BQE', lie: 'LIE',
  'e-pro': 'E-PRO',
};

const SMALL_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'if', 'in', 'into', 'nor',
  'of', 'on', 'or', 'so', 'the', 'to', 'up', 'vs', 'via', 'with', 'yet', 'per',
]);

function titleCaseWord(word, isFirstOrLast) {
  const m = word.match(/^([^\w]*)([\w-]+)([^\w]*)$/);
  if (!m) return word;
  const [, pre, core, post] = m;
  const lowerCore = core.toLowerCase();

  if (KNOWN_ACRONYMS[lowerCore]) {
    return pre + KNOWN_ACRONYMS[lowerCore] + post;
  }
  if (lowerCore.includes('-')) {
    const parts = lowerCore.split('-').map((p) => {
      if (KNOWN_ACRONYMS[p]) return KNOWN_ACRONYMS[p];
      return p.charAt(0).toUpperCase() + p.slice(1);
    });
    return pre + parts.join('-') + post;
  }
  if (!isFirstOrLast && SMALL_WORDS.has(lowerCore)) {
    return pre + lowerCore + post;
  }
  return pre + lowerCore.charAt(0).toUpperCase() + lowerCore.slice(1) + post;
}

export function titleCase(str) {
  const words = str.trim().split(/\s+/);
  return words.map((w, i) => titleCaseWord(w, i === 0 || i === words.length - 1)).join(' ');
}

function isAllCaps(s) {
  const letters = s.replace(/[^A-Za-z]/g, '');
  if (letters.length < 8) return false;
  return letters === letters.toUpperCase();
}

export function htmlEscape(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function boldSpeakerAttributions(paragraphHtml) {
  const pattern = /([,\u2014\u2013][\u201D"]\s+)said\s+([A-Z][^."]+?)(\.)/g;
  let count = 0;
  const html = paragraphHtml.replace(pattern, (_m, lead, attribution, period) => {
    count++;
    return `${lead}said <strong>${attribution}</strong>${period}`;
  });
  return { html, count };
}

export function parseRelease(raw) {
  if (!raw.trim()) return null;

  let text = raw.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');

  const hashMatch = text.match(/\n\s*#{3,}\s*\n?/);
  if (hashMatch) {
    text = text.substring(0, hashMatch.index);
  }

  let paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0);

  let date = '';
  let contactLineFound = false;
  const metaIndices = [];

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    const dm = p.match(/FOR\s+IMMEDIATE\s+RELEASE:?\s*(.+?)(?:\s*CONTACT:|\s*$)/i);
    if (dm) {
      date = dm[1].trim().replace(/,?\s*$/, '');
      metaIndices.push(i);
    } else if (/^CONTACT:/i.test(p)) {
      contactLineFound = true;
      metaIndices.push(i);
    }
  }

  paragraphs = paragraphs.filter((_, i) => !metaIndices.includes(i));

  let headline = '';
  let headlineIdx = -1;
  for (let i = 0; i < paragraphs.length; i++) {
    if (isAllCaps(paragraphs[i])) {
      headline = paragraphs[i];
      headlineIdx = i;
      break;
    }
  }

  const subtitles = [];
  if (headlineIdx >= 0) {
    for (let i = headlineIdx + 1; i < paragraphs.length; i++) {
      const next = paragraphs[i];
      if (isAllCaps(next) || /^["\u201C]/.test(next) || /^NEW\s+YORK/i.test(next)) break;
      subtitles.push(next);
    }
  }

  const startBody = headlineIdx >= 0 ? headlineIdx + 1 + subtitles.length : 0;
  const body = paragraphs.slice(startBody);

  return {
    date,
    headline,
    headlineTitleCased: headline ? titleCase(headline) : '',
    subtitles,
    body,
    contactLineFound,
  };
}

export function buildSHTML(parsed) {
  if (!parsed) return { shtml: '', totalBolded: 0 };

  const title = htmlEscape(parsed.headlineTitleCased || '[HEADLINE]');
  const date = htmlEscape(parsed.date || '[DATE]');
  const subtitles = parsed.subtitles;

  let bodyHTML = '';
  let totalBolded = 0;
  for (const p of parsed.body) {
    const escaped = htmlEscape(p);
    const { html, count } = boldSpeakerAttributions(escaped);
    totalBolded += count;
    bodyHTML += `<p>${html}</p>\n\n`;
  }

  const subtitleBlock = subtitles.length
    ? `\n${subtitles.map((t) => `<p align="center"><em>${htmlEscape(t)}</em></p>`).join('\n\n')}\n\n\n\n`
    : `\n`;

  const shtml =
`<!--#include virtual="../../includes/template/head.html"-->

<title>${title}
</title>

<!--#include virtual="../../includes/template/template-open.shtml"-->

<header>

    <div class="header-category-wrap" itemscope itemtype="http://data-vocabulary.org/Breadcrumb"> <a
            href="../about/about.shtml" itemprop="url"><span itemprop="title" class="header-category">About
                DOT</span></a>
    </div>
    <h1 class="header-title">Press Releases</h1>
</header>
<p class="post-header small">IMMEDIATE RELEASE<br />
    ${date}<br />
    Contact: (212) 839-4850, <a href="mailto:press@dot.nyc.gov">press@dot.nyc.gov</a>
</p>

<h2 id="page_subtitle">${title}</h2>

${subtitleBlock}${bodyHTML.trimEnd()}



<div class="thirty">###</div>

<!--#include virtual="../../includes/template/template-close.shtml"-->

</body>

</html>`;

  return { shtml, totalBolded };
}

export function syntaxHighlightSHTML(html) {
  let out = htmlEscape(html);

  const strongRegions = [];
  out = out.replace(/&lt;strong&gt;([\s\S]+?)&lt;\/strong&gt;/g, (_m, inner) => {
    strongRegions.push(inner);
    return `__STRONG_PLACEHOLDER_${strongRegions.length - 1}__`;
  });

  out = out.replace(/(&lt;!--#[^&]+--&gt;)/g, '<span class="comment">$1</span>');

  out = out.replace(/(&lt;\/?)([a-zA-Z][a-zA-Z0-9]*)([^&]*?)(&gt;)/g, (_m, l, tag, attrs, r) => {
    const attrHi = attrs.replace(/([a-zA-Z-]+)=("[^"]*")/g, '<span class="attr">$1</span>=<span class="str">$2</span>');
    return `<span class="tag">${l}${tag}</span>${attrHi}<span class="tag">${r}</span>`;
  });

  out = out.replace(/__STRONG_PLACEHOLDER_(\d+)__/g, (_m, i) => {
    const inner = strongRegions[parseInt(i, 10)];
    return `<span class="highlight-strong"><span class="tag">&lt;strong&gt;</span>${inner}<span class="tag">&lt;/strong&gt;</span></span>`;
  });

  return out;
}

export function buildPreview(parsed) {
  if (!parsed) return '';
  const title = parsed.headlineTitleCased || '[HEADLINE]';
  const date = parsed.date || '[DATE]';
  const subtitles = parsed.subtitles;

  let bodyHTML = '';
  for (const p of parsed.body) {
    const esc = htmlEscape(p);
    const { html } = boldSpeakerAttributions(esc);
    bodyHTML += `<p class="body-p">${html}</p>`;
  }

  return `
    <div class="bc"><a href="#">About DOT</a></div>
    <h1 class="pr-title">Press Releases</h1>
    <p class="post-header">IMMEDIATE RELEASE<br>
      ${htmlEscape(date)}<br>
      Contact: (212) 839-4850, <a href="mailto:press@dot.nyc.gov">press@dot.nyc.gov</a>
    </p>
    <h2 class="pr-subtitle">${htmlEscape(title)}</h2>
    ${subtitles.map((t) => `<p class="centered-em">${htmlEscape(t)}</p>`).join('')}
    ${bodyHTML}
    <div class="thirty">###</div>
  `;
}

export const EXAMPLE_RELEASE = `FOR IMMEDIATE RELEASE: Tuesday, April 21, 2026
CONTACT: (212) 839-4850, press@dot.nyc.gov

NYC DOT URGES DRIVERS TO SLOW DOWN IN WORK ZONES AS CONSTRUCTION SEASON BEGINS

Agency joins city, state, and utility partners for National Work Zone Awareness Week, April 20\u201324

NEW YORK\u2014New York City Department of Transportation (NYC DOT) Commissioner Mike Flynn today urged drivers to slow down and stay alert in work zones as construction activity ramps up citywide, marking National Work Zone Awareness Week from April 20\u201324. The annual campaign highlights the critical importance of protecting the crews who build, repair, and maintain the city's streets, bridges, and highways. This year's national theme is \u201CSafe Actions, Save Lives.\u201D

NYC DOT was joined by representatives from the NYC Department of Design and Construction, the NYC Department of Environmental Protection, the New York State Department of Transportation, National Grid, and other partners at an active work site along Ninth Avenue in Hell's Kitchen, where the agency is redesigning the corridor from 50th to 34th streets to expand pedestrian space and widen the protected bike lane. In recognition of the week, the David N. Dinkins Municipal Building will be lit orange this evening.

\u201CThis winter's harsh conditions underscored just how essential our work crews are to keeping New York City moving,\u201D said NYC DOT Commissioner Mike Flynn. \u201CAcross the five boroughs, crews are out there every day\u2014often just feet from moving traffic\u2014repairing and improving our streets. We're asking every driver to slow down, stay alert, and give these workers the space they need to do their jobs safely.\u201D

Work zone safety remains a serious concern nationwide. Each year, more than 900 people are killed and an estimated 42,000 are injured in work zone-related incidents across the United States. In New York City, NYC DOT recorded 16 work zone intrusions last year, resulting in six injuries. Since 2009, 63 NYC DOT workers have been injured in work zone incidents, and four have died from work zone-related events over the past two decades.

\u201CDDC's Division of Safety and Site Support plays a vital role in keeping construction sites safe for staff and people traveling near it, ensuring all work is done correctly and carefully,\u201D said NYC Department of Design and Construction Acting Commissioner Eduardo del Valle. \u201CIn 2025, the team completed 3,156 site audits and inspections across all DDC projects.\u201D

For information about work zone safety, Vision Zero and other efforts, visit nyc.gov/dot or nyc.gov/visionzero.

###

This email was sent to webmaintteam@dot.nyc.gov
NYC Department of Transportation, 55 Water Street, 9th Floor, New York, NY 10041, USA
Unsubscribe`;
