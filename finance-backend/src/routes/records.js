// src/routes/records.js

const express = require("express");
const router = express.Router();

const recordController = require("../controllers/recordController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const { createRecordSchema, updateRecordSchema, recordFilterSchema } = require("../utils/schemas");

// All record routes require authentication
router.use(authenticate);

// GET    /api/records            — viewer, analyst, admin
router.get(
  "/",
  authorize("records:read"),
  validate(recordFilterSchema, "query"),
  recordController.listRecords
);

// GET    /api/records/:id        — viewer, analyst, admin
router.get("/:id", authorize("records:read"), recordController.getRecord);

// POST   /api/records            — analyst, admin
router.post(
  "/",
  authorize("records:create"),
  validate(createRecordSchema),
  recordController.createRecord
);

// PUT    /api/records/:id        — admin only
router.put(
  "/:id",
  authorize("records:update"),
  validate(updateRecordSchema),
  recordController.updateRecord
);

// DELETE /api/records/:id        — admin only (soft delete)
router.delete("/:id", authorize("records:delete"), recordController.deleteRecord);

module.exports = router;
