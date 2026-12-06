const SOAP_NAMESPACE = "urn:gestion-etudiants:soa:v1";
const SOAP_ENVELOPES = [
  "http://www.w3.org/2003/05/soap-envelope",
  "http://schemas.xmlsoap.org/soap/envelope/"
];
const SOAP_12_ENVELOPE = SOAP_ENVELOPES[0];
const SOAP_URL = import.meta.env.VITE_SOAP_URL || "http://localhost:3000/soap";

const escapeXml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;");

function readElement(element) {
  if (element.getAttributeNS("http://www.w3.org/2001/XMLSchema-instance", "nil") === "true") return null;
  const children = [...element.children];
  if (!children.length) return element.textContent ?? "";

  const result = {};
  for (const child of children) {
    const key = child.localName;
    const value = readElement(child);
    if (!(key in result)) result[key] = value;
    else if (Array.isArray(result[key])) result[key].push(value);
    else result[key] = [result[key], value];
  }
  return result;
}

export const soapArray = (value) => value == null ? [] : Array.isArray(value) ? value : [value];

export async function soapCall(operation, args = {}) {
  const fields = Object.entries(args)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `<tns:${key}>${escapeXml(value)}</tns:${key}>`)
    .join("");
  const envelope = `<?xml version="1.0" encoding="UTF-8"?>` +
    `<soap12:Envelope xmlns:soap12="${SOAP_12_ENVELOPE}" xmlns:tns="${SOAP_NAMESPACE}">` +
    `<soap12:Body><tns:${operation}Request>${fields}</tns:${operation}Request></soap12:Body></soap12:Envelope>`;

  let response;
  try {
    response = await fetch(SOAP_URL, {
      method: "POST",
      headers: {
        "Content-Type": `application/soap+xml; charset=utf-8; action="${SOAP_NAMESPACE}/${operation}"`
      },
      body: envelope
    });
  } catch {
    throw new Error("Impossible de joindre le service SOAP. Vérifiez que le backend est démarré.");
  }

  const xmlText = await response.text();
  const document = new DOMParser().parseFromString(xmlText, "application/xml");
  if (document.querySelector("parsererror")) {
    const preview = xmlText.replace(/\s+/gu, " ").trim().slice(0, 180);
    const contentType = response.headers.get("content-type") || "type de contenu inconnu";
    throw new Error(`Réponse non XML du backend (HTTP ${response.status}, ${contentType}). Vérifiez VITE_SOAP_URL et le serveur SOAP. ${preview}`);
  }

  const body = SOAP_ENVELOPES
    .map((namespace) => document.getElementsByTagNameNS(namespace, "Body")[0])
    .find(Boolean);
  const fault = body?.firstElementChild?.localName === "Fault" ? body.firstElementChild : null;
  if (fault) {
    const reason = [
      ...fault.getElementsByTagNameNS("*", "Text"),
      ...fault.getElementsByTagNameNS("*", "faultstring")
    ].map((node) => node.textContent?.trim()).find(Boolean);
    throw new Error(reason || "Le service SOAP a refusé la demande.");
  }
  if (!response.ok || !body?.firstElementChild) throw new Error("Le service SOAP n’a pas renvoyé de réponse.");

  return readElement(body.firstElementChild);
}

export function soapResult(value) {
  return { data: value };
}
