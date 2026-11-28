import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Laptop, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSwitcher({ className = '' }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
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

  const options = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'system', label: 'Auto', icon: Laptop },
    { id: 'dark', label: 'Dark', icon: Moon }
  ];

  const currentOption = options.find((opt) => opt.id === theme) || options[1];
  const CurrentIcon = currentOption.icon;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Segmented theme toggle button matching Image 2 */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle theme"
        aria-haspopup="true"
        aria-expanded={isOpen}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/95 dark:bg-[#111827]/95 hover:bg-slate-100 dark:hover:bg-[#151F32] border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-sm transition-all focus:outline-none"
      >
        <Sun className={`w-3.5 h-3.5 ${resolvedTheme === 'light' ? 'text-[#0071E3] dark:text-[#2997FF]' : 'text-slate-400'}`} />
        <span className="capitalize text-[11px] font-bold tracking-tight">{currentOption.label}</span>
        <Moon className={`w-3.5 h-3.5 ${resolvedTheme === 'dark' ? 'text-[#0071E3] dark:text-[#2997FF]' : 'text-slate-400'}`} />
      </button>

      {/* Dropdown Menu (Exact Image 2 Dropdown Styling) */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-40 py-2 bg-white/98 dark:bg-[#111827]/98 backdrop-blur-xl rounded-2xl border border-slate-200/90 dark:border-[#1F2E45] shadow-apple-xl z-50 animate-in fade-in zoom-in-95 duration-100">
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTheme(opt.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition ${
                  isSelected
                    ? 'text-[#0071E3] dark:text-[#2997FF] font-semibold bg-blue-50/70 dark:bg-blue-950/40'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{opt.label}</span>
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-[#0071E3] dark:bg-[#2997FF] shadow-apple-sm"></span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
