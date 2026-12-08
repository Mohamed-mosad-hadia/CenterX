import { STAGES } from '../constants/appConstants.js';
import { getCallStatus, getDaysSinceCall } from './dateUtils.js';

export function getAvailableGroups(stageGroups, students, stage = 'ALL') {
  const groups = new Set();
  if (stage === 'ALL') {
    Object.values(stageGroups).forEach((items) => items?.forEach((group) => groups.add(group)));
    students.forEach((student) => student.group && groups.add(student.group));
  } else {
    stageGroups[stage]?.forEach((group) => groups.add(group));
    students.filter((student) => student.stage === stage).forEach((student) => student.group && groups.add(student.group));
  }
  return [...groups];
}

export function matchesQuery(student, rawQuery) {
  const query = rawQuery.trim().toLocaleLowerCase('ar');
  if (!query) return true;
  const values = [student.name, student.studentPhone, student.parentPhone, student.group];
  if (values.some((value) => value?.toLocaleLowerCase('ar').includes(query))) return true;
  return student.lectures?.some((lecture) =>
    lecture.title?.toLocaleLowerCase('ar').includes(query)
    || lecture.comments?.some((comment) => comment.text?.toLocaleLowerCase('ar').includes(query)),
  );
}

export function filterStudents(students, filters, now = new Date()) {
  const standardStages = STAGES.filter((stage) => stage !== 'أخرى');
  return students
    .filter((student) => {
      if (!matchesQuery(student, filters.query)) return false;
      if (filters.stage !== 'ALL') {
        if (filters.stage === 'أخرى' && standardStages.includes(student.stage)) return false;
        if (filters.stage !== 'أخرى' && student.stage !== filters.stage) return false;
      }
      if (filters.group !== 'ALL' && student.group !== filters.group) return false;
      if (filters.callStatus !== 'ALL' && getCallStatus(student.lastCall, now).status !== filters.callStatus) return false;
      return true;
    })
    .sort((a, b) => {
      if (filters.sort === 'name_asc') return a.name.localeCompare(b.name, 'ar');
      if (filters.sort === 'lectures_desc') return (b.lectures?.length || 0) - (a.lectures?.length || 0);
      const aTime = a.lastCall ? new Date(`${a.lastCall}T00:00:00`).getTime() : 0;
      const bTime = b.lastCall ? new Date(`${b.lastCall}T00:00:00`).getTime() : 0;
      if (filters.sort === 'call_desc') return bTime - aTime;
      return aTime - bTime;
    });
}

export function computeStats(students, now = new Date()) {
  const lessons = new Set();
  const stats = students.reduce((stats, student) => {
    const days = getDaysSinceCall(student.lastCall, now);
    stats.totalStudents += 1;
    for (const lecture of student.lectures || []) {
      const title = lecture.title?.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ar');
      if (!title || !lecture.dateStudied) continue;
      lessons.add(JSON.stringify([student.stage, student.group, lecture.dateStudied, title]));
    }
    if (days === null || days > 7) stats.urgent += 1;
    else if (days <= 3) stats.recent += 1;
    return stats;
  }, { totalStudents: 0, recent: 0, urgent: 0 });
  return { ...stats, uniqueLessons: lessons.size };
}
