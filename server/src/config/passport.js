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
            const googleImage = profile.photos?.[0]?.value;

            if (!email || !verified) {
                return done(null, false);
            }

            let user = await UserModel.findOne({ googleId: profile.id })

            if (!user) {
                user = await UserModel.findOne({ email })
                if (user) {
                    user.googleId = profile.id
                    await user.save()
                }
            }

            if (!user) {
                user = await UserModel.create({
                    name: profile.displayName,
                    email,
                    googleId: profile.id,
                    image: {
                        url: googleImage,
                        fileId: null
                    }
                })
            }

            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
))

export default passport