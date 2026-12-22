'use strict';
(() => {
  const motifs = {
    vigne: '<path d="M3 32q15-9 29 1t29 2M4 28q14-12 30-3t26 1M9 29q9 1 16 6m-21-2q8 1 15 6m8-3 15-6m-7 9 21-9M4 39h56"/><path d="M12 24a8 8 0 0 1 16-2m-8-12V7m-9 8-3-2m23 2 3-2m-4-1 2-3"/><path d="m44 19 4-6 4 6m-4-6v10m5-4 3-5 4 5m-4-5v8"/>',
    cave: '<path d="M12 14q4-5 14-7 11 0 19 4 7 11 2 25-8 7-22 8-10 0-13-8-3-10 0-22Z"/><ellipse cx="22" cy="28" rx="11" ry="15" transform="rotate(-13 22 28)"/><path d="M16 17q-2 12 4 23m1-24q-2 12 5 23M29 9q12 13 4 31m5-31q12 12 4 29m-8-24 10-2m-8 9 12-2m-12 10 13-3m-14 10 12-3M8 44h44"/><circle cx="24" cy="31" r="1.5"/>',
    stocks: '<path d="M10 31v-9q0-3 3-6l1-2V6h5v8l1 2q3 3 3 6v9M27 29V17q0-3 3-6V4h5v7q3 3 3 6v12M43 31V21q0-3 3-6V8h5v7q3 3 3 6v10M13 8h7m9-2h7m9 4h7M12 23h9m8-5h7m9 4h7"/><path d="m5 29 27 3 26-4-2 14-24 3-25-3Z M32 32v13m-22-9 18 2m9 0 15-2"/>',
    ventes: '<path d="M10 9h30v32H10zm-3 5H5v31h29v-2m-17-26h15m-15 5h16m-16 5h11m-11 6h7"/><path d="m31 37 4-8L51 9q4-3 6 2 0 2-2 4L39 34l-8 3Zm4-8 4 5M48 13l5 4M31 40q8-2 12-1"/>',
    raisin: '<path d="M31 17q2-9 8-12m-5 8q5-10 16-6-4 9-16 6ZM29 15q-7-10-15-6 5 7 15 6Z"/><circle cx="24" cy="21" r="5"/><circle cx="34" cy="21" r="5"/><circle cx="44" cy="21" r="5"/><circle cx="29" cy="29" r="5"/><circle cx="39" cy="29" r="5"/><circle cx="34" cy="37" r="5"/>',
    registre: '<path d="M6 11q15-5 25 3 10-8 26-3v28q-16-5-26 3-10-8-25-3Zm25 3v28m-21-25q9-2 17 2m-17 4q9-2 17 2m-17 4q9-2 17 2m9-12q8-4 17-2m-17 8q8-4 17-2m-17 8q8-4 17-2"/>',
    couts: '<path d="M8 39h48M13 33V21h6v12m7 0V15h6v18m7 0V9h6v24m-33-16L30 8l11-3"/>',
    migration: '<path d="M7 17h18l3 5h25v18H7zm0 0v-5h20l4 4h17v6m-29 8h22m-6-5 6 5-6 5"/>',
    domaine: '<path d="M5 38h54M11 37V22l10-9 11 9v15m-21-14h20m2 14V16l10-9 12 10v20M39 36V25h7v11m-30 0v-7h7v7m15-16h10"/>',
    carte: '<path d="m9 9 37-3 4 33-37 4zm5 5 26-2m-24 7 22-2m-22 8 14-1m-13 8 22-2M47 13l6-1 4 31-37 3"/>',
    tableau: '<path d="M7 9h50v31H7zM7 17h50m-43 7h13m-13 7h10m9-1 6-7 5 3 6-6"/>',
    mobile: '<rect x="18" y="3" width="27" height="41" rx="4"/><path d="M25 7h13M25 38h13m-13-16v4m4-8v13m4-17v17m4-11v8"/>',
    equipe: '<circle cx="25" cy="16" r="7"/><circle cx="42" cy="19" r="5"/><path d="M10 38q0-13 15-13t15 13zm29-10q12-2 15 10H43"/>',
    feuille: '<path d="M10 35Q8 10 51 6q0 30-28 31l-13-2Zm0 6 32-27m-20 17-1-12m9 5 11 1"/>',
    bouteille: '<path d="M25 5h8v9l2 5q6 4 6 12v10H17V31q0-8 6-12l2-5ZM24 8h10m-15 21h20m-20 8h20m7-16h9l-1 8q0 4-4 4t-4-4Zm4 12v7m-4 1h8"/>',
    assemblage: '<path d="M6 9h17l-2 12H8zm35 0h17l-2 12H43zM14 21v5l15 5m21-10v5l-16 5m-12 2h20l-2 10H24Z"/>',
    controle: '<path d="m32 5 18 7-3 15q-3 8-15 15-12-7-15-15l-3-15Zm-9 18 6 6 12-14"/>',
    document: '<path d="M15 5h25l9 9v28H15zm25 0v9h9m-27 6h19m-19 6h19m-19 6h12"/>',
    export: '<path d="M9 8h28v13m0 12v8H9zM16 16h13m-13 7h8m1 4h29l-7-7m7 7-7 7"/>',
    assistant: '<path d="M8 9h45v25H26l-10 8v-8H8zM17 18h25m-25 7h17"/>'
  };
  const lines = {arrow: 'M4 12h15m-6-6 6 6-6 6', ne: 'M6 18 18 6M6 6h12v12', down: 'M12 4v15m-6-6 6 6 6-6', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6', plus: 'M5 12h14M12 5v14', minus: 'M5 12h14', check: 'm4 12 5 5L20 6', close: 'm6 6 12 12m0-12L6 18', menu: 'M3 7h18M3 12h18M3 17h18', sliders: 'M3 6h8m4 0h6M3 12h2m4 0h12M3 18h11m4 0h3M11 3v6M7 9v6m9 0v6', book: 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Zm9 1v14', login: 'M12 4h7v16h-7M3 12h11m-5-5 5 5-5 5'};
  const svg = (vb, body, cls) => '<svg class="' + cls + '" viewBox="0 0 ' + vb + '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  globalThis.MonChai.art = {
    motif: key => svg('64 48', motifs[key] || motifs.carte, 'motif'),
    icon: key => svg('24 24', '<path d="' + (lines[key] || lines.arrow) + '"/>', 'icon')
  };
})();
