<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ArrowLeft, ArrowRight, ArrowUp, ChevronDown, CodeXml, GalleryHorizontal, GraduationCap, LayoutGrid, ListFilter, Mail, Medal, Menu, Moon, Sun, X } from '@lucide/vue'
import AuthorList from './components/AuthorList.vue'
import LinkList from './components/LinkList.vue'
import PhotoGallery from './components/PhotoGallery.vue'
import CampusBuilding from './components/CampusBuilding.vue'
import PublicationDetail from './components/PublicationDetail.vue'
import previewThumbnails from './content/photo-preview.json'
import photoGroups from './content/photos.generated.json'
import { awards, education, news, profile } from './content/profile.js'
import { projects, publications, researchTopics } from './content/research.js'

const navigation = [
  { id: 'about', label: 'About' },
  { id: 'news', label: 'News' },
  { id: 'publications', label: 'Publications' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'awards', label: 'Honors' },
]

const pagePath = location.pathname.replace(/\/$/, '')
const paper = publications.find(item => item.abstract && pagePath === `/publication/${item.id}`)
const isPhotoPage = pagePath === '/photos'
const sectionPrefix = paper || isPhotoPage ? '/' : ''
if (paper) document.title = `${paper.title} · ${profile.name}`
if (isPhotoPage) document.title = `Photos · ${profile.name}`
onMounted(() => {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
})

const menuOpen = ref(false)
const menuButton = ref(null)
const allNews = ref(false)
const recentNews = news.slice(0, 3)
const visibleNews = computed(() => allNews.value ? news : recentNews)
const photosByThumbnail = new Map(photoGroups.flatMap(group => group.photos.map(photo =>
  [photo.thumb, { ...photo, title: group.title, date: group.date }])))
const photoPreview = [{ id: 'preview', photos: previewThumbnails.map(thumb => photosByThumbnail.get(thumb)).filter(Boolean) }]
const galleryYears = ['All', ...new Set(photoGroups.map(group => group.date.slice(0, 4)))]
const galleryYear = ref('All')
const focusView = ref(isPhotoPage)
const focusedId = ref(location.hash.slice(1))
async function toggleView() {
  if (!focusView.value) {
    const current = visibleGroups.value.find(group =>
      document.getElementById(group.id)?.getBoundingClientRect().bottom > 150)
    focusedId.value = current?.id
  }
  focusView.value = !focusView.value
  await nextTick()
  if (focusView.value) window.scrollTo({ top: 0, behavior: 'instant' })
  else document.getElementById(focusedId.value)?.scrollIntoView({ behavior: 'instant' })
}
function filterYear(year) {
  galleryYear.value = year
  focusedId.value = visibleGroups.value[0]?.id
  history.replaceState(null, '', location.pathname + location.search)
  window.scrollTo({ top: 0, behavior: 'instant' })
}
const visibleGroups = computed(() => galleryYear.value === 'All'
  ? photoGroups
  : photoGroups.filter(group => group.date.startsWith(galleryYear.value)))
function jumpToGroup(event) {
  const id = event.target.value
  event.target.value = ''
  if (focusView.value) {
    focusedId.value = id
    return
  }
  if (location.hash === '#' + id) document.getElementById(id)?.scrollIntoView()
  else location.hash = id
}
const selectedTopic = ref('all')
const sortedPublications = [...publications].sort((a, b) => b.date.localeCompare(a.date))
const publicationTopics = researchTopics.filter(topic => publications.some(paper => paper.topics.includes(topic.id)))
const visiblePublications = computed(() => selectedTopic.value === 'all'
  ? sortedPublications
  : sortedPublications.filter(paper => paper.topics.includes(selectedTopic.value)))
const awardsByYear = new Map()
for (const award of awards) {
  if (!awardsByYear.has(award.year)) awardsByYear.set(award.year, [])
  awardsByYear.get(award.year).push(award)
}
const awardYears = [...awardsByYear.keys()].sort((a, b) => Number(b) - Number(a))
const awardIcons = {
  academic: GraduationCap,
  competition: Medal,
  openSource: CodeXml,
}

const themeKey = 'homepage-theme'
const dark = ref(localStorage.getItem(themeKey) === 'dark')
document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'

function toggleTheme() {
  dark.value = !dark.value
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  localStorage.setItem(themeKey, dark.value ? 'dark' : 'light')
}

function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  menuButton.value.focus()
}

async function goToSection(event) {
  menuOpen.value = false
  if (sectionPrefix) return
  const target = document.getElementById(event.currentTarget.hash.slice(1))
  await nextTick()
  target?.focus({ preventScroll: true })
}

</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header" :class="{ 'gallery-header': isPhotoPage }" @keydown.esc="closeMenu">
    <div class="wrap header-inner">
      <a v-if="isPhotoPage" class="brand gallery-brand" href="/#photos" :aria-label="profile.name + ' homepage'">
        <ArrowLeft :size="16" /> {{ profile.name }}
      </a>
      <a v-else class="brand" href="/">{{ profile.name }}</a>
      <nav v-if="!isPhotoPage" id="site-nav" class="site-nav" :class="{ open: menuOpen }" aria-label="Main navigation">
        <a v-for="item in navigation" :key="item.id" :href="sectionPrefix + '#' + item.id" @click="goToSection">{{ item.label }}</a>
      </nav>
      <div class="header-actions">
        <button class="icon-button" type="button" :aria-label="dark ? 'Switch to light appearance' : 'Switch to dark appearance'" @click="toggleTheme">
          <Sun v-if="dark" :size="18" /><Moon v-else :size="18" />
        </button>
        <button v-if="!isPhotoPage" ref="menuButton" class="icon-button menu-button" type="button" aria-label="Navigation menu" aria-controls="site-nav" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
          <X v-if="menuOpen" :size="21" /><Menu v-else :size="21" />
        </button>
      </div>
    </div>
  </header>

  <PublicationDetail v-if="paper" :paper="paper" />
  <main v-else-if="isPhotoPage" id="main" class="wrap gallery-page" :class="{ 'album-open': focusView }">
    <h1 class="visually-hidden">Photos</h1>
    <div class="gallery-controls">
      <div class="gallery-filters" role="group" aria-label="Filter photos by year">
        <button v-for="year in galleryYears" :key="year" type="button" :aria-pressed="year === galleryYear"
          aria-controls="gallery-results" @click="filterYear(year)">{{ year === 'All' ? 'All years' : year }}</button>
      </div>
      <div class="album-tools">
        <label class="event-jump">
          <ListFilter :size="16" aria-hidden="true" />
          <span>Events</span>
          <ChevronDown :size="14" aria-hidden="true" />
          <select aria-label="Jump to event" @change="jumpToGroup">
            <option value="" disabled selected>Jump to event</option>
            <option v-for="group in visibleGroups" :key="group.id" :value="group.id">{{ group.title }}</option>
          </select>
        </label>
        <button class="icon-button" :aria-label="focusView ? 'View photo grid' : 'View one event at a time'"
          :title="focusView ? 'Photo grid' : 'One event at a time'" @click="toggleView">
          <LayoutGrid v-if="focusView" :size="18" /><GalleryHorizontal v-else :size="19" />
        </button>
      </div>
    </div>
    <div id="gallery-results" class="gallery-panel">
      <PhotoGallery v-model:focused-id="focusedId" :groups="visibleGroups" :focus-view="focusView" album />
    </div>
  </main>
  <main v-else id="main">
    <section id="about" class="hero" tabindex="-1" aria-labelledby="name">
      <div class="wrap hero-inner">
        <CampusBuilding />
        <div class="profile-media">
          <img class="profile-portrait" :src="'/' + profile.portrait" :alt="'Portrait of ' + profile.name" width="768" height="768" fetchpriority="high" />
          <div class="profile-links">
            <a :href="'mailto:' + profile.email" aria-label="Email" title="Email"><Mail :size="21" aria-hidden="true" /></a>
            <a :href="profile.github" aria-label="GitHub" title="GitHub">
              <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
                <path fill="currentColor" fill-rule="evenodd" d="M12.026 2c-5.509 0-9.974 4.465-9.974 9.974 0 4.406 2.857 8.145 6.821 9.465.499.09.679-.217.679-.481 0-.237-.008-.865-.011-1.696-2.775.602-3.361-1.338-3.361-1.338-.452-1.152-1.107-1.459-1.107-1.459-.905-.619.069-.605.069-.605 1.002.07 1.527 1.028 1.527 1.028.89 1.524 2.336 1.084 2.902.829.091-.645.351-1.085.635-1.334-2.214-.251-4.542-1.107-4.542-4.93 0-1.087.389-1.979 1.024-2.675-.101-.253-.446-1.268.099-2.64 0 0 .837-.269 2.742 1.021a9.582 9.582 0 0 1 2.496-.336 9.554 9.554 0 0 1 2.496.336c1.906-1.291 2.742-1.021 2.742-1.021.545 1.372.203 2.387.099 2.64.64.696 1.024 1.587 1.024 2.675 0 3.833-2.33 4.675-4.552 4.922.355.308.675.916.675 1.846 0 1.334-.012 2.41-.012 2.737 0 .267.178.577.687.479C19.146 20.115 22 16.379 22 11.974 22 6.465 17.535 2 12.026 2z" />
              </svg>
            </a>
          </div>
        </div>
        <div class="hero-copy">
          <div class="identity">
            <h1 id="name">{{ profile.name }}</h1>
            <p class="role">{{ profile.role }} · <a :href="profile.universityUrl">{{ profile.university }}</a></p>
          </div>
          <div class="bio">
            <p>I’m pursuing a Ph.D. in {{ profile.program }} under the supervision of Prof. <a :href="profile.advisorUrl">{{ profile.advisor }}</a>.</p>
            <p>{{ profile.research }}</p>
          </div>
        </div>
      </div>
    </section>

    <div class="wrap body-wrap">
      <section id="news" class="section" tabindex="-1" aria-labelledby="news-heading">
        <div class="section-heading">
          <h2 id="news-heading">Recent News</h2>
          <button v-if="news.length > recentNews.length" type="button" class="text-link" aria-controls="news-list" :aria-expanded="allNews" @click="allNews = !allNews">
            {{ allNews ? 'Show fewer' : 'All updates' }} <ChevronDown :size="16" :class="{ flipped: allNews }" />
          </button>
        </div>
        <ul id="news-list" class="news-list">
          <li v-for="item in visibleNews" :key="item.date + item.title">
            <time :datetime="item.date">{{ item.date.slice(0, 7).replace('-', '.') }}</time>
            <p><a :href="item.url">{{ item.title }}</a>{{ item.detail }}</p>
          </li>
        </ul>
      </section>

      <section id="publications" class="section" tabindex="-1" aria-labelledby="publications-heading">
        <div class="section-heading">
          <h2 id="publications-heading">Selected Publications</h2>
          <div class="topic-picker">
            <select v-model="selectedTopic" aria-label="Filter publications by research topic" aria-controls="publication-results">
              <option value="all">All topics</option>
              <option v-for="topic in publicationTopics" :key="topic.id" :value="topic.id">{{ topic.label }}</option>
            </select>
            <ChevronDown :size="15" aria-hidden="true" />
          </div>
        </div>
        <p class="publication-legend"><span><sup>#</sup> Equal contribution.</span> <span><sup>*</sup> Corresponding author.</span></p>
        <div id="publication-results">
          <article v-for="item in visiblePublications" :key="item.id" class="publication" :class="{ 'no-figure': !item.image }">
            <div class="publication-copy">
              <span class="venue">{{ item.venue }}</span>
              <h3><a :href="item.abstract ? '/publication/' + item.id + '/' : item.links[0].url">{{ item.title }}</a></h3>
              <AuthorList :authors="item.authors" :equal-contributors="item.equalContributors" :corresponding-authors="item.correspondingAuthors" />
              <p class="summary">{{ item.summary }}</p>
              <LinkList :links="item.links" />
            </div>
            <figure v-if="item.image" class="publication-figure"><img :src="'/' + item.image" :alt="item.imageAlt" loading="lazy" /></figure>
          </article>
        </div>
      </section>

      <section id="projects" class="section" tabindex="-1" aria-labelledby="projects-heading">
        <div class="section-heading"><h2 id="projects-heading">Projects</h2></div>
        <div class="project-grid">
          <article v-for="item in projects" :key="item.id" class="project">
            <img :src="'/' + item.image" :alt="item.imageAlt" loading="lazy" />
            <div class="project-copy">
              <p class="eyebrow">{{ item.category }}</p>
              <h3>{{ item.title }}</h3>
              <AuthorList :authors="item.authors" />
              <p class="summary">{{ item.summary }}</p>
              <LinkList :links="item.links" />
            </div>
          </article>
        </div>
      </section>

      <section id="education" class="section" tabindex="-1" aria-labelledby="education-heading">
        <div class="section-heading"><h2 id="education-heading">Education</h2></div>
        <ol class="history">
          <li v-for="item in education" :key="item.period">
            <span class="history-date">{{ item.period }}</span>
            <div class="education-entry">
              <img v-if="item.crest" class="school-crest" :src="'/assets/education/' + item.crest" alt="" width="44" height="44" loading="lazy" />
              <div>
                <h3>{{ item.school }}</h3>
                <p>{{ item.degree }}</p>
              </div>
            </div>
          </li>
        </ol>
      </section>

      <section id="awards" class="section" tabindex="-1" aria-labelledby="awards-heading">
        <div class="section-heading"><h2 id="awards-heading">Honors &amp; Awards</h2></div>
        <div v-for="year in awardYears" :key="year" class="award-year">
          <h3><time :datetime="year">{{ year }}</time></h3>
          <ul>
            <li v-for="item in awardsByYear.get(year)" :key="item.title">
              <component :is="awardIcons[item.category]" class="award-icon" :size="16" :stroke-width="1.6" aria-hidden="true" />
              <div class="award-copy">
                <h4>{{ item.title }}</h4>
                <p>{{ item.detail }}</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <section id="photos" class="section" aria-labelledby="photos-heading">
        <div class="section-heading">
          <h2 id="photos-heading">Photos</h2>
          <a class="text-link" href="/photos/">More <ArrowRight :size="16" /></a>
        </div>
        <PhotoGallery :groups="photoPreview" />
      </section>
    </div>
  </main>

  <footer class="site-footer" :class="{ 'gallery-footer': isPhotoPage }">
    <div class="wrap footer-inner">
      <p>© {{ new Date().getFullYear() }} {{ profile.name }}</p>
      <a class="text-link" :href="isPhotoPage ? '#main' : sectionPrefix + '#about'">Back to top <ArrowUp :size="15" /></a>
    </div>
  </footer>
</template>
