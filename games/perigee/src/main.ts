import '@fontsource/saira-condensed/latin-500.css';
import '@fontsource/saira-condensed/latin-700.css';
import { mount } from 'svelte';
import './app.css';
import App from './ui/App.svelte';

export default mount(App, { target: document.getElementById('root')! });
