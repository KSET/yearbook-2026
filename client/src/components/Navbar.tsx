import React, { useLayoutEffect, useRef, useState } from 'react';

// Display order and labels for known sections. The sections a year actually has come from
// manifest.json (one per public/static/json/<year>/<section>.json); unknown ones go last.
const SECTION_LABELS: Record<string, string> = {
  bike: 'Bike',
  disco: 'Disco',
  dramska: 'Dramska',
  foto: 'Foto',
  glazbena: 'Glazbena',
  media: 'Media',
  pijandure: 'Pijandure',
  racunarska: 'Računarska',
  tehnicka: 'Tehnička',
  video: 'Video',
};
const SECTION_ORDER = Object.keys(SECTION_LABELS);

function sectionsFor(slugs: string[] | undefined): { slug: string; label: string }[] {
  const rank = (slug: string) => {
    const i = SECTION_ORDER.indexOf(slug);
    return i === -1 ? SECTION_ORDER.length : i;
  };
  return [...(slugs ?? [])]
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map(slug => ({ slug, label: SECTION_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1) }));
}

interface NavbarProps {
  years: string[];
  sections: Record<string, string[]>;
  onSelect: (year: string, section: string) => void;
  onHome: () => void;
  selectedYear?: string;
}

const Navbar: React.FC<NavbarProps> = ({ years, sections, onSelect, onHome, selectedYear }) => {
  const [generacijeOpen, setGeneracijeOpen] = useState(false);
  const [hoveredYear, setHoveredYear] = useState<string | null>(null);

  // The selected year's section links are all-or-nothing: if the window is too narrow to
  // show every one of them, hide the whole row instead of cutting it off mid-word.
  // The copyright works the same way, but it only starts losing room once the sections row
  // is already gone (see flex-shrink in App.css), so it stays visible as long as possible.
  const sectionsRef = useRef<HTMLUListElement>(null);
  const copyrightRef = useRef<HTMLDivElement>(null);
  const [sectionsFit, setSectionsFit] = useState(true);
  const [copyrightFits, setCopyrightFits] = useState(true);
  useLayoutEffect(() => {
    const list = sectionsRef.current;
    const copyright = copyrightRef.current;
    if (!list || !copyright) return;
    // visibility:hidden keeps the layout, so both can still be measured while hidden
    const fits = (el: HTMLElement) => el.scrollWidth <= el.clientWidth + 1;
    const check = () => {
      setSectionsFit(fits(list));
      setCopyrightFits(fits(copyright));
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(list);
    observer.observe(copyright);
    return () => observer.disconnect();
  }, [selectedYear, sections]);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark fixed-top px-3">
      <span className="navbar-brand py-0" onClick={onHome} style={{ cursor: 'pointer' }}>
        KSET Yearbook
      </span>

      <div className="collapse navbar-collapse" id="navbarNav">
        <ul className="navbar-nav me-auto">
          {/* On phones the brand already links home and the year's sections are in the
              Generacije menu, so these extra links are hidden there (see .hide-mobile). */}
          <li className="nav-item hide-mobile">
            <span className="nav-link" onClick={onHome} style={{ cursor: 'pointer' }}>
              Početna stranica
            </span>
          </li>

          <li
            className="nav-item dropdown"
            onMouseEnter={() => setGeneracijeOpen(true)}
            onMouseLeave={() => { setGeneracijeOpen(false); setHoveredYear(null); }}
          >
            <button className="nav-link bg-transparent border-0 dropdown-toggle" style={{ cursor: 'pointer' }}>
              Generacije
            </button>

            {generacijeOpen && years.length > 0 && (
              <ul className="dropdown-menu show" style={{ display: 'block' }}>
                {years.map((year) => (
                  <li
                    className="dropend"
                    key={year}
                    onMouseEnter={() => setHoveredYear(year)}
                  >
                    <button className="dropdown-item dropdown-toggle" style={{ cursor: 'pointer' }}>
                      {year}
                    </button>
                    {hoveredYear === year && (
                      <ul className="dropdown-menu submenu">
                        {sectionsFor(sections[year]).map((section) => (
                          <li key={section.slug}>
                            <button
                              className="dropdown-item"
                              onClick={() => onSelect(year, section.slug)}
                              style={{ cursor: 'pointer' }}
                            >
                              {section.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>

        {/* Own list so it can be measured and hidden as a whole (the Generacije dropdown
            stays outside it, otherwise overflow:hidden would clip the menu). */}
        <ul
          ref={sectionsRef}
          className="navbar-nav year-sections hide-mobile"
          style={{ visibility: sectionsFit ? 'visible' : 'hidden' }}
        >
          {selectedYear && (
            <>
              <li className="nav-item hide-mobile">
                <span className="nav-link disabled" style={{ cursor: 'default' }}>
                  Generacija {selectedYear}
                </span>
              </li>
              {sectionsFor(sections[selectedYear]).map((section) => (
                <li className="nav-item hide-mobile" key={section.slug}>
                  <span
                    className="nav-link"
                    onClick={() => onSelect(selectedYear, section.slug)}
                    style={{ cursor: 'pointer' }}
                  >
                    {section.label}
                  </span>
                </li>
              ))}
            </>
          )}
        </ul>

        <div
          ref={copyrightRef}
          className="navbar-nav navbar-copyright"
          style={{ visibility: copyrightFits ? 'visible' : 'hidden' }}
        >
          <span className="navbar-text">&copy; Fotosekcija KSET</span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
