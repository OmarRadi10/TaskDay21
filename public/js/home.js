document.addEventListener('DOMContentLoaded', function() {
    const username = localStorage.getItem('username');
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    const usersList = document.getElementById('usersList');
    const chatArea = document.getElementById('chatArea');
    const messageInput = document.getElementById('message');
    const sendBtn = document.getElementById('sendBtn');
    const userName = document.getElementById('userName');
    const backButton = document.querySelector('.back-button');
    
    // Set user name from localStorage
    if (username) {
        userName.textContent = username;
    } else {
        // Fallback if username is not in localStorage
        fetch('/api/user-info')
            .then(res => res.json())
            .then(data => {
                if (data.username) {
                    userName.textContent = data.username;
                    localStorage.setItem('username', data.username);
                }
            })
            .catch(err => console.error('Error fetching user info:', err));
    }
    
    // Initialize socket connection
    const socket = io();
    let currentChatUser = null;
    
    // Register with socket
    socket.emit("register", username);
    
    // Load recent chats
    loadRecentChats();
    
    // Search functionality with debounce
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const query = searchInput.value.trim();
            if (query.length >= 2) {
                searchUsers(query);
            } else {
                searchResults.style.display = 'none';
            }
        }, 300);
    });
    
    // Back button functionality - redirect to login page
    backButton.addEventListener('click', function() {
        window.location.href = '/login';
    });
    
    // Send message functionality
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Listen for incoming messages
    socket.on("private-message", (data) => {
        addMessageToChat(data.message, data.from, new Date(), true);
        // Update chat in user list if exists
        updateUserInList(data.from, data.message);
    });
    
    function sendMessage() {
        if (!currentChatUser) {
            alert("Please select a user to chat with");
            return;
        }
        
        const message = messageInput.value.trim();
        if (!message) return;
        
        socket.emit("private-message", { to: currentChatUser, message });
        
        // Add message to chat
        addMessageToChat(message, username, new Date(), false);
        
        // Update user in list
        updateUserInList(currentChatUser, message);
        
        // Clear input
        messageInput.value = '';
    }
            })
            .then(recentChats => {
                displayRecentChats(recentChats);
            })
            .catch(err => {
                console.error('Error loading recent chats:', err);
                // Fallback to localStorage if server fetch fails
                const localChats = JSON.parse(localStorage.getItem('recentChats') || '[]');
                displayRecentChats(localChats);
            });
    }

    // Display recent chats
    function displayRecentChats(recentChats) {
        chatList.innerHTML = '';

        if (recentChats.length === 0) {
            chatList.innerHTML = '<p>No recent chats</p>';
        } else {
            recentChats.forEach(chat => {
                const chatUser = document.createElement('div');
                chatUser.className = 'chat-user';
                chatUser.addEventListener('click', function() {
                    window.location.href = `/chat?user=${chat.username}`;
                });

                // Create avatar with initials
                const avatarDiv = document.createElement('div');
                avatarDiv.className = 'user-avatar';
                avatarDiv.textContent = getInitials(chat.username);

                const chatUserInfo = document.createElement('div');
                chatUserInfo.className = 'chat-user-info';

                const chatUserName = document.createElement('span');
                chatUserName.className = 'chat-user-name';
                chatUserName.textContent = chat.username;

                const chatUserTime = document.createElement('span');
                chatUserTime.className = 'chat-user-time';
                const date = new Date(chat.timestamp);
                chatUserTime.textContent = date.toLocaleString();

                // Add last message if available
                if (chat.lastMessage) {
                    const lastMessageDiv = document.createElement('div');
                    lastMessageDiv.className = 'last-message';
                    lastMessageDiv.textContent = chat.lastMessage.length > 30 
                        ? chat.lastMessage.substring(0, 30) + '...' 
                        : chat.lastMessage;
                    chatUserInfo.appendChild(lastMessageDiv);
                }

                chatUserInfo.appendChild(chatUserName);
                chatUserInfo.appendChild(chatUserTime);

                chatUser.appendChild(avatarDiv);
                chatUser.appendChild(chatUserInfo);
                chatList.appendChild(chatUser);
            });
        }
    }

    function searchUsers(query) {
        fetch(`/api/search-users?q=${encodeURIComponent(query)}`)
            .then(res => res.json())
            .then(users => {
                searchResults.innerHTML = '';
                searchResults.style.display = users.length > 0 ? 'block' : 'none';
                
                users.forEach(user => {
                    if (user.username === username) return; // Skip current user
                    
                    const userItem = document.createElement('div');
                    userItem.className = 'user-item';
                    userItem.innerHTML = `
                        <div class="user-avatar">
                            ${user.profilePhoto ? `<img src="/uploads/${user.profilePhoto}" alt="${user.username}">` : user.username.charAt(0).toUpperCase()}
                        </div>
                        <div class="user-details">
                            <div class="user-name">${user.username}</div>
                            <div class="last-message">${user.email}</div>
                        </div>
                    `;
                    
                    userItem.addEventListener('click', () => {
                        addUserToList(user);
                        searchResults.style.display = 'none';
                        searchInput.value = '';
                        startChat(user.username);
                    });
                    
                    searchResults.appendChild(userItem);
                });
            })
            .catch(err => console.error('Error searching users:', err));
    }
    
    function loadRecentChats() {
        fetch('/api/recent-chats')
            .then(res => res.json())
            .then(chats => {
                usersList.innerHTML = '';
                
                chats.forEach(chat => {
                    addUserToList({
                        username: chat.username,
                        lastMessage: chat.lastMessage,
                        timestamp: new Date(chat.timestamp)
                    });
                });
            })
            .catch(err => console.error('Error loading recent chats:', err));
    }
    
    function addUserToList(user) {
        // Check if user already exists in list
        const existingUser = document.querySelector(`.user-item[data-username="${user.username}"]`);
        if (existingUser) {
            // Update last message if provided
            if (user.lastMessage) {
                const lastMessageEl = existingUser.querySelector('.last-message');
                if (lastMessageEl) lastMessageEl.textContent = user.lastMessage;
            }
            return;
        }
        
        const userItem = document.createElement('div');
        userItem.className = 'user-item';
        userItem.setAttribute('data-username', user.username);
        
        const time = user.timestamp ? new Date(user.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '';
        
        userItem.innerHTML = `
            <div class="user-avatar">
                ${user.profilePhoto ? `<img src="/uploads/${user.profilePhoto}" alt="${user.username}">` : user.username.charAt(0).toUpperCase()}
            </div>
            <div class="user-details">
                <div class="user-name">${user.username}</div>
                <div class="last-message">${user.lastMessage || ''}</div>
            </div>
            <div class="message-time">${time}</div>
        `;
        
        userItem.addEventListener('click', () => {
            startChat(user.username);
        });
        
        usersList.prepend(userItem);
    }
    }
});