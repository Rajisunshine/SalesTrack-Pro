import React, { useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS } from '../data/translations';

export default function LanguageDropdown({ lang, onChange, label = 'Language' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="px-2.5 py-1 rounded-lg bg-white border border-[#F2A36F]/50 text-xs font-semibold text-[#2B1F24] hover:bg-[#FFF7F2] flex items-center gap-1.5 shadow-sm"
      >
        <span>{label}</span>
        <span className="text-[10px] text-[#873B5D]">▾</span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white border border-[#F2A36F]/40 shadow-xl py-1 z-50 text-xs"
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = opt.code === lang;
            return (
              <li key={opt.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt.code, opt.label);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between transition ${
                    active
                      ? 'bg-[#FFF7F2] text-[#873B5D] font-bold'
                      : 'text-[#2B1F24] hover:bg-[#FFF7F2] font-medium'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <span className="text-[#E66B72]">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
