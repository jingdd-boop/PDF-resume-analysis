const success = (res, data = null, message = 'success') => {
  return res.json({ code: 0, message, data });
};

const fail = (res, code, message, statusCode = 400) => {
  return res.status(statusCode).json({ code, message, data: null });
};

module.exports = { success, fail };
