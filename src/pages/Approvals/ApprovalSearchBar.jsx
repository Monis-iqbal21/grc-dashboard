import { useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleHelp, Search, X } from 'lucide-react';
import { approvalSearchFields, approvalSearchHelp } from '../../data/approvalsData.js';
import { getSuggestions } from './approvalSearch.js';
import { cx } from './approvalModel.js';
import { ApprovalModal } from './ApprovalUi.jsx';

export function ApprovalSearchBar({ value, onChange, matchCount, error, onOpenHelp }) {
  const id = useId();
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = useMemo(() => getSuggestions(value), [value]);
  const open = focused && !dismissed && Boolean(suggestions?.options.length);
  const listId = `${id}-list`;
  const errorId = `${id}-error`;

  const update = (next) => {
    onChange(next);
    setDismissed(false);
    setActive(-1);
  };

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
      if (open) {
        event.preventDefault();
        setDismissed(true);
      } else if (value) {
        event.preventDefault();
        update('');
      }
      return;
    }
    if (!open) {
      if (event.key === 'ArrowDown' && suggestions?.options.length) {
        event.preventDefault();
        setDismissed(false);
        setActive(0);
      }
      return;
    }
    const count = suggestions.options.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => (event.key === 'ArrowDown'
        ? (current + 1 >= count ? 0 : current + 1)
        : (current <= 0 ? count - 1 : current - 1)));
    } else if ((event.key === 'Enter' || event.key === 'Tab') && active >= 0) {
      event.preventDefault();
      choose(suggestions.options[active]);
    } else if (event.key === 'Enter') {
      setDismissed(true);
    }
  };

  const activeIndex = active >= (suggestions?.options.length ?? 0) ? -1 : active;

  return (
    <div className="apr-search-block">
      <div className={cx('apr-search', error && 'has-error', focused && 'is-focused')}>
        <Search size={17} aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-label="Search approvals"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={'Search approvals — try approver = "Fatima" or due_date overdue'}
          value={value}
          onChange={(event) => update(event.target.value)}
          onFocus={() => { setFocused(true); setDismissed(false); }}
          onBlur={() => { setFocused(false); setActive(-1); }}
          onKeyDown={onKeyDown}
        />
        {value && (
          <>
            <span className="apr-search-count" aria-live="polite">{error ? 'Check query' : `${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`}</span>
            <button className="apr-search-clear" type="button" aria-label="Clear search" data-tip="Clear search" onClick={() => { update(''); inputRef.current?.focus(); }}>
              <X size={14} aria-hidden="true" />
            </button>
          </>
        )}
        <span className="apr-search-divider" aria-hidden="true" />
        <button className="apr-search-help" type="button" aria-label="How to search" data-tip="How to search" onClick={onOpenHelp}>
          <CircleHelp size={16} aria-hidden="true" />
        </button>

        {open && (
          <div className="apr-suggestions" onMouseDown={(event) => event.preventDefault()}>
            <span className="apr-suggestions-heading" id={`${listId}-heading`}>{suggestions.heading}</span>
            <ul id={listId} role="listbox" aria-labelledby={`${listId}-heading`}>
              {suggestions.options.map((option, index) => (
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={cx(index === activeIndex && 'is-active', `apr-suggestion--${suggestions.kind}`)}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(option)}
                >
                  <code>{option.value}</code>
                  <span>{option.label}</span>
                </li>
              ))}
            </ul>
            <span className="apr-suggestions-hint"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to pick · <kbd>Esc</kbd> to close</span>
          </div>
        )}
      </div>
      {error && <p className="apr-search-error" id={errorId} role="alert"><CircleAlert size={14} aria-hidden="true" />{error}</p>}
    </div>
  );
}

export function ApprovalSearchHelp({ onClose, onUseExample }) {
  const { examples, symbols, dates, combining } = approvalSearchHelp;
  return (
    <ApprovalModal title="How to search" eyebrow="Approvals search" size="lg" onClose={onClose}>
      <div className="apr-help">
        <p className="apr-help-intro">
          A search is a <strong>field</strong>, a <strong>symbol</strong> and a <strong>value</strong> — <code>criticality = &quot;critical&quot;</code>.
          Text goes in quotes, as it would in a database query; numbers and dates do not (<code>impact &gt;= 4</code>, <code>review_date overdue</code>).
          Type a word on its own to search names and descriptions instead. Picking more than one value in a filter writes <code>in ( … )</code>, which matches any of them.
          Every search stays inside your organisation automatically.
        </p>

        <section className="apr-help-section" aria-labelledby="apr-help-try">
          <h3 id="apr-help-try">Approvals — try one</h3>
          <div className="apr-help-examples">
            {examples.map((example) => (
              <button key={example} type="button" onClick={() => onUseExample(example)}>
                <code>{example}</code><span>Use</span>
              </button>
            ))}
          </div>
        </section>

        <section className="apr-help-section" aria-labelledby="apr-help-symbols">
          <h3 id="apr-help-symbols">Symbols</h3>
          <div className="apr-help-table-wrap">
            <table className="apr-help-table">
              <thead><tr><th scope="col">Symbol</th><th scope="col">Means</th><th scope="col">Example</th></tr></thead>
              <tbody>{symbols.map(([symbol, meaning, example]) => <tr key={symbol}><td><code>{symbol}</code></td><td>{meaning}</td><td><code>{example}</code></td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <div className="apr-help-columns">
          <section className="apr-help-section" aria-labelledby="apr-help-dates">
            <h3 id="apr-help-dates">Dates</h3>
            <div className="apr-help-table-wrap">
              <table className="apr-help-table">
                <thead><tr><th scope="col">Type this</th><th scope="col">Finds</th></tr></thead>
                <tbody>{dates.map(([keyword, meaning]) => <tr key={keyword}><td><code>{keyword}</code></td><td>{meaning}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
          <section className="apr-help-section" aria-labelledby="apr-help-combining">
            <h3 id="apr-help-combining">Combining</h3>
            <div className="apr-help-table-wrap">
              <table className="apr-help-table">
                <thead><tr><th scope="col">Example</th><th scope="col">Means</th></tr></thead>
                <tbody>{combining.map(([example, meaning]) => <tr key={example}><td><code>{example}</code></td><td>{meaning}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="apr-help-section" aria-labelledby="apr-help-fields">
          <h3 id="apr-help-fields">Fields in Approvals</h3>
          <div className="apr-help-table-wrap">
            <table className="apr-help-table">
              <thead><tr><th scope="col">Field</th><th scope="col">Label</th><th scope="col">Type / values</th></tr></thead>
              <tbody>{approvalSearchFields.map((field) => <tr key={field.key}><td><code>{field.key}</code></td><td>{field.label}</td><td>{field.display}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <p className="apr-prototype-note">Searches run against the local sample requests only. Dates are calculated as of 24 Nov 2026, the day the production snapshot was audited.</p>
      </div>
    </ApprovalModal>
  );
}
