a = 1 as /*
comment
*/const;

a = b = 1 as /*
comment
*/const;

a = () => 1 as /*
comment
*/const;

a = b = () => 1 as /*
comment
*/const;

(1 as /*
comment
*/const);

a = (b = 1 as /*
comment
*/const);

a = () => (1 as /*
comment
*/const);

1 as /*
comment
*/const; // after

1 as /*
comment
*/const /* after */;

1 as /*
c1
*/ /*
c2
*/const;

label: 1 as /*
comment
*/const;

foo(1 as /*
comment
*/const);

1 as /*
comment
*/const
[1];
