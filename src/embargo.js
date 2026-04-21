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

export function parseSections(text) {
  if (!text || !text.trim()) return [];
  const lines = text.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const cleaned = line.replace(/^[\u2022\u25CF\u25E6\u25CB\u2219\u00B7\-*]\s*/, '').trim();
    if (!cleaned) continue;

    const isHeading = /:\s*$/.test(line) && !/^[\u2022\u25CF\u25E6\u25CB\u2219\u00B7\-*]/.test(line);

    if (isHeading) {
      current = { heading: cleaned.replace(/:\s*$/, ''), items: [] };
      sections.push(current);
    } else {
      if (!current) {
        current = { heading: '', items: [] };
        sections.push(current);
      }
      current.items.push(cleaned);
    }
  }
  return sections;
}

export function parseRaw(text) {
  const result = { title: '', dateRange: '', locationsText: '' };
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

  let locStart = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/Embargoed Locations:/i.test(lines[i])) {
      locStart = i + 1;
      break;
    }
  }

  if (locStart >= 0) {
    const locLines = lines.slice(locStart)
      .filter(l => !/^Embargo(ed)? Dates? ?(& Times)?:?/i.test(l))
      .filter(l => !/^Date\(s\):?\s*$/i.test(l))
      .filter(l => !l.match(/^(?:Sun|Mon|Tues?|Wed|Thurs?|Fri|Satur)(?:day)?,\s+[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?\s*(?:\([^)]+\))?\s*\d{4}\s*[\u2013-]/i));
    result.locationsText = locLines.join('\n').trim();
  }

  return result;
}

export function buildHtml(data) {
  const { title, dateRange, locationsText } = data;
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
  out.push(`<p>To apply for a waiver, please email <a href="mailto:specialevents@dot.nyc.gov">specialevents@dot.nyc.gov.</a> In the`);
  out.push(`  subject line include <strong>\u201Cevent name / waiver request\u201D.</strong> In the body of your email, please describe in`);
  out.push(`  detail the scope and timeline of work and attach any relevant drawings. If you have any questions, please contact the`);
  out.push(`  <strong>Office of Special Events: (212) 839-6620</strong>`);
  out.push(`</p>`);
  out.push(``);
  out.push(`<h3>Embargoed Locations:</h3>`);
  out.push(``);
  out.push(`<p><strong>Date(s)</strong></p>`);
  out.push(`<p>${escapeHtml(dateRange)}</p>`);
  out.push(``);
  out.push(`<p><strong>Location(s):</strong></p>`);
  out.push(``);

  const sections = parseSections(locationsText);
  if (sections.length === 0) {
    out.push(`<ul>`);
    out.push(`<!-- no locations parsed -->`);
    out.push(`</ul>`);
  } else {
    sections.forEach(sec => {
      if (sec.heading) {
        out.push(`<h4>${escapeHtml(sec.heading)}:</h4>`);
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
