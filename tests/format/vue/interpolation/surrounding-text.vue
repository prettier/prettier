<template>
  <span>#{{ $t("A long fallback label for the translation", { name: currentUser.displayName }) }}</span>
  <span>({{ $t("A long fallback label for the translation", { name: currentUser.displayName }) }})</span>
  <span>{{ $t("A long fallback label for the translation", { name: currentUser.displayName }) }}: per month, tax included, billed annually on the first day of the month</span>
</template>
