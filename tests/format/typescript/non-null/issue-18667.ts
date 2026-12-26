(a?.b
  //comment
)!.bar();

(a?.b()
  //comment
)!.bar();

(a.b
  //comment
)!.bar();

((a?.b
  //comment
)!)!.bar();

(a?.b //comment
)!.bar();

(a?.b() //comment
)!.bar();

(a.b //comment
)!.bar();

(a?.b
  /* comment */
)!.bar();

(a.b
  /* comment */
)!.bar();

(a?.b
  //comment
)![bar];

(a?.b
  //comment
)!?.bar();

(a?.b
  //comment
)!.bar;

(a.b
  //comment
)!.c.bar();

(a?.b
  //comment
)!.c.bar();

(a?.b()
  //comment
)!.c.bar();

(a.b.c
  //comment
)!.bar();

(a?.b
  //comment
)!;
