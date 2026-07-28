require("dotenv").config(); // Memastikan variabel .env ter-load saat CLI berjalan

const isProduction = process.env.NODE_ENV === "production";

const dbConfig = {
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  dialect: process.env.DB_DIALECT || "postgres",
  logging: isProduction ? false : console.log,
};

if (process.env.DB_DIALECT === "sqlite") {
  dbConfig.storage = "./database.sqlite";
}

module.exports = {
  development: dbConfig,
  test: dbConfig,
  production: dbConfig,
};
