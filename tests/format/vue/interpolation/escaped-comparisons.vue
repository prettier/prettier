<template>
  <span>
    {{ a &lt; b
    ? 1
    : 2 }}
    {{ a &gt; b
    ? 1
    : 2 }}
    {{items.filter(item=>item &gt; 0)}}
    {{a &lt;= b && b &gt;= c}}
    {{a &lt; b ? "&lt;tag&gt;" : "&amp;lt;"}}
  </span>
</template>
