(function () {
    let comboResetTimeout;
    const overlay = document.createElement('div');
    overlay.id = 'keystroke-overlay';
    document.body.appendChild(overlay);
  
    const pressedKeys = new Set();
    let timeout;
    let currentTheme = 'light';
    let keystrokeEnabled = true;
  
    // Load both theme and toggle status
    chrome.storage.sync.get(['theme', 'keystrokeEnabled'], (data) => {
      currentTheme = data.theme || 'light';
      keystrokeEnabled = data.keystrokeEnabled ?? true;
  
      overlay.classList.add(currentTheme);
      overlay.style.display = keystrokeEnabled ? 'block' : 'none';
    });
  
    // Listen for theme OR toggle changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace !== 'sync') return;
  
      if (changes.theme) {
        overlay.classList.remove(currentTheme);
        currentTheme = changes.theme.newValue;
        overlay.classList.add(currentTheme);
      }
  
      if (changes.keystrokeEnabled) {
        keystrokeEnabled = changes.keystrokeEnabled.newValue;
        overlay.style.display = keystrokeEnabled ? 'block' : 'none';
      }
    });
  
    function updateOverlay() {
      if (!keystrokeEnabled) return;
  
      const keys = Array.from(pressedKeys)
        .map((key) => (key === ' ' ? 'Space' : key))
        .join(' + ');
  
      overlay.textContent = keys;
  
      if (keys.length > 20) {
        overlay.style.fontSize = '1.1rem';
        overlay.style.padding = '10px 20px';
      } else {
        overlay.style.fontSize = '1.5rem';
        overlay.style.padding = '14px 28px';
      }
  
      overlay.classList.add('show', 'pop');
      overlay.classList.remove('fade');
  
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        overlay.classList.add('fade');
      }, 800);
  
      clearTimeout(comboResetTimeout);
      comboResetTimeout = setTimeout(() => {
        pressedKeys.clear();
        overlay.textContent = '';
      }, 1000);
  
      setTimeout(() => {
        overlay.classList.remove('pop');
      }, 150);
    }
  
    window.addEventListener('keydown', (e) => {
      if (!keystrokeEnabled) return;
      pressedKeys.add(e.key);
      updateOverlay();
    });
  
    window.addEventListener('keyup', (e) => {
      if (!keystrokeEnabled) return;
      pressedKeys.delete(e.key);
    });
  })();
  