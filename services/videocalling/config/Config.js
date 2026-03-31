import dotenv from "dotenv";
import path from "path";

const currentEnv = process.env.NODE_ENV;
const envFile = path.resolve(process.cwd(), `env/.env.${currentEnv}`);

dotenv.config({ path: envFile });

const config = {
  development: {
    DB: {
      HOST: process.env.DB_HOST,
      PORT: process.env.DB_PORT,
      DATABASE: process.env.DB_DATABASE,
      USERNAME: process.env.USERNAME,
      PASSWORD: process.env.PASSWORD,
    },
    PORT: process.env.PORT,
    BASE_PATH: process.env.BASE_PATH,
    CRYPTO_SECRET_KEY: process.env.CRYPTO_SECRET_KEY,
    OTP_EXPIRATION: process.env.OTP_EXPIRATION,
    SEND_ATTEMPTS: process.env.SEND_ATTEMPTS,
    OTP_TRY_AFTER: process.env.OTP_TRY_AFTER,
    OTP_LIMIT_EXCEED_WITHIN: process.env.OTP_LIMIT_EXCEED_WITHIN,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    VONAGE_API_KEY: process.env.VONAGE_API_KEY,
    VONAGE_APP_ID: process.env.VONAGE_APP_ID
  },
  staging: {
    DB: {
      HOST: process.env.DB_HOST,
      PORT: process.env.DB_PORT,
      DATABASE: process.env.DB_DATABASE,
      USERNAME: process.env.USERNAME,
      PASSWORD: process.env.PASSWORD,
    },
    PORT: process.env.PORT,
    BASE_PATH: process.env.BASE_PATH,
    CRYPTO_SECRET_KEY: process.env.CRYPTO_SECRET_KEY,
    OTP_EXPIRATION: process.env.OTP_EXPIRATION,
    SEND_ATTEMPTS: process.env.SEND_ATTEMPTS,
    OTP_TRY_AFTER: process.env.OTP_TRY_AFTER,
    OTP_LIMIT_EXCEED_WITHIN: process.env.OTP_LIMIT_EXCEED_WITHIN,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    VONAGE_API_KEY: process.env.VONAGE_API_KEY,
    VONAGE_APP_ID: process.env.VONAGE_APP_ID
  },
  production: {
    DB: {
      HOST: process.env.DB_HOST,
      PORT: process.env.DB_PORT,
      DATABASE: process.env.DB_DATABASE,
      USERNAME: process.env.USERNAME,
      PASSWORD: process.env.PASSWORD,
    },    
    PORT: process.env.PORT,
    BASE_PATH: process.env.BASE_PATH,
    CRYPTO_SECRET_KEY: process.env.CRYPTO_SECRET_KEY,
    OTP_EXPIRATION: process.env.OTP_EXPIRATION,
    SEND_ATTEMPTS: process.env.SEND_ATTEMPTS,
    OTP_TRY_AFTER: process.env.OTP_TRY_AFTER,
    OTP_LIMIT_EXCEED_WITHIN: process.env.OTP_LIMIT_EXCEED_WITHIN,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    VONAGE_API_KEY: process.env.VONAGE_API_KEY,
    VONAGE_APP_ID: process.env.VONAGE_APP_ID
  },
};

export const get = (env) => config[env];
