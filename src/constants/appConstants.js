export const STAGES = [
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي',
  'الصف الثالث الثانوي',
  'المرحلة الإعدادية',
  'المرحلة الجامعية',
  'أخرى',
];

export const STORAGE_KEYS = {
  initialized: 'edu_tracker_initialized_v3',
  students: 'edu_students_data_v3',
  groups: 'edu_stage_groups_data_v3',
  legacyStudentsV2: 'edu_students_tracker_v2',
  legacyStudentsV1: 'edu_students_tracker_v1',
  legacyGroupsV2: 'edu_stage_groups_v2',
};

export const INDEXED_DB = {
  name: 'StudentTrackerDB_v3',
  version: 1,
  store: 'appStore',
};

export const DEFAULT_FILTERS = {
  query: '',
  stage: 'ALL',
  group: 'ALL',
  callStatus: 'ALL',
  sort: 'call_asc',
};

export const QUICK_LECTURES = ['المحاضرة 1', 'المحاضرة 2', 'المحاضرة 3', 'مراجعة شاملة'];
