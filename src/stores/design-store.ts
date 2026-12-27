// src/stores/design-store.ts
// Store central del Módulo de Diseño y Especificaciones Técnicas (HU-Design).
// Gestiona Proyectos de Diseño, Espacios/Ambientes, Cotas de Medidas, Módulos tipificados,
// Fichas de Materiales, Fotos/Planos 2D, Versionado (v1.0, v2.0), Aprobación contractual con firma y Conversión a Presupuesto.

import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { designApi } from '@/features/designs/api';
import { UUID_REGEX, generateUuidV4 } from '@/lib/uuid';
import { useBudgetStore, type Budget, type BudgetChapter, type BudgetItem } from './budget-store';

export type SpaceType =
  | 'kitchen'
  | 'bathroom'
  | 'closet'
  | 'social'
  | 'bedroom'
  | 'laundry'
  | 'office'
  | 'general';

export type ModuleCategory =
  | 'base_cabinet'
  | 'upper_cabinet'
  | 'tall_cabinet'
  | 'island'
  | 'closet_module'
  | 'vanity'
  | 'paneling'
  | 'custom';

export interface TechnicalPoints {
  hasWaterSupply: boolean;
  waterSupplyNotes?: string;
  hasDrain: boolean;
  drainNotes?: string;
  hasGas: boolean;
  gasNotes?: string;
  hasElectricalOutlets: boolean;
  electricalNotes?: string;
  hasVentilation: boolean;
  ventilationNotes?: string;
}

export interface SpaceDimensions {
  widthMm: number;
  heightMm: number;
  depthMm?: number;
  notes?: string;
  technicalPoints?: TechnicalPoints;
}

export interface DesignPhoto {
  id: string;
  uri: string;
  type:
    | 'site_before'
    | 'plan_2d'
    | 'render_3d'
    | 'sketch'
    | 'reference'
    | 'image'
    | 'document'
    | 'video';
  title?: string;
  /** Nombre y tipo MIME originales del archivo subido (documentos y videos). */
  fileName?: string;
  mimeType?: string;
  notes?: string;
  createdAt: string;
}

export interface DesignModule {
  id: string;
  name: string;
  category: ModuleCategory;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  openingType: 'hinge_left' | 'hinge_right' | 'hinge_double' | 'drawer' | 'lift_up' | 'sliding' | 'open';
  doorsCount: number;
  drawersCount: number;
  materialRef?: string;
  hardwareRef?: string;
  estimatedUnitCost?: number;
  notes?: string;
}

export interface MaterialSpecification {
  id: string;
  category: 'board' | 'countertop' | 'hardware' | 'appliance' | 'fixture' | 'floor_wall';
  name: string;
  brand?: string;
  reference?: string;
  colorFinish?: string;
  imageSampleUri?: string;
  estimatedCost?: number;
  notes?: string;
}

export type EdgeBandingType = 'R' | 'F' | 'none';

export type EdgeBandingColor = 'CLASSIC' | 'BLANCO_MATE' | 'ROBLE_NATURAL' | 'NOGAL' | 'NEGRO';

export type DrillingType =
  | 'none'
  | 'hinge_35'
  | 'minifix'
  | 'dowel_8'
  | 'groove'
  | 'system_32';

export interface CuttingPiece {
  id: string;
  description: string;
  drillingType: DrillingType;
  lengthMm: number; // Largo (Veta)
  widthMm: number;  // Ancho
  quantity: number;
  edgeColor: EdgeBandingColor;
  largo1Edge: EdgeBandingType;
  largo2Edge: EdgeBandingType;
  ancho1Edge: EdgeBandingType;
  ancho2Edge: EdgeBandingType;
}

export const DEFAULT_CUTTING_PIECES: CuttingPiece[] = [
  {
    id: 'cut_1',
    description: 'Lateral Mueble Bajo',
    drillingType: 'hinge_35',
    lengthMm: 353,
    widthMm: 1075,
    quantity: 4,
    edgeColor: 'CLASSIC',
    largo1Edge: 'R',
    largo2Edge: 'R',
    ancho1Edge: 'R',
    ancho2Edge: 'R',
  },
  {
    id: 'cut_2',
    description: 'División Central',
    drillingType: 'minifix',
    lengthMm: 353,
    widthMm: 1085,
    quantity: 2,
    edgeColor: 'CLASSIC',
    largo1Edge: 'R',
    largo2Edge: 'R',
    ancho1Edge: 'R',
    ancho2Edge: 'R',
  },
  {
    id: 'cut_3',
    description: 'Entrepaño Móvil',
    drillingType: 'system_32',
    lengthMm: 810,
    widthMm: 340,
    quantity: 2,
    edgeColor: 'CLASSIC',
    largo1Edge: 'R',
    largo2Edge: 'R',
    ancho1Edge: 'R',
    ancho2Edge: 'R',
  },
  {
    id: 'cut_4',
    description: 'Lateral Torre Hornos',
    drillingType: 'groove',
    lengthMm: 2134,
    widthMm: 685,
    quantity: 1,
    edgeColor: 'CLASSIC',
    largo1Edge: 'R',
    largo2Edge: 'R',
    ancho1Edge: 'R',
    ancho2Edge: 'R',
  },
];

export interface DesignSpace {
  id: string;
  name: string;
  type: SpaceType;
  dimensions: SpaceDimensions;
  photos: DesignPhoto[];
  modules: DesignModule[];
  materials: MaterialSpecification[];
  cuttingList?: CuttingPiece[];
  wasteFactor?: number;
  measurementUnit?: 'mm' | 'cm';
}

export interface DesignVersion {
  id: string;
  versionNumber: number;
  status: 'draft' | 'in_review' | 'approved' | 'superseded';
  spaces: DesignSpace[];
  changeLog?: string;
  clientObservations?: string;
  approvedAt?: string;
  clientSignatureSvg?: string;
  clientSignerName?: string;
  pdfDossierUri?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesignProject {
  id: string;
  leadId: string;
  projectId?: string;
  projectName: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  activeVersionId: string;
  versions: DesignVersion[];
  createdAt: string;
  updatedAt: string;
}

// Semilla inicial representativa (Cocina y Baño Suite para Arq. Mariana Silva - Lead 01)
const INITIAL_DESIGN_PROJECTS: DesignProject[] = [
  {
    id: 'design_proj_01',
    leadId: 'lead_01',
    projectName: 'Diseño Mobiliario Apto 502 Chicó',
    clientName: 'Arq. Mariana Silva',
    clientPhone: '+57 310 456 7890',
    clientAddress: 'Calle 127 # 15-40 Apto 502, Bogotá',
    activeVersionId: 'ver_01_v1',
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-22T08:00:00.000Z',
    versions: [
      {
        id: 'ver_01_v1',
        versionNumber: 1.0,
        status: 'approved',
        changeLog: 'Levantamiento de medidas inicial y distribución acordada con la clienta.',
        clientObservations: 'Priorizar almacenamiento vertical en cocina e iluminación cálida bajo muebles altos.',
        approvedAt: '2026-11-21T16:30:00.000Z',
        clientSignerName: 'Mariana Silva',
        clientSignatureSvg: 'M 10 50 Q 50 10 90 50 T 170 50',
        createdAt: '2026-11-20T10:00:00.000Z',
        updatedAt: '2026-11-21T16:30:00.000Z',
        spaces: [
          {
            id: 'space_01_kitchen',
            name: 'Cocina Integral Abierta Loft',
            type: 'kitchen',
            dimensions: {
              widthMm: 3450,
              heightMm: 2400,
              depthMm: 600,
              notes: 'Desnivel de 12mm en piso hacia muro posterior. Mocheta de bajante en esquina izquierda.',
              technicalPoints: {
                hasWaterSupply: true,
                waterSupplyNotes: 'Punto de agua fría y caliente a 55cm del NPT centrados en poceta.',
                hasDrain: true,
                drainNotes: 'Tubo de PVC de 2 pulgadas centrado a 45cm.',
                hasGas: true,
                gasNotes: 'Punto de gas natural para estufa a 70cm del piso.',
                hasElectricalOutlets: true,
                electricalNotes: 'Toma 110V para nevera, toma 220V para horno y 3 tomas sobre mesón.',
                hasVentilation: true,
                ventilationNotes: 'Ducto de campana de 6 pulgadas hacia fachada.',
              },
            },
            photos: [
              {
                id: 'photo_k1',
                uri: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800&q=80',
                type: 'site_before',
                title: 'Muro principal cocina antes',
                createdAt: '2026-11-20T10:15:00.000Z',
              },
              {
                id: 'photo_k2',
                uri: 'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?w=800&q=80',
                type: 'plan_2d',
                title: 'Plano 2D acotado distribución',
                createdAt: '2026-11-20T10:30:00.000Z',
              },
            ],
            modules: [
              {
                id: 'mod_k1',
                name: 'Mueble Bajo Poceta 90cm',
                category: 'base_cabinet',
                widthMm: 900,
                heightMm: 860,
                depthMm: 600,
                openingType: 'hinge_double',
                doorsCount: 2,
                drawersCount: 0,
                materialRef: 'RH 15mm Blanco Polar',
                hardwareRef: 'Bisagras Clip Top Cierre Suave Blum',
                estimatedUnitCost: 450000,
              },
              {
                id: 'mod_k2',
                name: 'Cajonero Cacerolero 80cm',
                category: 'base_cabinet',
                widthMm: 800,
                heightMm: 860,
                depthMm: 600,
                openingType: 'drawer',
                doorsCount: 0,
                drawersCount: 3,
                materialRef: 'RH 15mm Roble Dakar',
                hardwareRef: 'Rieles Extensión Total 45kg Cierre Lento',
                estimatedUnitCost: 680000,
              },
              {
                id: 'mod_k3',
                name: 'Torre de Hornos y Despensa 60cm',
                category: 'tall_cabinet',
                widthMm: 600,
                heightMm: 2400,
                depthMm: 600,
                openingType: 'hinge_right',
                doorsCount: 2,
                drawersCount: 2,
                materialRef: 'RH 18mm Roble Dakar',
                hardwareRef: 'Bisagras 110° Blum',
                estimatedUnitCost: 1100000,
              },
              {
                id: 'mod_k4',
                name: 'Mueble Alto Vajillero 90cm',
                category: 'upper_cabinet',
                widthMm: 900,
                heightMm: 720,
                depthMm: 350,
                openingType: 'lift_up',
                doorsCount: 2,
                drawersCount: 0,
                materialRef: 'RH 15mm Blanco Polar',
                hardwareRef: 'Sistema Aventos HF Plegable Blum',
                estimatedUnitCost: 520000,
              },
            ],
            materials: [
              {
                id: 'mat_k1',
                category: 'board',
                name: 'Melamina RH 15mm',
                brand: 'Pelíkano',
                reference: 'Roble Dakar',
                colorFinish: 'Sincronizado Poro Mate',
                estimatedCost: 195000,
              },
              {
                id: 'mat_k2',
                category: 'countertop',
                name: 'Cuarzo Blanco Estelar 2cm',
                brand: 'Silestone',
                reference: 'Blanco Zeus con zócalo 7cm',
                colorFinish: 'Pulido Brillante',
                estimatedCost: 1850000,
              },
              {
                id: 'mat_k3',
                category: 'appliance',
                name: 'Cubierta Inducción 4 Puestos',
                brand: 'Teka',
                reference: '60cm Touch Control',
                colorFinish: 'Negro Cristal',
                estimatedCost: 1250000,
              },
            ],
            cuttingList: DEFAULT_CUTTING_PIECES,
            wasteFactor: 1.16056,
          },
          {
            id: 'space_02_bath',
            name: 'Mueble Flotante Baño Principal',
            type: 'bathroom',
            dimensions: {
              widthMm: 1100,
              heightMm: 550,
              depthMm: 500,
              notes: 'Pared en bloque macizo capaz de soportar herrajes de suspensión pesada.',
              technicalPoints: {
                hasWaterSupply: true,
                waterSupplyNotes: 'Puntos a 60cm del NPT con llaves de regulación.',
                hasDrain: true,
                drainNotes: 'Desagüe en muro a 50cm NPT.',
                hasGas: false,
                hasElectricalOutlets: true,
                electricalNotes: 'Punto para espejo retroiluminado LED.',
                hasVentilation: false,
              },
            },
            photos: [
              {
                id: 'photo_b1',
                uri: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&q=80',
                type: 'site_before',
                title: 'Baño actual',
                createdAt: '2026-11-20T11:00:00.000Z',
              },
            ],
            modules: [
              {
                id: 'mod_b1',
                name: 'Vanity Flotante 110cm 2 Cajones',
                category: 'vanity',
                widthMm: 1100,
                heightMm: 520,
                depthMm: 500,
                openingType: 'drawer',
                doorsCount: 0,
                drawersCount: 2,
                materialRef: 'RH 15mm Pelíkano Roble Dakar',
                hardwareRef: 'Rieles Extracción Total Cierre Suave + Corte U sifón',
                estimatedUnitCost: 650000,
              },
            ],
            materials: [
              {
                id: 'mat_b1',
                category: 'fixture',
                name: 'Grifería Monocontrol Alta',
                brand: 'Corona',
                reference: 'Línea Aluvia',
                colorFinish: 'Negro Mate',
                estimatedCost: 285000,
              },
            ],
            cuttingList: DEFAULT_CUTTING_PIECES,
            wasteFactor: 1.16056,
          },
        ],
      },
    ],
  },
];

interface DesignStoreState {
  projects: DesignProject[];
  loading: boolean;
  fetchDesigns: () => Promise<void>;
  reset: () => void;
  getProjectByLeadId: (leadId: string) => DesignProject | undefined;
  getProjectById: (projectId: string) => DesignProject | undefined;
  getActiveVersion: (projectId: string) => DesignVersion | undefined;

  // Acciones de Proyecto
  createProject: (data: {
    leadId: string;
    projectId?: string;
    projectName: string;
    clientName: string;
    clientPhone: string;
    clientAddress: string;
    initialSpaces?: { name: string; type: SpaceType }[];
  }) => DesignProject;
  updateProject: (
    projectId: string,
    updates: Partial<Pick<DesignProject, 'projectName' | 'clientName' | 'clientPhone' | 'clientAddress'>>
  ) => void;
  deleteProject: (projectId: string) => void;

  // Acciones de Versión
  createNewVersion: (projectId: string, changeLog?: string) => DesignVersion;
  switchActiveVersion: (projectId: string, versionId: string) => void;
  approveVersion: (
    projectId: string,
    versionId: string,
    approvalData: {
      clientSignatureSvg: string;
      clientSignerName: string;
      clientObservations?: string;
    }
  ) => void;

  // Acciones de Espacios / Ambientes
  addSpace: (projectId: string, spaceData: Omit<DesignSpace, 'id' | 'photos' | 'modules' | 'materials'>) => DesignSpace;
  updateSpace: (projectId: string, spaceId: string, updates: Partial<DesignSpace>) => void;
  removeSpace: (projectId: string, spaceId: string) => void;
  updateCuttingList: (
    projectId: string,
    spaceId: string,
    cuttingList: CuttingPiece[],
    wasteFactor?: number,
    measurementUnit?: 'mm' | 'cm'
  ) => void;

  // Acciones de Módulos
  addModule: (projectId: string, spaceId: string, moduleData: Omit<DesignModule, 'id'>) => DesignModule;
  updateModule: (projectId: string, spaceId: string, moduleId: string, updates: Partial<DesignModule>) => void;
  removeModule: (projectId: string, spaceId: string, moduleId: string) => void;

  // Acciones de Materiales
  addMaterial: (projectId: string, spaceId: string, materialData: Omit<MaterialSpecification, 'id'>) => MaterialSpecification;
  removeMaterial: (projectId: string, spaceId: string, materialId: string) => void;

  // Acciones de Fotos / Planos
  addPhoto: (projectId: string, spaceId: string, photoData: Omit<DesignPhoto, 'id' | 'createdAt'>) => DesignPhoto;
  uploadAndAddPhoto: (
    projectId: string,
    spaceId: string,
    photoData: Omit<DesignPhoto, 'id' | 'createdAt'> & {
      fileName?: string;
      mimeType?: string;
    }
  ) => Promise<DesignPhoto>;
  removePhoto: (projectId: string, spaceId: string, photoId: string) => void;

  // Conversión a Presupuesto
  convertDesignToBudget: (projectId: string) => Budget | null;
}

const pendingCreates = new Map<string, Promise<unknown>>();
const DESIGN_PHOTO_PATH_REGEX = /^\/designs\/[^/]+\/photos\/([^/]+)\/file$/;

async function syncUpdatedProject(get: () => DesignStoreState, projectId: string) {
  if (!UUID_REGEX.test(projectId)) return;
  const pending = pendingCreates.get(projectId);
  if (pending) await pending;
  const proj = get().projects.find((p) => p.id === projectId);
  if (!proj) return;
  try {
    await designApi.updateDesign(projectId, proj);
  } catch (err) {
    notify(`El diseño no se guardó en el servidor. ${errorMessage(err)}`, 'danger');
  }
}

function buildChaptersFromDesignSpaces(
  spaces: DesignSpace[],
  existingChapters: BudgetChapter[] = []
): BudgetChapter[] {
  const existingChapterById = new Map(existingChapters.map((ch) => [ch.id, ch]));
  const existingItemById = new Map<string, BudgetItem>();
  existingChapters.forEach((ch) => {
    ch.items.forEach((it) => existingItemById.set(it.id, it));
  });

  const designChaptersById = new Map<string, BudgetChapter>();
  const designChapterOrder: string[] = [];

  spaces.forEach((space, spaceIdx) => {
    const chapterId = `chapter_${space.id}`;
    const generatedItems: BudgetItem[] = [];

    space.modules.forEach((mod) => {
      const id = `item_mod_${mod.id}`;
      const prev = existingItemById.get(id);
      generatedItems.push({
        id,
        chapter_id: chapterId,
        description: `Suministro e instalación de ${mod.name} (${(mod.widthMm / 10).toFixed(0)}x${(mod.heightMm / 10).toFixed(0)}x${(mod.depthMm / 10).toFixed(0)}cm). Acabado: ${mod.materialRef || 'RH estándar'}. Herrajes: ${mod.hardwareRef || 'Cierre suave'}`,
        category: 'material',
        unit: prev?.unit || 'UND',
        quantity: prev?.quantity ?? 1,
        unit_cost_internal: mod.estimatedUnitCost || prev?.unit_cost_internal || 450000,
        margin_percentage: prev?.margin_percentage ?? 25,
      });
    });

    space.materials.forEach((mat) => {
      const id = `item_mat_${mat.id}`;
      const prev = existingItemById.get(id);
      generatedItems.push({
        id,
        chapter_id: chapterId,
        description: `${mat.name} ${mat.brand ? `Marca: ${mat.brand}` : ''} Ref: ${mat.reference || mat.colorFinish || 'Estándar'}`,
        category: mat.category === 'appliance' ? 'equipment' : 'material',
        unit: prev?.unit || 'UND',
        quantity: prev?.quantity ?? 1,
        unit_cost_internal: mat.estimatedCost || prev?.unit_cost_internal || 250000,
        margin_percentage: prev?.margin_percentage ?? 20,
      });
    });

    const existingCh = existingChapterById.get(chapterId);
    let mergedItems: BudgetItem[];
    if (existingCh) {
      const generatedMap = new Map(generatedItems.map((it) => [it.id, it]));
      const keptExisting: BudgetItem[] = [];
      const seenGenerated = new Set<string>();
      existingCh.items.forEach((it) => {
        if (!it.id.startsWith('item_mod_') && !it.id.startsWith('item_mat_')) {
          keptExisting.push(it);
        } else {
          const updated = generatedMap.get(it.id);
          if (updated) {
            keptExisting.push(updated);
            seenGenerated.add(it.id);
          }
        }
      });
      const newlyAdded = generatedItems.filter((it) => !seenGenerated.has(it.id));
      mergedItems = [...keptExisting, ...newlyAdded];
    } else {
      mergedItems = generatedItems;
    }

    designChaptersById.set(chapterId, {
      id: chapterId,
      order_index: spaceIdx + 1,
      name: existingCh?.name || `Sección ${spaceIdx + 1}: ${space.name}`,
      items: mergedItems,
    });
    designChapterOrder.push(chapterId);
  });

  // Conservar orden personalizado de secciones existentes y manuales; agregar nuevas al final
  const result: BudgetChapter[] = [];
  const seenChapters = new Set<string>();
  existingChapters.forEach((ch) => {
    const synced = designChaptersById.get(ch.id);
    if (synced) {
      result.push(synced);
      seenChapters.add(ch.id);
    } else if (!ch.id.startsWith('chapter_')) {
      result.push(ch);
      seenChapters.add(ch.id);
    }
  });
  designChapterOrder.forEach((id) => {
    if (!seenChapters.has(id)) {
      const ch = designChaptersById.get(id);
      if (ch) result.push(ch);
    }
  });

  return result.map((ch, idx) => ({ ...ch, order_index: idx + 1 }));
}

function findLinkedDraftBudget(budgets: Budget[], proj: DesignProject): Budget | undefined {
  const spaceChapterIds = new Set(
    proj.versions.flatMap((v) => v.spaces.map((s) => `chapter_${s.id}`))
  );

  return budgets.find((b) => {
    if (b.status !== 'draft') return false;
    if (b.chapters.some((ch) => spaceChapterIds.has(ch.id))) return true;
    const sameLead = !proj.leadId || !b.lead_id || b.lead_id === proj.leadId;
    return sameLead && b.title.startsWith(`Presupuesto: ${proj.projectName}`);
  });
}

function syncLinkedDraftBudget(get: () => DesignStoreState, projectId: string) {
  const applySync = () => {
    const proj = get().projects.find((p) => p.id === projectId);
    if (!proj) return;
    const activeVersion =
      proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
    if (!activeVersion) return;

    const budgetStore = useBudgetStore.getState();
    const linkedDraft = findLinkedDraftBudget(budgetStore.budgets, proj);
    if (!linkedDraft) return;

    const nextChapters = buildChaptersFromDesignSpaces(activeVersion.spaces, linkedDraft.chapters);
    budgetStore.updateBudget(linkedDraft.id, { chapters: nextChapters });
  };

  if (useBudgetStore.getState().budgets.length > 0) {
    applySync();
    return;
  }
  void useBudgetStore
    .getState()
    .fetchBudgets()
    .then(() => applySync());
}

export const useDesignStore = create<DesignStoreState>()(
  persist(
    (set, get) => ({
      projects: INITIAL_DESIGN_PROJECTS,
      loading: false,

      fetchDesigns: async () => {
        set({ loading: true });
        try {
          const res = await designApi.listDesigns();
          set({ projects: res.data || [], loading: false });
        } catch (err) {
          console.warn('No se pudieron cargar los diseños desde el backend:', err);
          set({ loading: false });
        }
      },

      reset: () => set({ projects: [], loading: false }),

      getProjectByLeadId: (leadId) => {
        return get().projects.find((p) => p.leadId === leadId);
      },

      getProjectById: (projectId) => {
        return get().projects.find((p) => p.id === projectId);
      },

      getActiveVersion: (projectId) => {
        const proj = get().projects.find((p) => p.id === projectId);
        if (!proj) return undefined;
        return proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
      },

      createProject: (data) => {
        const initialVersionId = `ver_${Date.now()}_v1`;
        const now = new Date().toISOString();
        const seededSpaces: DesignSpace[] = (data.initialSpaces || []).map((s, idx) => ({
          id: `space_${Date.now()}_${idx}`,
          name: s.name,
          type: s.type,
          dimensions: { widthMm: 0, heightMm: 0 },
          photos: [],
          modules: [],
          materials: [],
        }));
        const initialVersion: DesignVersion = {
          id: initialVersionId,
          versionNumber: 1.0,
          status: 'draft',
          spaces: seededSpaces,
          changeLog: 'Creación inicial del proyecto de diseño.',
          createdAt: now,
          updatedAt: now,
        };

        const newProject: DesignProject = {
          id: generateUuidV4(),
          leadId: data.leadId,
          ...(data.projectId ? { projectId: data.projectId } : {}),
          projectName: data.projectName,
          clientName: data.clientName,
          clientPhone: data.clientPhone,
          clientAddress: data.clientAddress,
          activeVersionId: initialVersionId,
          versions: [initialVersion],
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({ projects: [newProject, ...state.projects] }));
        const createReq = designApi
          .createDesign(newProject)
          .catch((err) => {
            set((state) => ({ projects: state.projects.filter((p) => p.id !== newProject.id) }));
            notify(`No se pudo crear el diseño. ${errorMessage(err)}`, 'danger');
          })
          .finally(() => {
            pendingCreates.delete(newProject.id);
          });
        pendingCreates.set(newProject.id, createReq);
        return newProject;
      },

      updateProject: (projectId, updates) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  ...updates,
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        }));
        syncUpdatedProject(get, projectId);
      },

      deleteProject: (projectId) => {
        const removed = get().projects.find((p) => p.id === projectId);
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== projectId),
        }));
        if (UUID_REGEX.test(projectId)) {
          void designApi.deleteDesign(projectId).catch((err) => {
            if (removed) set((state) => ({ projects: [removed, ...state.projects] }));
            notify(`No se pudo eliminar el diseño. ${errorMessage(err)}`, 'danger');
          });
        }
      },

      createNewVersion: (projectId, changeLog) => {
        const proj = get().projects.find((p) => p.id === projectId);
        if (!proj) throw new Error('Proyecto no encontrado');

        const activeVersion = proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
        const newVersionNumber = Number((activeVersion.versionNumber + 1).toFixed(1));
        const newVersionId = `ver_${Date.now()}_v${newVersionNumber}`;

        // Clonar los espacios de la versión activa anterior
        const clonedSpaces: DesignSpace[] = JSON.parse(JSON.stringify(activeVersion.spaces || []));

        const newVersion: DesignVersion = {
          id: newVersionId,
          versionNumber: newVersionNumber,
          status: 'draft',
          spaces: clonedSpaces,
          changeLog: changeLog || `Revisión v${newVersionNumber} generada a partir de v${activeVersion.versionNumber}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  activeVersionId: newVersionId,
                  versions: [newVersion, ...p.versions],
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        }));
        syncUpdatedProject(get, projectId);

        return newVersion;
      },

      switchActiveVersion: (projectId, versionId) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, activeVersionId: versionId, updatedAt: new Date().toISOString() } : p
          ),
        }));
        syncUpdatedProject(get, projectId);
      },

      approveVersion: (projectId, versionId, approvalData) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== versionId) return v;
                return {
                  ...v,
                  status: 'approved',
                  approvedAt: new Date().toISOString(),
                  clientSignatureSvg: approvalData.clientSignatureSvg,
                  clientSignerName: approvalData.clientSignerName,
                  clientObservations: approvalData.clientObservations,
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
      },

      addSpace: (projectId, spaceData) => {
        const newSpace: DesignSpace = {
          ...spaceData,
          id: `space_${Date.now()}`,
          photos: [],
          modules: [],
          materials: [],
          cuttingList: [],
          wasteFactor: 1.16056,
        };

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: [...v.spaces, newSpace],
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);

        return newSpace;
      },

      updateCuttingList: (projectId, spaceId, cuttingList, wasteFactor, measurementUnit) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              updatedAt: new Date().toISOString(),
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  updatedAt: new Date().toISOString(),
                  spaces: v.spaces.map((s) => {
                    if (s.id !== spaceId) return s;
                    return {
                      ...s,
                      cuttingList,
                      wasteFactor: wasteFactor ?? s.wasteFactor ?? 1.16056,
                      measurementUnit: measurementUnit ?? s.measurementUnit ?? 'mm',
                    };
                  }),
                };
              }),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
      },

      updateSpace: (projectId, spaceId, updates) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) => (s.id === spaceId ? { ...s, ...updates } : s)),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);
      },

      removeSpace: (projectId, spaceId) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.filter((s) => s.id !== spaceId),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);
      },

      addModule: (projectId, spaceId, moduleData) => {
        const newModule: DesignModule = {
          ...moduleData,
          id: `mod_${Date.now()}`,
        };

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) =>
                    s.id === spaceId ? { ...s, modules: [...s.modules, newModule] } : s
                  ),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);

        return newModule;
      },

      updateModule: (projectId, spaceId, moduleId, updates) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) => {
                    if (s.id !== spaceId) return s;
                    return {
                      ...s,
                      modules: s.modules.map((m) => (m.id === moduleId ? { ...m, ...updates } : m)),
                    };
                  }),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);
      },

      removeModule: (projectId, spaceId, moduleId) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) => {
                    if (s.id !== spaceId) return s;
                    return {
                      ...s,
                      modules: s.modules.filter((m) => m.id !== moduleId),
                    };
                  }),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);
      },

      addMaterial: (projectId, spaceId, materialData) => {
        const newMaterial: MaterialSpecification = {
          ...materialData,
          id: `mat_${Date.now()}`,
        };

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) =>
                    s.id === spaceId ? { ...s, materials: [...s.materials, newMaterial] } : s
                  ),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);

        return newMaterial;
      },

      removeMaterial: (projectId, spaceId, materialId) => {
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) => {
                    if (s.id !== spaceId) return s;
                    return {
                      ...s,
                      materials: s.materials.filter((m) => m.id !== materialId),
                    };
                  }),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        syncUpdatedProject(get, projectId);
        syncLinkedDraftBudget(get, projectId);
      },

      addPhoto: (projectId, spaceId, photoData) => {
        const newPhoto: DesignPhoto = {
          ...photoData,
          id: `photo_${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) =>
                    s.id === spaceId ? { ...s, photos: [...s.photos, newPhoto] } : s
                  ),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        void syncUpdatedProject(get, projectId);

        return newPhoto;
      },

      uploadAndAddPhoto: async (projectId, spaceId, photoData) => {
        let resolvedUri = photoData.uri;
        let resolvedId = `photo_${Date.now()}`;
        let resolvedCreatedAt = new Date().toISOString();

        if (UUID_REGEX.test(projectId)) {
          const pending = pendingCreates.get(projectId);
          if (pending) await pending;
          const uploaded = await designApi.uploadPhoto(projectId, {
            uri: photoData.uri,
            fileName: photoData.fileName,
            mimeType: photoData.mimeType,
          });
          resolvedId = uploaded.id;
          resolvedUri = uploaded.url;
          resolvedCreatedAt = uploaded.createdAt || resolvedCreatedAt;
        }

        const newPhoto: DesignPhoto = {
          ...photoData,
          id: resolvedId,
          uri: resolvedUri,
          createdAt: resolvedCreatedAt,
        };

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) =>
                    s.id === spaceId ? { ...s, photos: [...s.photos, newPhoto] } : s
                  ),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        await syncUpdatedProject(get, projectId);
        return newPhoto;
      },

      removePhoto: (projectId, spaceId, photoId) => {
        const proj = get().projects.find((p) => p.id === projectId);
        const activeVer = proj?.versions.find((v) => v.id === proj.activeVersionId) || proj?.versions[0];
        const targetSpace = activeVer?.spaces.find((s) => s.id === spaceId);
        const targetPhoto = targetSpace?.photos.find((ph) => ph.id === photoId);

        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              versions: p.versions.map((v) => {
                if (v.id !== p.activeVersionId) return v;
                return {
                  ...v,
                  spaces: v.spaces.map((s) => {
                    if (s.id !== spaceId) return s;
                    return {
                      ...s,
                      photos: s.photos.filter((ph) => ph.id !== photoId),
                    };
                  }),
                  updatedAt: new Date().toISOString(),
                };
              }),
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        void syncUpdatedProject(get, projectId);

        const match = targetPhoto?.uri.match(DESIGN_PHOTO_PATH_REGEX);
        if (UUID_REGEX.test(projectId) && match) {
          void designApi.deletePhoto(projectId, match[1]).catch((err) => {
            notify(`No se pudo eliminar la imagen en el servidor. ${errorMessage(err)}`, 'danger');
          });
        }
      },

      convertDesignToBudget: (projectId) => {
        const proj = get().projects.find((p) => p.id === projectId);
        if (!proj) return null;

        const activeVersion = proj.versions.find((v) => v.id === proj.activeVersionId) || proj.versions[0];
        if (!activeVersion || activeVersion.spaces.length === 0) return null;

        const budgetStore = useBudgetStore.getState();
        const existingDraft = findLinkedDraftBudget(budgetStore.budgets, proj);
        if (existingDraft) {
          const nextChapters = buildChaptersFromDesignSpaces(
            activeVersion.spaces,
            existingDraft.chapters
          );
          budgetStore.updateBudget(existingDraft.id, { chapters: nextChapters });
          return { ...existingDraft, chapters: nextChapters };
        }

        const budgetChapters = buildChaptersFromDesignSpaces(activeVersion.spaces);
        return budgetStore.addBudget({
          lead_id: proj.leadId,
          client_name: proj.clientName,
          title: `Presupuesto: ${proj.projectName} (Basado en Diseño v${activeVersion.versionNumber})`,
          version: 1,
          status: 'draft',
          tax_scheme: 'aiu',
          admin_percentage: 10,
          contingency_percentage: 5,
          utility_percentage: 5,
          vat_percentage: 19,
          seller_commission_percentage: 0,
          chapters: budgetChapters,
        });
      },
    }),
    {
      name: 'obraflow_design_projects_storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
