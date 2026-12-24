import '@fontsource/rubik/latin-400.css'; import '@fontsource/rubik/latin-500.css'; import '@fontsource/rubik/latin-600.css'; import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/latin-ext-400.css'; import '@fontsource/rubik/latin-ext-500.css'; import '@fontsource/rubik/latin-ext-600.css'; import '@fontsource/rubik/latin-ext-700.css';
import './style.css';
import { render } from 'preact';
import { App } from './app';

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); (window as any).__install = e; });
render(<App />, document.getElementById('app')!);
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* the app still works, just not offline */ });
void navigator.storage?.persist?.().catch(() => false);
