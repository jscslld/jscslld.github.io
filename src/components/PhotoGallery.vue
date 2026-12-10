<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Pause, Play, X } from '@lucide/vue'

const props = defineProps({
  groups: { type: Array, required: true },
  album: { type: Boolean, default: false },
})

const dialog = ref(null)
const activeIndex = ref(-1)
const photos = computed(() => props.groups.flatMap(group => group.photos))
const activePhoto = computed(() => photos.value[activeIndex.value])
const gallery = ref(null)
const galleryWidth = ref(0)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const hoverPointer = matchMedia('(hover: hover)')
const autoScroll = ref(!reducedMotion.matches)
const photoRatio = photo => photo.width && photo.height ? photo.width / photo.height : 1.5
const rowGap = 12
const targetHeight = 205
const dateFormat = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
})
let resizeObserver
let visibilityObserver
let animationFrame
let strip
let previousFrame = 0
let scrollPosition = 0
let resumeAt = 0

function animateStrip(time) {
  animationFrame = requestAnimationFrame(animateStrip)
  const max = strip.scrollWidth - strip.clientWidth
  const hovered = hoverPointer.matches && strip.matches(':hover')
  if (!autoScroll.value || reducedMotion.matches || dialog.value.open || hovered
    || strip.matches(':has(:focus-visible)') || time < resumeAt || document.hidden || max < 1) {
    previousFrame = 0
    scrollPosition = strip.scrollLeft
    return
  }
  if (previousFrame) scrollPosition += Math.min(time - previousFrame, 40) * 0.035
  previousFrame = time
  if (scrollPosition >= max) scrollPosition = 0
  strip.scrollLeft = Math.floor(scrollPosition)
}

function pauseStripForInteraction() {
  resumeAt = performance.now() + 3500
}

function scrollStrip(direction) {
  const max = strip.scrollWidth - strip.clientWidth
  if (max < 1) return
  pauseStripForInteraction()
  const offset = strip.scrollLeft
  const first = strip.firstElementChild.offsetLeft
  const positions = [...strip.children].map(photo => Math.min(max, photo.offsetLeft - first))
  const next = direction > 0
    ? positions.find(left => left > offset + 2)
    : positions.findLast(left => left < offset - 2)
  strip.scrollTo({ left: next ?? (direction > 0 ? 0 : max), behavior: next === undefined || reducedMotion.matches ? 'instant' : 'smooth' })
}

function makeRows(photos, width) {
  if (width < 500) return photos.map(photo => ({ photos: [photo] }))

  const rows = []
  let row = []
  let rowWidth = 0
  for (const photo of photos) {
    const photoWidth = photoRatio(photo) * targetHeight
    const nextWidth = rowWidth + (row.length ? rowGap : 0) + photoWidth
    if (row.length && Math.abs(width - rowWidth) < Math.abs(width - nextWidth)) {
      rows.push({ photos: row })
      row = []
      rowWidth = 0
    }
    rowWidth += (row.length ? rowGap : 0) + photoWidth
    row.push(photo)
  }
  if (row.length) {
    const previousCount = rows.at(-1)?.photos.length ?? 2
    const isSparse = photos.length > 1 && row.length < previousCount && rowWidth < width * 0.8
    rows.push({ photos: row, maxWidth: isSparse ? rowWidth : undefined })
  }
  return rows
}

const groupsWithRows = computed(() => props.groups.map(group => ({
  ...group,
  rows: props.album ? makeRows(group.photos, galleryWidth.value) : [{ photos: group.photos }],
})))

onMounted(() => {
  if (!props.album) {
    strip = gallery.value.querySelector('.photo-strip')
    visibilityObserver = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(animationFrame)
      previousFrame = 0
      scrollPosition = strip.scrollLeft
      if (entry.isIntersecting) animationFrame = requestAnimationFrame(animateStrip)
    })
    if (strip) visibilityObserver.observe(strip)
    return
  }
  const updateWidth = () => { galleryWidth.value = gallery.value.firstElementChild?.clientWidth ?? 0 }
  updateWidth()
  resizeObserver = new ResizeObserver(updateWidth)
  resizeObserver.observe(gallery.value)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  cancelAnimationFrame(animationFrame)
})
function openPhoto(photo) {
  activeIndex.value = photos.value.indexOf(photo)
  dialog.value.showModal()
}

function movePhoto(offset) {
  const index = activeIndex.value + offset
  if (index >= 0 && index < photos.value.length) activeIndex.value = index
}
</script>

<template>
  <div ref="gallery" :class="{ 'photo-timeline': album }">
    <div v-for="group in groupsWithRows" :key="group.id" :id="album ? group.id : null" class="photo-group">
      <div v-if="group.title || group.date" class="photo-group-heading">
        <time v-if="group.date" :datetime="group.date">{{ dateFormat.format(new Date(group.date)) }}</time>
        <h2 v-if="group.title">{{ group.title }}</h2>
      </div>
      <div class="photo-rows" :style="album ? { '--photo-row-gap': rowGap + 'px' } : null">
        <div v-for="row in group.rows" :key="row.photos[0]?.full" class="photo-grid"
          :class="album ? 'photo-justified' : ['photo-strip', { 'photo-strip-autoplay': autoScroll }]"
          :style="row.maxWidth ? { maxWidth: row.maxWidth + 'px' } : null"
          @pointerdown="!album && pauseStripForInteraction()">
          <button v-for="photo in row.photos" :key="photo.full" type="button" :aria-label="'Enlarge ' + photo.alt"
            :style="album ? { flexGrow: photoRatio(photo) } : null" @click="openPhoto(photo)">
            <img :src="photo.thumb" alt="" :width="photo.width" :height="photo.height" loading="lazy" />
          </button>
        </div>
      </div>
    </div>
    <div v-if="!album && photos.length > 1" class="photo-strip-controls" role="group" aria-label="Photo preview controls">
      <button class="icon-button" type="button" aria-label="Scroll photos left" @click="scrollStrip(-1)"><ChevronLeft :size="18" /></button>
      <button v-if="!reducedMotion.matches" class="icon-button" type="button" :aria-label="autoScroll ? 'Pause automatic scrolling' : 'Play automatic scrolling'" @click="autoScroll = !autoScroll">
        <Pause v-if="autoScroll" :size="16" /><Play v-else :size="16" />
      </button>
      <button class="icon-button" type="button" aria-label="Scroll photos right" @click="scrollStrip(1)"><ChevronRight :size="18" /></button>
    </div>
  </div>
  <dialog ref="dialog" class="photo-dialog" aria-label="Enlarged photo" @click.self="dialog.close()" @close="activeIndex = -1"
    @keydown.left.prevent="movePhoto(-1)" @keydown.right.prevent="movePhoto(1)">
    <button class="icon-button dialog-close" type="button" aria-label="Close photo" autofocus @click="dialog.close()"><X :size="22" /></button>
    <img v-if="activePhoto" :src="activePhoto.full" :alt="activePhoto.alt" />
    <div v-if="activePhoto && photos.length > 1" class="photo-navigation">
      <button class="icon-button" type="button" aria-label="Previous photo" :disabled="activeIndex === 0" @click="movePhoto(-1)"><ChevronLeft :size="19" /></button>
      <span role="status">{{ activeIndex + 1 }} / {{ photos.length }}</span>
      <button class="icon-button" type="button" aria-label="Next photo" :disabled="activeIndex === photos.length - 1" @click="movePhoto(1)"><ChevronRight :size="19" /></button>
    </div>
  </dialog>
</template>
