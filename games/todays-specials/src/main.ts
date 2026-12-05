import '@fontsource/caveat/latin-700.css';
import '@fontsource/caveat/latin-ext-700.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/patrick-hand/latin-ext-400.css';
import { mount } from 'svelte';
import './ui/art.css';
import './style.css';
import './motion.css';
import App from './ui/App.svelte';

export default mount(App, { target: document.getElementById('root')! });
