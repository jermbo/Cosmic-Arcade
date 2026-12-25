import '@fontsource/bricolage-grotesque/latin-400.css';
import '@fontsource/bricolage-grotesque/latin-600.css';
import '@fontsource/bricolage-grotesque/latin-700.css';
import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-600.css';
import { mount } from 'svelte';
import './app.css';
import App from './ui/App.svelte';
import { followVisibleArea } from './ui/visible-area.ts';

followVisibleArea();
export default mount(App, { target: document.getElementById('app')! });
