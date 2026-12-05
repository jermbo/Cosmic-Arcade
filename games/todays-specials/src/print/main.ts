/**
 * The printable book (print.html). Every page is a real sheet, so what shows on the screen is
 * what comes out of the printer. Pages shrink their type a little when their words grow.
 */
import '@fontsource/caveat/latin-700.css';
import '@fontsource/caveat/latin-ext-700.css';
import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/patrick-hand/latin-ext-400.css';
import { mount } from 'svelte';
import '../ui/art.css';
import './print.css';
import Book from './Book.svelte';

export default mount(Book, { target: document.getElementById('root')! });
