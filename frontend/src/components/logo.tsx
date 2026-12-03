import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * HireHeaven brand logo.
 *  variant="wordmark" – icon + "HireHeaven" (navbar, auth pages)
 *  variant="full"     – wordmark + "Jobs • Skills • Career Growth" tagline
 *  tone="auto"        – follows the site theme (light/dark)
 *  tone="light"/"dark"– force the version for a light or dark background
 */
const SIZES = {
  wordmark: { w: 1590, h: 365 },
  full: { w: 1590, h: 365 },
};

const Logo = ({
  variant = "wordmark",
  tone = "auto",
  className,
  priority,
}: {
  variant?: "wordmark" | "full";
  tone?: "auto" | "light" | "dark";
  className?: string; // set the height, e.g. "h-9"
  priority?: boolean;
}) => {
  const base = variant === "full" ? "/logo-full" : "/logo";
  const { w, h } = SIZES[variant];
  const img = (src: string, extra?: string) => (
    <Image
      src={src}
      alt="HireHeaven"
      width={w}
      height={h}
      priority={priority}
      className={cn("h-full w-auto select-none", extra)}
      draggable={false}
    />
  );

  return (
    <span className={cn("inline-flex items-center h-9", className)}>
      {tone === "light" && img(`${base}.png`)}
      {tone === "dark" && img(`${base}-dark.png`)}
      {tone === "auto" && (
        <>
          {img(`${base}.png`, "dark:hidden")}
          {img(`${base}-dark.png`, "hidden dark:block")}
        </>
      )}
    </span>
  );
};

export default Logo;
