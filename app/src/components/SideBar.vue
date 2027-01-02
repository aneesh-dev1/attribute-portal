<script setup lang="ts">
import logo from '../brand/transunion-logo.svg'
import mark from '../brand/transunion-mark.svg'
import { go, view } from '../state'
import Icon from './Icon'

/* Import is a dialog over Browse, opened from the top bar, so it has no item here. */
/* A strip of icons that opens over the page while the pointer, or keyboard focus, is on it. The page never moves. */
const groups = [
  { name: 'Attributes', items: [['', 'Browse', 'table-2']] },
  { name: 'Testing', items: [['runs', 'Test runs', 'list-checks'], ['report', 'QA report', 'chart-column']] }
] as const
</script>
<template>
  <nav class="side" aria-label="Main">
    <div class="side-in">
      <a class="brand" href="?" aria-label="TransUnion Attribute Portal, browse attributes" @click.exact.prevent="go('')">
        <img class="mark" :src="mark" alt="" width="30" height="30"><span class="word"><img :src="logo" alt="" width="166" height="44"><span>Attribute Portal</span></span></a>
      <div v-for="g in groups" :key="g.name" class="side-group" role="group" :aria-label="g.name">
        <a v-for="[id, label, icon] in g.items" :key="id" class="side-link" :href="id ? `?screen=${id}` : '?'" :aria-current="(view.screen === 'import' ? '' : view.screen) === id ? 'page' : undefined" @click.exact.prevent="go(id)"><Icon :name="icon" /><span class="word">{{ label }}</span></a></div>
    </div>
  </nav>
</template>
