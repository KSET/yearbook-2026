import React, { useState } from 'react';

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

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark fixed-top px-3">
      <span className="navbar-brand py-0" onClick={onHome} style={{ cursor: 'pointer' }}>
        KSET Yearbook
      </span>

      <div className="collapse navbar-collapse" id="navbarNav">
        <ul className="navbar-nav me-auto">
          <li className="nav-item">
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

          {selectedYear && (
            <>
              <li className="nav-item">
                <span className="nav-link disabled" style={{ cursor: 'default' }}>
                  Generacija {selectedYear}
                </span>
              </li>
              {sectionsFor(sections[selectedYear]).map((section) => (
                <li className="nav-item" key={section.slug}>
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

        <div className="navbar-nav">
          <span className="navbar-text">&copy; Fotosekcija KSET</span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
