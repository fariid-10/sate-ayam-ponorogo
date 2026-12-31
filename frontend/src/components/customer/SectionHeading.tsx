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

  const accentText = dark ? "text-[#F2C879]" : "text-[#8B3E13]";
  const accentLine = dark ? "bg-[#F2C879]/45" : "bg-[#8B3E13]/35";
  const headingColor = dark ? "text-[#FFF9F0]" : "text-[#1C0D05]";
  const bodyColor = dark ? "text-[#E6CFB0]" : "text-[#5C4232]";

  return (
    <div
      className={`${centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"} ${className}`}
    >
      <div
        className={`flex items-center gap-3 ${centered ? "justify-center" : ""}`}
      >
        {index && (
          <span
            className={`font-display text-xs sm:text-sm font-bold tabular-nums ${accentText}`}
          >
            {index}
          </span>
        )}
        <span className={`h-px w-7 ${accentLine}`} aria-hidden="true" />
        <span
          className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${accentText}`}
        >
          {badge}
        </span>
        {centered && (
          <span className={`h-px w-7 ${accentLine}`} aria-hidden="true" />
        )}
      </div>

      <h2
        className={`mt-3.5 sm:mt-4 font-display text-[clamp(1.55rem,4.5vw,2.7rem)] font-bold leading-[1.12] tracking-tight ${headingColor}`}
      >
        {heading}
      </h2>

      {subheading && (
        <p
          className={`mt-3 text-sm leading-relaxed sm:text-[15px] ${bodyColor}`}
        >
          {subheading}
        </p>
      )}
    </div>
  );
}
