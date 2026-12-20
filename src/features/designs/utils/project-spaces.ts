// Traslada los espacios iniciales del Proyecto (nombres) a espacios tipificados del Diseño.
import type { SpaceType } from '@/stores/design-store';

export interface ProjectDesignSpaceSeed {
  name: string;
  type: SpaceType;
}

export function inferSpaceTypeFromName(name: string): SpaceType {
  const lower = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (lower.includes('cocina')) return 'kitchen';
  if (lower.includes('bano') || lower.includes('zona humeda')) return 'bathroom';
  if (lower.includes('closet') || lower.includes('vestier')) return 'closet';
  if (lower.includes('social') || lower.includes('sala') || lower.includes('comedor')) {
    return 'social';
  }
  if (lower.includes('habitacion') || lower.includes('alcoba') || lower.includes('cuarto')) {
    return 'bedroom';
  }
  if (lower.includes('ropa') || lower.includes('lavander')) return 'laundry';
  if (lower.includes('oficina') || lower.includes('estudio')) return 'office';
  return 'general';
}

export function projectSpacesToDesignSeeds(
  initialSpaces?: string[] | null
): ProjectDesignSpaceSeed[] {
  if (!initialSpaces?.length) return [];
  const seen = new Set<string>();
  const seeds: ProjectDesignSpaceSeed[] = [];
  for (const raw of initialSpaces) {
    const name = raw.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    seeds.push({ name, type: inferSpaceTypeFromName(name) });
  }
  return seeds;
}
