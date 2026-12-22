const P: Record<string, string> = {
  diary: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14',
  book: 'M8 3h9a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM3 8h4M3 12h4M3 16h4M11 9h5M11 13h5',
  chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  del: 'M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6', sort: 'M8 5v14M4 15l4 4 4-4M14 7h6M14 12h4M14 17h2', pen: 'M4 20l1-5L16 4l4 4L9 19z',
  calendar: 'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM3 10h18M8 3v4M16 3v4',
  home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  star: 'M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z',
};
export function Icon({ n, s = 22 }: { n: string; s?: number }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'plus' ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
}
