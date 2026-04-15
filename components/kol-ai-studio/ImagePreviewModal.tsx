"use client";

import { Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Position = {
  x: number;
  y: number;
};

type Size = {
  width: number;
  height: number;
};

type ImagePreviewModalProps = {
  imageUrl: string;
  isOpen: boolean;
  onClose: () => void;
  currentIndex?: number;
};

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const SCALE_STEP = 0.1;
const MIN_VISIBLE_PX = 64;

export function ImagePreviewModal({ imageUrl, isOpen, onClose }: ImagePreviewModalProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<Position>({ x: 0, y: 0 });
  const dragOriginRef = useRef<Position>({ x: 0, y: 0 });
  const [imageNatural, setImageNatural] = useState<Size>({ width: 0, height: 0 });
  const [imageBroken, setImageBroken] = useState(false);

  const fittedSize = useMemo(() => {
    const viewport = viewportRef.current;
    if (!viewport || imageNatural.width <= 0 || imageNatural.height <= 0) {
      return { width: 0, height: 0 };
    }

    const viewportWidth = Math.max(viewport.clientWidth - 48, 1);
    const viewportHeight = Math.max(viewport.clientHeight - 48, 1);
    const widthRatio = viewportWidth / imageNatural.width;
    const heightRatio = viewportHeight / imageNatural.height;
    const ratio = Math.min(widthRatio, heightRatio, 1);

    return {
      width: imageNatural.width * ratio,
      height: imageNatural.height * ratio
    };
  }, [imageNatural.width, imageNatural.height]);

  const clampPosition = useCallback(
    (next: Position, nextScale: number) => {
      const viewport = viewportRef.current;
      if (!viewport || !fittedSize.width || !fittedSize.height) {
        return { x: 0, y: 0 };
      }

      const scaledWidth = fittedSize.width * nextScale;
      const scaledHeight = fittedSize.height * nextScale;
      const viewportWidth = viewport.clientWidth;
      const viewportHeight = viewport.clientHeight;

      const maxX = Math.max(0, scaledWidth / 2 + viewportWidth / 2 - MIN_VISIBLE_PX);
      const maxY = Math.max(0, scaledHeight / 2 + viewportHeight / 2 - MIN_VISIBLE_PX);

      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y))
      };
    },
    [fittedSize.height, fittedSize.width]
  );

  const resetView = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setIsDragging(false);
    setImageBroken(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    resetView();
  }, [isOpen, imageUrl, resetView]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isDragging) {
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      const deltaX = event.clientX - dragStartRef.current.x;
      const deltaY = event.clientY - dragStartRef.current.y;

      const next = clampPosition(
        {
          x: dragOriginRef.current.x + deltaX,
          y: dragOriginRef.current.y + deltaY
        },
        scale
      );
      setPosition(next);
    };

    const handleMouseUp = () => setIsDragging(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [clampPosition, isDragging, scale]);

  const updateScale = useCallback(
    (nextScale: number) => {
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      setScale(clampedScale);
      setPosition((prev) => clampPosition(prev, clampedScale));
    },
    [clampPosition]
  );

  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -1 : 1;
    updateScale(scale + direction * SCALE_STEP);
  };

  const onMouseDownImage = (event: React.MouseEvent) => {
    if (scale <= 1 || imageBroken) {
      return;
    }

    event.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: event.clientX, y: event.clientY };
    dragOriginRef.current = position;
  };

  const onLoadImage = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const target = event.currentTarget;
    if (target.naturalWidth && target.naturalHeight) {
      setImageNatural({
        width: target.naturalWidth,
        height: target.naturalHeight
      });
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <Button type="button" size="icon" variant="secondary" onClick={() => updateScale(scale - SCALE_STEP)}>
          <Minus className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="secondary" onClick={() => updateScale(scale + SCALE_STEP)}>
          <Plus className="h-4 w-4" />
        </Button>
        <Button type="button" size="icon" variant="secondary" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div ref={viewportRef} className="flex h-full w-full items-center justify-center p-6" onWheel={onWheel}>
        {imageBroken || !imageUrl ? (
          <div className="rounded-2xl border border-slate-600 bg-slate-900 px-6 py-5 text-sm text-slate-200">
            Image unavailable
          </div>
        ) : (
          <img
            src={imageUrl}
            alt="Image preview"
            onLoad={onLoadImage}
            onError={() => setImageBroken(true)}
            onMouseDown={onMouseDownImage}
            className="max-h-full max-w-full select-none object-contain"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              transition: isDragging ? "none" : "transform 120ms ease-out",
              cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "default"
            }}
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}
