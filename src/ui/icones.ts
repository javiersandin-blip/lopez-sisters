/** Hand-drawn SVG icons, one visual family: 24 px grid, round 2.4 strokes. */
const s = (d: string, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;
const f = (d: string) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;

export const STAR = 'M12 2.6c.5 0 .9.3 1.1.7l2.3 4.8 5.3.7c1 .1 1.4 1.4.7 2.1l-3.9 3.7 1 5.2c.2 1-.9 1.8-1.8 1.3L12 18.5l-4.7 2.6c-.9.5-2-.3-1.8-1.3l1-5.2-3.9-3.7c-.7-.7-.3-2 .7-2.1l5.3-.7 2.3-4.8c.2-.4.6-.7 1.1-.7z';

export const ICONES = {
  salta: s('<path d="M5 13l7-8 7 8"/><path d="M12 6v11"/><path d="M6 21h12"/>'),
  llum: f('<path d="M12 1.8c.8 5.3 2.9 7.5 8.2 8.2-5.3.8-7.4 3-8.2 8.3-.8-5.3-2.9-7.5-8.2-8.3 5.3-.7 7.4-2.9 8.2-8.2z"/><circle cx="19" cy="19" r="2.2"/><circle cx="5" cy="18.6" r="1.6"/>'),
  ganxo: s('<path d="M12 2.5v9"/><path d="M12 11.5v3.8a4.6 4.6 0 0 1-9.200 0V14"/><path d="M12 11.500v3.800a4.600 4.600 0 0 0 9.200 0V14"/><circle cx="12" cy="4.200" r="1.900"/>'),
  escaner: s('<circle cx="7" cy="15.500" r="4"/><circle cx="17" cy="15.500" r="4"/><path d="M11 15h2M4 13l2-8h3v7M20 13l-2-8h-3v7"/>'),
  ma: s('<path d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500V4.500a1.500 1.500 0 0 1 3 0v6M13 10.500V6a1.500 1.500 0 0 1 3 0v6M16 9.500a1.500 1.500 0 0 1 3 0V15a6.500 6.500 0 0 1-12 3.500L4 13.700a1.500 1.500 0 0 1 2.500-1.600L7 13"/>'),
  joc: f('<path d="M6 3.800c0-1.100 1.200-1.800 2.200-1.200l12.300 7.800c.9.600.9 1.900 0 2.500L8.200 20.700c-1 .6-2.200-.1-2.200-1.200z"/>'),
  pregunta: s('<path d="M8 8.500a4 4 0 1 1 5.800 3.600c-1.200.6-1.800 1.400-1.800 2.900"/><path d="M12 19.800v.1" stroke-width="3.400"/>'),
  furgo: s('<path d="M3 16V8a2 2 0 0 1 2-2h11l4.500 5V16a1 1 0 0 1-1 1H18M6 17H4a1 1 0 0 1-1-1M10 17h4M3 11h17"/><circle cx="8" cy="17.500" r="2"/><circle cx="16" cy="17.500" r="2"/>'),
  arc: s('<path d="M4 21v-9a8 8 0 0 1 16 0v9"/><path d="M8.500 21v-9a3.500 3.500 0 0 1 7 0v9"/>'),
  refer: s('<path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4 4v4.500h4.500"/>'),
  pausa: f('<rect x="5.500" y="4" width="4.600" height="16" rx="1.600"/><rect x="13.900" y="4" width="4.600" height="16" rx="1.600"/>'),
  album: s('<path d="M5 4.500A1.500 1.500 0 0 1 6.500 3H19v18H6.500A1.500 1.500 0 0 1 5 19.500z"/><path d="M12 7.300l1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" fill="currentColor" stroke-width="1"/>'),
  estrella: f(`<path d="${STAR}"/>`),
  llumeta: f('<circle cx="12" cy="12" r="9.500"/><path d="M12 6.300c.4 3.200 2.100 5 5.400 5.500-3.300.5-5 2.300-5.400 5.500-.4-3.200-2.100-5-5.400-5.500 3.300-.5 5-2.300 5.400-5.500z" fill="#fff"/>'),
  amic: f('<ellipse cx="12" cy="16" rx="5.200" ry="4.400"/><circle cx="5" cy="11" r="2.300"/><circle cx="19" cy="11" r="2.300"/><circle cx="9" cy="6.200" r="2.400"/><circle cx="15" cy="6.200" r="2.400"/>'),
  fletxa: f('<path d="M12 2.500l7.600 16.300c.4 1-.6 2-1.600 1.500L12 17.500l-6 2.800c-1 .5-2-.5-1.600-1.500z"/>'),
  tanca: s('<path d="M6 6l12 12M18 6L6 18"/>'),
  enrere: s('<path d="M14.500 5l-7 7 7 7"/>'),
  ajustos: s('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'),
  altaveu: s('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.400"/>'),
  compartir: s('<path d="M12 15V3M8 6.500L12 3l4 3.500"/><path d="M8 10H6v11h12V10h-2"/>'),
  mes: s('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'),
  casa: s('<path d="M4 11l8-7 8 7v9h-5.500v-5h-5v5H4z"/>'),
  regal: s('<path d="M4 11h16v9.500H4zM3 7.500h18V11H3zM12 7.500v13"/><path d="M12 7.500C9 7.500 7 6.500 7 4.800S9.500 2.500 12 7.500zM12 7.500c3 0 5-1 5-2.700S14.500 2.500 12 7.500z"/>'),
  kart: s('<path d="M3 15.500v-3l4-1.500 3-4h5l1.500 4H21v4.500"/><path d="M9.500 17h5M12 11h4"/><circle cx="6.500" cy="17" r="2.500"/><circle cx="17.500" cy="17" r="2.500"/>'),
  turbo: f('<path d="M13.200 2.300c.8-.7 2 0 1.700 1l-1.700 5.700h4.900c1 0 1.500 1.200.8 1.900l-9.500 10.600c-.8.8-2.100.1-1.800-1l1.900-6.500H5c-1 0-1.500-1.100-.9-1.800z"/>'),
  bombolla: s('<circle cx="12" cy="12" r="8.800"/><path d="M7.500 10.500a5 5 0 0 1 3.500-3.500"/><circle cx="16" cy="15.500" r=".6"/>'),
  ima: s('<path d="M5 4v8a7 7 0 0 0 14 0V4h-4.500v8a2.500 2.500 0 0 1-5 0V4z"/><path d="M5 8h4.500M14.500 8H19"/>'),
  ruixat: s('<path d="M12 3c3 4 5 6.500 5 9.500a5 5 0 0 1-10 0C7 9.500 9 7 12 3z"/><path d="M4 17.500c-1 1.500-1 3.500 1 3.500s2-2 1-3.500zM20 17.500c-1 1.500-1 3.500 1 3.500"/>'),
  derrapa: s('<path d="M4 20c1-7 5-11 12-11"/><path d="M12.500 4.500L17 9l-4.500 4.500"/><path d="M9 20c.700-3 2-5 4-6M14.500 20c.300-1.500 1-2.500 2-3.200"/>'),
  baixa: s('<path d="M13 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h7"/><path d="M10 12h10.500M16.500 7.500L21 12l-4.500 4.500"/>'),
  claxon: s('<path d="M4 10v4h3l9 4.500v-13L7 10z"/><path d="M19.500 9.500a4 4 0 0 1 0 5"/>'),
  picat: s('<path d="M12 3v11M7 9.500l5 5 5-5"/><path d="M4 20.500l2.500-2M20 20.500l-2.500-2M9.500 20.500h5"/>'),
  teclat: s('<rect x="2.500" y="6" width="19" height="12" rx="2.500"/><path d="M6.500 10v.1M10 10v.1M14 10v.1M17.500 10v.1M8 14h8"/>'),
  be: s('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
} as const;
export type Icona = keyof typeof ICONES;
