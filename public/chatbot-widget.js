(function () {
  const params = new URLSearchParams(location.search);
  const siteKey = params.get('site_key') || 'demo-site';

  // Create styles
  const style = document.createElement('style');
  style.textContent = `
    #cs-chatbot-widget {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    #cs-chatbot-container {
      position: absolute;
      right: 0;
      bottom: 80px;
      width: 380px;
      height: 600px;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 48px rgba(0, 0, 0, 0.25);
      background: white;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      opacity: 0;
      visibility: hidden;
      transform: translateY(20px) scale(0.95);
    }

    #cs-chatbot-container.open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
    }

    #cs-chatbot-iframe {
      width: 100%;
      height: 100%;
      border: none;
    }

    #cs-chatbot-button {
      position: relative;
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      animation: pulse-shadow 2s infinite;
    }

    @keyframes pulse-shadow {
      0%, 100% {
        box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
      }
      50% {
        box-shadow: 0 8px 32px rgba(102, 126, 234, 0.6);
      }
    }

    #cs-chatbot-button:hover {
      transform: scale(1.1);
      box-shadow: 0 12px 32px rgba(102, 126, 234, 0.5);
    }

    #cs-chatbot-button:active {
      transform: scale(1.05);
    }

    #cs-chatbot-button .icon {
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    #cs-chatbot-button .icon-close {
      position: absolute;
      opacity: 0;
      transform: rotate(90deg);
    }

    #cs-chatbot-button.open .icon-chat {
      opacity: 0;
      transform: rotate(-90deg);
    }

    #cs-chatbot-button.open .icon-close {
      opacity: 1;
      transform: rotate(0deg);
    }

    #cs-chatbot-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 20px;
      height: 20px;
      background: #ef4444;
      border-radius: 50%;
      display: none;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 11px;
      font-weight: bold;
      border: 2px solid white;
      animation: bounce-badge 0.5s ease;
    }

    @keyframes bounce-badge {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.2); }
    }

    #cs-chatbot-badge.show {
      display: flex;
    }

    @media (max-width: 480px) {
      #cs-chatbot-container {
        width: calc(100vw - 32px);
        height: calc(100vh - 120px);
        right: 16px;
        bottom: 96px;
      }
      
      #cs-chatbot-widget {
        right: 16px;
        bottom: 16px;
      }
    }
  `;
  document.head.appendChild(style);

  // Create widget container
  const widget = document.createElement('div');
  widget.id = 'cs-chatbot-widget';

  // Create chat container
  const container = document.createElement('div');
  container.id = 'cs-chatbot-container';

  // Create iframe
  const iframe = document.createElement('iframe');
  iframe.id = 'cs-chatbot-iframe';
  // Always point to the chatbot app URL, not the parent page
  iframe.src = `https://chatbot-marketplace-try.contentstackapps.com/chat-ui?site_key=${encodeURIComponent(siteKey)}`;
  iframe.setAttribute('title', 'AI Chatbot Assistant');

  // Create toggle button
  const button = document.createElement('button');
  button.id = 'cs-chatbot-button';
  button.setAttribute('aria-label', 'Toggle chat');
  
  const iconChat = document.createElement('span');
  iconChat.className = 'icon icon-chat';
  iconChat.textContent = '💬';
  
  const iconClose = document.createElement('span');
  iconClose.className = 'icon icon-close';
  iconClose.textContent = '✕';

  // Create notification badge
  const badge = document.createElement('div');
  badge.id = 'cs-chatbot-badge';
  badge.textContent = '1';

  button.appendChild(iconChat);
  button.appendChild(iconClose);
  button.appendChild(badge);

  // Toggle chat
  let isOpen = false;
  button.addEventListener('click', () => {
    isOpen = !isOpen;
    if (isOpen) {
      container.classList.add('open');
      button.classList.add('open');
      badge.classList.remove('show');
    } else {
      container.classList.remove('open');
      button.classList.remove('open');
    }
  });

  // Assemble widget
  container.appendChild(iframe);
  widget.appendChild(container);
  widget.appendChild(button);
  document.body.appendChild(widget);

  // Show badge after 3 seconds (simulating new message)
  setTimeout(() => {
    if (!isOpen) {
      badge.classList.add('show');
    }
  }, 3000);
})();
