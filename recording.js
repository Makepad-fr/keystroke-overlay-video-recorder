let RecordingManager = {
    recorder: null,
    stream: null,
    isRecording: false,
    chunks: [],
  
    async start() {
      this.cleanup();
      this.isRecording = true;
      playSound('start'); // play sound on start
  
      try {
        this.stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
  
        UI.showCountdown(async () => {
          this.beginRecording();
        });
      } catch (err) {
        console.error('Screen capture error:', err);
        this.isRecording = false;
        chrome.runtime.sendMessage({ action: 'recordingStopped' });
      }
    },
  
    beginRecording() {
      this.chunks = [];
      this.recorder = new MediaRecorder(this.stream);
  
      this.recorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
  
      this.recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        UI.showPreview(url);
        this.cleanup();
        chrome.runtime.sendMessage({ action: 'recordingStopped' });
      };
  
      this.recorder.start();
      UI.showStopButton();
      chrome.runtime.sendMessage({ action: 'recordingStarted' });
    },
  
    stop() {
      if (this.recorder && this.recorder.state === 'recording') {
        this.recorder.stop();
        playSound('stop'); // 👈 play sound on stop
      }
    },
  
    cleanup() {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      if (this.recorder) {
        if (this.recorder.state === 'recording') {
          this.recorder.stop();
        }
        this.recorder = null;
      }
      this.isRecording = false;
      UI.hideStopButton();
    }
  };
  
  // ----------------------
  // UI Elements & Functions
  // ----------------------
  
  const countdownEl = document.createElement('div');
  const stopBtn = document.createElement('button');
  
  Object.assign(countdownEl.style, {
    position: 'fixed',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    fontSize: '4rem',
    background: 'rgba(0,0,0,0.7)',
    color: '#fff',
    padding: '0.5rem 1.5rem',
    borderRadius: '12px',
    zIndex: '999999',
    fontFamily: 'Inter, sans-serif',
    backdropFilter: 'blur(8px)',
    boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
    display: 'none',
    animation: 'pulse 1s infinite',
  });
  
  Object.assign(stopBtn.style, {
    position: 'fixed',
    bottom: '40px',
    right: '40px',
    padding: '12px 20px',
    fontSize: '1rem',
    border: 'none',
    backgroundColor: '#ff4d4d',
    color: '#fff',
    borderRadius: '10px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
    cursor: 'pointer',
    zIndex: '999999',
    fontFamily: 'Inter, sans-serif',
    display: 'none',
  });
  stopBtn.textContent = '⏹ Stop';
  
  document.body.appendChild(countdownEl);
  document.body.appendChild(stopBtn);
  
  const UI = {
    showCountdown(callback) {
      let count = 3;
      countdownEl.textContent = count;
      countdownEl.style.display = 'block';
  
      const interval = setInterval(() => {
        count--;
        countdownEl.textContent = count;
        if (count === 0) {
          clearInterval(interval);
          countdownEl.style.display = 'none';
          callback();
        }
      }, 1000);
    },
  
    showStopButton() {
      stopBtn.style.display = 'block';
    },
  
    hideStopButton() {
      stopBtn.style.display = 'none';
    },
  
    showPreview(videoUrl) {
      const overlay = document.createElement('div');
      Object.assign(overlay.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        backdropFilter: 'blur(16px)',
        background: 'rgba(10, 10, 10, 0.6)',
        zIndex: '999999',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'fadeIn 0.3s ease forwards',
      });
  
      const card = document.createElement('div');
      Object.assign(card.style, {
        background: 'white',
        padding: '2rem',
        borderRadius: '16px',
        maxWidth: '800px',
        width: '90vw',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'relative',
        fontFamily: 'Inter, sans-serif',
      });
  
      const closeBtn = document.createElement('button');
      closeBtn.textContent = '✕';
      Object.assign(closeBtn.style, {
        position: 'absolute',
        top: '12px',
        right: '16px',
        background: 'transparent',
        border: 'none',
        fontSize: '1.5rem',
        cursor: 'pointer',
        color: '#666',
      });
      closeBtn.addEventListener('click', () => overlay.remove());
  
      const video = document.createElement('video');
      Object.assign(video.style, {
        width: '100%',
        borderRadius: '12px',
        marginBottom: '1.5rem',
      });
      video.src = videoUrl;
      video.controls = true;
  
      const buttonContainer = document.createElement('div');
      Object.assign(buttonContainer.style, {
        display: 'flex',
        gap: '1rem',
      });
  
      const downloadBtn = createButton('Download', '#111', () => {
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = `recording-${getTimestamp()}.webm`; // 📅
        a.click();
      
        showToast('✅ Recording Saved!'); // ✅ Still show toast
        //  Do NOT remove overlay anymore here
      });
      
      const reRecordBtn = createButton('Re-record', '#505d61', async () => {
        overlay.remove();
        await RecordingManager.start();
      });
  
      buttonContainer.appendChild(downloadBtn);
      buttonContainer.appendChild(reRecordBtn);
  
      card.appendChild(closeBtn);
      card.appendChild(video);
      card.appendChild(buttonContainer);
      overlay.appendChild(card);
  
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
      });
  
      document.body.appendChild(overlay);
    },
  };
  
  function createButton(text, color, onClick) {
    const btn = document.createElement('button');
    btn.textContent = text;
    Object.assign(btn.style, {
      background: color,
      color: '#fff',
      padding: '10px 20px',
      fontSize: '1rem',
      borderRadius: '8px',
      border: 'none',
      cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      transition: 'transform 0.2s ease',
    });
    btn.addEventListener('mouseenter', () => btn.style.transform = 'scale(1.05)');
    btn.addEventListener('mouseleave', () => btn.style.transform = 'scale(1)');
    btn.addEventListener('click', onClick);
    return btn;
  }
  
  // Play start/stop click sounds
  function playSound(type) {
    const audio = new Audio(type === 'start' ? 'data:audio/mp3;base64,...' : 'data:audio/mp3;base64,...');
    audio.volume = 0.2;
    audio.play();
  }
  
  // Show small toast
  function showToast(message) {
    const toast = document.createElement('div');
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#111',
      color: '#fff',
      padding: '10px 20px',
      borderRadius: '8px',
      fontSize: '0.9rem',
      fontFamily: 'Inter, sans-serif',
      zIndex: '999999',
      opacity: '0',
      animation: 'fadeIn 0.3s forwards, fadeOut 0.3s 2s forwards',
    });
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }
  
  function getTimestamp() {
    const now = new Date();
    return now.toISOString().replace(/:/g, '-').split('.')[0];
  }
  
  // Events
  stopBtn.addEventListener('click', () => {
    RecordingManager.stop();
  });
  
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'startRecordingFlow') {
      RecordingManager.start();
    } else if (message.action === 'stopRecordingFlow') {
      RecordingManager.stop();
    }
  });
  
  window.addEventListener('beforeunload', () => {
    RecordingManager.cleanup();
  });
  
  // Add key animations
  const style = document.createElement('style');
  style.textContent = `
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
  @keyframes pulse { 0% { transform: translateX(-50%) scale(1); } 50% { transform: translateX(-50%) scale(1.2); } 100% { transform: translateX(-50%) scale(1); } }
  `;
  document.head.appendChild(style);
  