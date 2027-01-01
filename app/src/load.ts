import { onScopeDispose, ref, shallowRef, watch, type WatchSource } from 'vue'

/* Loads something again whenever its source changes. Late answers are dropped, and `slow` turns on
   only after 150 ms, so that fast loads do not flash a skeleton. */
export function useLoad<K, T>(source: WatchSource<K>, fetch: (key: K) => Promise<T>, keep = false) {
  const data = shallowRef<T>(), error = ref(''), slow = ref(false), busy = ref(true)
  let turn = 0, timer = 0, last: K
  async function run(key: K) {
    const mine = ++turn
    last = key; busy.value = true; error.value = ''
    clearTimeout(timer); timer = window.setTimeout(() => { slow.value = true; if (!keep) data.value = undefined }, 150)
    try { const got = await fetch(key); if (mine === turn) data.value = got } catch (e) { if (mine === turn) { error.value = (e as Error).message; data.value = undefined } } finally { if (mine === turn) { clearTimeout(timer); slow.value = busy.value = false } }
  }
  watch(source, run, { immediate: true })
  onScopeDispose(() => { turn++; clearTimeout(timer) })
  return { data, error, slow, busy, retry: () => run(last) }
}
