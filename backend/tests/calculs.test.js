"use strict";

const {
  moyenneMatiere,
  moyenneGenerale,
  mention,
  statut
} = require("../src/utils/calculs");

describe("moyenneMatiere", () => {
  test("calcule la moyenne arithmétique, tous les types de note à égalité", () => {
    expect(moyenneMatiere([14, 16, 12])).toBe(14);
  });

  test("accepte les notes sous forme d'objets", () => {
    expect(moyenneMatiere([{ valeur: 10 }, { valeur: 13 }])).toBe(11.5);
  });

  test("renvoie null si la matière ne contient aucune note", () => {
    expect(moyenneMatiere([])).toBeNull();
  });
});

describe("moyenneGenerale", () => {
  test("pondère les moyennes par leurs coefficients", () => {
    expect(
      moyenneGenerale([
        { moyenne: 14, coefficient: 3 },
        { moyenne: 11, coefficient: 2 },
        { moyenne: 15, coefficient: 4 },
        { moyenne: 13.5, coefficient: 1 }
      ])
    ).toBe(13.75);
  });

  test("renvoie null quand l'étudiant n'a aucune matière notée", () => {
    expect(moyenneGenerale([])).toBeNull();
  });
});

describe("mention", () => {
  test.each([
    [9.99, null],
    [10, "passable"],
    [11.99, "passable"],
    [12, "assez bien"],
    [13.99, "assez bien"],
    [14, "bien"],
    [15.99, "bien"],
    [16, "très bien"]
  ])("associe la moyenne %s à la mention %s", (moyenne, attendue) => {
    expect(mention(moyenne)).toBe(attendue);
  });

  test("renvoie null si la moyenne est absente", () => {
    expect(mention(null)).toBeNull();
  });
});

describe("statut", () => {
  test("la limite de 10 est admise", () => {
    expect(statut(10)).toBe("admis");
    expect(statut(9.99)).toBe("ajourné");
  });

  test("renvoie null si aucune moyenne n'est disponible", () => {
    expect(statut(null)).toBeNull();
  });
});
