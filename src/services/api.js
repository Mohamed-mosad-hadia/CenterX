export async function api(path, method = 'GET', data) {
  const res = await fetch('/api' + path, {method, credentials:'same-origin',cache:'no-store',
    headers:{'X-Tracker-Request':'1',...(data === undefined ? {} : {'Content-Type':'application/json'})},
    body:data === undefined ? undefined : JSON.stringify(data)});
  if (res.status === 401 && path !== '/login') window.dispatchEvent(new Event('session-ended'));
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))).detail;
    throw Object.assign(new Error(typeof detail === 'string' ? detail : 'تعذر تنفيذ الطلب. تحقق من البيانات والاتصال.'),{status:res.status});
  }
  return res.json();
}
