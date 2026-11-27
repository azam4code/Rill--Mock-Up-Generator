import kitchenMarbleImg from '../assets/images/scene_kitchen_marble_1795796163570.jpg';
import bathroomTravertineImg from '../assets/images/scene_bathroom_travertine_1795796164663.jpg';
import oakShelfImg from '../assets/images/scene_oak_shelf_1795796165157.jpg';
import basaltSpaImg from '../assets/images/scene_basalt_spa_1795796165752.jpg';
import limestoneTerraceImg from '../assets/images/scene_limestone_terrace_1795796165745.jpg';
import type { HeroAspectRatioId, HeroBottleMode } from '../utils/heroSocialMath';

export interface HeroScenePreset {
  id: string;
  name: string;
  roomType: string;
  imageUrl: string;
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
