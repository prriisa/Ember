export function Logo() {
  return (
    <svg
      aria-label="Ember"
      className="lg-logo"
      role="img"
      viewBox="0 25 610 150"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="lg-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#9E2A47" />
          <stop offset="1" stopColor="#D47A8E" />
        </linearGradient>
      </defs>
      <g transform="translate(20 25) scale(.29297)">
        <rect width="512" height="512" rx="112" fill="#170E11" stroke="rgba(247,236,238,.14)" strokeWidth="6" />
        <g transform="translate(106 90) scale(1.5)">
          <path
            d="M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z"
            fill="url(#lg-flame)"
            fillRule="evenodd"
          />
        </g>
      </g>
      <g transform="translate(204 2.5) scale(.85)" fill="none" stroke="#F7ECEE" strokeWidth="9.5">
        <path d="M4.5 115H66.5A31 31 0 1 0 59.2 134.9" />
        <path d="M92.5 80V150M92.5 108A24 24 0 0 1 140.5 108V150M140.5 108A24 24 0 0 1 188.5 108V150" />
        <path d="M213.5 28V150" />
        <circle cx="244.5" cy="115" r="31" />
        <path d="M300.5 115H362.5A31 31 0 1 0 355.2 134.9" />
        <path d="M387.5 80V150M387.5 112A28 28 0 0 1 415.5 84H424" />
      </g>
    </svg>
  )
}
