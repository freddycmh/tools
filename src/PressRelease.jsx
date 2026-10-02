import { useState, useMemo, useEffect } from 'react';
import {
  parseRelease,
  buildSHTML,
  syntaxHighlightSHTML,
  buildPreview,
  EXAMPLE_RELEASE,
} from './press-release.js';

export default function PressRelease({ navigate, toast }) {
  const [input, setInput] = useState('');
  const [tab, setTab] = useState('code');
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseRelease(input), [input]);
  const { shtml, totalBolded } = useMemo(
    () => (parsed ? buildSHTML(parsed) : { shtml: '', totalBolded: 0 }),
    [parsed]
  );
  const highlighted = useMemo(() => (shtml ? syntaxHighlightSHTML(shtml) : ''), [shtml]);
  const preview = useMemo(() => (parsed ? buildPreview(parsed) : ''), [parsed]);

  const pills = useMemo(() => {
    if (!parsed) return [];
    const arr = [];
    arr.push(
      parsed.date
        ? { cls: 'ok', text: `Date: ${parsed.date}` }
        : { cls: 'warn', text: 'No date detected' }
    );
    arr.push(
      parsed.headline
        ? { cls: 'ok', text: 'Headline found' }
        : { cls: 'warn', text: 'No all-caps headline found' }
    );
    arr.push(
      parsed.subtitles.length
        ? { cls: 'ok', text: `${parsed.subtitles.length} subtitle${parsed.subtitles.length === 1 ? '' : 's'} captured` }
        : { cls: 'warn', text: 'No subtitle (will be omitted)' }
    );
    arr.push({
      cls: 'accent',
      text: `${parsed.body.length} body paragraph${parsed.body.length === 1 ? '' : 's'}`,
    });
    if (totalBolded > 0) {
      arr.push({
        cls: 'accent',
        text: `${totalBolded} speaker attribution${totalBolded === 1 ? '' : 's'} bolded`,
      });
    }
    return arr;
  }, [parsed, totalBolded]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    if (!shtml) return;
    try {
      await navigator.clipboard.writeText(shtml);
      setCopied(true);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shtml;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
    }
  };

  const onLoadExample = () => {
    setInput(EXAMPLE_RELEASE);
    if (toast) toast('Example loaded');
  };

  const onClear = () => setInput('');

  const hasOutput = Boolean(input.trim()) && Boolean(shtml);

  return (
    <div className="pr-page">
      <div className="pr-app">
        <div className="pr-crumb">
          <a
            onClick={(e) => { e.preventDefault(); navigate('home'); }}
            href="#/home"
          >
            ← Home
          </a>
        </div>

        <div className="pr-masthead">
          <div className="pr-masthead-left">
            <div className="pr-eyebrow">NYC DOT · Internal Tool · v1</div>
            <h1 className="pr-h1">Press Release <em>Converter</em></h1>
          </div>
          <div className="pr-masthead-right">
            <div><span className="pr-key">input</span>  <span className="pr-sep">→</span>  plain-text release</div>
            <div><span className="pr-key">output</span> <span className="pr-sep">→</span>  .shtml in template</div>
          </div>
        </div>

        <div className="pr-workspace">
          <div className="pr-panel">
            <div className="pr-panel-header">
              <div className="pr-panel-title">
                <span className="pr-dot" />Paste press release
              </div>
              <div className="pr-panel-actions">
                <button className="pr-btn" onClick={onLoadExample}>Load example</button>
                <button className="pr-btn" onClick={onClear}>Clear</button>
              </div>
            </div>
            <div className="pr-input-wrap">
              <textarea
                className="pr-input"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the full press release text here — including the FOR IMMEDIATE RELEASE line, the headline in ALL CAPS, the subtitle, body, and the ### marker. Email footer stuff after ### will be stripped automatically."
              />
            </div>
          </div>

          <div className="pr-panel">
            <div className="pr-panel-header">
              <div className="pr-panel-title">
                <span className="pr-dot" />
                <span className="pr-tabs">
                  <button
                    className={`pr-tab ${tab === 'code' ? 'active' : ''}`}
                    onClick={() => setTab('code')}
                  >
                    HTML
                  </button>
                  <button
                    className={`pr-tab ${tab === 'preview' ? 'active' : ''}`}
                    onClick={() => setTab('preview')}
                  >
                    Preview
                  </button>
                </span>
              </div>
              <div className="pr-panel-actions">
                <button
                  className={`pr-btn primary ${copied ? 'copied' : ''}`}
                  onClick={onCopy}
                >
                  {copied ? '✓ Copied' : 'Copy HTML'}
                </button>
              </div>
            </div>

            {tab === 'code' ? (
              <div className="pr-output-wrap">
                {hasOutput ? (
                  <pre
                    className="pr-output-code"
                    dangerouslySetInnerHTML={{ __html: highlighted }}
                  />
                ) : (
                  <div className="pr-output-empty">
                    Paste a press release on the left to generate the HTML.
                  </div>
                )}
              </div>
            ) : (
              <div
                className="pr-preview-wrap"
                dangerouslySetInnerHTML={{ __html: preview }}
              />
            )}
          </div>
        </div>

        <div className="pr-status">
          {pills.map((p, i) => (
            <span key={i} className={`pr-pill ${p.cls}`}>{p.text}</span>
          ))}
        </div>

        <div className="pr-checklist">
          <h3>Before you publish — manual review</h3>
          <ul>
            <li><strong>Hyperlinks.</strong> Add any <code>&lt;a href=...&gt;</code> tags (e.g. project page links, nyc.gov references) — the converter does not add them.</li>
            <li><strong>Verify speaker attributions.</strong> Names bolded automatically are highlighted in the HTML view. Double-check each one.</li>
            <li><strong>Update the filename</strong> to match the release (e.g. <code>pr2026/work-zone-awareness.shtml</code>) when saving.</li>
            <li><strong>Check the subtitle.</strong> If your release has no italic subtitle line, delete the centered <code>&lt;em&gt;</code> paragraph from the output.</li>
            <li><strong>Scan for stray curly quotes</strong> that may need straightening or vice-versa, depending on CMS rules.</li>
            <li><strong>Validate SSI includes</strong> render correctly on staging before pushing to production.</li>
          </ul>
        </div>

        <footer className="pr-footer">
          <div>NYC DOT Press Release Converter</div>
          <div>Template version tracks the <span className="pr-footer-em">pr2026</span> SSI layout.</div>
        </footer>
      </div>
    </div>
  );
}
