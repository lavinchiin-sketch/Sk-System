import React from 'react';

// Original coastal scene. All moving layers are decorative.
export default function LuceroBay() {
  return <svg preserveAspectRatio="xMidYMax slice" viewBox="0 0 740 400" aria-hidden="true" className="lucero-bay">
    <defs>
      <linearGradient id="daylight" x2="0" y2="1">
        <stop stopColor="#ffbd54"/><stop offset="1" stopColor="#ff804b"/>
      </linearGradient>
      <linearGradient id="lagoon" x2="0" y2="1">
        <stop stopColor="#54d6c3"/><stop offset="1" stopColor="#038f90"/>
      </linearGradient>
      <g id="palm">
        <path d="M0 0Q4-59 22-97" stroke="#114a48" fill="none" strokeWidth="6"/>
        <path fill="#114a48" d="M21-94Q-20-119-41-81L-16-90l-3 6 28-9Q-19-84-17-50L-4-70l1 6 24-30Q49-80 48-59L55-75l5 4Q57-95 31-97L74-90Q63-116 29-101L55-125Q31-124 23-102Q20-133-14-128Z"/>
      </g>
    </defs>
    <circle cx="423" cy="179" r="140" fill="#fff8d5" opacity=".6"/>
    <circle cx="423" cy="179" r="116" fill="url(#daylight)"/>
    <g fill="#fffdf0" className="cloudbank">
      <path d="M394 113h222q-5-13-43-12a35 35 0 0 0-68-9q-32-17-45 11z"/>
      <path d="M86 181h230l-56-8q-6-19-28-14a32 32 0 0 0-61 11z"/>
    </g>
    <g className="bay-birds" fill="none" stroke="#154b49" strokeWidth="3.5" strokeLinecap="round">
      <path d="M256 88q16 0 22 10 4-14 21-18M311 116q12 1 15 9 5-10 17-11M230 121q9 0 13 6 4-8 11-9"/>
    </g>
    <path fill="#87c8b6" d="M20 292Q170 198 234 221T385 241Q523 145 740 211V322H20Z"/>
    <path fill="#449e90" d="M0 304Q183 211 263 246T430 253Q565 197 740 230V333H0Z"/>
    <path fill="url(#lagoon)" d="M0 282H740V400H0Z"/>
    <path fill="#fff4ba" d="M343 286h155l-113 7 87 6-124 6 78-7zM362 313h92l-53 5zM410 331h67l-57 4z"/>
    <path fill="#146862" d="M411 280Q510 235 560 246T740 201V290H411Z"/>
    <path fill="#fbdb92" d="M452 292Q573 254 740 259V308Z"/>
    <use href="#palm" transform="translate(658 263) scale(1.52)"/>
    <use href="#palm" transform="translate(609 267) scale(-1.01 1.01)"/>
    <use href="#palm" transform="translate(547 274) scale(.68)"/>
    <g className="bangka">
      <path d="M255 322V191" stroke="#133f45" strokeWidth="4"/>
      <path d="M248 207L169 302Q202 292 248 305Z" fill="#fffbee"/>
      <path d="M262 222Q303 262 317 300L262 292Z" fill="#ff7759"/>
      <path d="M145 308Q238 328 354 305L326 330H172Z" fill="#15434a"/>
      <path d="M144 306Q238 324 354 303" fill="none" stroke="#ffb356" strokeWidth="6"/>
      <path d="M255 191l-31 9 31 6Z" fill="#ec583d"/>
    </g>
    <path className="bay-ripples" d="M112 333q110-10 277 0M57 356h100m159 0h154m82-31h104" stroke="#b0f4df" strokeWidth="4" fill="none" strokeLinecap="round"/>
    <g fill="#fffde5" className="bay-sparkles">
      {[ [480,312], [130,317], [584,345], [225,346], [388,327] ].map(([x,y], index) =>
        <path key={x} style={{animationDelay: index * .65 + 's'}} d={`M${x} ${y-6}q0 6 7 6-7 0-7 6 0-6-7-6 7 0 7-6`} />)}
    </g>
    <path fill="#066965" d="M0 390Q160 331 358 372T740 328V400H0Z"/>
  </svg>;
}
