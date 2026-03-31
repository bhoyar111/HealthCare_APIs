import { createProxyMiddleware } from 'http-proxy-middleware'; 
// Import the proxy middleware to forward requests

export const setupProxies = (app, routes) => {
    // Function to register all proxy routes to the Express app
    routes.forEach(r => {
        app.use(r.url, createProxyMiddleware(r.proxy));    
    });
};

