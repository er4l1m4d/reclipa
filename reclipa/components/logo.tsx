import { useId } from "react";

export function LogoMark({
  size = 26,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
        <rect width="100" height="100" fill="white" />
        <rect x="53" y="42" width="47" height="16" fill="black" />
      </mask>
      <circle cx="50" cy="50" r="40" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}
