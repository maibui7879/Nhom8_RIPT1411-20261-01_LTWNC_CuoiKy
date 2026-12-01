/** Compact document-source marks, rendered locally without remote image requests. */
export function DocumentSourceIcon({
  source,
}: {
  source: "word" | "pdf" | "google";
}) {
  if (source === "word")
    return (
      <svg
        width="26"
        height="28"
        viewBox="0 0 28 30"
        fill="none"
        aria-hidden="true"
      >
        <rect x="7" y="2" width="20" height="26" rx="2" fill="#185ABD" />
        <path d="M12 9h11M12 15h11M12 21h11" stroke="#8DB8F3" strokeWidth="2" />
        <rect y="7" width="18" height="18" rx="2" fill="#103F91" />
        <path
          d="m4 12 2 8 3-6 3 6 2-8"
          stroke="white"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  return (
    <svg
      width="26"
      height="28"
      viewBox="0 0 26 30"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 1h12l7 7v19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z"
        fill={source === "google" ? "#4285F4" : "#D73737"}
      />
      <path d="M16 1v7h7" fill={source === "google" ? "#A1C2FA" : "#F6B3B3"} />
      {source === "google" ? (
        <path d="M7 14h11M7 18h11M7 22h8" stroke="white" strokeWidth="1.7" />
      ) : (
        <text
          x="12.5"
          y="21"
          fill="white"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="8"
          fontWeight="700"
        >
          PDF
        </text>
      )}
    </svg>
  );
}
