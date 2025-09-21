# Front end for mini encrypted chat app

### Download dependencies
`npm install`

### Start the app
`npm start`

note, line 38:  
  ```ws.current = new WebSocket(`ws://{SERVER_IP}:8000/ws/${currentUser}`);```
  Change SERVER_IP to your server's IP address