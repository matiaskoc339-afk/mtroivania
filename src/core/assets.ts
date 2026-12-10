// The portable edition embeds the same resources as data URLs.
declare global {
  interface Window {
    mortisArtwork?: Record<string, string>;
  }
}
export function asset(file: string) {
  return window.mortisArtwork?.[file] ?? './assets/' + file;
}
export function markup(target: HTMLElement, html: string) {
  target.innerHTML = window.mortisArtwork
    ? html.replace(/\.\/assets\/([\w.-]+)/g, (_match, file) => asset(file))
    : html;
}
