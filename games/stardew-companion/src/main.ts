import '@fontsource/bricolage-grotesque/latin-400.css';
import '@fontsource/bricolage-grotesque/latin-600.css';
import '@fontsource/bricolage-grotesque/latin-700.css';
import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-600.css';
import { mount } from 'svelte';
import './app.css';
import './motion/moves.css';
import './motion/particles.css';
import { watchTaps } from './motion/origin.ts';
import { listenForTaps } from './sound/taps.ts';
import App from './ui/App.svelte';
import { followVisibleArea } from './ui/visible-area.ts';

followVisibleArea();
listenForTaps();
watchTaps();
export default mount(App, { target: document.getElementById('app')! });
