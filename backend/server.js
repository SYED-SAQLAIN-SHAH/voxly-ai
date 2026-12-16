
const multer = require("multer");
const FormData = require("form-data");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

dotenv.config();

const app = express();

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.FRONTEND_URL
  ].filter(Boolean)
}));

app.use(express.json());


// Permanent Audio Storage

const audioDirectory = path.join(
  __dirname,
  "generated-audio"
);

const historyFile = path.join(
  __dirname,
  "history.json"
);

if (!fs.existsSync(audioDirectory)) {
  fs.mkdirSync(audioDirectory, {
    recursive: true
  });
}

if (!fs.existsSync(historyFile)) {
  fs.writeFileSync(historyFile, "[]");
}

function readHistory() {

  return JSON.parse(
    fs.readFileSync(historyFile, "utf8")
  );

}

function saveHistory(history) {

  fs.writeFileSync(
    historyFile,
    JSON.stringify(history, null, 2)
  );

}

app.use(
  "/generated-audio",
  express.static(audioDirectory)
);


const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 1
  }
});

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.send("Voxly AI Backend is Running!");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend connected successfully"
  });
});

app.get("/api/test-elevenlabs", async (req, res) => {
  try {
    if (!process.env.ELEVENLABS_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "API key is missing"
      });
    }

    const response = await axios.get(
      "https://api.elevenlabs.io/v2/voices",
      {
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY
        },
        params: {
          page_size: 10
        },
        timeout: 15000
      }
    );

    res.json({
      success: true,
      message: "ElevenLabs connected successfully!",
      voices: response.data.voices.map((voice) => ({
        name: voice.name,
        voiceId: voice.voice_id
      }))
    });

  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: "ElevenLabs connection failed",
      error: error.response?.data || error.message
    });
  }
});



// Real Voice Cloning API

app.post(
  "/api/clone-voice",
  upload.single("audio"),
  async (req, res) => {

    try {

      const { name, consent } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please enter a voice name."
        });
      }

      if (consent !== "true") {
        return res.status(400).json({
          success: false,
          message: "Voice cloning permission is required."
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload an audio recording."
        });
      }

      if (!req.file.mimetype.startsWith("audio/")) {
        return res.status(400).json({
          success: false,
          message: "Please upload a valid audio file."
        });
      }

      const formData = new FormData();

      formData.append("name", name.trim());

      formData.append(
        "description",
        "Voice created using Voxly AI"
      );

      formData.append(
        "files",
        req.file.buffer,
        {
          filename: req.file.originalname,
          contentType: req.file.mimetype
        }
      );

      const response = await axios.post(
        "https://api.elevenlabs.io/v1/voices/add",
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            "xi-api-key": process.env.ELEVENLABS_API_KEY
          },
          timeout: 120000
        }
      );

      res.json({
        success: true,
        message: "Voice created successfully!",
        voiceId: response.data.voice_id,
        requiresVerification:
          response.data.requires_verification,
        name: name.trim()
      });

    } catch (error) {

      const status = error.response?.status || 500;

      console.error("Voice cloning failed:", status);

      res.status(status).json({
        success: false,
        message:
          error.response?.data?.detail?.message ||
          "Voice cloning failed. Please try again."
      });

    }

  }
);



// Generate Real AI Speech


// Generate Speech and Save Audio History

app.post("/api/generate-speech", async (req, res) => {

  try {

    const {
      voiceId,
      voiceName = "Unknown Voice",
      text,
      stability = 0.5,
      similarity = 0.75,
      speed = 1
    } = req.body;

    if (!voiceId || typeof text !== "string" || !text.trim()) {

      return res.status(400).json({
        success: false,
        message: "Voice ID and text are required."
      });

    }

    if (text.length > 5000) {

      return res.status(400).json({
        success: false,
        message: "Maximum 5000 characters allowed."
      });

    }

    const response = await axios.post(

      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,

      {
        text: text.trim(),

        model_id: "eleven_multilingual_v2",

        voice_settings: {
          stability: stability,
          similarity_boost: similarity,
          speed: speed
        }
      },

      {
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },

        params: {
          output_format: "mp3_44100_128"
        },

        responseType: "arraybuffer",

        timeout: 120000
      }

    );

    // Create a unique filename

    const id = randomUUID();

    const fileName = `${id}.mp3`;

    const filePath = path.join(
      audioDirectory,
      fileName
    );

    const audioBuffer = Buffer.from(response.data);

    // Save MP3 permanently

    fs.writeFileSync(filePath, audioBuffer);

    // Create history record

    const historyItem = {

      id: id,

      voiceId: voiceId,

      voiceName: voiceName,

      text: text.trim(),

      fileName: fileName,

      audioUrl: `/generated-audio/${fileName}`,

      date: new Date().toISOString(),

      characters: text.length,

      stability: stability,

      similarity: similarity,

      speed: speed,

      status: "Completed"

    };

    // Save history record

    try {

      const history = readHistory();

      history.unshift(historyItem);

      saveHistory(history);

    } catch (storageError) {

      fs.unlinkSync(filePath);

      throw storageError;

    }

    // Return audio to frontend

    res.setHeader("Content-Type", "audio/mpeg");

    res.send(audioBuffer);

  } catch (error) {

    let message = "Speech generation failed.";

    if (error.response?.data) {

      try {

        const details = JSON.parse(
          Buffer.from(error.response.data).toString()
        );

        message = details.detail?.message || message;

      } catch {

        message = "ElevenLabs could not generate audio.";

      }

    }

    console.error("Speech generation error:", message);

    res.status(error.response?.status || 500).json({
      success: false,
      message: message
    });

  }

});



// Retrieve Audio History

app.get("/api/history", (req, res) => {

  try {

    const history = readHistory();

    res.json({
      success: true,
      history: history
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: "Unable to retrieve history."
    });

  }

});


// Delete Audio History

app.delete("/api/history/:id", (req, res) => {

  try {

    const history = readHistory();

    const item = history.find(
      (entry) => entry.id === req.params.id
    );

    if (!item) {

      return res.status(404).json({
        success: false,
        message: "History item not found."
      });

    }

    const filePath = path.join(
      audioDirectory,
      path.basename(item.fileName)
    );

    const updatedHistory = history.filter(
      (entry) => entry.id !== req.params.id
    );

    saveHistory(updatedHistory);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      success: true,
      message: "Audio deleted successfully."
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: "Unable to delete audio."
    });

  }

});




app.listen(PORT, "0.0.0.0", () => {
  console.log(`Voxly AI Backend running on port ${PORT}`);
});
