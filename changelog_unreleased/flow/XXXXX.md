#### Support definite assignment assertions in Flow (#XXXXX by @noschiff)

<!-- prettier-ignore -->
```flow
// Input
let count  !:number;
class Box { value !: number }

// Prettier stable
SyntaxError: Unexpected token `!`, expected the token `;` (1:12)

// Prettier main
let count!: number;
class Box {
  value!: number;
}
```
