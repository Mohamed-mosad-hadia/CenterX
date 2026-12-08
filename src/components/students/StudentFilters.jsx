import { t } from '../../i18n/language.js';
import { STAGES } from '../../constants/appConstants.js';
import Icon from '../common/Icon.jsx';

export default function StudentFilters({ filters, groups, view, onFilter, onView }) {
  return (
    <section className="filters-panel" aria-label={t("بحث وتصفية الطلاب")}>
      <div className="search-box"><Icon name="search" /><input value={filters.query} onChange={(event) => onFilter('query', event.target.value)} placeholder={t("ابحث باسم الطالب، رقم الهاتف، اسم المحاضرة، أو تعليق...")} aria-label={t("بحث")} /></div>
      <FilterSelect label={t("المرحلة")} value={filters.stage} onChange={(value) => onFilter('stage', value)}>
        <option value="ALL">{t("جميع المراحل")}</option>{STAGES.map((stage) => <option key={stage} value={stage}>{stage === 'أخرى' ? t("مرحلة أخرى") : t(stage)}</option>)}
      </FilterSelect>
      <FilterSelect label={t("المجموعة")} value={filters.group} onChange={(value) => onFilter('group', value)}>
        <option value="ALL">{t("جميع المجموعات")}</option>{groups.map((group) => <option key={group} value={group}>{group}</option>)}
      </FilterSelect>
      <FilterSelect label={t("الاتصال")} value={filters.callStatus} onChange={(value) => onFilter('callStatus', value)}>
        <option value="ALL">{t("الكل")}</option><option value="RECENT">{t("متابعة حديثة (≤ 3 أيام)")}</option><option value="MEDIUM">{t("متابعة مقبولة (4-7 أيام)")}</option><option value="LATE">{t("متأخر (> 7 أيام)")}</option><option value="NEVER">{t("لم يتم الاتصال به")}</option>
      </FilterSelect>
      <FilterSelect label={t("ترتيب")} value={filters.sort} onChange={(value) => onFilter('sort', value)}>
        <option value="call_asc">{t("الأقدم اتصالاً أولاً")}</option><option value="call_desc">{t("الأحدث اتصالاً أولاً")}</option><option value="name_asc">{t("الاسم (أ - ي)")}</option><option value="lectures_desc">{t("الأكثر إنجازاً")}</option>
      </FilterSelect>
      <div className="view-switcher" aria-label={t("نمط العرض")}>
        <button className={view === 'cards' ? 'active' : ''} onClick={() => onView('cards')} title={t("عرض كبطاقات")}><Icon name="grid" size={16} /></button>
        <button className={view === 'table' ? 'active' : ''} onClick={() => onView('table')} title={t("عرض كجدول")}><Icon name="list" size={16} /></button>
      </div>
    </section>
  );
}

function FilterSelect({ label, value, onChange, children }) {
  return <label className="filter-select"><span>{label}:</span><select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select></label>;
}
