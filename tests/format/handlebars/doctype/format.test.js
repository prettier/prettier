runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        code: '<!DOCTYPE html>\n<html  lang="en">{{ title }}</html>',
        output: '<!DOCTYPE html>\n<html lang="en">{{title}}</html>',
      },
      ...[
        "<!doctype html>",
        "<!doctype html><html></html>",
        '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN"\n  "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">\n<html></html>',
        "<!-- header -->\n<!DOCTYPE html>\n<html></html>",
        "{{! layout }}\n<!doctype html>\n{{title}}",
        "{{! layout ~}}\n<!DOCTYPE html>\n<html></html>",
        "{{! prettier-ignore }}\n<!DOCTYPE html>\n<html></html>",
        '{{setLayout "main"}}\n<!DOCTYPE html>\n<html></html>',
        "---\ntitle: Hello\n---\n\n<!doctype html>\n<html></html>",
        "<!-- <!DOCTYPE html> -->\n<div></div>",
      ].map((code) => ({ code, output: code })),
    ],
  },
  ["glimmer"],
);

runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        code: "<!-- header --> <!DOCTYPE html>",
        output: "<!-- header -->\n<!DOCTYPE html>",
      },
    ],
  },
  ["glimmer"],
  { htmlWhitespaceSensitivity: "ignore" },
);
