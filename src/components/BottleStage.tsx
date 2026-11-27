import React, { useEffect, useRef, useState } from 'react';
import type { BottleVariant } from '../data/bottles';
import {
  DEFAULT_ADJUSTMENT,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
} from '../utils/mockupGeometry';
import { loadImage, renderVesselToCanvas } from '../utils/vesselRenderer';

interface BottleStageProps {
  bottle: BottleVariant;
  logoSrc: string;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  config: BrandConfig;
  adjustment?: BottleAdjustment;
  override?: BottleOverride;
  showGuides?: boolean;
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
  className = '',
  renderResolution = 768,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [studioBgImg, setStudioBgImg] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  const dprScale =
    typeof window !== 'undefined' ? Math.max(1.5, Math.min(2.2, window.devicePixelRatio || 1)) : 1.5;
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderVesselToCanvas(canvas, bottle, logoImg, config, adjustment, showGuides, {
      transparent: isTransparent,
      patternImg,
      studioBgImg,
      override,
    });
  }, [
    bottle,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustment,
    override,
    showGuides,
    fontsReady,
    isTransparent,
    canvasWidth,
    canvasHeight,
  ]);

  return (
    <div
      className={`relative aspect-[896/1200] w-full overflow-hidden select-none ${
        isTransparent
          ? 'bg-[#F4F3EF] bg-[linear-gradient(45deg,#E7E4DC_25%,transparent_25%),linear-gradient(-45deg,#E7E4DC_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E7E4DC_75%),linear-gradient(-45deg,transparent_75%,#E7E4DC_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]'
          : 'bg-[#F5F4F0]'
      } ${className}`}
      data-testid={`bottle-stage-${bottle.id}`}
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        aria-label={`${bottle.name} studio mockup`}
        className="block h-full w-full"
      />
    </div>
  );
};
