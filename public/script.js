document.addEventListener('DOMContentLoaded', () => {
  // --- Theme Switcher Logic ---
  const themeToggle = document.getElementById('theme-toggle');

  // Function to set a given theme
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    themeToggle.checked = theme === 'dark';
  }

  // Get the current theme from local storage on load
  const currentTheme = localStorage.getItem('theme') || 'light';
  setTheme(currentTheme);

  // Add event listener for the theme toggle
  themeToggle.addEventListener('change', function() {
    const newTheme = this.checked ? 'dark' : 'light';
    setTheme(newTheme);
  });

  // --- Chat Logic ---
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');

  // --- SVG Icons ---
  const botIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12,2A2,2 0 0,1 14,4V6H10V4A2,2 0 0,1 12,2M18,10V12H21.5C21.78,12 22,12.22 22,12.5V14.5C22,14.78 21.78,15 21.5,15H18V16A2,2 0 0,1 16,18H8A2,2 0 0,1 6,16V15H2.5C2.22,15 2,14.78 2,14.5V12.5C2,12.22 2.22,12 2.5,12H6V10A2,2 0 0,1 8,8H16A2,2 0 0,1 18,10M10,14H14V15H10V14Z" /></svg>`;
  const userIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z" /></svg>`;

  // Helper function to add messages to the chat box
  const createMessageRow = (sender, content = null) => {
    const messageRow = document.createElement('div');
    messageRow.classList.add('message-row', sender);

    const avatar = document.createElement('div');
    avatar.classList.add('avatar-icon');
    avatar.innerHTML = sender === 'user' ? userIconSvg : botIconSvg;

    const messageBubble = document.createElement('div');
    messageBubble.classList.add('chat-message', `${sender}-message`);

    if (content) {
      messageBubble.innerHTML = content;
    }

    if (sender === 'user') {
      messageRow.appendChild(messageBubble);
      messageRow.appendChild(avatar);
    } else {
      messageRow.appendChild(avatar);
      messageRow.appendChild(messageBubble);
    }
    
    chatBox.appendChild(messageRow);
    chatBox.scrollTop = chatBox.scrollHeight;
    
    return { messageRow, messageBubble };
  };

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userMessage = userInput.value.trim();

    if (!userMessage) {
      return;
    }

    // 1. Add user's message to the chat box
    createMessageRow('user', userMessage);
    userInput.value = '';

    // 2. Show a temporary "Thinking..." bot message with animation
    const { messageBubble: thinkingMessageBubble } = createMessageRow('bot');
    thinkingMessageBubble.classList.add('thinking-container');
    thinkingMessageBubble.innerHTML = `
      <div class="thinking-animation">
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;

    // 3. Send the user's message to the backend
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversation: [{ role: 'user', text: userMessage }],
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from server.');
      }

      const data = await response.json();
      
      // 4. Replace "Thinking..." with the AI's reply or an error message
      thinkingMessageBubble.classList.remove('thinking-container');

      if (data && data.result) {
        let formattedResult = data.result;
        
        // Convert markdown-like formatting to HTML
        formattedResult = formattedResult.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        formattedResult = formattedResult.replace(/\n\s*\*/g, '<br>• ');
        formattedResult = formattedResult.replace(/ \*/g, '<br>• ');

        thinkingMessageBubble.innerHTML = formattedResult;
      } else {
        thinkingMessageBubble.innerHTML = 'Sorry, no response received.';
      }
    } catch (error) {
      console.error('Error fetching chat response:', error);
      thinkingMessageBubble.classList.remove('thinking-container');
      thinkingMessageBubble.innerHTML = 'Failed to get response from server.';
    } finally {
      chatBox.scrollTop = chatBox.scrollHeight;
    }
  });
});