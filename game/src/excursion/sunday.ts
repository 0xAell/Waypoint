/** A cut paper commemorative transfer. The little coach always shows the
 * shade available from this button. It prints in the window of the depot. */
export function transfer(green: boolean) {
  const enamel = green ? '#196e5c' : '#bc4836';
  const wheel = (x: number) => `<g transform="translate(${x} 81)">
    <circle r="9.3" fill="#102a32"/><circle r="6.4" fill="#485252"/><circle r="4.5" fill="#ffecb9"/>
    <circle r="3" fill="#c18a44"/><circle r="1.6" fill="#725740"/></g>`;
  return `<svg class="transfer" aria-hidden="true" viewBox="0 0 200 125">
    <path fill="#efbd61" d="M13 94h174v1H13zm7 3h156v.7H20zM91 24l2-7 2 7-2 7m-24-6 1-3 1 3-1 4m-28 12 1-3 1 3-1 4m115-9 1-4 1 4-1 3" />
    <circle cx="129" cy="43" r="18" fill="#ffc262"/>
    <path d="M30 72h6V53h12v14h8V40l12-5v12l13-5v13h19V45l14 4v11h31l13-18v10h5v-8h6v31H30z" fill="#4d8b83"/>
    <path d="M15 78h55V66h88l16-9v17h9v12H15z" fill="#226069"/>
    <g fill="none" stroke="#fff0bd" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">
      <path d="M48 23q7-4 12 2 1-6 9-8m34 18q3-2 7 0 1-4 6-5m35-6q5-2 10 2 1-6 9-8"/></g>
    <path fill="#0b2630" d="M21 87Q29 84 70 82h90l19 4v2l-42 3H59z"/>
    <path d="M33 82V58q0-16 15-16h105q15 0 15 15v26Z" stroke="#0b2630" stroke-width="2.5" fill="#ffe5ac"/>
    <path d="M33 64h135v18H33zM36 47l3-2h123l3 2" fill="${enamel}"/>
    <path d="M33 66h135m-135 1.6h135m-135 12h135" stroke="#ffbe55" stroke-width=".85"/>
    ${Array.from(
      { length: 7 },
      (_, i) => `<g transform="translate(${37 + 16 * i} 49)">
      <rect width="13.5" height="13" fill="#123b45" rx="1.5"/><path d="M0 .9h12L1 11z" fill="#4e7776"/>
      <path d="M0 4h13" stroke="#fedb93" stroke-width=".9"/></g>`,
    ).join('')}
    <path d="M149 49h11q5 0 5 7v6h-16z" fill="#0f3842"/>
    <path stroke="#ffe4aa" stroke-width="1.2" d="M153 49v13"/>
    <path fill="#ffd177" d="M165 71h5v5h-5zM32 69h3v5h-3zM159 79h13v3h-13zM30 79h9v3h-9z"/>
    <circle cx="103" cy="73" r="8.2" fill="${enamel}"/><circle cx="103" cy="73" r="7.3" fill="none" stroke="#ffdf8f"/>
    <text x="102.7" y="77" fill="#fff0bd" text-anchor="middle" font-weight="bold" font-family="Georgia,serif" font-size="11">13</text>
    ${wheel(59)}${wheel(139)}
    <path d="m47 106 30 1 1-2h44l1 2 30-1m-73 3h40" fill="none" stroke="#dfad62"/>
  </svg>`;
}
