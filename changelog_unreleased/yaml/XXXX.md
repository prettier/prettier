#### Fix extra blank line between a block scalar with keep chomping and a comment (#XXXX by @Arjav100)

Each format added another blank line, which changed the value.

<!-- prettier-ignore -->
```yaml
# Input
a:
  key: |+
    text

  # comment
b: 1

# Prettier stable
a:
  key: |+
    text


  # comment
b: 1

# Prettier main
a:
  key: |+
    text

  # comment
b: 1
```
