import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Draggable } from "gsap/Draggable";
import { gsap } from "../lib/motion";
import Icon, { type SmallIcon } from "./Icon";

gsap.registerPlugin(Draggable);

let top = 10;

interface OsWindowProps {
  title: string;
  icon?: SmallIcon;
  /** The words of its menu bar. They only show, like everything in a window that has nothing to do. */
  menu?: string[];
  children: ReactNode;
  className?: string;
  /** CSS selector of the ancestor the window may move inside. */
  within?: string;
  /** The window the visitor works in has a blue title bar. */
  active?: boolean;
  onClose?: () => void;
}

/** A Windows 95 window. With a mouse, its title bar can be dragged around the desktop. */
export default function OsWindow({ title, icon, menu, children, className = "", within = "#home", active = false, onClose }: OsWindowProps) {
  const root = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  const [rolled, setRolled] = useState(false);

  useLayoutEffect(() => {
    const element = root.current, desktop = element?.closest<HTMLElement>(within);
    if (!element || !bar.current || !desktop) return;
    /** Whatever the page moves around holds the window's place in the pile. */
    const slot = element.closest<HTMLElement>("[data-window-slot]") ?? element;
    const activate = () => {
      desktop.querySelectorAll(".window[data-active]").forEach(other => { if (other !== element) other.removeAttribute("data-active"); });
      element.dataset.active = "";
      slot.style.zIndex = String(++top);
    };
    element.addEventListener("pointerdown", activate);
    const media = gsap.matchMedia();
    media.add("(min-width: 1024px) and (hover: hover) and (pointer: fine)", () => {
      const [drag] = Draggable.create(element, { trigger: bar.current, type: "x,y", bounds: desktop, zIndexBoost: false, cursor: "inherit", activeCursor: "inherit", dragClickables: false });
      element.dataset.draggable = "";
      return () => { drag.kill(); delete element.dataset.draggable; gsap.set(element, { clearProps: "transform" }); };
    });
    return () => { element.removeEventListener("pointerdown", activate); media.revert(); };
  }, [within]);

  return (
    <div ref={root} className={`window ${className}`.trim()} data-active={active ? "" : undefined} data-rolled={rolled || undefined}>
      <div ref={bar} className="window-bar">
        {icon && <Icon name={icon} />}
        <span>{title}</span>
        <button type="button" className="window-key" data-key={rolled ? "maximize" : "minimize"} aria-label={`${rolled ? "Buka lagi" : "Gulung"} ${title}`} onClick={() => setRolled(now => !now)} />
        {onClose && <button type="button" className="window-key" data-key="close" aria-label={`Tutup ${title}`} onClick={onClose} />}
      </div>
      {!rolled && <>
        {menu && <div className="window-menu" aria-hidden="true">{menu.map(word => <span key={word}>{word}</span>)}</div>}
        {children}
      </>}
    </div>
  );
}
