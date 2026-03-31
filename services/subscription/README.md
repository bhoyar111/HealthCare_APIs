# Imria Telehealth App (Subscription service)

## Overview
The Subscription Service handles all logic related to subscription plans, including plan creation, updates, and management. Only administrators can manage the plans.

## Features
-Admin-only plan creation and modification
-Support for multiple subscription tiers
-Plan assignment to users
-Easy integration with other services
-Dockerized for local development and deployment

### Important Command
Run -->    docker-compose -f docker-compose-local.yml up --build
Down COnatiner -->   docker-compose -f docker-compose-local.yml down
List out all the container --> docker container ls 
Install Packages -->  docker exec -it <conatiner_name> sh