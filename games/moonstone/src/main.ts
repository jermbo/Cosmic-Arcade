import '@arcade/cozy-kit/fonts.css';
import '@arcade/cozy-kit/kit.css';
import '@arcade/cozy-kit/components.css';
import { mount } from 'svelte';
import './stone.css';
import './style.css';
import './temple.css';
import './rooms.css';
import './portal.css';
import './lab.css';
import App from './ui/App.svelte';

export default mount(App, { target: document.getElementById('root')! });
