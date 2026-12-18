/**
 * Client-side Tag Filter Handler
 * Geert Wesemael - Integration Blog
 */

document.addEventListener('DOMContentLoaded', () => {
  const emptyPrompt = document.getElementById('tags-empty-prompt');
  const tagSections = document.querySelectorAll('.tag-section-group');
  const tagCloudItems = document.querySelectorAll('.tag-cloud-item');
  const clearBtn = document.getElementById('clear-tag-filter-btn');

  function updateFilter() {
    const rawHash = window.location.hash.substring(1);
    const cleanSlug = rawHash ? decodeURIComponent(rawHash).toLowerCase() : '';

    if (!cleanSlug) {
      // No tag selected: show prompt, hide all article sections
      if (emptyPrompt) emptyPrompt.style.display = 'flex';
      if (clearBtn) clearBtn.style.display = 'none';
      tagSections.forEach((sec) => (sec.style.display = 'none'));
      tagCloudItems.forEach((btn) => btn.classList.remove('active'));
      return;
    }

    // A tag is selected: hide prompt, show matching section only
    let found = false;
    tagSections.forEach((sec) => {
      if (sec.id === cleanSlug) {
        sec.style.display = 'block';
        found = true;
      } else {
        sec.style.display = 'none';
      }
    });

    tagCloudItems.forEach((btn) => {
      if (btn.getAttribute('data-tag') === cleanSlug) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (found) {
      if (emptyPrompt) emptyPrompt.style.display = 'none';
      if (clearBtn) clearBtn.style.display = 'inline-flex';
    } else {
      if (emptyPrompt) emptyPrompt.style.display = 'flex';
      if (clearBtn) clearBtn.style.display = 'none';
    }
  }

  // Initial check on load
  updateFilter();

  // Listen to hash changes (e.g. clicking tag pills or browser back/forward)
  window.addEventListener('hashchange', updateFilter);

  // Clear button click
  if (clearBtn) {
    clearBtn.addEventListener('click', (e) => {
      e.preventDefault();
      history.pushState(null, null, window.location.pathname);
      updateFilter();
    });
  }

  // Tag cloud items click (toggle off if clicking already active tag)
  tagCloudItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      const tagSlug = item.getAttribute('data-tag');
      const currentHash = window.location.hash.substring(1);
      if (currentHash === tagSlug) {
        e.preventDefault();
        history.pushState(null, null, window.location.pathname);
        updateFilter();
      }
    });
  });
});
