<template>
  <div v-if="a &lt; b ? 1 : 2"></div>
  <div :foo="a &amp;&amp; b"></div>
  <button @click="a &lt; b"></button>
  <button @click="if (a &lt; b) { foo() }"></button>
  <div v-for="item in items.filter(x =&gt; x &lt; 10)"></div>
  <template v-slot="{ a = 1 &lt; 2 }"></template>
  <div :title="'&amp;lt;' + '&lt;b&gt;'"></div>
</template>

<script setup lang="ts" generic="T extends Array&lt;string&gt;"></script>
