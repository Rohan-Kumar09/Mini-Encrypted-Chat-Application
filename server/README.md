

## MiniChatApp Server
A simple chat server using FastAPI.

### Prerequisites

### make a virtual environment and activate it:
`python -m venv venv`  
`cd server`  
`.\Scripts\Activate.ps1` (for Windows PowerShell)  
`source venv/bin/activate` (for macOS/Linux)

### Run the following command to install the required packages:
`pip install -r dependencies.txt`

## To run the FastAPI server, use the following command:
`uvicorn server:app --reload`

### Notes:

- Using unique usernames is user's responsibility. If you use the same username from multiple clients, then messages will not be delivered to all users with your username.
- After updating the python server code, restart the server for changes to take effect.