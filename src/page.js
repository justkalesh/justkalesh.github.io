import { initContactForm } from './contact.js';

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Set up whatever lives inside <main>. Runs on first load and after every
// in-site navigation, because the router replaces the contents of <main>.
export function initPage() {
  initContactForm();

  if (prefersReducedMotion()) {
    document.querySelectorAll('main video').forEach((video) => {
      video.autoplay = false;
      video.pause();
      video.controls = true;
    });
  }
}
