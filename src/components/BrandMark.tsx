import { useId } from "react";
import Link from "next/link";

interface BrandMarkProps {
  href?: string;
  className?: string;
}

export function BrandMark({ href = "/", className = "" }: BrandMarkProps) {
  const gradientId = useId();
  const innerGradientId = useId();

  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2.5 text-white focus:outline-none ${className}`}
    >
      <svg
        width="44"
        height="30"
        viewBox="0 0 60 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="17"
            y1="7"
            x2="43"
            y2="33"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#00C8FF" />
            <stop offset="50%" stopColor="#0078FF" />
            <stop offset="100%" stopColor="#8C3CFF" />
          </linearGradient>
          <radialGradient id={innerGradientId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#00C8FF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#8C3CFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Left code bracket "<" */}
        <path
          d="M14 9L5 20L14 31"
          stroke="#E2E8F0"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-colors duration-300 group-hover:stroke-[#00C8FF]"
        />

        {/* 8-point nova starburst (cyan -> electric blue -> violet) */}
        <polygon
          points="30,7 31.99,15.2 39.19,10.81 34.8,18.01 43,20 34.8,21.99 39.19,29.19 31.99,24.8 30,33 28.01,24.8 20.81,29.19 25.2,21.99 17,20 25.2,18.01 20.81,10.81 28.01,15.2"
          fill={`url(#${gradientId})`}
        />
        <polygon
          points="30,13.5 31.0,17.6 34.6,15.4 32.4,19.0 36.5,20 32.4,21.0 34.6,24.6 31.0,22.4 30,26.5 29.0,22.4 25.4,24.6 27.6,21.0 23.5,20 27.6,19.0 25.4,15.4 29.0,17.6"
          fill={`url(#${innerGradientId})`}
        />

        {/* Right code bracket ">" */}
        <path
          d="M46 9L55 20L46 31"
          stroke="#E2E8F0"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-colors duration-300 group-hover:stroke-[#8C3CFF]"
        />
      </svg>

      <span className="text-base font-semibold tracking-tight text-white">
        Code
        <span className="bg-gradient-to-r from-[#00C8FF] via-[#0078FF] to-[#8C3CFF] bg-clip-text text-transparent">
          Nova
        </span>
      </span>
    </Link>
  );
}
