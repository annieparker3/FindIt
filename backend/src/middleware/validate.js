const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

export const validatePromptBody = (req, res, next) => {
  const { prompt } = req.body || {};

  if (!isNonEmptyString(prompt)) {
    return res.status(400).json({
      error: "Invalid request body. 'prompt' must be a non-empty string.",
    });
  }

  next();
};

export const validateMapsBody = (req, res, next) => {
  const { prompt, userLocation } = req.body || {};

  if (!isNonEmptyString(prompt)) {
    return res.status(400).json({
      error: "Invalid request body. 'prompt' must be a non-empty string.",
    });
  }

  if (userLocation !== undefined) {
    const hasValidShape =
      typeof userLocation === "object" &&
      userLocation !== null &&
      typeof userLocation.lat === "number" &&
      typeof userLocation.lng === "number";

    if (!hasValidShape) {
      return res.status(400).json({
        error:
          "Invalid request body. 'userLocation' must be { lat: number, lng: number }.",
      });
    }
  }

  next();
};
