import mongoose from 'mongoose';
import { get } from './Config.js';

const db = get(process.env.NODE_ENV).DB;

const mongodburl=`mongodb://${db.HOST}:${db.PORT}/${db.DATABASE}`

const usecredential={
    user:db.USERNAME,
    pass:db.PASSWORD
} 
export const mongoconnection = async()=>{
    try{
        const options = {};
        if (db.USERNAME && db.PASSWORD) {
        options.user = db.USERNAME;
        options.pass = db.PASSWORD;
        }
        await mongoose.connect(mongodburl,usecredential, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
          });
        console.log("Video Calling DB is connected!!!");
    }
    catch(e){
        throw e.message;
    }
} 

mongoconnection()
