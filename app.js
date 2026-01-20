//https://socket.io/get-started/chat/

const express = require("express");
const app = express();
const fs = require('fs');
const https = require('https');
const socketIo = require('socket.io');

const options = {
  key: fs.readFileSync('/home/shaktiparastechn/ssl/keys/aedf1_fa16d_6e63b81491466a792f4e2a1879e1d661.key'),
  cert: fs.readFileSync('/home/shaktiparastechn/ssl/certs/shakti_parastechnologies_in_aedf1_fa16d_1767233221_72ceeaaf7b7c91cf8441153d6d760beb.crt'),
  ca: fs.readFileSync('/home/shaktiparastechn/ssl/certs/shakti_parastechnologies_in_aedf1_fa16d_1767233221_72ceeaaf7b7c91cf8441153d6d760beb.crt')
};


// Create HTTPS server
const server = https.createServer(options, app);
const io = require('socket.io')(server, {
    cors: {origin: '*'}
});

const port = 8089;

const socketController = require("./src/controllers/socketController.js");
socketController.handleSocketEvents(io);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// Start the HTTPS server
server.listen(port, function () {
  console.log('Socket.io server is running over Shakti HTTPS on port %d', port);
});

module.exports = { app, server, io };