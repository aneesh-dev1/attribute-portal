<script setup lang="ts">
/* How a complex attribute gets its value: one line for each condition, read from the top, then the attributes it uses.
   It stays a list however many conditions or attributes there are, so it never needs more width. */
import type { Details } from '../sample'
import { open } from '../state'
import PartText from './PartText.vue'

defineProps<{ item: Details }>()
</script>
<template>
  <section><h3>How it is worked out</h3>
    <p v-if="item.rules.length > 1" class="muted">Read from the top. The first condition that is true gives the value.</p>
    <p v-if="!item.rules.length" class="muted">Shown exactly as written in the description, because it can’t be split into conditions with certainty.</p>
    <pre v-if="!item.rules.length" class="written"><PartText :text="item.written" :parts="item.parts" written /></pre>
    <ol v-else class="rules" :class="{ single: item.rules.length === 1 }"><li v-for="(r, i) in item.rules" :key="i">
      <b v-if="item.rules.length > 1">{{ !r.when.length ? 'Otherwise' : i ? 'Or if' : 'If' }}</b>
      <div v-if="item.rules.length > 1" class="when"><span v-for="w in r.when" :key="w"><PartText :text="w" :parts="item.parts" /></span></div>
      <div class="then"><PartText :text="r.then" :parts="item.parts" /></div></li></ol>
    <details v-if="item.written && item.rules.length"><summary>As written in the description</summary><pre class="written"><PartText :text="item.written" :parts="item.parts" written /></pre></details>
    <p v-if="item.example" class="example"><b>Example</b> {{ item.example }}</p></section>
  <section><h3>Uses {{ item.parts.length }} {{ item.parts.length === 1 ? 'attribute' : 'attributes' }}</h3>
    <ul class="uses"><li v-for="p in item.parts" :key="p.name"><button :disabled="!p.id" @click="open(p.id)"><b>{{ p.name }}</b><span>{{ p.id ? p.title : 'Not in the portal' }}</span><small v-if="p.id && p.complex">Complex</small></button></li></ul></section>
</template>
