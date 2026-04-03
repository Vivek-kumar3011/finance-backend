// src/controllers/recordController.js

const recordService = require("../services/recordService");
const { success, created, paginate } = require("../utils/response");

const listRecords = (req, res, next) => {
  try {
    const { items, total, page, limit } = recordService.listRecords(req.query);
    return success(res, paginate(items, page, limit, total));
  } catch (err) {
    next(err);
  }
};

const getRecord = (req, res, next) => {
  try {
    const record = recordService.getRecordById(req.params.id);
    return success(res, { record });
  } catch (err) {
    next(err);
  }
};

const createRecord = (req, res, next) => {
  try {
    const record = recordService.createRecord(req.body, req.user.id);
    return created(res, { record }, "Financial record created.");
  } catch (err) {
    next(err);
  }
};

const updateRecord = (req, res, next) => {
  try {
    const record = recordService.updateRecord(req.params.id, req.body);
    return success(res, { record }, "Financial record updated.");
  } catch (err) {
    next(err);
  }
};

const deleteRecord = (req, res, next) => {
  try {
    const result = recordService.deleteRecord(req.params.id);
    return success(res, result, "Financial record deleted.");
  } catch (err) {
    next(err);
  }
};

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
