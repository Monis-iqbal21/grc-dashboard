import { useId, useMemo, useRef, useState } from 'react';
import { CircleHelp, Info, Search, X } from 'lucide-react';
import { getRiskSuggestions } from './riskSearch.js';
import { cx } from './riskModel.js';

/**
 * Live search with suggestions, matching production: no Search button, results update as you
 * type, and a dropdown offers fields → operators → values → and/or/not.
 */
export function RiskSearchBar({ value, onChange, matchCount, pending, onOpenHelp, getSuggestions = getRiskSuggestions, label = 'Search risks', placeholder = 'Search — try status = "OPEN", or just a word', visibleLabel, error }) {
  const id = useId();
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = useMemo(() => getSuggestions(value), [value, getSuggestions]);
  const open = focused && !dismissed && Boolean(suggestions?.options.length);
  const listId = `${id}-list`;
  const hintId = `${id}-hint`;

  const update = (next) => { onChange(next); setDismissed(false); setActive(-1); };
  const choose = (option) => {
    update(value.slice(0, suggestions.from) + option.insert);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      if (open) { event.preventDefault(); setDismissed(true); }
      else if (value) { event.preventDefault(); update(''); }
      return;
    }
    if (!open) {
      if (event.key === 'ArrowDown' && suggestions?.options.length) { event.preventDefault(); setDismissed(false); setActive(0); }
      return;
    }
    const count = suggestions.options.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((cur) => (event.key === 'ArrowDown' ? (cur + 1 >= count ? 0 : cur + 1) : (cur <= 0 ? count - 1 : cur - 1)));
    } else if ((event.key === 'Enter' || event.key === 'Tab') && active >= 0) {
      event.preventDefault();
      choose(suggestions.options[active]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      setDismissed(true);
    }
  };

  const activeIndex = active >= (suggestions?.options.length ?? 0) ? -1 : active;

  return (
    <div className="rk-search-block">
      {visibleLabel && <label className="rk-search-label" htmlFor={`${id}-input`}>{visibleLabel}</label>}
      <div className={cx('rk-search', pending && 'is-pending', error && 'has-error', focused && 'is-focused')}>
        <Search size={15} aria-hidden="true" />
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-label={visibleLabel ? undefined : label}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-describedby={pending || error ? hintId : undefined}
          aria-invalid={error ? 'true' : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(e) => update(e.target.value)}
          onFocus={() => { setFocused(true); setDismissed(false); }}
          onBlur={() => { setFocused(false); setActive(-1); }}
          onKeyDown={onKeyDown}
        />
        {value && (
          <>
            <span className="rk-search-count" aria-live="polite">{pending ? 'Keep typing' : error ? 'Check search' : `${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`}</span>
            <button type="button" className="rk-icon-button" aria-label="Clear search" title="Clear search" onClick={() => { update(''); inputRef.current?.focus(); }}><X size={14} aria-hidden="true" /></button>
          </>
        )}
        <button type="button" className="rk-icon-button" aria-label="How to search" title="How to search" onClick={onOpenHelp}><CircleHelp size={16} aria-hidden="true" /></button>

        {open && (
          <div className="rk-suggestions" onMouseDown={(e) => e.preventDefault()}>
            <span className="rk-suggestions-heading" id={`${listId}-heading`}>{suggestions.heading}</span>
            <ul id={listId} role="listbox" aria-labelledby={`${listId}-heading`}>
              {suggestions.options.map((option, index) => (
                <li key={option.value} id={`${listId}-${index}`} role="option" aria-selected={index === activeIndex}
                  className={cx(index === activeIndex && 'is-active', `rk-suggestion--${suggestions.kind}`)}
                  onMouseMove={() => setActive(index)} onClick={() => choose(option)}>
                  <code>{option.value}</code>
                  <span>{option.label}</span>
                </li>
              ))}
            </ul>
            <span className="rk-suggestions-hint"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to pick · <kbd>Esc</kbd> to close</span>
          </div>
        )}
      </div>
      {pending && <p className="rk-search-hint" id={hintId}><Info size={13} aria-hidden="true" />{pending} Showing results for the last complete search.</p>}
      {!pending && error && <p className="rk-search-hint rk-search-hint--error" id={hintId}><Info size={13} aria-hidden="true" />{error}</p>}
    </div>
  );
}
