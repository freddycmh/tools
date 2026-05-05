export default function Navbar({ route, navigate }) {
  const pill = (r, label) => {
    const active = route === r;
    return (
      <a
        key={r}
        onClick={(e) => { e.preventDefault(); navigate(r); }}
        className={
          "font-sans text-[13px] font-medium px-3.5 py-[7px] rounded-[5px] cursor-pointer " +
          "transition-all duration-150 border " +
          (active
            ? "text-accent bg-accent/10 border-accent/20"
            : "text-ink-dim border-transparent hover:text-ink hover:bg-surface")
        }
      >
        {label}
      </a>
    );
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-[16px] bg-bg/70 border-b border-line">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 sm:py-3.5 flex items-center gap-3.5 sm:gap-7">
        <a
          onClick={(e) => { e.preventDefault(); navigate('home'); }}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-accent to-accent-deep flex items-center justify-center font-mono text-[13px] font-bold text-[#041612] shadow-logo-glow">
            D
          </div>
          <div className="font-display text-[18px] tracking-tight text-ink">
            DOT <em className="text-accent italic">Toolkit</em>
          </div>
        </a>
        <div className="w-px h-[18px] bg-line" />
        <div className="flex items-center gap-1 flex-wrap">
          {pill('home', 'Home')}
          {pill('cons-embargo', 'Cons Embargo')}
          {pill('press-release', 'Press Release')}
        </div>
        <div className="ml-auto font-mono text-[11px] text-muted tracking-[0.04em] hidden sm:block">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent mr-1.5 shadow-dot-glow align-middle" />
          Online
        </div>
      </div>
    </nav>
  );
}
