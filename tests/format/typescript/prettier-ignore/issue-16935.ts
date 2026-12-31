type        SvelteElementAttributes
        <T       extends              Element,
	       Attributes       extends keyof T         > =
	HTMLAttributes<          T>
	&             {
		[Key 
                             in Attributes      ]: T[
            Key]
	}

// prettier-ignore
