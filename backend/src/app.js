"use strict";

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("node:fs");
const path = require("node:path");
const soap = require("soap");
const services = require("./soap/service");

const app = express();
const wsdlPath = path.join(__dirname, "soap", "gestionEtudiants.wsdl");
const port = Number(process.env.PORT) || 3000;
const publicUrl = (process.env.PUBLIC_URL || "http://localhost:" + port).replace(/\/+$/u, "");
const wsdl = fs.readFileSync(wsdlPath, "utf8").replace(
  "http://localhost:3000/soap",
  publicUrl + "/soap"
);

app.disable("x-powered-by");
const allowedOrigins = new Set((process.env.FRONTEND_URL || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origine frontend non autorisée."));
  },
}));
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "GestionEtudiantsService",
    soapEndpoint: "/soap",
    wsdl: "/soap?wsdl"
  });
});

const soapServer = soap.listen(app, {
  path: "/soap",
  services,
  xml: wsdl,
  forceUseSchemaXmlns: true,
  forceSoap12Headers: true
});

app.locals.soapServer = soapServer;

module.exports = app;
