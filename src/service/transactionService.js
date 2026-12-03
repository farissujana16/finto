const Transaction = require("../models/transactionModels");
const Categories = require("../models/categoriesModels");
const Account = require("../models/accountModels");
const sequelize = require("../config/database");
const { where } = require("sequelize");
async function getAll(userId, filters) {
  const where = { userId };
  const pagination = {};

  if (filters.category) {
    where.categoryId = filters.category;
  }

  if (filters.type && filters.type !== "all") {
    where.type = filters.type;
  }

  if (filters.startDate && filters.endDate) {
    where.transactionDate = {
      [Op.between]: [filters.startDate, filters.endDate],
    };
  }
  if (filters.search) {
    where[Op.or] = [
      {
        description: {
          [Op.iLike]: `%${filters.search}%`,
        },
      },
    ];
  }

  // Pagination
  if (filters.page && filters.limit) {
    pagination.limit = Number(filters.limit);
    pagination.offset = (Number(filters.page) - 1) * Number(filters.limit);
  }

  return await Transaction.findAll({
    where,
    ...pagination,
    order: [
      ["updated_at", "DESC"],
      ["id", "DESC"],
    ],
    include: [
      {
        model: Categories,
        attributes: ["name", "icon", "color"],
        as: "category",
      },
    ],
  });
}

async function create(p) {
  const t = await sequelize.transaction();
  try {
    const body = p.body;
    body.userId = p.user.id;
    const newTransaction = await Transaction.create(body, { transaction: t });

    if (body.type === "transfer") {
      if (!body.to_account_id) {
        throw new Error(
          "Akun tujuan (to_account_id) wajib diisi untuk tipe transfer.",
        );
      }
      if (parseInt(body.accountId) === parseInt(toAccountId)) {
        throw new Error("Akun asal dan akun tujuan tidak boleh sama.");
      }

      // Proteksi Saldo: Cek apakah saldo akun asal mencukupi
      const sourceAccount = await Account.findByPk(body.account_id, {
        transaction: t,
      });
      if (
        !sourceAccount ||
        parseFloat(sourceAccount.balance) < parseFloat(body.amount)
      ) {
        throw new Error("Saldo tidak mencukupi untuk melakukan transfer.");
      }

      await Account.decrement("balance", {
        by: body.amount,
        where: { id: body.accountId },
        transaction: t,
      });

      // B. Tambah saldo ke akun tujuan (to_account_id)
      await Account.increment("balance", {
        by: body.amount,
        where: { id: body.toAccountId },
        transaction: t,
      });
    } else if (body.type === "expense") {
      await Account.decrement("balance", {
        by: body.amount,
        where: { id: body.accountId },
        transaction: t,
      });
    } else if (body.type === "income") {
      await Account.increment("balance", {
        by: body.amount,
        where: { id: body.accountId },
        transaction: t,
      });
    } else {
      throw new Error("Tipe transaksi tidak valid.");
    }
    await t.commit();
    return newTransaction;
  } catch (error) {
    await t.rollback();
    console.error("Transaksi dibatalkan karena error:", error.message);
    throw error;
  }
  // return await Transaction.create(p);
}

async function update(id, p) {
  return await Transaction.update(p, { where: { id } });
}

async function remove(id) {
  const t = await sequelize.transaction();
  try {
    const oldTrans = await Transaction.findOne({
      where: { id },
      transaction: t,
    });

    if (!oldTrans) {
      throw new Error("Transaksi tidak ditemukan");
    }

    // KEMBALIKAN SALDO

    if (oldTrans.type === "transfer") {
      await Account.increment("balance", {
        by: oldTrans.amount,
        where: { id: oldTrans.accountId },
        transaction: t,
      });
      await Account.decrement("balance", {
        by: oldTrans.amount,
        where: { id: oldTrans.toAccountId },
        transaction: t,
      });
    } else if (oldTrans.type === "expense") {
      await Account.increment("balance", {
        by: oldTrans.amount,
        where: { id: oldTrans.accountId },
        transaction: t,
      });
    } else if (oldTrans.type === "income") {
      await Account.decrement("balance", {
        by: oldTrans.amount,
        where: { id: oldTrans.accountId },
        transaction: t,
      });
    }
    await Transaction.destroy({ where: { id } });
    await t.commit();
  } catch (error) {
    await t.rollback();
    console.error("Gagal hapus data karena error:", error.message);
    throw error;
  }
}

async function findId(id) {
  return await Transaction.findOne({ where: { id } });
}

module.exports = { getAll, create, update, remove, findId };
