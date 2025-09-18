document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    const searchResults = document.getElementById('searchResults');
    const chatHistory = document.getElementById('chatHistory');

    // Load chat history when page loads
    loadChatHistory();

    // Search functionality
    searchButton.addEventListener('click', function() {
        searchUsers();
    });

    // Allow search on Enter key press
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchUsers();
        }
    });

    // Function to search users
    function searchUsers() {
        const query = searchInput.value.trim();
        if (query === '') {
            searchResults.innerHTML = '<div class="no-results">Please enter a search term</div>';
            return;
        }

        fetch(`/api/search?query=${encodeURIComponent(query)}`)
            .then(response => response.json())
            .then(data => {
                if (data.users && data.users.length > 0) {
                    displayUsers(data.users);
                } else {
                    searchResults.innerHTML = '<div class="no-results">No users found</div>';
                }
            })
            .catch(error => {
                console.error('Error searching users:', error);
                searchResults.innerHTML = '<div class="no-results">Error searching users</div>';
            });
    }

    // Function to display users
    function displayUsers(users) {
        searchResults.innerHTML = '';
        users.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            
            // Get initials for avatar
            const initials = getInitials(user.firstName, user.lastName);
            
            userCard.innerHTML = `
                <div class="user-info">
                    <div class="user-avatar">${initials}</div>
                    <div class="user-details">
                        <div class="user-name">${user.firstName} ${user.lastName}</div>
                        <div class="user-email">${user.email}</div>
                    </div>
                </div>
                <button class="chat-button" data-username="${user.username}">Chat</button>
            `;
            searchResults.appendChild(userCard);
        });

        // Add event listeners to chat buttons
        document.querySelectorAll('.chat-button').forEach(button => {
            button.addEventListener('click', function() {
                const username = this.getAttribute('data-username');
                startChat(username);
            });
        });
    }
    
    // Function to get initials from name
    function getInitials(firstName, lastName) {
        return (firstName ? firstName.charAt(0).toUpperCase() : '') + 
               (lastName ? lastName.charAt(0).toUpperCase() : '');
    }

    // Function to start chat with a user
    function startChat(username) {
        // Save to local storage for chat history
        saveToRecentChats(username);
        // Redirect to chat page with username parameter
        window.location.href = `/chat?user=${encodeURIComponent(username)}`;
    }

    // Function to save to recent chats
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
        
        // Update the chat history display
        loadChatHistory();
    }

    // Function to load chat history
    function loadChatHistory() {
        const recentChats = JSON.parse(localStorage.getItem('recentChats') || '[]');
        
        if (recentChats.length === 0) {
            chatHistory.innerHTML = '<div class="no-results">No recent chats</div>';
            return;
        }
        
        chatHistory.innerHTML = '';
        recentChats.forEach(chat => {
            const chatDate = new Date(chat.timestamp);
            const formattedDate = chatDate.toLocaleString();
            
            const chatElement = document.createElement('div');
            chatElement.className = 'chat-user';
            
            // Create avatar with first letter of username
            const firstLetter = chat.username.charAt(0).toUpperCase();
            
            chatElement.innerHTML = `
                <div class="user-avatar" style="width: 40px; height: 40px; font-size: 16px;">${firstLetter}</div>
                <div class="chat-user-info">
                    <div class="chat-user-name">${chat.username}</div>
                    <div class="chat-user-time">${formattedDate}</div>
                </div>
            `;
            
            chatElement.addEventListener('click', function() {
                startChat(chat.username);
            });
            
            chatHistory.appendChild(chatElement);
        });
    }
});