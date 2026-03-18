export function parseArgs(argv) {
  const [command = "help", ...rest] = argv;
  const options = {};
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const value = rest[index + 1] && !rest[index + 1].startsWith("--") ? rest[++index] : true;
      options[key] = value;
    }
  }
  return { command, options };
}
