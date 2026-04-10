import Vapi from '@vapi-ai/web';

// ─── Config from Vite env vars ─────────────────────────────────────────────
const VAPI_PUBLIC_KEY = import.meta.env.VITE_VAPI_PUBLIC_KEY;
const ASSISTANT_ID    = import.meta.env.VITE_ASSISTANT_ID;
// ──────────────────────────────────────────────────────────────────────────
console.log(ASSISTANT_ID, VAPI_PUBLIC_KEY);

let vapi = null;
let callActive = false;
let durationInterval = null;
let seconds = 0;

const micBtn        = document.getElementById('mic-btn');
const micLabel      = document.getElementById('mic-label');
const statusDot     = document.getElementById('status-dot');
const statusText    = document.getElementById('status-text');
const callStatus    = document.getElementById('call-status-text');
const durationEl    = document.getElementById('call-duration');
const transcriptBox = document.getElementById('transcript-box');

function setStatus(state, label) {
  statusDot.className = 'status-dot ' + state;
  statusText.textContent = label;
}

function formatTime(s) {
  const m   = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return m + ':' + sec;
}

function addTranscript(role, text) {
  transcriptBox.classList.add('visible');
  const msg = document.createElement('div');
  msg.className = 'transcript-msg ' + role;
  msg.innerHTML =
    '<span class="speaker">' + (role === 'assistant' ? 'Alice' : 'You') + ':</span> ' +
    text;
  transcriptBox.appendChild(msg);
  transcriptBox.scrollTop = transcriptBox.scrollHeight;
}

async function startCall() {
  if (!vapi) {
    vapi = new Vapi(VAPI_PUBLIC_KEY);

    vapi.on('call-start', () => {
      callActive = true;
      micBtn.classList.add('active');
      micLabel.textContent = 'Tap to end call';
      setStatus('active', 'Connected');
      callStatus.textContent = 'Live';
      seconds = 0;
      durationInterval = setInterval(() => {
        seconds++;
        durationEl.textContent = formatTime(seconds);
      }, 1000);
    });

    vapi.on('call-end', () => {
      callActive = false;
      micBtn.classList.remove('active');
      micLabel.textContent = 'Tap to speak';
      setStatus('idle', 'Call ended');
      callStatus.textContent = 'Offline';
      clearInterval(durationInterval);
    });

    vapi.on('speech-start', () => {
      setStatus('speaking', 'Alice is speaking...');
    });

    vapi.on('speech-end', () => {
      setStatus('active', 'Listening...');
    });

    vapi.on('message', (msg) => {
      if (msg.type === 'transcript' && msg.transcriptType === 'final') {
        addTranscript(msg.role, msg.transcript);
      }
    });

    vapi.on('error', (e) => {
      console.error('VAPI error:', e);
      setStatus('idle', 'Connection error — please retry');
      micBtn.classList.remove('active');
      micLabel.textContent = 'Tap to speak';
      callActive = false;
      callStatus.textContent = 'Offline';
      clearInterval(durationInterval);
    });
  }

  setStatus('connecting', 'Connecting...');
  micLabel.textContent = 'Connecting...';
  callStatus.textContent = 'Connecting';

  try {
    await vapi.start(ASSISTANT_ID);
  } catch (err) {
    console.error('Failed to start call:', err);
    setStatus('idle', 'Failed to connect — please retry');
    micLabel.textContent = 'Tap to speak';
    callStatus.textContent = 'Offline';
  }
}

async function endCall() {
  if (vapi) {
    await vapi.stop();
  }
}

micBtn.addEventListener('click', () => {
  if (!callActive) {
    startCall();
  } else {
    endCall();
  }
});
