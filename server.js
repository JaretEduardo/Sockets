const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for simplicity (or configure specific client URL)
        methods: ["GET", "POST"]
    }
});

// Middleware to parse JSON bodies
app.use(express.json());
app.use(cors());

// Store for active connections (optional, but good for debugging)
// In a real app, socket.io rooms handle this efficiently.

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Event for client to register with their own ID (e.g., iPhone ID)
    socket.on('register', (data) => {
        const { id } = data;
        if (id) {
            socket.join(id);
            console.log(`Socket ${socket.id} joined room: ${id}`);
            socket.emit('registered', { message: `Successfully registered as ${id}` });
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// API Endpoint to trigger notification
// POST /api/notify
// Body: { "targetId": "ipad-1", "data": { "orderId": 123, ... } }
app.post('/api/notify', (req, res) => {
    const { targetId, data } = req.body;

    if (!targetId) {
        return res.status(400).json({ error: 'Target ID is required' });
    }

    // Emit event to the specific room (targetId)
    io.to(targetId).emit('new_order', data);
    console.log(`Notification sent to ${targetId}`, data);

    res.json({ success: true, message: `Notification sent to ${targetId}` });
});

// Helper GET endpoint for easy testing via browser URL
// GET /api/notify/:targetId?msg=Hello
app.get('/api/notify/:targetId', (req, res) => {
    const { targetId } = req.params;
    const msg = req.query.msg || 'New Order!';

    // Construct dummy order data
    const data = {
        message: msg,
        timestamp: new Date().toISOString(),
        orderId: Math.floor(Math.random() * 1000)
    };

    io.to(targetId).emit('new_order', data);
    console.log(`Notification sent to ${targetId} via GET`, data);

    res.json({ success: true, message: `Notification sent to ${targetId}`, data });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});
