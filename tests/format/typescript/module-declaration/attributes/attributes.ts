declare module "*.css" with { type: "css" } {
  const stylesheet: CSSStyleSheet;
  export default stylesheet;
}

declare module "*.sqlite" with { type: "sqlite"; embed: "true" } {
  const contents: Uint8Array;
  export default contents;
}

declare module "*.empty" with {} {}

declare module "*.text" with { "type": "text" };
declare module "the-single-type-attributes-wont-break-even-the-line-is-over-80.text" with { "type": "text" };
declare module "the-single-type-attributes-wont-break-even-the-line-is-over-80.text" with {
"type": "text" };
declare module "the-single-type-attributes-wont-break-even-the-line-is-over-80.text" with { "type": "text" } {}
declare module "the-single-type-attributes-wont-break-even-the-line-is-over-80.text" with {
"type": "text" } {}
