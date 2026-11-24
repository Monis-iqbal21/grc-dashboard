import { Check, KeyRound, Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '../../theme/useTheme.js';
import './Settings.css';

const themeOptions = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

function SettingsSection({ id, icon: Icon, title, description, children }) {
  return (
    <section className="settings-section" aria-labelledby={id}>
      <span className="settings-section-icon" aria-hidden="true"><Icon size={17} /></span>
      <div className="settings-section-copy">
        <h2 id={id}>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="settings-section-control">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="settings-page">
      <SettingsSection
        id="settings-change-password"
        icon={KeyRound}
        title="Change password"
        description="Update the password you use to sign in to NVector."
      >
        <button className="settings-action" type="button" disabled aria-describedby="settings-password-note">
          Change password
        </button>
        <small id="settings-password-note">Requires a connected backend.</small>
      </SettingsSection>

      <SettingsSection
        id="settings-appearance"
        icon={Palette}
        title="Appearance"
        description="Customize how NVector looks across your workspace."
      >
        <fieldset className="theme-toggle">
          <legend className="settings-visually-hidden">Theme</legend>
          {themeOptions.map(({ value, label, icon: Icon }) => {
            const selected = theme === value;
            return (
              <label key={value} className={`theme-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="nvector-theme"
                  value={value}
                  checked={selected}
                  aria-label={`${label} mode`}
                  onChange={() => setTheme(value)}
                />
                <span className="theme-option-face">
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                  <Check className="theme-option-check" size={14} aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </fieldset>
      </SettingsSection>
    </div>
  );
}
