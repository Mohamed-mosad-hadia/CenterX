import { useMemo, useState } from 'react';
import { DEFAULT_FILTERS } from '../constants/appConstants.js';
import { filterStudents, getAvailableGroups } from '../utils/searchUtils.js';

export function useFilters(students, stageGroups) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [view, setView] = useState('cards');
  const groups = useMemo(() => getAvailableGroups(stageGroups, students, filters.stage), [filters.stage, stageGroups, students]);
  const visibleStudents = useMemo(() => filterStudents(students, filters), [filters, students]);

  function updateFilter(name, value) {
    setFilters((current) => {
      const next = { ...current, [name]: value };
      if (name === 'stage' && !getAvailableGroups(stageGroups, students, value).includes(current.group)) next.group = 'ALL';
      return next;
    });
  }

  return { filters, groups, visibleStudents, view, setView, updateFilter, resetFilters: () => setFilters(DEFAULT_FILTERS) };
}
