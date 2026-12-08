import passport from "passport";
import { Strategy as GoogleStrategy, } from "passport-google-oauth20"
import {config} from "./env.js"
import UserModel from "../models/user.model.js";

passport.use(new GoogleStrategy(
    {
        clientID: config.googleClientId,
        clientSecret: config.googleClientSecret,
        callbackURL: config.googleCallbackUrl
    },
    async (accessToken, refreshToken, profile, done) => {
        try {
            return done(null, profile);
        } catch (err) {
            return done(err);
        }
    }
))

export default passport