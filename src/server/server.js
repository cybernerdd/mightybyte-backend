const express = require("express");
const WebSocket = require("ws");
const http = require("http");
const cors = require("cors");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage for URL mappings
const urlStorage = new Map();
const pendingResponses = new Map(); // For tracking pending WebSocket responses

// Generate random 5-character code (letters and numbers)
function generateShortCode() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Asynchronous storage operations
async function storeUrlMapping(shortCode, originalUrl) {
  return new Promise((resolve) => {
    // Simulate async operation
    setTimeout(() => {
      urlStorage.set(shortCode, originalUrl);
      resolve();
    }, 10);
  });
}

async function getUrlMapping(shortCode) {
  return new Promise((resolve) => {
    // Simulate async operation
    setTimeout(() => {
      const originalUrl = urlStorage.get(shortCode);
      resolve(originalUrl);
    }, 10);
  });
}

// WebSocket connection handling
wss.on("connection", (ws) => {
  console.log("Client connected via WebSocket");

  ws.on("message", (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === "acknowledgment" && data.requestId) {
        // Handle acknowledgment from client
        console.log(`Received acknowledgment for request ${data.requestId}`);
        if (pendingResponses.has(data.requestId)) {
          pendingResponses.delete(data.requestId);
        }
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  });

  ws.on("close", () => {
    console.log("Client disconnected from WebSocket");
  });
});

// Send response via WebSocket with retry mechanism
function sendWebSocketResponse(clientId, response) {
  const requestId = Date.now().toString();

  // Store pending response for acknowledgment tracking
  pendingResponses.set(requestId, {
    clientId,
    response,
    timestamp: Date.now(),
    retryCount: 0,
  });

  const message = {
    type: "url_shortened",
    requestId,
    ...response,
  };

  // Try to send to all connected clients (in a real app, you'd track client IDs)
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  });

  // Set up retry mechanism
  const retryInterval = setInterval(() => {
    const pending = pendingResponses.get(requestId);
    if (!pending) {
      clearInterval(retryInterval);
      return;
    }

    // Retry up to 3 times with exponential backoff
    if (pending.retryCount < 3) {
      pending.retryCount++;
      console.log(
        `Retrying response for request ${requestId} (attempt ${pending.retryCount})`
      );

      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(message));
        }
      });
    } else {
      // Max retries reached, remove from pending
      console.log(`Max retries reached for request ${requestId}, giving up`);
      pendingResponses.delete(requestId);
      clearInterval(retryInterval);
    }
  }, 2000 * Math.pow(2, 0)); // Start with 2 seconds, exponential backoff
}

// POST /url endpoint
app.post("/url", async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL parameter is required" });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    // Generate short code
    const shortCode = generateShortCode();
    const baseUrl = req.protocol + "://" + req.get("host");
    const shortenedURL = `${baseUrl}/${shortCode}`;

    // Store the mapping asynchronously
    await storeUrlMapping(shortCode, url);

    console.log(`URL shortened: ${url} -> ${shortenedURL}`);

    // Send response via WebSocket (not through HTTP response)
    sendWebSocketResponse("client", {
      shortenedURL: shortenedURL,
    });

    // Return empty response (as per requirements)
    res.status(200).json({ message: "URL shortening request received" });
  } catch (error) {
    console.error("Error in POST /url:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /:shortCode endpoint
app.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;

    // Get original URL asynchronously
    const originalUrl = await getUrlMapping(shortCode);

    if (!originalUrl) {
      return res.status(404).json({ error: "Shortened URL not found" });
    }

    res.json({ url: originalUrl });
  } catch (error) {
    console.error("Error in GET /:shortCode:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
