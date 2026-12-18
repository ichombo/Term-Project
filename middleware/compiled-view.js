const { views } = require("../build/vercel-assets.cjs");

class CompiledView {
  constructor(name) {
    this.name = name;
    if (Object.hasOwn(views, name)) this.path = name;
  }

  render(options, callback) {
    let html;
    try {
      html = views[this.name](options);
    } catch (error) {
      return callback(error);
    }
    return callback(null, html);
  }
}

module.exports = CompiledView;
