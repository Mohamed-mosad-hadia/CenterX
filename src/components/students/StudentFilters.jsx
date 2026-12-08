import { STAGES } from '../../constants/appConstants.js';
import Icon from '../common/Icon.jsx';

export default function StudentFilters({ filters, groups, view, onFilter, onView }) {
  return (
    <section className="filters-panel" aria-label="بحث وتصفية الطلاب">
      <div className="search-box"><Icon name="search" /><input value={filters.query} onChange={(event) => onFilter('query', event.target.value)} placeholder="ابحث باسم الطالب، رقم الهاتف، اسم المحاضرة، أو تعليق..." aria-label="بحث" /></div>
      <FilterSelect label="المرحلة" value={filters.stage} onChange={(value) => onFilter('stage', value)}>
        <option value="ALL">جميع المراحل</option>{STAGES.map((stage) => <option key={stage} value={stage}>{stage === 'أخرى' ? 'مرحلة أخرى' : stage}</option>)}
      </FilterSelect>
      <FilterSelect label="المجموعة" value={filters.group} onChange={(value) => onFilter('group', value)}>
        <option value="ALL">جميع المجموعات</option>{groups.map((group) => <option key={group} value={group}>{group}</option>)}
      </FilterSelect>
      <FilterSelect label="الاتصال" value={filters.callStatus} onChange={(value) => onFilter('callStatus', value)}>
        <option value="ALL">الكل</option><option value="RECENT">متابعة حديثة (≤ 3 أيام)</option><option value="MEDIUM">متابعة مقبولة (4-7 أيام)</option><option value="LATE">متأخر (&gt; 7 أيام)</option><option value="NEVER">لم يتم الاتصال به</option>
      </FilterSelect>
      <FilterSelect label="ترتيب" value={filters.sort} onChange={(value) => onFilter('sort', value)}>
        <option value="call_asc">الأقدم اتصالاً أولاً</option><option value="call_desc">الأحدث اتصالاً أولاً</option><option value="name_asc">الاسم (أ - ي)</option><option value="lectures_desc">الأكثر إنجازاً</option>
      </FilterSelect>
      <div className="view-switcher" aria-label="نمط العرض">
        <button className={view === 'cards' ? 'active' : ''} onClick={() => onView('cards')} title="عرض كبطاقات"><Icon name="grid" size={16} /></button>
        <button className={view === 'table' ? 'active' : ''} onClick={() => onView('table')} title="عرض كجدول"><Icon name="list" size={16} /></button>
      </div>
    </section>
  );
}

function FilterSelect({ label, value, onChange, children }) {
  return <label className="filter-select"><span>{label}:</span><select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select></label>;
}
