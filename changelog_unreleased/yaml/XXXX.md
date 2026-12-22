#### Fix extra blank line added to block scalars with a comment after the indicator (#XXXX by @Arjav100)

Each format added another blank line, which changed the value.

<!-- prettier-ignore -->
```yaml
# Input
key: | # comment

  text

# Prettier stable
key: | # comment


  text

# Prettier main
key: | # comment

  text
```
