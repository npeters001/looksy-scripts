<style>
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
  cursor: pointer;
  font-size: 0.875rem;
}
.my-vibe-floating.active {
  background-color: #e06c9f;
  color: #ffffff;
}
</style>
<script>
(function() {
  const STORAGE_KEY = 'myVibeFavorites';
  let mode = 'vibe'; // 'vibe' or 'favorites'
  
  // Utility: slugify a string (remove punctuation, spaces -> dash, lowercase)
  function slugify(str) {
    return str
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[&/\\#,+()$~%.'":*?<>{}!@\^`|]/g, '')
      .replace(/-+/g, '-');
  }

  function getSavedFavorites() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch(err) {
      return [];
    }
  }
  
  function saveFavorites(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function toggleFavorite(id) {
    let favs = getSavedFavorites();
    const idx = favs.indexOf(id);
    if (idx === -1) {
      favs.push(id);
    } else {
      favs.splice(idx, 1);
    }
    saveFavorites(favs);
    return favs;
  }

  function updateHeartButton(btn, isFav) {
    if (!btn) return;
    // toggle a class and update label
    if (isFav) {
      btn.classList.add('favorited');
      // update inner text if anchor
      if (btn.tagName === 'A' || btn.tagName === 'BUTTON') {
        btn.innerHTML = btn.innerHTML.replace(/Save to My Vibe/i, 'Saved to My Vibe');
      }
    } else {
      btn.classList.remove('favorited');
      if (btn.tagName === 'A' || btn.tagName === 'BUTTON') {
        btn.innerHTML = btn.innerHTML.replace(/Saved to My Vibe/i, 'Save to My Vibe');
      }
    }
  }

  // Extract brand slug from a card (uses brand name text)
  function getCardSlug(item) {
    // try to find element containing brand name
    const nameEl = item.querySelector('h2,h3,h4,h5,h6,.brand-name, .card-title');
    if (nameEl && nameEl.textContent) {
      return slugify(nameEl.textContent);
    }
    // fallback: find first link
    const link = item.querySelector('a');
    if (link && link.textContent) {
      return slugify(link.textContent);
    }
    return null;
  }

  // Initialise hearts on each card and assign data-brand-id
  function initFavorites() {
    const items = document.querySelectorAll('.w-dyn-item');
    const saved = getSavedFavorites();
    items.forEach(item => {
      // assign brand id if not present
      if (!item.dataset.brandId) {
        const id = getCardSlug(item);
        if (id) {
          item.dataset.brandId = id;
        }
      }
      // find the save button by text
      const btn = Array.from(item.querySelectorAll('a, button')).find(el => {
        return /My Vibe/i.test(el.textContent);
      });
      if (!btn) return;
      // update button state based on saved favorites
      const id = item.dataset.brandId;
      const isFav = id && saved.includes(id);
      updateHeartButton(btn, isFav);
      // remove any previous listener
      btn.removeEventListener('click', btn.__myvibeHandler);
      const handler = function(e) {
        e.preventDefault();
        e.stopPropagation();
        const idInner = item.dataset.brandId;
        if (!idInner) return;
        const newFavs = toggleFavorite(idInner);
        const isNowFav = newFavs.includes(idInner);
        updateHeartButton(btn, isNowFav);
        if (mode === 'favorites') {
          applyFavoritesFilter();
        }
      };
      btn.__myvibeHandler = handler;
      btn.addEventListener('click', handler);
    });
  }

  function applyFavoritesFilter() {
    // Show only items that currently have a favorited button. We rely on the
    // Finsweet script adding a `.favorited` class to the save button when
    // the user hearts a brand. This avoids relying on data attributes that
    // can be missing or incorrect.
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach(item => {
      // find any element inside the card that has the `favorited` class
      const favEl = item.querySelector('.favorited');
      if (favEl) {
        item.style.display = '';
      } else {
        item.style.display = 'none';
      }
    });
  }

  // Show items according to vibe (reset favorites filtering)
  function showVibeMode() {
    // show all items and allow Finsweet to handle vibe filters
    const items = document.querySelectorAll('.w-dyn-item');
    items.forEach(item => {
      item.style.display = '';
    });
  }

  function initFavoritesToggle() {
    // look for an existing FS favorites checkbox; if found, repurpose it
    const existingToggle = document.querySelector('#favorite-filter-checkbox');
    if (existingToggle) {
      // hide the checkbox
      existingToggle.style.display = 'none';
      const label = existingToggle.nextElementSibling;
      if (label) label.style.display = 'none';
    }
  }

  // Create floating button to toggle favorites mode
  function createFloatingToggle() {
    // avoid duplicate button
    if (document.querySelector('.my-vibe-floating')) return;
    const btn = document.createElement('button');
    btn.textContent = 'My Vibe';
    btn.className = 'my-vibe-floating';
    btn.type = 'button';
    btn.addEventListener('click', function() {
      if (mode === 'vibe') {
        mode = 'favorites';
        btn.classList.add('active');
        applyFavoritesFilter();
      } else {
        mode = 'vibe';
        btn.classList.remove('active');
        showVibeMode();
        // reapply vibe filter via Finsweet (simulate clicking active filter)
        const checkedRadio = document.querySelector('[fs-cmsfilter-element="filter-radio"]:checked');
        if (checkedRadio) {
          checkedRadio.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
    document.body.appendChild(btn);
  }

  function watchList() {
    const wrapper = document.querySelector('.w-dyn-list');
    if (!wrapper) return;
    const observer = new MutationObserver(() => {
      initFavorites();
      if (mode === 'favorites') {
        applyFavoritesFilter();
      }
    });
    observer.observe(wrapper, { childList: true, subtree: true });
  }

  function initAll() {
    initFavorites();
    initFavoritesToggle();
    watchList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      initAll();
      createFloatingToggle();
    });
  } else {
    initAll();
    createFloatingToggle();
  }
})();
</script>
