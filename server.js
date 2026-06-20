const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

// หน้าแชร์จอ (ผู้ส่ง)
app.get('/share', (req, res) => {
  const roomId = uuidv4().slice(0, 8);
  res.redirect(`/share/${roomId}`);
});

app.get('/share/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, 'sender.html'));
});

// หน้าดูจอ (ผู้รับ เช่น แม่)
app.get('/view/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, 'receiver.html'));
});

// ====== Signaling Server ======
const rooms = {};

io.on('connection', (socket) => {

  socket.on('join-as-sender', (roomId) => {
    socket.join(roomId);
    if (!rooms[roomId]) rooms[roomId] = { sender: null, receivers: [] };
    rooms[roomId].sender = socket.id;
  });

  socket.on('join-as-receiver', (roomId) => {
    socket.join(roomId);
    if (!rooms[roomId]) rooms[roomId] = { sender: null, receivers: [] };
    rooms[roomId].receivers.push(socket.id);
    socket.to(roomId).emit('receiver-joined', socket.id);
  });

  socket.on('offer', ({ roomId, offer, to }) => {
    io.to(to).emit('offer', { offer, from: socket.id });
  });

  socket.on('answer', ({ answer, to }) => {
    io.to(to).emit('answer', { answer, from: socket.id });
  });

  socket.on('ice-candidate', ({ candidate, to }) => {
    io.to(to).emit('ice-candidate', { candidate, from: socket.id });
  });

  socket.on('approve-share', (roomId) => {
    socket.to(roomId).emit('share-approved', socket.id);
  });

  socket.on('deny-share', (roomId) => {
    socket.to(roomId).emit('share-denied');
  });

  socket.on('disconnect', () => {
    for (const [roomId, room] of Object.entries(rooms)) {
      if (room.sender === socket.id) {
        io.to(roomId).emit('sender-left');
        delete rooms[roomId];
      } else {
        room.receivers = room.receivers.filter(id => id !== socket.id);
        io.to(roomId).emit('receiver-left', socket.id);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
