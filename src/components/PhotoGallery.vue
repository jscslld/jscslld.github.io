<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from '@lucide/vue'

const props = defineProps({
  groups: { type: Array, required: true },
  album: { type: Boolean, default: false },
  focusView: { type: Boolean, default: false },
})

const focusedId = defineModel('focusedId', { type: String })
const focusedEvent = computed(() => props.groups.find(group => group.id === focusedId.value) ?? props.groups[0])
const featured = ref(0)
const eventRail = ref(null)
const printButton = ref(null)
const printPhoto = computed(() => focusedEvent.value?.photos[featured.value])
async function liftFrame(event, group, index) {
  // Capture before the rail scrolls to center the new event.
  const source = event.currentTarget.querySelector('img').getBoundingClientRect()
  const photo = group.photos[index]
  if (focusedEvent.value === group) featured.value = index
  else focusedId.value = group.id
  if (reducedMotion.matches) return

  await nextTick()
  const target = printButton.value
  if (!target || printPhoto.value !== photo) return
  target.style.animation = 'none'
  target.getAnimations().forEach(animation => animation.cancel())
  const frame = target.getBoundingClientRect()
  if (!frame.width || !frame.height) return
  const dx = source.left + source.width / 2 - frame.left - frame.width / 2
  const dy = source.top + source.height / 2 - frame.top - frame.height / 2
  // Film cells use object-fit: contain. Scale the photograph, excluding the side margins.
  const scale = Math.min(source.width / frame.width, source.height / frame.height)
  target.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, filter: 'saturate(.65) contrast(.88)' },
    { transform: 'translate(0, 0) scale(1)', filter: 'none' },
  ], { duration: 620, easing: 'cubic-bezier(.22,.72,.22,1)' })
}
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
function centerEvent() {
  const rail = eventRail.value
  const selected = rail?.querySelector('[aria-current]')
  if (selected) rail.scrollTo({
    left: selected.offsetLeft + selected.parentElement.offsetLeft - (rail.clientWidth - selected.offsetWidth) / 2,
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  })
}
watch([focusedEvent, () => props.focusView], centerEvent, { flush: 'post' })
watch(focusedEvent, () => { featured.value = 0 }, { flush: 'sync' })
function stepEvent(direction) {
  const count = props.groups.length
  const index = props.groups.indexOf(focusedEvent.value)
  focusedId.value = props.groups[(index + direction + count) % count].id
}

function browseAlbum(event) {
  if (!props.focusView || dialog.value.open || event.target.tagName === 'SELECT' ||
    event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  stepEvent(event.key === 'ArrowLeft' ? -1 : 1)
}

const dialog = ref(null)
const activeIndex = ref(-1)
const playing = ref(false)
const photos = computed(() => props.groups.flatMap(group => group.photos))
const activePhoto = computed(() => photos.value[activeIndex.value])
const activeEvent = computed(() => props.album
  ? props.groups.find(group => group.photos.includes(activePhoto.value))
  : activePhoto.value)
const playbackPhoto = ref(null)
const hoveredPhoto = ref(null)
const selectedPhoto = ref(null)
const caption = computed(() => hoveredPhoto.value ?? selectedPhoto.value ?? playbackPhoto.value ?? photos.value[0])
const thumbnails = ref(null)
let touchStart

watch([playing, activeIndex], ([running, index], _, onCleanup) => {
  if (!running || index < 0) return
  const timer = setTimeout(() => {
    if (dialog.value.open) activeIndex.value = (index + 1) % photos.value.length
  }, 4500)
  onCleanup(() => clearTimeout(timer))
})

function pauseWhenHidden() {
  if (document.hidden) playing.value = false
}

async function closeViewer() {
  playing.value = false
  if (props.focusView && activeEvent.value) {
    const index = activeEvent.value.photos.indexOf(activePhoto.value)
    focusedId.value = activeEvent.value.id
    await nextTick()
    featured.value = index
  }
  activeIndex.value = -1
}

watch([activeIndex, playing], () => {
  thumbnails.value?.children[activeIndex.value]?.scrollIntoView({ block: 'nearest', inline: 'center' })
}, { flush: 'post' })

function updateCaption() {
  if (!strip) return
  const max = strip.scrollWidth - strip.clientWidth
  const center = strip.scrollLeft + strip.clientWidth / 2
  const items = [...strip.children]
  const distance = item => Math.abs(item.offsetLeft + item.offsetWidth / 2 - center)
  const nearest = items.reduce((best, item) => distance(item) < distance(best) ? item : best)
  const edge = Math.min(64, max / 4)
  if (strip.scrollLeft <= edge) playbackPhoto.value = photos.value[0]
  else if (strip.scrollLeft >= max - edge) playbackPhoto.value = photos.value.at(-1)
  else playbackPhoto.value = photos.value[items.indexOf(nearest)]
}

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
let scrollDirection = 1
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
  if (previousFrame) {
    scrollPosition += Math.min(time - previousFrame, 40) * 0.035 * scrollDirection
    selectedPhoto.value = null
  }
  previousFrame = time
  if (scrollPosition >= max || scrollPosition < 0) {
    scrollDirection = scrollPosition >= max ? -1 : 1
    scrollPosition = Math.max(0, Math.min(max, scrollPosition))
    resumeAt = time + 1200
  }
  strip.scrollLeft = Math.floor(scrollPosition)
}

function pauseStripForInteraction() {
  selectedPhoto.value = null
  resumeAt = performance.now() + 3500
}

function scrollStrip(direction) {
  const current = photos.value.findIndex(photo => photo.full === caption.value.full)
  const count = photos.value.length
  const next = (current + direction + count) % count
  const item = strip.children[next]
  pauseStripForInteraction()
  selectedPhoto.value = photos.value[next]
  strip.scrollTo({
    left: item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2,
    behavior: reducedMotion.matches || Math.abs(next - current) > 1 ? 'instant' : 'smooth',
  })
}

// Balance whole rows together so the final photo never gets stranded by a greedy break.
function makeRows(items, width) {
  if (items.length <= 2) return [items]
  const height = width < 500 ? 130 : targetHeight
  const costs = Array(items.length + 1).fill(Infinity)
  const breaks = []
  costs[items.length] = 0
  for (let start = items.length - 1; start >= 0; start--) {
    let ratio = 0
    for (let end = start; end < items.length; end++) {
      ratio += photoRatio(items[end])
      const rowHeight = (width - (end - start) * rowGap) / ratio
      if (rowHeight < height * .5 && end > start) break
      const cost = (rowHeight - height) ** 2 + costs[end + 1]
      if (cost < costs[start]) {
        costs[start] = cost
        breaks[start] = end + 1
      }
    }
  }
  const rows = []
  for (let i = 0; i < items.length; i = breaks[i]) {
    rows.push(items.slice(i, breaks[i]))
  }
  return rows
}

const groupsWithRows = computed(() => props.groups.map(group => ({
  ...group,
  rows: props.album ? makeRows(group.photos, galleryWidth.value) : [group.photos],
})))

onMounted(() => {
  if (!props.album) {
    strip = gallery.value.querySelector('.photo-strip')
    if (!strip) return
    resizeObserver = new ResizeObserver(updateCaption)
    resizeObserver.observe(strip)
    visibilityObserver = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(animationFrame)
      previousFrame = 0
      scrollPosition = strip.scrollLeft
      if (entry.isIntersecting) animationFrame = requestAnimationFrame(animateStrip)
    })
    visibilityObserver.observe(strip)
    return
  }
  document.addEventListener('visibilitychange', pauseWhenHidden)
  window.addEventListener('keydown', browseAlbum)
  centerEvent()
  const updateWidth = () => { galleryWidth.value = gallery.value.clientWidth }
  updateWidth()
  resizeObserver = new ResizeObserver(updateWidth)
  resizeObserver.observe(gallery.value)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', pauseWhenHidden)
  window.removeEventListener('keydown', browseAlbum)
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  cancelAnimationFrame(animationFrame)
})
function openPhoto(photo, slideshow = false) {
  playing.value = slideshow
  activeIndex.value = photos.value.indexOf(photo)
  dialog.value.showModal()
}

function movePhoto(offset) {
  playing.value = false
  const index = activeIndex.value + offset
  if (index >= 0 && index < photos.value.length) activeIndex.value = index
}

function endSwipe(event) {
  if (!touchStart) return
  const end = event.changedTouches[0]
  const dx = end.clientX - touchStart.clientX
  const dy = end.clientY - touchStart.clientY
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) {
    const direction = dx < 0 ? 1 : -1
    if (dialog.value.open) movePhoto(direction)
    else stepEvent(direction)
  }
  touchStart = null
}
</script>

<template>
  <section v-if="focusView && focusedEvent" class="event-focus" aria-label="Selected event">
    <div class="event-details">
      <div :key="focusedEvent.id" class="photo-group-heading" aria-live="polite">
        <time :datetime="focusedEvent.date" :aria-label="dateFormat.format(new Date(focusedEvent.date))">
          <span>{{ focusedEvent.date.slice(-2) }}</span>
          {{ monthFormat.format(new Date(focusedEvent.date)) }}
        </time>
        <h2 :class="{ 'long-event-title': focusedEvent.title.length > 32 }">{{ focusedEvent.title }}</h2>
      </div>
      <div v-if="focusedEvent.photos.length > 1" class="event-frames">
        <button v-for="(photo, i) in focusedEvent.photos" :key="photo.full" :aria-label="photo.alt"
          :aria-pressed="featured === i" @click="liftFrame($event, focusedEvent, i)"><img :src="photo.thumb" alt="" /></button>
      </div>
      <div v-if="photos.length > 1" class="event-controls">
        <button class="icon-button play-show" aria-label="Start slideshow" title="Slideshow" @click="openPhoto(printPhoto, true)"><Play :size="16" fill="currentColor" /></button>
        <button v-if="groups.length > 1" class="icon-button" aria-label="Previous event" @click="stepEvent(-1)"><ArrowLeft :size="19" /></button>
        <span v-if="groups.length > 1"><b>{{ String(groups.indexOf(focusedEvent) + 1).padStart(2, '0') }}</b> / {{ String(groups.length).padStart(2, '0') }}</span>
        <button v-if="groups.length > 1" class="icon-button" aria-label="Next event" @click="stepEvent(1)"><ArrowRight :size="19" /></button>
      </div>
    </div>
    <div :key="printPhoto.full" class="print-stage" @touchstart.passive="touchStart = $event.touches.length === 1 ? $event.touches[0] : null" @touchend.passive="endSwipe">
      <button ref="printButton" class="event-print" :aria-label="'Enlarge ' + printPhoto.alt"
        :style="{ backgroundImage: 'url(' + printPhoto.thumb + ')', '--ratio': photoRatio(printPhoto) }"
        @click="openPhoto(printPhoto)">
        <img class="print-image" :src="printPhoto.full" :width="printPhoto.width" :height="printPhoto.height" alt="" />
      </button>
    </div>
  </section>
  <nav v-if="focusView && groups.length > 1" ref="eventRail" class="event-rail" aria-label="Event timeline">
    <div class="film-roll">
      <button v-for="group in groups" :key="group.id" :aria-label="group.title" :title="group.title"
        :aria-current="group === focusedEvent ? 'date' : undefined" @click="liftFrame($event, group, group === focusedEvent ? featured : 0)">
        <span class="film-frame">
          <img :src="group === focusedEvent ? printPhoto.thumb : group.photos[0].thumb" alt="" />
          <svg v-if="group === focusedEvent" viewBox="0 0 120 80" preserveAspectRatio="none" aria-hidden="true">
            <path pathLength="1" d="M103 3 Q72 -1 11 6 Q4 7 5 13 L3 70 Q3 77 12 77 L111 74 Q117 74 116 68 L115 9 Q115 3 108 4 L74 6" />
          </svg>
        </span>
        <time :datetime="group.date">{{ monthFormat.format(new Date(group.date)) }}</time>
      </button>
    </div>
  </nav>
  <div v-show="!focusView" ref="gallery" :class="album ? 'photo-timeline' : 'photo-preview'">
    <div v-for="group in groupsWithRows" :key="group.id" :id="album ? group.id : null"
      class="photo-group" :class="{ 'single-photo': album && group.photos.length === 1 }">
      <div v-if="album" class="photo-group-heading">
        <time :datetime="group.date">{{ dateFormat.format(new Date(group.date)) }}</time>
        <h2>{{ group.title }}</h2>
      </div>
      <div class="photo-rows" :style="album ? { '--photo-row-gap': rowGap + 'px' } : null">
        <div v-for="row in group.rows" :key="row[0]?.full" class="photo-grid"
          :class="album ? 'photo-justified' : ['photo-strip', { 'photo-strip-autoplay': autoScroll }]"
          @scroll.passive="updateCaption" @pointerdown="!album && pauseStripForInteraction()"
          @wheel.passive="!album && $event.deltaX && pauseStripForInteraction()">
          <button v-for="photo in row" :key="photo.full" type="button" :aria-label="'Enlarge ' + photo.alt"
            :aria-current="!album && caption.full === photo.full ? 'true' : undefined"
            @pointerenter="!album && hoverPointer.matches && (hoveredPhoto = photo)" @pointerleave="hoveredPhoto = null"
            @focus="!album && (hoveredPhoto = photo)" @blur="hoveredPhoto = null"
            :style="album ? { flexGrow: photoRatio(photo) } : null" @click="openPhoto(photo)">
            <span class="photo-frame">
              <img :src="photo.thumb" alt="" :width="photo.width" :height="photo.height" loading="lazy" />
              <ArrowUpRight :size="18" aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
    </div>
    <div v-if="!album && photos.length > 1" class="photo-strip-controls" role="group" aria-label="Photo preview controls">
      <div :key="caption.full" class="strip-caption">
        <time :datetime="caption.date">{{ dateFormat.format(new Date(caption.date)) }}</time>
        <span>{{ caption.title }}</span>
      </div>
      <button class="icon-button" type="button" aria-label="Scroll photos left" @click="scrollStrip(-1)"><ChevronLeft :size="18" /></button>
      <button v-if="!reducedMotion.matches" class="icon-button" type="button" :aria-label="autoScroll ? 'Pause automatic scrolling' : 'Play automatic scrolling'" @click="autoScroll = !autoScroll">
        <Pause v-if="autoScroll" :size="16" /><Play v-else :size="16" />
      </button>
      <button class="icon-button" type="button" aria-label="Scroll photos right" @click="scrollStrip(1)"><ChevronRight :size="18" /></button>
    </div>
  </div>
  <dialog ref="dialog" class="photo-dialog" aria-label="Enlarged photo" @click.self="dialog.close()" :class="{ projecting: playing }" @close="closeViewer"
    @keydown.space.prevent="album && photos.length > 1 && (playing = !playing)"
    @keydown.left.prevent="movePhoto(-1)" @keydown.right.prevent="movePhoto(1)">
    <button class="icon-button dialog-close" type="button" aria-label="Close photo" autofocus @click="dialog.close()"><X :size="22" /></button>
    <template v-if="activePhoto">
      <button v-if="album && photos.length > 1" class="icon-button viewer-play" type="button"
        :aria-label="playing ? 'Pause slideshow' : 'Play slideshow'" @click="playing = !playing">
        <Pause v-if="playing" :size="18" /><Play v-else :size="18" />
      </button>
      <div class="viewer-title" role="status">
        <strong>{{ activeEvent.title }}</strong>
        <span>{{ dateFormat.format(new Date(activeEvent.date)) }} · {{ activeIndex + 1 }} / {{ photos.length }}</span>
      </div>
      <div class="photo-navigation" @click.self="dialog.close()"
        @touchstart.passive="touchStart = $event.touches.length === 1 ? $event.touches[0] : null" @touchend.passive="endSwipe">
        <button class="icon-button" type="button" aria-label="Previous photo" :disabled="activeIndex === 0" @click="movePhoto(-1)"><ChevronLeft :size="24" /></button>
        <Transition name="dissolve">
          <img :key="activePhoto.full" :src="activePhoto.full" :alt="activePhoto.alt" />
        </Transition>
        <button class="icon-button" type="button" aria-label="Next photo" :disabled="activeIndex === photos.length - 1" @click="movePhoto(1)"><ChevronRight :size="24" /></button>
      </div>
      <div v-show="!playing" ref="thumbnails" class="viewer-strip">
        <button v-for="(photo, i) in photos" :key="photo.full" :aria-label="photo.alt" :aria-current="i === activeIndex ? 'true' : undefined"
          type="button" @click="activeIndex = i"><img :src="photo.thumb" alt="" /></button>
      </div>
    </template>
  </dialog>
</template>
