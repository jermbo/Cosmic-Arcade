import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import { mount } from 'svelte';
import { pwa } from './pwa/pwa.svelte.ts';
import './styles/tokens.css';
import '#config/look/computers.css';
import './styles/base.css';
import './styles/parts.css';
import App from './ui/App.svelte';

pwa.start();

export default mount(App, { target: document.getElementById('app')! });
