import kitchenMarbleImg from '../assets/images/scene_kitchen_marble_1795796163570.jpg';
import bathroomTravertineImg from '../assets/images/scene_bathroom_travertine_1795796164663.jpg';
import oakShelfImg from '../assets/images/scene_oak_shelf_1795796165157.jpg';
import basaltSpaImg from '../assets/images/scene_basalt_spa_1795796165752.jpg';
import limestoneTerraceImg from '../assets/images/scene_limestone_terrace_1795796165745.jpg';
import type { HeroAspectRatioId, HeroBottleMode } from '../utils/heroSocialMath';

export type ThreeHeroSceneKind =
  | '3d-plaster-oak'
  | '3d-sage-brass'
  | '3d-walnut-marble'
  | '3d-travertine-gallery';

export interface HeroScenePreset {
  id: string;
  name: string;
  roomType: string;
  imageUrl: string;
  threeSceneKind?: ThreeHeroSceneKind;
  previewGradient?: string;
  defaultFloorY: number;
  defaultAnchorX: number;
  defaultScale: number;
  defaultLightAngleDeg: number;
  defaultWarmth: number;
  defaultShadowIntensity: number;
  defaultReflectivity: number;
  defaultOverlayTheme: 'dark' | 'light';
  recommendedBottleMode: HeroBottleMode;
  recommendedAspect: HeroAspectRatioId;
}

export const HERO_SCENE_PRESETS: HeroScenePreset[] = [
  // Native Three.js / WebGL 8K Minimalist Architectural Kitchens & Studio Sets
  {
    id: '3d-plaster-oak',
    name: '3D Plaster & Oak Kitchen',
    roomType: 'WebGL 8K · Minimalist Counter',
    imageUrl: '',
    threeSceneKind: '3d-plaster-oak',
    previewGradient: 'linear-gradient(155deg, #CFCAC0 0%, #DFD9CE 56%, #B48F64 58%, #8F6C45 100%)',
    defaultFloorY: 0.72,
    defaultAnchorX: 0.56,
    defaultScale: 0.96,
    defaultLightAngleDeg: 38,
    defaultWarmth: 8,
    defaultShadowIntensity: 0.76,
    defaultReflectivity: 0.08,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: '3d-sage-brass',
    name: '3D Sage & Brass Kitchen',
    roomType: 'WebGL 8K · Marble Counter',
    imageUrl: '',
    threeSceneKind: '3d-sage-brass',
    previewGradient: 'linear-gradient(155deg, #EAE9E4 0%, #D9DAD3 56%, #9EAE99 58%, #7E907B 100%)',
    defaultFloorY: 0.75,
    defaultAnchorX: 0.54,
    defaultScale: 0.94,
    defaultLightAngleDeg: -34,
    defaultWarmth: 4,
    defaultShadowIntensity: 0.72,
    defaultReflectivity: 0.14,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: '3d-walnut-marble',
    name: '3D Walnut & Noir Island',
    roomType: 'WebGL 8K · Dark Stone Island',
    imageUrl: '',
    threeSceneKind: '3d-walnut-marble',
    previewGradient: 'linear-gradient(155deg, #3A2E25 0%, #523F31 54%, #1A1B1C 56%, #0E0F10 100%)',
    defaultFloorY: 0.74,
    defaultAnchorX: 0.55,
    defaultScale: 0.94,
    defaultLightAngleDeg: -42,
    defaultWarmth: 10,
    defaultShadowIntensity: 0.85,
    defaultReflectivity: 0.24,
    defaultOverlayTheme: 'light',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: '3d-travertine-gallery',
    name: '3D Travertine Atelier',
    roomType: 'WebGL 8K · Apple Plinth Stage',
    imageUrl: '',
    threeSceneKind: '3d-travertine-gallery',
    previewGradient: 'linear-gradient(155deg, #F3F1EC 0%, #E7E2D8 56%, #D7CBB8 58%, #C4B69F 100%)',
    defaultFloorY: 0.78,
    defaultAnchorX: 0.54,
    defaultScale: 0.96,
    defaultLightAngleDeg: 28,
    defaultWarmth: 4,
    defaultShadowIntensity: 0.68,
    defaultReflectivity: 0.06,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  // High-Res Curated User Architectural Kitchen Backdrops
  {
    id: 'user-sage-brass-kitchen',
    name: 'Sage & Brass Kitchen',
    roomType: 'Uploaded Kitchen · Best Match',
    imageUrl: '/assets/aistudio/image_52dc30e5.png',
    defaultFloorY: 0.825,
    defaultAnchorX: 0.49,
    defaultScale: 0.68,
    defaultLightAngleDeg: -36,
    defaultWarmth: 4,
    defaultShadowIntensity: 0.85,
    defaultReflectivity: 0.14,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: 'user-plaster-oak-counter',
    name: 'Sunlit Plaster & Oak',
    roomType: 'Uploaded Kitchen · Minimal',
    imageUrl: '/assets/aistudio/image_1974555d.png',
    defaultFloorY: 0.66,
    defaultAnchorX: 0.60,
    defaultScale: 0.62,
    defaultLightAngleDeg: 40,
    defaultWarmth: 10,
    defaultShadowIntensity: 0.82,
    defaultReflectivity: 0.08,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'duo',
    recommendedAspect: '16:9',
  },
  {
    id: 'user-walnut-island',
    name: 'Walnut & Black Island',
    roomType: 'Uploaded Kitchen · Modern',
    imageUrl: '/assets/aistudio/image_7b16fb60.png',
    defaultFloorY: 0.62,
    defaultAnchorX: 0.42,
    defaultScale: 0.54,
    defaultLightAngleDeg: -42,
    defaultWarmth: 10,
    defaultShadowIntensity: 0.82,
    defaultReflectivity: 0.22,
    defaultOverlayTheme: 'light',
    recommendedBottleMode: 'duo',
    recommendedAspect: '16:9',
  },
  {
    id: 'kitchen-marble',
    name: 'Sunlit Kitchen Marble',
    roomType: 'Kitchen Counter',
    imageUrl: kitchenMarbleImg,
    defaultFloorY: 0.84,
    defaultAnchorX: 0.65,
    defaultScale: 0.88,
    defaultLightAngleDeg: -38,
    defaultWarmth: 8,
    defaultShadowIntensity: 0.82,
    defaultReflectivity: 0.14,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: 'bathroom-travertine',
    name: 'Travertine Bath Vanity',
    roomType: 'Bathroom Vanity',
    imageUrl: bathroomTravertineImg,
    defaultFloorY: 0.77,
    defaultAnchorX: 0.62,
    defaultScale: 0.86,
    defaultLightAngleDeg: 32,
    defaultWarmth: 10,
    defaultShadowIntensity: 0.72,
    defaultReflectivity: 0.08,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'duo',
    recommendedAspect: '16:9',
  },
  {
    id: 'oak-shelf',
    name: 'Scandi Oak & Plaster',
    roomType: 'Utility / Shelf',
    imageUrl: oakShelfImg,
    defaultFloorY: 0.81,
    defaultAnchorX: 0.66,
    defaultScale: 0.86,
    defaultLightAngleDeg: -42,
    defaultWarmth: 12,
    defaultShadowIntensity: 0.78,
    defaultReflectivity: 0.04,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: 'basalt-spa',
    name: 'Moody Basalt Spa',
    roomType: 'Dark Stone Vanity',
    imageUrl: basaltSpaImg,
    defaultFloorY: 0.79,
    defaultAnchorX: 0.64,
    defaultScale: 0.86,
    defaultLightAngleDeg: -48,
    defaultWarmth: 16,
    defaultShadowIntensity: 0.95,
    defaultReflectivity: 0.12,
    defaultOverlayTheme: 'light',
    recommendedBottleMode: 'trio',
    recommendedAspect: '16:9',
  },
  {
    id: 'limestone-terrace',
    name: 'Sunlit Limestone Arch',
    roomType: 'Editorial Banner',
    imageUrl: limestoneTerraceImg,
    defaultFloorY: 0.81,
    defaultAnchorX: 0.64,
    defaultScale: 0.88,
    defaultLightAngleDeg: 40,
    defaultWarmth: 14,
    defaultShadowIntensity: 0.86,
    defaultReflectivity: 0.06,
    defaultOverlayTheme: 'dark',
    recommendedBottleMode: 'single',
    recommendedAspect: '16:9',
  },
];
