import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";

export function validate(schema) {
  return (req, _res, next) => {
    try {
      const result = schema.parse({
        body: req.body,
        params: req.params,
        query: req.query
      });

      req.body = result.body || req.body;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(
          new ApiError(
            400,
            "Validation failed",
            error.issues.map((item) => ({
              field: item.path.join("."),
              message: item.message
            }))
          )
        );
      }
      return next(error);
    }
  };
}
