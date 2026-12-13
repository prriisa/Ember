import multer from "multer"

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 1,
        fileSize: 1 * 1024 * 1024
    }
})

export default upload