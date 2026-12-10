<script setup>
import { computed, ref } from 'vue'
import { ArrowLeft, Copy } from '@lucide/vue'
import AuthorList from './AuthorList.vue'
import LinkList from './LinkList.vue'

const props = defineProps({ paper: { type: Object, required: true } })
const copyStatus = ref('')
const citation = computed(() => {
  const { id, title, authors, links } = props.paper
  const url = links.find(link => link.label === 'Paper').url
  const eprint = url.split('/').at(-1)
  return [
    `@misc{${id},`,
    `  title = {{${title}}},`,
    `  author = {${authors.join(' and ')}},`,
    `  year = {20${eprint.slice(0, 2)}},`,
    `  eprint = {${eprint}},`,
    '  archivePrefix = {arXiv},',
    `  url = {${url}}`,
    '}',
  ].join('\n')
})

async function copyCitation() {
  try {
    await navigator.clipboard.writeText(citation.value)
    copyStatus.value = 'Copied'
  } catch {
    copyStatus.value = 'Select the citation below to copy it.'
  }
}
</script>

<template>
  <main id="main" class="wrap detail">
    <a class="text-link" href="/#publications"><ArrowLeft :size="16" /> All publications</a>
    <p class="eyebrow detail-venue">{{ paper.venue }}</p>
    <h1>{{ paper.title }}</h1>
    <AuthorList :authors="paper.authors" :equal-contributors="paper.equalContributors" :corresponding-authors="paper.correspondingAuthors" />
    <LinkList :links="paper.links" />
    <figure class="detail-figure">
      <img :src="'/' + paper.image" :alt="paper.imageAlt" />
    </figure>
    <h2>Abstract</h2>
    <p>{{ paper.abstract }}</p>
    <div class="detail-citation">
      <h2>Citation</h2>
      <button class="button" type="button" @click="copyCitation"><Copy :size="15" /> Copy BibTeX</button>
    </div>
    <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
    <pre tabindex="0"><code>{{ citation }}</code></pre>
  </main>
</template>
