// Kept separate so the optional field does not change existing account defaults.
module.exports = (schema) => {
  schema.add({ avatarUrl: { type: String } });
};
