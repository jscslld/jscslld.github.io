<script setup>
import { profile } from '../content/profile.js'

defineProps({
  authors: { type: Array, required: true },
  equalContributors: { type: Array, default: () => [] },
  correspondingAuthors: { type: Array, default: () => [] },
})
</script>

<template>
  <p class="authors">
    <template v-for="(author, index) in authors" :key="author">
      <strong v-if="author === profile.name">{{ author }}</strong><span v-else>{{ author }}</span><sup v-if="equalContributors.includes(author)" title="Equal contribution">#</sup><sup v-if="correspondingAuthors.includes(author)" title="Corresponding author">*</sup>{{ index < authors.length - 1 ? ', ' : '' }}
    </template>
  </p>
</template>
