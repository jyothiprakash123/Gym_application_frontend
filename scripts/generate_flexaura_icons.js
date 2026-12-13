const fs = require('fs');
const path = require('path');

// 1. Core FlexAura Flexing-F Vector Mark
// Carefully crafted to match the reference brand sheet:
// - Dynamic forward-swept top bar
// - Dynamic forward-swept middle bar
// - Aerodynamic sweeping left blade
// - Perfectly integrated flexing bodybuilder silhouette in classic bicep pose
function getFlexAuraEmblemSvg(silhouetteColor = 'url(#flexaura-silhouette)') {
  return `
    <!-- Top Horizontal Sweeping Wing of the F -->
    <path d="
      M 194 114
      C 220 100, 262 94, 314 94
      L 402 94
      C 410 94, 414 100, 410 107
      L 374 160
      C 370 166, 363 170, 354 170
      L 272 170
      C 258 170, 246 164, 238 152
      C 228 140, 214 126, 194 114 Z
    " fill="url(#flexaura-cyan-blue)" />

    <!-- Middle Horizontal Wing of the F -->
    <path d="
      M 244 218
      L 358 218
      C 366 218, 370 224, 366 231
      L 342 268
      C 338 274, 331 278, 322 278
      L 230 278
      C 238 262, 242 240, 244 218 Z
    " fill="url(#flexaura-cyan-blue)" />

    <!-- Left Aerodynamic Swoop & Lower Blade of the F -->
    <path d="
      M 194 114
      C 176 130, 154 165, 138 210
      C 118 265, 108 310, 114 316
      C 120 322, 134 308, 148 288
      C 158 274, 166 254, 172 236
      C 168 260, 172 288, 184 314
      C 192 332, 188 358, 176 392
      L 156 434
      C 153 440, 158 444, 163 438
      C 184 412, 214 362, 226 312
      L 230 278
      C 224 286, 216 296, 206 304
      C 196 292, 190 274, 188 252
      C 184 215, 198 175, 218 150
      C 210 138, 202 126, 194 114 Z
    " fill="url(#flexaura-cyan-blue)" />

    <!-- Integrated Flexing Athlete: Head, Neck, Flexed Bicep, Torso -->
    <g fill="${silhouetteColor}">
      <!-- Head Profile facing right -->
      <circle cx="250" cy="180" r="16" />
      <path d="M 244 190 L 258 190 C 263 198, 264 208, 264 218 L 244 218 Z" />

      <!-- Flexed Arm & Bicep Silhouette -->
      <!-- Shoulder to elbow to peaked bicep and forearm -->
      <path d="
        M 204 220
        C 194 220, 182 228, 176 238
        C 170 248, 176 254, 186 250
        C 196 244, 206 234, 212 224 Z
      " />
      <path d="
        M 186 250
        C 188 238, 194 224, 204 204
        C 212 188, 222 178, 230 178
        C 236 178, 238 184, 234 192
        C 228 204, 218 218, 210 232
        C 204 242, 196 248, 186 250 Z
      " />
      <!-- Fist clench at apex of flex -->
      <circle cx="228" cy="180" r="8" />

      <!-- Athlete Muscular Torso & Chest Junction -->
      <path d="
        M 244 218
        C 248 226, 250 236, 250 246
        C 246 256, 238 266, 230 274
        C 234 260, 238 240, 240 226
        L 244 218 Z
      " />
    </g>
  `;
}

// 2. Full App Icon / Favicon SVG (Dark luxury squircle)
function generateAppIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <!-- Deep Luxury Midnight Radial Gradient -->
    <radialGradient id="flexaura-bg" cx="50%" cy="28%" r="85%">
      <stop offset="0%" stop-color="#0f1b38" />
      <stop offset="55%" stop-color="#070c1d" />
      <stop offset="100%" stop-color="#03060e" />
    </radialGradient>

    <!-- Ambient Bottom Neon Blue Glow for 3D depth -->
    <radialGradient id="flexaura-bottom-glow" cx="50%" cy="92%" r="65%">
      <stop offset="0%" stop-color="#0066ff" stop-opacity="0.38" />
      <stop offset="50%" stop-color="#0044cc" stop-opacity="0.14" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>

    <!-- Electric Neon Cyan to Vivid Azure Gradient -->
    <linearGradient id="flexaura-cyan-blue" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="28%" stop-color="#00D2FF" />
      <stop offset="68%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>

    <!-- Silhouette Dark Color (Seamless blend with background) -->
    <linearGradient id="flexaura-silhouette" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b142b" />
      <stop offset="100%" stop-color="#060b18" />
    </linearGradient>

    <!-- Subtle Premium Glow -->
    <filter id="flexaura-glow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="16" flood-color="#0080ff" flood-opacity="0.28" />
    </filter>
  </defs>

  <!-- 1. Luxury Dark Squircle Base -->
  <rect width="512" height="512" rx="114" fill="url(#flexaura-bg)" />
  
  <!-- Ambient bottom neon lighting -->
  <rect width="512" height="512" rx="114" fill="url(#flexaura-bottom-glow)" />

  <!-- Subtle Rim stroke -->
  <rect x="2" y="2" width="508" height="508" rx="112" fill="none" stroke="rgba(255, 255, 255, 0.08)" stroke-width="1.5" />
  <rect x="4" y="4" width="504" height="504" rx="110" fill="none" stroke="rgba(0, 240, 255, 0.12)" stroke-width="1" />

  <!-- 2. The FlexAura Flexing-F Emblem -->
  <g filter="url(#flexaura-glow)">
    ${getFlexAuraEmblemSvg()}
  </g>
</svg>
`;
}

// 3. Standalone Mark without container (for embedding or light version)
function generateStandaloneMarkSvg(isLight = false) {
  const silColor = isLight ? '#0B132B' : '#070C1D';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="flexaura-cyan-blue" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="28%" stop-color="#00D2FF" />
      <stop offset="68%" stop-color="#0072FF" />
      <stop offset="100%" stop-color="#003ce0" />
    </linearGradient>
    <filter id="mark-glow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="12" flood-color="#0080ff" flood-opacity="0.3" />
    </filter>
  </defs>
  <g filter="url(#mark-glow)">
    ${getFlexAuraEmblemSvg(silColor)}
  </g>
</svg>
`;
}

// Write the files
const frontendPublic = path.join(__dirname, '..', 'public');
fs.writeFileSync(path.join(frontendPublic, 'favicon.svg'), generateAppIconSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-mark.svg'), generateAppIconSvg());
fs.writeFileSync(path.join(frontendPublic, 'flexaura-icon-standalone.svg'), generateStandaloneMarkSvg(false));

console.log('Successfully generated FlexAura SVG icons in public folder!');
