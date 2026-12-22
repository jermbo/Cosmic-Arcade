import '@arcade/cozy-kit/fonts.css';
import '@arcade/cozy-kit/kit.css';
import { mount } from 'svelte';
import './style.css';
import App from './ui/App.svelte';

export default mount(App, { target: document.getElementById('root')! });
