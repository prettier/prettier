<script setup lang="ts" generic="T extends Foo&lt;Bar&gt;"></script>

<template>
  <span>
    {{ foo&lt;string&gt;() }}
    {{ someVeryLongFunctionName&lt;SomeVeryLongTypeArgumentOne, SomeVeryLongTypeArgumentTwo&gt;(arg1, arg2) }}
    {{ &lt;U&gt;(x: U) =&gt; x }}
    {{ a &lt; b ? 1 : 2 }}
  </span>
  <div
    :a="x &lt; y ? 1 : 2"
    :b="'&amp;lt;'"
    :c="'&amp;quot;&quot;'"
    :d="'&amp;copy;'"
    :e="'&copy;' + '&amp;copy;'"
    v-if="a &lt; b &amp;&amp; c &gt; d"
    @click="if (a &lt; b) { fn(a &gt; c); }"
    v-for="item in list.filter((x) =&gt; x &lt; 10)"
    v-slot="{ item = &apos;default&apos; }"
  ></div>
</template>
