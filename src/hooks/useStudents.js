import { t } from '../i18n/language.js';
import { useCallback,useEffect,useRef,useState } from 'react';
import { api } from '../services/api.js';
import { formatSaveTime,getLocalDateIso } from '../utils/dateUtils.js';

export function useStudents({notify}) {
  const [data,setData] = useState({students:[],stageGroups:{}});
  const writeQueue = useRef(Promise.resolve());
  const [loading,setLoading] = useState(true);
  const [storageState,setStorage] = useState({persistent:true});
  const load = useCallback(async () => {
    setData(await api('/state'));
    setStorage({persistent:true,savedAt:formatSaveTime()});
  },[]);
  const failed = useCallback(e => {
    setStorage({persistent:false,error:e.message});
    notify(e.message,'error');
  },[notify]);
  useEffect(() => {load().catch(failed).finally(() => setLoading(false));},[load,failed]);
  function change(path, method, body, propagate = false) {
    const result = writeQueue.current.then(() => save(path, method, body, propagate));
    writeQueue.current = result.catch(() => {});
    return result;
  }

  async function save(path, method, body, propagate) {
    let result;
    try {
      result = await api(path, method, body);
    } catch (e) {
      if (propagate) throw e;
      failed(e);
      return false;
    }
    try {
      if (result?.student) {
        setData(current => {
          const exists = current.students.some(student => student.id === result.student.id);
          const students = exists
            ? current.students.map(student => student.id === result.student.id ? result.student : student)
            : [...current.students, result.student];
          return { ...current, students };
        });
      } else if (result?.deletedStudentId) {
        setData(current => ({
          ...current,
          students: current.students.filter(student => student.id !== result.deletedStudentId),
        }));
      } else {
        await load();
      }
      setStorage({persistent:true,savedAt:formatSaveTime()});
      notify(t('تم حفظ التغييرات'));
    } catch {
      failed(new Error(t('تم الحفظ، لكن تعذر تحديث القائمة. أعد تحميل الصفحة لرؤية التغييرات.')));
    }
    return true;
  }
  const sid = id => '/students/'+encodeURIComponent(id);
  return {...data,loading,storageState,actions:{
    saveStudent:f => change(f.id ? sid(f.id) : '/students',f.id ? 'PUT':'POST',f,true),
    deleteStudent:id => change(sid(id),'DELETE'),
    logCallToday:id => change(sid(id)+'/contact','PUT',{lastCall:getLocalDateIso()}),
    addLecture:(id,l) => change(sid(id)+'/lectures','POST',l),
    setGrade:(id,grade) => change('/lectures/'+encodeURIComponent(id)+'/grade','PUT',{grade}),
    setAttendance:(id,attendance) => change('/lectures/'+encodeURIComponent(id)+'/attendance','PUT',{attendance}),
    deleteLecture:(_,id) => change('/lectures/'+encodeURIComponent(id),'DELETE'),
    addComment:(_,id,text) => change('/lectures/'+encodeURIComponent(id)+'/comments','POST',{text}),
    deleteComment:(_,lid,id) => change('/comments/'+encodeURIComponent(id),'DELETE'),
    addGroup:(stage,name,plannedLessons) => change('/groups','POST',{stage,name,plannedLessons}),
    renameGroup:(stage,name,newName,plannedLessons) => change('/groups','PUT',{stage,name,newName,plannedLessons}),
    deleteGroup:(stage,name) => change('/groups','DELETE',{stage,name}),
    importData:obj => change('/restore','POST',obj,true),
    resetData:() => change('/restore','POST',{students:[],stageGroups:{}}),
    manualSave:() => load().then(() => notify(t('تم تحديث البيانات'))).catch(failed)
  }};
}
