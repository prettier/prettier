async function doStuff(
    arg1 /*: string */, // The first arg
    arg2 /*: string */ // The second arg
) /*: Promise<string> */ // The return value
{
  console.log('thanks!');
}

function withBlockComment(input /*: string */) /*: string */ /* The return value */
{
  return input;
}

const example = {
  method() /*: string */ // The return value
  /*
  This block starts on the next line.
  */
  {
    return "";
  }
};

function trailingComments(input) /* Before the type */ /*: string */ // After the type
{
  return input;
}
