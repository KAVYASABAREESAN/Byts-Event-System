import multer from "multer";
import path from "path";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const extname = path.extname(file.originalname).toLowerCase().replace('.', '');
  
  const allowedTypes = [
    'jpeg', 'jpg', 'png', 'gif', 'webp',
    'mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv',
    'mp3', 'wav', 'ogg', 'm4a',
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'
  ];
  if (allowedTypes.includes(extname)) {
    return cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only images, videos, audio, and documents are allowed."));
  }
};
const uploadConfig = {
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: fileFilter,
};
const upload = multer(uploadConfig);
export default upload;
export { upload, uploadConfig, fileFilter };