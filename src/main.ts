import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { initEnvironment } from './lib/state.svelte';

initEnvironment();
const target = document.getElementById('app');
if (!target) throw new Error('#app not found');
mount(App, { target });
