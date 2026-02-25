import Joi from "joi";

const expectedHeaders = ["Phone", "Name", "Gender", "Age", "City"];

export const rowSchema = Joi.object({
  Phone: Joi.string()
    .pattern(/^[0-9]{10}$/)
    .required()
    .messages({
      "string.pattern.base": "Phone must be a valid 10-digit number",
      "any.required": "Phone is required",
    }),

  Name: Joi.string().min(2).required().messages({
    "string.min": "Name must be at least 2 characters long",
    "any.required": "Name is required",
  }),

  Gender: Joi.string().valid("M", "F").required().messages({
    "any.only": "Gender must be either M or F",
    "any.required": "Gender is required",
  }),

  Age: Joi.number().integer().min(1).required().messages({
    "number.base": "Age must be a number",
    "number.min": "Age must be at least 1",
    "any.required": "Age is required",
  }),

  City: Joi.string().required().messages({
    "any.required": "City is required",
  }),
});

export const validateHeaders = (headers) => {
  return (
    headers.length === expectedHeaders.length &&
    headers.every((h, i) => h === expectedHeaders[i])
  );
};
