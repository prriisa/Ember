import passport from "passport";
import { Strategy as GoogleStrategy, } from "passport-google-oauth20"
import { config } from "./env.js"
import UserModel from "../models/user.model.js";

passport.use(new GoogleStrategy(
    {
        clientID: config.googleClientId,
        clientSecret: config.googleClientSecret,
        callbackURL: config.googleCallbackUrl
    },
    async (_accessToken, _refreshToken, profile, done) => {
        try {

            const email = profile.emails?.[0]?.value
            const verified = profile.emails?.[0]?.verified
            const googleImage = profile.photos?.[0]?.value || profile._json?.picture || null;

            if (!email || !verified) {
                return done(null, false);
            }

            let user = await UserModel.findOne({ googleId: profile.id })

            if (!user) {
                user = await UserModel.findOne({ email })
                if (user) {
                    user.googleId = profile.id
                }
            }

            if (!user) {
                user = await UserModel.create({
                    name: profile.displayName,
                    email,
                    googleId: profile.id,
                    googleImage
                })
            } else if (user.googleImage !== googleImage || user.isModified("googleId")) {
                user.googleImage = googleImage
                await user.save()
            }

            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
))

export default passport