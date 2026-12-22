// The teal side of the sign-in page: what Yosi Health does, and a laptop showing the product.
// Sample content only. Drawn as SVG and text so it stays sharp at every size.

const FEATURES: [string, string][] = [
  ['Scheduling', '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>'],
  ['Intake &amp; Check-In', '<rect x="4" y="4.5" width="16" height="17" rx="2.5"/><path d="M9 2.5h6v4H9zM8 12h8M8 16h5"/>'],
  ['Yosi Chat', '<path d="M12 3a9 9 0 1 1-4.2 17L3 21l1.1-4.6A9 9 0 0 1 12 3z"/>'],
  ['Payments', '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M2.5 9.5h19M6 15h4"/>'],
];
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

// ─── The laptop screen, in the coordinates of the approved design ─────────────

const INK = '#0F1729', SOFT = '#475467', LINE = '#EEF0F3';
type TextOpts = { w?: number; fill?: string; anchor?: 'middle' | 'end' };
const text = (x: number, y: number, size: number, s: string, { w = 400, fill = INK, anchor }: TextOpts = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}>${s}</text>`;
const box = (x: number, y: number, w: number, h: number, r: number, attrs: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${attrs}/>`;
const small = (x: number, y: number, d: string) =>
  `<g transform="translate(${x} ${y}) scale(.68)" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;

const nav = [
  ['Visits', FEATURES[0][1]],
  ['Messages', '<path d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 18H9l-5 3.5V18a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 4zM8 9.5l4 3 4-3"/>'],
  ['Patients', '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 4.3a4 4 0 0 1 0 7.4M19 15.5c1.9 1 3 2.9 3 5.5"/>'],
  ['Analytics', '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M8 17v-5M12 17V8M16 17v-7"/>'],
].map(([label, d], i) => {
  const y = 539 + i * 34;
  return (i === 0 ? box(711, y - 16, 130, 32, 6, 'fill="#E9ECEF"') : '') + small(719.5, y - 8.5, d) + text(746, y + 4.5, 13, label, { w: 500 });
}).join('');

const stats = [
  [880, "Today's visits", '64', '12%', true], [1051.5, 'Check-ins', '58', '8%', true], [1223, 'Pending intake', '6', '25%', false],
].map(([x, label, n, change, up]) => {
  const X = x as number, color = up ? '#15803D' : '#C81E1E', bw = (change as string).length > 2 ? 56 : 50;
  return box(X, 547, 154, 86, 8, `fill="#fff" stroke="${LINE}"`) + text(X + 17, 576, 12.5, label as string, { w: 500 }) + text(X + 16, 611, 26, n as string, { w: 700 }) +
    box(X + 137 - bw, 591, bw, 26, 13, `fill="${up ? '#E3F9E9' : '#FDE8E8'}"`) +
    `<path d="${up ? 'M0 4.5V-4.5M-3.5-1L0-4.5L3.5-1' : 'M0-4.5V4.5M-3.5 1L0 4.5L3.5 1'}" transform="translate(${X + 137 - bw + 13} 604)" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` +
    text(X + 137 - bw + 21, 608.5, 12, change as string, { w: 600, fill: color });
}).join('');

const rows = ([['LC', 'Liam Chen', 'Well child', 3], ['MP', 'Mia Patel', 'Follow up', 4], ['NO', 'Noah Ortiz', 'New patient', 5]] as [string, string, string, number][])
  .map(([initials, name, reason, done], i) => {
    const y = 721 + i * 42;
    return (i ? `<path d="M880 ${y - 21}h496" stroke="${LINE}"/>` : '') + `<circle cx="910" cy="${y}" r="13.5" fill="${i < 2 ? '#DDD6FE' : '#E4EBF1'}"/>` +
      text(910, y + 4, 11.5, initials, { w: 600, anchor: 'middle' }) + text(940, y + 4.5, 13, name, { w: 600 }) + text(1068.5, y + 4.5, 13, reason, { fill: SOFT }) +
      box(1200, y - 4, 106, 8, 4, 'fill="#E9EBEF"') + box(1200, y - 4, (106 * done) / 5, 8, 4, `fill="${done === 5 ? '#0F8F93' : '#FBBF24'}"`) +
      text(1353, y + 4.5, 13, `${done}/5`, { w: 500, anchor: 'end' });
  }).join('');

const LAPTOP = `<svg class="laptop" viewBox="600 388 894 560" aria-hidden="true">
<defs>
<linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F5F7"/><stop offset=".45" stop-color="#B9BEC5"/><stop offset="1" stop-color="#4A5058"/></linearGradient>
<radialGradient id="shade"><stop offset="0" stop-color="#00262C" stop-opacity=".55"/><stop offset="1" stop-color="#00262C" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="1047" cy="917" rx="440" ry="26" fill="url(#shade)"/>
${box(677, 391, 741, 510, 24, 'fill="#AEB4BB"')}${box(679.5, 393.5, 736, 506, 22, 'fill="#07090C"')}
<circle cx="1047.5" cy="407" r="2.5" fill="#2A2F36"/>
${box(695, 418, 706, 448, 5, 'fill="#FCFCFD"')}
${box(715.5, 437, 25, 25, 6, 'fill="#0B0D12"')}${text(728, 455, 15, 'Y', { w: 600, fill: '#fff', anchor: 'middle' })}${text(747, 455, 14, 'Yosi', { w: 600 })}
${box(712, 483, 128, 28, 6, 'fill="#0B0D12"')}<path d="M728 492.5v9M723.5 497h9" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>${text(746, 501.5, 12.5, 'New', { w: 500, fill: '#fff' })}
${nav}<circle cx="832.5" cy="573" r="8.5" fill="#DC2626"/>${text(832.5, 577, 11, '4', { w: 600, fill: '#fff', anchor: 'middle' })}
${box(878, 435, 412, 29, 14.5, 'fill="#F3F4F6"')}<circle cx="892" cy="448.5" r="4" fill="none" stroke="${SOFT}" stroke-width="1.3"/><path d="M895 451.5l3 3" stroke="${SOFT}" stroke-width="1.3" stroke-linecap="round"/>
${text(904, 453.5, 11.5, 'Search patients, visits...', { fill: SOFT })}<circle cx="1232" cy="449.5" r="4.5" fill="none" stroke="${INK}" stroke-width="1.3"/><path d="M1229.5 449.5h5" stroke="${INK}" stroke-width="1.3"/>${text(1242, 453.5, 11.5, 'Mitra', { w: 500 })}
${small(1313.5, 441, '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20.5a2.3 2.3 0 0 0 4 0"/>')}<circle cx="1327.5" cy="443.5" r="3" fill="#DC2626"/>
<circle cx="1364" cy="450" r="13.5" fill="#DCE5EC"/>${text(1364, 454, 11.5, 'JM', { w: 700, anchor: 'middle' })}
${text(880, 501.5, 18, 'Good afternoon, Jennifer', { w: 600 })}${text(880, 525, 12.5, "Here's what's happening at your practice today.", { fill: SOFT })}
${stats}
${box(880, 654, 496, 174, 8, `fill="#fff" stroke="${LINE}"`)}${text(896.5, 683, 14, 'Today · Patient readiness', { w: 600 })}<path d="M880 699h496" stroke="${LINE}"/>
${rows}
<path d="M605 893h883v5c0 9-14 18-34 18H639c-20 0-34-9-34-18z" fill="url(#base)"/><path d="M980 893h135c0 5-4 7.5-9 7.5H989c-5 0-9-2.5-9-7.5z" fill="#8A9098"/>
</svg>`;

const WAVES = `<svg class="waves" viewBox="0 0 1015 1024" preserveAspectRatio="none" aria-hidden="true">
<defs>
<linearGradient id="low" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00808A"/><stop offset="1" stop-color="#006974"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0197A2"/><stop offset="1" stop-color="#02B3BD"/></linearGradient>
</defs>
<path d="M1015 590C930 700 850 690 800 760S700 1024 640 1024H1015z" fill="#007681" opacity=".7"/>
<path d="M0 828C90 740 190 735 330 725S560 880 1015 850V1024H0z" fill="url(#low)"/>
<path d="M710 0C760 80 850 80 920 118S980 200 1015 226V0z" fill="#037F8A"/>
<path d="M825 0C850 60 900 70 925 118S985 165 1015 172V0z" fill="url(#top)"/>
</svg>`;

export const SHOWCASE = `<aside class="show">${WAVES}
<div class="pitch">
<h2>See Yosi Health in action</h2>
<p>A connected patient experience that reduces no-shows, saves time and helps your practice run smoothly.</p>
<ul>${FEATURES.map(([label, d]) => `<li>${icon(d)}${label}</li>`).join('')}</ul>
</div>
${LAPTOP}
</aside>`;
