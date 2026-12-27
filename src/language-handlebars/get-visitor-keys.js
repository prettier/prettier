import createGetVisitorKeys from "../utilities/create-get-visitor-keys.js";
import visitorKeys from "./visitor-keys.js";

const getVisitorKeys = createGetVisitorKeys({ ...visitorKeys, Doctype: [] });

export default getVisitorKeys;
