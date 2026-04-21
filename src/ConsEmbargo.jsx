import { useState, useMemo } from 'react';
import { parseRaw, buildHtml, syntaxHighlight } from './embargo.js';
import { Breadcrumb, PageTitle, Button } from './ui.jsx';

export default function ConsEmbargo({ navigate, toast }) {
  const [raw, setRaw] = useState('');
  const [rawHtml, setRawHtml] = useState('');

  const highlighted = useMemo(() => (rawHtml ? syntaxHighlight(rawHtml) : ''), [rawHtml]);

  const onGenerate = () => {
    if (!raw.trim()) { toast('Paste something first'); return; }
    const data = parseRaw(raw);
    if (!data.title) { toast('Could not find title'); return; }
    setRawHtml(buildHtml(data));
    toast('Generated ✓');
  };

  const onClear = () => {
    setRaw('');
    setRawHtml('');
  };

  const onCopy = async () => {
    if (!rawHtml) { toast('Nothing to copy'); return; }
    try {
      await navigator.clipboard.writeText(rawHtml);
      toast('Copied ✓');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = rawHtml;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('Copied ✓');
    }
  };

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-20 sm:pb-24">
      <div className="mb-12">
        <Breadcrumb>
          <a
            onClick={(e) => { e.preventDefault(); navigate('home'); }}
            className="text-muted cursor-pointer hover:text-accent transition-colors"
          >
            Home
          </a>
          <span className="text-muted-dim">/</span>
          <span>Cons Embargo</span>
        </Breadcrumb>
        <PageTitle>
          Cons <em className="italic text-accent">Embargo</em>
        </PageTitle>
        <p className="text-ink-dim text-base max-w-[640px] leading-[1.55]">
          Paste the event text from the PDF and get a ready-to-use HTML block for embargoes.shtml.
        </p>
      </div>

      <div className="mb-7">
        <label className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted mb-2.5 block">
          Paste event text from PDF
        </label>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Paste the full event text here — title, intro paragraph, date range, embargoed locations..."
          className="w-full bg-surface border border-line-strong text-ink font-mono text-[13px] p-4 rounded-[5px] outline-none min-h-[260px] resize-y leading-[1.6] transition-all focus:border-accent focus:ring-[3px] focus:ring-accent/10"
        />
        <div className="flex gap-2.5 mt-3.5 flex-wrap">
          <Button primary onClick={onGenerate}>Generate HTML →</Button>
          <Button onClick={onClear}>Clear</Button>
        </div>
      </div>

      <div className="mb-7">
        <label className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted mb-2.5 block">
          Output
        </label>
        <div className="relative">
          <button
            onClick={onCopy}
            className="absolute top-2.5 right-2.5 font-sans text-[11px] font-semibold px-3 py-[7px] rounded-[5px] bg-accent text-[#051612] border border-accent cursor-pointer transition-all duration-150 hover:bg-[#7ff0dd] hover:border-[#7ff0dd] z-10"
          >
            Copy
          </button>
          {rawHtml ? (
            <pre
              className="output-code bg-[#050810] border border-line rounded-[5px] font-mono text-[12.5px] leading-[1.7] p-5 whitespace-pre overflow-x-auto text-[#d0d5e0] m-0 min-h-[120px]"
              dangerouslySetInnerHTML={{ __html: highlighted }}
            />
          ) : (
            <pre className="bg-[#050810] border border-line rounded-[5px] font-mono text-[12.5px] leading-[1.7] p-5 whitespace-pre overflow-x-auto text-muted italic m-0 min-h-[120px]">
              Paste above and click Generate.
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
