const axios = require("axios");
const WebSocket = require("ws");

// Test configuration
const SERVER_URL = "http://localhost:3000";
const WS_URL = "ws://localhost:3000";

class URLShortenerTester {
  constructor() {
    this.ws = null;
    this.receivedShortenedUrl = null;
    this.testResults = [];
  }

  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(WS_URL);

      this.ws.on("open", () => {
        console.log("✅ WebSocket connected");
        resolve();
      });

      this.ws.on("message", (data) => {
        try {
          const message = JSON.parse(data);

          if (message.type === "url_shortened") {
            console.log(
              "📨 Received shortened URL via WebSocket:",
              message.shortenedURL
            );
            this.receivedShortenedUrl = message.shortenedURL;

            // Send acknowledgment
            this.ws.send(
              JSON.stringify({
                type: "acknowledgment",
                requestId: message.requestId,
              })
            );
            console.log("✅ Sent acknowledgment to server");
          }
        } catch (error) {
          console.error("❌ Error parsing WebSocket message:", error);
        }
      });

      this.ws.on("error", (error) => {
        console.error("❌ WebSocket error:", error);
        reject(error);
      });
    });
  }

  async testUrlShortening() {
    console.log("\n🧪 Testing URL Shortening...");

    try {
      const testUrl = "https://classcalc.com";
      console.log(`📤 Sending POST request to shorten: ${testUrl}`);

      const response = await axios.post(`${SERVER_URL}/url`, { url: testUrl });
      console.log("📥 HTTP Response:", response.data);

      // Wait for WebSocket response
      console.log("⏳ Waiting for WebSocket response...");
      await new Promise((resolve) => setTimeout(resolve, 2000));

      if (this.receivedShortenedUrl) {
        console.log("✅ URL shortening test passed");
        this.testResults.push({ test: "URL Shortening", status: "PASS" });
        return this.receivedShortenedUrl;
      } else {
        console.log("❌ URL shortening test failed - no WebSocket response");
        this.testResults.push({ test: "URL Shortening", status: "FAIL" });
        return null;
      }
    } catch (error) {
      console.error(
        "❌ URL shortening test failed:",
        error.response?.data || error.message
      );
      this.testResults.push({ test: "URL Shortening", status: "FAIL" });
      return null;
    }
  }

  async testUrlRetrieval(shortenedUrl) {
    console.log("\n🧪 Testing URL Retrieval...");

    if (!shortenedUrl) {
      console.log("❌ Cannot test URL retrieval - no shortened URL available");
      this.testResults.push({ test: "URL Retrieval", status: "SKIP" });
      return;
    }

    try {
      console.log(`📤 Sending GET request to: ${shortenedUrl}`);
      const response = await axios.get(shortenedUrl);
      console.log("📥 Response:", response.data);

      if (response.data.url === "https://classcalc.com") {
        console.log("✅ URL retrieval test passed");
        this.testResults.push({ test: "URL Retrieval", status: "PASS" });
      } else {
        console.log("❌ URL retrieval test failed - incorrect URL returned");
        this.testResults.push({ test: "URL Retrieval", status: "FAIL" });
      }
    } catch (error) {
      console.error(
        "❌ URL retrieval test failed:",
        error.response?.data || error.message
      );
      this.testResults.push({ test: "URL Retrieval", status: "FAIL" });
    }
  }

  async testInvalidUrl() {
    console.log("\n🧪 Testing Invalid URL Handling...");

    try {
      const response = await axios.post(`${SERVER_URL}/url`, {
        url: "invalid-url",
      });
      console.log("❌ Should have failed with invalid URL");
      this.testResults.push({ test: "Invalid URL Handling", status: "FAIL" });
    } catch (error) {
      if (error.response?.status === 400) {
        console.log("✅ Invalid URL handling test passed");
        this.testResults.push({ test: "Invalid URL Handling", status: "PASS" });
      } else {
        console.log("❌ Invalid URL handling test failed");
        this.testResults.push({ test: "Invalid URL Handling", status: "FAIL" });
      }
    }
  }

  async testMissingUrl() {
    console.log("\n🧪 Testing Missing URL Parameter...");

    try {
      const response = await axios.post(`${SERVER_URL}/url`, {});
      console.log("❌ Should have failed with missing URL parameter");
      this.testResults.push({ test: "Missing URL Parameter", status: "FAIL" });
    } catch (error) {
      if (error.response?.status === 400) {
        console.log("✅ Missing URL parameter test passed");
        this.testResults.push({
          test: "Missing URL Parameter",
          status: "PASS",
        });
      } else {
        console.log("❌ Missing URL parameter test failed");
        this.testResults.push({
          test: "Missing URL Parameter",
          status: "FAIL",
        });
      }
    }
  }

  async testNonExistentShortUrl() {
    console.log("\n🧪 Testing Non-existent Short URL...");

    try {
      const response = await axios.get(`${SERVER_URL}/nonexistent`);
      console.log("❌ Should have failed with non-existent short URL");
      this.testResults.push({ test: "Non-existent Short URL", status: "FAIL" });
    } catch (error) {
      if (error.response?.status === 404) {
        console.log("✅ Non-existent short URL test passed");
        this.testResults.push({
          test: "Non-existent Short URL",
          status: "PASS",
        });
      } else {
        console.log("❌ Non-existent short URL test failed");
        this.testResults.push({
          test: "Non-existent Short URL",
          status: "FAIL",
        });
      }
    }
  }

  printResults() {
    console.log("\n📊 Test Results Summary:");
    console.log("========================");

    this.testResults.forEach((result) => {
      const status =
        result.status === "PASS"
          ? "✅"
          : result.status === "FAIL"
          ? "❌"
          : "⏭️";
      console.log(`${status} ${result.test}: ${result.status}`);
    });

    const passed = this.testResults.filter((r) => r.status === "PASS").length;
    const total = this.testResults.length;
    console.log(`\n📈 Overall: ${passed}/${total} tests passed`);
  }

  close() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

async function runTests() {
  console.log("🚀 Starting URL Shortener Tests");
  console.log("================================");

  const tester = new URLShortenerTester();

  try {
    // Connect to WebSocket
    await tester.connectWebSocket();

    // Run all tests
    const shortenedUrl = await tester.testUrlShortening();
    await tester.testUrlRetrieval(shortenedUrl);
    await tester.testInvalidUrl();
    await tester.testMissingUrl();
    await tester.testNonExistentShortUrl();

    // Print results
    tester.printResults();
  } catch (error) {
    console.error("❌ Test suite failed:", error);
  } finally {
    tester.close();
    process.exit(0);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests();
}

module.exports = URLShortenerTester;
