import React, { useEffect, useRef, useState } from 'react';
import type { BottleVariant } from '../data/bottles';
import type {
  BottleAdjustment,
  BottleOverride,
  BrandConfig,
  GroupBottlePlacement,
} from '../utils/mockupGeometry';
import { loadImage } from '../utils/vesselRenderer';
import { renderGroupSceneToCanvas } from '../utils/groupSceneRenderer';

interface GroupSceneStageProps {
  bottles: BottleVariant[];
  placements: GroupBottlePlacement[];
  logoSrc: string;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  config: BrandConfig;
  adjustments: Record<string, BottleAdjustment>;
  overrides: Record<string, BottleOverride>;
  renderWidth?: number;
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
  renderWidth = 1440,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [studioBgImg, setStudioBgImg] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  const dprScale =
    typeof window !== 'undefined' ? Math.max(1.4, Math.min(2.0, window.devicePixelRatio || 1)) : 1.4;
  const canvasWidth = Math.round(renderWidth * dprScale);
  const canvasHeight = Math.round((canvasWidth * 10) / 16);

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
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderGroupSceneToCanvas(
      canvas,
      bottles,
      placements,
      logoImg,
      config,
      adjustments,
      overrides,
      {
        transparent: isTransparent,
        patternImg,
        studioBgImg,
      }
    );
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
    canvasWidth,
    canvasHeight,
  ]);

  return (
    <div
      className={`relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#E2DFD6] select-none ${
        isTransparent
          ? 'bg-[#F4F3EF] bg-[linear-gradient(45deg,#E7E4DC_25%,transparent_25%),linear-gradient(-45deg,#E7E4DC_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E7E4DC_75%),linear-gradient(-45deg,transparent_75%,#E7E4DC_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]'
          : 'bg-[#F5F4F0]'
      }`}
      data-testid="group-scene-stage"
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        aria-label="Composite group studio scene preview"
        className="block h-full w-full"
      />
    </div>
  );
};
