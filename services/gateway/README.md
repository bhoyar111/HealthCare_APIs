# Imria Telehealth App (Gateway service)

# Gateway Service

## Overview
This Gateway Service acts as an entry point to your microservices architecture. It uses **Express** and **http-proxy-middleware** to forward requests to the appropriate internal services.

## Features
- Request forwarding to microservices (proxy)
- Easy route configuration
- CORS enabled
- Environment-based configuration via `.env`
- Built with Node.js and Express

###  Folder Structure
gateway/
├── Dockerfile
├── env/
│ └── .env.local
├── middleware/
│ └── proxy.js
├── routes/
│ └── proxy-route.js
├── package.json
├── index.js
└── README.md


### Important Command
Run -->    docker-compose -f docker-compose-local.yml up --build
Down COnatiner -->   docker-compose -f docker-compose-local.yml down
Open new bash -->  Install Packages -->  docker exec -it <conatiner_name> sh
List out all the container --> docker container ls 
