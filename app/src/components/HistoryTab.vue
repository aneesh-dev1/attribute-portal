<script setup lang="ts">
import { ref } from 'vue'
import { history } from '../api'
import { useLoad } from '../load'
import type { Change } from '../sample'
import { say } from '../state'
import Loading from './Loading.vue'

const props = defineProps<{ id: number }>()
const more = ref<Change[]>([]), busy = ref(false)
const { data, error, slow, retry } = useLoad(() => props.id, id => history(id, 0))
const day = (when: string) => new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
async function next() {
  busy.value = true
  try { more.value.push(...(await history(props.id, data.value!.items.length + more.value.length)).items) } catch (e) { say((e as Error).message) } finally { busy.value = false }
}
</script>
<template>
  <Loading v-if="error || slow" :slow="slow" :error="error" :lines="8" @retry="retry" />
  <template v-else-if="data">
    <ol class="changes"><li v-for="(c, i) in [...data.items, ...more]" :key="i" :class="{ stage: c.field === 'Stage' }">
      <div><b>{{ c.field === 'Attribute' ? c.after : `${c.field} changed` }}</b><time :datetime="c.when">{{ day(c.when) }}</time></div>
      <p v-if="c.before">{{ c.before }} <span class="to">to</span> <b>{{ c.after }}</b></p><small>{{ c.who }}, {{ c.source.toLowerCase() }}</small></li></ol>
    <button v-if="data.items.length + more.length < data.total" class="subtle" :disabled="busy" @click="next">Show {{ Math.min(6, data.total - data.items.length - more.length) }} more</button>
    <p class="muted">History starts at the first import. Earlier changes are not known.</p>
  </template>
</template>
