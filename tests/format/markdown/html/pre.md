<table>
  <tr>
    <td>
<pre><code>

{
  "foo": "bar"
}</code></pre></td>
  </tr>
</table>

Some really long ordinary prose after the closing table tag that should definitely wrap when proseWrap is always.

Ordinary prose
across lines.

<table>
<tr><td><pre><code>

a    b
c	d
</code></pre></td></tr>
</table>

<div><pre>
let n = 23;

let j = 44;
let c = 55;
const veryLongLineInsidePreThatMustNotBeWrappedEvenWhenProseWrapIsAlways = "kept on one line";
</pre></div> Some really long ordinary prose on the same paragraph after the closing tag that should still wrap.

<table>
<tr><td><pre><code>a
b</code></pre></td></tr>
</table>

Some really long ordinary prose after a closed pre block that should definitely wrap when proseWrap is always.

<table>
<tr><td><PRE class="code" data-x=">">

line 1
line 2
</PRE ></td></tr>
</table>

<div><pre>
part 1

part 2
part 3

part 4
part 5

</pre></div>

<table>
<tr><td><pre><code>

<span>line 1</span>
<span>line 2</span>
</code></pre></td></tr>
</table>

<div><pre>
outer 1

<pre>
inner 1
inner 2
</pre>
outer 2
outer 3
</pre></div>

> <table>
> <tr><td><pre><code>
>
> a
> b
> </code></pre></td></tr>
> </table>
>
> a
> b

- <table>
  <tr><td><pre><code>

  a    b
  c    d
  </code></pre></td></tr>
  </table>

  a
  b

<div><pre><textarea>

a
b
</textarea>
</pre></div>

<div><!--><pre>
comment before pre

a
b
</pre></div>

<div><!-- x --!><pre>

a
b
</pre></div>

<prefix>

a
b
</prefix>

<pre-code>

a
b
</pre-code>

<!-- <pre> -->

a
b

<!-- </pre> -->

<div title="<pre>">

a
b
</div>

</pre>

<script>const s = "<pre>";</script>

a
b

</pre>

<div><script>const s = `

x <pre>`;</script>

a
b

</div>

<div><script>const t = `

x </pre>`;</script></div>

<div><style>/*

x <pre> */</style>

a
b

</div>

<div><style>/*

x </pre> */</style></div>

<div><!-- comment

x <pre> -->

a
b

</div>

<div><!-- comment

x </pre> --></div>
