#### Infer parser for mixed case JSON extensions (#XXXX by @chanuar)

Files with the `.4DForm`, `.4DProject` and `.JSON-tmLanguage` extensions, listed by `getSupportInfo()` as JSON, are now formatted with the `json` parser.

<!-- prettier-ignore -->
```console
$ prettier --file-info example.4DForm

# Prettier stable
{ "ignored": false, "inferredParser": null }

# Prettier main
{ "ignored": false, "inferredParser": "json" }
```
