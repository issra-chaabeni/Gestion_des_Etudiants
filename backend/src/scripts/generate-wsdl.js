"use strict";

const fs = require("node:fs");
const path = require("node:path");

const namespace = "urn:gestion-etudiants:soa:v1";
const operations = [
  ["SeConnecter", "ConnexionRequestType", "ConnexionResponseType"],
  ["SeDeconnecter", "SessionRequestType", "OperationResultType"],
  ["InscrireEtudiant", "InscriptionEtudiantRequestType", "EtudiantType"],
  ["ListerFilieres", "PublicEmptyRequestType", "FilieresListType"],
  ["AjouterFiliere", "NomFiliereRequestType", "FiliereType"],
  ["SupprimerFiliere", "NomFiliereRequestType", "OperationResultType"],
  ["ListerEtudiants", "EmptyRequestType", "EtudiantsListType"],
  ["RechercherEtudiant", "IdEtudiantRequestType", "EtudiantType"],
  ["AjouterEtudiant", "NouvelEtudiantRequestType", "EtudiantType"],
  ["ModifierEtudiant", "ModifierEtudiantRequestType", "EtudiantType"],
  ["SupprimerEtudiant", "IdEtudiantRequestType", "OperationResultType"],
  ["ListerEnseignants", "EmptyRequestType", "EnseignantsListType"],
  ["RechercherEnseignant", "IdEnseignantRequestType", "EnseignantType"],
  ["AjouterEnseignant", "NouvelEnseignantRequestType", "EnseignantType"],
  ["ModifierEnseignant", "ModifierEnseignantRequestType", "EnseignantType"],
  ["SupprimerEnseignant", "IdEnseignantRequestType", "OperationResultType"],
  ["ListerMatieres", "EmptyRequestType", "MatieresListType"],
  ["RechercherMatiere", "IdMatiereRequestType", "MatiereType"],
  ["AjouterMatiere", "NouvelleMatiereRequestType", "MatiereType"],
  ["ModifierMatiere", "ModifierMatiereRequestType", "MatiereType"],
  ["SupprimerMatiere", "IdMatiereRequestType", "OperationResultType"],
  ["ListerNotesEtudiant", "IdEtudiantRequestType", "NotesListType"],
  ["AjouterNote", "NouvelleNoteRequestType", "NoteType"],
  ["ModifierNote", "ModifierNoteRequestType", "NoteType"],
  ["SupprimerNote", "IdNoteRequestType", "OperationResultType"],
  ["ListerNotesEnseignant", "SessionRequestType", "NotesListType"],
  ["ListerToutesNotes", "SessionRequestType", "NotesListType"],
  ["ObtenirMoyenneEtudiant", "IdEtudiantRequestType", "MoyenneEtudiantType"],
  ["ListerMoyennesGenerales", "SessionRequestType", "MoyennesListType"]
];

const simpleTypes = [
  {
    name: "NoteValueType",
    body: [
      '<xsd:restriction base="xsd:decimal">',
      '<xsd:minInclusive value="0"/>',
      '<xsd:maxInclusive value="20"/>',
      '<xsd:fractionDigits value="2"/>',
      "</xsd:restriction>"
    ]
  },
  {
    name: "TypeNoteType",
    body: [
      '<xsd:restriction base="xsd:string">',
      '<xsd:enumeration value="DS"/>',
      '<xsd:enumeration value="EXAMEN"/>',
      '<xsd:enumeration value="TP"/>',
      "</xsd:restriction>"
    ]
  },
  {
    name: "TypeContratType",
    body: [
      '<xsd:restriction base="xsd:string">',
      '<xsd:enumeration value="maitre_assistant"/>',
      '<xsd:enumeration value="vacataire"/>',
      '<xsd:enumeration value="contractuel"/>',
      "</xsd:restriction>"
    ]
  },
  {
    name: "RoleType",
    body: [
      '<xsd:restriction base="xsd:string">',
      '<xsd:enumeration value="admin"/>',
      '<xsd:enumeration value="enseignant"/>',
      '<xsd:enumeration value="etudiant"/>',
      "</xsd:restriction>"
    ]
  },
  {
    name: "PositiveCoefficientType",
    body: [
      '<xsd:restriction base="xsd:decimal">',
      '<xsd:minExclusive value="0"/>',
      "</xsd:restriction>"
    ]
  }
];

const complexTypes = [
  { name: "PublicEmptyRequestType", fields: [] },
  { name: "EmptyRequestType", fields: [["sessionToken", "xsd:string"]] },
  { name: "SessionRequestType", fields: [["sessionToken", "xsd:string"]] },
  {
    name: "InscriptionEtudiantRequestType",
    fields: [
      ["nom", "xsd:string"], ["prenom", "xsd:string"], ["classe", "xsd:string"],
      ["email", "xsd:string"], ["filiere", "xsd:string"], ["motDePasse", "xsd:string"]
    ]
  },
  { name: "NomFiliereRequestType", fields: [["sessionToken", "xsd:string"], ["nom", "xsd:string"]] },
  { name: "IdEtudiantRequestType", fields: [["sessionToken", "xsd:string"], ["idEtudiant", "xsd:positiveInteger"]] },
  { name: "IdEnseignantRequestType", fields: [["sessionToken", "xsd:string"], ["idEnseignant", "xsd:positiveInteger"]] },
  { name: "IdMatiereRequestType", fields: [["sessionToken", "xsd:string"], ["idMatiere", "xsd:positiveInteger"]] },
  { name: "IdNoteRequestType", fields: [["sessionToken", "xsd:string"], ["idNote", "xsd:positiveInteger"]] },
  {
    name: "ConnexionRequestType",
    fields: [["role", "tns:RoleType"], ["email", "xsd:string"], ["password", "xsd:string"]]
  },
  {
    name: "ConnexionResponseType",
    fields: [["sessionToken", "xsd:string"], ["utilisateur", "tns:UtilisateurType"]]
  },
  {
    name: "UtilisateurType",
    fields: [
      ["id", "xsd:int"], ["name", "xsd:string"], ["email", "xsd:string"], ["role", "tns:RoleType"],
      ["idEnseignant", "xsd:int", { minOccurs: 0 }],
      ["idEtudiant", "xsd:int", { minOccurs: 0 }]
    ]
  },
  {
    name: "NouvelEtudiantRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["classe", "xsd:string"],
      ["email", "xsd:string"],
      ["filiere", "xsd:string", { minOccurs: 0 }],
      ["motDePasse", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "ModifierEtudiantRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["idEtudiant", "xsd:positiveInteger"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["classe", "xsd:string"],
      ["email", "xsd:string"],
      ["filiere", "xsd:string", { minOccurs: 0 }],
      ["motDePasse", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "NouvelEnseignantRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["email", "xsd:string"],
      ["typeContrat", "tns:TypeContratType", { minOccurs: 0 }],
      ["motDePasse", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "ModifierEnseignantRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["idEnseignant", "xsd:positiveInteger"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["email", "xsd:string"],
      ["typeContrat", "tns:TypeContratType", { minOccurs: 0 }],
      ["motDePasse", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "NouvelleMatiereRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["intitule", "xsd:string"],
      ["coefficient", "tns:PositiveCoefficientType"],
      ["idEnseignant", "xsd:positiveInteger"]
    ]
  },
  {
    name: "ModifierMatiereRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["idMatiere", "xsd:positiveInteger"],
      ["intitule", "xsd:string"],
      ["coefficient", "tns:PositiveCoefficientType"],
      ["idEnseignant", "xsd:positiveInteger"]
    ]
  },
  {
    name: "NouvelleNoteRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["idEtudiant", "xsd:positiveInteger"],
      ["idMatiere", "xsd:positiveInteger"],
      ["valeur", "tns:NoteValueType"],
      ["type", "tns:TypeNoteType"],
      ["filiere", "xsd:string", { minOccurs: 0 }],
      ["classe", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "ModifierNoteRequestType",
    fields: [
      ["sessionToken", "xsd:string"],
      ["idNote", "xsd:positiveInteger"],
      ["valeur", "tns:NoteValueType", { minOccurs: 0 }],
      ["type", "tns:TypeNoteType", { minOccurs: 0 }]
    ]
  },
  {
    name: "EtudiantType",
    fields: [
      ["idEtudiant", "xsd:int"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["classe", "xsd:string"],
      ["email", "xsd:string"],
      ["filiere", "xsd:string", { minOccurs: 0 }],
      ["nomComplet", "xsd:string"]
    ]
  },
  { name: "FiliereType", fields: [["nom", "xsd:string"]] },
  {
    name: "EnseignantResumeType",
    fields: [
      ["idEnseignant", "xsd:int"],
      ["nomComplet", "xsd:string"],
      ["email", "xsd:string"]
    ]
  },
  {
    name: "EnseignantType",
    fields: [
      ["idEnseignant", "xsd:int"],
      ["nom", "xsd:string"],
      ["prenom", "xsd:string"],
      ["email", "xsd:string"],
      ["typeContrat", "tns:TypeContratType", { minOccurs: 0 }],
      ["nomComplet", "xsd:string"]
    ]
  },
  {
    name: "MatiereResumeType",
    fields: [
      ["idMatiere", "xsd:int"],
      ["intitule", "xsd:string"],
      ["coefficient", "xsd:decimal"]
    ]
  },
  {
    name: "MatiereType",
    fields: [
      ["idMatiere", "xsd:int"],
      ["intitule", "xsd:string"],
      ["coefficient", "xsd:decimal"],
      ["idEnseignant", "xsd:int"],
      ["enseignant", "tns:EnseignantResumeType"]
    ]
  },
  {
    name: "NoteType",
    fields: [
      ["idNote", "xsd:int"],
      ["idEtudiant", "xsd:int"],
      ["idMatiere", "xsd:int"],
      ["valeur", "tns:NoteValueType"],
      ["type", "tns:TypeNoteType"],
      ["matiere", "tns:MatiereResumeType", { minOccurs: 0 }]
    ]
  },
  {
    name: "MoyenneMatiereType",
    fields: [
      ["idMatiere", "xsd:int"],
      ["intitule", "xsd:string"],
      ["coefficient", "xsd:decimal"],
      ["moyenne", "xsd:decimal"],
      ["nbNotes", "xsd:int"]
    ]
  },
  {
    name: "MoyenneEtudiantType",
    fields: [
      ["idEtudiant", "xsd:int"],
      ["nom", "xsd:string", { minOccurs: 0 }],
      ["prenom", "xsd:string", { minOccurs: 0 }],
      ["classe", "xsd:string", { minOccurs: 0 }],
      ["filiere", "xsd:string", { minOccurs: 0 }],
      ["nomComplet", "xsd:string"],
      ["moyenneGenerale", "xsd:decimal", { minOccurs: 0 }],
      ["mention", "xsd:string", { minOccurs: 0 }],
      ["statut", "xsd:string", { minOccurs: 0 }],
      ["detailParMatiere", "tns:MoyenneMatiereType", { minOccurs: 0, maxOccurs: "unbounded" }],
      ["message", "xsd:string", { minOccurs: 0 }]
    ]
  },
  {
    name: "OperationResultType",
    fields: [["success", "xsd:boolean"], ["message", "xsd:string"]]
  },
  { name: "EtudiantsListType", fields: [["etudiant", "tns:EtudiantType", { minOccurs: 0, maxOccurs: "unbounded" }]] },
  { name: "FilieresListType", fields: [["filiere", "tns:FiliereType", { minOccurs: 0, maxOccurs: "unbounded" }]] },
  { name: "EnseignantsListType", fields: [["enseignant", "tns:EnseignantType", { minOccurs: 0, maxOccurs: "unbounded" }]] },
  { name: "MatieresListType", fields: [["matiere", "tns:MatiereType", { minOccurs: 0, maxOccurs: "unbounded" }]] },
  { name: "NotesListType", fields: [["note", "tns:NoteType", { minOccurs: 0, maxOccurs: "unbounded" }]] },
  { name: "MoyennesListType", fields: [["moyenne", "tns:MoyenneEtudiantType", { minOccurs: 0, maxOccurs: "unbounded" }]] }
];

function xsdField([name, type, options = {}]) {
  const attributes = ['name="' + name + '"', 'type="' + type + '"'];
  if (options.minOccurs !== undefined) attributes.push('minOccurs="' + options.minOccurs + '"');
  if (options.maxOccurs !== undefined) attributes.push('maxOccurs="' + options.maxOccurs + '"');
  if (options.nillable) attributes.push('nillable="true"');
  return "          <xsd:element " + attributes.join(" ") + "/>";
}

function xsdComplexType(type) {
  return [
    '      <xsd:complexType name="' + type.name + '">',
    "        <xsd:sequence>",
    ...type.fields.map(xsdField),
    "        </xsd:sequence>",
    "      </xsd:complexType>"
  ].join("\n");
}

function xsdSimpleType(type) {
  return [
    '      <xsd:simpleType name="' + type.name + '">',
    "        " + type.body.join("\n        "),
    "      </xsd:simpleType>"
  ].join("\n");
}

const globalElements = operations.flatMap(([name, requestType, responseType]) => [
  '      <xsd:element name="' + name + 'Request" type="tns:' + requestType + '"/>',
  '      <xsd:element name="' + name + 'Response" type="tns:' + responseType + '"/>'
]);

const messages = operations.flatMap(([name]) => [
  '  <wsdl:message name="' + name + 'Input">',
  '    <wsdl:part name="parameters" element="tns:' + name + 'Request"/>',
  "  </wsdl:message>",
  '  <wsdl:message name="' + name + 'Output">',
  '    <wsdl:part name="parameters" element="tns:' + name + 'Response"/>',
  "  </wsdl:message>"
]);

const portOperations = operations.flatMap(([name]) => [
  '    <wsdl:operation name="' + name + '">',
  '      <wsdl:input message="tns:' + name + 'Input"/>',
  '      <wsdl:output message="tns:' + name + 'Output"/>',
  "    </wsdl:operation>"
]);

const bindingOperations = operations.flatMap(([name]) => [
  '    <wsdl:operation name="' + name + '">',
  '      <soap12:operation soapAction="' + namespace + "/" + name + '" style="document"/>',
  "      <wsdl:input><soap12:body use=\"literal\"/></wsdl:input>",
  "      <wsdl:output><soap12:body use=\"literal\"/></wsdl:output>",
  "    </wsdl:operation>"
]);

const wsdl = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<wsdl:definitions name="GestionEtudiantsService"',
  '  targetNamespace="' + namespace + '"',
  '  xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"',
  '  xmlns:soap12="http://schemas.xmlsoap.org/wsdl/soap12/"',
  '  xmlns:xsd="http://www.w3.org/2001/XMLSchema"',
  '  xmlns:tns="' + namespace + '">',
  "  <wsdl:types>",
  '    <xsd:schema targetNamespace="' + namespace + '" elementFormDefault="qualified">',
  ...simpleTypes.map(xsdSimpleType),
  ...complexTypes.map(xsdComplexType),
  ...globalElements,
  "    </xsd:schema>",
  "  </wsdl:types>",
  ...messages,
  '  <wsdl:portType name="GestionEtudiantsSoapPortType">',
  ...portOperations,
  "  </wsdl:portType>",
  '  <wsdl:binding name="GestionEtudiantsSoap12Binding" type="tns:GestionEtudiantsSoapPortType">',
  '    <soap12:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/>',
  ...bindingOperations,
  "  </wsdl:binding>",
  '  <wsdl:service name="GestionEtudiantsService">',
  '    <wsdl:port name="GestionEtudiantsSoapPort" binding="tns:GestionEtudiantsSoap12Binding">',
  '      <soap12:address location="http://localhost:3000/soap"/>',
  "    </wsdl:port>",
  "  </wsdl:service>",
  "</wsdl:definitions>"
].join("\n");

const outputPath = path.join(__dirname, "..", "soap", "gestionEtudiants.wsdl");
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, wsdl, "utf8");
console.log("WSDL généré : " + outputPath);
