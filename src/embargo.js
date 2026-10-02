export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 30);
}

export function syntaxHighlight(html) {
  return escapeHtml(html)
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="comment">$1</span>')
    .replace(/(&lt;\/?)([a-zA-Z0-9]+)/g, '$1<span class="tag">$2</span>')
    .replace(/([a-zA-Z-]+)(=)(&quot;[^&]*&quot;)/g, '<span class="attr">$1</span>$2<span class="str">$3</span>');
}

function dedupeSections(sections) {
  const seen = new Set();
  return sections
    .map(sec => ({ ...sec, items: sec.items.filter(i => {
      const k = `${sec.heading.toLowerCase()}|${i.toLowerCase()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }) }))
    .filter(sec => sec.items.length || sec.heading);
}

const BULLET_RE = /^(?:[\u2022\u25CF\u25E6\u25CB\u25AA\u2219\u00B7\uE000-\uF8FF*-]|o(?=\s))\s*/;
const HEADING_HINT_RE = /\b(Route|Continued|Locations?)\b/i;

function fixOrdinals(s) {
  return s.replace(/(\d)\s+(st|nd|rd|th)\b/g, '$1$2').replace(/\s+/g, ' ');
}

export function parseSections(text) {
  if (!text || !text.trim()) return [];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const hasBullets = lines.some(l => BULLET_RE.test(l) && l.replace(BULLET_RE, '').trim());
  const sections = [];
  let current = null;
  let lastItemOpen = false;

  const startSection = (heading) => {
    current = sections.find(s => s.heading.toLowerCase() === heading.toLowerCase());
    if (!current) {
      current = { heading, items: [] };
      sections.push(current);
    }
    lastItemOpen = false;
  };
  const addItem = (item) => {
    if (!current) startSection('');
    current.items.push(item);
    lastItemOpen = true;
  };

  for (const line of lines) {
    const bulleted = BULLET_RE.test(line);
    const cleaned = fixOrdinals(line.replace(BULLET_RE, '').trim());
    if (!cleaned) continue;
    const colonHeading = /:\s*$/.test(cleaned) && !bulleted;

    if (colonHeading) {
      startSection(cleaned.replace(/:\s*$/, ''));
    } else if (bulleted) {
      addItem(cleaned);
    } else if (hasBullets) {
      if (HEADING_HINT_RE.test(cleaned) || !lastItemOpen) startSection(cleaned);
      else current.items[current.items.length - 1] += ' ' + cleaned;
    } else {
      addItem(cleaned);
    }
  }
  return dedupeSections(sections);
}

const END_MARKERS = [
  /Embargoed Locations:/i,
  /To apply for a waiver/i,
  /Office of Special Events/i,
  /A Special Event Construction Embargo is in effect/i,
  /specialevents@dot\.nyc\.gov/i,
  /^See map/i,
];

export function parseRaw(text) {
  const result = { title: '', dateRange: '', locationsText: '', hasTimes: false };
  const lines = text.split(/\r?\n/).map(l => l.trim());

  const embargoLineIdx = lines.findIndex(l =>
    /A Special Event Construction Embargo is in effect for/i.test(l)
  );
  if (embargoLineIdx >= 0) {
    const m = lines[embargoLineIdx].match(/in effect for (?:the )?(.+?)\./i);
    if (m) result.title = m[1].trim();
  }
  if (!result.title) {
    for (const l of lines) { if (l) { result.title = l; break; } }
  }

  const fullText = text.replace(/\s+/g, ' ');
  const dateRangeMatch = fullText.match(
    /((?:Sun|Mon|Tues?|Wed(?:nes)?|Thurs?|Fri|Satur)(?:day)?,\s+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s*(?:\([^)]+\))?\s*\d{4})\s*[\u2013-]\s*((?:Sun|Mon|Tues?|Wed(?:nes)?|Thurs?|Fri|Satur)(?:day)?,\s+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s*(?:\([^)]+\))?\s*\d{4})/
  );
  if (dateRangeMatch) {
    result.dateRange = `${dateRangeMatch[1]} \u2013 ${dateRangeMatch[2]}`;
  }

  result.hasTimes = lines.some(l => /^Embargo(ed)? Dates?\s*(&|&amp;|and)\s*Times?/i.test(l));
  if (!result.dateRange) {
    const dStart = lines.findIndex(l => /^Embargo(ed)? Dates?/i.test(l));
    const lStart = lines.findIndex(l => /Embargoed Locations:/i.test(l));
    if (dStart >= 0 && lStart > dStart) {
      result.dateRange = lines.slice(dStart + 1, lStart).filter(Boolean).join(' ')
        .replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim();
    }
  }

  let locStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/Embargoed Locations:/i.test(lines[i])) {
      locStart = i + 1;
      break;
    }
  }

  if (locStart >= 0) {
    let locEnd = lines.length;
    for (let i = locStart; i < lines.length; i++) {
      if (END_MARKERS.some(re => re.test(lines[i]))) { locEnd = i; break; }
    }
    const locLines = lines.slice(locStart, locEnd)
      .filter(l => !/^Locations?(\(s\))?:?\s*$/i.test(l))
      .filter(l => !/^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(l))
      .filter(l => !/^Embargo(ed)? Dates? ?(& Times)?:?/i.test(l))
      .filter(l => !/^Date\(s\):?\s*$/i.test(l))
      .filter(l => !l.match(/^(?:Sun|Mon|Tues?|Wed|Thurs?|Fri|Satur)(?:day)?,\s+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s*(?:\([^)]+\))?\s*\d{4}\s*[\u2013-]/i));
    result.locationsText = locLines.join('\n').trim();
  }

  return result;
}

export function buildHtml(data) {
  const { title, dateRange, locationsText, hasTimes } = data;
  const id = slugify(title);
  const startYear = (dateRange.match(/(\d{4})/) || [])[1] || new Date().getFullYear();
  const slug = title.toLowerCase()
    .replace(/['\u2018\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const mapPdf = `emb-${startYear}-${slug}-map.pdf`;

  const out = [];

  out.push(`<!-- TOC link \u2014 add to <ul class="linklists"> in chronological order: -->`);
  out.push(`<!-- <li><a href="#${id}">${escapeHtml(title)}</a></li> -->`);
  out.push(``);
  out.push(`<h2 id="${id}">${escapeHtml(title)}</h2>`);
  out.push(`<p>A Special Event Construction Embargo is in effect for the ${escapeHtml(title)}. During this time frame, only`);
  out.push(`  emergency work may be performed provided an emergency number is received from the New York City Department of`);
  out.push(`  Transportation. Any non-emergency permits issued prior to the date of this notice are hereby suspended for the dates`);
  out.push(`  and locations indicated below. Utility cover openings are also restricted unless an emergency authorization number has`);
  out.push(`  been obtained from the Department of Transportation. There will be strict enforcement of this embargo and violators`);
  out.push(`  are subject to be summonsed. The embargoed dates and locations are as follows: (<a`);
  out.push(`    href="../../downloads/pdf/${mapPdf}">See map</a>):</p>`);
  out.push(``);
  out.push(`<p>To apply for a waiver, please email <a href="mailto:specialevents@dot.nyc.gov">specialevents@dot.nyc.gov</a>. In the`);
  out.push(`  subject line include <strong>\u201Cevent name / waiver request\u201D.</strong> In the body of your email, please describe in`);
  out.push(`  detail the scope and timeline of work and attach any relevant drawings. If you have any questions, please contact the`);
  out.push(`  <strong>Office of Special Events: (212) 839-6620</strong>`);
  out.push(`</p>`);
  out.push(``);
  if (hasTimes) {
    out.push(`<h3>Embargo Dates & Times:</h3>`);
    out.push(``);
    out.push(`<p>${escapeHtml(dateRange)}</p>`);
    out.push(``);
    out.push(`<h3>Embargoed Locations:</h3>`);
  } else {
    out.push(`<h3>Embargoed Locations:</h3>`);
    out.push(``);
    out.push(`<p><strong>Date(s)</strong></p>`);
    out.push(`<p>${escapeHtml(dateRange)}</p>`);
    out.push(``);
    out.push(`<p><strong>Location(s):</strong></p>`);
    out.push(``);
  }

  const sections = parseSections(locationsText);
  if (sections.length === 0) {
    out.push(`<ul>`);
    out.push(`<!-- no locations parsed -->`);
    out.push(`</ul>`);
  } else {
    sections.forEach(sec => {
      if (sec.heading) {
        out.push(`<h4>${escapeHtml(sec.heading)}:</h4>`);
      } else if (hasTimes) {
        out.push(`<h4>Locations:</h4>`);
      }
      out.push(`<ul>`);
      sec.items.forEach(item => out.push(`<li>${escapeHtml(item)}</li>`));
      out.push(`</ul>`);
      out.push(``);
    });
  }

  out.push(`<br>`);

  return out.join('\n');
}
