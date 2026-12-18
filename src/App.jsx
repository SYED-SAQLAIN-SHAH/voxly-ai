import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  // Load saved voices
  const [voices, setVoices] = useState(() => {
    try {
      const saved = localStorage.getItem("voxlyVoices");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save voices to browser storage
  useEffect(() => {
    localStorage.setItem(
      "voxlyVoices",
      JSON.stringify(voices)
    );
  }, [voices]);

  // Add a new voice
  function addVoice(voice) {
    setVoices((previous) => [...previous, voice]);
  }

  // Navigate and close mobile menu
  function navigateTo(newPage) {
    setPage(newPage);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }

  // Close menu using Escape key
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const pageTitles = {
    dashboard: "Dashboard",
    clone: "Clone Voice",
    voices: "My Voices",
    generate: "Generate Speech",
    history: "History",
    settings: "Settings",
  };

  return (
    <div className="app">

      {/* Mobile Header */}
      <header className="mobile-header">

        <button
          className="mobile-menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          aria-controls="main-sidebar"
        >
          ☰
        </button>

        <div className="mobile-logo">
          🎙️ <span>Voxly AI</span>
        </div>

        <span className="mobile-page-title">
          {pageTitles[page]}
        </span>

      </header>

      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="main-sidebar"
        className={`sidebar ${menuOpen ? "mobile-open" : ""}`}
      >

        <div className="sidebar-heading">

          <div className="logo">
            🎙️ <span>Voxly AI</span>
          </div>

          <button
            className="mobile-close-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>

        </div>

        <nav>

          <button
            className={`nav-item ${page === "dashboard" ? "active" : ""}`}
            onClick={() => navigateTo("dashboard")}
          >
            🏠 Dashboard
          </button>

          <button
            className={`nav-item ${page === "clone" ? "active" : ""}`}
            onClick={() => navigateTo("clone")}
          >
            🎤 Clone Voice
          </button>

          <button
            className={`nav-item ${page === "voices" ? "active" : ""}`}
            onClick={() => navigateTo("voices")}
          >
            👤 My Voices
          </button>

          <button
            className={`nav-item ${page === "generate" ? "active" : ""}`}
            onClick={() => navigateTo("generate")}
          >
            ✨ Generate Speech
          </button>

          <button
            className={`nav-item ${page === "history" ? "active" : ""}`}
            onClick={() => navigateTo("history")}
          >
            📜 History
          </button>

        </nav>

        <div className="sidebar-bottom">

          <button
            className={`nav-item ${page === "settings" ? "active" : ""}`}
            onClick={() => navigateTo("settings")}
          >
            ⚙️ Settings
          </button>

        </div>

      </aside>

      {/* Main Content */}
      <main className="main">

        {/* Mobile Back Button */}
        {page !== "dashboard" && (
          <button
            className="mobile-back-btn"
            onClick={() => navigateTo("dashboard")}
          >
            ← Back to Dashboard
          </button>
        )}

        {page === "dashboard" && (
          <Dashboard setPage={navigateTo} />
        )}

        {page === "clone" && (
          <CloneVoice
            addVoice={addVoice}
            setPage={navigateTo}
          />
        )}

        {page === "voices" && (
          <MyVoices
            voices={voices}
            setPage={navigateTo}
          />
        )}

        {page === "generate" && (
          <GenerateSpeech voices={voices} />
        )}

        {page === "history" && <History />}

        {page === "settings" && <Settings />}

      </main>

    </div>
  );
}


/* =========================
   DASHBOARD
========================= */

function Dashboard({ setPage }) {

  return (

    <>

      <header className="header">

        <div>
          <h1>Welcome to Voxly AI 👋</h1>
          <p>Create and manage your AI voices.</p>
        </div>

        <button className="profile">
          👤
        </button>

      </header>


      <section className="hero">

        <div>

          <span className="badge">
            AI VOICE STUDIO
          </span>

          <h2>
            Create voices that
            <br />
            <span>sound real.</span>
          </h2>

          <p>
            Clone a voice and turn your text into realistic
            AI speech using powerful voice technology.
          </p>

          <button
            className="primary-btn"
            onClick={() => setPage("clone")}
          >
            🎤 Clone a New Voice
          </button>

        </div>


        <div className="voice-animation">

          <div className="mic-circle">
            🎙️
          </div>

          <div className="wave">

            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>

          </div>

        </div>

      </section>


      <section className="stats">

        <div className="stat-card">

          <div className="stat-icon">
            🎤
          </div>

          <div>
            <h3>0</h3>
            <p>My Voices</p>
          </div>

        </div>


        <div className="stat-card">

          <div className="stat-icon">
            🔊
          </div>

          <div>
            <h3>0</h3>
            <p>Generated Audio</p>
          </div>

        </div>


        <div className="stat-card">

          <div className="stat-icon">
            ⏱️
          </div>

          <div>
            <h3>0 min</h3>
            <p>Audio Generated</p>
          </div>

        </div>

      </section>


      <section className="section">

        <div className="section-header">

          <h2>Quick Actions</h2>

          <p>
            Start creating with Voxly AI
          </p>

        </div>


        <div className="action-grid">

          <div className="action-card">

            <div className="action-icon">
              🎤
            </div>

            <h3>Clone a Voice</h3>

            <p>
              Upload a voice recording and create
              your own AI voice.
            </p>

            <button onClick={() => setPage("clone")}>
              Get Started →
            </button>

          </div>


          <div className="action-card">

            <div className="action-icon">
              ✨
            </div>

            <h3>Generate Speech</h3>

            <p>
              Choose a saved voice and turn your
              text into realistic speech.
            </p>

            <button onClick={() => setPage("generate")}>
              Generate →
            </button>

          </div>


          <div className="action-card">

            <div className="action-icon">
              👤
            </div>

            <h3>My Voices</h3>

            <p>
              View and manage all your cloned
              voices in one place.
            </p>

            <button onClick={() => setPage("voices")}>
              View Voices →
            </button>

          </div>

        </div>

      </section>

    </>

  );
}


/* =========================
   CLONE VOICE
========================= */



function CloneVoice({ addVoice, setPage }) {

  const [name, setName] = useState("");
  const [audio, setAudio] = useState(null);
  const [consent, setConsent] = useState(false);

  const [mode, setMode] = useState("upload");
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mountedRef = useRef(true);
  const startedAtRef = useRef(0);

  // AI reading paragraph states

const [scriptLanguage, setScriptLanguage] = useState("English");
const [paragraph, setParagraph] = useState("");
const [paragraphLoading, setParagraphLoading] = useState(false);
const [paragraphError, setParagraphError] = useState("");
const [wordCount, setWordCount] = useState(0);
  const paragraphRequest = useRef(null);
  const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

  async function generateParagraph(language = scriptLanguage) {
    paragraphRequest.current?.abort();
    const controller = new AbortController();
    paragraphRequest.current = controller;
    setParagraphLoading(true);
    setParagraphError("");
    setParagraph("");
    setWordCount(0);
    try {
      const response = await fetch(`${apiUrl}/api/generate-paragraph`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
        signal: controller.signal
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.paragraph?.trim()) {
        throw new Error(data.message || "Paragraph generation failed.");
      }
      if (controller.signal.aborted) return;
      setParagraph(data.paragraph);
      setWordCount(data.wordCount ?? data.paragraph.trim().split(/\s+/).length);
    } catch (err) {
      if (controller.signal.aborted) return;
      setParagraphError(err.message === "Failed to fetch"
        ? "Cannot connect to backend. Check that the server is running."
        : err.message);
    } finally {
      if (!controller.signal.aborted) setParagraphLoading(false);
    }
  }

  useEffect(() => {
    if (mode !== "record") return;
    generateParagraph(scriptLanguage);
    return () => paragraphRequest.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, scriptLanguage]);

  // Clean up microphone when leaving the page

  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      clearInterval(timerRef.current);

      if (
        recorderRef.current &&
        recorderRef.current.state !== "inactive"
      ) {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }

      streamRef.current?.getTracks().forEach(
        (track) => track.stop()
      );

    };

  }, []);

  // Create audio preview

  useEffect(() => {

    if (!audio) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(audio);

    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);

  }, [audio]);

  // Format recording timer

  function formatTime(value) {

    const minutes = Math.floor(value / 60)
      .toString()
      .padStart(2, "0");

    const remainingSeconds = (value % 60)
      .toString()
      .padStart(2, "0");

    return `${minutes}:${remainingSeconds}`;

  }

  // Switch between upload and recording

  function changeMode(newMode) {

    if (recording || starting || loading || newMode === mode) return;

    setMode(newMode);
    setAudio(null);
    setSeconds(0);
    setError("");

  }

  // Start microphone recording

  async function startRecording() {

    setError("");

    if (recording || starting || loading || paragraphLoading) return;

    if (!paragraph) {
      setError("Please generate a reading passage first.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter the person's name first.");
      return;
    }

    if (!consent) {
      setError(
        "Please confirm the speaker's permission before recording."
      );
      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {

      setError(
        "Microphone recording is not supported in this browser."
      );

      return;

    }

    setStarting(true);

    try {

      const stream =
        await navigator.mediaDevices.getUserMedia({

          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            channelCount: 1
          }

        });

      if (!mountedRef.current) {
        stream.getTracks().forEach(
          (track) => track.stop()
        );
        return;
      }

      streamRef.current = stream;

      // Select a supported recording format

      const supportedFormats = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/webm",
        "audio/ogg;codecs=opus"
      ];

      const mimeType = supportedFormats.find(
        (type) => MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      chunksRef.current = [];

      setAudio(null);
      setSeconds(0);

      recorder.ondataavailable = (event) => {

        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }

      };

      recorder.onstop = () => {

        clearInterval(timerRef.current);

        stream.getTracks().forEach(
          (track) => track.stop()
        );

        streamRef.current = null;

        if (!mountedRef.current) return;

        const recordingType =
          recorder.mimeType ||
          chunksRef.current[0]?.type ||
          "audio/webm";

        const baseType = recordingType.split(";")[0];

        const extension =
          baseType.includes("mp4") ? "m4a" :
          baseType.includes("ogg") ? "ogg" :
          baseType.includes("wav") ? "wav" :
          "webm";

        const blob = new Blob(
          chunksRef.current,
          { type: baseType }
        );

        setRecording(false);

        if (blob.size === 0) {

          setError("No audio was recorded. Please try again.");
          return;

        }

        if (blob.size > 20 * 1024 * 1024) {

          setError("Recording exceeds the 20 MB limit.");
          return;

        }

        const file = new File(
          [blob],
          `voice-recording-${Date.now()}.${extension}`,
          { type: baseType }
        );

        setAudio(file);

      };

      recorder.onerror = () => {

        clearInterval(timerRef.current);

        stream.getTracks().forEach(
          (track) => track.stop()
        );

        streamRef.current = null;

        if (mountedRef.current) {
          setRecording(false);
          setError("Recording failed. Please try again.");
        }

      };

      recorder.start(1000);

      startedAtRef.current = Date.now();

      setRecording(true);

      // Live recording timer

      timerRef.current = setInterval(() => {

        const elapsed = Math.floor(
          (Date.now() - startedAtRef.current) / 1000
        );

        setSeconds(elapsed);

        // Automatically stop after 5 minutes

        if (elapsed >= 300) {

          clearInterval(timerRef.current);

          if (recorder.state !== "inactive") {
            recorder.stop();
          }

        }

      }, 250);

    } catch (err) {

      clearInterval(timerRef.current);

      streamRef.current?.getTracks().forEach(
        (track) => track.stop()
      );

      streamRef.current = null;

      if (!mountedRef.current) return;

      setRecording(false);

      if (err.name === "NotAllowedError") {

        setError(
          "Microphone permission denied. Please allow microphone access."
        );

      } else if (err.name === "NotFoundError") {

        setError(
          "No microphone found. Please connect a microphone."
        );

      } else {

        setError(
          err.message || "Unable to access your microphone."
        );

      }

    } finally {

      if (mountedRef.current) {
        setStarting(false);
      }

    }

  }

  // Stop microphone recording

  function stopRecording() {

    clearInterval(timerRef.current);

    if (
      recorderRef.current &&
      recorderRef.current.state !== "inactive"
    ) {

      recorderRef.current.stop();

    }

    streamRef.current?.getTracks().forEach(
      (track) => track.stop()
    );

  }

  // Download original audio recording

  function downloadRecording() {

    if (!previewUrl || !audio) return;

    const link = document.createElement("a");

    link.href = previewUrl;
    link.download = audio.name;

    document.body.appendChild(link);

    link.click();

    link.remove();

  }

  // Remove recording and try again

  function resetRecording() {

    setAudio(null);
    setSeconds(0);
    setError("");

  }

  // Existing ElevenLabs voice cloning functionality

  async function handleClone() {

    setError("");

    if (loading || recording || starting) return;

    if (!name.trim()) {
      setError("Please enter the person's name.");
      return;
    }

    if (!audio) {
      setError("Please upload or record an audio sample.");
      return;
    }

    if (audio.size > 20 * 1024 * 1024) {
      setError("Audio file must be smaller than 20 MB.");
      return;
    }

    if (!consent) {
      setError("Please tick the permission checkbox.");
      return;
    }

    setLoading(true);

    try {

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("audio", audio);
      formData.append("consent", String(consent));

      const response = await fetch(
        `${apiUrl}/api/clone-voice`,
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {

        throw new Error(
          data.message || "Voice cloning failed."
        );

      }

      if (!data.voiceId) {
        throw new Error("No Voice ID was returned.");
      }

      const newVoice = {

        id: Date.now().toString(),

        name: name.trim(),

        fileName: audio.name,

        language: "Multilingual",

        date: new Date().toLocaleDateString(),

        voiceId: data.voiceId,

        source: mode === "record"
          ? "Microphone Recording"
          : "Uploaded Audio",

        requiresVerification:
          Boolean(data.requiresVerification),

        status: data.requiresVerification
          ? "Verification Required"
          : "Cloned"

      };

      addVoice(newVoice);

      alert(
        data.requiresVerification
          ? "Voice created. ElevenLabs verification is required."
          : "Your AI voice has been cloned successfully!"
      );

      setPage("voices");

    } catch (err) {

      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to backend. Make sure port 5000 is running."
          : err.message
      );

    } finally {

      setLoading(false);

    }

  }

  return (

    <div className="page">

      <div className="page-header">

        <div>

          <span className="section-badge">
            AI VOICE CLONING
          </span>

          <h1>Clone a New Voice</h1>

          <p>
            Upload an audio file or record a voice
            directly from your microphone.
          </p>

        </div>

      </div>

      <div className="settings-card">

        <label>Person's Name</label>

        <input
          type="text"
          placeholder="Enter person's name"
          value={name}
          disabled={loading || recording || starting}
          onChange={(e) => setName(e.target.value)}
        />

        {/* Permission Checkbox */}

        <label className="record-consent">

          <input
            type="checkbox"
            checked={consent}
            disabled={loading || recording || starting}
            onChange={(e) =>
              setConsent(e.target.checked)
            }
          />

          <span>
            I confirm that I own this voice or
            have explicit permission from the speaker
            to record and clone it.
          </span>

        </label>

        {/* Recording Mode Selection */}

        <div className="record-mode-tabs">

          <button
            type="button"
            className={
              mode === "upload"
                ? "record-mode-btn active"
                : "record-mode-btn"
            }
            disabled={loading || recording || starting}
            onClick={() => changeMode("upload")}
          >

            📁 Upload Audio

          </button>

          <button
            type="button"
            className={
              mode === "record"
                ? "record-mode-btn active"
                : "record-mode-btn"
            }
            disabled={loading || recording || starting}
            onClick={() => changeMode("record")}
          >

            🎙️ Record Voice

          </button>

        </div>

        {/* Upload Audio Mode */}

        {mode === "upload" && (

          <div className="upload-record-section">

            <label>Upload Voice Recording</label>

            <input
              type="file"
              accept="audio/*"
              disabled={loading}
              onChange={(e) => {
                setAudio(e.target.files[0] || null);
                setError("");
              }}
            />

            <p className="record-hint">
              Upload a clear voice sample.
              Maximum file size: 20 MB.
            </p>

          </div>

        )}

        {/* Live Recording Mode */}

        {mode === "record" && (

          <>
          <div className="ai-script-card">
            <div className="ai-script-header">
              <span className="ai-script-badge">✨ AI GENERATED</span>
              <h3>Voice Training Script</h3>
              <p>Read the passage below in your natural voice.</p>
            </div>
            <div className="script-options">
              <div className="script-language">
                <label htmlFor="script-language">Reading Language</label>
                <select id="script-language" value={scriptLanguage}
                  disabled={recording || starting || loading || paragraphLoading || !!audio}
                  onChange={(e) => setScriptLanguage(e.target.value)}>
                  {["English", "Urdu", "Hindi", "Pashto", "Punjabi", "German", "Arabic", "Spanish", "French"].map(language => (
                    <option key={language} value={language}>{language}</option>
                  ))}
                </select>
              </div>
              <div className="script-duration">⏱ 1–2 Minutes</div>
            </div>
            {paragraphLoading ? (
              <div className="script-loading" role="status">
                <div className="clone-spinner"></div>
                <p>AI is preparing your reading passage...</p>
              </div>
            ) : paragraphError ? (
              <div className="clone-error" role="alert">{paragraphError}</div>
            ) : (
              <div className="script-reading-box">
                <div className="script-reading-header">
                  <span>READ ALOUD</span><span>{wordCount} words</span>
                </div>
                <div className="script-paragraph" dir="auto">{paragraph || "Generate a reading passage to begin."}</div>
              </div>
            )}
            <button type="button" className="regenerate-script-btn"
              disabled={paragraphLoading || recording || starting || loading || !!audio}
              onClick={() => generateParagraph()}>
              {paragraphLoading ? "⏳ Generating..." : "🔄 Generate New Paragraph"}
            </button>
            <div className="script-tip">💡 Speak clearly, take natural pauses and maintain a consistent distance from your microphone.</div>
          </div>
          <div className="microphone-card">

            <div
              className={
                recording
                  ? "microphone-circle recording"
                  : "microphone-circle"
              }
            >

              🎙️

            </div>

            <div className="recording-status">

              {recording ? (

                <>
                  <span className="recording-dot"></span>
                  Recording in progress
                </>

              ) : audio ? (

                "Recording completed"

              ) : starting ? (

                "Requesting microphone access..."

              ) : (

                "Ready to record"

              )}

            </div>

            <div className="recording-timer">

              {formatTime(seconds)}

            </div>

            {/* Animated Recording Wave */}

            <div
              className={
                recording
                  ? "recording-wave active"
                  : "recording-wave"
              }
            >

              {Array.from(
                { length: 25 },
                (_, index) => (

                  <span
                    key={index}
                    style={{
                      animationDelay:
                        `${index * 0.07}s`,
                      height:
                        `${10 + ((index * 17) % 35)}px`
                    }}
                  />

                )
              )}

            </div>

            <div className="recording-controls">

              {!recording && !audio && (

                <button
                  type="button"
                  className="start-record-btn"
                  onClick={startRecording}
                  disabled={loading || starting || paragraphLoading || !paragraph}
                >

                  {starting
                    ? "Requesting Access..."
                    : "🎙️ Start Recording"}

                </button>

              )}

              {recording && (

                <button
                  type="button"
                  className="stop-record-btn"
                  onClick={stopRecording}
                >

                  ■ Stop Recording

                </button>

              )}

              {!recording && audio && (

                <button
                  type="button"
                  className="start-record-btn"
                  onClick={resetRecording}
                  disabled={loading}
                >

                  ↻ Record Again

                </button>

              )}

            </div>

            <p className="record-hint">

              Record 1–2 minutes of clear speech
              for better voice cloning results.

            </p>

            <p className="record-hint">

              Maximum recording time: 5 minutes.

            </p>

          </div>
          </>

        )}

        {/* Audio Preview */}

        {audio && previewUrl && !recording && (

          <div className="recorded-audio-preview">

            <h3>🎧 Audio Preview</h3>

            <p className="recorded-file-name">

              {audio.name}

            </p>

            <audio
              controls
              src={previewUrl}
            />

            <div className="recorded-audio-meta">

              <span>

                File size:{" "}
                {(audio.size / (1024 * 1024)).toFixed(2)}
                {" "}MB

              </span>

              {mode === "record" && (

                <span>

                  Duration: {formatTime(seconds)}

                </span>

              )}

            </div>

            <button
              type="button"
              className="secondary-btn"
              onClick={downloadRecording}
            >

              ↓ Download Original Audio

            </button>

          </div>

        )}

        {/* Error Message */}

        {error && (

          <div className="clone-error">

            ⚠️ {error}

          </div>

        )}

        {/* Cloning Progress */}

        {loading && (

          <div className="clone-loading">

            <div className="clone-spinner"></div>

            <div>

              <strong>Creating your AI voice...</strong>

              <p>

                ElevenLabs is processing your recording.
                Please wait.

              </p>

            </div>

          </div>

        )}

        {/* Clone Voice Button */}

        <button
          type="button"
          className="save-settings-btn"
          onClick={handleClone}
          disabled={
            loading ||
            recording ||
            starting ||
            !audio ||
            !consent ||
            !name.trim()
          }
        >

          {loading
            ? "⏳ Cloning Voice..."
            : "✨ Clone Voice"}

        </button>

      </div>

    </div>

  );

}



/* =========================
   MY VOICES
========================= */


function MyVoices({ voices = [], setPage }) {

  return (

    <div>

      <header className="page-header">

        <span className="badge">
          VOICE LIBRARY
        </span>

        <h1>My Voices</h1>

        <p>Manage your cloned AI voices.</p>

      </header>

      <div className="voices-toolbar">

        <div>
          <strong>
            {voices.length} Voices
          </strong>

          <span>
            Your voice collection
          </span>
        </div>

        <button
          className="primary-btn"
          onClick={() => setPage("clone")}
        >
          + Clone New Voice
        </button>

      </div>

      {voices.length === 0 && (
        <div className="settings-card">
          <h2>No saved voices yet</h2>

          <p>
            Upload a voice recording to create
            your first voice profile.
          </p>

          <button
            className="primary-btn"
            onClick={() => setPage("clone")}
          >
            + Clone New Voice
          </button>
        </div>
      )}

      <div className="voices-grid">

        {voices.map((voice) => (

          <div className="voice-card" key={voice.id}>

            <div className="voice-card-top">

              <div className="voice-avatar">
                🎙️
              </div>

              <button
                className="more-button"
                onClick={() => alert(voice.name)}
              >
                ⋮
              </button>

            </div>

            <h3>
              {voice.name}
            </h3>

            <p className="voice-status">
              ● {voice.voiceId ? "Cloned Voice" : "Demo Voice"}
            </p>

            <div className="voice-details">

              <span>
                🌐 {voice.language}
              </span>

              <span>
                🕒 {voice.date}
              </span>

            </div>

            <p>
              📁 {voice.fileName}
            </p>

            <div className="voice-actions">

              <button
                className="use-voice-button"
                onClick={() => setPage("generate")}
              >
                ▶ Use Voice
              </button>

              <button
                className="secondary-button"
                onClick={() =>
                  alert(
                    `Name: ${voice.name}\nFile: ${voice.fileName}\nVoice ID: ${voice.voiceId || "Not connected"}`
                  )
                }
              >
                Details
              </button>

            </div>

          </div>

        ))}

      </div>

    </div>

  );
}



/* =========================
   GENERATE SPEECH
========================= */



function GenerateSpeech({ voices = [] }) {

  const [selectedVoice, setSelectedVoice] = useState("");
  const [text, setText] = useState("");

  const [stability, setStability] = useState(50);
  const [similarity, setSimilarity] = useState(75);
  const [speed, setSpeed] = useState(100);

  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [audioName, setAudioName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  async function handleGenerate() {

    setError("");

    if (loading) return;

    if (!selectedVoice) {
      setError("Please select a voice.");
      return;
    }

    if (!text.trim()) {
      setError("Please enter some text.");
      return;
    }

    const voice = voices.find(
      (v) => String(v.id) === selectedVoice
    );

    if (!voice || !voice.voiceId) {
      setError(
        "This is a demo voice. Please clone a real voice first."
      );
      return;
    }

    if (voice.requiresVerification) {
      setError(
        "Please complete voice verification in ElevenLabs first."
      );
      return;
    }

    setLoading(true);
    setAudioUrl("");

    try {

      const response = await fetch(
        "http://localhost:5000/api/generate-speech",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({

          voiceId: voice.voiceId,

          voiceName: voice.name,

          text: text,

            stability: stability / 100,

            similarity: similarity / 100,

            speed: speed / 100

          })
        }
      );

      if (!response.ok) {

        const data = await response.json();

        throw new Error(
          data.message || "Speech generation failed."
        );

      }

      const audioBlob = await response.blob();

      if (!audioBlob.type.startsWith("audio/")) {
        throw new Error("Invalid audio response.");
      }

      const url = URL.createObjectURL(audioBlob);

      setAudioUrl(url);
      setAudioName(voice.name);

    } catch (err) {

      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to backend. Check port 5000."
          : err.message
      );

    } finally {

      setLoading(false);

    }
  }

  function handleDownload() {

    if (!audioUrl) return;

    const link = document.createElement("a");

    link.href = audioUrl;

    link.download = `voxly-${audioName}.mp3`;

    document.body.appendChild(link);

    link.click();

    link.remove();

  }

  return (

    <div>

      <header className="page-header">

        <span className="badge">
          AI SPEECH
        </span>

        <h1>Generate Speech</h1>

        <p>
          Choose a voice and turn your text
          into realistic AI speech.
        </p>

      </header>

      <div className="generate-layout">

        <div className="generate-card">

          <div className="form-section">

            <label>Select Voice</label>

            <select
              value={selectedVoice}
              disabled={loading}
              onChange={(e) =>
                setSelectedVoice(e.target.value)
              }
            >

              <option value="">
                Choose a voice...
              </option>

              {voices.map((voice) => (

                <option
                  key={voice.id}
                  value={voice.id}
                  disabled={
                    !voice.voiceId ||
                    voice.requiresVerification
                  }
                >

                  🎙️ {voice.name}

                  {!voice.voiceId
                    ? " (Demo)"
                    : voice.requiresVerification
                    ? " (Verification Required)"
                    : ""}

                </option>

              ))}

            </select>

          </div>

          <div className="form-section">

            <div className="text-label-row">

              <label>Your Text</label>

              <span>
                {text.length} / 5000 characters
              </span>

            </div>

            <textarea
              value={text}
              disabled={loading}
              onChange={(e) =>
                setText(e.target.value)
              }
              placeholder="Type something you want your AI voice to say..."
              rows="9"
              maxLength={5000}
              dir="auto"
            />

          </div>

          <div className="voice-settings">

            <h3>Voice Settings</h3>

            <div className="setting">

              <div className="setting-header">

                <span>Stability</span>

                <span>{stability}%</span>

              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={stability}
                disabled={loading}
                onChange={(e) =>
                  setStability(Number(e.target.value))
                }
              />

            </div>

            <div className="setting">

              <div className="setting-header">

                <span>Similarity</span>

                <span>{similarity}%</span>

              </div>

              <input
                type="range"
                min="0"
                max="100"
                value={similarity}
                disabled={loading}
                onChange={(e) =>
                  setSimilarity(Number(e.target.value))
                }
              />

            </div>

            <div className="setting">

              <div className="setting-header">

                <span>Speed</span>

                <span>{speed}%</span>

              </div>

              <input
                type="range"
                min="70"
                max="120"
                value={speed}
                disabled={loading}
                onChange={(e) =>
                  setSpeed(Number(e.target.value))
                }
              />

            </div>

          </div>

          {error && (

            <div className="clone-error">
              ⚠️ {error}
            </div>

          )}

          {loading && (

            <div className="clone-loading">

              <div className="clone-spinner"></div>

              <div>

                <strong>Generating your speech...</strong>

                <p>Please wait for ElevenLabs.</p>

              </div>

            </div>

          )}

          <button
            className="primary-btn generate-button"
            onClick={handleGenerate}
            disabled={loading}
          >

            {loading
              ? "⏳ Generating Speech..."
              : "✨ Generate Speech"}

          </button>

        </div>

        <div className="preview-card">

          <div className="preview-icon">
            🔊
          </div>

          <h3>Audio Preview</h3>

          <p>

            {audioUrl
              ? "Your AI speech is ready!"
              : "Your generated speech will appear here."}

          </p>

          {audioUrl ? (

            <div className="real-audio-player">

              <p>🎙️ {audioName}</p>

              <audio
                key={audioUrl}
                controls
                src={audioUrl}
                style={{ width: "100%" }}
              />

            </div>

          ) : (

            <div className="audio-placeholder">

              <div className="audio-play">
                ▶
              </div>

              <div className="audio-wave">

                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>

              </div>

              <div className="audio-time">
                0:00 / 0:00
              </div>

            </div>

          )}

          <button
            className="download-button"
            disabled={!audioUrl || loading}
            onClick={handleDownload}
          >

            ⬇ Download Audio

          </button>

        </div>

      </div>

    </div>

  );
}

/* =========================
   HISTORY
========================= */


function History() {

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [playingId, setPlayingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const API_URL = "http://localhost:5000";

  // Load saved audio history

  async function loadHistory() {

    setLoading(true);
    setError("");

    try {

      const response = await fetch(
        `${API_URL}/api/history`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load history."
        );
      }

      setHistory(data.history);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }

  useEffect(() => {
    loadHistory();
  }, []);

  // Download saved audio

  async function handleDownload(item) {

    setError("");

    try {

      const response = await fetch(
        `${API_URL}${item.audioUrl}`
      );

      if (!response.ok) {
        throw new Error("Unable to download audio.");
      }

      const blob = await response.blob();

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = `voxly-${item.voiceName}-${item.id}.mp3`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

    } catch (err) {

      setError(err.message);

    }

  }

  // Delete saved audio

  async function handleDelete(item) {

    if (deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this audio?"
    );

    if (!confirmed) return;

    setDeletingId(item.id);
    setError("");

    try {

      const response = await fetch(
        `${API_URL}/api/history/${item.id}`,
        {
          method: "DELETE"
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to delete audio."
        );
      }

      setHistory((previous) =>
        previous.filter(
          (entry) => entry.id !== item.id
        )
      );

      if (playingId === item.id) {
        setPlayingId(null);
      }

    } catch (err) {

      setError(err.message);

    } finally {

      setDeletingId(null);

    }

  }

  // Search recordings

  const filteredHistory = history.filter((item) => {

    const query = search.toLowerCase().trim();

    return (
      (item.voiceName || "")
        .toLowerCase()
        .includes(query) ||

      (item.text || "")
        .toLowerCase()
        .includes(query)
    );

  });

  // Calculate statistics

  const totalCharacters = history.reduce(
    (total, item) =>
      total + (Number(item.characters) || 0),
    0
  );

  const completedCount = history.filter(
    (item) => item.status === "Completed"
  ).length;

  return (

    <div className="page">

      <div className="page-header">

        <div>

          <span className="section-badge">
            AUDIO HISTORY
          </span>

          <h1>Generation History</h1>

          <p>
            View and manage your previously
            generated audio.
          </p>

        </div>

        <button
          className="secondary-btn"
          onClick={loadHistory}
          disabled={loading || Boolean(deletingId)}
        >
          ↻ Refresh
        </button>

      </div>

      {/* History Statistics */}

      <div className="history-stats">

        <div className="history-stat-card">

          <span className="history-stat-icon">
            🎧
          </span>

          <p>Total Audios</p>

          <h2>{history.length}</h2>

        </div>

        <div className="history-stat-card">

          <span className="history-stat-icon">
            📝
          </span>

          <p>Total Characters</p>

          <h2>
            {totalCharacters.toLocaleString()}
          </h2>

        </div>

        <div className="history-stat-card">

          <span className="history-stat-icon">
            ✓
          </span>

          <p>Completed</p>

          <h2>{completedCount}</h2>

        </div>

      </div>

      {/* Search Bar */}

      <div className="history-search">

        <span>🔍</span>

        <input
          type="text"
          placeholder="Search by voice name or text..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
        />

        {search && (

          <button
            className="secondary-btn"
            onClick={() => setSearch("")}
          >
            Clear
          </button>

        )}

      </div>

      {/* Error Message */}

      {error && (

        <div className="clone-error">
          ⚠️ {error}
        </div>

      )}

      {/* Loading State */}

      {loading && (

        <div className="clone-loading">

          <div className="clone-spinner"></div>

          <div>

            <strong>Loading audio history...</strong>

            <p>
              Retrieving your saved recordings.
            </p>

          </div>

        </div>

      )}

      {/* Empty History */}

      {!loading && !error && history.length === 0 && (

        <div className="history-empty">

          <div className="history-empty-icon">
            🎧
          </div>

          <h2>No audio history yet</h2>

          <p>
            Generate your first AI speech and
            it will automatically appear here.
          </p>

        </div>

      )}

      {/* No Search Results */}

      {!loading &&
        history.length > 0 &&
        filteredHistory.length === 0 && (

          <div className="history-empty">

            <h2>No matching recordings</h2>

            <p>Try searching for another voice or text.</p>

          </div>

      )}

      {/* Real Audio History */}

      {!loading && (

        <div className="history-list">

          {filteredHistory.map((item) => (

            <div
              className="history-card"
              key={item.id}
            >

              <button
                type="button"
                className="history-play"
                aria-label="Toggle audio player"
                onClick={() =>
                  setPlayingId(
                    playingId === item.id
                      ? null
                      : item.id
                  )
                }
              >

                {playingId === item.id ? "■" : "▶"}

              </button>

              <div className="history-info">

                <h3>
                  {item.voiceName || "Unknown Voice"}
                </h3>

                <p className="history-text" dir="auto">
                  {item.text}
                </p>

                <div className="history-meta">

                  <span>
                    🎤 {item.voiceName}
                  </span>

                  <span>
                    📝 {item.characters} characters
                  </span>

                  <span>
                    📅 {new Date(item.date).toLocaleString()}
                  </span>

                  <span className="history-status">
                    ✓ {item.status}
                  </span>

                </div>

                {playingId === item.id && (

                  <div className="history-audio-player">

                    <audio
                      controls
                      autoPlay
                      src={`${API_URL}${item.audioUrl}`}
                      onError={() =>
                        setError("Unable to play this audio.")
                      }
                    />

                  </div>

                )}

              </div>

              <div className="history-actions">

                <button
                  className="secondary-btn"
                  onClick={() =>
                    setPlayingId(
                      playingId === item.id
                        ? null
                        : item.id
                    )
                  }
                >

                  {playingId === item.id
                    ? "■ Stop"
                    : "▶ Play"}

                </button>

                <button
                  className="secondary-btn"
                  onClick={() => handleDownload(item)}
                >
                  ↓ Download
                </button>

                <button
                  className="history-delete-btn"
                  disabled={Boolean(deletingId)}
                  onClick={() => handleDelete(item)}
                >

                  {deletingId === item.id
                    ? "Deleting..."
                    : "🗑 Delete"}

                </button>

              </div>

            </div>

          ))}

        </div>

      )}

    </div>

  );

}



function Settings() {
  const [stability, setStability] = useState(50);
  const [similarity, setSimilarity] = useState(75);
  const [speed, setSpeed] = useState(100);

  return (
    <div className="page">

      <div className="page-header">
        <div>
          <span className="section-badge">
            PREFERENCES
          </span>

          <h1>Settings</h1>

          <p>Manage your voice studio preferences.</p>
        </div>
      </div>

      <div className="settings-container">

        <div className="settings-card">
          <h2>Application Information</h2>

          <label>Application Name</label>

          <input
            type="text"
            value="Voxly AI"
            readOnly
          />

          <label>Version</label>

          <input
            type="text"
            value="1.0.0"
            readOnly
          />
        </div>

        <div className="settings-card">

          <div className="settings-heading">
            <h2>ElevenLabs Integration</h2>

            <span className="connection-status">
              Not Connected
            </span>
          </div>

          <p>
            Connect Voxly AI to ElevenLabs for
            voice cloning and speech generation.
          </p>

          <div className="api-notice">
            API connection coming soon.
          </div>

        </div>

        <div className="settings-card">

          <h2>Default Voice Settings</h2>

          <label>
            Stability: {stability}%
          </label>

          <input
            type="range"
            min="0"
            max="100"
            value={stability}
            onChange={(e) =>
              setStability(Number(e.target.value))
            }
          />

          <label>
            Similarity: {similarity}%
          </label>

          <input
            type="range"
            min="0"
            max="100"
            value={similarity}
            onChange={(e) =>
              setSimilarity(Number(e.target.value))
            }
          />

          <label>
            Speed: {speed}%
          </label>

          <input
            type="range"
            min="70"
            max="120"
            value={speed}
            onChange={(e) =>
              setSpeed(Number(e.target.value))
            }
          />

        </div>

        <div className="settings-card">

          <h2>Appearance</h2>

          <div className="appearance-row">
            <span>🌙 Dark Mode</span>
            <span>Enabled</span>
          </div>

        </div>

        <button
          className="save-settings-btn"
          onClick={() =>
            alert("Settings preview updated!")
          }
        >
          Save Settings
        </button>

      </div>
    </div>
  );
}


export default App;






