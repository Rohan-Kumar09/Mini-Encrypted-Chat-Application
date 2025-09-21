from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, List
import json
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store active WebSocket connections per user
active_connections: Dict[str, List[WebSocket]] = {}

async def connect_user(user: str, websocket: WebSocket):
    """Connect a user to the WebSocket"""
    await websocket.accept()
    if user not in active_connections:
        active_connections[user] = []
    active_connections[user].append(websocket)
    logger.info(f"User {user} connected. Total connections for {user}: {len(active_connections[user])}")
    logger.info(f"Currently online users: {list(active_connections.keys())}")

def disconnect_user(user: str, websocket: WebSocket):
    """Disconnect a user from the WebSocket"""
    
    if user in active_connections:
        try:
            active_connections[user].remove(websocket)
            if not active_connections[user]:
                del active_connections[user]
            logger.info(f"User {user} disconnected. Remaining online users: {list(active_connections.keys())}")
        except ValueError:
            logger.warning(f"WebSocket for user {user} was not in the list")

async def send_personal_message(user: str, message: dict):
    """Send a message to a specific user"""
    if user in active_connections:
        logger.info(f"Sending message to {user}: {message}")
        disconnected_sockets = []
        
        for ws in active_connections[user]:
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.error(f"Failed to send message to {user}: {e}")
                disconnected_sockets.append(ws)
        
        # Remove disconnected sockets
        for ws in disconnected_sockets:
            disconnect_user(user, ws)
    else:
        logger.warning(f"User {user} is not online")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "WebSocket Chat Server is running", 
        "online_users": list(active_connections.keys()),
        "total_connections": sum(len(conns) for conns in active_connections.values())
    }

@app.get("/users/")
async def get_online_users():
    """Get list of currently online users"""
    return {
        "online_users": list(active_connections.keys()),
        "user_count": len(active_connections)
    }

@app.websocket("/ws/{user}")
async def websocket_endpoint(websocket: WebSocket, user: str):
    """WebSocket endpoint for chat"""
    logger.info(f"WebSocket connection attempt for user: {user}")
    
    await connect_user(user, websocket)
    
    try:
        while True:
            # Receive message from user
            data = await websocket.receive_json()
            logger.info(f"Received message from {user}: {data}")
            
            # Extract recipient and content
            recipient = data.get("recipient")
            content = data.get("content")
            
            if recipient and content:
                # Send message to recipient
                message = {
                    "from": user,
                    "content": content,
                    "timestamp": None  # Frontend will add timestamp
                }
                await send_personal_message(recipient, message)
            else:
                logger.warning(f"Invalid message format from {user}: {data}")
                
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for user: {user}")
        disconnect_user(user, websocket)

        for other_user in active_connections:
            if other_user != user:
                await send_personal_message(other_user, {"from": "System", "content": f"User {user} has left the chat"})

    except Exception as e:
        logger.error(f"Error in WebSocket for user {user}: {e}")
        disconnect_user(user, websocket)

        for other_user in active_connections:
            if other_user != user:
                await send_personal_message(other_user, {"from": "System", "content": f"User {user} has left the chat"})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)