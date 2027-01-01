import large from "../assets/art/icons-32.png";
import small from "../assets/art/icons-16.png";
import { LARGE, SMALL } from "../assets/art/icons";

export type SmallIcon = (typeof SMALL)[number];
export type LargeIcon = (typeof LARGE)[number];
type IconProps = { size?: 16; name: SmallIcon } | { size: 32; name: LargeIcon };

/** One picture out of the desktop's icon sheets, at its own number of pixels. */
export default function Icon({ size = 16, name }: IconProps) {
  const names: readonly string[] = size === 32 ? LARGE : SMALL;
  return <i className="icon" data-size={size} aria-hidden="true" style={{ backgroundImage: `url(${size === 32 ? large : small})`, backgroundPositionX: `calc(var(--px) * ${-size * names.indexOf(name)})` }} />;
}
