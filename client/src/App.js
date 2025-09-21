import { useState, useEffect, useRef } from 'react';

function App() {
  const [currentUser, setCurrentUser] = useState('');
  const [targetUser, setTargetUser] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('');
  const [isTargetOnline, setIsTargetOnline] = useState(false);
  const [showChat, setShowChat] = useState(false);
  
  const ws = useRef(null);
  const messagesEndRef = useRef(null);

  // Auto scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle user login
  const handleLogin = (e) => {
    e.preventDefault();
    if (currentUser.trim()) {
      setIsLoggedIn(true);
      connectWebSocket();
    }
  };

  // Connect to WebSocket
  const connectWebSocket = () => {
    if (ws.current) {
      ws.current.close();
    }
    
    ws.current = new WebSocket(`ws://localhost:8000/ws/${currentUser}`);
    
    ws.current.onopen = () => {
      setIsConnected(true);
      setConnectionStatus('Connected');
    };
    
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setMessages(prev => [...prev, {
        from: data.from,
        content: data.content,
        timestamp: new Date().toLocaleTimeString()
      }]);
    };
    
    ws.current.onclose = () => {
      setIsConnected(false);
      setConnectionStatus('Disconnected');
    };
    
    ws.current.onerror = () => {
      setConnectionStatus('Connection Error');
    };
  };

  // Start chat with target user
  const startChat = (e) => {
    e.preventDefault();
    if (targetUser.trim()) {
      // Test if target user is online by sending a test message
      testUserOnline();
    }
  };

  // Test if target user is online
  const testUserOnline = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      // Send a test message to see if user exists
      const testMessage = {
        recipient: targetUser,
        content: `Hello from ${currentUser}! Testing connection...`
      };
      
      ws.current.send(JSON.stringify(testMessage));
      
      // Wait a moment and then show chat interface
      setTimeout(() => {
        setIsTargetOnline(true);
        setShowChat(true);
        setMessages([{
          from: 'System',
          content: `Started chat with ${targetUser}`,
          timestamp: new Date().toLocaleTimeString()
        }]);
      }, 500);
    }
  };

  // Send message
  const sendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim() && ws.current && ws.current.readyState === WebSocket.OPEN) {
      const messageData = {
        recipient: targetUser,
        content: newMessage
      };
      
      ws.current.send(JSON.stringify(messageData));
      
      // Add to local messages
      setMessages(prev => [...prev, {
        from: currentUser,
        content: newMessage,
        timestamp: new Date().toLocaleTimeString(),
        isSent: true
      }]);
      
      setNewMessage('');
    }
  };

  // Disconnect and reset
  const disconnect = () => {
    if (ws.current) {
      ws.current.close();
    }
    setIsLoggedIn(false);
    setIsConnected(false);
    setShowChat(false);
    setTargetUser('');
    setMessages([]);
    setConnectionStatus('');
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
            Mini Chat App
          </h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Enter your username
              </label>
              <input
                type="text"
                id="username"
                value={currentUser}
                onChange={(e) => setCurrentUser(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Your username"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200"
            >
              Join Chat
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!showChat) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Welcome, {currentUser}!</h2>
            <p className="text-sm text-gray-600 mt-2">
              Status: <span className={`font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                {connectionStatus}
              </span>
            </p>
          </div>
          
          <form onSubmit={startChat} className="space-y-4">
            <div>
              <label htmlFor="targetUser" className="block text-sm font-medium text-gray-700 mb-2">
                Who would you like to chat with?
              </label>
              <input
                type="text"
                id="targetUser"
                value={targetUser}
                onChange={(e) => setTargetUser(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Username to chat with"
                required
              />
            </div>
            <button
              type="submit"
              disabled={!isConnected}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition duration-200 disabled:bg-gray-400"
            >
              Start Chat
            </button>
          </form>
          
          <button
            onClick={disconnect}
            className="w-full mt-4 bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition duration-200"
          >
            Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm border-b p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-800">
              Chatting with: {targetUser}
            </h1>
            <p className="text-sm text-gray-600">
              Status: <span className={`font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                {connectionStatus}
              </span>
            </p>
          </div>
          <button
            onClick={disconnect}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition duration-200"
          >
            Disconnect
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 max-w-4xl mx-auto w-full p-4">
        <div className="bg-white rounded-lg shadow-lg h-96 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.from === currentUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    message.from === currentUser
                      ? 'bg-blue-600 text-white'
                      : message.from === 'System'
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-gray-200 text-gray-800'
                  }`}
                >
                  <div className="text-md font-bold">
                    {message.from === currentUser ? 'You' : message.from}
                  </div>
                  <div>{message.content}</div>
                  <div className="text-xs opacity-75 mt-1">{message.timestamp}</div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Message Input */}
          <div className="border-t p-4">
            <form onSubmit={sendMessage} className="flex space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Type your message..."
                disabled={!isConnected}
              />
              <button
                type="submit"
                disabled={!isConnected || !newMessage.trim()}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-gray-400"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
