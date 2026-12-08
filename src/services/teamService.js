import { api } from './api.js';
export const listTeamUsers = () => api('/team');
export const createAssistant = form => api('/team','POST',form);
export const updateAssistantPermissions = (id,permissions) => api('/team/'+encodeURIComponent(id),'PUT',{permissions});
