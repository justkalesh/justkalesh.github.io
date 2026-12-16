import { syncNavWithUrl } from './nav.js';
import { initPage } from './page.js';

const FADE_MS = 200;

let currentPath = cleanPath(window.location.pathname);
let latestRequest = 0;

// /about.html → /about, /index.html → /
function cleanPath(pathname) {
  return pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
}

// GitHub Pages serves clean URLs, but fetch the real file to be safe
function toFetchUrl(pathname) {
  return pathname === '/' ? '/index.html' : `${pathname.replace(/\/$/, '')}.html`;
}

function scrollToTarget(hash) {
  const target = hash && document.getElementById(hash.slice(1));
  if (target) target.scrollIntoView({ behavior: 'instant' });
  else window.scrollTo({ top: 0, behavior: 'instant' });
}

// Swap in another page's <main>. Returns false if a newer navigation took over.
async function loadPage(pathname) {
  const request = ++latestRequest;
  const response = await fetch(toFetchUrl(pathname));
  if (!response.ok) throw new Error(`Failed to load ${pathname}: ${response.status}`);

  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const newMain = doc.querySelector('main');
  const main = document.querySelector('main');
  if (!newMain || !main) throw new Error(`No <main> found for ${pathname}`);
  if (request !== latestRequest) return false;

  main.style.transition = `opacity ${FADE_MS}ms ease-out`;
  main.style.opacity = '0';
  await new Promise((done) => setTimeout(done, FADE_MS));
  if (request !== latestRequest) return false;

  main.innerHTML = newMain.innerHTML;
  main.className = newMain.className;
  main.style.opacity = '1';
  document.title = doc.title;
  currentPath = pathname;
  initPage();
  return true;
}

export async function navigate(href) {
  const url = new URL(href, window.location.href);
  const pathname = cleanPath(url.pathname);

  try {
    if (pathname !== currentPath && !(await loadPage(pathname))) return;

    const destination = pathname + url.hash;
    if (destination !== window.location.pathname + window.location.hash) {
      window.history.pushState({}, '', destination);
    }
    syncNavWithUrl(pathname);
    scrollToTarget(url.hash);
  } catch (error) {
    console.error('Seamless navigation failed, falling back to hard reload', error);
    window.location.href = href;
  }
}

// Handle browser back/forward buttons
window.addEventListener('popstate', async () => {
  const pathname = cleanPath(window.location.pathname);

  // Only the #hash changed: the browser handles scrolling itself
  if (pathname === currentPath) {
    latestRequest++; // cancel any page load still in progress
    document.querySelector('main').style.opacity = '1';
    syncNavWithUrl(pathname);
    return;
  }

  try {
    if (!(await loadPage(pathname))) return;
    syncNavWithUrl(pathname);
    scrollToTarget(window.location.hash);
  } catch {
    window.location.reload();
  }
});
