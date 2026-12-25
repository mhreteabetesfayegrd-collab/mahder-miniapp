export function TibebRule() {
  return (
    <svg
      className="tibeb-rule"
      viewBox="0 0 480 6"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern id="mahder-tibeb" width="24" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3 L6 0 L12 3 L6 6 Z" fill="var(--tibeb-line-a)" opacity="0.55" />
          <path d="M12 3 L18 0 L24 3 L18 6 Z" fill="var(--tibeb-line-b)" opacity="0.65" />
          <circle cx="6" cy="3" r="0.9" fill="var(--bg-app)" />
          <circle cx="18" cy="3" r="0.9" fill="var(--bg-app)" />
        </pattern>
      </defs>
      <rect width="480" height="6" fill="url(#mahder-tibeb)" />
    </svg>
  );
}
