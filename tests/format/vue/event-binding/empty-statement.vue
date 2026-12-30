<template>
  <div>
    <button @click=";foo()"></button>
    <button @click="foo();;"></button>
    <button @click=";(foo as Bar).baz()"></button>
  </div>
</template>

<script setup lang="ts"></script>
