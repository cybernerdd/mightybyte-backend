# MightyByte URL Shortener

A Node.js URL shortener service that uses WebSocket for bidirectional communication and implements retry mechanisms for reliable message delivery.

## Quick Start

### Installation

```bash
npm install
```

### Start the Server

```bash
npm start
```

### Run Demo

```bash
npm run demo
```

### Run Tests

```bash
npm test
```

## Features

- **URL Shortening**: Generates random 5-character codes (letters and numbers)
- **WebSocket Communication**: Sends shortened URLs back to clients (not through HTTP response)
- **Reliable Delivery**: Implements retry mechanism with exponential backoff
- **Asynchronous Storage**: In-memory storage with simulated async operations
- **Client Acknowledgment**: Handles acknowledgments and retries on connection issues

## API Endpoints

### POST /url

Shortens a URL and sends the result via WebSocket.

**Request:**

```json
{
  "url": "https://classcalc.com"
}
```

**Response:**

```json
{
  "message": "URL shortening request received"
}
```

**WebSocket Response:**

```json
{
  "type": "url_shortened",
  "requestId": "1234567890",
  "shortenedURL": "http://localhost:3000/a2b34"
}
```

### GET /:shortCode

Retrieves the original URL from a shortened URL.

**Request:**

```
GET http://localhost:3000/a2b34
```

**Response:**

```json
{
  "url": "https://classcalc.com"
}
```

## Testing

### Quick Demo

```bash
npm run demo
```

### Manual Testing

```bash
# Terminal 1: Start server
npm start

# Terminal 2: Listen for WebSocket messages
npm run websocket-test

# Terminal 3: Send POST request
curl -X POST http://localhost:3000/url -H "Content-Type: application/json" -d '{"url":"https://classcalc.com"}'

# Terminal 3: Test GET request (use shortened URL from Terminal 2)
curl http://localhost:3000/[SHORTENED_CODE]
```

### Automated Testing

```bash
npm test
```

## Scripts

- `npm start` - Start the server
- `npm run dev` - Start server with auto-restart
- `npm test` - Run test suite
- `npm run demo` - Run interactive demo
- `npm run websocket-test` - Start WebSocket listener for manual testing

## Project Structure

```
mightybyte-backend/
├── src/
│   ├── server/
│   │   └── server.js          # Main server application
│   ├── client/
│   │   └── client.js          # Client library
│   └── test/
│       └── test.js            # Test suite
├── examples/
│   ├── demo.js                # Interactive demo
│   └── websocket-test.js      # WebSocket listener for manual testing
├── package.json
└── README.md                  # This file
```

## AI Tools Usage Note

This implementation was developed with AI assistance (ChatGPT/Copilot) for:

- Error handling patterns
- Comprehensive testing approach
- Documentation and README creation
- Retry mechanism design and acknowledgment handling

The core logic, business requirements implementation, and final code structure were developed collaboratively, with AI tools serving as a coding assistant to accelerate development and ensure best practices were followed.
