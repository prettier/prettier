// Empty blocks with trailing block comment before newline
do /* Comment */
{} while (1);
for (a in b) /* Comment */
{}
for (a of b) /* Comment */
{}
for (;;) /* Comment */
{}
if (a) /* Comment */
{}
else if (b) /* Comment */
{}
else /* Comment */
{}
while (a) /* Comment */
{}
with (a) /* Comment */
{}

// Non-empty blocks with trailing block comment before newline
do /* Comment */
{ foo(); } while (1);
for (a in b) /* Comment */
{ foo(); }
for (a of b) /* Comment */
{ foo(); }
for (;;) /* Comment */
{ foo(); }
if (a) /* Comment */
{ foo(); }
else if (b) /* Comment */
{ foo(); }
else /* Comment */
{ foo(); }
while (a) /* Comment */
{ foo(); }
with (a) /* Comment */
{ foo(); }

// Edge cases
if (a)
/* Comment */
{}
if (a)
/* Comment */
{ foo(); }
if (a) /*
Comment
*/
{}
if (a) /* Comment */

{}
if (a) /* A very long comment that definitely exceeds the default eighty column print width */
{}
if (a) /* c1 */ /* c2 */
{}
if (a) /* Comment */
{} // trailing
while (a) /* Comment */
{} // trailing
if (a)
// prettier-ignore
{ foo(  ); }
