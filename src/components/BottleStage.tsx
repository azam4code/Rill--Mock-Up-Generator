import React, { useEffect, useRef, useState } from 'react';
import type { BottleVariant } from '../data/bottles';
import {
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
} from '../utils/mockupGeometry';
import { loadImage } from '../utils/vesselRenderer';
import {
  StudioSceneController,
  threeSnapshotEngine,
  type StageInteractionMode,
} from '../utils/threeStudioEngine';

export interface StageZoomSignal {
  seq: number;
  scale?: number;
  stepFactor?: number;
  immediate?: boolean;
}

export interface StagePanSignal {
  seq: number;
  panNorm: number;
  immediate?: boolean;
}

interface BottleStageProps {
  bottle: BottleVariant;
  logoSrc: string;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  config: BrandConfig;
  adjustment?: BottleAdjustment;
  override?: BottleOverride;
  showGuides?: boolean;
  interactive?: boolean;
  inspectLabel?: boolean;
  cameraResetSignal?: number;
  zoomSignal?: StageZoomSignal | null;
  onZoomChange?: (scale: number) => void;
  interactionMode?: StageInteractionMode;
  panSignal?: StagePanSignal | null;
  onPanChange?: (panNorm: number) => void;
  className?: string;
  renderResolution?: number;
}

export const BottleStage: React.FC<BottleStageProps> = ({
  bottle,
  logoSrc,
  patternSrc = null,
  studioBgSrc = null,
  config,
  adjustment = DEFAULT_ADJUSTMENT,
  override,
  showGuides = false,
  interactive = false,
  inspectLabel = false,
  cameraResetSignal = 0,
  zoomSignal = null,
  onZoomChange,
  interactionMode = 'orbit',
  panSignal = null,
  onPanChange,
  className = '',
  renderResolution = 768,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<StudioSceneController | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;
  const onPanChangeRef = useRef(onPanChange);
  onPanChangeRef.current = onPanChange;

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [studioBgImg, setStudioBgImg] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  const dprScale =
    typeof window !== 'undefined' ? Math.max(1.3, Math.min(2.0, window.devicePixelRatio || 1)) : 1.4;
  const canvasWidth = Math.round(renderResolution * dprScale);
  const canvasHeight = Math.round((canvasWidth * 1200) / 896);

  useEffect(() => {
    let active = true;
    loadImage(logoSrc)
      .then((img) => {
        if (active) setLogoImg(img);
      })
      .catch(() => {
        if (active) setLogoImg(null);
      });
    return () => {
      active = false;
    };
  }, [logoSrc]);

  useEffect(() => {
    if (!patternSrc) {
      setPatternImg(null);
      return;
    }
    let active = true;
    loadImage(patternSrc)
      .then((img) => {
        if (active) setPatternImg(img);
      })
      .catch(() => {
        if (active) setPatternImg(null);
      });
    return () => {
      active = false;
    };
  }, [patternSrc]);

  useEffect(() => {
    if (!studioBgSrc) {
      setStudioBgImg(null);
      return;
    }
    let active = true;
    loadImage(studioBgSrc)
      .then((img) => {
        if (active) setStudioBgImg(img);
      })
      .catch(() => {
        if (active) setStudioBgImg(null);
      });
    return () => {
      active = false;
    };
  }, [studioBgSrc]);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  const isTransparent = config.exportBackground === 'transparent';

  // Mount / unmount live interactive 3D Three.js stage when `interactive` is true
  useEffect(() => {
    if (!interactive) return;
    const container = mountRef.current;
    if (!container) return;

    const ctrl = new StudioSceneController({
      mode: 'single',
      container,
      interactive: true,
      onZoomChange: (scale) => onZoomChangeRef.current?.(scale),
      onPanChange: (panNorm) => onPanChangeRef.current?.(panNorm),
    });
    controllerRef.current = ctrl;

    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [interactive]);

  // Push geometry / texture / lighting updates to interactive controller
  useEffect(() => {
    if (!interactive) return;
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.updateSingleScene({
      bottle,
      logoImg,
      patternImg,
      studioBgImg,
      config,
      adjustment,
      override,
      transparent: isTransparent,
      inspectLabel,
    });
  }, [
    interactive,
    bottle,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustment,
    override,
    isTransparent,
    fontsReady,
  ]);

  // Smoothly animate 3D camera zoom when Inspect Label toggles
  useEffect(() => {
    if (!interactive) return;
    controllerRef.current?.setInspectLabel(inspectLabel);
  }, [interactive, inspectLabel]);

  // Switch OrbitControls primary drag between Orbit (Rotate) and Pan (Slide)
  useEffect(() => {
    if (!interactive) return;
    controllerRef.current?.setInteractionMode(interactionMode);
  }, [interactive, interactionMode]);

  // Reset 3D OrbitControls camera via signal
  useEffect(() => {
    if (!interactive || cameraResetSignal === 0) return;
    controllerRef.current?.resetCamera(false);
  }, [interactive, cameraResetSignal]);

  // Trigger deep macro zoom or step zoom from studio toolbar/slider
  useEffect(() => {
    if (!interactive || !zoomSignal || zoomSignal.seq === 0) return;
    if (typeof zoomSignal.scale === 'number') {
      controllerRef.current?.setZoomScale(zoomSignal.scale, Boolean(zoomSignal.immediate));
    } else if (typeof zoomSignal.stepFactor === 'number') {
      controllerRef.current?.zoomByStep(zoomSignal.stepFactor);
    }
  }, [interactive, zoomSignal]);

  // Trigger vertical pan along vessel (base <-> trigger top) from scan controls
  useEffect(() => {
    if (!interactive || !panSignal || panSignal.seq === 0) return;
    controllerRef.current?.setVerticalPan(panSignal.panNorm, Boolean(panSignal.immediate));
  }, [interactive, panSignal]);

  // Non-interactive cards (Grid / Lineup): share single offscreen WebGL snapshot renderer
  useEffect(() => {
    if (interactive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    threeSnapshotEngine.renderVesselSnapshotToCanvas(
      canvas,
      bottle,
      logoImg,
      patternImg,
      studioBgImg,
      config,
      adjustment,
      override,
      isTransparent,
      renderResolution >= 600 ? 8.5 : 7.0
    );
  }, [
    interactive,
    bottle,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustment,
    override,
    isTransparent,
    fontsReady,
    canvasWidth,
    canvasHeight,
    renderResolution,
  ]);

  const guideMetrics = showGuides
    ? computePlacementMetrics(
        bottle.bounds,
        bottle.tone,
        config,
        adjustment,
        896 / 1200,
        override?.useCustomPose && override.transform
          ? override.transform.yawDeg
          : config.transform?.yawDeg ?? 0
      )
    : null;

  return (
    <div
      className={`relative aspect-[896/1200] w-full overflow-hidden select-none ${
        isTransparent
          ? 'bg-[#F4F3EF] bg-[linear-gradient(45deg,#E7E4DC_25%,transparent_25%),linear-gradient(-45deg,#E7E4DC_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E7E4DC_75%),linear-gradient(-45deg,transparent_75%,#E7E4DC_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]'
          : 'bg-[#F5F4F0]'
      } ${className}`}
      data-testid={`bottle-stage-${bottle.id}`}
    >
      {interactive ? (
        <div
          ref={mountRef}
          aria-label={`${bottle.name} interactive 3D mockup`}
          className={`h-full w-full touch-none ${
            interactionMode === 'pan' ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          aria-label={`${bottle.name} studio mockup`}
          className="block h-full w-full"
        />
      )}

      {/* Optional millimeter-calibrated alignment guide overlay */}
      {showGuides && guideMetrics && (
        <svg
          viewBox="0 0 896 1200"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line
            x1={guideMetrics.bounds.centerX * 896}
            y1={140}
            x2={guideMetrics.bounds.centerX * 896}
            y2={1100}
            stroke="rgba(31, 58, 40, 0.55)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <rect
            x={guideMetrics.labelArea.x * 896}
            y={guideMetrics.labelArea.y * 1200}
            width={guideMetrics.labelArea.width * 896}
            height={guideMetrics.labelArea.height * 1200}
            fill="none"
            stroke="rgba(31, 58, 40, 0.48)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <line
            x1={140}
            y1={guideMetrics.lockupBottomY * 1200}
            x2={756}
            y2={guideMetrics.lockupBottomY * 1200}
            stroke="rgba(155, 59, 43, 0.72)"
            strokeWidth="2"
          />
          <line
            x1={140}
            y1={guideMetrics.bounds.shoulderY * 1200}
            x2={756}
            y2={guideMetrics.bounds.shoulderY * 1200}
            stroke="rgba(31, 58, 40, 0.42)"
            strokeWidth="2"
          />
        </svg>
      )}
    </div>
  );
};
