import { parse } from "csv-parse/sync";
import { rowSchema, validateHeaders } from "./user.validation.js";
import * as service from "./user.service.js";
import asyncHandler from "../../utils/asyncHandler.js";
import AppError from "../../utils/AppError.js";
import logger from "../../config/logger.js";

export const getUsers = asyncHandler(async (req, res) => {
  logger.info("Fetching paginated users");

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;

  if (page < 1 || limit < 1) {
    throw new AppError("Page and limit must be positive numbers", 400);
  }

  const { users, total } = await service.getPaginatedUsers(page, limit);

  return res.status(200).json({
    users,
    pagination: {
      totalRecords: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      pageSize: limit,
    },
  });
});

export const bulkUpload = asyncHandler(async (req, res) => {
  logger.info("User CSV bulk upload started");

  if (!req.file) {
    throw new AppError("CSV file is required", 400);
  }

  const csvData = req.file.buffer.toString();

  const records = parse(csvData, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  if (!records.length) {
    throw new AppError("CSV is empty", 400);
  }

  const headers = Object.keys(records[0]);

  if (!validateHeaders(headers)) {
    throw new AppError(
      "Invalid CSV headers. Expected: Phone, Name, Gender, Age, City",
      400,
    );
  }

  const validUsers = [];
  const errors = [];
  const seenPhones = new Set();

  // ✅ Step 1: Validate rows + duplicate inside CSV
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const { error, value } = rowSchema.validate(row);

    if (error) {
      errors.push({
        ...row,
        Error: error.details[0].message,
      });
      continue;
    }

    if (seenPhones.has(value.Phone)) {
      errors.push({
        ...row,
        Error: "Duplicate phone in CSV",
      });
      continue;
    }

    seenPhones.add(value.Phone);

    validUsers.push({
      phone: value.Phone,
      name: value.Name,
      gender: value.Gender,
      age: value.Age,
      city: value.City,
    });
  }

  // ✅ Step 2: Check duplicate in DB
  const phones = validUsers.map((u) => u.phone);
  const existingPhones = await service.findExistingPhones(phones);
  const existingSet = new Set(existingPhones);

  const finalUsersToInsert = [];

  for (const user of validUsers) {
    if (existingSet.has(user.phone)) {
      errors.push({
        Phone: user.phone,
        Name: user.name,
        Gender: user.gender,
        Age: user.age,
        City: user.city,
        Error: "Phone already exists in DB",
      });
    } else {
      finalUsersToInsert.push(user);
    }
  }

  // ✅ Insert valid users
  if (finalUsersToInsert.length) {
    await service.bulkInsertUsers(finalUsersToInsert);
  }

  logger.info(
    `Bulk upload processed | Inserted: ${finalUsersToInsert.length} | Failed: ${errors.length}`,
  );

  // 🔥 If errors exist → generate error CSV download
  if (errors.length > 0) {
    const errorHeaders = ["Phone", "Name", "Gender", "Age", "City", "Error"];

    const csvRows = [
      errorHeaders.join(","),
      ...errors.map((row) =>
        errorHeaders
          .map(
            (field) => `"${(row[field] || "").toString().replace(/"/g, '""')}"`,
          )
          .join(","),
      ),
    ];

    const errorCSV = csvRows.join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=error_report.csv",
    );

    return res.status(400).send(errorCSV);
  }

  // ✅ If no errors
  return res.status(200).json({
    message: "All users uploaded successfully",
    insertedCount: finalUsersToInsert.length,
    failedCount: 0,
  });
});
