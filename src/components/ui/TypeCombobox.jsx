import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatTypeLabel } from '../../utils/place';

const normalizeSearchText = (text) => String(text)
  .toLowerCase()
  .replace(/-/g, ' ')
  .trim();

const TypeCombobox = ({
  options,
  value,
  lockedValues = [],
  onChange,
  label = 'Place Type',
  placeholder = 'Search type...'
}) => {
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const orderedOptions = useMemo(() => {
    const selected = new Set(value);
    const normalizedQuery = normalizeSearchText(query);

    return options
      .filter((option) => !selected.has(option))
      .map((option, index) => {
        const labelText = formatTypeLabel(option);
        const searchText = normalizeSearchText(`${option} ${labelText}`);
        const isMatch = normalizedQuery ? searchText.includes(normalizedQuery) : false;
        const startsWithQuery = normalizedQuery ? searchText.startsWith(normalizedQuery) : false;

        return {
          index,
          isMatch,
          label: labelText,
          startsWithQuery,
          value: option
        };
      })
      .sort((left, right) => {
        if (!normalizedQuery) return left.index - right.index;
        if (left.isMatch !== right.isMatch) return left.isMatch ? -1 : 1;
        if (left.startsWithQuery !== right.startsWithQuery) return left.startsWithQuery ? -1 : 1;
        return left.index - right.index;
      });
  }, [options, query, value]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const highlightedIndex = orderedOptions.length > 0
    ? Math.min(activeIndex, orderedOptions.length - 1)
    : -1;

  const selectType = (type) => {
    if (!type || value.includes(type)) return;
    onChange([...value, type]);
    setQuery('');
    setActiveIndex(0);
    setOpen(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const removeType = (type) => {
    if (lockedValues.includes(type)) return;
    onChange(value.filter((selectedType) => selectedType !== type));
    setActiveIndex(0);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      if (open && highlightedIndex >= 0) {
        event.preventDefault();
        selectType(orderedOptions[highlightedIndex].value);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => (
        orderedOptions.length === 0 ? 0 : Math.min(current + 1, orderedOptions.length - 1)
      ));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative space-y-2" ref={rootRef}>
      {label && (
        <label
          className="block text-xs font-bold uppercase tracking-wider text-slate-400"
          onClick={() => inputRef.current?.focus()}
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          'min-h-12 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition-all',
          open && 'border-primary bg-surface ring-4 ring-primary/10'
        )}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="flex flex-wrap items-center gap-2">
          {value.map((type) => {
            const isLocked = lockedValues.includes(type);
            return (
              <span
                key={type}
                className={cn(
                  'inline-flex h-7 items-center gap-1 rounded-full pl-2.5 text-xs font-bold',
                  isLocked ? 'bg-slate-200 text-slate-600 pr-2.5' : 'bg-primary/10 text-primary pr-1'
                )}
              >
                {formatTypeLabel(type)}
                {!isLocked && (
                  <button
                    type="button"
                    className="flex h-5 w-5 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10"
                    onClick={(event) => {
                      event.stopPropagation();
                      removeType(type);
                    }}
                    aria-label={`Remove ${formatTypeLabel(type)}`}
                  >
                    <X size={13} />
                  </button>
                )}
              </span>
            );
          })}
          <div className="flex min-w-[130px] flex-1 items-center gap-2">
            <Search size={16} className="shrink-0 text-slate-400" />
            <input
              ref={inputRef}
              value={query}
              type="text"
              placeholder={value.length === 0 ? placeholder : ''}
              className="h-8 min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              onFocus={() => setOpen(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
                setOpen(true);
              }}
              onKeyDown={handleKeyDown}
            />
          </div>
        </div>
      </div>

      {open && (
        <div
          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-100 bg-surface p-1 shadow-soft"
          role="listbox"
        >
          {orderedOptions.length > 0 ? (
            orderedOptions.map((option, index) => {
              const active = index === highlightedIndex;

              return (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors',
                    active ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-50'
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectType(option.value)}
                  role="option"
                  aria-selected={active}
                >
                  <span>{option.label}</span>
                </button>
              );
            })
          ) : (
            <div className="px-3 py-2 text-sm font-semibold text-slate-400">
              No type options available
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TypeCombobox;
