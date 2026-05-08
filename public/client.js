const socket = io();

// Truy xuất các thành phần DOM
const loginContainer = document.getElementById('login-container');
const chatContainer = document.getElementById('chat-container');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const userList = document.getElementById('user-list');
const currentChatUser = document.getElementById('current-chat-user');
const partnerStatus = document.getElementById('partner-status');
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const myNameDisplay = document.getElementById('my-name-display');

let myUsername = '';
let selectedUserId = null; 

// Biến lưu trữ lịch sử tin nhắn
const chatHistory = {}; 

// Hàm bổ trợ: In tin nhắn ra màn hình
function renderMessageToDOM(data) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    msgDiv.classList.add(data.senderId === socket.id ? 'sent' : 'received');
    
    msgDiv.innerHTML = `
        ${data.message}
        <span class="msg-time">${data.time}</span>
    `;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight; // Cuộn xuống cuối
}

// Xử lý Đăng nhập
joinBtn.addEventListener('click', () => {
    myUsername = usernameInput.value.trim();
    if (myUsername) {
        socket.emit('join_chat', myUsername);
        loginContainer.classList.add('hidden');
        chatContainer.classList.remove('hidden');
        
        // Cập nhật tên của chính mình lên giao diện
        myNameDisplay.textContent = myUsername;
    } else {
        alert('Vui lòng nhập tên của bạn!');
    }
});

// Lắng nghe cập nhật danh sách người dùng
socket.on('update_user_list', (users) => {
    userList.innerHTML = '';
    let isStillOnline = false;

    users.forEach(user => {
        if (user.id !== socket.id) {
            const li = document.createElement('li');
            li.textContent = user.username;
            li.dataset.id = user.id;

            if (user.id === selectedUserId) {
                li.classList.add('selected');
                isStillOnline = true;
            }

            // Xử lý khi click chọn người dùng để chat
            li.addEventListener('click', () => {
                document.querySelectorAll('#user-list li').forEach(el => el.classList.remove('selected'));
                li.classList.add('selected');
                
                selectedUserId = user.id;
                currentChatUser.textContent = user.username;
                
                // Đổi trạng thái sang Online
                partnerStatus.innerHTML = '<span class="status-dot"></span> Đang trong cuộc trò chuyện';
                partnerStatus.className = 'partner-status online';

                messageInput.disabled = false;
                sendBtn.disabled = false;

                // Xóa trắng khung chat cũ và nạp lại lịch sử
                chatMessages.innerHTML = '';
                if (chatHistory[selectedUserId]) {
                    chatHistory[selectedUserId].forEach(msg => renderMessageToDOM(msg));
                }
            });
            userList.appendChild(li);
        }
    });

    if (selectedUserId && !isStillOnline) {
        selectedUserId = null;
        currentChatUser.textContent = "Người dùng đã offline";
        partnerStatus.innerHTML = 'Kết nối đã ngắt';
        partnerStatus.className = 'partner-status offline';
        messageInput.disabled = true;
        sendBtn.disabled = true;
    }
});

// Xử lý Gửi tin nhắn
function sendMessage() {
    const msg = messageInput.value.trim();
    if (msg && selectedUserId) {
        socket.emit('private_message', {
            receiverId: selectedUserId,
            message: msg
        });
        messageInput.value = '';
    }
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => { 
    if (e.key === 'Enter') sendMessage(); 
});

// Lắng nghe nhận tin nhắn
socket.on('receive_message', (data) => {
    // Xác định ID người đang chat cùng
    const partnerId = (data.senderId === socket.id) ? data.receiverId : data.senderId;

    // Lưu vào lịch sử
    if (!chatHistory[partnerId]) {
        chatHistory[partnerId] = [];
    }
    chatHistory[partnerId].push(data);

    // Chỉ in ra nếu đang mở đúng khung chat của người đó
    if (partnerId === selectedUserId) {
        renderMessageToDOM(data);
    }
});