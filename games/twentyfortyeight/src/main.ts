import '@arcade/cozy-kit/fonts.css';
import '@arcade/cozy-kit/kit.css';
import '@arcade/cozy-kit/components.css';
import { mount } from 'svelte';
import './styles/menus.css';
import './styles/board.css';
import './styles/play.css';
import App from './ui/App.svelte';

export default mount(App, { target: document.getElementById('root')! });
