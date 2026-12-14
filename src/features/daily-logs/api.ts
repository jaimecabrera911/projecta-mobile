// src/lib/daily-log-api.ts
// Cliente HTTP tipado para la Bitácora Diaria de Obra (/crm/projects/:id/daily-logs y su portal público).
import { Platform } from 'react-native';
import { apiRequest } from '@/services/api-client';
import type { DailyLogEntry, DailyLogPhoto, WeatherType } from '@/stores/daily-log-store';

interface DailyLogPhotoApiDto {
  id: string;
  logId: string;
  url: string;
  caption?: string | null;
  createdAt: string;
}

interface DailyLogApiDto {
  id: string;
  projectId: string;
  date: string;
  weather: string;
  officialsCount: number;
  helpersCount: number;
  totalWorkers: number;
  downtimeHours: number;
  downtimeReason: string;
  notes: string;
  visibleToClient: boolean;
  authorName: string;
  authorRole: string;
  photos: DailyLogPhotoApiDto[] | null;
  createdAt: string;
}

export interface DailyLogInput {
  date?: string;
  weather: WeatherType;
  officialsCount: number;
  helpersCount: number;
  downtimeHours?: number;
  downtimeReason?: string;
  notes: string;
  visibleToClient: boolean;
  authorName?: string;
  authorRole?: string;
}

export interface UploadedDailyLogPhoto {
  id: string;
  logId: string;
  url: string;
  caption: string;
  createdAt: string;
}

function mapPhoto(dto: DailyLogPhotoApiDto): DailyLogPhoto {
  return {
    id: dto.id,
    url: dto.url,
    ...(dto.caption ? { caption: dto.caption } : {}),
    created_at: dto.createdAt,
  };
}

function normalizeWeather(value: string): WeatherType {
  return value === 'rainy' || value === 'cloudy' ? value : 'sunny';
}

function mapDailyLog(dto: DailyLogApiDto): DailyLogEntry {
  return {
    id: dto.id,
    project_id: dto.projectId,
    date: dto.date,
    weather: normalizeWeather(dto.weather),
    officials_count: dto.officialsCount,
    helpers_count: dto.helpersCount,
    total_workers: dto.totalWorkers,
    downtime_hours: dto.downtimeHours,
    downtime_reason: dto.downtimeReason,
    notes: dto.notes,
    visible_to_client: dto.visibleToClient,
    author_name: dto.authorName,
    author_role: dto.authorRole,
    photos: (dto.photos || []).map(mapPhoto),
    created_at: dto.createdAt,
  };
}

function buildBody(input: DailyLogInput) {
  return {
    ...(input.date ? { date: input.date } : {}),
    weather: input.weather,
    officialsCount: input.officialsCount,
    helpersCount: input.helpersCount,
    downtimeHours: input.downtimeHours ?? 0,
    downtimeReason: input.downtimeReason ?? '',
    notes: input.notes,
    visibleToClient: input.visibleToClient,
    authorName: input.authorName ?? '',
    authorRole: input.authorRole ?? '',
  };
}

export const dailyLogApi = {
  async listDailyLogs(projectId: string): Promise<DailyLogEntry[]> {
    const res = await apiRequest<{ items: DailyLogApiDto[] }>(
      `/crm/projects/${projectId}/daily-logs`,
      { method: 'GET', requiresAuth: true }
    );
    return (res.items || []).map(mapDailyLog);
  },

  async listPublicDailyLogs(projectId: string): Promise<DailyLogEntry[]> {
    const res = await apiRequest<{ items: DailyLogApiDto[] }>(
      `/public/projects/${projectId}/daily-logs`,
      { method: 'GET' }
    );
    return (res.items || []).map(mapDailyLog);
  },

  async createDailyLog(projectId: string, input: DailyLogInput): Promise<DailyLogEntry> {
    const dto = await apiRequest<DailyLogApiDto>(
      `/crm/projects/${projectId}/daily-logs`,
      { method: 'POST', requiresAuth: true, body: buildBody(input) }
    );
    return mapDailyLog(dto);
  },

  async updateDailyLog(
    projectId: string,
    logId: string,
    input: DailyLogInput
  ): Promise<DailyLogEntry> {
    const dto = await apiRequest<DailyLogApiDto>(
      `/crm/projects/${projectId}/daily-logs/${logId}`,
      { method: 'PUT', requiresAuth: true, body: buildBody(input) }
    );
    return mapDailyLog(dto);
  },

  async deleteDailyLog(projectId: string, logId: string): Promise<void> {
    await apiRequest<void>(`/crm/projects/${projectId}/daily-logs/${logId}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async uploadDailyLogPhoto(
    projectId: string,
    logId: string,
    input: { uri: string; fileName?: string; mimeType?: string; caption?: string }
  ): Promise<UploadedDailyLogPhoto> {
    const formData = new FormData();
    const fileName = input.fileName || `daily-log-${Date.now()}.jpg`;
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
    if (input.caption) {
      formData.append('caption', input.caption);
    }

    return apiRequest<UploadedDailyLogPhoto>(
      `/crm/projects/${projectId}/daily-logs/${logId}/photos`,
      { method: 'POST', requiresAuth: true, body: formData }
    );
  },
};
