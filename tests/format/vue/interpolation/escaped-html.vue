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
  <div>{{ "&amp;lt" }}</div>
  <div>{{ "&amp;LT" }}</div>
  <div>{{ "&amp;gt" }}</div>
  <div>{{ "&amp;GT" }}</div>
  <div>{{ "&amp;quot" }}</div>
  <div>{{ "&amp;QUOT" }}</div>
  <div>{{ "&amp;amp" }}</div>
  <div>{{ "&amp;AMP" }}</div>
  <div>{{ "&AMP;lt" }}</div>
  <div>{{ "&amp;copy" }}</div>
  <div>{{ "&amp;reg" }}</div>
  <div>{{ "&amp;nbsp" }}</div>
  <div>{{ "&amp;ltfoo" }}</div>
  <div>{{ "&amp;copy123" }}</div>
  <div>{{ "&amp;notit" }}</div>
  <div>{{ "&amp;ampfoo" }}</div>
  <div>{{ "&amp;#60" }}</div>
  <div>{{ "&amp;#x3c" }}</div>
  <div>{{ "&amp;#X3C" }}</div>
  <div>{{ "&AMP;#60" }}</div>
  <div>{{ "&amp;#foo" }}</div>
  <div>{{ "a &amp; b" }}</div>
  <div>{{ "&amp;foo" }}</div>
  <div>{{ "&amp;foo;" }}</div>
  <div>{{ "&amp;123" }}</div>
  <div>{{ "&amp;apos" }}</div>
  <div>{{ "&amp;Lt" }}</div>
  <div>{{ a &lt; ??? }}</div>
</template>
