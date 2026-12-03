const Budget = require("../models/budgetModels");
async function getAll(userId, periodMonth, periodYear) {
  return await Budget.findAll({ where: { userId, periodMonth, periodYear } });
}
async function create(p) {
  const body = p.body;
  body.userId = p.user.id;
  return await Budget.create(body);
}
async function update(id, p) {
  return await Budget.update(p, { where: { id } });
}
async function remove(id) {
  return await Budget.destroy({ where: { id } });
}
async function findId(id) {
  return await Budget.findOne({ where: { id } });
}
module.exports = { getAll, create, update, remove, findId };
