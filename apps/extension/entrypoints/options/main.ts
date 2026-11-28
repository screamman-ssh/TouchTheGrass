import { mount } from 'svelte';
import '@/assets/fonts.css';
import '@ttg/ui/styles/ttg.css';
import '@ttg/ui/styles/app.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
