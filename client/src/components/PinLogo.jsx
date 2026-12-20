// A cream bowling pin with two cherry neck stripes, next to a ball. Decorative only.
function PinLogo({ className }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="pin-shape">
          <path d="M13 2C10.6 2 9.8 4.3 9.8 6.5c0 1.8.9 2.9.9 4.6 0 1.5-2.7 3.9-2.7 8.6C8 25 10.2 30 13 30s5-5 5-10.3c0-4.7-2.7-7.1-2.7-8.6 0-1.7.9-2.8.9-4.6C16.2 4.3 15.4 2 13 2z" />
        </clipPath>
      </defs>
      <g clipPath="url(#pin-shape)">
        <rect width="32" height="32" fill="#fbf3e4" />
        <rect y="9.2" width="32" height="1.6" fill="#c8102e" />
        <rect y="11.8" width="32" height="1.6" fill="#c8102e" />
      </g>
      <circle cx="24" cy="24" r="6.5" fill="#c8102e" stroke="#121c36" strokeWidth="1" />
      <circle cx="22.2" cy="21.6" r="1" fill="#121c36" />
      <circle cx="25" cy="20.9" r="1" fill="#121c36" />
      <circle cx="24.3" cy="23.8" r="1" fill="#121c36" />
    </svg>
  );
}

export default PinLogo;
