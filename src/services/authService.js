import { api } from './api.js';
export const authenticateUser = credentials => api('/login','POST',credentials);
export const getSession = () => api('/session');
export const clearSession = () => api('/logout','POST');
export const hasPermission = (session,p) => Boolean(session?.permissions?.includes(p));
