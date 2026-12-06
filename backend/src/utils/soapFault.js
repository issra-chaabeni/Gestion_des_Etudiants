"use strict";

const AppError = require("./AppError");

function normaliserErreur(error) {
  if (error && error.code === "23505") {
    return new AppError(
      409,
      "CONFLICT",
      "Cette adresse e-mail ou cet intitulé existe déjà."
    );
  }
  if (error && error.code === "23503") {
    return new AppError(
      409,
      "CONFLICT",
      "Cette opération est impossible car des données liées existent."
    );
  }
  if (error && ["23502", "23514", "22P02"].includes(error.code)) {
    return new AppError(
      400,
      "VALIDATION_ERROR",
      "Les données fournies ne respectent pas les contraintes de la base."
    );
  }
  return error;
}

function versSoapFault(error) {
  const erreur = normaliserErreur(error);
  const statusCode = Number(erreur && erreur.statusCode) || 500;
  const isClientFault = statusCode >= 400 && statusCode < 500;

  return {
    Fault: {
      Code: {
        Value: isClientFault ? "soap:Sender" : "soap:Receiver",
        Subcode: { value: (erreur && erreur.code) || "INTERNAL_SERVER_ERROR" }
      },
      Reason: {
        Text:
          statusCode >= 500
            ? "Une erreur interne est survenue dans le service."
            : erreur.message
      },
      statusCode
    }
  };
}

module.exports = { versSoapFault };
