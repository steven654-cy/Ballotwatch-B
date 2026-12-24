const paths: Record<string, React.ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></>,
  results: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
  analytics: <><path d="M3 17l5-6 4 3 5-8 4 4"/><path d="M3 21h18"/></>,
  assistant: <><path d="M21 12a8 8 0 0 1-8 8H7l-4 2 1.5-4A8 8 0 1 1 21 12Z"/><path d="M9 11h6M9 14h4"/></>,
  units: <><path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></>,
  agents: <><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 11a3 3 0 1 0-1-5.8M18 20h3.5a5 5 0 0 0-3-4.6"/></>,
  submissions: <><path d="M4 4h12l4 4v12H4z"/><path d="M16 4v4h4M8 12h8M8 16h6"/></>,
  verification: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.3 2.3 4.7-4.8"/></>,
  field: <><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></>,
  geo: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
  incidents: <><path d="M12 3.5 22 20H2L12 3.5Z"/><path d="M12 9v5M12 17h.01"/></>,
  reports: <><path d="M6 2.5h9l4 4V21H6z"/><path d="M15 2.5v4h4M9 11h7M9 15h7M9 18h4"/></>,
  bell: <><path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  audit: <><path d="M4 5h16v15H4z"/><path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h7"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2 2-.06-.06A1.7 1.7 0 0 0 16 18.6a1.7 1.7 0 0 0-1 1.56V21h-3v-.84a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-2-2 .06-.06A1.7 1.7 0 0 0 7.4 15a1.7 1.7 0 0 0-1.56-1H5v-3h.84a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.88l-.06-.06 2-2 .06.06A1.7 1.7 0 0 0 11 6.4a1.7 1.7 0 0 0 1-1.56V4h3v.84a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 2 2-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.56 1H22v3h-.84A1.7 1.7 0 0 0 19.4 15Z" transform="translate(-1.5 -1.5) scale(.95)"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  menu: <><path d="M3 6h18M3 12h18M3 18h18"/></>,
  close: <><path d="M5 5l14 14M19 5 5 19"/></>,
  download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  arrow: <><path d="M4 12h15m-5-5 5 5-5 5"/></>,
};

export function Icon({ name, size = 16, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name] ?? paths.overview}
    </svg>
  );
}
