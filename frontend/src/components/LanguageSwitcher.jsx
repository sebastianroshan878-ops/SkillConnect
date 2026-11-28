import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageSwitcher({ className = '' }) {
  const { language, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const languageOptions = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' }
  ];

  const currentOption = languageOptions.find((o) => o.code === language) || languageOptions[0];

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Select Language"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/95 dark:bg-[#111827]/95 hover:bg-slate-100 dark:hover:bg-[#151F32] border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-sm transition-all focus:outline-none"
      >
        <Globe className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
        <span className="text-[11px] font-bold">{currentOption.native}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 py-1.5 bg-white/98 dark:bg-[#111827]/98 backdrop-blur-xl rounded-2xl border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-xl z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Select Language
          </div>
          {languageOptions.map((opt) => {
            const isSelected = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLanguage(opt.code);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition ${
                  isSelected
                    ? 'text-[#0071E3] dark:text-[#2997FF] font-semibold bg-blue-50/70 dark:bg-blue-950/40'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex flex-col text-left">
                  <span className="font-semibold">{opt.native}</span>
                  <span className="text-[10px] text-slate-400">{opt.label}</span>
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-[#0071E3] dark:bg-[#2997FF] shadow-apple-sm" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

