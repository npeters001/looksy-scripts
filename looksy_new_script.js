(function() {
  const STORAGE_KEY = 'myVibeFavorites';
  let mode = 'vibe';
  // Inject CSS for the vibe and favorites toggles
  const css = `
  /* Styling for the top bar toggle (if you choose to insert one) */
  .my-vibe-toggle {
    padding: 0.5rem 1rem;
    margin-left: 0.5rem;
    border: 1px solid #ccc;
    border-radius: 9999px;
    cursor: pointer;
    font-size: 0.875rem;
    line-height: 1rem;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    background-color: white;
    color: #333;
  }
  .my-vibe-toggle.active {
    background-color: #e06c9f;
    color: #fff;
  }
  /* Floating button for favorites mode */
  .my-vibe-floating {
    position: fixed;
    bottom: 1rem;
    right: 1rem;
    z-index: 9999;
    padding: 0.75rem 1rem;
    border-radius: 9999px;
    border: none;
    background-color: #ffffff;
 
    color: #333333;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    font-size: 0.875rem;
    cursor: pointer;
  }
  .my-vibe-floating.active {
    background-color: #e06c9f;
    color: #ffffff;
  }
  `;
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  
  function slugify(str) {
    return str
      .toLowerCase()
      .trim()
      .replace(/ /g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-');
  }

  function getSavedFavorites() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(favs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
  }

  function toggleFavorite(id) {
    const favs = getSavedFavorites();
    const index = favs.indexOf(id);
    if (index === -1) {
      favs.push(id);
    } else {
      favs.splice(index, 1);
    }
    saveFavorites(favs);
    return favs;
  }

  function updateHeartButton(button, isFav) {
    if (isFav) {
      button.classList.add('favorited');
    } else {
      button.classList.remove('favorited');
    }
  }

  function getCardSlug(card) {
    const possible = card.querySelector('h1, h2, h3, h4, a');
    let text = '';
    if (possible) {
      text = possible.textContent.trim();
    } else {
      text = card.textContent.trim();
    }
    return slugify(text);
  }

  function initFavorites() {
    const items = document.querySelectorAll('.w-dyn-item');
    const favs = getSavedFavorites();
    items.forEach(card => {
      let id = card.getAttribute('data-brand-id');
      if (!id) {
        id = getCardSlug(card);
        card.setAttribute('data-brand-id', id);
      }
      const btns = card.querySelectorAll('button, a');
      let heartBtn = null;
      btns.forEach(btn => {
        if (!heartBtn) {
          const txt = btn.textContent.trim().toLowerCase();
          if (txt.includes('save to my vibe') || txt.includes('saved to my vibe')) {
            heartBtn = btn;
          }
        }
      });
      if (heartBtn) {
        updateHeartButton(heartBtn, favs.includes(id));
        heartBtn.addEventListener('click', (ev) => {
          ev.preventDefault();
          const newFavs = toggleFavorite(id);
          updateHeartButton(heartBtn, newFavs.includes(id));
          if (mode === 'favorites') applyFavoritesFilter();
        });
      }
    });
    if (mode === 'favorites') applyFavoritesFilter();
  }

  function applyFavoritesFilter() {
    const favs = getSavedFavorites();
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach(card => {
      const id = card.getAttribute('data-brand-id');
      card.style.display = favs.includes(id) ? '' : 'none';
    });
  }

  function showVibeMode() {
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach(card => {
      card.style.display = '';
    });
  }

  function initFavoritesToggle() {
    let floating = document.querySelector('.my-vibe-floating');
    if (!floating) {
      floating = document.createElement('button');
      floating.className = 'my-vibe-floating';
      floating.textContent = 'My Vibe';
      document.body.appendChild(floating);
    }
    floating.addEventListener('click', () => {
      if (mode === 'vibe') {
        mode = 'favorites';
        floating.classList.add('active');
        applyFavoritesFilter();
      } else {
        mode = 'vibe';
        floating.classList.remove('active');
        showVibeMode();
      }
    });
  }

  function watchList() {
    const wrapper = document.querySelector('.w-dyn-list');
    if (!wrapper) return;
    const observer = new MutationObserver(() => {
      initFavorites();
    });
    observer.observe(wrapper, { childList: true, subtree: true });
  }

  function initAll() {
    initFavorites();
    initFavoritesToggle();
    watchList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
