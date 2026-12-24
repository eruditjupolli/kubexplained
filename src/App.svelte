<script lang="ts">
  import Header from './components/Header.svelte';
  import StepsView from './components/StepsView.svelte';
  import ExplorerView from './components/ExplorerView.svelte';
  import DocumentView from './components/DocumentView.svelte';
  import { lessons, findLesson } from './lessons';

  // Practice is built but paused for now: add ?dev to the URL to preview it.
  const devFlag = new URLSearchParams(location.search).has('dev');

  // Routes look like  #/<lesson-id>/<learn|practice>[/<n>]
  function parse() {
    const [id, m, a] = location.hash.replace(/^#\/?/, '').split('/');
    const lesson = findLesson(id) ?? lessons[0];
    const mode: 'learn' | 'practice' = m === 'practice' && devFlag && lesson.format === 'steps' ? 'practice' : 'learn';
    const n = Number.parseInt(a ?? '', 10);
    return { lesson, mode, n: Number.isInteger(n) && n >= 0 ? n : null };
  }
  let route = $state(parse());

  const lesson = $derived(route.lesson);
  const practiceReady = $derived(devFlag && lesson.format === 'steps');

  const hash = (id: string, mode: 'learn' | 'practice', n: number | null) => `#/${id}/${mode}${n === null ? '' : `/${n}`}`;
  const go = (id: string, mode: 'learn' | 'practice', n: number | null) => { location.hash = hash(id, mode, n); };
</script>

<svelte:window onhashchange={() => (route = parse())} />

<Header {lesson} mode={route.mode} {practiceReady} onmode={m => go(lesson.id, m, 0)} onlesson={id => go(id, 'learn', null)} />

{#key lesson.id}
  {#if lesson.format === 'steps'}
    <StepsView {lesson} mode={route.mode} n={route.n} {practiceReady} go={(m, n) => go(lesson.id, m, n)} />
  {:else if lesson.format === 'explorer'}
    <ExplorerView {lesson} n={route.n} go={n => go(lesson.id, 'learn', n)} />
  {:else}
    <DocumentView {lesson} n={route.n} go={n => go(lesson.id, 'learn', n)} />
  {/if}
{/key}
