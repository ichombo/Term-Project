function requireLogin(req, res, next) {
  if (!res.locals.currentUser) {
    return res.redirect(req.method === "POST" ? 303 : 302, "/login");
  }
  next();
}

function formValue(body, name) {
  const value = body?.[name];
  return typeof value === "string" ? value : "";
}

function requireFormToken(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (!req.session.formToken || formValue(req.body, "formToken") !== req.session.formToken) {
    return res.status(403).send("This form expired. Reload the page and try again.");
  }
  res.locals.formToken = req.session.formToken;
  next();
}

module.exports = { requireLogin, requireFormToken, formValue };
