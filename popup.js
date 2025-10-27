document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme-select');
    const saveBtn = document.getElementById('save-btn');
    const status = document.getElementById('status');
    const recordBtn = document.getElementById('record-btn');
    const stopBtn = document.getElementById('stop-btn');
    const keystrokeToggle = document.getElementById('keystroke-toggle');
  
    stopBtn.style.display = 'none'; // Hide stop button initially
  
    // Load and apply saved settings
    chrome.storage.sync.get(['theme', 'keystrokeEnabled'], (data) => {
      const theme = data.theme || 'light';
      applyTheme(theme); // ✅ Apply theme on popup open
      select.value = theme;
      keystrokeToggle.checked = data.keystrokeEnabled ?? true;
    });
  
    // Save selected theme
    saveBtn.addEventListener('click', () => {
      const selected = select.value;
      chrome.storage.sync.set({ theme: selected }, () => {
        applyTheme(selected); // ✅ Instantly reflect visually
        status.style.display = 'block';
        setTimeout(() => {
          status.style.display = 'none';
        }, 1500);
      });
    });
  
    // Save keystroke toggle
    keystrokeToggle.addEventListener('change', () => {
      chrome.storage.sync.set({ keystrokeEnabled: keystrokeToggle.checked });
    });
  
    // Start recording
    recordBtn.addEventListener('click', () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tabId = tabs[0].id;
  
        chrome.scripting.executeScript({
          target: { tabId },
          files: ['recording.js']
        }, (injectionResults) => {
          if (chrome.runtime.lastError) {
            console.error('Injection error:', chrome.runtime.lastError.message);
            return;
          }
          //  Wait a bit to ensure recording.js listener is active
          setTimeout(() => {
            chrome.tabs.sendMessage(tabId, { action: "startRecordingFlow" });
          }, 100);
        });
      });
    });
  
    // Stop recording
    stopBtn.addEventListener('click', () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "stopRecordingFlow" });
      });
    });
  
    // Listen to recording state from content script
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg.action === 'recordingStarted') {
        recordBtn.style.display = 'none';
        stopBtn.style.display = 'block';
      } else if (msg.action === 'recordingStopped') {
        recordBtn.style.display = 'block';
        stopBtn.style.display = 'none';
      }
    });
  });
  
  // Function to apply visual theme
  function applyTheme(theme) {
    document.body.className = '';
    document.body.classList.add('theme-' + theme.replaceAll('-', '_'));
  }
  