/**
 * Code Block Enhancer & Copy to Clipboard
 * Geert Wesemael - Integration Blog
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const navToggle = document.getElementById('mobile-nav-toggle');
  const siteNav = document.getElementById('site-nav');
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      siteNav.classList.toggle('open');
    });
  }

  // 2. Enhance Code Blocks
  const codeBlocks = document.querySelectorAll('.prose pre');

  codeBlocks.forEach((pre) => {
    // Avoid double-wrapping
    if (pre.parentElement.classList.contains('code-container')) return;

    // Detect language from class (e.g. language-yaml, language-bash, language-dockerfile)
    const code = pre.querySelector('code');
    let lang = 'CODE';
    if (code) {
      const match = code.className.match(/language-([a-zA-Z0-9_\-]+)/);
      if (match) {
        lang = match[1].toUpperCase();
        if (lang === 'YML') lang = 'YAML';
        if (lang === 'SH') lang = 'BASH';
      }
    }

    // Create wrapper container
    const container = document.createElement('div');
    container.className = 'code-container';

    // Create header bar
    const header = document.createElement('div');
    header.className = 'code-header-bar';

    const langLabel = document.createElement('span');
    langLabel.className = 'code-lang-label';
    langLabel.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="16 18 22 12 16 6"></polyline>
        <polyline points="8 6 2 12 8 18"></polyline>
      </svg>
      ${lang}
    `;

    const copyBtn = document.createElement('button');
    copyBtn.className = 'code-copy-btn';
    copyBtn.setAttribute('type', 'button');
    copyBtn.setAttribute('aria-label', 'Copy code to clipboard');
    copyBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
      </svg>
      <span>Copy</span>
    `;

    // Copy event listener
    copyBtn.addEventListener('click', async () => {
      const textToCopy = code ? code.innerText : pre.innerText;
      try {
        await navigator.clipboard.writeText(textToCopy);
        copyBtn.classList.add('copied');
        copyBtn.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>Copied!</span>
        `;
        setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyBtn.innerHTML = `
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <span>Copy</span>
          `;
        }, 2000);
      } catch (err) {
        console.error('Failed to copy text:', err);
      }
    });

    header.appendChild(langLabel);
    header.appendChild(copyBtn);

    // Insert container before pre, then move pre inside
    pre.parentNode.insertBefore(container, pre);
    container.appendChild(header);
    container.appendChild(pre);
  });
});
