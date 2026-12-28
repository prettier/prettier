#### Preserve `#` at the end of a heading (#XXXX by @AbdelrahmanHafez)

If the text of a heading ended with a separate `#`, Prettier removed the closing sequence but kept the `#` as is. Markdown then read that `#` as a new closing sequence, so it disappeared from the heading. This also happened in MDX when Prettier converted an underlined heading to a `#` heading.

<!-- prettier-ignore -->
```md
<!-- Input -->
## Phone # ##

<!-- Prettier stable -->
## Phone #

<!-- Prettier main -->
## Phone \#
```
