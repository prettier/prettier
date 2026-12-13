#### Keep escaped mustaches escaped inside `<pre>` (#XXXX by @kiingxo)

<!-- prettier-ignore -->
```hbs
{{! Input }}
<pre>\{{foo}}</pre>

{{! Prettier stable }}
<pre>{{foo}}</pre>

{{! Prettier main }}
<pre>\{{foo}}</pre>
```
