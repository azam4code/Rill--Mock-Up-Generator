import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { BottleVariant } from '../data/bottles';
import { HERO_SCENE_PRESETS } from '../data/heroScenes';
import type { BottleAdjustment, BottleOverride, BrandConfig } from '../utils/mockupGeometry';
import { HERO_ASPECT_SPECS, type HeroStageConfig } from '../utils/heroSocialMath';
import { clamp, isDrawableImageSource } from '../utils/mockupGeometry';
import { loadImage } from '../utils/vesselRenderer';
import {
  applyBrushInpaintToWorkingCanvas,
  renderHeroSceneToCanvas,
} from '../utils/heroSceneRenderer';

interface HeroSocialStageProps {
  bottles: BottleVariant[];
  selectedBottleId: string;
  logoSrc: string;
  patternSrc?: string | null;
  sceneImageUrl: string;
  brandConfig: BrandConfig;
  heroConfig: HeroStageConfig;
  adjustments: Record<string, BottleAdjustment>;
  overrides: Record<string, BottleOverride>;
  showGuides: boolean;
  replaceBrushActive: boolean;
  brushSizePx: number;
  resetPlateSignal: number;
  undoPlateSignal: number;
  onUndoDepthChange: (depth: number) => void;
  onWorkingCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onMoveAnchor: (patch: { anchorX?: number; floorY?: number }) => void;
}

export const HeroSocialStage: React.FC<HeroSocialStageProps> = ({
  bottles,
  selectedBottleId,
  logoSrc,
  patternSrc = null,
  sceneImageUrl,
  brandConfig,
  heroConfig,
  adjustments,
  overrides,
  showGuides,
  replaceBrushActive,
  brushSizePx,
  resetPlateSignal,
  undoPlateSignal,
  onUndoDepthChange,
  onWorkingCanvasReady,
  onMoveAnchor,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokeCanvasRef = useRef<HTMLCanvasElement>(null);
  const workingBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalBgDataRef = useRef<ImageData | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const strokePointsRef = useRef<{ x: number; y: number }[]>([]);
  const dragModeRef = useRef<'none' | 'move-bottle' | 'brush'>('none');
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    anchorX: number;
    floorY: number;
  } | null>(null);

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [bgVersion, setBgVersion] = useState(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [hoverPos, setHoverPos] = useState<{ xPct: number; yPct: number } | null>(null);

  const aspectSpec = HERO_ASPECT_SPECS[heroConfig.aspectRatio];
  const isTransparent = brandConfig.exportBackground === 'transparent';

  // Crisp HiDPI backing dimensions tailored to selected aspect ratio
  const longSide = 1480;
  const dpr =
    typeof window !== 'undefined' ? Math.max(1.25, Math.min(1.85, window.devicePixelRatio || 1)) : 1.35;
  const targetW =
    aspectSpec.ratio >= 1
      ? Math.round(longSide * dpr)
      : Math.round(longSide * aspectSpec.ratio * dpr);
  const targetH = Math.round(targetW / aspectSpec.ratio);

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

  const activeHeroPreset = HERO_SCENE_PRESETS.find((s) => s.id === heroConfig.sceneId);
  const isNative3DScene = Boolean(activeHeroPreset?.threeSceneKind);

  // Load room plate or uploaded reference image into editable clean-plate canvas
  useEffect(() => {
    if (!sceneImageUrl || isNative3DScene) {
      workingBgCanvasRef.current = null;
      originalBgDataRef.current = null;
      undoStackRef.current = [];
      onUndoDepthChange(0);
      onWorkingCanvasReady(null);
      setBgVersion((v) => v + 1);
      return;
    }

    let active = true;
    loadImage(sceneImageUrl)
      .then((img) => {
        if (!active) return;
        if (!isDrawableImageSource(img)) {
          throw new Error('Scene image is not drawable');
        }
        const maxDim = 2400;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(2, Math.round(img.naturalWidth * scale));
        const h = Math.max(2, Math.round(img.naturalHeight * scale));

        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const oCtx = off.getContext('2d', { willReadFrequently: true });
        if (oCtx) {
          oCtx.drawImage(img, 0, 0, w, h);
          originalBgDataRef.current = oCtx.getImageData(0, 0, w, h);
        }
        workingBgCanvasRef.current = off;
        undoStackRef.current = [];
        onUndoDepthChange(0);
        onWorkingCanvasReady(off);
        setBgVersion((v) => v + 1);
      })
      .catch(() => {
        if (!active) return;
        workingBgCanvasRef.current = null;
        originalBgDataRef.current = null;
        undoStackRef.current = [];
        onUndoDepthChange(0);
        onWorkingCanvasReady(null);
        setBgVersion((v) => v + 1);
      });
    return () => {
      active = false;
    };
  }, [sceneImageUrl, isNative3DScene, onUndoDepthChange, onWorkingCanvasReady]);

  // Restore original photo handler via signal
  useEffect(() => {
    if (resetPlateSignal === 0) return;
    const off = workingBgCanvasRef.current;
    const orig = originalBgDataRef.current;
    if (!off || !orig) return;
    const oCtx = off.getContext('2d', { willReadFrequently: true });
    if (oCtx) {
      oCtx.putImageData(orig, 0, 0);
      undoStackRef.current = [];
      onUndoDepthChange(0);
      setBgVersion((v) => v + 1);
    }
  }, [resetPlateSignal, onUndoDepthChange]);

  // Undo last brush stroke handler via signal
  useEffect(() => {
    if (undoPlateSignal === 0) return;
    const off = workingBgCanvasRef.current;
    const prev = undoStackRef.current.pop();
    if (!off || !prev) return;
    const oCtx = off.getContext('2d', { willReadFrequently: true });
    if (oCtx) {
      oCtx.putImageData(prev, 0, 0);
      onUndoDepthChange(undoStackRef.current.length);
      setBgVersion((v) => v + 1);
    }
  }, [undoPlateSignal, onUndoDepthChange]);

  // Main scene composite render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderHeroSceneToCanvas(
      canvas,
      bottles,
      selectedBottleId,
      logoImg,
      brandConfig,
      heroConfig,
      adjustments,
      overrides,
      {
        transparent: isTransparent,
        bgSource: workingBgCanvasRef.current,
        patternImg,
        isExport: false,
        showSafeGuides: showGuides,
      }
    );
  }, [
    bottles,
    selectedBottleId,
    logoImg,
    patternImg,
    brandConfig,
    heroConfig,
    adjustments,
    overrides,
    fontsReady,
    isTransparent,
    showGuides,
    bgVersion,
    targetW,
    targetH,
  ]);

  const clearStrokePreview = useCallback(() => {
    const sc = strokeCanvasRef.current;
    if (!sc) return;
    const sCtx = sc.getContext('2d');
    sCtx?.clearRect(0, 0, sc.width, sc.height);
  }, []);

  const drawStrokePreview = useCallback(
    (points: { x: number; y: number }[]) => {
      const sc = strokeCanvasRef.current;
      if (!sc || points.length === 0) return;
      const sCtx = sc.getContext('2d');
      if (!sCtx) return;
      sCtx.clearRect(0, 0, sc.width, sc.height);
      const radius = (brushSizePx / 1000) * sc.width;
      sCtx.save();
      sCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      sCtx.lineCap = 'round';
      sCtx.lineJoin = 'round';
      sCtx.lineWidth = radius * 2;
      sCtx.beginPath();
      points.forEach((pt, idx) => {
        const px = pt.x * sc.width;
        const py = pt.y * sc.height;
        if (idx === 0) sCtx.moveTo(px, py);
        else sCtx.lineTo(px, py);
      });
      if (points.length === 1) {
        sCtx.arc(points[0].x * sc.width, points[0].y * sc.height, radius, 0, Math.PI * 2);
        sCtx.fill();
      } else {
        sCtx.stroke();
      }
      sCtx.restore();
    },
    [brushSizePx]
  );

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
      rect,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    if (replaceBrushActive) {
      dragModeRef.current = 'brush';
      strokePointsRef.current = [{ x: pt.x, y: pt.y }];
      drawStrokePreview(strokePointsRef.current);
    } else {
      dragModeRef.current = 'move-bottle';
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        anchorX: heroConfig.anchorX,
        floorY: heroConfig.floorY,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);
    setHoverPos({ xPct: pt.x * 100, yPct: pt.y * 100 });

    if (dragModeRef.current === 'brush') {
      strokePointsRef.current.push({ x: pt.x, y: pt.y });
      drawStrokePreview(strokePointsRef.current);
      return;
    }

    if (dragModeRef.current === 'move-bottle' && dragStartRef.current) {
      const dx = (e.clientX - dragStartRef.current.clientX) / Math.max(1, pt.rect.width);
      const dy = (e.clientY - dragStartRef.current.clientY) / Math.max(1, pt.rect.height);
      onMoveAnchor({
        anchorX: Number(clamp(dragStartRef.current.anchorX + dx, 0.14, 0.86).toFixed(3)),
        floorY: Number(clamp(dragStartRef.current.floorY + dy, 0.54, 0.94).toFixed(3)),
      });
    }
  };

  const finishInteraction = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (dragModeRef.current === 'brush' && strokePointsRef.current.length > 0) {
      const off = workingBgCanvasRef.current;
      if (off) {
        const oCtx = off.getContext('2d', { willReadFrequently: true });
        if (oCtx) {
          const snap = oCtx.getImageData(0, 0, off.width, off.height);
          undoStackRef.current.push(snap);
          if (undoStackRef.current.length > 10) undoStackRef.current.shift();
          onUndoDepthChange(undoStackRef.current.length);
        }
        const ok = applyBrushInpaintToWorkingCanvas(
          off,
          strokePointsRef.current,
          brushSizePx / 1000,
          heroConfig,
          aspectSpec.ratio
        );
        if (ok) {
          setBgVersion((v) => v + 1);
        }
      }
      strokePointsRef.current = [];
      clearStrokePreview();
    }

    dragModeRef.current = 'none';
    dragStartRef.current = null;
  };

  return (
    <div
      className="flex w-full flex-col items-center justify-center"
      data-testid="hero-social-stage"
    >
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-[#D7D3C9] shadow-sm select-none ${
          isTransparent
            ? 'bg-[#F4F3EF] bg-[linear-gradient(45deg,#E7E4DC_25%,transparent_25%),linear-gradient(-45deg,#E7E4DC_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E7E4DC_75%),linear-gradient(-45deg,transparent_75%,#E7E4DC_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0]'
            : 'bg-[#1D1F1E]'
        }`}
        style={{
          aspectRatio: `${aspectSpec.ratio}`,
          maxHeight: 'min(600px, calc(100vh - 160px))',
          maxWidth: aspectSpec.ratio < 1 ? `min(100%, ${Math.round(580 * aspectSpec.ratio)}px)` : '100%',
        }}
      >
        <canvas
          ref={canvasRef}
          width={targetW}
          height={targetH}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishInteraction}
          onPointerCancel={finishInteraction}
          onPointerLeave={() => setHoverPos(null)}
          aria-label="Hero and social scene composite stage"
          className={`block h-full w-full touch-none ${
            replaceBrushActive ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
          }`}
        />

        {/* Brush Paint Mask Overlay */}
        <canvas
          ref={strokeCanvasRef}
          width={Math.max(360, Math.round(targetW * 0.5))}
          height={Math.max(360, Math.round(targetH * 0.5))}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Brush Cursor Reticle */}
        {replaceBrushActive && hoverPos && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
            style={{
              left: `${hoverPos.xPct}%`,
              top: `${hoverPos.yPct}%`,
              width: `${(brushSizePx / 1000) * 200}%`,
              aspectRatio: '1 / 1',
            }}
          />
        )}

        {/* Quiet stage mode hint bar at bottom-left */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-md bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white">
          {replaceBrushActive && !isNative3DScene
            ? 'Drag over any old bottle or prop in the photo to erase and clean-fill the surface'
            : isNative3DScene
              ? 'Native 3D WebGL kitchen scene · Drag on stage to move bottles'
              : 'Drag on canvas to position bottles on the counter'}
        </div>
      </div>
    </div>
  );
};
