export const notFoundHandler = (req, res) => {
  res.status(404).json({ error: "Route not found." });
};

export const errorHandler = (err, req, res, next) => {
  console.error(err);

  const status = Number(err.statusCode || 500);
  const message =
    status >= 500
      ? "Internal Server Error"
      : err.message || "Request failed.";

  res.status(status).json({ error: message });
};
