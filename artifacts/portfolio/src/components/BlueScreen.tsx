import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./blue-screen.css";

/** What happens to whoever opens the icon that says not to. Any key, click or tap brings the desktop back. */
export default function BlueScreen({ onClose }: { onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow;
    const leave = (event: Event) => { event.preventDefault(); event.stopPropagation(); close.current(); };
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("portfolio:scroll-lock"));
    root.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", leave, true);
    return () => {
      window.removeEventListener("keydown", leave, true);
      document.body.style.overflow = overflow;
      window.dispatchEvent(new CustomEvent("portfolio:scroll-lock"));
      before?.focus({ preventScroll: true });
    };
  }, []);
  // Outside the page that scrolls: there it would only cover its own section.
  return createPortal(
    <div ref={root} className="blue-screen" role="alertdialog" aria-modal="true" aria-labelledby="blue-title" aria-describedby="blue-text" tabIndex={-1} onClick={() => close.current()}>
      <div>
        <p id="blue-title"><b>Warnet</b></p>
        <div id="blue-text">
          <p>Kesalahan fatal 0E terjadi di 0028:C0011E36 pada VXD PENASARAN(01) + 00001998. Udah dibilang jangan dibuka.</p>
          <ul><li>Pencet tombol apa aja buat balik ke desktop.</li><li>Tenang, kerjaan lu aman. Tagihannya juga tetap Rp 0.</li></ul>
        </div>
        <p>Pencet tombol apa aja buat lanjut <i>_</i></p>
      </div>
    </div>, document.body,
  );
}
