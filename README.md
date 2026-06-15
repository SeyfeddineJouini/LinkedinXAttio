# LinkedinXAttio
A Chrome extension that scrapes LinkedIn company data and seamlessly syncs it with Attio CRM using a backend-driven exact matching and deduplication system. 
 
#  Installation

---

##  1. Clone the repository

git clone https://github.com/SeyfeddineJouini/LinkedinXAttion.git

cd LinkedinXAttion

## 2. Initialize and download dependencies
 
 go mod download

## 3. Ngrok  
ngrok exposes your local server to the internet with a public HTTPS URL.

Why is ngrok required? 

1. Chrome extensions cannot call localhost
2. 
3. Attio OAuth requires a public redirect URL

### Install ngrok

Go to:

https://ngrok.com/download 

### Authenticate ngrok

Create an account and get your token

Open acommand terminal and paste : 

ngrok config add-authtoken YOUR_NGROK_TOKEN

### Start ngrok

ngrok http Num_PORT 

### Output example:

Forwarding https://xxxx.ngrok-free.dev → http://localhost:8085


## 4. Attio API Configuration
To use this project, you must configure an Attio developer application.

### Create an Attio App
Go to:
  https://build.attio.com/

### Configure OAuth
In the Attio dashboard:

Go to the OAuth tab
You will find:

ATTIO_CLIENT_ID
ATTIO_CLIENT_SECRET

###  Set Redirect URI
Add:
https://your-ngrok-url/auth/attio/callback

### OAuth Flow URL
Your backend exposes:
https://your-ngrok-url/auth/attio/start
 This is used by the extension to initiate authentication.
 
## 5. Create .env
Create a copy of .env.example => .env file in the root folder:

ATTIO_REDIRECT_URI=https://xxxx.ngrok-free.dev/auth/attio/callback
### Warning : 
Redirect URI must match EXACTLY with Attio dashboard
You must use ngrok (NOT localhost)
Keep client_secret private


## Extension Configuration:
In popup.js and background.js : 
const API_URL = "https://xxxx.ngrok-free.dev";


# Chrome Extension Setup 

1. Open Google Chrome  

2. Navigate to: 
chrome://extensions/

3. add Extension

# Use of the extension

## Start the backend : 
docker compose up --build 

## Use of the extension 
go to a company linkedin page for example: 
https://www.linkedin.com/company/google/

U can see a green flag that appears on the extension icon.
























