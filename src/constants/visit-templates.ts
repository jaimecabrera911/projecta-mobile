// src/constants/visit-templates.ts
// Plantillas técnicas de levantamiento inicial en Markdown para ObraFlow (HU-04).

export interface VisitTemplate {
  id: string;
  name: string;
  icon: string;
  category: 'Baño' | 'Cocina' | 'Pisos' | 'Total' | 'Libre';
  description: string;
  markdown: string;
}

export const VISIT_TEMPLATES: VisitTemplate[] = [
  {
    id: 'tpl_bano',
    name: 'Remodelación de Baño',
    icon: 'water-outline',
    category: 'Baño',
    description: 'Medidas de zona húmeda, enchapes, redes hidrosanitarias y nicho.',
    markdown: `## Diagnóstico Técnico: Baño

### 1. Dimensiones y Levantamiento
| Elemento | Medidas (m) | Área / Cantidad |
| :--- | :--- | :--- |
| Piso | 1.80 x 2.20 | 3.96 m² |
| Muros a enchapar | Altura 2.40 | 19.2 m² |
| Ducha / Cabina | 0.90 x 1.20 | 1 unidad |

### 2. Viabilidad e Instalaciones
- [ ] Presión de agua adecuada en regadera y lavamanos
- [ ] Tubería actual: PVC (requiere reubicación de desagüe)
- [ ] Punto eléctrico GFCI certificado a 1.20m de piso
- [ ] Impermeabilización de zona húmeda con membrana
- [ ] Ventilación natural / extractor funcional

> [!WARNING]
> Verificar red de desagüe del piso inferior antes de demoler placa para prevenir filtraciones.

### 3. Observaciones de Obra
- Cliente solicita nicho jabonero empotrado en zona de ducha (30x60 cm).
- Retiro de sanitario antiguo y desmonte de enchape cerámico existente.
`,
  },
  {
    id: 'tpl_cocina',
    name: 'Remodelación de Cocina',
    icon: 'restaurant-outline',
    category: 'Cocina',
    description: 'Mesón, muebles altos/bajos, red de gas, campana y tomas eléctricas.',
    markdown: `## Diagnóstico Técnico: Cocina

### 1. Dimensiones y Levantamiento
| Elemento | Medidas (m) | Área / Cantidad |
| :--- | :--- | :--- |
| Mesón principal | 2.60 x 0.60 | 1.56 m² (Cuarzo/Granito) |
| Salpicadero (Backsplash) | 2.60 x 0.60 | 1.56 m² |
| Muebles altos | Altura 0.70 | 2.60 m lineales |
| Muebles bajos | Altura 0.85 | 2.60 m lineales |

### 2. Viabilidad e Instalaciones
- [ ] Punto de gas natural: requiere válvula de corte y certificación
- [ ] Toma eléctrica dedicada 220V para horno/estufa de inducción
- [ ] Desagüe de lavaplatos en 2 pulgadas con trampa de grasas
- [ ] Salida exterior para campana extractora
- [ ] Placa nivelada para porcelanato rectificado

> [!NOTE]
> La red de gas actual pasa por muro a demoler. Se requiere desvío certificado por técnico RITE.

### 3. Observaciones de Obra
- Espacio para nevera: 0.92m ancho x 1.85m alto con punto hidráulico para dispensador de hielo.
`,
  },
  {
    id: 'tpl_pisos_pintura',
    name: 'Pisos y Pintura',
    icon: 'color-palette-outline',
    category: 'Pisos',
    description: 'Cuantificación de m² de pisos, nivelación, fisuras y cielos rasos.',
    markdown: `## Diagnóstico Técnico: Pisos y Pintura

### 1. Cuantificación de Áreas
| Zona | Acabado Actual | Estado | Área m² |
| :--- | :--- | :--- | :--- |
| Sala - Comedor | Laminado desgastado | Desmonte total | 28.5 m² |
| Alcoba Principal | Alfombra antigua | Retiro y pulido | 16.0 m² |
| Alcoba 2 | Cerámica antigua | Sobre-enchape viable | 12.0 m² |
| Muros y Cielos | Estuco con fisuras | Resane + 2 manos | 125.0 m² |

### 2. Viabilidad y Superficies
- [ ] Medición de humedad en muros perimetrales
- [ ] Desnivel de piso < 3mm en 2 metros lineales
- [ ] Retiro de zócalos existentes y guardaescobas
- [ ] Reparación de fisuras no estructurales con cinta fibra de vidrio
- [ ] Aplicación de imprimante sellador antes de pintura tipo 1

> [!TIP]
> Se recomienda nivelación con mortero autonivelante de 3mm antes de instalar SPC o porcelanato.
`,
  },
  {
    id: 'tpl_remodelacion_total',
    name: 'Remodelación Total',
    icon: 'home-outline',
    category: 'Total',
    description: 'Levantamiento integral, cuadro de áreas por ambientes y régimen de PH.',
    markdown: `## Levantamiento Integral de Inmueble

### 1. Cuadro General de Áreas
| Espacio | Metraje m² | Alcance Prioritario |
| :--- | :--- | :--- |
| Zona Social | 32.0 m² | Pisos, cielos rasos drywall, iluminación LED |
| Cocina y Ropas | 14.0 m² | Demolición muro, mesón isla, hidrosanitario |
| Baño Principal | 4.5 m² | Enchape total, nicho, cambio de aparatos |
| Baño Social | 3.2 m² | Cambio de mueble, sanitario y pintura |
| Habitaciones (3) | 38.0 m² | Cambio de piso a SPC, closets y carpintería |

### 2. Viabilidad Estructural y Normativa de PH
- [ ] Muros a intervenir son no estructurales (tabiquería liviana)
- [ ] Reglamento de PH: horario de ruido permitido 8:00 AM - 5:00 PM
- [ ] Uso de ascensor de carga y protección de zonas comunes
- [ ] Punto de acopio de escombros autorizado en sótano
- [ ] Capacidad de carga del tablero eléctrico principal (Monofásico/Bifásico)

> [!IMPORTANT]
> Solicitar permiso de remodelación a la administración del edificio antes de iniciar demolición.
`,
  },
];
