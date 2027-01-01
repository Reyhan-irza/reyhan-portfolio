import { useLayoutEffect, useRef } from "react";
import { behindFilm } from "../lib/film";
import { dither, drawOn, pixel, type Levels } from "../lib/pixel";

interface PixelArtProps {
  src: string;
  /** Size of the picture itself; the page decides how large it is shown. */
  width: number;
  height: number;
  alt?: string;
  className?: string;
  /** Steps per colour. Fewer steps, more grain. */
  levels?: Levels;
  shade?: Levels;
  /** Part of the picture to show, in its own pixels. Everything when left out. */
  crop?: [x: number, y: number, width: number, height: number];
  /** Fills whatever box the page gives it, keeping this point (0 to 1 across and down) in sight. */
  cover?: [x: number, y: number];
  eager?: boolean;
  /** Adds to the picture, in its own pixels, before it goes down in those of the screen. */
  paint?: (context: CanvasRenderingContext2D) => void;
  onDrawn?: () => void;
}

/** A smooth picture, redrawn in the pixels and colours of a 1998 screen at exactly the size it is shown. */
export default function PixelArt({ src, width, height, alt = "", className = "", levels, shade, crop, cover, eager = false, paint, onDrawn }: PixelArtProps) {
  const image = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const calls = useRef({ paint, onDrawn });
  calls.current = { paint, onDrawn };
  const [cropX, cropY, cropWidth, cropHeight] = crop ?? [0, 0, width, height], [red, green, blue] = levels ?? [8, 8, 7], shadeKey = shade?.join(), coverKey = cover?.join();
  useLayoutEffect(() => {
    const source = image.current, target = canvas.current, context = target && drawOn(target);
    if (!source || !target || !context) return;
    let disposed = false, last = "";
    const inFilm = source.closest(".rv-intro") !== null;
    const focus = coverKey?.split(",").map(Number);
    const draw = () => {
      if (disposed || !source.complete || !source.naturalWidth) return;
      const step = pixel(), frame = target.parentElement!, whole = focus ? Math.ceil : Math.round, across = whole(frame.offsetWidth / step), down = whole(frame.offsetHeight / step);
      if (!across || !down || last === `${across}x${down}x${step}`) return;
      last = `${across}x${down}x${step}`;
      target.width = across; target.height = down;
      target.style.width = `${across * step}px`; target.style.height = `${down * step}px`;
      let x = cropX, y = cropY, w = cropWidth, h = cropHeight;
      if (focus) {
        const scale = Math.max(across / w, down / h);
        x += (w - across / scale) * focus[0]; y += (h - down / scale) * focus[1]; w = across / scale; h = down / scale;
      }
      // The file may be larger or smaller than the size it was given: crop by share, not by pixel.
      const sx = source.naturalWidth / width, sy = source.naturalHeight / height;
      context.imageSmoothingQuality = "high";
      context.drawImage(source, x * sx, y * sy, w * sx, h * sy, 0, 0, across, down);
      if (calls.current.paint) { context.setTransform(across / w, 0, 0, down / h, -x * across / w, -y * down / h); calls.current.paint(context); context.resetTransform(); }
      dither(context, [red, green, blue], shadeKey ? shadeKey.split(",").map(Number) as Levels : undefined);
      source.style.opacity = "0";
      calls.current.onDrawn?.();
    };
    const request = () => { if (inFilm) draw(); else behindFilm(draw); };
    const ready = () => { source.decode().then(request, request); };
    if (source.complete) ready(); else source.addEventListener("load", ready, { once: true });
    const resize = new ResizeObserver(request);
    resize.observe(target.parentElement!);
    return () => { disposed = true; resize.disconnect(); source.removeEventListener("load", ready); };
  }, [src, width, height, cropX, cropY, cropWidth, cropHeight, red, green, blue, shadeKey, coverKey]);
  return (
    <span className={`pixel-art ${className}`.trim()} style={cover ? undefined : { aspectRatio: `${cropWidth} / ${cropHeight}` }}>
      <img ref={image} src={src} alt={alt} width={cropWidth} height={cropHeight} draggable={false} decoding="async" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"}
        style={cover ? { objectFit: "cover", objectPosition: `${cover[0] * 100}% ${cover[1] * 100}%` } : crop && { visibility: "hidden" }} />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}
