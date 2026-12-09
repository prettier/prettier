#### Fix unstable formatting of interpolations followed by text (#XXXX by @Andres-devp)

An interpolation that fits on its line was broken across lines when the text after it didn't fit on the same line. Formatting the output again joined it back. This also applies to Angular.

<!-- prettier-ignore -->
```vue
<!-- Input -->
<template>
  <p>{{ $t("dashboard.settings.notifications.description") }} unsubscribe-instructions</p>
</template>

<!-- Prettier stable -->
<template>
  <p>
    {{
      $t("dashboard.settings.notifications.description")
    }}
    unsubscribe-instructions
  </p>
</template>

<!-- Prettier stable (second format) -->
<template>
  <p>
    {{ $t("dashboard.settings.notifications.description") }}
    unsubscribe-instructions
  </p>
</template>

<!-- Prettier main -->
<template>
  <p>
    {{ $t("dashboard.settings.notifications.description") }}
    unsubscribe-instructions
  </p>
</template>
```
