const [createReplyFn] = useMutation<
	Hello,
	World,
>(// eslint-disable-next-line x
	CreateInlineReplyMutation,
);

foo<A>(// comment
	b,
	c,
);

new Foo<A>(// comment
	b,
);

foo?.<A>(// comment
	b,
);

foo<A>(/* comment */
	b,
);
