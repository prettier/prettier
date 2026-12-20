<template>
  <div>
    {{ a &lt; b
      ? 1
      : 2 }}
  </div>
  <div>
    {{ a &gt; b
      ? 1
      : 2 }}
  </div>
  <div>{{ a&lt;b }}</div>
  <div>{{ a &lt;= b }}</div>
  <div>{{ a &lt;&lt; b }}</div>
  <div>{{ a &lt; b &amp;&amp; b &gt; c }}</div>
  <div>{{ a &LT; b &AMP;&AMP; b &GT; c }}</div>
  <div>{{ a&amp;&amp;b }}</div>
  <div>{{ a &lt; -1 }}</div>
  <div>{{ () => { a &lt; b } }}</div>
  <span>{{ a &lt; b ? '&lt;span&gt;' : '' }}</span>
  <span>{{ '&lt;/span&gt;' }}</span>
  <span>{{ '&lt;!--' }}</span>
  <span>{{ '&lt;?xml' }}</span>
  <span>{{ /&lt;div&gt;/.test(x) }}</span>
  <span>{{ /* &lt;foo&gt; */ a }}</span>
  <div>{{ "&amp;lt;" }}</div>
  <div>{{ "&amp;nbsp;" }}</div>
  <div>{{ "&nbsp;" }}</div>
  <div>{{ "&amp;amp;" }}</div>
  <div>{{ "&#125;&#125;" }}</div>
  <div>{{ '&quot;hi&quot;' }}</div>
  <div>{{ &quot;hi&quot; }}</div>
  <div>{{ "&amp;#60;" }}</div>
  <div>{{ "&amp;#x3c;" }}</div>
  <div>{{ a &lt; ??? }}</div>
</template>
