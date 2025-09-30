const WebSocket = require("ws");

const ws = new WebSocket("ws://localhost:3000");

ws.on("open", () => {
  console.log("Connected to WebSocket server");
  console.log("Listening for shortened URLs...\n");
});

ws.on("message", (data) => {
  try {
    const message = JSON.parse(data);

    if (message.type === "url_shortened") {
      console.log("Received shortened URL!");
      console.log("Shortened URL:", message.shortenedURL);
      console.log("Request ID:", message.requestId);

      ws.send(
        JSON.stringify({
          type: "acknowledgment",
          requestId: message.requestId,
        })
      );
      console.log("Sent acknowledgment to server");

      console.log("\n You can now test the GET endpoint with:");
      console.log(`curl ${message.shortenedURL}`);
    }
  } catch (error) {
    console.error("Error parsing message:", error);
  }
});

ws.on("error", (error) => {
  console.error("WebSocket error:", error);
});

ws.on("close", () => {
  console.log("WebSocket connection closed");
});

console.log("Press Ctrl+C to exit");
