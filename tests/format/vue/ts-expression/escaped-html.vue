<template>
  <span>{{ foo&lt;Bar&gt;() }}</span>
  <span>{{ foo&lt;VeryLongTypeName1, VeryLongTypeName2, VeryLongTypeName3&gt;() }}</span>
  <span>{{ foo&lt;VeryLongTypeName1, VeryLongTypeName2, VeryLongTypeName3, VeryLongTypeName4&gt;() }}</span>
  <span>{{ (x as Array&lt;string&gt;) }}</span>
  <span>{{ &lt;Foo&gt;x }}</span>
  <span>{{ foo&lt;/* comment */ Bar&gt;() }}</span>
  <span>{{ a &lt; b ? foo&lt;Bar&gt;() : baz&lt;Qux&gt;() }}</span>
</template>

<script lang="ts"></script>
