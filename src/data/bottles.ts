export interface CylinderBounds {
  /** Horizontal center of the bottle cylinder in normalized [0..1] image width */
  centerX: number;
  /** Cylinder diameter in normalized [0..1] image width */
  bodyWidth: number;
  /** Top edge of cylindrical body (just below shoulder curve) in normalized [0..1] image height */
  shoulderY: number;
  /** Bottom edge of bottle base in normalized [0..1] image height */
  baseY: number;
}

export type BottleTone = 'cream' | 'sage' | 'forest';
export type ClosureType =
  | 'disc-top'
  | 'ergonomic-trigger'
  | 'fine-mist'
  | 'heavy-trigger'
  | 'pump'
  | 'tall-disc-top';

export interface BottleVariant {
  id: string;
  code: string;
  name: string;
  shortName: string;
  productTitle: string;
  productSubtitle: string;
  bodyColorName: string;
  bodyHex: string;
  closureType: ClosureType;
  closureName: string;
  closureHex: string;
  tone: BottleTone;
  capacityLabel: string;
  imageUrl: string;
  prompt: string;
  bounds: CylinderBounds;
}

export const DEFAULT_LOGO_URL = '/assets/aistudio/Frame_3_c6c1b9ff.png';
export const DEFAULT_LOGO_ASPECT_RATIO = 2880 / 1728; // 5:3 (1.6667)

export const BOTTLE_VARIANTS: BottleVariant[] = [
  {
    id: 'cream-disc-top',
    code: '01',
    name: 'Cream Bottle, Disc-Top',
    shortName: 'Cream · Disc-Top',
    productTitle: 'SURFACE',
    productSubtitle: 'Multi-Purpose Concentrate',
    bodyColorName: 'Warm Mineral Stone',
    bodyHex: '#D5CDC0',
    closureType: 'disc-top',
    closureName: 'Flush Disc-Top Cap',
    closureHex: '#D5CDC0',
    tone: 'cream',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/cream_bottle_disc_top_1795782562874.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte warm stone cylindrical cleaner bottle, standing at attention. This is a clean, empty mockup with no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a simple, matte black disc-top cap, perfectly centered on the cylindrical neck. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface. The perspective is a straight-on, eye-level front view, capturing the full height and cylindrical shape.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
  {
    id: 'sage-trigger-sprayer',
    code: '02',
    name: 'Sage Bottle, Trigger Sprayer',
    shortName: 'Sage · Trigger Sprayer',
    productTitle: 'KITCHEN',
    productSubtitle: 'Daily Counter & Grease Spray',
    bodyColorName: 'Mineral Pistachio Sage',
    bodyHex: '#9EB096',
    closureType: 'ergonomic-trigger',
    closureName: 'Ergonomic Trigger Sprayer',
    closureHex: '#9EB096',
    tone: 'sage',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/sage_bottle_trigger_sprayer_1795782562668.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte pistachio sage cylindrical cleaner bottle, standing upright. This is a clean, empty mockup with absolutely no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a clean, matte black, ergonomic trigger sprayer nozzle, perfectly centered and attached to the cylindrical neck. The bottle maintains the exact same height, diameter, and shoulder silhouette as the cream bottle. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
  {
    id: 'cream-fine-mist',
    code: '03',
    name: 'Cream Bottle, Fine-Mist Trigger',
    shortName: 'Cream · Fine-Mist',
    productTitle: 'GLASS',
    productSubtitle: 'Streak-Free Mirror & Window Mist',
    bodyColorName: 'Warm Mineral Stone',
    bodyHex: '#CFC4B4',
    closureType: 'fine-mist',
    closureName: 'Precision Fine-Mist Trigger',
    closureHex: '#CFC4B4',
    tone: 'cream',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/cream_bottle_fine_mist_1795782563423.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte warm stone cylindrical cleaner bottle, identical in height, diameter, and shoulder shape to the previous bottles. This is a clean, empty mockup with absolutely no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a clean, matte black, precision fine-mist trigger sprayer nozzle, perfectly centered and attached to the cylindrical neck. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
  {
    id: 'dark-green-heavy-trigger',
    code: '04',
    name: 'Dark Green Bottle, Heavy-Duty Trigger',
    shortName: 'Forest · Heavy Trigger',
    productTitle: 'BATH',
    productSubtitle: 'Tile, Tub & Fixture Cleaner',
    bodyColorName: 'Deep Botanical Forest',
    bodyHex: '#243829',
    closureType: 'heavy-trigger',
    closureName: 'Architectural Heavy-Duty Trigger',
    closureHex: '#243829',
    tone: 'forest',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/dark_green_heavy_trigger_1795782563679.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte forest dark cylindrical cleaner bottle, maintaining the exact same height, diameter, and shoulder silhouette as the previous bottles. This is a clean, empty mockup with absolutely no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a clean, matte black, heavy-duty ergonomic trigger sprayer nozzle, perfectly centered and attached to the cylindrical neck. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
  {
    id: 'sage-silver-pump',
    code: '05',
    name: 'Sage Bottle, Dispensing Pump',
    shortName: 'Sage · Precision Pump',
    productTitle: 'WASH',
    productSubtitle: 'Hand & Dish Botanical Soap',
    bodyColorName: 'Mineral Pistachio Sage',
    bodyHex: '#9EB096',
    closureType: 'pump',
    closureName: 'Precision Dispensing Pump',
    closureHex: '#9EB096',
    tone: 'sage',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/sage_bottle_silver_pump_1795782564835.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte pistachio sage cylindrical cleaner bottle, identical in height, diameter, and shoulder shape to the previous bottles. This is a clean, empty mockup with absolutely no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a clean, polished silver metallic collar and a minimal, matte black, sleek dispensing pump head, perfectly centered and attached to the cylindrical neck. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights on the metallic collar and the matte plastic, and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
  {
    id: 'cream-dark-green-cap',
    code: '06',
    name: 'Cream Bottle, Architectural Cap',
    shortName: 'Cream · Architectural Cap',
    productTitle: 'FLOOR',
    productSubtitle: 'Wood & Stone Concentrate',
    bodyColorName: 'Warm Mineral Stone',
    bodyHex: '#D5CDC0',
    closureType: 'tall-disc-top',
    closureName: 'Tall Architectural Disc-Top',
    closureHex: '#D5CDC0',
    tone: 'cream',
    capacityLabel: '500 ml',
    imageUrl: '/src/assets/images/cream_bottle_dark_green_cap_1795782565269.jpg',
    prompt:
      'A photorealistic, unbranded studio product shot of a single, matte warm stone cylindrical cleaner bottle, maintaining the exact same height, diameter, and shoulder silhouette as the previous bottles. This is a clean, empty mockup with absolutely no text, logos, branding, or labels of any kind applied to the bottle surface. The bottle is topped with a matte forest dark disc-top cap, perfectly centered and flush with the cylindrical neck. The lighting is soft, even, diffused studio illumination from the front, creating gentle highlights on the matte surfaces, and a very subtle, soft contact shadow directly beneath the base of the bottle on the clean, neutral white studio surface.',
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.885,
    },
  },
];
