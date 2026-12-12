<script setup>
import { onUnmounted, ref } from 'vue'

// Coordinates follow the supplied drawing, with each continuous pen stroke timed separately.
const strokes = []
let elapsed = 0
function draw(path, length, width = 2.6) {
  const duration = 8 + length * .095
  strokes.push({ path, width, delay: elapsed, duration })
  elapsed += duration
}

function line(x, y, x2, y2) {
  draw(`M${x} ${y}L${x2} ${y2}`, Math.hypot(x2 - x, y2 - y))
}

function frame(x, y, width, height) {
  draw(`M${x} ${y}h${width}v${height}h-${width}Z`, (width + height) * 2)
}

// Silhouette, rooflines and the entrance arcade.
draw('M99 918V675L89 664V535H574L599 604', 940, 3.5)
draw('M768 603L953 97H1356V918H930L865 903H800', 2320, 3.5)
line(953, 97, 953, 660)
line(574, 535, 574, 604)
frame(99, 660, 1032, 15)
draw('M1131 675V918M99 918H279L375 903H415', 565, 3)
for (const x of [415, 520, 778, 930]) {
  draw(`M${x} 688V918h22V688`, 482, 3)
}
for (const [left, right] of [[279,415],[437,520],[542,778],[800,930]]) {
  line(left, 820, right, 820)
}
draw('M343 908V835L375 832H415M375 832V903', 216)
draw('M437 910L448 903H520M542 910L553 903H768L778 910', 325)
draw('M800 832H865L885 835V908M865 832V903', 231)
for (const [x, width] of [[448,61],[553,67],[642,35],[701,67],[809,29]]) {
  frame(x, 833, width, 70)
  line(x, 849, x + width, 849)
  if (width > 30) line(x + width / 2, 849, x + width / 2, 903)
}

// Street-facing windows and the low wing behind them.
const bays = [121,173,227,279,332,384,437,490,542,594,645,696,747,800,848,899,952,1023,1077]
for (const [i, x] of bays.entries()) {
  const bottom = i < 3 || i > 15 ? 918 : 795
  frame(x, 688, 30, bottom - 688)
  for (const y of [717,769,795]) {
    if (y < bottom) line(x, y, x + 30, y)
  }
}
line(1002, 688, 1002, 918)
for (let i = 0; i < 13; i++) {
  const x = 113 + i * 35.5
  const height = i < 11 ? 98 : 43
  draw(`M${x} ${562 + height}v-${height}h18v${height}`, height * 2 + 18)
  line(x, 572, x + 18, 572)
  if (i < 11) {
    for (const y of [606, 618, 628]) line(x, y, x + 18, y)
  }
}

// The side elevation recedes towards the roof of the entrance.
for (const [x, width, top, pitch] of [[913,23,178,69],[887,16,263,60],[865,14,326,54],[844,12,385,48],[824,11,441,44],[808,9,487,39],[794,8,528,34],[781,6,566,30]]) {
  for (let y = top; y < 598; y += pitch) {
    const rise = Math.round(width * (2.9 - y / 295))
    const height = Math.round(pitch * .57)
    const base = x === 913 ? 656 : 600
    if (y + rise > base) break
    draw(`M${x} ${y + rise}L${x + width} ${y}V${Math.min(y + height, base)}L${x} ${Math.min(y + height + rise, base)}Z`, 2 * (height + rise + width / 2), 2.4)
  }
}

// Continue up the tower, one bay at a time.
for (const x of [975,1072,1167,1262]) {
  const bottom = x < 1167 ? 660 : 918
  frame(x, 141, 72, bottom - 141)
  for (let y = 155; y < bottom; y += 77.7) {
    line(x, y, x + 72, y)
    if (y + 42 < bottom) line(x, y + 42, x + 72, y + 42)
    if (y + 61 < bottom) line(x, y + 61, x + 72, y + 61)
    const height = Math.min(61, bottom - y) - 9
    if (height > 0) draw(`M${x + 51} ${y + 9 + height}v-${height}l4 -2v${height + 2}`, 2 * height + 6, 1.8)
  }
}
line(1144, 660, 1144, 918)
for (let y = 663; y < 918; y += 39) line(1131, y, 1144, y)

// The two inscriptions share characters. Each glyph is drawn in a 32-unit square.
const lettering = {
  计: ['M5 3l4 4','M1 13l7 -2v15l6 -6','M13 13l18 -3','M22 1v30'],
  算: ['M7 1L1 9','M6 4l9 -1','M9 5l2 3','M21 1l-5 7','M20 4l10 -2','M23 4l2 3','M8 10v11','M8 10l16 -2v12H8','M9 13l14 -1','M9 17l14 -1','M1 25l30 -3','M12 21q0 7 -6 10','M21 20v11'],
  机: ['M1 12l12 -3','M8 1v30','M8 12L1 24','M9 15l5 4','M16 9q2 13 -5 20','M16 9l9 -2q-3 18 1 20q6 4 5 -5'],
  学: ['M5 5l3 4','M13 2l2 5','M24 1l-5 7','M3 11l-2 6','M4 11l25 -2l-3 6','M9 16l13 -2l-6 6','M2 23l28 -3','M16 19q5 17 -5 10'],
  院: ['M3 5v25','M3 5l8 -2l-5 10q9 9 0 10','M18 1l3 4','M14 7l-2 5','M15 7l15 -1l-2 5','M15 13l11 -2','M11 19l18 -3','M18 19q-1 9 -8 12','M23 18q-4 17 8 9'],
  科: ['M12 2l-10 5','M1 14l13 -4','M8 6v25','M7 14L1 24','M9 15l5 4','M17 4l4 4','M16 12l4 3','M13 22l18 -5','M25 1v30'],
  技: ['M1 11l11 -3','M7 1v28l-4 -2','M1 21l11 -7','M13 10l17 -3','M21 1v14','M14 17l13 -3q-5 12 -16 16','M16 19q5 7 15 10'],
  术: ['M2 12l28 -3','M16 1v30l-5 -3','M14 13Q9 22 1 27','M18 13l13 13','M22 2l4 3'],
  楼: ['M1 12l11 -3','M7 2v29','M7 13l-6 11','M8 14l4 4','M14 5l3 3','M27 2l-4 5','M12 10l18 -3','M21 1v15','M19 10l-7 6','M23 10l7 4','M11 21l20 -3','M20 16l-5 8l14 6','M26 20q-3 8 -14 11'],
}
function inscription(text, start, top, spacing, scale) {
  for (const [i, character] of [...text].entries()) {
    for (const path of lettering[character]) {
      strokes.push({ path, width: 2.4, transform: `translate(${start + i * spacing} ${top}) scale(${scale})`, delay: elapsed, duration: 23 })
      elapsed += 15
    }
  }
}
inscription('计算机学院', 1005, 106, 71, .85)
inscription('计算机科学技术楼', 521, 605, 50, 1.04)

const replay = ref(0)
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
const reducedMotion = ref(motionPreference.matches)
function updateMotion(event) {
  reducedMotion.value = event.matches
}
motionPreference.addEventListener('change', updateMotion)
onUnmounted(() => motionPreference.removeEventListener('change', updateMotion))
</script>

<template>
  <button class="campus" type="button" :disabled="reducedMotion" :aria-hidden="reducedMotion"
    aria-label="Replay the drawing of the Computer Science and Technology Building" @click="replay++">
    <svg :key="replay" viewBox="75 80 1296 840" fill="none" aria-hidden="true">
      <g stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
        <path v-for="(stroke, index) in strokes" :key="index" :d="stroke.path" :transform="stroke.transform"
          :stroke-width="stroke.width" pathLength="1"
          :style="{ animationDelay: stroke.delay + 'ms', animationDuration: stroke.duration + 'ms' }" />
      </g>
      <text x="522" y="657" fill="currentColor" font-size="15" textLength="383" lengthAdjust="spacingAndGlyphs"
        :style="{ animationDelay: elapsed + 'ms' }">BUILDING OF COMPUTER SCIENCE AND TECHNOLOGY</text>
    </svg>
  </button>
</template>

<style scoped>
.campus {
  position: absolute;
  right: -1%;
  bottom: 0;
  width: 32%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--purple);
  opacity: .72;
}
svg { display: block; width: 100%; }
.campus:disabled { cursor: default; }
.campus:focus-visible { outline-offset: -2px; }
@media (prefers-reduced-motion: no-preference) {
  path { stroke-dasharray: 1; animation: draw linear backwards; }
  text { animation: write .48s linear backwards; }
  @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @keyframes write { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
}
@media (max-width: 1100px) { .campus { width: 27%; } }
@media (max-width: 960px) { .campus { opacity: .24; } }
@media (max-width: 680px) {
  .campus { width: min(49%, 203px); top: 10px; bottom: auto; right: -3%; opacity: .22; }
}
</style>
