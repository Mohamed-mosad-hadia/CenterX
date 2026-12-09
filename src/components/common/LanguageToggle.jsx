import translateIcon from '../../assets/translate.png';

export default function LanguageToggle({ lang, onToggle }) {
  const label = lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';
  return <button type="button" className="language-toggle" onClick={onToggle} aria-label={label} title={label}>
    <img src={translateIcon} alt="" width="20" height="20" />
  </button>;
}
