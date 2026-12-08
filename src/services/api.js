export async function api(path, method = 'GET', data) {
  const res = await fetch('/api' + path, {method, credentials:'same-origin',cache:'no-store',
    headers:{'X-Tracker-Request':'1',...(data === undefined ? {} : {'Content-Type':'application/json'})},
    body:data === undefined ? undefined : JSON.stringify(data)});
  if (res.status === 401 && path !== '/login') window.dispatchEvent(new Event('session-ended'));
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))).detail;
    const fieldErrors = {};
    if (Array.isArray(detail)) {
      for (const issue of detail) {
        const field = issue.loc?.at(-1);
        if (issue.loc?.[0] === 'body' && typeof field === 'string' && field !== 'body') {
          fieldErrors[field] = issue.type === 'missing' ? 'هذا الحقل مطلوب.' : 'قيمة الحقل غير صالحة أو تجاوزت الحد المسموح.';
        }
      }
    } else if (typeof detail?.field === 'string') {
      fieldErrors[detail.field] = detail.message;
    }
    throw Object.assign(new Error(typeof detail === 'string' ? detail : detail?.message || 'تعذر تنفيذ الطلب. تحقق من البيانات والاتصال.'),
      {status:res.status,fieldErrors});
  }
  return res.json();
}
