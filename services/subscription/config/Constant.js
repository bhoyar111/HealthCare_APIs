import "dotenv/config.js";
import { randomInt } from 'crypto';
export const generate4DigitOTP = () => {
    return randomInt(1000, 10000);
};