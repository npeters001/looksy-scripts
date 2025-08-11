(function() {
  // Storage key for local favorites
  const STORAGE_KEY = 'myVibeFavorites';
  // Current mode: 'vibe' shows a single vibe filter, 'favorites' shows only favorited brands
  let mode = 'vibe';

  // CSS to style the My Vibe toggle and floating button
  const css = `
    .my-vibe-toggle,
    .my-vibe-floating {
      background: #f1f1f1;
      color: #000;
      border: none;
      padding: 0.5rem 1rem;
      border-radius: 20px;
      cursor: pointer;
      font-size: 0.9rem;
      margin: 0.25rem;
    }
    .my-vibe-floating {
      position: fixed;
      bottom: 1rem;
      right: 1rem;
      z-index: 9999;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }
    .my-vibe-floating.active {
      background: #ff3366;
      color: #fff;
    }
    .favorited {
      color: #ff3366 !important;
    }
  `;

  // Inject the CSS into the document
  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  // Convert a string into a URL-friendly slug
  function slugify(str) {
    return str
      .toLowerCase()
      .trim()
      .replace(/ /g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-');
  }

  // Read favorites from localStorage
  function getSavedFavorites() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  // Save favorites back to localStorage
  function saveFavorites(favs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
  }

  // Toggle a favorite slug and return the updated list
  function toggleFavorite(slug) {
    const favs = getSavedFavorites();
    const index = favs.indexOf(slug);
    if (index >= 0) {
      favs.splice(index, 1);
    } else {
      favs.push(slug);
    }
    saveFavorites(favs);
    return favs;
  }

  // Update the appearance of a heart/favorite button
  function updateHeartButton(button, isFav) {
    if (isFav) {
      button.classList.add('favorited');
    } else {
      button.classList.remove('favorited');
    }
  }

  // Find a brand slug for a dynamic item by reading a heading or link text
  function getCardSlug(item) {
    let text = '';
    // Try heading elements
    const h3 = item.querySelector('h3, h2, h4');
    if (h3 && h3.textContent) {
      text = h3.textContent;
    }
    // Fallback to first link
    if (!text) {
      const link = item.querySelector('a');
      if (link && link.textContent) {
        text = link.textContent;
      }
    }
    return slugify(text);
  }

  // Initialize favorites functionality: assign slugs, attach listeners, and mark favorites
  function initFavorites() {
    const saved = getSavedFavorites();
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach((item) => {
      const slug = getCardSlug(item);
      if (slug) {
        item.setAttribute('data-brand-id', slug);
      }
      // Find the 'Save to My Vibe' button; look for button elements with that phrase
      const button = Array.from(item.querySelectorAll('button')).find((btn) =>
        btn.textContent.trim().toLowerCase().includes('save to my vibe')
      );
      if (!button) return;
      // Avoid attaching multiple listeners by tracking handler on the element
      if (!button.__myVibeHandler__) {
        const handler = (e) => {
          e.preventDefault();
          const favs = toggleFavorite(slug);
          updateHeartButton(button, favs.includes(slug));
          if (mode === 'favorites') {
            applyFavoritesFilter();
          }
        };
        button.__myVibeHandler__ = handler;
        button.addEventListener('click', handler);
      }
      // Update the button's state
      updateHeartButton(button, saved.includes(slug));
    });
  }

  // Show only favorite items when in favorites mode
  function applyFavoritesFilter() {
    const favs = getSavedFavorites();
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach((item) => {
      const slug = item.getAttribute('data-brand-id');
      if (!slug) {
        item.style.display = '';
        return;
      }
      if (favs.includes(slug)) {
        item.style.display = '';
      } else {
        item.style.display = 'none';
      }
    });
  }

  // Reset to vibe mode: show all items (Finsweet's filter can control vibe selection)
  function showVibeMode() {
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach((item) => {
      item.style.display = '';
    });
  }

  // Create or return the floating My Vibe toggle button
  function createFloatingToggle() {
    let btn = document.querySelector('.my-vibe-floating');
    if (btn) return btn;
    btn = document.createElement('button');
    btn.className = 'my-vibe-floating';
    btn.textContent = 'My Vibe';
    btn.addEventListener('click', () => {
      if (mode === 'vibe') {
        mode = 'favorites';
        btn.classList.add('active');
        applyFavoritesFilter();
      } else {
        mode = 'vibe';
        btn.classList.remove('active');
        showVibeMode();
      }
    });
    document.body.appendChild(btn);
    return btn;
  }

  // Observe dynamic list changes and re-initialize favorites after content loads
  function watchList() {
    const root = document.querySelector('.w-dyn-list');
    if (!root) return;
    const observer = new MutationObserver(() => {
      initFavorites();
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  // Initialize all functionality
  function initAll() {
    injectStyles();
    initFavorites();
    createFloatingToggle();
    watchList();
  }

  // Wait for DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();