#### Fix crash on `@custom-selector` without a selector list (#XXXX by @rasu1654)

Prettier threw `TypeError: Cannot read properties of null (reading '0')` when a `@custom-selector` rule had only a name and no selector list.

<!-- prettier-ignore -->
```css
/* Input */
@custom-selector :--foo;

/* Prettier stable */
TypeError: Cannot read properties of null (reading '0')

/* Prettier main */
@custom-selector :--foo;
```
