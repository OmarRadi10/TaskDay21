document.addEventListener('DOMContentLoaded', function() {
  const socket = io();
  const username = localStorage.getItem("username");
  const chatBox = document.getElementById("chatBox");
  const messageInput = document.getElementById("message");
  const sendBtn = document.getElementById("sendBtn");
  const toUserInput = document.getElementById("toUser");
  const recipientNameSpan = document.getElementById("recipientName");
  
  // Get recipient from URL query parameter
  const urlParams = new URLSearchParams(window.location.search);
  const recipientUsername = urlParams.get('user');
  
  if (recipientUsername) {
    toUserInput.value = recipientUsername;

    updateRecipient(recipientUsername);
  } else {
    recipientNameSpan.textContent = "No recipient selected";
  }
  
  document.getElementById("user").textContent = username;
  
  // Register with socket
  socket.emit("register", username);
  
  // Send message on button click
  sendBtn.addEventListener("click", sendMessage);
  
  // Send message on Enter key
  messageInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
      sendMessage();
    }
  });
  
  function sendMessage() {
    const toUser = toUserInput.value;
    const message = messageInput.value.trim();
    
    if (!toUser) {
      alert("Please select a recipient");
      return;
    }
    
    if (!message) {
      return;
    }
    
    socket.emit("private-message", { to: toUser, message });
    
    // Add message to chat box
    addMessage(message, "sent");
    
    // Clear input field
    messageInput.value = "";
  }
  
  // Listen for incoming messages
  socket.on("private-message", (data) => {
    addMessage(data.message, "received", data.from);
  });
  
  // Add message to chat box
  function addMessage(msg, type, from = null) {
    const messageDiv = document.createElement("div");
    messageDiv.className = `message ${type}`;
    
    const messageContent = document.createElement("div");
    
    if (type === "sent") {
      messageContent.textContent = msg;
    } else {
      messageContent.textContent = msg;
    }
    
    const timeDiv = document.createElement("div");
    timeDiv.className = "message-time";
    const now = new Date();
    timeDiv.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.appendChild(messageContent);
    messageDiv.appendChild(timeDiv);
    
    chatBox.appendChild(messageDiv);
    
    // Scroll to bottom
    chatBox.scrollTop = chatBox.scrollHeight;
    
    // Save chat history to local storage
    if (type === "sent" && toUserInput.value) {
      saveToRecentChats(toUserInput.value);
    } else if (type === "received" && from) {
      saveToRecentChats(from);
    }
  }
  
  // Save to recent chats
  function saveToRecentChats(username) {
    let recentChats = JSON.parse(localStorage.getItem('recentChats') || '[]');
    
    // Remove if already exists
    recentChats = recentChats.filter(chat => chat.username !== username);
    
    // Add to beginning of array
    recentChats.unshift({
      username: username,
      timestamp: new Date().toISOString()
    });
    
    // Keep only the last 10 chats
    if (recentChats.length > 10) {
      recentChats = recentChats.slice(0, 10);
    }
    
    localStorage.setItem('recentChats', JSON.stringify(recentChats));
  }
  
  // Logout functionality
  document.getElementById("logout").addEventListener("click", () => {
    fetch('/logout')
      .then(res => res.json())
      .then((data) => {
        if (data.message === "Logout successful") {
          localStorage.removeItem("username");
          window.location.href = "/login";
        }
        else {
          alert(data.message);
        }
      })
      .catch(err => alert(err));
  });
});


function getInitials(name) {
    return name.charAt(0).toUpperCase();
}

//function addMessageToChat(message, sender, time, isReceived) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isReceived ? 'received' : 'sent'}`;
    messageDiv.textContent = message;
    
    const timeDiv = document.createElement('div');
    timeDiv.className = 'message-time';
    timeDiv.textContent = time;
    
    messageDiv.appendChild(timeDiv);
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}


function updateRecipient(recipientUsername) {
    const recipientNameElement = document.getElementById('recipientName');
    const chatRecipientDiv = document.querySelector('.chat-recipient');
    

    const oldAvatar = document.querySelector('.recipient-avatar');
    if (oldAvatar) {
        oldAvatar.remove();
    }
    
 
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'recipient-avatar';
    avatarDiv.textContent = getInitials(recipientUsername);
    

    recipientNameElement.textContent = recipientUsername;
    
    chatRecipientDiv.insertBefore(avatarDiv, recipientNameElement);
}