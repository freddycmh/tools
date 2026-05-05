import { SectionLabel, Breadcrumb, PageTitle } from './ui.jsx';

function ToolCard({ active, disabled, tag, tagSoon, icon, name, desc, arrow, onClick }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={
        "group relative overflow-hidden flex flex-col gap-3.5 min-h-[180px] " +
        "bg-surface border rounded-lg p-6 transition-all duration-200 " +
        (disabled
          ? "cursor-not-allowed opacity-50 border-line"
          : "cursor-pointer border-line hover:-translate-y-0.5 " +
            (active ? "hover:border-accent/40" : "hover:border-line-strong"))
      }
    >
      {!disabled && (
        <span className="absolute inset-0 card-glow opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      )}
      {tag && (
        <span
          className={
            "absolute top-4 right-4 font-mono text-[9px] tracking-[0.12em] uppercase px-2 py-[3px] " +
            "rounded-[3px] font-semibold border " +
            (tagSoon
              ? "bg-surface-2 text-muted border-line"
              : "bg-accent/10 text-accent border-accent/20")
          }
        >
          {tag}
        </span>
      )}
      <div
        className={
          "w-10 h-10 rounded-lg flex items-center justify-center font-mono text-base font-semibold border " +
          (active
            ? "bg-accent/10 border-accent/30 text-accent"
            : "bg-surface-2 border-line " + (disabled ? "text-muted" : "text-accent"))
        }
      >
        {icon}
      </div>
      <h2 className="font-display text-[22px] font-normal text-ink m-0 tracking-tight">{name}</h2>
      <p className="text-[13px] text-ink-dim leading-[1.5] m-0">{desc}</p>
      <div
        className={
          "mt-auto font-mono text-[11px] tracking-[0.1em] uppercase transition-colors duration-150 flex items-center gap-1.5 " +
          (disabled ? "text-muted-dim" : "text-muted group-hover:text-accent")
        }
      >
        {arrow}
      </div>
    </div>
  );
}

export default function Home({ navigate }) {
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-20 sm:pb-24">
      <div className="mb-12">
        <Breadcrumb>
          Workspace <span className="text-muted-dim">/</span> Tools
        </Breadcrumb>
        <PageTitle>
          Internal <em className="italic text-accent">tools</em>,<br />built for the work.
        </PageTitle>
        <p className="text-ink-dim text-base max-w-[640px] leading-[1.55]">
          A growing collection of utilities to speed up repetitive tasks. Pick a tool below to get started.
        </p>
      </div>

      <SectionLabel>Available</SectionLabel>
      <div className="grid gap-4 mb-12 grid-cols-1 sm:[grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
        <ToolCard
          active
          tag="Active"
          icon="C"
          name="Cons Embargo"
          desc="Paste construction embargo text from PDFs and generate formatted HTML blocks ready to drop into embargoes.shtml."
          arrow="Open tool →"
          onClick={() => navigate('cons-embargo')}
        />
        <ToolCard
          active
          tag="Active"
          icon="P"
          name="Press Release"
          desc="Convert plain-text press releases into the NYC DOT .shtml template with auto title-casing, speaker attribution bolding, and a live preview."
          arrow="Open tool →"
          onClick={() => navigate('press-release')}
        />
      </div>

      <SectionLabel>Coming soon</SectionLabel>
      <div className="grid gap-4 mb-12 grid-cols-1 sm:[grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
        {[0, 1].map(i => (
          <ToolCard
            key={i}
            disabled
            tag="Soon"
            tagSoon
            icon="+"
            name="New Tool"
            desc="Placeholder card — future tools will appear here as you add them."
            arrow="—"
          />
        ))}
      </div>
    </div>
  );
}
