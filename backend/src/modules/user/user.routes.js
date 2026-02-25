import express from "express";
import multer from "multer";
import { bulkUpload, getUsers } from "./user.controller.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "text/csv") {
      return cb(new Error("Only CSV files allowed"));
    }
    cb(null, true);
  },
});

router.post("/bulk-upload", upload.single("file"), bulkUpload);
router.get("/", getUsers);

export default router;
