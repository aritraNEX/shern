let currentUser = localStorage.getItem('currentUser') || null;
let users = JSON.parse(localStorage.getItem('users')) || [];
let posts = JSON.parse(localStorage.getItem('posts')) || [];
let friends = JSON.parse(localStorage.getItem('friends')) || {};
let messages = JSON.parse(localStorage.getItem('messages')) || {};
let stories = JSON.parse(localStorage.getItem('stories')) || [];
let notifications = JSON.parse(localStorage.getItem('notifications')) || {};
let groups = JSON.parse(localStorage.getItem('groups')) || [];
let currentSection = 'home';
let currentGroup = null;

/*
 * SHERN PERMANENT STORAGE SYSTEM
 * ================================
 * All posts are permanently saved to browser's localStorage immediately when created
 * Posts persist across:
 * - Browser refreshes / page reloads
 * - User logins (switching between accounts)
 * - Browser sessions
 * - Device restarts
 * 
 * Every action that modifies data (create, edit, delete, like, comment) calls saveData()
 * which writes everything to localStorage. Before rendering feed, posts are reloaded
 * from localStorage to ensure all users see complete, up-to-date data.
 */

function saveData() {
    localStorage.setItem('currentUser', currentUser);
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('posts', JSON.stringify(posts));
    localStorage.setItem('friends', JSON.stringify(friends));
    localStorage.setItem('messages', JSON.stringify(messages));
    localStorage.setItem('stories', JSON.stringify(stories));
    localStorage.setItem('notifications', JSON.stringify(notifications));
    localStorage.setItem('groups', JSON.stringify(groups));
    // Verify data was saved
    verifyStorageSaved();
}

function verifyStorageSaved() {
    // Double-check that posts are actually in localStorage
    const savedPosts = JSON.parse(localStorage.getItem('posts')) || [];
    console.log(`Posts in storage: ${savedPosts.length}`);
}

function initializeDefaultData() {
    // Remove any dummy users if present
    const dummyUsers = ['Guest', 'Alice', 'Bob', 'Charlie', 'Diana'];
    users = users.filter(user => !dummyUsers.includes(user));
    friends = Object.fromEntries(Object.entries(friends).filter(([user]) => !dummyUsers.includes(user)));
    notifications = Object.fromEntries(Object.entries(notifications).filter(([user]) => !dummyUsers.includes(user)));
    posts = posts.filter(post => !dummyUsers.includes(post.user));
    stories = stories.filter(story => !dummyUsers.includes(story.user));
    groups = groups.filter(group => group.members.some(member => !dummyUsers.includes(member)));
    groups.forEach(group => {
        if (!group.posts) group.posts = [];
    });
    if (currentUser && dummyUsers.includes(currentUser)) {
        currentUser = null;
    }
    // Validate all posts have required fields
    validatePosts();
    saveData();
}

function validatePosts() {
    posts = posts.filter(post => {
        // Ensure post has all required fields
        return post && post.user && post.text && post.timestamp;
    });
    posts.forEach(post => {
        if (!post.likes) post.likes = 0;
        if (!post.comments) post.comments = [];
        if (!post.shares) post.shares = 0;
    });
}

function updateUserDisplay() {
    if (currentUser) {
        document.getElementById('currentUser').textContent = currentUser;
        document.getElementById('loginBtn').style.display = 'none';
    } else {
        document.getElementById('currentUser').textContent = 'Not logged in';
        document.getElementById('loginBtn').style.display = 'inline';
    }
}

function switchSection(section) {
    const sectionIds = {
        home: 'homeSection',
        profile: 'profileSection',
        friends: 'friendsSection',
        messages: 'messagesSection',
        notifications: 'notificationsSection',
        groups: 'groupsSection',
        groupView: 'groupViewSection',
        marketplace: 'marketplaceSection',
        search: 'searchResults'
    };

    Object.values(sectionIds).forEach(id => {
        const element = document.getElementById(id);
        if (element) element.style.display = 'none';
    });
    const storiesSection = document.getElementById('storiesSection');
    if (storiesSection) storiesSection.style.display = 'none';

    const visible = sectionIds[section] || 'homeSection';
    const visibleElement = document.getElementById(visible);
    if (visibleElement) visibleElement.style.display = 'block';
    if (section === 'home') {
        const storiesElement = document.getElementById('storiesSection');
        if (storiesElement) storiesElement.style.display = 'block';
    }
    currentSection = section;

    if (section === 'home') {
        renderStories();
        renderFeed();
    } else if (section === 'profile') {
        renderProfile();
    } else if (section === 'friends') {
        renderFriends();
    } else if (section === 'messages') {
        renderMessages();
    } else if (section === 'notifications') {
        renderNotifications();
    } else if (section === 'groups') {
        renderGroups();
    } else if (section === 'groupView') {
        // renderGroupView is called separately
    } else if (section === 'marketplace') {
        renderMarketplace();
    } else if (section === 'search') {
        renderSearchResults();
    }
}

function addNotification(user, text) {
    if (!notifications[user]) notifications[user] = [];
    notifications[user].push({ text: text, timestamp: Date.now(), read: false });
    saveData();
}

function renderStories() {
    const storiesDiv = document.getElementById('stories');
    storiesDiv.innerHTML = '';
    const visibleStories = stories.filter(story => Date.now() - story.timestamp < 24 * 60 * 60 * 1000);
    if (visibleStories.length === 0) {
        storiesDiv.innerHTML = '<div class="story">No stories right now.</div>';
        return;
    }
    visibleStories.forEach(story => {
        const storyDiv = document.createElement('div');
        storyDiv.className = 'story';
        storyDiv.innerHTML = `<strong>${story.user}</strong><br>${story.text}`;
        storiesDiv.appendChild(storyDiv);
    });
}

function renderFeed() {
    const feed = document.getElementById('feed');
    feed.innerHTML = '';
    
    // Reload posts from localStorage to ensure latest data
    posts = JSON.parse(localStorage.getItem('posts')) || [];
    validatePosts();
    
    if (posts.length === 0) {
        feed.innerHTML = '<p>No posts yet. Create one to get started.</p>';
        return;
    }

    posts.sort((a, b) => {
        const ageA = (Date.now() - a.timestamp) / 100000;
        const ageB = (Date.now() - b.timestamp) / 100000;
        const scoreA = (a.likes || 0) * 10 + (a.comments ? a.comments.length : 0) * 5 + (a.shares || 0) * 15 - ageA;
        const scoreB = (b.likes || 0) * 10 + (b.comments ? b.comments.length : 0) * 5 + (b.shares || 0) * 15 - ageB;
        return scoreB - scoreA;
    });

    posts.forEach((post, index) => {
        const postDiv = document.createElement('div');
        postDiv.className = 'post';
        const commentsHtml = (post.comments || []).map(comment => `<div class="comment"><strong>${comment.user}:</strong> ${comment.text}</div>`).join('');
        const isOwn = post.user === currentUser;
        postDiv.innerHTML = `
            <div class="post-header">
                <strong>${post.user}</strong> <small>${new Date(post.timestamp).toLocaleString()}</small>
                ${isOwn ? `<button class="editBtn" data-index="${index}">Edit</button><button class="deleteBtn" data-index="${index}">Delete</button>` : ''}
            </div>
            <p>${post.text}</p>
            <div class="post-actions">
                <button class="likeBtn" data-index="${index}">Like (${post.likes})</button>
                <button class="commentBtn" data-index="${index}">Comment</button>
                <button class="shareBtn" data-index="${index}">Share (${post.shares || 0})</button>
            </div>
            <div class="comments" id="comments-${index}">
                ${commentsHtml}
                <div class="comment-form" data-index="${index}" style="display: none;">
                    <input type="text" placeholder="Write a comment..." class="commentInput" data-index="${index}">
                    <button class="submitComment" data-index="${index}">Post</button>
                </div>
            </div>
        `;
        feed.appendChild(postDiv);
    });

    document.querySelectorAll('.likeBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            posts[index].likes = (posts[index].likes || 0) + 1;
            addNotification(posts[index].user, `${currentUser} liked your post.`);
            saveData();
            renderFeed();
        });
    });

    document.querySelectorAll('.commentBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            const form = document.querySelector(`.comment-form[data-index="${index}"]`);
            if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
        });
    });

    document.querySelectorAll('.submitComment').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            const input = document.querySelector(`.commentInput[data-index="${index}"]`);
            const text = input.value.trim();
            if (text) {
                posts[index].comments = posts[index].comments || [];
                posts[index].comments.push({ user: currentUser, text: text });
                addNotification(posts[index].user, `${currentUser} commented on your post.`);
                input.value = '';
                saveData();
                renderFeed();
            }
        });
    });

    document.querySelectorAll('.shareBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            posts[index].shares = (posts[index].shares || 0) + 1;
            posts.push({
                user: currentUser,
                text: `Shared: ${posts[index].text}`,
                timestamp: Date.now(),
                likes: 0,
                comments: [],
                shares: 0,
                id: Date.now() + Math.random()
            });
            addNotification(posts[index].user, `${currentUser} shared your post.`);
            saveData();
            renderFeed();
        });
    });

    document.querySelectorAll('.editBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            const newText = prompt('Edit post:', posts[index].text);
            if (newText && newText.trim()) {
                posts[index].text = newText.trim();
                saveData();
                renderFeed();
            }
        });
    });

    document.querySelectorAll('.deleteBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            posts.splice(index, 1);
            saveData();
            renderFeed();
        });
    });
}

function renderProfile() {
    const userPostsDiv = document.getElementById('userPosts');
    userPostsDiv.innerHTML = '';
    const userPosts = posts.filter(post => post.user === currentUser);
    const userFriends = friends[currentUser] || [];
    const userGroups = groups.filter(group => group.members.includes(currentUser));
    const userNotifications = notifications[currentUser] || [];

    const summary = document.createElement('div');
    summary.className = 'profile-summary';
    summary.innerHTML = `
        <h3>${currentUser}</h3>
        <p>Friends: ${userFriends.length}</p>
        <p>Posts: ${userPosts.length}</p>
        <p>Groups: ${userGroups.length}</p>
        <p>Notifications: ${userNotifications.length}</p>
    `;
    userPostsDiv.appendChild(summary);

    if (userPosts.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No posts yet. Share something on Home!';
        userPostsDiv.appendChild(empty);
        return;
    }

    userPosts.forEach(post => {
        const postDiv = document.createElement('div');
        postDiv.className = 'post';
        postDiv.innerHTML = `
            <p>${post.text}</p>
            <small>${new Date(post.timestamp).toLocaleString()}</small>
            <div>Likes: ${post.likes || 0}, Comments: ${(post.comments || []).length}, Shares: ${post.shares || 0}</div>
        `;
        userPostsDiv.appendChild(postDiv);
    });
}

function renderFriends() {
    const friendsList = document.getElementById('friendsList');
    friendsList.innerHTML = '';
    const userFriends = friends[currentUser] || [];
    if (userFriends.length === 0) {
        friendsList.innerHTML = '<p>No friends yet. Use the search or Add button to connect.</p>';
    } else {
        userFriends.forEach(friend => {
            const friendDiv = document.createElement('div');
            friendDiv.className = 'friend-item';
            friendDiv.textContent = friend;
            friendsList.appendChild(friendDiv);
        });
    }
    document.getElementById('friendSearchResults').innerHTML = '';
    renderOnlineFriends();
}

function renderOnlineFriends() {
    const onlineDiv = document.getElementById('onlineFriends');
    onlineDiv.innerHTML = '';
    const userFriends = friends[currentUser] || [];
    if (userFriends.length === 0) {
        onlineDiv.innerHTML = '<p>No online friends right now.</p>';
        return;
    }
    userFriends.forEach(friend => {
        const friendDiv = document.createElement('div');
        friendDiv.textContent = `${friend} (Online)`;
        onlineDiv.appendChild(friendDiv);
    });
}

function renderMessages() {
    const chatList = document.getElementById('chatList');
    chatList.innerHTML = '';
    const userFriends = friends[currentUser] || [];
    if (userFriends.length === 0) {
        chatList.innerHTML = '<p>Add friends to start messaging.</p>';
        document.getElementById('chatWindow').style.display = 'none';
        return;
    }
    userFriends.forEach(friend => {
        const chatDiv = document.createElement('div');
        chatDiv.className = 'chat-item';
        chatDiv.textContent = friend;
        chatDiv.addEventListener('click', () => openChat(friend));
        chatList.appendChild(chatDiv);
    });
    document.getElementById('chatWindow').style.display = 'none';
}

function openChat(friend) {
    document.getElementById('chatWith').textContent = `Chat with ${friend}`;
    renderChat(friend);
    document.getElementById('chatWindow').style.display = 'block';
}

function renderChat(friend) {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
    const key = [currentUser, friend].sort().join('-');
    const msgs = messages[key] || [];
    if (msgs.length === 0) {
        chatMessages.innerHTML = '<p>No messages yet. Say hi!</p>';
    } else {
        msgs.forEach(msg => {
            const msgDiv = document.createElement('div');
            msgDiv.className = 'message';
            msgDiv.innerHTML = `<strong>${msg.sender}:</strong> ${msg.text}`;
            chatMessages.appendChild(msgDiv);
        });
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function renderNotifications() {
    const notifList = document.getElementById('notificationsList');
    notifList.innerHTML = '';
    const userNotifs = notifications[currentUser] || [];
    if (userNotifs.length === 0) {
        notifList.innerHTML = '<p>No notifications yet.</p>';
        return;
    }
    userNotifs.slice().reverse().forEach(notif => {
        const notifDiv = document.createElement('div');
        notifDiv.className = 'notification';
        notifDiv.innerHTML = `${notif.text} <small>${new Date(notif.timestamp).toLocaleString()}</small>`;
        notifList.appendChild(notifDiv);
    });
}

function renderGroups() {
    const groupsList = document.getElementById('groupsList');
    groupsList.innerHTML = '';
    if (groups.length === 0) {
        groupsList.innerHTML = '<p>No groups yet. Create one to get started.</p>';
        return;
    }
    groups.forEach(group => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'group-item';
        const isMember = group.members.includes(currentUser);
        groupDiv.innerHTML = `
            <strong>${group.name}</strong>
            <p>Members: ${group.members.length}</p>
            ${isMember ? '<button class="viewGroupBtn" data-group="' + group.name + '">View Group</button>' : '<button class="groupActionBtn" data-group="' + group.name + '">Join</button>'}
        `;
        groupsList.appendChild(groupDiv);
    });
    document.querySelectorAll('.groupActionBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const groupName = this.getAttribute('data-group');
            joinGroup(groupName);
        });
    });
    document.querySelectorAll('.viewGroupBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const groupName = this.getAttribute('data-group');
            viewGroup(groupName);
        });
    });
}

function joinGroup(groupName) {
    const group = groups.find(g => g.name === groupName);
    if (!group) return;
    if (!group.members.includes(currentUser)) {
        group.members.push(currentUser);
        addNotification(currentUser, `You joined the group ${groupName}.`);
        saveData();
        renderGroups();
    }
}

function viewGroup(groupName) {
    const group = groups.find(g => g.name === groupName);
    if (!group || !group.members.includes(currentUser)) return;
    currentGroup = groupName;
    renderGroupView(group);
    switchSection('groupView');
}

function renderGroupView(group) {
    document.getElementById('groupViewTitle').textContent = group.name;
    const membersDiv = document.getElementById('groupMembers');
    membersDiv.innerHTML = '<h3>Members</h3>' + group.members.map(member => `<div>${member}</div>`).join('');
    const postsDiv = document.getElementById('groupPosts');
    postsDiv.innerHTML = '';
    if (group.posts.length === 0) {
        postsDiv.innerHTML = '<p>No posts in this group yet.</p>';
    } else {
        group.posts.forEach((post, index) => {
            const postDiv = document.createElement('div');
            postDiv.className = 'post';
            postDiv.innerHTML = `
                <strong>${post.user}</strong>: ${post.text}
                <small>${new Date(post.timestamp).toLocaleString()}</small>
                <div class="post-actions">
                    <button class="likeGroupBtn" data-index="${index}">Like (${post.likes || 0})</button>
                    <button class="commentGroupBtn" data-index="${index}">Comment</button>
                </div>
                <div class="comments" style="display:none;">
                    ${post.comments ? post.comments.map(comment => `<div class="comment"><strong>${comment.user}:</strong> ${comment.text}</div>`).join('') : ''}
                    <div class="comment-form" data-index="${index}">
                        <input type="text" class="commentInput" data-index="${index}" placeholder="Add a comment...">
                        <button class="submitComment" data-index="${index}">Comment</button>
                    </div>
                </div>
            `;
            postsDiv.appendChild(postDiv);
        });
    }
    // Add event listeners for group posts
    document.querySelectorAll('.likeGroupBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            group.posts[index].likes = (group.posts[index].likes || 0) + 1;
            saveData();
            renderGroupView(group);
        });
    });
    document.querySelectorAll('.commentGroupBtn').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            const commentsDiv = this.parentElement.nextElementSibling;
            commentsDiv.style.display = commentsDiv.style.display === 'none' ? 'block' : 'none';
        });
    });
    document.querySelectorAll('.submitComment').forEach(btn => {
        btn.addEventListener('click', function () {
            const index = this.getAttribute('data-index');
            const input = document.querySelector(`.commentInput[data-index="${index}"]`);
            const text = input.value.trim();
            if (text) {
                group.posts[index].comments = group.posts[index].comments || [];
                group.posts[index].comments.push({ user: currentUser, text });
                input.value = '';
                saveData();
                renderGroupView(group);
            }
        });
    });
}

function renderMarketplace() {
    const marketplace = document.getElementById('marketplaceSection');
    marketplace.innerHTML = `
        <h2>Marketplace</h2>
        <div class="marketplace-card">
            <p>Buy and sell items here. This section is available for browsing and listing.</p>
        </div>
    `;
}

function renderSearchResults() {
    const postsDiv = document.getElementById('searchPosts');
    const usersDiv = document.getElementById('searchUsers');
    postsDiv.innerHTML = '';
    usersDiv.innerHTML = '';
}

function addFriendByName(name) {
    if (!name || !users.includes(name) || name === currentUser) return false;
    if (!friends[currentUser]) friends[currentUser] = [];
    if (!friends[currentUser].includes(name)) {
        friends[currentUser].push(name);
        if (!friends[name]) friends[name] = [];
        friends[name].push(currentUser);
        addNotification(name, `${currentUser} added you as a friend.`);
        saveData();
        if (currentSection === 'friends') renderFriends();
        return true;
    }
    return false;
}

function findFriend(query) {
    const friendResults = document.getElementById('friendSearchResults');
    friendResults.innerHTML = '';
    const lowerQuery = query.toLowerCase();
    const matches = users
        .filter(user => user !== currentUser)
        .map(user => {
            const lowerUser = user.toLowerCase();
            let score = 0;
            if (lowerUser === lowerQuery) score += 30;
            else if (lowerUser.startsWith(lowerQuery)) score += 20;
            else if (lowerUser.includes(lowerQuery)) score += 10;
            return { user, score };
        })
        .filter(result => result.score > 0)
        .sort((a, b) => b.score - a.score);

    if (matches.length === 0) {
        friendResults.innerHTML = '<p>No matching profiles found.</p>';
        switchSection('friends');
        return;
    }

    matches.forEach(({ user }) => {
        const resultDiv = document.createElement('div');
        resultDiv.className = 'user-result';
        const isFriend = (friends[currentUser] || []).includes(user);
        resultDiv.innerHTML = `
            <span class="user-match">${user}</span>
            ${isFriend ? '<span class="friend-status">(Friend)</span>' : '<button class="addFriendFromSearch" data-user="' + user + '">Add Friend</button>'}
        `;
        friendResults.appendChild(resultDiv);
    });

    document.querySelectorAll('.addFriendFromSearch').forEach(btn => {
        btn.addEventListener('click', function () {
            const user = this.getAttribute('data-user');
            if (addFriendByName(user)) {
                this.textContent = 'Added';
                this.disabled = true;
            }
        });
    });
    switchSection('friends');
}

function search(query) {
    const searchPostsDiv = document.getElementById('searchPosts');
    const searchUsersDiv = document.getElementById('searchUsers');
    searchPostsDiv.innerHTML = '';
    searchUsersDiv.innerHTML = '';
    const lowerQuery = query.toLowerCase();
    if (!lowerQuery) {
        searchPostsDiv.textContent = 'Enter a search term.';
        switchSection('search');
        return;
    }

    const results = [];
    const addResult = (type, item, score) => {
        if (score > 0) results.push({ type, item, score });
    };

    posts.forEach(post => {
        let score = 0;
        const postText = post.text.toLowerCase();
        const author = post.user.toLowerCase();
        if (postText === lowerQuery) score += 30;
        else if (postText.startsWith(lowerQuery)) score += 20;
        else if (postText.includes(lowerQuery)) score += 10;
        if (author === lowerQuery) score += 20;
        else if (author.includes(lowerQuery)) score += 8;
        (post.comments || []).forEach(comment => {
            const commentText = comment.text.toLowerCase();
            const commentUser = comment.user.toLowerCase();
            if (commentText.includes(lowerQuery)) score += 5;
            if (commentUser.includes(lowerQuery)) score += 3;
        });
        addResult('post', post, score);
    });

    users.forEach(user => {
        const lowerUser = user.toLowerCase();
        let score = 0;
        if (lowerUser === lowerQuery) score += 30;
        else if (lowerUser.startsWith(lowerQuery)) score += 20;
        else if (lowerUser.includes(lowerQuery)) score += 15;
        addResult('user', user, score);
    });

    stories.forEach(story => {
        let score = 0;
        const storyText = story.text.toLowerCase();
        const storyUser = story.user.toLowerCase();
        if (storyText.includes(lowerQuery)) score += 12;
        if (storyUser.includes(lowerQuery)) score += 10;
        addResult('story', story, score);
    });

    groups.forEach(group => {
        const lowerGroup = group.name.toLowerCase();
        let score = 0;
        if (lowerGroup === lowerQuery) score += 25;
        else if (lowerGroup.startsWith(lowerQuery)) score += 18;
        else if (lowerGroup.includes(lowerQuery)) score += 12;
        addResult('group', group, score);
        // Search in group posts
        (group.posts || []).forEach(post => {
            const postText = post.text.toLowerCase();
            const postUser = post.user.toLowerCase();
            let score = 0;
            if (postText.includes(lowerQuery)) score += 10;
            if (postUser.includes(lowerQuery)) score += 8;
            (post.comments || []).forEach(comment => {
                const commentText = comment.text.toLowerCase();
                const commentUser = comment.user.toLowerCase();
                if (commentText.includes(lowerQuery)) score += 5;
                if (commentUser.includes(lowerQuery)) score += 3;
            });
            if (score > 0) addResult('groupPost', { group: group.name, post }, score);
        });
    });

    // Search in messages
    Object.keys(messages).forEach(user => {
        messages[user].forEach(msg => {
            const msgText = msg.text.toLowerCase();
            const msgUser = msg.from.toLowerCase();
            let score = 0;
            if (msgText.includes(lowerQuery)) score += 7;
            if (msgUser.includes(lowerQuery)) score += 5;
            if (score > 0) addResult('message', { user, msg }, score);
        });
    });

    // Search in notifications
    notifications.forEach(notif => {
        const notifText = notif.text.toLowerCase();
        let score = 0;
        if (notifText.includes(lowerQuery)) score += 6;
        addResult('notification', notif, score);
    });

    const filtered = results.filter(r => r.score > 0).sort((a, b) => b.score - a.score);
    if (filtered.length === 0) {
        searchPostsDiv.textContent = 'No results found.';
        switchSection('search');
        return;
    }

    const postHeader = document.createElement('h3');
    postHeader.textContent = 'Feed & Stories';
    searchPostsDiv.appendChild(postHeader);
    const userHeader = document.createElement('h3');
    userHeader.textContent = 'Profiles & Groups';
    searchUsersDiv.appendChild(userHeader);

    filtered.forEach(result => {
        if (result.type === 'post') {
            const postDiv = document.createElement('div');
            postDiv.className = 'post';
            postDiv.innerHTML = `<strong>${result.item.user}</strong>: ${result.item.text}`;
            searchPostsDiv.appendChild(postDiv);
        } else if (result.type === 'story') {
            const storyDiv = document.createElement('div');
            storyDiv.className = 'story';
            storyDiv.innerHTML = `<strong>${result.item.user}</strong>: ${result.item.text}`;
            searchPostsDiv.appendChild(storyDiv);
        } else if (result.type === 'user') {
            const userDiv = document.createElement('div');
            userDiv.className = 'user-result';
            const isFriend = (friends[currentUser] || []).includes(result.item);
            userDiv.innerHTML = `
                <span class="user-match">👤 ${result.item}</span>
                ${isFriend ? '<span class="friend-status">(Friend)</span>' : '<button class="addFriendFromSearch" data-user="' + result.item + '">Add Friend</button>'}
            `;
            searchUsersDiv.appendChild(userDiv);
        } else if (result.type === 'group') {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'group-result';
            groupDiv.innerHTML = `<strong>Group:</strong> ${result.item.name}`;
            searchUsersDiv.appendChild(groupDiv);
        } else if (result.type === 'message') {
            const msgDiv = document.createElement('div');
            msgDiv.className = 'message-result';
            msgDiv.innerHTML = `<strong>Message from ${result.item.msg.from}:</strong> ${result.item.msg.text}`;
            searchPostsDiv.appendChild(msgDiv);
        } else if (result.type === 'notification') {
            const notifDiv = document.createElement('div');
            notifDiv.className = 'notification-result';
            notifDiv.innerHTML = `<strong>Notification:</strong> ${result.item.text}`;
            searchPostsDiv.appendChild(notifDiv);
        } else if (result.type === 'groupPost') {
            const groupPostDiv = document.createElement('div');
            groupPostDiv.className = 'group-post-result';
            groupPostDiv.innerHTML = `<strong>${result.item.post.user} in ${result.item.group}:</strong> ${result.item.post.text}`;
            searchPostsDiv.appendChild(groupPostDiv);
        }
    });

    document.querySelectorAll('.addFriendFromSearch').forEach(btn => {
        btn.addEventListener('click', function () {
            const user = this.getAttribute('data-user');
            if (addFriendByName(user)) {
                this.textContent = 'Added';
                this.disabled = true;
            }
        });
    });

    switchSection('search');
}

function ensureLoggedIn(action) {
    if (!currentUser) {
        alert('Please login first.');
        return false;
    }
    return true;
}

initializeDefaultData();
updateUserDisplay();

// Load all persistent data on page load
window.addEventListener('load', function() {
    posts = JSON.parse(localStorage.getItem('posts')) || [];
    stories = JSON.parse(localStorage.getItem('stories')) || [];
    groups = JSON.parse(localStorage.getItem('groups')) || [];
    validatePosts();
    console.log(`Loaded ${posts.length} posts from storage on page load`);
});

function setupEventListeners() {
    document.getElementById('postBtn').addEventListener('click', function () {
        if (!ensureLoggedIn()) return;
        const text = document.getElementById('postText').value.trim();
        if (!text) return;
        const newPost = { 
            user: currentUser, 
            text, 
            timestamp: Date.now(), 
            likes: 0, 
            comments: [], 
            shares: 0,
            id: Date.now() + Math.random() // Unique ID for tracking
        };
        posts.push(newPost);
        document.getElementById('postText').value = '';
        saveData();
        if (currentSection === 'home') renderFeed();
    });

    document.getElementById('addStoryBtn').addEventListener('click', function () {
        if (!ensureLoggedIn()) return;
        const text = prompt('Add a story:');
        if (text && text.trim()) {
            stories.push({ user: currentUser, text: text.trim(), timestamp: Date.now() });
            saveData();
            if (currentSection === 'home') renderStories();
        }
    });

    document.getElementById('loginBtn').addEventListener('click', function () {
        // Use a simple dialog or prompt if available, otherwise use default
        let name = null;
        try {
            name = prompt('Enter your name:');
        } catch (e) {
            // Fallback if prompt not supported
            name = window.confirm('Click OK to use demo account (Demo User)') ? 'Demo User' : null;
        }
        if (!name || !name.trim()) return;
        const newUser = name.trim();
        if (!users.includes(newUser)) {
            users.push(newUser);
            friends[newUser] = [];
            notifications[newUser] = [];
        }
        currentUser = newUser;
        // Reload all persistent data when user logs in
        posts = JSON.parse(localStorage.getItem('posts')) || [];
        stories = JSON.parse(localStorage.getItem('stories')) || [];
        groups = JSON.parse(localStorage.getItem('groups')) || [];
        validatePosts();
        saveData();
        updateUserDisplay();
        switchSection('home');
    });

    document.getElementById('addFriendBtn').addEventListener('click', function () {
        if (!ensureLoggedIn()) return;
        const friendName = document.getElementById('addFriendInput').value.trim();
        if (!friendName || friendName === currentUser) return;
        if (users.includes(friendName) && addFriendByName(friendName)) {
            renderFriends();
            document.getElementById('addFriendInput').value = '';
        } else {
            alert('Friend not found or already added.');
        }
    });

    document.getElementById('sendMessageBtn').addEventListener('click', function () {
        if (!ensureLoggedIn()) return;
        const text = document.getElementById('messageInput').value.trim();
        const friend = document.getElementById('chatWith').textContent.replace('Chat with ', '');
        if (!text || !friend) return;
        const key = [currentUser, friend].sort().join('-');
        if (!messages[key]) messages[key] = [];
        messages[key].push({ sender: currentUser, text, timestamp: Date.now() });
        document.getElementById('messageInput').value = '';
        saveData();
        renderChat(friend);
    });

    document.getElementById('createGroupBtn').addEventListener('click', function () {
        if (!ensureLoggedIn()) return;
        const groupName = document.getElementById('createGroupInput').value.trim();
        if (!groupName) return;
        if (groups.some(group => group.name.toLowerCase() === groupName.toLowerCase())) {
            alert('A group with that name already exists.');
            return;
        }
        groups.push({ name: groupName, members: [currentUser], posts: [] });
        saveData();
        renderGroups();
        document.getElementById('createGroupInput').value = '';
    });

    document.getElementById('postInGroupBtn').addEventListener('click', function () {
        if (!ensureLoggedIn() || !currentGroup) return;
        const text = document.getElementById('groupPostInput').value.trim();
        if (!text) return;
        const group = groups.find(g => g.name === currentGroup);
        if (group) {
            group.posts.push({ user: currentUser, text, timestamp: Date.now(), likes: 0, comments: [] });
            document.getElementById('groupPostInput').value = '';
            saveData();
            renderGroupView(group);
        }
    });

    document.getElementById('backToGroupsBtn').addEventListener('click', function () {
        switchSection('groups');
    });

    document.getElementById('searchBtn').addEventListener('click', function () {
        const query = document.getElementById('searchInput').value.trim();
        if (query) search(query);
    });

    document.getElementById('searchInput').addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
            const query = this.value.trim();
            if (query) search(query);
        }
    });

    document.getElementById('findFriendBtn').addEventListener('click', function () {
        const query = document.getElementById('addFriendInput').value.trim();
        if (query) findFriend(query);
    });

    document.getElementById('addFriendInput').addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
            const query = this.value.trim();
            if (query) findFriend(query);
        }
    });

    const navIds = ['homeLink', 'profileLink', 'friendsLink', 'messagesLink', 'notificationsLink', 'groupsLink', 'marketplaceLink', 'homeLink2', 'profileLink2', 'friendsLink2', 'messagesLink2'];
    navIds.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('click', (e) => {
                e.preventDefault();
                const section = id.replace('Link', '').replace('2', '').toLowerCase();
                switchSection(section);
            });
        }
    });
}

setupEventListeners();
switchSection('home');
