
const multer = require("multer");
const FormData = require("form-data");
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const OpenAI = require("openai");

dotenv.config();

const supabase = require("./supabase");

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  : null;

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

// AI Voice Training Script Generator

app.post("/api/generate-paragraph", async (req, res) => {
  try {

    if (!openai) {
      return res.status(500).json({
        success: false,
        message: "OpenAI API key is missing."
      });
    }

    const { language = "English" } = req.body;

    const allowedLanguages = [
      "English",
      "Urdu",
      "Hindi",
      "Pashto",
      "German",
      "Arabic",
      "Punjabi",
      "Spanish",
      "French"
    ];

    if (!allowedLanguages.includes(language)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported language."
      });
    }

    const topics = [
      "A beautiful mountain journey",
      "Daily life and happiness",
      "A surprising adventure",
      "Technology and the future",
      "Exploring a new city",
      "Childhood memories",
      "Nature and wildlife",
      "Dreams and ambitions",
      "An interesting travel experience",
      "A peaceful morning",
      "Friendship and kindness",
      "Learning something new",
      "An unexpected discovery",
      "Life in a small village",
      "A memorable holiday"
    ];

    const randomTopic =
      topics[Math.floor(Math.random() * topics.length)];

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",

      input: `
        Generate an original voice recording practice
        passage in ${language}.

        Topic: ${randomTopic}

        Requirements:

        - Approximately 180 to 230 words, adjusted
          for the selected language.
        - Suitable for 1 to 2 minutes of reading.
        - Use natural conversational language.
        - Include questions and statements.
        - Include varied sentence lengths.
        - Include different sounds and vocabulary.
        - Use natural punctuation and pauses.
        - Make the passage interesting and unique.
        - Use the natural script of the language.
        - Do not include headings or instructions.
        - Return only the reading passage.
      `,

      max_output_tokens: 1800,
      store: false
    });

    const paragraph = response.output_text?.trim();

    if (!paragraph) {
      throw new Error("No paragraph generated.");
    }

    res.json({
      success: true,
      paragraph: paragraph,
      language: language,
      topic: randomTopic,
      wordCount: paragraph.split(/\s+/).length
    });

  } catch (error) {

    console.error(
      "Paragraph generation failed:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Unable to generate reading paragraph."
    });

  }
});


// Test Supabase Connection

app.get("/api/test-supabase", async (req, res) => {
  try {
    const { error } = await supabase
      .from("voices")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    const { error: storageError } =
      await supabase.storage.getBucket("generated-audio");

    if (storageError) {
      throw storageError;
    }

    res.json({
      success: true,
      message: "Supabase connected successfully!",
      database: "Connected",
      storage: "Connected"
    });

  } catch (error) {
    console.error("Supabase error:", error.message);

    res.status(500).json({
      success: false,
      message: "Supabase connection failed."
    });
  }
});


// Start Backend Server

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Voxly AI Backend running on port ${PORT}`);
});
