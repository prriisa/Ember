import multer from "multer"
import AppError from "../utils/AppError.js"

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 1,
        fileSize: 1 * 1024 * 1024
    },
    fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
            callback(new AppError(400, "Please upload an image"))
            return
        }
        callback(null, true)
    }
})

export default upload