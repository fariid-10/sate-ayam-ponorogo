import type { ReactNode } from "react";

interface SectionHeadingProps {
  index?: string;
  badge: string;
  heading: ReactNode;
  subheading?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
}

export default function SectionHeading({
  index,
  badge,
  heading,
  subheading,
  align = "center",
  tone = "light",
  className = "",
}: SectionHeadingProps) {
  const centered = align === "center";
  const dark = tone === "dark";

  const accentText = dark ? "text-amber-300/90" : "text-[#a8451a]";
  const accentLine = dark ? "bg-amber-400/45" : "bg-[#a8451a]/35";
  const headingColor = dark ? "text-[#fff9f0]" : "text-[#221006]";
  const bodyColor = dark ? "text-amber-100/75" : "text-[#6b4a33]";

  return (
    <div
      className={`${centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"} ${className}`}
    >
      <div
        className={`flex items-center gap-3.5 ${centered ? "justify-center" : ""}`}
      >
        {index && (
          <span
            className={`font-display text-sm font-bold tabular-nums ${accentText}`}
          >
            {index}
          </span>
        )}
        <span className={`h-px w-8 ${accentLine}`} />
        <span
          className={`text-[10px] font-semibold uppercase tracking-[0.26em] sm:text-[11px] ${accentText}`}
        >
          {badge}
        </span>
        {centered && <span className={`h-px w-8 ${accentLine}`} />}
      </div>

      <h2
        className={`mt-4 sm:mt-5 font-display text-[1.75rem] font-bold leading-[1.12] tracking-tight sm:text-4xl sm:leading-[1.08] lg:text-[2.85rem] ${headingColor}`}
      >
        {heading}
      </h2>

      {subheading && (
        <p
          className={`mt-4 text-sm leading-relaxed sm:text-[15px] ${bodyColor}`}
        >
          {subheading}
        </p>
      )}
    </div>
  );
}