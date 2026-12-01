import React, { useEffect, useRef, useState } from 'react';
import type { BottleVariant } from '../data/bottles';
import type {
  BottleAdjustment,
  BottleOverride,
  BrandConfig,
  GroupBottlePlacement,
} from '../utils/mockupGeometry';
import { loadImage } from '../utils/vesselRenderer';
import {
  StudioSceneController,
  type StageInteractionMode,
} from '../utils/threeStudioEngine';

import type { StagePanSignal, StageZoomSignal } from './BottleStage';

interface GroupSceneStageProps {
  bottles: BottleVariant[];
  placements: GroupBottlePlacement[];
  logoSrc: string;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  config: BrandConfig;
  adjustments: Record<string, BottleAdjustment>;
  overrides: Record<string, BottleOverride>;
  cameraResetSignal?: number;
  zoomSignal?: StageZoomSignal | null;
  onZoomChange?: (scale: number) => void;
  interactionMode?: StageInteractionMode;
  panSignal?: StagePanSignal | null;
  onPanChange?: (panNorm: number) => void;
}

export const GroupSceneStage: React.FC<GroupSceneStageProps> = ({
  bottles,
  placements,
  logoSrc,
  patternSrc = null,
  studioBgSrc = null,
  config,
  adjustments,
  overrides,
  cameraResetSignal = 0,
  zoomSignal = null,
  onZoomChange,
  interactionMode = 'orbit',
  panSignal = null,
  onPanChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<StudioSceneController | null>(null);
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;
  const onPanChangeRef = useRef(onPanChange);
  onPanChangeRef.current = onPanChange;

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [studioBgImg, setStudioBgImg] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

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

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const ctrl = new StudioSceneController({
      mode: 'group',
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
  }, []);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.updateGroupScene({
      bottles,
      placements,
      logoImg,
      patternImg,
      studioBgImg,
      config,
      adjustments,
      overrides,
      transparent: isTransparent,
    });
  }, [
    bottles,
    placements,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustments,
    overrides,
    fontsReady,
    isTransparent,
  ]);

  useEffect(() => {
    if (cameraResetSignal === 0) return;
    controllerRef.current?.resetCamera(false);
  }, [cameraResetSignal]);

  useEffect(() => {
    if (!zoomSignal || zoomSignal.seq === 0) return;
    if (typeof zoomSignal.scale === 'number') {
      controllerRef.current?.setZoomScale(zoomSignal.scale, Boolean(zoomSignal.immediate));
    } else if (typeof zoomSignal.stepFactor === 'number') {
      controllerRef.current?.zoomByStep(zoomSignal.stepFactor);
    }
  }, [zoomSignal]);

  useEffect(() => {
    controllerRef.current?.setInteractionMode(interactionMode);
  }, [interactionMode]);

  useEffect(() => {
    if (!panSignal || panSignal.seq === 0) return;
    controllerRef.current?.setVerticalPan(panSignal.panNorm, Boolean(panSignal.immediate));
  }, [panSignal]);

  return (
    <div
      className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#E2DFD6] select-none ${
        isTransparent
          ? 'bg-[#F4F3EF] bg-[linear-gradient(45deg,#E7E4DC_25%,transparent_25%),linear-gradient(-45deg,#E7E4DC_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E7E4DC_75%),linear-gradient(-45deg,transparent_75%,#E7E4DC_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]'
          : 'bg-[#F5F4F0]'
      }`}
      data-testid="group-scene-stage"
    >
      <div
        ref={mountRef}
        aria-label="Interactive 3D composite group studio scene preview"
        className={`h-full w-full touch-none ${
          interactionMode === 'pan' ? 'cursor-move' : 'cursor-grab active:cursor-grabbing'
        }`}
      />
    </div>
  );
};
