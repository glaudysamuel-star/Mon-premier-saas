// Personnages et décors dessinés (SVG) pour les images publicitaires
const PEAU = ['#7A4A2E', '#5C3720', '#8E5A3A'];
function feuille(x, y, r) {
  return `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-70" y="-95" width="140" height="190" rx="6" fill="#fff" stroke="#D8DCEA" stroke-width="2"/>
  <rect x="-52" y="-78" width="104" height="14" rx="3" fill="#243B7A"/>
  ${[0,1,2,3,4,5,6].map(i=>`<rect x="-52" y="${-52+i*18}" width="${i%3==2?70:104}" height="7" rx="3" fill="#C9CFE3"/>`).join('')}
  <rect x="-52" y="${-52+7*18}" width="50" height="10" rx="3" fill="#F4A621"/></g>`;
}
function femme(o = {}) {
  const p = o.peau || PEAU[0], robe = o.robe || '#E8631C', motif = o.motif || '#243B7A';
  return `<svg viewBox="0 0 400 900" xmlns="http://www.w3.org/2000/svg">
  <defs><pattern id="pagneF" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
   <rect width="46" height="46" fill="${robe}"/><circle cx="23" cy="23" r="12" fill="none" stroke="${motif}" stroke-width="6"/><circle cx="23" cy="23" r="4" fill="#F4C542"/>
   <circle cx="0" cy="0" r="6" fill="${motif}"/><circle cx="46" cy="46" r="6" fill="${motif}"/><circle cx="46" cy="0" r="6" fill="${motif}"/><circle cx="0" cy="46" r="6" fill="${motif}"/></pattern></defs>
  <rect x="160" y="640" width="34" height="220" rx="16" fill="${p}"/><rect x="208" y="640" width="34" height="220" rx="16" fill="${p}"/>
  <ellipse cx="172" cy="866" rx="30" ry="13" fill="#2A1A12"/><ellipse cx="232" cy="866" rx="30" ry="13" fill="#2A1A12"/>
  <path d="M138 262 Q200 240 262 262 L300 660 Q200 690 100 660 Z" fill="url(#pagneF)"/>
  <path d="M138 262 L112 470 Q106 500 128 500 L150 340 Z" fill="url(#pagneF)"/>
  <path d="M118 495 q-6 30 14 34 q18 -2 12 -34 z" fill="${p}"/>
  <path d="M262 262 Q300 300 300 360 L250 400 L236 370 L268 345 Z" fill="url(#pagneF)"/>
  <rect x="184" y="204" width="32" height="50" rx="12" fill="${p}"/>
  <path d="M170 252 Q200 280 230 252" fill="none" stroke="#F4C542" stroke-width="6"/>
  <ellipse cx="200" cy="160" rx="50" ry="60" fill="${p}"/>
  <path d="M148 150 Q150 92 200 92 Q252 92 254 150 Q240 112 200 112 Q160 112 148 150 Z" fill="#1E1410"/>
  <circle cx="200" cy="70" r="40" fill="#1E1410"/>${[0,1,2,3,4].map(i=>`<path d="M${170+i*15} 58 q4 16 0 32" stroke="#3A2A20" stroke-width="3" fill="none"/>`).join('')}
  <circle cx="150" cy="176" r="7" fill="#F4C542"/><circle cx="250" cy="176" r="7" fill="#F4C542"/>
  <ellipse cx="182" cy="158" rx="6" ry="7" fill="#1E1410"/><ellipse cx="218" cy="158" rx="6" ry="7" fill="#1E1410"/>
  <path d="M176 144 q6 -5 12 0 M212 144 q6 -5 12 0" stroke="#1E1410" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M186 190 Q200 202 214 190" stroke="#fff" stroke-width="5" fill="#A8323A" stroke-linecap="round"/>
  <circle cx="172" cy="180" r="9" fill="#C2553F" opacity=".25"/><circle cx="228" cy="180" r="9" fill="#C2553F" opacity=".25"/>
  ${feuille(228, 400, -8)}
  <circle cx="252" cy="398" r="16" fill="${p}"/><circle cx="168" cy="420" r="15" fill="${p}"/>
  <path d="M140 300 Q130 400 168 420" stroke="url(#pagneF)" stroke-width="34" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function homme(o = {}) {
  const p = o.peau || PEAU[1], chemise = o.chemise || '#E9EEF8', pant = o.pant || '#2B2F45';
  return `<svg viewBox="0 0 400 900" xmlns="http://www.w3.org/2000/svg">
  <path d="M150 600 L146 860 L192 860 L200 640 L208 860 L254 860 L250 600 Z" fill="${pant}"/>
  <ellipse cx="166" cy="866" rx="32" ry="13" fill="#1A1410"/><ellipse cx="236" cy="866" rx="32" ry="13" fill="#1A1410"/>
  <path d="M128 268 Q200 244 272 268 L262 610 Q200 626 138 610 Z" fill="${chemise}"/>
  <path d="M200 262 L200 610" stroke="#C9D2E6" stroke-width="3"/>${[0,1,2,3,4].map(i=>`<circle cx="208" cy="${300+i*60}" r="4" fill="#9AA6C4"/>`).join('')}
  <path d="M176 254 L200 288 L224 254" fill="#fff" stroke="#C9D2E6" stroke-width="3"/>
  <rect x="136" y="596" width="128" height="22" rx="6" fill="#3A2A20"/>
  <path d="M128 268 L104 480 Q100 506 122 506 L146 340 Z" fill="${chemise}"/>
  <circle cx="120" cy="510" r="16" fill="${p}"/>
  <path d="M272 268 Q306 310 304 360 L256 404 L240 374 L276 346 Z" fill="${chemise}"/>
  <rect x="182" y="206" width="36" height="52" rx="12" fill="${p}"/>
  <ellipse cx="200" cy="160" rx="52" ry="62" fill="${p}"/>
  <path d="M148 150 Q146 96 200 94 Q256 96 252 150 Q246 118 200 116 Q154 118 148 150 Z" fill="#14100C"/>
  <ellipse cx="148" cy="168" rx="9" ry="14" fill="${p}"/><ellipse cx="252" cy="168" rx="9" ry="14" fill="${p}"/>
  <ellipse cx="182" cy="160" rx="6" ry="7" fill="#14100C"/><ellipse cx="218" cy="160" rx="6" ry="7" fill="#14100C"/>
  <path d="M172 144 h18 M210 144 h18" stroke="#14100C" stroke-width="5" stroke-linecap="round"/>
  ${o.lunettes ? '<g fill="none" stroke="#14100C" stroke-width="4"><circle cx="182" cy="160" r="15"/><circle cx="218" cy="160" r="15"/><path d="M197 160h6"/></g>' : ''}
  <path d="M184 194 Q200 206 216 194" stroke="#fff" stroke-width="5" fill="#8A2A30" stroke-linecap="round"/>
  <path d="M168 200 Q200 232 232 200 Q226 222 200 226 Q174 222 168 200Z" fill="#14100C" opacity="${o.barbe ? 1 : 0}"/>
  ${feuille(232, 404, -6)}
  <circle cx="256" cy="400" r="17" fill="${p}"/><circle cx="170" cy="424" r="16" fill="${p}"/>
  <path d="M138 300 Q128 404 170 424" stroke="${chemise}" stroke-width="36" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function decor(type) {
  if (type === 'classe') return `<svg viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
   <rect width="1080" height="1350" fill="#EFE3C6"/><rect y="0" width="1080" height="60" fill="#E4D4AE"/>
   <rect x="40" y="170" width="1000" height="560" rx="10" fill="#8B5A2B"/><rect x="58" y="188" width="964" height="524" rx="6" fill="#24463A"/>
   <g fill="none" stroke="#F3F1E6" stroke-width="5" stroke-linecap="round" opacity=".85" font-family="DMM, cursive">
   <text x="560" y="260" fill="#F3F1E6" stroke="none" font-size="40" font-family="SS3">Lundi 21 décembre</text>
   <text x="560" y="330" fill="#F3F1E6" stroke="none" font-size="44" font-family="SS3">Lecture — CE1</text>
   <path d="M560 380 h300 M560 430 h240 M560 480 h280 M560 530 h200"/>
   <text x="560" y="640" fill="#F4C542" stroke="none" font-size="54" font-family="SS3">2 + 3 = 5</text></g>
   <rect x="58" y="712" width="964" height="16" fill="#6B4320"/><rect x="200" y="716" width="60" height="10" rx="3" fill="#fff"/>
   <rect y="760" width="1080" height="590" fill="#D9C79F"/>
   <g fill="#A8763E"><rect x="40" y="900" width="280" height="30" rx="6"/><rect x="760" y="900" width="300" height="30" rx="6"/></g>
  </svg>`;
  return `<svg viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
   <rect width="1080" height="1350" fill="#CFE3DA"/>
   <rect x="620" y="150" width="380" height="440" rx="12" fill="#F7F1E3"/><rect x="640" y="170" width="340" height="400" rx="6" fill="#9CC7E8"/>
   <circle cx="880" cy="260" r="46" fill="#F4C542"/><path d="M640 520 Q740 440 830 500 T980 470 V570 H640Z" fill="#5E9C5A"/>
   <path d="M810 170 V570 M640 370 H980" stroke="#F7F1E3" stroke-width="14"/>
   <rect x="40" y="260" width="250" height="16" rx="4" fill="#B7864F"/><rect x="40" y="420" width="250" height="16" rx="4" fill="#B7864F"/>
   <g><rect x="60" y="196" width="26" height="64" fill="#243B7A"/><rect x="90" y="206" width="22" height="54" fill="#F4A621"/><rect x="116" y="190" width="28" height="70" fill="#E8631C"/><rect x="150" y="210" width="20" height="50" fill="#8FA8F0"/></g>
   <path d="M230 260 q-20 -60 10 -90 q10 40 -10 90 q30 -50 50 -50 q-10 40 -50 50" fill="#4E8A4A"/>
   <rect x="60" y="360" width="80" height="60" rx="6" fill="#F7F1E3"/><rect x="160" y="370" width="90" height="50" rx="6" fill="#243B7A" opacity=".7"/>
   <rect y="780" width="1080" height="570" fill="#B98E5E"/>
   <path d="M60 640 h160 l-30 140 h-100z" fill="#E8631C"/><path d="M140 640 q-60 -120 -20 -200 q30 80 20 200 q40 -140 100 -150 q-40 90 -100 150" fill="#4E8A4A"/>
   <rect x="820" y="660" width="220" height="140" rx="30" fill="#4A6A9E"/><rect x="800" y="620" width="40" height="180" rx="16" fill="#3E5A88"/>
   <circle cx="960" cy="610" r="0"/>
  </svg>`;
}
module.exports = { femme, homme, decor };
