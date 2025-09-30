const WebSocket = require("ws");
const axios = require("axios");

class URLShortenerClient {
  constructor(
    serverUrl = "http://localhost:3000",
    wsUrl = "ws://localhost:3000"
  ) {
    this.serverUrl = serverUrl;
    this.wsUrl = wsUrl;
    this.ws = null;
    this.connectWebSocket();
  }

  connectWebSocket() {
    this.ws = new WebSocket(this.wsUrl);

    this.ws.on("open", () => {
      console.log("Connected to WebSocket server");
    });

    this.ws.on("message", (data) => {
      try {
        const message = JSON.parse(data);

        if (message.type === "url_shortened") {
          console.log("Received shortened URL:", message.shortenedURL);

          // Send acknowledgment back to server
          this.ws.send(
            JSON.stringify({
              type: "acknowledgment",
              requestId: message.requestId,
            })
          );
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    });

    this.ws.on("close", () => {
      console.log("WebSocket connection closed");
      // Attempt to reconnect after 3 seconds
      setTimeout(() => {
        console.log("Attempting to reconnect...");
        this.connectWebSocket();
      }, 3000);
    });

    this.ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  }

  async shortenUrl(url) {
    try {
      const response = await axios.post(`${this.serverUrl}/url`, { url });
      console.log("URL shortening request sent:", response.data);
      return response.data;
    } catch (error) {
      console.error(
        "Error shortening URL:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  async getOriginalUrl(shortenedUrl) {
    try {
      const response = await axios.get(shortenedUrl);
      console.log("Original URL retrieved:", response.data);
      return response.data;
    } catch (error) {
      console.error(
        "Error retrieving original URL:",
        error.response?.data || error.message
      );
      throw error;
    }
  }

  close() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

// Example usage
async function main() {
  const client = new URLShortenerClient();
  let receivedShortenedUrl = null;

  // Wait a moment for WebSocket connection to establish
  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Override the WebSocket message handler to capture the shortened URL
  const originalOnMessage = client.ws.on;
  client.ws.on("message", (data) => {
    try {
      const message = JSON.parse(data);

      if (message.type === "url_shortened") {
        console.log("Received shortened URL:", message.shortenedURL);
        receivedShortenedUrl = message.shortenedURL;

        // Send acknowledgment back to server
        client.ws.send(
          JSON.stringify({
            type: "acknowledgment",
            requestId: message.requestId,
          })
        );
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  });

  try {
    // Shorten a URL
    console.log("\n=== Shortening URL ===");
    await client.shortenUrl("https://classcalc.com");

    // Wait for the shortened URL to be received via WebSocket
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Use the shortened URL received via WebSocket
    if (receivedShortenedUrl) {
      console.log("\n=== Retrieving Original URL ===");
      await client.getOriginalUrl(receivedShortenedUrl);
    } else {
      console.log("\n❌ No shortened URL received via WebSocket");
    }
  } catch (error) {
    console.error("Error in main:", error);
  } finally {
    // Keep the client running to receive WebSocket messages
    console.log("\nClient running. Press Ctrl+C to exit.");
  }
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = URLShortenerClient;
