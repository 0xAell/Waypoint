/** Service dial. The brass and blue studs match the speedometer in
 * the physical cab. Each subdivision represents two km/h. */
export function needleAt(kmh: number) {
  return -130 + (Math.max(0, Math.min(112, kmh)) / 110) * 260;
}
export function speedometer() {
  const ticks: string[] = [];
  for (let v = 0; v <= 110; v += 2) {
    const a = ((needleAt(v) - 90) * Math.PI) / 180;
    const x = (r: number) => (100 + Math.cos(a) * r).toFixed(2);
    const y = (r: number, offset = 0) => (100 + Math.sin(a) * r + offset).toFixed(2);
    const big = v % 20 === 0,
      mark = v % 10 === 0;
    const radius = big ? 74 : mark ? 77 : 82;
    const c = v === 50 ? '#fbd061' : v === 88 ? '#89e3ff' : v >= 100 ? '#ff8263' : big ? '#fff2cf' : '#ccc9ae';
    ticks.push(
      `<path d="M${x(radius)} ${y(radius)} L${x(86)} ${y(86)}" stroke="${c}" stroke-width="${big ? 2.6 : mark ? 2 : 1.1}" stroke-linecap="round"/>`,
    );
    if (big) ticks.push(`<text x="${x(60)}" y="${y(60, 5.5)}" class="num">${v}</text>`);
    if (v === 50 || v === 88)
      ticks.push(`<circle cx="${x(78)}" cy="${y(78)}" r="4" fill="${c}" stroke="#13282a" stroke-width="1"/>`);
  }
  return `<svg viewBox="0 0 200 200" class="dial" aria-hidden="true">
   <defs>
    <linearGradient id="brass-rim" x1="0" y1="0" x2=".72" y2=".99" gradientUnits="objectBoundingBox">
     <stop stop-color="#b27836"/><stop offset=".22" stop-color="#fff2ab"/><stop offset=".4" stop-color="#dbb570"/>
     <stop offset=".64" stop-color="#714728"/><stop offset=".91" stop-color="#f5cc88"/><stop offset="1" stop-color="#805531"/>
    </linearGradient>
    <radialGradient id="enamel" cx=".54" cy=".53" r=".55">
      <stop stop-color="#165353"/><stop offset=".79" stop-color="#0c3034"/><stop offset="1" stop-color="#03111b"/>
    </radialGradient>
   </defs>
   <circle cx="100" cy="100" r="98.5" fill="url(#brass-rim)" stroke="#0e1822" stroke-width="2"/>
   <circle cx="100" cy="100" r="93" fill="url(#enamel)" stroke="#633f20" stroke-width="2"/>
   <circle cx="100" cy="100" r="89.5" fill="none" stroke="#fbd48c" stroke-opacity=".64"/>
   ${ticks.join('')}
   <rect x="89" y="56" width="22" height="20" rx="5" stroke="#ffe7b880" fill="#071b22"/>
   <text x="100" y="71" class="selector">D</text>
   <g class="needle">
     <path d="M96 118 L98.75 26 Q100 20 101.25 26 L104 118Z" fill="#ff714e" stroke="#782b1a" stroke-width=".9"/>
     <path d="M98.35 113 L100 26" stroke="#ffeab5" stroke-width="1"/>
   </g>
   <circle cx="100" cy="100" r="9" fill="url(#brass-rim)" stroke="#56391c"/>
   <circle cx="100" cy="100" r="4" fill="#173032"/>
   <text x="100" y="149" class="kmh">0</text><text x="100" y="166" class="unit">km/h</text>
   <path d="M82 176 Q100 181 118 176" stroke="#f9cb75" fill="none" stroke-width="1.4"/>
  </svg>`;
}
