import type { GCPConnectionError, GCPConnectionResult } from '../types/gcpConnection';
import { getWorkspaceHeaders } from './sessionContext';

const API_BASE_URL = (import.meta.env.VITE_CSPM_API_URL || '/api/v1').replace(/\/$/, '');

export const verifyGCPConnection = async (signal?: AbortSignal): Promise<GCPConnectionResult> => {
  const response = await fetch(`${API_BASE_URL}/gcp/connection`, {
    headers: { Accept: 'application/json', ...getWorkspaceHeaders() },
    signal,
  });

  const body = await response.json() as GCPConnectionResult | GCPConnectionError;
  if (!response.ok) {
    const error = body as GCPConnectionError;
    throw new Error(error.message || `El backend respondió HTTP ${response.status}.`);
  }

  return body as GCPConnectionResult;
};
