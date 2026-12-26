<template>
  <span>
    {{ a &lt; b 
    ? 1 
    : 2 }}
    {{ a &gt; b 
    ? 1 
    : 2 }}
    {{ a &lt; b &amp;&amp; c &gt; d }}
    {{ "&lt;b&gt;" }}
    {{ "&lt;/span&gt;" }}
    {{ "&amp;lt;" }}
    {{ "&amp;copy;" }}
    {{ "&amp;nbsp;" }}
    {{ "&amp;lt" }}
    {{ "&copy;" }}
    {{ "&#169;" }}
    {{ "&amp;#169;" }}
    {{ "&copy;" + "&amp;copy;" }}
    {{ "&#169;" + "&amp;#169;" }}
    {{ &apos;hello&apos; }}
    {{ &#39;world&#39; }}
    {{ "&#60;b&#62;" }}
    {{ "&#x3C;b&#x3E;" }}
    {{ "&#0060;b&#0062;" }}
    {{ '&#34;hi&#34;' }}
    {{ a &#60; b &#38;&#38; c &#62; d }}
    {{ a &#x3C; b &amp;&amp; c &#0060; d }}
    {{ "a<" + b }}
    {{ x + "<" }}
    {{ a + /* &lt;! &lt;? &lt;/ */ b }}
    {{ longExpressionOne &lt; longExpressionTwo ? longExpressionThree + longExpressionFour : longExpressionFive }}
    {{ invalid &lt; syntax ??? }}
  </span>
</template>

<script setup>
const a = 1, b = 2, c = 3, d = 4
</script>
