// Bộ biểu tượng SVG nội bộ, dùng được cả khi không có mạng.
const paths = {
  menu:'M3 6h18M3 12h18M3 18h18', close:'M6 6l12 12M6 18L18 6',
  book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',
  bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z',
  cap:'m1 9 11-5 11 5-11 5ZM5 11v6q7 5 14 0v-6M22 10v7',
  case:'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3',
  layers:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
  route:'M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM22 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 18h10a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h10',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  check:'m4 12 5 5L20 6', file:'M6 2h8l5 5v15H5V2h1ZM14 2v6h5M8 12h8M8 16h5',
  cloud:'M7 18H6a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8h-2M8 15l3 3 5-6',
  edit:'M17 3l4 4L8 20l-5 1 1-5Zm-3 3 4 4',
  print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6ZM18 11h1',
  history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l4 2',
  disk:'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M7 21v-7h10v7',
  upload:'M3 16v5h18v-5M12 16V3M7 8l5-5 5 5',
  download:'M3 16v5h18v-5M12 3v13M7 11l5 5 5-5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7v.3',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 1 1 16 0v2',
  note:'M6 3h13v18H5V3h1M3 7h4M3 12h4M3 17h4M10 8h5M10 12h4'
};
function icon(key) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
