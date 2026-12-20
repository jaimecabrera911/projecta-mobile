// src/lib/design-api.ts
// Cliente HTTP tipado para el módulo de Diseño y Especificaciones (/api/v1/designs).
import { Platform } from 'react-native';
import { apiRequest } from '@/services/api-client';
import type { DesignProject, DesignVersion } from '@/stores/design-store';

export interface UploadedDesignPhoto {
  id: string;
  designId: string;
  url: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
}

export interface SaveDesignProjectPayload {
  id?: string;
  leadId: string;
  projectId?: string;
  projectName: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  activeVersionId: string;
  versions: DesignVersion[];
}

export const designApi = {
  listDesigns(params: { dealId?: string; projectId?: string; search?: string } = {}) {
    const searchParams = new URLSearchParams();
    if (params.dealId) searchParams.append('dealId', params.dealId);
    if (params.projectId) searchParams.append('projectId', params.projectId);
    if (params.search?.trim()) searchParams.append('search', params.search.trim());
    const qs = searchParams.toString();
    return apiRequest<{ data: DesignProject[] }>(`/designs${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  getDesign(id: string) {
    return apiRequest<DesignProject>(`/designs/${id}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  createDesign(payload: SaveDesignProjectPayload) {
    return apiRequest<DesignProject>('/designs', {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  updateDesign(id: string, payload: SaveDesignProjectPayload) {
    return apiRequest<DesignProject>(`/designs/${id}`, {
      method: 'PUT',
      requiresAuth: true,
      body: payload,
    });
  },

  deleteDesign(id: string) {
    return apiRequest<void>(`/designs/${id}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async uploadPhoto(
    designId: string,
    input: { uri: string; fileName?: string; mimeType?: string }
  ) {
    const formData = new FormData();
    const fileName = input.fileName || `design-${Date.now()}.jpg`;
    const mimeType = input.mimeType || 'image/jpeg';

    if (Platform.OS === 'web') {
      const response = await fetch(input.uri);
      const blob = await response.blob();
      formData.append('file', blob, fileName);
    } else {
      formData.append('file', {
        uri: input.uri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);
    }

    return apiRequest<UploadedDesignPhoto>(`/designs/${designId}/photos`, {
      method: 'POST',
      requiresAuth: true,
      body: formData,
    });
  },

  deletePhoto(designId: string, photoId: string) {
    return apiRequest<void>(`/designs/${designId}/photos/${photoId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },
};
