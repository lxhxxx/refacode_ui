FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 12001

# Start in development mode
# Host 0.0.0.0 is needed for Docker networking
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
