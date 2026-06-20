const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// หน้าแชร์จอ (ผู้ส่ง)
app.get('/share', (req, res) => {
  const roomId = uuidv4().slice(0, 8); // สร้าง room id สั้นๆ
  res.redirect(`/share/${roomId}`);
});

app.get('/share/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'sender.html'));
});

// หน้าดูจอ (ผู้รับ เช่น แม่)
app.get('/view/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'receiver.html'));
});

// ====== Signaling Server (ตัวกลาง WebRTC) ======
// WebRTC ต้องการตัวกลางแค่ตอนเชื่อมต่อ หลังจากนั้นส่งตรงถึงกัน
const rooms = {}; // { roomId: { sender: socketId, receivers: [socketId] } }

io.on('connection', (socket) => {

  // ผู้ส่งเข้า room
  socket.on('join-as-sender', (roomId) => {
    socket.join(roomId);
    if (!rooms[roomId]) rooms[roomId] = { sender: null, receivers: [] };
    rooms[roomId].sender = socket.id;
    console.log(`Sender joined room: ${roomId}`);
  });

  // ผู้รับเข้า room และแจ้งให้ผู้ส่งรู้
  socket.on('join-as-receiver', (roomId) => {
    socket.join(roomId);
    if (!rooms[roomId]) rooms[roomId] = { sender: null, receivers: [] };
    rooms[roomId].receivers.push(socket.id);
    console.log(`Receiver joined room: ${roomId}`);

    // บอก sender ว่ามีคนเข้ามาดู
    socket.to(roomId).emit('receiver-joined', socket.id);
  });

  // ====== WebRTC Handshake (3 ขั้นตอน) ======

  // 1. Sender สร้าง "offer" ส่งให้ receiver
  socket.on('offer', ({ roomId, offer, to }) => {
    io.to(to).emit('offer', { offer, from: socket.id });
  });

  // 2. Receiver ตอบ "answer" กลับ
  socket.on('answer', ({ answer, to }) => {
    io.to(to).emit('answer', { answer, from: socket.id });
  });

  // 3. แลก ICE Candidates (เส้นทางเชื่อมต่อ)
  socket.on('ice-candidate', ({ candidate, to }) => {
    io.to(to).emit('ice-candidate', { candidate, from: socket.id });
  });

  // Receiver อนุญาตให้แชร์จอ
  socket.on('approve-share', (roomId) => {
    socket.to(roomId).emit('share-approved', socket.id);
  });

  // Receiver ปฏิเสธ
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
  console.log(`Share screen: http://localhost:${PORT}/share`);
});
