document.addEventListener('DOMContentLoaded', () => {
  let audioCtx = null;
  let masterGain = null;
  let analyser = null;

  const channels = {
    brown: { gainNode: null, vol: 0, muted: false, maxGain: 0.55 },
    rain: { gainNode: null, vol: 0, muted: false, maxGain: 0.45 },
    drone: { gainNode: null, vol: 0, muted: false, maxGain: 0.32 },
    gamma: { gainNode: null, vol: 0, muted: false, maxGain: 0.18 }
  };

  function initAudioEngine() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.85;

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;

    masterGain.connect(analyser);
    analyser.connect(audioCtx.destination);

    // Channel 1: BROWN_NOISE
    const brownGain = audioCtx.createGain();
    brownGain.gain.value = 0;
    const brownBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 3, audioCtx.sampleRate);
    const brownData = brownBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < brownData.length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      brownData[i] = lastOut * 3.5;
    }
    const brownSrc = audioCtx.createBufferSource();
    brownSrc.buffer = brownBuffer;
    brownSrc.loop = true;

    const brownFilter = audioCtx.createBiquadFilter();
    brownFilter.type = 'lowpass';
    brownFilter.frequency.value = 400;

    brownSrc.connect(brownFilter);
    brownFilter.connect(brownGain);
    brownGain.connect(masterGain);
    brownSrc.start();
    channels.brown.gainNode = brownGain;

    // Channel 2: SYNTH_RAIN
    const rainGain = audioCtx.createGain();
    rainGain.gain.value = 0;
    const rainBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 3, audioCtx.sampleRate);
    const rainData = rainBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < rainData.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      rainData[i] = (b0 + b1 + b2 + w * 0.18) * 0.5;
    }
    const rainSrc = audioCtx.createBufferSource();
    rainSrc.buffer = rainBuffer;
    rainSrc.loop = true;

    const rainFilter = audioCtx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 950;

    const dropletGain = audioCtx.createGain();
    dropletGain.gain.value = 0.65;

    rainSrc.connect(rainFilter);
    rainFilter.connect(dropletGain);
    dropletGain.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();
    channels.rain.gainNode = rainGain;

    setInterval(() => {
      if (!audioCtx || channels.rain.muted || channels.rain.vol === 0) return;
      const now = audioCtx.currentTime;
      const peak = 0.85 + Math.random() * 0.55;
      dropletGain.gain.cancelScheduledValues(now);
      dropletGain.gain.setValueAtTime(0.65, now);
      dropletGain.gain.linearRampToValueAtTime(peak, now + 0.02);
      dropletGain.gain.exponentialRampToValueAtTime(0.65, now + 0.18);
    }, 260);

    // Channel 3: SUB_DRONE
    const droneGain = audioCtx.createGain();
    droneGain.gain.value = 0;
    const droneFilter = audioCtx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 260;

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 110;

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110.5;

    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);
    osc1.start();
    osc2.start();
    channels.drone.gainNode = droneGain;

    // Channel 4: GAMMA_40HZ
    const gammaGain = audioCtx.createGain();
    gammaGain.gain.value = 0;

    const leftOsc = audioCtx.createOscillator();
    leftOsc.type = 'sine';
    leftOsc.frequency.value = 200;
    const leftPan = audioCtx.createStereoPanner();
    leftPan.pan.value = -1;

    const rightOsc = audioCtx.createOscillator();
    rightOsc.type = 'sine';
    rightOsc.frequency.value = 240;
    const rightPan = audioCtx.createStereoPanner();
    rightPan.pan.value = 1;

    leftOsc.connect(leftPan);
    leftPan.connect(gammaGain);
    rightOsc.connect(rightPan);
    rightPan.connect(gammaGain);
    gammaGain.connect(masterGain);
    leftOsc.start();
    rightOsc.start();
    channels.gamma.gainNode = gammaGain;

    document.getElementById('audioStatus').textContent = 'online ● sync ✓';
    document.getElementById('engineStateLabel').textContent = '[ SYNTHESIZING ]';
  }
  function applyChannelGain(key) {
    const ch = channels[key];
    const slider = document.querySelector(`.vol-slider[data-ch="${key}"]`);
    const label = document.getElementById(`val-${key}`);
    const muteBtn = document.querySelector(`.mute-btn[data-ch="${key}"]`);
    const row = document.querySelector(`.ch-row[data-ch="${key}"]`);

    if (slider) slider.value = ch.vol;
    if (label) label.textContent = ch.muted ? 'MUTE' : `${ch.vol}%`;
    if (muteBtn) {
      muteBtn.textContent = ch.muted ? '[ UNMUTE ]' : '[ MUTE ]';
      muteBtn.classList.toggle('muted', ch.muted);
    }
    if (row) row.classList.toggle('active-ch', !ch.muted && ch.vol > 0);

    if (ch.gainNode && audioCtx) {
      const target = ch.muted ? 0 : (ch.vol / 100) * ch.maxGain;
      ch.gainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.04);
    }
  }

  document.querySelectorAll('.vol-slider').forEach(slider => {
    slider.addEventListener('input', e => {
      initAudioEngine();
      const key = e.target.dataset.ch;
      channels[key].vol = Number(e.target.value);
      if (channels[key].vol > 0 && channels[key].muted) channels[key].muted = false;
      applyChannelGain(key);
      document.getElementById('activeProfileTitle').textContent = 'CUSTOM_MIX_MATRIX';
    });
  });

  document.querySelectorAll('.mute-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      initAudioEngine();
      const key = e.target.dataset.ch;
      channels[key].muted = !channels[key].muted;
      applyChannelGain(key);
    });
  });

  const presets = {
    DEEP_CODE: { brown: 78, rain: 15, drone: 12, gamma: 65 },
    LATE_NIGHT_RAIN: { brown: 0, rain: 85, drone: 25, gamma: 0 },
    MONOLITH_DRONE: { brown: 0, rain: 0, drone: 100, gamma: 0 },
    MASTER_SILENCE: { brown: 0, rain: 0, drone: 0, gamma: 0 }
  };

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      initAudioEngine();
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const name = btn.dataset.preset;
      const cfg = presets[name];
      Object.keys(cfg).forEach(k => {
        channels[k].vol = cfg[k];
        channels[k].muted = false;
        applyChannelGain(k);
      });
      document.getElementById('activeProfileTitle').textContent = name;
      document.getElementById('engineStateLabel').textContent = name === 'MASTER_SILENCE' ? '[ MUTED ]' : '[ PLAYING ]';
    });
  });

  // Focus Sprint Timer + Bottom Progress Rail
  let baseSeconds = 25 * 60;
  let remainingSeconds = baseSeconds;
  let timerInterval = null;

  function fmtTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateTimerUI() {
    document.getElementById('timerDisplay').textContent = fmtTime(remainingSeconds);
    const elapsed = baseSeconds - remainingSeconds;
    document.getElementById('elapsedStamp').textContent = fmtTime(elapsed);
    document.getElementById('totalStamp').textContent = fmtTime(baseSeconds);
    const pct = baseSeconds > 0 ? (elapsed / baseSeconds) * 100 : 0;
    document.getElementById('sprintProgressBar').style.width = `${pct}%`;
  }

  function playSprintChime() {
    initAudioEngine();
    const now = audioCtx.currentTime;
    const bellOsc = audioCtx.createOscillator();
    const bellGain = audioCtx.createGain();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(880, now);
    bellGain.gain.setValueAtTime(0.001, now);
    bellGain.gain.linearRampToValueAtTime(0.35, now + 0.02);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    bellOsc.connect(bellGain);
    bellGain.connect(masterGain);
    bellOsc.start(now);
    bellOsc.stop(now + 1.55);
  }

  document.getElementById('mode25Btn').addEventListener('click', e => {
    clearInterval(timerInterval); timerInterval = null;
    baseSeconds = 25 * 60; remainingSeconds = baseSeconds;
    updateTimerUI();
    document.getElementById('mode50Btn').classList.remove('active');
    e.target.classList.add('active');
  });

  document.getElementById('mode50Btn').addEventListener('click', e => {
    clearInterval(timerInterval); timerInterval = null;
    baseSeconds = 50 * 60; remainingSeconds = baseSeconds;
    updateTimerUI();
    document.getElementById('mode25Btn').classList.remove('active');
    e.target.classList.add('active');
  });

  document.getElementById('timerStartBtn').addEventListener('click', () => {
    initAudioEngine();
    if (timerInterval) return;
    timerInterval = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds--;
        updateTimerUI();
      } else {
        clearInterval(timerInterval); timerInterval = null;
        playSprintChime();
      }
    }, 1000);
  });

  document.getElementById('timerPauseBtn').addEventListener('click', () => {
    clearInterval(timerInterval); timerInterval = null;
  });

  document.getElementById('timerResetBtn').addEventListener('click', () => {
    clearInterval(timerInterval); timerInterval = null;
    remainingSeconds = baseSeconds;
    updateTimerUI();
  });

  // 24-FPS Block-Matrix Spectrum Analyzer + Rotating 3D Violet Acoustic Core
  const scopeEl = document.getElementById('asciiWaveCanvas');
  const artCanvas = document.getElementById('asciiArtCanvas');
  const artCtx = artCanvas ? artCanvas.getContext('2d') : null;
  const freqData = new Uint8Array(64);
  const cols = 22;
  const rows = 8;
  let lastFrame = 0;
  let rotAngle = 0;

  function renderVisuals(now) {
    requestAnimationFrame(renderVisuals);
    if (now - lastFrame < 1000 / 24) return;
    lastFrame = now;

    if (analyser) {
      analyser.getByteFrequencyData(freqData);
    } else {
      freqData.fill(0);
    }

    // 1. Block-matrix spectrum (matching SEVEN.FM visualizer)
    const lines = [];
    for (let r = rows - 1; r >= 0; r--) {
      let rowStr = '';
      for (let c = 0; c < cols; c++) {
        const idx = Math.floor((c / cols) * 44);
        const val = freqData[idx] / 255;
        const barH = Math.round(val * rows);
        rowStr += barH > r ? '■ ' : '· ';
      }
      lines.push(rowStr);
    }
    scopeEl.textContent = lines.join('\n');

    // 2. Left-deck 3D Rotating ASCII Acoustic Core
    if (artCtx) {
      artCtx.clearRect(0, 0, artCanvas.width, artCanvas.height);
      rotAngle += 0.04;
      const chars = ' .:+*#%@';
      artCtx.font = 'bold 10px monospace';
      artCtx.textAlign = 'center';
      artCtx.textBaseline = 'middle';

      const rings = 11;
      const segs = 22;
      for (let r = 1; r < rings; r++) {
        const phi = (r / rings) * Math.PI;
        const rad = Math.sin(phi) * 68;
        const y = Math.cos(phi) * 68;
        for (let s = 0; s < segs; s++) {
          const theta = (s / segs) * Math.PI * 2 + rotAngle;
          const x = Math.cos(theta) * rad;
          const z = Math.sin(theta);
          const lum = (z + 1) * 0.5;
          artCtx.fillStyle = lum > 0.72 ? '#F5D0FE' : '#A855F7';
          artCtx.globalAlpha = 0.25 + lum * 0.75;
          artCtx.fillText(chars[Math.min(7, Math.floor(lum * 8))], 125 + x, 105 + y);
        }
      }
      artCtx.globalAlpha = 1;
    }
  }

  updateTimerUI();
  requestAnimationFrame(renderVisuals);
});
