export function Breadcrumb({ children }) {
  return (
    <div className="font-mono text-[11px] tracking-[0.08em] text-muted uppercase mb-3.5 flex items-center gap-2">
      {children}
    </div>
  );
}

export function PageTitle({ children }) {
  return (
    <h1 className="font-display font-normal text-[38px] sm:text-[52px] tracking-tight m-0 mb-3 leading-[1.05]">
      {children}
    </h1>
  );
}

export function SectionLabel({ children }) {
  return (
    <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted mb-[18px] flex items-center gap-3">
      {children}
      <span className="flex-1 h-px bg-gradient-to-r from-line to-transparent" />
    </div>
  );
}

export function Button({ primary, children, ...rest }) {
  const base =
    "font-sans text-[13px] font-medium px-[18px] py-2.5 rounded-[5px] border cursor-pointer transition-all duration-150";
  const cls = primary
    ? base + " bg-accent text-[#051612] border-accent font-semibold hover:bg-[#7ff0dd] hover:border-[#7ff0dd]"
    : base + " bg-surface-2 text-ink border-line-strong hover:border-accent hover:text-accent";
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}
