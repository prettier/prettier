#### Preserve a blank line before a YAML sequence's leading comment (#XXXX by @Nikhil2005Rai)

<!-- prettier-ignore -->
```yaml
# Input
jobs:

  # first
  - build

# Prettier stable
jobs:
  # first
  - build

# Prettier main
jobs:

  # first
  - build
```
