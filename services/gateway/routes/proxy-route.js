import 'dotenv/config.js';  
// Load environment variables from .env file

const ROUTES = [
    {
        url: "/auth-service",  // Incoming request path to match
        auth: false,  // (Optional) Indicates whether authentication is required
        proxy: {
            target: process.env.AUTH_SERVICE_URL,  // Target microservice URL from env
            changeOrigin: true,  // Change the origin header to the target URL
            pathRewrite: {
                [`^/auth-service`]: "",  // Remove '/auth-service' prefix when forwarding
            },
        },
    },
    {
        url: "/logs-service",  
        auth: false,  
        proxy: {
            target: process.env.LOGS_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/logs-service`]: "",  
            },
        },
    },
    {
        url: "/common-service",  
        auth: false,  
        proxy: {
            target: process.env.COMMON_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/common-service`]: "",  
            },
        },
    },
    {
        url: "/questionnaire-service",  
        auth: false,  
        proxy: {
            target: process.env.QUESTIONNAIRE_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/questionnaire-service`]: "",  
            },
        },
    },
    {
        url: "/subscription-service",  
        auth: false,  
        proxy: {
            target: process.env.SUBSCRIPTION_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/subscription-service`]: "",  
            },
        },
    },
    {
        url: "/videocalling-service",  
        auth: false,  
        proxy: {
            target: process.env.VIDEOCALLING_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/videocalling-service`]: "",  
            },
        },
    },
    {
        url: "/appointment-service",  
        auth: false,  
        proxy: {
            target: process.env.APPOINTMENT_SERVICE_URL,  
            changeOrigin: true,  
            pathRewrite: {
                [`^/appointment-service`]: "",  
            },
        },
    },
];

export const proxyRoute = ROUTES;  
// Export the routes so they can be used by the proxy setup function
