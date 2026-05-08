const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Phục vụ các file tĩnh trong thư mục public
app.use(express.static(path.join(__dirname, 'public')));

// Lưu trữ danh sách người dùng đang online
const users = {};

io.on('connection', (socket) => {
    console.log(`Kết nối mới: ${socket.id}`);

    // Xử lý khi người dùng nhập tên và tham gia
    socket.on('join_chat', (username) => {
        users[socket.id] = { id: socket.id, username: username };
        // Phát thông báo cập nhật danh sách cho tất cả mọi người
        io.emit('update_user_list', Object.values(users));
    });

    // Xử lý gửi tin nhắn riêng (Private Message)
    socket.on('private_message', (data) => {
        const { receiverId, message } = data;
        const sender = users[socket.id];
        
        if (sender && users[receiverId]) {
            const messageData = {
                sender: sender.username,
                senderId: socket.id,
                receiver: users[receiverId].username,
                receiverId: receiverId, // ID người nhận để client phân loại lịch sử
                message: message,
                time: new Date().toLocaleTimeString()
            };
            
            // Gửi cho người nhận và gửi ngược lại cho chính người gửi
            io.to(receiverId).emit('receive_message', messageData);
            socket.emit('receive_message', messageData);
        }
    });

    // Xử lý khi user thoát ứng dụng
    socket.on('disconnect', () => {
        if (users[socket.id]) {
            delete users[socket.id];
            io.emit('update_user_list', Object.values(users));
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server chạy tại: http://localhost:${PORT}`);
});