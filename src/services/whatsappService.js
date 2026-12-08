import { getWhatsAppUrl } from '../utils/phoneUtils.js';

export function buildProgressReport(student) {
  const lectureText = student.lectures?.length
    ? student.lectures.map((lecture, index) => {
      let value = `${index + 1}- ${lecture.title} (تاريخ المذاكرة: ${lecture.dateStudied || 'مكتملة'})`;
      if (lecture.comments?.length) {
        value += `\n${lecture.comments.map((comment) => `   ↳ تعليق (${comment.date}): ${comment.text}`).join('\n')}`;
      }
      return value;
    }).join('\n\n')
    : 'لم تسجل محاضرات بعد';
  const lastCall = student.lastCall ? `بتاريخ ${student.lastCall}` : 'قريباً';

  return `السلام عليكم ورحمة الله وبركاته،
تحية طيبة لولي أمر الطالب المحترم / ${student.name}.

يسعدنا إحاطتكم بتقرير المتابعة الأكاديمية الخاص بالطالب:
📌 المرحلة الدراسية: ${student.stage}
👥 المجموعة: ${student.group || 'مجموعة عامة'}

📚 المحاضرات المذاكرة وسجل ملاحظات المعلم المنفصلة:
${lectureText}

📞 آخر تواصل ومتابعة هاتفية: ${lastCall}${student.notes ? `\n\n💡 ملاحظة عامة: ${student.notes}` : ''}

شاكرين لحضراتكم حسن التعاون المستمر لتحقيق أفضل تفوق للطالب.`;
}

export function buildReportUrl(student, editedMessage) {
  return getWhatsAppUrl(student.parentPhone, editedMessage);
}
