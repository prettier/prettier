#### Fix extra indentation in nested parentheses (#XXXX by @Shahryartariq)

<!-- prettier-ignore -->
```css
/* Input */
a {
  width: calc((var(--first-long-name) + var(--second-long-name) + var(--third-long-name)) / 2);
}

/* Prettier stable */
a {
  width: calc(
    (
        var(--first-long-name) + var(--second-long-name) +
          var(--third-long-name)
      ) /
      2
  );
}

/* Prettier main */
a {
  width: calc(
    (
      var(--first-long-name) + var(--second-long-name) + var(--third-long-name)
    ) /
      2
  );
}
```
