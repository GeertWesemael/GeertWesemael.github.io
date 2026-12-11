/**
 * Client-side Tag Filter Handler
 * Geert Wesemael - Integration Blog
 */

document.addEventListener('DOMContentLoaded', () => {
  const hash = window.location.hash.substring(1);
  if (hash) {
    filterByTag(hash);
  }

  // Handle clicking on tag cloud pills
  const tagCloudItems = document.querySelectorAll('.tag-cloud-item');
  tagCloudItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      const tagSlug = item.getAttribute('data-tag');
      if (tagSlug) {
        filterByTag(tagSlug);
      }
    });
  });

  function filterByTag(slug) {
    const cleanSlug = decodeURIComponent(slug).toLowerCase();
    
    // Highlight active tag pill
    tagCloudItems.forEach((btn) => {
      if (btn.getAttribute('data-tag') === cleanSlug) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Scroll to the tag group section if present
    const targetSection = document.getElementById(cleanSlug);
    if (targetSection) {
      targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
});
