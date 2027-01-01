<script setup lang="ts">
import Icon from '../components/Icon'
import { REGIONS } from '../config'
import { allRows } from '../sample'
import { go, say } from '../state'
const tested = [640, 410, 520], regions = REGIONS.map((r, i) => ({ name: r.name, tested: tested[i] ?? 0, all: allRows.filter(x => x.region === r.id).length }))
const sum = regions.reduce((n, r) => n + r.tested, 0), passed = 1523, months = [['October', 88], ['November', 92], ['December', 97]] as const
const failures = [['BBANT12S', 'The loan type filter is missing', '29 Dec'], ['MALNT24S', 'The filter group has its old name', 'Today'], ['MGLOP06S', 'Months is 12, expected 6', 'Today']]
</script>
<template>
  <section class="sheet-page alone" aria-labelledby="report-title"><div class="scrolls">
    <div><h2 id="report-title">{{ sum.toLocaleString() }} of {{ allRows.length.toLocaleString() }} attributes have a template test</h2><p class="muted">1 October to 31 December 2026, all regions. Made-up figures.</p></div>
    <p class="note">A pass means the template is right. It does not show that the calculated value is right.</p>
    <div class="report"><div><h3>Tested by region</h3><div v-for="r in regions" :key="r.name" class="meter"><span>{{ r.name }}</span><b>{{ r.tested.toLocaleString() }} tested</b><span class="bar" aria-hidden="true"><i :style="{ transform: `scaleX(${r.tested / (r.all || 1)})` }" /></span><small>{{ (r.all - r.tested).toLocaleString() }} not tested</small></div></div>
      <div><h3>Passing now</h3><p class="big">{{ Math.round(passed / sum * 100) }}%</p><p class="muted">{{ passed.toLocaleString() }} of {{ sum.toLocaleString() }} tested attributes</p><table class="match"><caption>Pass rate by month</caption><tbody><tr v-for="[m, p] in months" :key="m"><th scope="row">{{ m }}</th><td>{{ p }}%</td></tr></tbody></table></div></div>
    <div><h3>Open failures</h3><table class="match"><thead><tr><th scope="col">Attribute</th><th scope="col">What is wrong</th><th scope="col">Since</th></tr></thead><tbody><tr v-for="f in failures" :key="f[0]"><th scope="row">{{ f[0] }}</th><td>{{ f[1] }}</td><td>{{ f[2] }}</td></tr></tbody></table></div></div>
    <footer><button class="subtle" @click="go('runs')">See the runs behind this</button><button class="primary" @click="say('The one-page PDF arrives in phase 4.')"><Icon name="download" />Export summary</button></footer></section>
</template>
