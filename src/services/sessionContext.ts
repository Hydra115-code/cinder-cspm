import { getAuthorizationHeaders } from './authSession';

const API_BASE_URL = (import.meta.env?.VITE_CSPM_API_URL || '/api/v1').replace(/\/$/, '');
const ORGANIZATION_KEY = 'cinder:organization-id';
const PROJECT_KEY = 'cinder:project-id';

export type SessionRole = 'viewer' | 'analyst' | 'admin';

export interface SessionOrganization {
  id: string;
  name: string;
  role: SessionRole;
  projects: string[];
}

export interface SessionContext {
  subject: string;
  email?: string;
  organizations: SessionOrganization[];
}

export const getSelectedOrganizationId = (): string | undefined =>
  typeof window === 'undefined' ? undefined : window.localStorage.getItem(ORGANIZATION_KEY) ?? undefined;

export const selectOrganization = (organizationId: string): void => {
  window.localStorage.setItem(ORGANIZATION_KEY, organizationId);
};

export const getSelectedProjectId = (): string | undefined =>
  typeof window === 'undefined' ? undefined : window.localStorage.getItem(PROJECT_KEY) ?? undefined;

export const selectProject = (projectId: string): void => {
  window.localStorage.setItem(PROJECT_KEY, projectId);
};

export const getWorkspaceHeaders = (): Record<string, string> => {
  const organizationId = getSelectedOrganizationId();
  const projectId = getSelectedProjectId();
  return {
    ...getAuthorizationHeaders(),
    ...(organizationId ? { 'X-Cinder-Organization-Id': organizationId } : {}),
    ...(projectId ? { 'X-Cinder-Project-Id': projectId } : {}),
  };
};

export const loadSessionContext = async (signal?: AbortSignal): Promise<SessionContext> => {
  const response = await fetch(`${API_BASE_URL}/session`, {
    headers: { Accept: 'application/json', ...getAuthorizationHeaders() },
    signal,
  });
  if (!response.ok) throw new Error(`No fue posible cargar la sesión (HTTP ${response.status}).`);
  const context = await response.json() as SessionContext;
  if (!Array.isArray(context.organizations) || !context.organizations.length) {
    throw new Error('La sesión no tiene una organización activa.');
  }
  const selected = getSelectedOrganizationId();
  if (!selected || !context.organizations.some((organization) => organization.id === selected)) {
    selectOrganization(context.organizations[0].id);
  }
  const activeOrganization = context.organizations.find((organization) => organization.id === getSelectedOrganizationId())
    ?? context.organizations[0];
  const selectedProject = getSelectedProjectId();
  if (!selectedProject || !activeOrganization.projects.includes(selectedProject)) {
    const firstProject = activeOrganization.projects[0];
    if (firstProject) selectProject(firstProject);
  }
  return context;
};
