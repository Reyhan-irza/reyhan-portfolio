import type { CSSProperties } from "react";

export interface Day { label: string; date: string; count: number }

/** Seven days as bars on whole-number steps. Hovering, tapping or focusing a day shows its date and exact count. */
export default function WeekChart({ title, unit, days, hue }: { title: string; unit: string; days: Day[]; hue: string }) {
  const most = Math.max(...days.map(({ count }) => count));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((size) => size * 2 >= most) ?? Math.ceil(most / 2);
  const tallest = days.findIndex(({ count }) => count === most);
  return (
    <figure className="week" style={{ "--hue": hue } as CSSProperties}>
      <figcaption>{title}</figcaption>
      <div className="week-plot">
        <div className="week-axis" aria-hidden="true"><span>{step * 2}</span><span>{step}</span><span>0</span></div>
        <ol>
          {days.map(({ label, date, count }, i) => (
            <li key={date} tabIndex={0}>
              <i style={{ height: `${(count / (step * 2)) * 100}%` }}>{i === tallest && most > 0 && <b aria-hidden="true">{count}</b>}</i>
              <span aria-hidden="true">{label}</span>
              <strong>{date}: {count} {unit}</strong>
            </li>
          ))}
        </ol>
        {most === 0 && <p>Belum ada {unit} dalam tujuh hari ini.</p>}
      </div>
    </figure>
  );
}
