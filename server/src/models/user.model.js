import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50
    },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    password: {
      type: String,
      required: [function () {
        return !this.googleId
      }, "password is required"],
      select: false
    },
    googleId: {
      unique: true,
      sparse: true,
      type: String
    },
    googleImage: {
      type: String,
      default: null
    },
    refreshToken: {
      type: String,
      select: false,
      default: null
    },
    image: {
      type: {
        url: {
          type: String,
          default: null
        },
        fileId: {
          type: String,
          default: null
        }
      },
      default: () => ({
        url: null,
        fileId: null
      })
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashModifiedPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

const UserModel = mongoose.model("User", userSchema);

export default UserModel;