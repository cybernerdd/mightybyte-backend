#!/usr/bin/env node

/**
 * Demo script for the MightyByte URL Shortener
 *
 * This script demonstrates the complete flow:
 * 1. Shortens a URL via POST request
 * 2. Receives the shortened URL via WebSocket
 * 3. Retrieves the original URL using the shortened URL
 */

const axios = require("axios");
const WebSocket = require("ws");

const SERVER_URL = "http://localhost:3000";
const WS_URL = "ws://localhost:3000";

async function demonstrateURLShortener() {

  const ws = new WebSocket(WS_URL);

  let shortenedUrl = null;
  let requestId = null;

  ws.on("open", () => {
    console.log("WebSocket connected\n");

    console.log("   URL: https://classcalc.com");

    axios
      .post(`${SERVER_URL}/url`, { url: "https://classcalc.com" })
      .then((response) => {
        console.log("   HTTP Response:", response.data);
        console.log("   URL shortening request sent\n");
      })
      .catch((error) => {
        console.error("   Error:", error.response?.data || error.message);
      });
  });

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data);

      if (message.type === "url_shortened") {
        console.log("   Shortened URL:", message.shortenedURL);
        console.log("   Request ID:", message.requestId);

        shortenedUrl = message.shortenedURL;
        requestId = message.requestId;

        ws.send(
          JSON.stringify({
            type: "acknowledgment",
            requestId: message.requestId,
          })
        );
        console.log("   Acknowledgment sent");

        setTimeout(async () => {
          if (shortenedUrl) {
            console.log("   GET:", shortenedUrl);

            try {
              const response = await axios.get(shortenedUrl);
              console.log("   Response:", response.data);
              console.log("   Original URL retrieved successfully");

              console.log("   Original URL: https://classcalc.com");
              console.log("   Shortened URL:", shortenedUrl);
              console.log("   Retrieved URL:", response.data.url);
            } catch (error) {
              console.error(
                "   Error retrieving URL:",
                error.response?.data || error.message
              );
            }
          }
        }, 1000);
      }
    } catch (error) {
      console.error("Error parsing WebSocket message:", error);
    }
  });

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });

  ws.on("close", () => {
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  process.exit(0);
});

demonstrateURLShortener().catch(console.error);
