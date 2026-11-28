import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowRight, Loader2, Tag, Briefcase, Layers, Sparkles, X, MapPin } from 'lucide-react';

/**
 * SmartSearchBar
 * High-performance, YouTube/Google-inspired live autocomplete search bar
 * with debouncing, keyboard navigation, matching character highlights, and Apple styling.
 */
export default function SmartSearchBar({
  initialValue = '',
  onSelectSuggestion,
  onSubmitSearch,
  locationSelector = null,
  placeholder = 'Search services, professions (e.g. Electrician, Driver, Plumber, Developer)...',
  className = ''
}) {
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef(null);
  const debounceTimer = useRef(null);

  // Sync initial value when changed externally
  useEffect(() => {
    setQuery(initialValue || '');
  }, [initialValue]);

  // Click outside listener
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch live autocomplete suggestions
  const fetchSuggestions = (text) => {
    const clean = text.trim();
    if (!clean) {
      setSuggestions([]);
      setIsOpen(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`/api/customer/autocomplete?q=${encodeURIComponent(clean)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions);
          setIsOpen(true);
        } else {
          setSuggestions([]);
        }
      })
      .catch((err) => {
        console.error('Autocomplete fetch error:', err);
        setSuggestions([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setSelectedIndex(-1);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 200);
  };

  const handleSelect = (item) => {
    const text = item.label || item.title || '';
    setQuery(text);
    setIsOpen(false);
    if (onSelectSuggestion) {
      onSelectSuggestion(item);
    } else if (onSubmitSearch) {
      onSubmitSearch(text, item);
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        e.preventDefault();
        handleSelect(suggestions[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    setIsOpen(false);
    if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
      handleSelect(suggestions[selectedIndex]);
    } else if (onSubmitSearch) {
      onSubmitSearch(query);
    }
  };

  // Helper to highlight matching characters
  const renderHighlighted = (label, queryText) => {
    if (!queryText.trim()) return label;
    const regex = new RegExp(`(${queryText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = label.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <span
          key={index}
          className="font-extrabold text-purple-300 underline decoration-purple-500/50"
        >
          {part}
        </span>
      ) : (
        <span key={index}>{part}</span>
      )
    );
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'location':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-500/30">
            Location
          </span>
        );
      case 'category':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-950/60 text-purple-300 border border-purple-500/30">
            Category
          </span>
        );
      case 'profession':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-950/60 text-indigo-300 border border-indigo-500/30">
            Profession
          </span>
        );
      case 'subcategory':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-950/60 text-violet-300 border border-violet-500/30">
            Specialty
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-500/30">
            Skill
          </span>
        );
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Pill Container */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#13121F]/90 backdrop-blur-xl rounded-full shadow-[0_0_35px_-5px_rgba(147,51,234,0.2)] border border-purple-500/25 p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0 transition-all hover:border-purple-500/50 focus-within:ring-2 focus-within:ring-purple-500/40 focus-within:border-purple-400"
      >
        {/* Search Query Input */}
        <div className="flex-1 flex items-center gap-3 px-3 sm:px-4 py-1.5">
          {loading ? (
            <Loader2 className="w-4 h-4 text-purple-400 animate-spin shrink-0" />
          ) : (
            <Search className="w-4 h-4 text-purple-400/70 shrink-0" />
          )}
          <input
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={() => {
              if (query.trim() && suggestions.length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full bg-transparent border-none text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setIsOpen(false);
              }}
              className="p-1 rounded-full text-slate-400 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Optional Location Selector Slot */}
        {locationSelector && (
          <>
            <div className="hidden sm:block w-[1px] h-7 bg-purple-500/20 my-auto" />
            <div className="relative px-2 sm:px-3 py-1 sm:py-0">{locationSelector}</div>
          </>
        )}

        {/* Purple SaaS Search Action Button */}
        <button
          type="submit"
          className="btn-purple-glow text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          <span>Search</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Live Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-[#13121F]/98 backdrop-blur-2xl rounded-3xl border border-purple-500/25 shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-2 max-h-80 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
          {suggestions.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400 dark:text-slate-500">
              No matching categories or professions found for "{query}".
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Suggestions ({suggestions.length})</span>
                <span className="text-[9px] font-normal normal-case">Use ↑ ↓ and Enter</span>
              </div>
              {suggestions.map((item, index) => {
                const isSelected = selectedIndex === index;
                return (
                  <div
                    key={`${item.type}-${item.label || item.title}-${index}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`px-3.5 py-2.5 rounded-2xl cursor-pointer flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-slate-950 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#0071E3] text-white shadow-apple-sm'
                            : 'bg-slate-100 dark:bg-[#151F32] text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.type === 'location' ? (
                          <MapPin className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                        ) : item.type === 'category' ? (
                          <Layers className="w-3.5 h-3.5" />
                        ) : item.type === 'profession' ? (
                          <Briefcase className="w-3.5 h-3.5" />
                        ) : item.type === 'subcategory' ? (
                          <Tag className="w-3.5 h-3.5" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-semibold truncate">
                          {renderHighlighted(item.label || item.title || '', query)}
                        </div>
                        {item.type === 'location' ? (
                          <div className="text-[10px] text-emerald-500 dark:text-emerald-400 truncate">
                            Verified Provider Location
                          </div>
                        ) : item.categoryName && item.categoryName !== (item.label || item.title) ? (
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            Under {item.categoryName}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="shrink-0 pl-2">{getTypeBadge(item.type)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

