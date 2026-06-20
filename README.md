# 📱 ระบบแชร์จอ (Screen Share)

## วิธีรัน

```bash
npm install
node server.js
```

เปิดเบราว์เซอร์ไปที่ http://localhost:3000/share

---

## การทำงาน

1. **ลูก** เปิด `/share` → กด "เริ่มแชร์จอ" → คัดลอกลิ้งค์ส่งให้แม่
2. **แม่** กดลิ้งค์ → กด "อนุญาต"
3. เชื่อมต่อสำเร็จ แม่เห็นจอลูกแบบ real-time

---

## โครงสร้าง

```
server.js          ← Backend (Express + Socket.io)
public/
  sender.html      ← หน้าลูก (แชร์จอ)
  receiver.html    ← หน้าแม่ (ดูจอ)
```

---

## เทคโนโลยีที่ใช้

| ชั้น | เทคโนโลยี | หน้าที่ |
|------|-----------|---------|
| Backend | Node.js + Express | เสิร์ฟหน้าเว็บ |
| Signaling | Socket.io | จับคู่การเชื่อมต่อ WebRTC |
| Video | WebRTC | ส่งวิดีโอจอโดยตรง peer-to-peer |
| STUN | Google STUN | ช่วยให้เชื่อมต่อข้ามเครือข่ายได้ |

---

## Deploy ขึ้น internet (ให้แม่ใช้จริง)

### วิธีที่ 1: Railway (ฟรี ง่ายสุด)
```bash
npm install -g @railway/cli
railway login
railway up
```

### วิธีที่ 2: Render.com
- Push โค้ดขึ้น GitHub
- เชื่อม repo กับ render.com
- Start command: `node server.js`

### วิธีที่ 3: VPS (ควบคุมได้เต็มที่)
```bash
# บน server
git clone <repo>
npm install
node server.js

# ใช้ nginx reverse proxy + SSL สำหรับ https
```

> ⚠️ ต้องใช้ HTTPS เพราะ getDisplayMedia() ทำงานได้เฉพาะ https หรือ localhost เท่านั้น

---

## เพิ่มฟีเจอร์เสริม (ถ้าต้องการ)

- **TURN Server** → ถ้าอยู่คนละเครือข่าย แล้วเชื่อมต่อไม่ได้ ใช้ [Metered.ca](https://www.metered.ca/tools/openrelay/) (ฟรี)
- **หลายคนดูพร้อมกัน** → รองรับอยู่แล้ว (peers object เก็บหลาย connection)
- **แชท** → เพิ่ม socket.emit('chat', msg) ได้เลย
