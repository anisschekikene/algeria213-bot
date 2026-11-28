export const AlgeriaFlagBar = () => {
  return (
    <div className="flex h-1.5 w-full overflow-hidden">
      <div className="h-full w-1/3 bg-[#006233]" />
      <div className="h-full w-1/3 bg-white dark:bg-neutral-100" />
      <div className="h-full w-1/3 bg-[#D21034]" />
    </div>
  );
};

export const AlgeriaCrescentBadge = ({
  size = 28,
}: {
  size?: number;
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="18" height="36" rx="0" fill="#006233" />
      <rect x="18" width="18" height="36" fill="#FFFFFF" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="7.25"
        stroke="#006233"
        strokeOpacity="0.25"
        strokeWidth="1.5"
      />
      <path
        d="M20.8 10.6C16.7 10.6 13.4 13.9 13.4 18C13.4 22.1 16.7 25.4 20.8 25.4C22.4 25.4 23.9 24.9 25.1 24C23.5 25.8 21.1 27 18.4 27C13.4 27 9.4 23 9.4 18C9.4 13 13.4 9 18.4 9C21.1 9 23.5 10.2 25.1 12C23.9 11.1 22.4 10.6 20.8 10.6Z"
        fill="#D21034"
      />
      <polygon
        points="21.6,14.5 22.4,16.8 24.8,16.8 22.9,18.2 23.6,20.5 21.6,19.1 19.6,20.5 20.3,18.2 18.4,16.8 20.8,16.8"
        fill="#D21034"
      />
    </svg>
  );
};
