
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const FormData = require("form-data");
const axios = require("axios");
const { randomUUID } = require("crypto");
const OpenAI = require("openai");

require("dotenv").config();

const supabase = require("./supabase");

const app = express();

const PORT = process.env.PORT || 5000;
const ON_VERCEL = Boolean(process.env.VERCEL);
const MAX_AUDIO = 4_000_000;

// Approved anonymous sessions for online access

const allowedUsers = new Set(
  (process.env.ALLOWED_USER_IDS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean)
);

// OpenAI configuration

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 45000,
      maxRetries: 0
    })
  : null;

const languages = [
  "English",
  "Urdu",
  "Hindi",
  "Pashto",
  "Punjabi",
  "German",
  "Arabic",
  "Spanish",
  "French"
];

const formats = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/aac": "aac",
  "audio/flac": "flac"
};


// ====================================
// CORS AND EXPRESS CONFIGURATION
// ====================================

app.use(cors({
  origin: [
    "http://localhost:5173",
    process.env.FRONTEND_URL?.replace(/\/$/, "")
  ].filter(Boolean)
}));

app.use(express.json({
  limit: "64kb"
}));

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});


// ====================================
// AUDIO UPLOAD CONFIGURATION
// ====================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_AUDIO,
    files: 1,
    fields: 8,
    fieldSize: 16000
  }
});


// ====================================
// HELPER FUNCTIONS
// ====================================

function fail(status, message) {
  return Object.assign(
    new Error(message),
    { publicStatus: status }
  );
}

function unwrap(result) {
  if (result.error) {
    throw result.error;
  }

  return result.data;
}

const route = fn => (req, res, next) =>
  Promise.resolve(
    fn(req, res, next)
  ).catch(next);


// ====================================
// ANONYMOUS SESSION VERIFICATION
// ====================================

const authenticate = route(
  async (req, res, next) => {

    const token = req
      .get("Authorization")
      ?.match(/^Bearer (\S+)$/i)?.[1];

    if (!token) {
      throw fail(401, "Missing secure session.");
    }

    const { data, error } =
      await supabase.auth.getUser(token);

    if (error || !data.user) {
      throw fail(
        401,
        "Invalid or expired session."
      );
    }

    req.user = data.user;

    next();
  }
);

function allowTester(req, res, next) {

  if (ON_VERCEL && allowedUsers.size === 0) {
    return next(
      fail(503, "Online access has not been configured.")
    );
  }

  if (
    allowedUsers.size &&
    !allowedUsers.has(req.user.id)
  ) {
    return next(
      fail(403, "This browser has not been approved.")
    );
  }

  next();
}


// ====================================
// DAILY USAGE LIMITS
// ====================================

async function reserve(userId, operation) {

  const allowed = unwrap(
    await supabase.rpc("voxly_reserve_usage", {
      p_user: userId,
      p_operation: operation
    })
  );

  if (allowed !== true) {
    throw fail(429, "Daily usage limit reached.");
  }
}


// ====================================
// SUPABASE AUDIO STORAGE
// ====================================

async function storeAudio(
  bucket,
  filePath,
  buffer,
  contentType
) {

  unwrap(
    await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType,
        upsert: false
      })
  );
}

async function signAudio(
  bucket,
  filePath,
  filename
) {

  if (!filePath) return null;

  const options = filename
    ? { download: filename }
    : {};

  const data = unwrap(
    await supabase.storage
      .from(bucket)
      .createSignedUrl(
        filePath,
        900,
        options
      )
  );

  return data.signedUrl;
}

async function removeAudio(bucket, filePath) {
  if (filePath) {
    unwrap(
      await supabase.storage
        .from(bucket)
        .remove([filePath])
    );
  }
}

function safeName(value) {
  return String(value)
    .replace(/[^\p{L}\p{N}._-]+/gu, "-")
    .slice(0, 80) || "voice";
}


// ====================================
// ELEVENLABS SPEECH GENERATION
// ====================================

async function speak(
  voiceId,
  text,
  stability = 0.5,
  similarity = 0.75,
  speed = 1
) {

  if (!process.env.ELEVENLABS_API_KEY) {
    throw fail(503, "ElevenLabs is not configured.");
  }

  const response = await axios.post(

    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,

    {
      text,

      model_id: "eleven_multilingual_v2",

      voice_settings: {
        stability,
        similarity_boost: similarity,
        speed
      }
    },

    {
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        Accept: "audio/mpeg"
      },

      params: {
        output_format: "mp3_44100_128"
      },

      responseType: "arraybuffer",
      timeout: 75000
    }
  );

  return Buffer.from(response.data);
}


// ====================================
// BACKEND HEALTH CHECK
// ====================================

app.get("/", (req, res) => {
  res.send("Voxly AI Backend is Running!");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend connected successfully"
  });
});


// ====================================
// LOCAL CONNECTION TESTS
// ====================================

if (!ON_VERCEL) {

  app.get(
    "/api/test-supabase",

    route(async (req, res) => {

      unwrap(
        await supabase
          .from("voices")
          .select("id")
          .limit(1)
      );

      for (const bucket of [
        "original-voices",
        "cloned-voices",
        "generated-audio"
      ]) {

        const info = unwrap(
          await supabase.storage.getBucket(bucket)
        );

        if (info.public) {
          throw fail(
            500,
            `Make ${bucket} private.`
          );
        }
      }

      res.json({
        success: true,
        database: "Connected",
        storage: "Connected"
      });

    })
  );

  app.get(
    "/api/test-elevenlabs",

    route(async (req, res) => {

      const response = await axios.get(
        "https://api.elevenlabs.io/v2/voices",
        {
          headers: {
            "xi-api-key":
              process.env.ELEVENLABS_API_KEY
          },

          params: {
            page_size: 10
          },

          timeout: 15000
        }
      );

      res.json({
        success: true,

        voices: response.data.voices.map(v => ({
          name: v.name,
          voiceId: v.voice_id
        }))
      });

    })
  );
}


// ====================================
// SESSION INFORMATION
// ====================================

app.get(
  "/api/session",
  authenticate,

  (req, res) => {
    res.json({
      success: true,
      userId: req.user.id
    });
  }
);

// Protect all remaining API endpoints

app.use("/api", authenticate, allowTester);


// ====================================
// CLONE VOICE AND SAVE ORIGINAL AUDIO
// ====================================

app.post(
  "/api/clone-voice",

  upload.single("audio"),

  route(async (req, res) => {

    const {
      name,
      consent,
      language,
      source,
      readingParagraph,
      durationSeconds
    } = req.body;

    const cleanName =
      typeof name === "string"
        ? name.trim()
        : "";

    if (!cleanName || cleanName.length > 100) {
      throw fail(
        400,
        "Enter a name (1–100 characters)."
      );
    }

    if (consent !== "true") {
      throw fail(
        400,
        "Explicit permission to record, store and clone is required."
      );
    }

    if (!req.file?.size) {
      throw fail(
        400,
        "Upload or record an audio sample."
      );
    }

    const mime = req.file.mimetype
      .split(";")[0]
      .toLowerCase();

    const ext = formats[mime];

    if (!ext) {
      throw fail(
        400,
        "Unsupported audio format. Try MP3, WAV, M4A or WebM."
      );
    }

    if (!process.env.ELEVENLABS_API_KEY) {
      throw fail(
        503,
        "ElevenLabs is not configured."
      );
    }

    await reserve(req.user.id, "clone");

    const id = randomUUID();

    const originalPath =
      `${req.user.id}/${id}.${ext}`;

    const samplePath =
      `${req.user.id}/${id}.mp3`;

    const filename =
      `${safeName(cleanName)}-original.${ext}`;

    let voiceId;
    let clonedPath = null;
    let saved = false;
    let originalStored = false;
    let requiresVerification = false;
    let warning = null;

    try {

      // Save original recording

      await storeAudio(
        "original-voices",
        originalPath,
        req.file.buffer,
        mime
      );

      originalStored = true;


      // Send original recording to ElevenLabs

      const form = new FormData();

      form.append("name", cleanName);

      form.append(
        "description",
        "Consent-based Voxly AI voice profile"
      );

      form.append(
        "files",
        req.file.buffer,
        {
          filename,
          contentType: mime
        }
      );

      const response = await axios.post(

        "https://api.elevenlabs.io/v1/voices/add",

        form,

        {
          headers: {
            ...form.getHeaders(),

            "xi-api-key":
              process.env.ELEVENLABS_API_KEY
          },

          timeout: 75000
        }
      );

      voiceId = response.data.voice_id;

      if (!voiceId) {
        throw fail(
          502,
          "ElevenLabs did not return a voice ID."
        );
      }

      requiresVerification = Boolean(
        response.data.requires_verification
      );


      // Generate cloned voice sample

      if (!requiresVerification) {

        try {

          const sample = await speak(
            voiceId,

            "Hello! This is a sample of my AI-generated voice. Welcome to Voxly AI."
          );

          await storeAudio(
            "cloned-voices",
            samplePath,
            sample,
            "audio/mpeg"
          );

          clonedPath = samplePath;

        } catch {

          warning =
            "Voice created, but the sample could not be saved. Retry the sample later.";

        }
      }


      // Save voice profile in Supabase

      const duration = Number(durationSeconds);

      const status = requiresVerification

        ? "Verification Required"

        : clonedPath

        ? "Cloned"

        : "Sample Pending";

      const row = {

        id,

        user_id: req.user.id,

        name: cleanName,

        voice_id: voiceId,

        language: languages.includes(language)
          ? language
          : "Multilingual",

        source: source === "Microphone Recording"
          ? source
          : "Uploaded Audio",

        original_audio_path: originalPath,

        original_file_name: filename,

        original_mime_type: mime,

        cloned_audio_path: clonedPath,

        reading_paragraph:
          typeof readingParagraph === "string"
            ? readingParagraph.slice(0, 12000)
            : null,

        duration_seconds:
          durationSeconds &&
          Number.isInteger(duration) &&
          duration >= 0 &&
          duration <= 300

            ? duration
            : null,

        consent_given: true,

        consent_at: new Date().toISOString(),

        requires_verification:
          requiresVerification,

        status
      };

      unwrap(
        await supabase
          .from("voices")
          .insert(row)
      );

      saved = true;

      res.json({
        success: true,
        id,
        name: cleanName,
        voiceId,
        requiresVerification,
        status,
        warning,
        fileName: filename
      });

    } catch (error) {

      // Clean up incomplete clones if saving fails

      if (!saved) {

        const cleanup = [];

        if (originalStored) {
          cleanup.push(
            removeAudio(
              "original-voices",
              originalPath
            )
          );
        }

        if (clonedPath) {
          cleanup.push(
            removeAudio(
              "cloned-voices",
              clonedPath
            )
          );
        }

        if (voiceId) {
          cleanup.push(

            axios.delete(

              `https://api.elevenlabs.io/v1/voices/${encodeURIComponent(voiceId)}`,

              {
                headers: {
                  "xi-api-key":
                    process.env.ELEVENLABS_API_KEY
                },

                timeout: 10000
              }
            )
          );
        }

        const results =
          await Promise.allSettled(cleanup);

        if (
          results.some(
            r => r.status === "rejected"
          )
        ) {
          console.error(
            "Clone cleanup incomplete:",
            id
          );
        }
      }

      throw error;

    }
  })
);


// ====================================
// VOICE LIBRARY AND DOWNLOAD LINKS
// ====================================

async function voiceView(v) {

  const clonedFile =
    `${safeName(v.name)}-cloned.mp3`;

  const [
    originalUrl,
    originalDownloadUrl,
    clonedUrl,
    clonedDownloadUrl

  ] = await Promise.all([

    signAudio(
      "original-voices",
      v.original_audio_path
    ),

    signAudio(
      "original-voices",
      v.original_audio_path,
      v.original_file_name
    ),

    signAudio(
      "cloned-voices",
      v.cloned_audio_path
    ),

    signAudio(
      "cloned-voices",
      v.cloned_audio_path,
      clonedFile
    )

  ]);

  return {

    id: v.id,

    name: v.name,

    voiceId: v.voice_id,

    language: v.language,

    source: v.source,

    fileName: v.original_file_name,

    date: v.created_at,

    requiresVerification:
      v.requires_verification,

    status: v.status,

    originalUrl,

    originalDownloadUrl,

    clonedUrl,

    clonedDownloadUrl,

    durationSeconds: v.duration_seconds,

    readingParagraph: v.reading_paragraph

  };
}


// ====================================
// GET ALL SAVED VOICES
// ====================================

app.get(

  "/api/voices",

  route(async (req, res) => {

    const rows = unwrap(

      await supabase
        .from("voices")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", {
          ascending: false
        })
        .limit(100)

    );

    res.json({

      success: true,

      voices: await Promise.all(
        rows.map(voiceView)
      )

    });

  })
);


// ====================================
// RETRY CLONED VOICE SAMPLE
// ====================================

app.post(

  "/api/voices/:id/sample",

  route(async (req, res) => {

    const voice = unwrap(

      await supabase
        .from("voices")
        .select("*")
        .eq("id", req.params.id)
        .eq("user_id", req.user.id)
        .maybeSingle()

    );

    if (!voice) {
      throw fail(404, "Voice not found.");
    }

    if (voice.cloned_audio_path) {

      return res.json({
        success: true,
        voice: await voiceView(voice)
      });

    }

    if (voice.requires_verification) {

      throw fail(
        409,
        "Complete verification in ElevenLabs first; verification sync is not implemented yet."
      );

    }

    await reserve(req.user.id, "speech");

    const buffer = await speak(

      voice.voice_id,

      "Hello! This is a sample of my AI-generated voice. Welcome to Voxly AI."

    );

    const key =
      `${req.user.id}/${randomUUID()}.mp3`;

    await storeAudio(
      "cloned-voices",
      key,
      buffer,
      "audio/mpeg"
    );

    let updated;

    try {

      updated = unwrap(

        await supabase
          .from("voices")
          .update({
            cloned_audio_path: key,
            status: "Cloned"
          })
          .eq("id", voice.id)
          .eq("user_id", req.user.id)
          .is("cloned_audio_path", null)
          .select("*")
          .maybeSingle()

      );

    } catch (err) {

      await removeAudio(
        "cloned-voices",
        key
      ).catch(() => {});

      throw err;

    }

    if (!updated) {

      await removeAudio(
        "cloned-voices",
        key
      );

      throw fail(
        409,
        "Sample already updated. Refresh My Voices."
      );

    }

    res.json({
      success: true,
      voice: await voiceView(updated)
    });

  })
);


// ====================================
// AUDIO HISTORY FORMAT
// ====================================

function historyView(row, audioUrl, downloadUrl) {

  return {

    id: row.id,

    voiceId: row.voice_id,

    voiceName: row.voice_name,

    text: row.text,

    fileName: row.file_name,

    audioUrl,

    downloadUrl,

    date: row.created_at,

    characters: row.characters,

    status: row.status

  };
}


// ====================================
// GENERATE REAL SPEECH
// ====================================

app.post(

  "/api/generate-speech",

  route(async (req, res) => {

    const {

      voiceId,

      text,

      stability = 0.5,

      similarity = 0.75,

      speed = 1

    } = req.body;


    if (

      typeof text !== "string" ||

      !text.trim() ||

      text.length > 5000

    ) {

      throw fail(
        400,
        "Enter 1–5000 characters."
      );

    }

    if (typeof voiceId !== "string") {

      throw fail(
        400,
        "Select a saved voice."
      );

    }

    if (

      ![stability, similarity, speed]
        .every(Number.isFinite) ||

      stability < 0 ||

      stability > 1 ||

      similarity < 0 ||

      similarity > 1 ||

      speed < 0.7 ||

      speed > 1.2

    ) {

      throw fail(
        400,
        "Invalid voice settings."
      );

    }


    // Verify ownership of selected voice

    const voice = unwrap(

      await supabase
        .from("voices")
        .select("*")
        .eq("user_id", req.user.id)
        .eq("voice_id", voiceId)
        .maybeSingle()

    );

    if (!voice) {

      throw fail(
        404,
        "Select a voice saved by this browser."
      );

    }

    if (voice.requires_verification) {

      throw fail(
        409,
        "Voice verification is required."
      );

    }

    await reserve(req.user.id, "speech");


    // Generate MP3

    const buffer = await speak(

      voiceId,

      text.trim(),

      stability,

      similarity,

      speed

    );

    const id = randomUUID();

    const key =
      `${req.user.id}/${id}.mp3`;

    const filename =
      `${safeName(voice.name)}-${id}.mp3`;


    // Save speech to Supabase

    await storeAudio(

      "generated-audio",

      key,

      buffer,

      "audio/mpeg"

    );

    let row;


    // Save generation history

    try {

      row = unwrap(

        await supabase
          .from("audio_history")
          .insert({

            id,

            user_id: req.user.id,

            voice_id: voiceId,

            voice_name: voice.name,

            text: text.trim(),

            file_name: filename,

            audio_path: key,

            characters: text.trim().length,

            stability,

            similarity,

            speed,

            status: "Completed"

          })
          .select("*")
          .single()

      );

    } catch (error) {

      await removeAudio(
        "generated-audio",
        key
      ).catch(() => {});

      throw error;

    }


    // Create temporary playback and download links

    const [
      audioUrl,
      downloadUrl

    ] = await Promise.all([

      signAudio(
        "generated-audio",
        key
      ),

      signAudio(
        "generated-audio",
        key,
        filename
      )

    ]);

    res.json({

      success: true,

      ...historyView(
        row,
        audioUrl,
        downloadUrl
      )

    });

  })
);


// ====================================
// GET GENERATED AUDIO HISTORY
// ====================================

app.get(

  "/api/history",

  route(async (req, res) => {

    const rows = unwrap(

      await supabase
        .from("audio_history")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", {
          ascending: false
        })
        .limit(100)

    );

    const history = await Promise.all(

      rows.map(async row => {

        const [
          url,
          download

        ] = await Promise.all([

          signAudio(
            "generated-audio",
            row.audio_path
          ),

          signAudio(
            "generated-audio",
            row.audio_path,
            row.file_name
          )

        ]);

        return historyView(
          row,
          url,
          download
        );

      })

    );

    res.json({

      success: true,

      history

    });

  })
);


// ====================================
// DELETE GENERATED AUDIO
// ====================================

app.delete(

  "/api/history/:id",

  route(async (req, res) => {

    const row = unwrap(

      await supabase
        .from("audio_history")
        .select("id,audio_path")
        .eq("id", req.params.id)
        .eq("user_id", req.user.id)
        .maybeSingle()

    );

    if (!row) {

      throw fail(
        404,
        "Recording not found."
      );

    }

    await removeAudio(

      "generated-audio",

      row.audio_path

    );

    unwrap(

      await supabase
        .from("audio_history")
        .delete()
        .eq("id", row.id)
        .eq("user_id", req.user.id)

    );

    res.json({

      success: true,

      message:
        "Audio deleted successfully."

    });

  })
);


// ====================================
// AI RANDOM READING PARAGRAPH
// ====================================

app.post(

  "/api/generate-paragraph",

  route(async (req, res) => {

    const {
      language = "English"
    } = req.body;

    if (!languages.includes(language)) {

      throw fail(
        400,
        "Unsupported language."
      );

    }

    if (!openai) {

      throw fail(
        503,
        "OpenAI is not configured."
      );

    }

    await reserve(
      req.user.id,
      "paragraph"
    );


    const topics = [

      "Mountain journey",

      "Everyday happiness",

      "Technology and the future",

      "Exploring a city",

      "Childhood memories",

      "Nature",

      "Dreams",

      "Friendship",

      "Learning something new",

      "An unexpected discovery",

      "A peaceful morning"

    ];

    const topic = topics[

      Math.floor(
        Math.random() * topics.length
      )

    ];


    const response =
      await openai.responses.create({

        model: "gpt-4.1-mini",

        input: `
          Write a fresh, neutral reading passage
          in ${language} about ${topic}.

          Use around 180–230 words adjusted
          for the language, suitable for
          1–2 minutes.

          Use its natural script,
          varied sounds, questions,
          statements and natural pauses.

          Return only the passage,
          without headings or personal information.
        `,

        max_output_tokens: 1800,

        store: false

      });

    const paragraph =
      response.output_text?.trim();

    if (!paragraph) {

      throw fail(
        502,
        "No passage generated. Try again."
      );

    }

    res.json({

      success: true,

      paragraph,

      language,

      topic,

      wordCount:
        paragraph.split(/\s+/).length

    });

  })
);


// ====================================
// ERROR HANDLING
// ====================================

app.use((err, req, res, next) => {

  if (res.headersSent) {

    return next(err);

  }

  if (err instanceof multer.MulterError) {

    return res.status(

      err.code === "LIMIT_FILE_SIZE"

        ? 413

        : 400

    ).json({

      success: false,

      message:
        "Upload must be one audio file of at most 4 MB."

    });

  }

  if (err.publicStatus) {

    return res
      .status(err.publicStatus)
      .json({

        success: false,

        message: err.message

      });

  }

  console.error(

    "Voxly API error:",

    err.code || err.name || "Error",

    err.response?.status ||
      err.status || ""

  );

  res.status(500).json({

    success: false,

    message: ON_VERCEL

      ? "Request failed. Check the backend logs."

      : (
          err.response?.status || err.status

            ? "Provider request failed. Check backend logs."

            : err.message || "Request failed."
        )

  });

});


// ====================================
// VERCEL BACKEND EXPORT
// ====================================

module.exports = app;


// ====================================
// START LOCAL BACKEND
// ====================================

if (!ON_VERCEL && require.main === module) {

  app.listen(PORT, "127.0.0.1", () => {

    console.log(

      `Voxly AI Backend running on port ${PORT}`

    );

  });

}
