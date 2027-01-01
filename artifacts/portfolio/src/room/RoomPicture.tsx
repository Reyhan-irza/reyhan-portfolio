import { useSyncExternalStore, type ReactNode } from "react";
import PixelArt from "../components/PixelArt";
import type { Levels } from "../lib/pixel";
import { PAGE, writeDate } from "./calendar";

const file = (name: string) => `${import.meta.env.BASE_URL}${name}.webp`;
const upright = typeof window === "undefined" ? null : matchMedia("(max-aspect-ratio: 1/1)");
const watch = (listener: () => void) => { upright?.addEventListener("change", listener); return () => upright?.removeEventListener("change", listener); };
const LEVELS: Levels = [9, 9, 8];
/** A phone held upright gets the picture that was taken for it. */
export const useUpright = () => useSyncExternalStore(watch, () => upright?.matches ?? false);

/** One layer of the station's title. All of them share a sheet, so they need no places of their own. */
export const Ident = ({ part, className = "" }: { part: "ident" | "p1" | "p2" | "p3" | "full"; className?: string }) =>
  <PixelArt className={`ident ${className}`} src={file(`brand/cinematic/${part}`)} width={480} height={360} cover={[.5, .5]} eager />;

const today = (picture: CanvasRenderingContext2D) => { picture.transform(...PAGE); writeDate(picture); };

/** The living room as a picture: what phones see, and what stands in for the 3D room until it is ready. Its set shows the children. */
export default function RoomPicture({ children }: { children?: ReactNode }) {
  const tall = useUpright();
  return <>
    <PixelArt className="room-picture" src={file(`room/${tall ? "tall" : "wide"}`)} width={tall ? 540 : 1080} height={tall ? 960 : 540} cover={[.5, .5]} levels={LEVELS} eager paint={tall ? undefined : today} />
    <i className="room-glow" />
    <div className="room-tube">{children}</div>
  </>;
}
