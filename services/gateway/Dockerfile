# ----------------------------------------
# Base Image
# ----------------------------------------
    FROM node:18  
    # Use official Node.js v18 image as the base
    
    # ----------------------------------------
    # Working Directory
    # ----------------------------------------
    WORKDIR /var/www/gateway  
    # Set working directory inside the container
    
    # ----------------------------------------
    # Dependency Installation
    # ----------------------------------------
    COPY package*.json ./  
    # Copy dependency manifests (package.json & package-lock.json)
    
    RUN npm install  
    # Install project dependencies locally
    
    RUN npm install -g npm@10.7.0 nodemon dotenv dotenv-cli  
    # Globally install required CLI tools and a specific npm version
    
    # ----------------------------------------
    # Application Code
    # ----------------------------------------
    COPY . .  
    # Copy all source files into the container
    
    # ----------------------------------------
    # Runtime Configuration
    # ----------------------------------------
    EXPOSE 9342  
    # Expose port 9136 for container communication
    
    CMD ["npm", "start"]  
    # Start the application using the defined npm script
    