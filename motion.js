// Motion switch, loaded in every page's <head> before anything else.
// Motion plays for everyone by default: the system "reduce motion" setting is deliberately not followed
// (owner's choice). A "Motion off" button in the menu turns motion off on this device; the choice is saved
// and the page reloads, since each script reads it once at start. Scripts read window.LF_MOTION_OFF,
// CSS uses the [data-motion-off] attribute on <html>.
(() => {
  const KEY = 'lf-motion';
  let off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch (e) { /* storage blocked: motion stays on */ }
  window.LF_MOTION_OFF = off;
  if (off) document.documentElement.setAttribute('data-motion-off', '');

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mono motion-toggle';
    button.textContent = off ? 'Motion on' : 'Motion off';
    button.addEventListener('click', () => {
      try { localStorage.setItem(KEY, off ? 'on' : 'off'); } catch (e) { return; }
      location.reload();
    });
    nav.append(button);
  });
})();
