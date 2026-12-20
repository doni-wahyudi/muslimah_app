import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Custom Safa domain icons (1.75px editorial stroke + optional soft duotone tint).
 * Designed specifically for Muslimah daily concepts instead of generic stock icons.
 */
export function MihrabArchIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M5 20V11.2C5 7.4 8.2 4.6 12 3C15.8 4.6 19 7.4 19 11.2V20H5Z"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <path
        d="M5 20V11.2C5 7.4 8.2 4.6 12 3C15.8 4.6 19 7.4 19 11.2V20"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 20H20.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12.9 8.8A3 3 0 1 0 15.2 12.6A2.4 2.4 0 0 1 12.9 8.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HaidCrescentLeafIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M14.5 4.2A7.2 7.2 0 1 0 19.6 14.8A5.8 5.8 0 0 1 14.5 4.2Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 19.5C13.5 15.8 16.2 13.5 19.8 13.5C19.8 17.1 17.2 19.5 13.5 19.5Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MizanScaleIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M12 4V19M8 19H16M5 7.5H19"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 7.5L3 13C3 14.4 4.3 15.5 6 15.5C7.7 15.5 9 14.4 9 13L7 7.5"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 7.5L15 13C15 14.4 16.3 15.5 18 15.5C19.7 15.5 21 14.4 21 13L19 7.5"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TasbihIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <circle cx="12" cy="5.5" r="2" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="17" cy="8.5" r="1.9" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="17" cy="14" r="1.9" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="12" cy="17" r="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="7" cy="14" r="1.9" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="7" cy="8.5" r="1.9" stroke="currentColor" strokeWidth="1.65" />
      <path d="M12 19V21.5M10.5 21L12 19.5L13.5 21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PantryJarIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <rect
        x="6.5"
        y="7.5"
        width="11"
        height="13"
        rx="3"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8.5 4.5H15.5M9.5 7.5V4.5M14.5 7.5V4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M12 16C12 13.4 13.8 11.8 15.8 11.8C15.8 14.3 14.1 16 12 16Z"
        fill="currentColor"
        fillOpacity="0.35"
      />
      <path
        d="M12 16C12 14 10.6 12.6 8.8 12.6C8.8 14.6 10.2 16 12 16Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
    </svg>
  );
}

export function QadhaMoonIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <rect
        x="4"
        y="5.5"
        width="16"
        height="14.5"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path d="M8 3.5V6.5M16 3.5V6.5M4 9.5H20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path
        d="M12.7 12.1A3.1 3.1 0 1 0 15.1 16.4A2.5 2.5 0 0 1 12.7 12.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function JournalQuillIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M4.5 18.5C6.8 16.8 9.8 16.8 12 18.5C14.2 16.8 17.2 16.8 19.5 18.5V6.5C17.2 4.8 14.2 4.8 12 6.5C9.8 4.8 6.8 4.8 4.5 6.5V18.5Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 6.5V18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function QuranRehalIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M4 7.5L12 12L20 7.5L17.5 14.5L12 17L6.5 14.5L4 7.5Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 15.2L5.5 20.5M16.5 15.2L18.5 20.5M12 12V17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UsahaShopIcon({ size = 20, className = '', ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <path
        d="M4 9.5L5.5 5H18.5L20 9.5C20 11 18.8 12 17.3 12C15.9 12 14.8 11 14.8 9.7C14.8 11 13.5 12 12 12C10.5 12 9.2 11 9.2 9.7C9.2 11 8.1 12 6.7 12C5.2 12 4 11 4 9.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 12V19.5H18.5V12M10 19.5V15.5H14V19.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
