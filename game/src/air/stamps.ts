// The desk uses the same three little linocuts as the letters back.
// A limited palette keeps the postage legible at the size of a thumbnail.
const orchard = `
  <path fill="#fabe65" d="M0 0h160v100H0z"/>
  <path fill="#d95438" d="M0 0h160v28h-22l-3 3h-22l-4 4H32l-4-3H13l-3-4H0z"/>
  <circle cx="36" cy="31" r="21" fill="#fff1a5"/>
  <path fill="#ffeba7" d="M6 39h41l7 2H3ZM99 14h17l5-2h18l5 5H94ZM21 20h32l6 2H19Z"/>
  <path fill="#b54831" d="M0 48Q20 37 53 48T101 48Q141 30 160 37V83H0Z"/>
  <path fill="#235461" d="M0 41Q15 30 33 58L67 69L112 54L143 51L160 35V100H0Z"/>
  <g fill="#103642" stroke="#fbbb64" stroke-width="2">
    <path d="M40 72V52H34L47 39H65V26H63L74 9L85 26H83V39H106L120 52H113V72Z"/>
    <path d="M58 72V47L74 31L91 47V72"/>
  </g>
  <path d="M38 52H57M90 52H115M65 26H83M71 13L77 13" fill="none" stroke="#b54629" stroke-width="3"/>
  <path fill="#fdefac" d="M44 56h5v9h-5zM51 56h4v9h-4zM94 56h5v9h-5zM103 56h5v9h-5zM67 72V62a7 7 0 0 1 14 0V72zM73 4h2v9h-2zM75 4h12l-4 4h-8z"/>
  <circle cx="74" cy="46" r="5" fill="#ffd478"/>
  <path stroke="#163846" fill="none" stroke-width="1.75" d="M74 42v4l3 1m-4 8v16M70 62h8"/>
  <path fill="#ffdd86" d="M5 73l65-3h8l78 2-50 2H82L60 78l30 9 8 13H66l20-11-40-10 19-6Z"/>
  <g fill="#102c39">
    <path d="M3 98V71L14 69L15 61H8l-2-12 9-6 11 7 1 10-7 3-2 7L40 71 18 79 30 83 47 87 15 88Z"/>
    <path d="M160 54Q145 47 131 62V43H124V53H110V63H128V70L141 76L123 80 109 79 104 84 144 86 115 91 110 100H160Z"/>
    <circle cx="132" cy="42" r="12"/><circle cx="120" cy="49" r="10"/><circle cx="143" cy="48" r="10"/>
    <circle cx="20" cy="50" r="11"/><circle cx="29" cy="55" r="8"/>
  </g>
  <path d="M134 36l-3 6m-11 3-3 4m28-5-2 4M17 46l-4 5m18 0-2 4M9 81h8m10-5h20m73 10h38" stroke="#ffbe60" fill="none" stroke-width="2"/>
`;

const beacon = `
  <path fill="#277681" d="M0 0h160v100H0Z"/>
  <path d="M0 29Q28 21 74 35Q114 48 160 26V56H0Z" fill="#80b6a6"/>
  <circle fill="#ffcd67" cx="116" cy="31" r="20"/>
  <path d="M0 52L23 43L45 48L60 46L76 55L106 49L118 51L150 39L160 43V100H0Z" fill="#165368"/>
  <path d="M0 54H160L160 57H48L5 62H0ZM39 65H160V67H122L109 69L82 65M98 33h56l6 2H100ZM9 16h31l3 2H7ZM68 7h15l7 4H64Z" fill="#fce5ac"/>
  <path fill="#ffe594" d="M0 11L49 19H56L160 4V26L52 22L0 32Z" opacity=".84"/>
  <path fill="#fbeab6" stroke="#102d39" stroke-width="2" d="M36 62L42 25H60L68 65L44 70Z"/>
  <path fill="#c85537" d="M40 39L41 31H60L62 39ZM37 57L39 48H63L65 57Z"/>
  <path fill="#102d39" d="M38 24H64L61 30H41ZM42 16L51 6L60 16L66 18H36Z"/>
  <path stroke="#102d39" stroke-width="2.4" d="M51 9V4M44 16V26M58 16V26M52 32V36M52 43V46M52 50V55M52 58V64"/>
  <path fill="#102d39" d="M0 60L24 55L35 63L58 58L87 71L120 78L94 82L80 81L25 92L22 100H0Z"/>
  <path fill="#ffc672" d="M2 70L49 64L37 69ZM53 69L79 73L73 75H19ZM34 79L66 78L51 82Z"/>
  <path d="M88 67l47-1-7 7H97Z" fill="#102d39"/>
  <path d="M110 36L111 64H95ZM115 41L129 63H115Z" fill="#fff2c4"/>
  <path d="M71 89H94M124 75H139M109 81H158M8 95H71M107 95H145" stroke="#98c4ad" stroke-width="2.1"/>
  <path d="M124 9q4-1 7 3q2-4 7-5M85 32q4 0 6 3q2-4 6-5" fill="none" stroke="#102d39" stroke-width="2.1"/>
`;

const sorting = `
  <path fill="#19253f" d="M0 0h160v100H0z"/>
  <circle fill="#ffdc8c" cx="109" cy="28" r="20"/>
  <path fill="#594476" d="M0 47L30 33L64 39L85 46L126 41L160 31V79H0Z"/>
  <path fill="#bd6e66" d="M0 46L58 56L93 60L126 53L160 43V85H0Z"/>
  <path d="M14 9v14M8 16h12M140 21v10M135 26h10M75 5v10M71 10h8M23 3l1 1m88 44 2-2M56 9l3-1M122 4l1 2M43 25l2-1m48-8-4 2" fill="none" stroke="#fce9a9" stroke-width="1.8"/>
  <path d="M0 61L30 50L48 53L106 54L160 47V100H0Z" fill="#352e59"/>
  <path d="M19 70V49L33 41V28Q45 8 57 28V38L80 31L89 38V30Q98 17 107 30V43L126 39L139 48V66Z" stroke="#fbc478" stroke-width="1.7" fill="#131e32"/>
  <path fill="#f8cf77" d="M24 51h5v7h-5zM35 48h5v6h-5zM45 46h5v6h-5zM67 42h7v7h-7zM79 40h6v8h-6zM103 50h5v6h-5zM119 52h5v7h-5zM64 62v-5a6 6 0 0 1 12 0v5ZM39 29h4v6h-4zM92 34h5v7h-5z"/>
  <path d="M46 22V9M32 36H57M87 28H108M97 19V13M30 57H12L5 29M134 62l17-41" stroke="#f0ac6f" stroke-width="1.5"/>
  <path fill="#121d32" d="M0 59Q80 69 160 52V63L148 64L146 80L138 77L135 65L119 65L115 79L107 79L104 66L25 70L0 68Z"/>
  <path fill="#89679a" d="M0 72H34L86 68L55 74L99 79L49 79L59 81L150 81L160 85H50Z"/>
  <path fill="#ffce7a" d="M20 71H38L29 74H20ZM61 72H84L74 74H60ZM91 81H113L97 84H89ZM102 66H130L115 68H104Z"/>
  <path d="M5 87H92M131 92H81" stroke="#101b2f" stroke-width="4"/>
`;

export function stamp(i: number) {
  return `<span class="stamp-cut" aria-hidden="true">
    <svg class="postal-print" viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg">
      ${[orchard, beacon, sorting][i]}
      <path d="M4 4H156V96H4Z" fill="none" stroke-width="1.55" stroke="#ffe4bc" opacity=".81"/>
    </svg>
  </span>`;
}
