#### Fix comments being merged into the block scalar of a sequence item (#XXXX by @Arjav100)

<!-- prettier-ignore -->
```yaml
# Input
- |
    echo one
  # comment
- echo two

# Prettier stable (the comment is now part of the string)
- |
  echo one
  # comment
- echo two

# Prettier main
- |
  echo one
# comment
- echo two
```
