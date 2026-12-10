<script setup>
import { ArrowUpRight } from '@lucide/vue'

defineProps({ links: { type: Array, required: true } })
</script>

<template>
  <ul v-if="links.length" class="link-list">
    <li v-for="link in links" :key="link.label">
      <a :href="link.url">{{ link.label }} <ArrowUpRight :size="13" aria-hidden="true" /></a>
    </li>
  </ul>
</template>
